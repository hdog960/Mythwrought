// Natural source mounted in the original read-only game fixture. All walking
// after initial placement uses the actual keyboard controller and renderer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { WildsFamilyResearchWorld, wildsRegionAt } from '../../src/manual-biomes/enchanted-wilds-family-source.mjs';
import { openWildsScenery, planWildsScenery, WILDS_SCENERY_WORLD_ID } from '../../src/manual-biomes/enchanted-wilds-scenery.mjs';
import { BLOCK, VoxelWorld } from '../../src/voxel.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { inspectWildsLandmarkWalk } from '../../src/manual-biomes/enchanted-wilds-landmark-walk.mjs';
import { composeWildsMonumentSurveys } from '../../src/manual-biomes/enchanted-wilds-monument-site.mjs';
import { surveyWildsMonumentTile } from '../../src/manual-biomes/enchanted-wilds-monument-tiles.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';

const root = process.cwd();
const workerMode = process.argv.includes('--worker');
const mining = process.argv.includes('--mine');
const scenery = process.argv.includes('--scenery-removal');
const signedLandmarks = process.argv.includes('--signed-landmarks');
const economy = process.argv.includes('--dense-touch-economy');
const dense = economy || process.argv.includes('--dense-touch');
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', scenery ? 'wilds-original-scenery-removal' :
  dense ? (economy ? 'wilds-dense-touch-economy' : 'wilds-dense-touch-walk') :
    signedLandmarks ? 'wilds-signed-landmark-walk' : 'wilds-original-landmark-walk');
const procedural = workerMode || process.argv.includes('--monuments');
const sanctuary = process.argv.includes('--sanctuary'), library = process.argv.includes('--library');
const graded = sanctuary || library;
assert.ok([procedural, sanctuary, library, process.argv.includes('--observatory')].filter(Boolean).length <= 1,
  'Choose one Wilds monument fixture');
const monuments = procedural || graded || process.argv.includes('--observatory');
assert.ok(!mining || !monuments, 'Choose one Wilds fixture');
assert.ok(!scenery || !(mining || monuments), 'Choose one Wilds fixture');
assert.ok(!dense || !(scenery || mining || monuments), 'Choose one Wilds fixture');
assert.ok(!signedLandmarks || !(scenery || mining || monuments || dense), 'Choose one Wilds fixture');
const seed = signedLandmarks ? -743 : monuments || dense ? 42 : 179, source = new WildsFamilyResearchWorld(seed);
const denseRoute = { from: [-202, 7, -701], end: [-202, 7, -667] };
let denseCoverage;
if (dense) {
  const cx = Math.floor(denseRoute.from[0] / 16);
  const start = Math.floor(denseRoute.from[2] / 16), end = Math.floor(denseRoute.end[2] / 16);
  denseCoverage = [];
  for (let cz = start; cz <= end; cz++) {
    const scenery = planWildsScenery(source, cx, cz, wildsRegionAt);
    const trees = new Set();
    for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) {
      for (const plan of source.wildsSource.plans(x, z)) trees.add(plan.origin.join(','));
    }
    assert.ok(scenery.length >= 21 && trees.size >= 3);
    denseCoverage.push({ center: [cx, cz], scenery: scenery.length, trees: trees.size });
  }
}
const scenerySite = { camera: [-37, 8, -524], anchor: [-37, 8, -526],
  aim: [-36.546000162760414, 8.082500139872232, -525.4455159505209] };
