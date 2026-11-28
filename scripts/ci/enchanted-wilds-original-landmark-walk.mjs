// Natural source mounted in the original read-only game fixture. All walking
// after initial placement uses the actual keyboard controller and renderer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { WildsFamilyResearchWorld } from '../../src/manual-biomes/enchanted-wilds-family-source.mjs';
import { inspectWildsLandmarkWalk } from '../../src/manual-biomes/enchanted-wilds-landmark-walk.mjs';
import { composeWildsMonumentSurveys } from '../../src/manual-biomes/enchanted-wilds-monument-site.mjs';
import { surveyWildsMonumentTile } from '../../src/manual-biomes/enchanted-wilds-monument-tiles.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';

const root = process.cwd(), out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'wilds-original-landmark-walk');
const workerMode = process.argv.includes('--worker');
const mining = process.argv.includes('--mine');
const procedural = workerMode || process.argv.includes('--monuments');
const sanctuary = process.argv.includes('--sanctuary'), library = process.argv.includes('--library');
const graded = sanctuary || library;
assert.ok([procedural, sanctuary, library, process.argv.includes('--observatory')].filter(Boolean).length <= 1,
  'Choose one Wilds monument fixture');
const monuments = procedural || graded || process.argv.includes('--observatory');
assert.ok(!mining || !monuments, 'Choose one Wilds fixture');
const seed = monuments ? 42 : 179, source = new WildsFamilyResearchWorld(seed);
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
  const route = inspectWildsLandmarkWalk(world, landmark);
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
const sites = monuments || mining ? [] : [
  [-25, -778], [-135, -726], [-136, -697], [-139, -584], [-10, -583], [154, -570]
].map(([x, z]) => walkSite(source, source.wildsSource.landmark(Math.floor(x / 16), Math.floor(z / 16))));
if (monuments) {
  const entry = composeWildsMonumentSurveys(source, monumentSites);
  assert.ok(entry);
  for (const plan of entry.plans) sites.push(walkSite(entry.witness, plan));
}
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
const marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
const injected = "import { WildsFamilyResearchWorld } from './manual-biomes/enchanted-wilds-family-source.mjs';\n" +
  "import { composeWildsMonumentSurveys } from './manual-biomes/enchanted-wilds-monument-site.mjs';\n" +
  game.replace(marker, marker + `\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('wilds-walk-fixture')){
      storageReadOnly=true;
      const fixture=new WildsFamilyResearchWorld(${seed});
      const sites=${JSON.stringify(monumentSites)};
      return new Pack2LiveWorld(sites.length ? composeWildsMonumentSurveys(fixture,sites).witness : fixture);
    }`);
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
  const viewport = graded ? { width: 640, height: 300 } : { width: 956, height: 440 };
  const browserContext = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await browserContext.newPage(), errors = [], diagnostics = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (['warning', 'error'].includes(message.type())) diagnostics.push(message.text()); });
  await page.goto('http://127.0.0.1:' + server.address().port + '/?wilds-walk-fixture=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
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
  const report = { seed, chromium: browser.version(), procedural, monumentSites, worker: workerReport, mined, diagnostics, results };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
