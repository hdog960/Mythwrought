// Render native Desert pyramid sites in the pinned original game.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openP0TileWorld, P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';
import { qualifyP0LargeRelease } from '../../src/manual-biomes/forgotten-sands-large-release-witness.mjs';
import { prepareP0ContinuousPyramid } from '../../src/manual-biomes/forgotten-sands-continuous-pyramid.mjs';
import { createP0FastVista } from '../../src/manual-biomes/forgotten-sands-fast-vista.mjs';

const physicsRelease = process.argv.includes('--physics-release');
const approachVistas = process.argv.includes('--surface-approach-vistas');
const continuousPyramid = process.argv.includes('--continuous-pyramid');
const largePyramid = continuousPyramid || process.argv.includes('--large-pyramid');
const distantPyramid = process.argv.includes('--distant-pyramid');
assert.ok(!largePyramid || physicsRelease, 'Use --physics-release for the large pyramid');
assert.ok(!distantPyramid || largePyramid, 'Select a large pyramid for the distant view');
assert.ok(!approachVistas || physicsRelease && process.env.ASCENSION_SOURCE,
  'Use --physics-release and set ASCENSION_SOURCE for low approach views');
const gameRevision = physicsRelease ? 'e237994d21538461584ce29cffd3ba770f8c71a4' : P0_TILE_BASE;
const source = physicsRelease ? process.env.UNIFIED_GAME_SOURCE : process.env.P0_CURRENT_SOURCE;
assert.ok(source, 'Set ' + (physicsRelease ? 'UNIFIED_GAME_SOURCE' : 'P0_CURRENT_SOURCE') + ' to the pinned game checkout');
const root = resolve(source), research = process.cwd(), assets = '/__sands/';
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), gameRevision);
const seed = largePyramid ? 179 : 10301, tiles = [[1, -1], [1, 0]], revision = 'two-tile-replay-v1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const files = ['manual-biomes/profile-world.mjs', 'voxel.mjs', 'physics.mjs', 'world-height.mjs', 'world-height-natural-contract.mjs'];
const [P, V, F, H, N] = await Promise.all(files.map(file => import(pathToFileURL(resolve(root, 'src', file)).href)));
let approachPlanner;
if (approachVistas) {
  const master = resolve(process.env.ASCENSION_SOURCE, 'scripts/world-ascension/webgl-composition.mjs');
  const { surfaceApproachPlanner } = await import(pathToFileURL(master).href);
  approachPlanner = await surfaceApproachPlanner(root);
}
const { VEILREACH_GENERATOR: generator } = largePyramid ? await import(pathToFileURL(resolve(root, 'src/environment-ground.mjs')).href) : {};
const large = continuousPyramid ? prepareP0ContinuousPyramid({ P, V, F, H, generator, reserved: () => false }) :
  largePyramid ? qualifyP0LargeRelease({ P, V, F, H, generator }) : null;