let sceneryKey, historicalBytes;
if (scenery) {
  const { camera: [x, feet, z], anchor, aim } = scenerySite;
  const native = openWildsScenery(source, Math.floor(x / 16), Math.floor(z / 16), wildsRegionAt, { storage: { getItem: () => null } });
  const eye = [x + .5, feet + 1.55, z + .5];
  const target = native.pick(eye, aim.map((value, index) => value - eye[index]));
  assert.equal(target?.sceneId, 'scene48:enchanted-flower');
  assert.deepEqual(native.visible().find(object => object.instanceKey === target.instanceKey).anchor, anchor);
  sceneryKey = target.instanceKey;
  const old = new VoxelWorld(seed);
  assert.ok(old.set(4, 17, 5, BLOCK.WOOD));
  historicalBytes = JSON.stringify(old.save());
}
function findSite(tx, tz, id) {
  let cursor = null;
  do {
    const survey = surveyWildsMonumentTile(source, tx, tz, { ids: [id], cursor, limit: 64 });
    if (survey.state === 'admitted') {
      const [x, , z] = survey.entry.plan.origin;
      return { id, x, z, turn: survey.entry.plan.turn };
    }
    cursor = survey.cursor;
  } while (cursor);
  throw new Error('No admissible native monument on the requested tile');
}
const monumentSites = procedural ? [findSite(-2, -5, 12), findSite(12, -2, 15)] :
  sanctuary ? [{ id: 14, x: -198, z: -575, turn: 0, allowFootingRelief: true }] :
    library ? [{ id: 16, x: -206, z: -579, turn: 0, allowFootingRelief: true }] :
      monuments ? [{ id: 12, x: -204, z: -580, turn: 0 }] : [];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
function walkSite(world, landmark) {
  const route = inspectWildsLandmarkWalk(world, landmark, { centered: signedLandmarks });
  assert.ok(route);
  const upperOwners = [...new Set(landmark.cells.map(cell => physicalRegionAt(...cell.slice(0, 3)))
    .filter(row => row.kind === 'upper').map(row => row.key))].sort();
  return { name: landmark.name, origin: landmark.origin, route,
    direction: directions[landmark.turn], cell: landmark.cells[0], upperOwners,
    foundations: landmark.cells.filter(row => row[1] <= landmark.origin[1]).length };
}
const miningSite = { name: 'Runestone Circle', camera: [-137, 10, -726], cell: [-137, 10, -723], id: 400 };
if (mining) {
  const landmark = source.wildsSource.landmark(-9, -46);
  assert.equal(landmark.name, miningSite.name);
  assert.ok(landmark.cells.some(row => row.every((value, index) => value === [...miningSite.cell, miningSite.id][index])));
}
const landmarkChunks = signedLandmarks ? [[-12, -37], [-6, -43], [-12, -44], [-2, -32], [-9, -44], [1, -48]] : [
  [-25, -778], [-135, -726], [-136, -697], [-139, -584], [-10, -583], [154, -570]
].map(([x, z]) => [Math.floor(x / 16), Math.floor(z / 16)]);
const sites = monuments || mining || scenery || dense ? [] : landmarkChunks.map(([cx, cz], index) => {
  const plan = source.wildsSource.landmark(cx, cz);
  if (signedLandmarks) assert.equal(plan?.id, index);
  return walkSite(source, plan);
});
if (monuments) {
  const entry = composeWildsMonumentSurveys(source, monumentSites);
  assert.ok(entry);
  for (const plan of entry.plans) sites.push(walkSite(entry.witness, plan));
}
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
const marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
let injected = "import { WildsFamilyResearchWorld, wildsRegionAt } from './manual-biomes/enchanted-wilds-family-source.mjs';\n" +
  "import { composeWildsMonumentSurveys } from './manual-biomes/enchanted-wilds-monument-site.mjs';\n" +
  game.replace(marker, marker + `\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('wilds-walk-fixture')){
      storageReadOnly=${!(scenery || dense)};
      const fixture=new WildsFamilyResearchWorld(${seed});
      const sites=${JSON.stringify(monumentSites)};
      return new Pack2LiveWorld(sites.length ? composeWildsMonumentSurveys(fixture,sites).witness : fixture);
    }`);
if (scenery || dense) {
  const layout = 'const layout=streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;';
  const identity = "const worldId=caveSession?.profile??world.base?.generationProfile?.generator??'legacy';";
  assert.equal(injected.split(layout).length, 2);
  assert.equal(injected.split(identity).length, 2);
  injected = "import { planWildsScenery, WILDS_SCENERY_WORLD_ID } from './manual-biomes/enchanted-wilds-scenery.mjs';\n" +
    injected.replace(identity, "const wildsScenery=world.base instanceof WildsFamilyResearchWorld;\n" +
      identity.replace('caveSession?.profile', 'wildsScenery?WILDS_SCENERY_WORLD_ID:caveSession?.profile'))
      .replace(layout, "const layout=wildsScenery?(caveSection===null?planWildsScenery(world.base,cx,cz,wildsRegionAt):[]):" +
        layout.slice('const layout='.length));
}
if (dense) {
  const save = '  function saveOriginal(){';
  assert.equal(injected.split(save).length, 2);
  injected = injected.replace(save, save + '\n    if(world.base instanceof WildsFamilyResearchWorld)return false;');
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    if (!file.startsWith(root + sep)) throw Error('Outside fixture checkout');
    const bytes = pathname === '/src/main.mjs' ? injected : await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const viewport = graded || dense ? { width: 640, height: 300 } : { width: 956, height: 440 };
  const browserContext = await browser.newContext({ viewport, serviceWorkers: 'block',
    ...(dense ? { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : {}) });
  if (scenery) await browserContext.addInitScript(({ key, raw }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
  }, { key: worldSlotKey(seed), raw: historicalBytes });
  const page = await browserContext.newPage(), errors = [], diagnostics = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (['warning', 'error'].includes(message.type())) diagnostics.push(message.text()); });
  await page.goto('http://127.0.0.1:' + server.address().port + '/?wilds-walk-fixture=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  if (economy) {
    await page.locator('#menu').click();
    await page.locator('#advancedMenu > summary').click();
    await page.locator('#renderPreset').selectOption('economy');
    await page.locator('#closeHelp').click();
  }
  const denseTouch = dense ? await rehearseDenseTouch(page, browserContext, denseRoute, denseCoverage) : undefined;
  const workerReport = workerMode ? await page.evaluate(async seed => {
    const worker = new Worker('/src/manual-biomes/enchanted-wilds-monument-worker.mjs', { type: 'module' });
    const canvas = document.querySelector('#scene'), before = Number(canvas.dataset.renderedFrames), started = performance.now();
    let frames = 0, animation;
    const pulse = () => { frames++; animation = requestAnimationFrame(pulse); };
    animation = requestAnimationFrame(pulse);
    const messages = [];
    let timeout;
    try {
      const plan = await new Promise((resolve, reject) => {
        timeout = setTimeout(() => reject(Error('Wilds worker timed out')), 30000);
        worker.addEventListener('error', event => reject(Error(event.message)), { once: true });
        worker.addEventListener('message', ({ data }) => {
          messages.push({ requestId: data.requestId, state: data.state });
          if (data.state === 'error') return reject(Error(data.message));
          if (data.requestId === 'retired' && data.state !== 'cancelled') return reject(Error('Retired worker published a result'));
          if (data.requestId === 'altar' && data.state === 'admitted') resolve(data);
        });
        worker.postMessage({ type: 'scan', requestId: 'retired', seed, tx: 12, tz: -2, ids: [15] });
        worker.postMessage({ type: 'cancel', requestId: 'retired' });
        worker.postMessage({ type: 'scan', requestId: 'altar', seed, tx: 12, tz: -2, ids: [15] });
      });
      return { messages, probes: plan.probes, origin: plan.plan.origin, route: plan.route.distance,
        elapsedMs: performance.now() - started, frames, renderedFrames: Number(canvas.dataset.renderedFrames) - before };
    } finally {
      clearTimeout(timeout);
      cancelAnimationFrame(animation);
      worker.terminate();
    }
  }, seed) : undefined;
  if (workerReport) {
    assert.deepEqual(workerReport.messages, [{ requestId: 'retired', state: 'cancelled' }, { requestId: 'altar', state: 'admitted' }]);
    assert.deepEqual(workerReport.origin, [1628, 11, -205]);
    assert.equal(workerReport.probes, 17096);
    assert.equal(workerReport.route, 11);
    assert.ok(workerReport.frames > 2 && workerReport.renderedFrames > 2);
  }

  const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  async function walk(key, from, direction, distance, returning = false) {
    await page.keyboard.down(key);
    try {
      const reached = await page.waitForFunction(({ from, direction: [dx, dz], distance, returning }) => {
        const p = window.__mythwroughtTest.m5ObservedPose();
        const progress = (p.x - from.x) * dx + (p.z - from.z) * dz;
        return returning ? progress <= .42 : progress >= distance - .25;
      }, { from, direction, distance, returning }, { timeout: graded ? 75000 : 20000, polling: 'raf' });
      await reached.dispose();
    } catch (error) {
      throw new Error('Wilds walk did not reach the ' + (returning ? 'approach' : 'interior') + ' at ' + JSON.stringify(await pose()), { cause: error });
    } finally {
      await page.keyboard.up(key);
    }
    return pose();
  }
  const results = [];
  let mined;
  let sceneryRemoval;
  if (scenery) {
    const saveKey = 'mythwrought:nonblock-stage:v1:' + encodeURIComponent(WILDS_SCENERY_WORLD_ID) + ':' + seed;
    const stage = () => page.evaluate(({ anchor, key, saveKey }) => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene'), d = canvas.dataset;
      return { id: api.block(...anchor), pose: api.m5ObservedPose(), owners: Number(d.loadedChunks), target: d.nonblockTarget,
        instances: Number(d.nonblockInstances), vertices: Number(d.nonblockVertices), effects: Number(d.nonblockEffects),
        error: canvas.getContext('webgl2').getError(), saved: localStorage.getItem(saveKey),
        backup: localStorage.getItem(saveKey + ':previous-good'), released: localStorage.getItem(key),
        worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    }, { anchor: scenerySite.anchor, key: worldSlotKey(seed), saveKey });
    async function view(removed) {
      const fence = await page.evaluate(({ camera, aim }) => {
        const api = window.__mythwroughtTest, data = document.querySelector('#scene').dataset;
        api.teleportCave(...camera);
        api.aimAtStagedPoint(...aim);
        return Number(data.renderedFrames);
      }, scenerySite);
      const ready = await page.waitForFunction(({ key, fence, removed }) => {
        const d = document.querySelector('#scene').dataset;
        return d.chunkCenter?.startsWith('-3,-33') && Number(d.renderedFrames) > fence + 4 && d.pendingChunks === '0' &&
          d.loadedChunks === '25' && Number(d.nonblockInstances) > 0 && (d.nonblockTarget === key) !== removed;
      }, { key: sceneryKey, fence, removed }, { timeout: 30000 });
      await ready.dispose();
      return stage();
    }
    const before = await view(false);
    assert.equal(before.saved, null);
    await page.screenshot({ path: resolve(out, 'flower-before.png') });
    await page.locator('#dig').click();
    const removed = await view(true);
    assert.deepEqual(JSON.parse(removed.saved).tombstones, [sceneryKey]);
    assert.equal(removed.backup, removed.saved);
    assert.equal(removed.instances, before.instances - 1);
    assert.ok(removed.vertices < before.vertices);
    await page.reload();
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const restored = await view(true);
    assert.equal(restored.instances, removed.instances);
    assert.equal(restored.vertices, removed.vertices);
    assert.equal(restored.saved, removed.saved);
    assert.equal(restored.backup, removed.backup);
    for (const state of [before, removed, restored]) {
      assert.equal(state.id, BLOCK.AIR);
      assert.ok(state.pose.onGround);
      assert.equal(state.error, 0);
      assert.equal(state.released, historicalBytes);
      assert.deepEqual(state.worldKeys, [worldSlotKey(seed)]);
    }
    await page.screenshot({ path: resolve(out, 'flower-removed.png') });
    sceneryRemoval = { ...scenerySite, key: sceneryKey, before, removed, restored };
  }
  if (mining) {
    const { name, camera, cell, id } = miningSite;
    async function readStage() {
      return page.evaluate(cell => {
        const canvas = document.querySelector('#scene'), d = canvas.dataset;
        return { id: window.__mythwroughtTest.block(...cell), batches: Number(d.meshEditBatches),
          owners: Number(d.loadedChunks), vertices: Number(d.renderedMeshVertices), editOwners: d.lastEditedChunks.split(';').filter(Boolean),
          error: canvas.getContext('webgl2').getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      }, cell);
    }
    await page.evaluate(({ camera, cell }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...cell);
    }, miningSite);
    const ready = await page.waitForFunction(({ camera: [x, , z], cell }) => {
      const d = document.querySelector('#scene').dataset;
      return d.chunkCenter?.startsWith(Math.floor(x / 16) + ',' + Math.floor(z / 16)) && Number(d.pendingChunks) === 0 &&
        Number(d.loadedChunks) === 25 && d.targetBlock === cell.join(',');
    }, miningSite, { timeout: 30000 });
    await ready.dispose();
    const before = await readStage();
    assert.equal(before.id, id);
    await page.screenshot({ path: resolve(out, 'runestone-before.png') });
    await page.locator('#dig').click();
    const changed = await page.waitForFunction(({ cell, batches }) => window.__mythwroughtTest.block(...cell) === 0 &&
      Number(document.querySelector('#scene').dataset.meshEditBatches) > batches, { cell, batches: before.batches });
    await changed.dispose();
    const removed = await readStage();
    assert.notEqual(removed.vertices, before.vertices);
    assert.ok(removed.editOwners.includes(Math.floor(cell[0] / 16) + ',' + Math.floor(cell[2] / 16)));
    await page.screenshot({ path: resolve(out, 'runestone-mined.png') });
    await page.evaluate(({ cell, id }) => window.__mythwroughtTest.placeFixture(...cell, id), miningSite);
    const repaired = await page.waitForFunction(({ cell, id, batches }) => window.__mythwroughtTest.block(...cell) === id &&
      Number(document.querySelector('#scene').dataset.meshEditBatches) > batches, { cell, id, batches: removed.batches });
    await repaired.dispose();
    const restored = await readStage();
    assert.equal(restored.vertices, before.vertices);
    for (const stage of [before, removed, restored]) {
      assert.equal(stage.owners, 25);
      assert.equal(stage.error, 0);
      assert.deepEqual(stage.worldKeys, []);
    }
    mined = { name, camera, cell, before, removed, restored };
  }
  for (const site of sites) {
    const from = await page.evaluate(({ route, direction: [dx, dz] }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(Math.floor(route.from.x), route.from.feet, Math.floor(route.from.z));
      api.setOrientation(Math.atan2(dx, dz), -.12);
      return api.m5ObservedPose();
    }, site);
    assert.equal(from.seed, seed);
    await page.waitForFunction(({ x, z }) => {
      const data = document.querySelector('#scene').dataset;
      return data.chunkCenter?.startsWith(Math.floor(x / 16) + ',' + Math.floor(z / 16)) && Number(data.pendingChunks) === 0;
    }, from, { timeout: 25000 });
    assert.equal(await page.evaluate(([x, y, z]) => window.__mythwroughtTest.block(x, y, z), site.cell), site.cell[3]);
    const end = await walk('w', from, site.direction, site.route.distance);
    const file = site.name.toLowerCase().replaceAll(' ', '-') + '.png';
    const image = await page.screenshot({ path: resolve(out, file) });
    const returned = await walk('s', from, site.direction, site.route.distance, true);
    assert.ok(Math.abs(end.feet - from.feet) < .15 && Math.abs(returned.feet - from.feet) < .15);
    const settled = await page.evaluate(() => {
      const canvas = document.querySelector('#scene'), gl = canvas.getContext('webgl2');
      return { glError: gl.getError(), owners: Number(canvas.dataset.loadedChunks),
        chunks: window.__mythwroughtTest.snapshot().chunks, upperBytes: Number(canvas.dataset.upperGpuBytes),
        upperOwners: Number(canvas.dataset.upperGpuOwners),
        worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    });
    assert.equal(settled.glError, 0);
    assert.ok(settled.owners <= 25);
    assert.deepEqual(settled.worldKeys, []);
    if (graded) assert.ok(site.upperOwners.every(key => settled.chunks.includes(key)) && settled.upperOwners <= 8);
    results.push({ name: site.name, from, end, returned, file, sha256: createHash('sha256').update(image).digest('hex'), ...settled,
      foundations: site.foundations, structureUpperOwners: site.upperOwners });
  }
  assert.deepEqual(errors, []);
  const report = { seed, chromium: browser.version(), procedural, monumentSites, worker: workerReport,
    mined, sceneryRemoval, denseTouch, diagnostics, results };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function rehearseDenseTouch(page, context, { from, end }, coverage) {
  await page.evaluate(from => {
    const api = window.__mythwroughtTest;
    api.teleportCave(...from);
    api.setOrientation(0, -.12);
  }, from);
  async function settled(point) {
    const [x, feet, z] = point, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    const ready = await page.waitForFunction(({ center, feet }) => {
      const d = document.querySelector('#scene').dataset, p = window.__mythwroughtTest.m5ObservedPose();
      return d.chunkCenter?.split('|')[0] === center && Number(d.pendingChunks) === 0 &&
        Number(d.loadedChunks) === 25 && Number(d.nonblockInstances) >= 21 && p.onGround && Math.abs(p.feet - feet) < .12;
    }, { center, feet }, { timeout: 30000 });
    await ready.dispose();
    return page.evaluate(() => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset, p = window.__mythwroughtTest.m5ObservedPose();
      return { ...p, center: d.chunkCenter, owners: Number(d.loadedChunks), instances: Number(d.nonblockInstances),
        viewport: [innerWidth, innerHeight], framebuffer: [canvas.width, canvas.height], preset: d.renderPreset,
        error: canvas.getContext('webgl2').getError() };
    });
  }
  const start = await settled(from), states = [];
  const pad = await page.locator('#movePad').boundingBox();
  assert.ok(pad && pad.width >= 44 && pad.height >= 44);
  const x = pad.x + pad.width / 2, y = pad.y + pad.height / 2;
  const touch = await context.newCDPSession(page);
  const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.evaluate(() => {
    const time = [], centers = new Set();
    let previous, raf;
    let peakOwners = 0, peakUpperOwners = 0, peakUpperBytes = 0, peakScenery = 0;
    function record(now) {
      const d = document.querySelector('#scene').dataset;
      if (previous !== undefined) time.push(now - previous);
      previous = now;
      if (d.chunkCenter) centers.add(d.chunkCenter);
      peakOwners = Math.max(peakOwners, Number(d.loadedChunks ?? 0));
      peakUpperOwners = Math.max(peakUpperOwners, Number(d.upperGpuOwners ?? 0));
      peakUpperBytes = Math.max(peakUpperBytes, Number(d.upperGpuBytes ?? 0));
      peakScenery = Math.max(peakScenery, Number(d.nonblockInstances ?? 0));
      raf = requestAnimationFrame(record);
    }
    raf = requestAnimationFrame(record);
    window.finishWildsTouchSample = () => {
      cancelAnimationFrame(raf);
      const sorted = [...time].sort((a, b) => a - b);
      return { sampledFrames: sorted.length, p95Ms: sorted[Math.floor(sorted.length * .95)],
        maxMs: sorted.at(-1), centers: [...centers], peakOwners, peakUpperOwners, peakUpperBytes, peakScenery };
    };
  });
  for (const [target, direction] of [[end, 1], [from, -1]]) {
    await send('touchStart', [{ x, y, id: 1 }]);
    try {
      await send('touchMove', [{ x, y: y - direction * pad.height * .43, id: 1 }]);
      const arrived = await page.waitForFunction(({ z, direction }) => {
        const p = window.__mythwroughtTest.m5ObservedPose();
        return (z + .5 - p.z) * direction < .25;
      }, { z: target[2], direction }, { timeout: 85000 });
      await arrived.dispose();
    } catch (error) {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw Error('Wilds touch travel stopped at ' + JSON.stringify(pose), { cause: error });
    } finally {
      await send('touchEnd', []);
    }
    const state = await settled(target);
    assert.ok(Math.abs(state.x - start.x) < .05 && Math.abs(state.z - target[2] - .5) < .6);
    assert.equal(await page.locator('#moveKnob').evaluate(knob => knob.style.transform), '');
    states.push(state);
  }
  const timing = await page.evaluate(() => window.finishWildsTouchSample());
  await touch.detach();
  for (const state of [start, ...states]) {
    assert.equal(state.error, 0);
    assert.equal(state.creative, false);
    assert.deepEqual(state.viewport, [640, 300]);
    assert.equal(state.preset, economy ? 'economy' : 'balanced');
  }
  assert.ok(timing.sampledFrames > 30 && timing.peakOwners <= 25 && timing.peakUpperOwners <= 8 &&
    timing.peakUpperBytes <= 7077888 && timing.peakScenery <= 27);
  for (const { center } of coverage) assert.ok(timing.centers.some(key => key.split('|')[0] === center.join(',')));
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes('-world-'))), []);
  await page.screenshot({ path: resolve(out, 'dense-touch.png') });
  return { start, end: states[0], returned: states[1], coverage, timing };
}