const largeCells = large ? JSON.stringify(large.cells) : null;
const distant = distantPyramid ? await prepareDistantVista() : null;
let native;
if (large) {
  const lower = large.cells.find(([, y]) => y < 20), upper = large.cells.find(([, y]) => y >= 20);
  assert.equal(large.cells.length, continuousPyramid ? 89440 : 98880);
  if (!continuousPyramid) assert.equal(large.sourceCells, 143543);
  native = { world: large.world, identity: { manifestSha: sha(largeCells), sourceBase: gameRevision },
    counts: { cells: large.cells.length, ...(continuousPyramid ? { supportColumns: large.supports.length, retained: large.retained } :
      { verifiedSourceCells: large.sourceCells }) },
    witnesses: [{ site: large.site, approachStart: large.approachStart, lower, upper }] };
} else {
  native = await openP0TileWorld(seed, tiles, { P, V, F, H, N, reserved: () => false, revision: () => revision });
  assert.equal(native.identity.manifestSha, 'a4f9c90de15992a2c4d9833ec18af316101ead86c0485227a42057b475e33249');
  assert.deepEqual(native.identity.outcomes.map(row => row.reason), ['admitted', 'admitted']);
}
const scenes = native.witnesses.map(({ site, approachStart, lower, upper }) => {
  const { x, z, height } = site;
  const entry = [Math.floor(approachStart.x), approachStart.feet, Math.floor(approachStart.z)];
  assert.equal(entry[0] - x, continuousPyramid ? -68 : large ? -32 : 17);
  assert.equal(entry[2], z);
  const chamber = [x, large ? large.floor + 1 : approachStart.feet + 2, z];
  let top = large ? large.maxY : height + 17;
  while (top >= 20 && native.world.get(x, top, z) === V.BLOCK.AIR) top--;
  assert.ok(top >= 20);
  for (const [a, feet, b] of [entry, chamber, [x, top + 1, z]]) {
    assert.equal(V.collides(native.world, a + .5, feet + .01, b + .5), false);
    assert.equal(V.collides(native.world, a + .5, feet - .02, b + .5), true);
  }
  const owner = H.physicalRegionAt(x, top, z);
  assert.equal(owner.kind, 'upper');
  const overview = physicsRelease && !continuousPyramid ? findLowPyramidView(native.world, x, z, V, H, large ? site.size : 31) : null;
  assert.ok(!physicsRelease || continuousPyramid || overview);
  function nearestApproachOwner(point) {
    const cx = Math.floor(point[0] / 16), cz = Math.floor(point[2] / 16);
    return V.chunkWindow(point[0] + .5, point[2] + .5, 1)
      .filter(row => Math.abs(row.cx - cx) <= 1 && Math.abs(row.cz - cz) <= 1)
      .map(({ cx, cz }) => H.runtimeMeshKey(cx, cz, 1)).find(key => native.world.upperNaturalOccupied(key));
  }
  const approachOwners = approachVistas ? [nearestApproachOwner(entry), nearestApproachOwner(chamber)] : [];
  assert.ok(approachOwners.every(Boolean));
  return { entry, overview, chamber, crest: [x, top + 1, z], crestOwner: owner.key, lower, upper, approachOwners };
});
const original = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
const marker = '  function loadWorld(seed){', pose = '      m5ObservedPose(){';
for (const hook of [marker, pose]) assert.equal(original.split(hook).length, 2, hook);
const modules = ['sandsProfiles', 'sandsVoxel', 'sandsPhysics', 'sandsHeight', 'sandsNatural'];
const fixtureSource = large ? `import { mountP0LargeRelease } from '${assets}src/manual-biomes/forgotten-sands-large-release-witness.mjs';
import { VEILREACH_GENERATOR as sandsGenerator } from '/src/environment-ground.mjs';
const largePayload = await (await fetch('${assets}large-cells.json')).text();
const largeDigest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(largePayload));
const manifestSha = Array.from(new Uint8Array(largeDigest),byte=>byte.toString(16).padStart(2,'0')).join('');
if(manifestSha!==${JSON.stringify(native.identity.manifestSha)})throw Error('Large pyramid geometry changed');
const sandsTour = {world:mountP0LargeRelease(JSON.parse(largePayload),{P:sandsProfiles,H:sandsHeight,generator:sandsGenerator}),
  identity:{manifestSha}};` :
  `import { openP0TileWorld } from '${assets}src/manual-biomes/forgotten-sands-tile-world.mjs';
const sandsTour = await openP0TileWorld(${seed}, ${JSON.stringify(tiles)}, {
  P:sandsProfiles, V:sandsVoxel, F:sandsPhysics, H:sandsHeight, N:sandsNatural,
  reserved:()=>false,revision:()=>${JSON.stringify(revision)}
});`;
const distantSource = distant ? `
const sandsDistantPacket = new Float32Array(await (await fetch('${assets}distant.bin')).arrayBuffer());
let sandsDistantEnabled = false;
Object.defineProperty(sandsTour.world, 'sandsDistantVista', { value: {
  use(player){
    const distance = Math.hypot(player.x - ${large?.site.x}, player.z - ${large?.site.z});
    return sandsDistantEnabled && player.feet >= 3 && distance >= 32 && distance <= ${continuousPyramid ? 120 : 88};
  },
  packed: sandsDistantPacket, ranges: ${JSON.stringify(distant?.ranges)}
}});
` : '';
const injected = files.map((file, index) => `import * as ${modules[index]} from '/src/${file}';\n`).join('') + fixtureSource + distantSource + `
if(${approachVistas})Object.defineProperty(sandsTour.world,'surfaceApproachUpperOccupied',{
  value:key=>sandsTour.world.upperNaturalOccupied(key)
});
` + original.replace(marker, marker + `
    if(developerWorldFixtures&&new URLSearchParams(location.search).has('sands-tile-tour')){
      storageReadOnly=true;
      return new Pack2LiveWorld(sandsTour.world);
    }`).replace(pose, `      sandsTileEvidence(){
        const floor=sandsHeight.physicalRegionAt(Math.floor(player.x),Math.floor(player.feet-.02),Math.floor(player.z));
        const body=sandsHeight.physicalBodyRegions(player)??[];
        return {manifest:sandsTour.identity.manifestSha,
          floor:chunks.has(floor.key),body:body.every(({key})=>chunks.has(key)),
          ${distant ? 'distant:veilreachDistance.sandsStats(),' : ''}
          sections:[...chunks].filter(([,mesh])=>mesh.count>0).map(([key])=>key)};
      },
      ${distant ? 'sandsDistantEnabled(value){sandsDistantEnabled=value===true;},' : ''}
` + pose);
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const isResearch = path.startsWith(assets), base = isResearch ? research : root;
    const file = resolve(base, isResearch ? path.slice(assets.length) : '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(base + sep)) throw Error('Outside fixture checkout');
    const bytes = path === '/src/main.mjs' ? injected : path === assets + 'large-cells.json' && large ? largeCells :
      path === assets + 'distant.bin' && distant ? distant.packed :
      path === '/src/veilreach/distance.mjs' && distant ? distant.injected :
      path === '/src/world-height-stream.mjs' && approachPlanner ? approachPlanner.injected : await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', (continuousPyramid ? 'forgotten-sands-continuous-pyramid' :
  large ? 'forgotten-sands-large-pyramid' : 'forgotten-sands-tile-world') + (physicsRelease ? '-physics' : '') +
  (approachVistas ? '-vistas' : '') + (distant ? '-distance' : ''));
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 320 }, serviceWorkers: 'block' });
  const errors = [], diagnostics = new Set(), results = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
  });
  await page.goto('http://127.0.0.1:' + server.address().port + '/?sands-tile-tour=1', { timeout: 60000 });
  await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 60000 })
    .catch(error => { throw new Error('Desert tile game did not start ' + JSON.stringify(errors), { cause: error }); });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  await page.locator('#scene').focus();
  const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const direction = large ? 1 : -1, heading = direction * Math.PI / 2;
  async function view(name, camera, { yaw = heading, pitch = 0, owner } = {}) {
    const frame = await page.evaluate(({ camera, yaw, pitch }) => {
      const api = window.__mythwroughtTest;
      if (camera) api.teleportCave(...camera);
      api.setOrientation(yaw, pitch);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { camera, yaw, pitch });
    const ready = await page.waitForFunction(({ frame, owner }) => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene'), d = canvas.dataset;
      const coverage = api.sandsTileEvidence(), actor = api.m5ObservedPose();
      if (Number(d.renderedFrames) <= frame + 3 || Number(d.pendingChunks) !== 0 || Number(d.loadedChunks) !== 25 ||
          !actor.onGround || !coverage.floor || !coverage.body || (owner && !coverage.sections.includes(owner))) return false;
      return { actor, manifest: coverage.manifest, owners: Number(d.loadedChunks), upperOwners: Number(d.upperGpuOwners),
        upperBytes: Number(d.upperGpuBytes), error: canvas.getContext('webgl2').getError() };
    }, { frame, owner }, { timeout: large ? 75000 : 35000 }).catch(async error => {
      const coverage = await page.evaluate(() => ({ evidence: window.__mythwroughtTest.sandsTileEvidence(),
        stream: { ...document.querySelector('#scene').dataset } }));
      throw new Error('Desert tile view stopped ' + JSON.stringify({ name, actor: await pose(), coverage, errors }), { cause: error });
    });
    const result = await ready.jsonValue();
    await ready.dispose();
    if (distant) Object.assign(result, await page.evaluate(() => {
      const api = window.__mythwroughtTest, evidence = api.sandsTileEvidence(), d = document.querySelector('#scene').dataset;
      return { distant: evidence.distant, nearKeys: api.snapshot().chunks.toSorted(), drawnFar: Number(d.veilreachDistanceVertices) };
    }));
    assert.equal(result.manifest, native.identity.manifestSha);
    assert.equal(result.actor.seed, seed);
    assert.equal(result.error, 0);
    assert.ok(result.upperOwners <= 8 && result.upperBytes <= 7077888);
    if (camera) assert.ok(Math.abs(result.actor.feet - camera[1]) < .12);
    const file = name + '.png';
    return { ...result, file, sha256: sha(await page.screenshot({ path: resolve(out, file) })) };
  }
  async function walk(key, target, sign) {
    await page.evaluate(() => {
      window.__sandsWalkSamples = { frames: 0, missingSupport: 0, maximumOwners: 0, centers: new Set() };
    });
    await page.keyboard.down(key);
    try {
      const ready = await page.waitForFunction(({ target: [x, feet, z], sign }) => {
        const api = window.__mythwroughtTest, actor = api.m5ObservedPose(), canvas = document.querySelector('#scene');
        const coverage = api.sandsTileEvidence(), owners = Number(canvas.dataset.loadedChunks), samples = window.__sandsWalkSamples;
        samples.frames++;
        samples.missingSupport += Number(!coverage.floor || !coverage.body);
        samples.maximumOwners = Math.max(samples.maximumOwners, owners);
        samples.centers.add(Math.floor(actor.x / 16) + ',' + Math.floor(actor.z / 16));
        if (!actor.onGround || actor.creative || Math.abs(actor.feet - feet) >= .12 ||
            Math.abs(actor.z - z - .5) >= .12 || (x + .5 - actor.x) * sign > .14) return false;
        return { actor, owners, error: canvas.getContext('webgl2').getError(), ...samples, centers: [...samples.centers] };
      }, { target, sign }, { timeout: distant || continuousPyramid ? 120000 : 45000 });
      const result = await ready.jsonValue();
      await ready.dispose();
      assert.ok(result.owners <= 25 && result.owners > 0);
      assert.ok(result.frames > 5 && result.centers.length >= 2 && result.maximumOwners === 25);
      assert.equal(result.missingSupport, 0);
      assert.equal(result.error, 0);
      return result;
    } catch (error) {
      throw new Error('Desert tile walk stopped ' + JSON.stringify({ key, target, actor: await pose() }), { cause: error });
    } finally {
      await page.keyboard.up(key);
    }
  }
  let distantProof;
  if (distant) {
    const { camera, intermediate, yaw, pitch } = distant;
    const without = await view('distant-control', camera, { yaw, pitch });
    await page.evaluate(() => window.__mythwroughtTest.sandsDistantEnabled(true));
    const withVista = await view('distant-pyramid', camera, { yaw, pitch });
    assert.equal(without.distant.landmarkVertices, 0);
    assert.ok(withVista.distant.landmarkVertices > 0, JSON.stringify(withVista));
    assert.equal(withVista.distant.skyVertices, without.distant.skyVertices);
    assert.equal(withVista.drawnFar, withVista.distant.skyVertices + withVista.distant.landmarkVertices);
    assert.ok(withVista.distant.bytes <= distant.maxBytes);
    assert.equal(withVista.upperOwners, without.upperOwners);
    assert.equal(withVista.upperBytes, without.upperBytes);
    assert.deepEqual(withVista.nearKeys, without.nearKeys);
    let crossing;
    if (intermediate) {
      await page.evaluate(angle => window.__mythwroughtTest.setOrientation(angle, 0), heading);
      const forward = await walk('w', intermediate, 1);
      const closer = await view('distant-closer', null, { yaw, pitch });
      assert.ok(closer.distant.landmarkVertices > 0 && closer.distant.landmarkVertices !== withVista.distant.landmarkVertices);
      assert.ok(closer.distant.bytes <= distant.maxBytes);
      assert.notDeepEqual(closer.nearKeys, withVista.nearKeys);
      await page.evaluate(angle => window.__mythwroughtTest.setOrientation(angle, 0), heading);
      const reverse = await walk('s', camera, -1);
      crossing = { intermediate, closer, forward, reverse };
    }
    await page.evaluate(() => window.__mythwroughtTest.sandsDistantEnabled(false));
    const returned = await view('distant-return', camera, { yaw, pitch });
    assert.deepEqual(returned.distant, without.distant);
    assert.deepEqual(returned.nearKeys, without.nearKeys);
    distantProof = { camera, without, withVista, returned, ...crossing, cached: distant.stats,
      packetSha256: sha(distant.packed), sourceSha256: distant.sourceSha256, injectedSha256: sha(distant.injected) };
  }
  for (const [index, scene] of (distant ? [] : scenes).entries()) {
    let lowView;
    if (scene.overview) {
      const { camera, yaw, pitch, owner } = scene.overview;
      lowView = await view('low-vista-' + index, camera, { yaw, pitch, owner: approachVistas ? owner : undefined });
      assert.equal(lowView.upperOwners > 0, approachVistas);
    }
    const entry = await view('entry-' + index, scene.entry, { pitch: .24, owner: scene.approachOwners[0] });
    await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), heading);
    const forward = await walk('w', scene.chamber, direction);
    const chamber = await view('chamber-' + index, null, { owner: scene.approachOwners[1] });
    if (continuousPyramid) {
      const [x, feet, z] = scene.chamber;
      const samples = [[x, feet - 1, z], [x, feet, z], [x, feet + 1, z], [x, feet + 7, z], [x + 10, feet + 1, z]];
      chamber.blocks = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), samples);
      assert.deepEqual(chamber.blocks, [261, 0, 0, 262, 261]);
    }
    const reverse = await walk('s', scene.entry, -direction);
    const crest = await view('crest-' + index, scene.crest, { owner: scene.crestOwner, pitch: -.35 });
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)),
      [scene.lower.slice(0, 3), scene.upper.slice(0, 3)]);
    assert.deepEqual(ids, [scene.lower[3], scene.upper[3]]);
    results.push({ scene, ...(lowView ? { lowView } : {}), entry, forward, chamber, reverse, crest, ids });
  }
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes('-world-'))), []);
  assert.deepEqual(errors, []);
  await writeFile(resolve(out, 'report.json'), JSON.stringify({ original: gameRevision, profileBase: native.identity.sourceBase, seed,
    ...(large ? { site: large.site, nativeMovement: large.movement, baseProfile: large.baseProfile } : { tiles }),
    manifest: native.identity.manifestSha, counts: native.counts, originalSha256: sha(original), injectedSha256: sha(injected),
    ...(distantProof ? { distantProof } : {}),
    ...(approachPlanner ? { approachPlanner: { source: approachPlanner.sourceSha256, candidate: approachPlanner.injectedSha256 } } : {}),
    chromium: browser.version(), diagnostics: [...diagnostics], results }, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function prepareDistantVista() {
  const { x, z } = large.site, { maxY } = large;
  const baseline = new P.FourRegionWorld(seed, large.baseProfile), baseSave = JSON.stringify(baseline.save());
  let camera;
  const offsets = continuousPyramid ? [[-88, -32], [0, -96], [96, 0], [-80, 0]] :
    [-64, -62, -66, -60, -68].flatMap(dx => [0, -3, 3, -6, 6, -9, 9].map(dz => [dx, dz]));
  for (const [dx, dz] of offsets) {
    for (let feet = 17; feet >= 5; feet--) {
      const a = x + dx, b = z + dz;
      if (V.collides(large.world, a + .5, feet + .01, b + .5) || !V.collides(large.world, a + .5, feet - .02, b + .5)) continue;
      camera = [a, feet, b];
      break;
    }
    if (camera) break;
  }
  assert.ok(camera, 'No supported distant pyramid vista');
  const [a, feet, b] = camera, eye = [a + .5, feet + 1.55, b + .5];
  const intermediate = continuousPyramid ? null : [x - 47, 11, z];
  if (intermediate) {
    assert.ok(!V.collides(large.world, intermediate[0] + .5, intermediate[1] + .01, b + .5));
    assert.ok(V.collides(large.world, intermediate[0] + .5, intermediate[1] - .02, b + .5));
  }
  const yaw = Math.atan2(x - a, z - b), pitch = Math.atan2((maxY + feet) / 2 - eye[1], Math.hypot(x - a, z - b));
  const module = continuousPyramid ? { ...large.site, maxY } : large.site;
  const vista = createP0FastVista(baseline, large.world, [module], { eye, snapshotCurrent: () => baseline.edits.size === 0,
    ...(continuousPyramid ? { ground: false, monumentMaterial: 261, baseCells: large.cells.filter(([, y]) => y < large.floor) } : {}) });
  const packed = Buffer.from(vista.copyVertices().buffer);
  assert.equal(JSON.stringify(baseline.save()), baseSave);
  const source = await readFile(resolve(root, 'src/veilreach/distance.mjs'), 'utf8');
  const { VEILREACH_DISTANCE_MAX_BYTES: maxBytes } = await import(pathToFileURL(resolve(root, 'src/veilreach/distance.mjs')).href);
  const replacements = new Map([
    ["  let identity=null,terrain=null,buffer=null,count=0,drawKey='';", `  let identity=null,terrain=null,buffer=null,count=0,drawKey='';
  const emptyStats={skyVertices:0,landmarkVertices:0,landmarkBytes:0,bytes:0};
  let sandsStats=emptyStats;`],
    ["    drawKey='';", "    drawKey='';\n    sandsStats=emptyStats;"],
    ['Object.freeze({invalidate,draw(', 'Object.freeze({invalidate,sandsStats:()=>sandsStats,draw('],
    ["    const key=[cx,cz,...detailed.map(c=>c.key).sort()].join('|');", `    const vista=world.sandsDistantVista,useVista=vista?.use(player)===true;
    const key=[cx,cz,...detailed.map(c=>c.key).sort(),...(useVista?['sands',...[...chunks.keys()].sort()]:[])].join('|');`],
    ['        const mesh=farSkyMesh(terrain,cx*16+8,cz*16+8,detailed);', `        const sky=farSkyMesh(terrain,cx*16+8,cz*16+8,detailed);
        const {mesh,landmarkVertices,landmarkBytes}=useVista?composeP0VeilreachVista({sky,packed:vista.packed,ranges:vista.ranges,
          chunks,maxBytes:VEILREACH_DISTANCE_MAX_BYTES,material:VEILREACH_DISTANCE_OFFSET}):{mesh:sky,landmarkVertices:0,landmarkBytes:0};`],
    ['        drawKey=key;', '        drawKey=key;\n        sandsStats={skyVertices:sky.length/9,landmarkVertices,landmarkBytes,bytes:mesh.byteLength};'],
    ['    if(!buffer||!count)return 0;', '    if(drawKey!==key&&sandsStats.landmarkVertices)return 0;\n    if(!buffer||!count)return 0;']
  ]);
  let injected = source;
  for (const [from, to] of replacements) {
    assert.equal(injected.split(from).length, 2, from);
    injected = injected.replace(from, to);
  }
  injected = `import { composeP0VeilreachVista } from '${assets}src/manual-biomes/forgotten-sands-veilreach-vista.mjs';\n` + injected;
  return { camera, intermediate, yaw, pitch, packed, ranges: vista.ranges, stats: vista.stats, maxBytes, injected, sourceSha256: sha(source) };
}

function findLowPyramidView(world, x, z, V, H, width) {
  const offsets = [0, -3, 3, -6, 6, -9, 9];
  const shifts = width === 63 ? [-43, -41, -39, -37, -35] : [29, 27, 25, 23, 21];
  for (const dx of shifts) for (const dz of offsets) {
    const a = x + dx, b = z + dz;
    for (let feet = 15; feet >= 5; feet--) {
      const eye = [a + .5, feet + 1.55, b + .5];
      if (V.collides(world, eye[0], feet + .01, eye[2]) || !V.collides(world, eye[0], feet - .02, eye[2])) continue;
      for (let level = 21; level <= 36; level++) for (const side of offsets) {
        const aim = [x + (width === 63 ? -17 : 7), level, z + side];
        const direction = aim.map((coordinate, axis) => coordinate + .5 - eye[axis]);
        const hit = V.raycast(world, eye, direction, 35)?.hit;
        if (!hit || Math.max(Math.abs(hit[0] - x), Math.abs(hit[2] - z)) > (width - 1) / 2) continue;
        const owner = H.physicalRegionAt(...hit);
        if (H.runtimeSectionForY(hit[1]) !== 1 || Math.abs(owner.cx - Math.floor(a / 16)) > 1 ||
          Math.abs(owner.cz - Math.floor(b / 16)) > 1) continue;
        const [u, v, w] = direction;
        return { camera: [a, feet, b], target: hit, owner: owner.key, yaw: Math.atan2(u, w), pitch: Math.atan2(v, Math.hypot(u, w)) };
      }
    }
  }
  return null;
}
