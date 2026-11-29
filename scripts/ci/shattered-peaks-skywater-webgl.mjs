// Original-game rendering of detached upper-section terrain from supported cameras.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { ShatteredPeaksStrataWorld } from '../../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyEmeraldEye, surveySkywaterPool } from '../../src/manual-biomes/shattered-peaks-skywater.mjs';
import { openThousandFallsWitness, surveyThousandFalls } from '../../src/manual-biomes/shattered-peaks-thousand-falls.mjs';
import { openFrozenCascadeWitness, surveyFrozenCascade } from '../../src/manual-biomes/shattered-peaks-frozen-cascade.mjs';
import { surveySkyshard } from '../../src/manual-biomes/shattered-peaks-skyshard.mjs';
import { surveyTitansArch } from '../../src/manual-biomes/shattered-peaks-titans-arch.mjs';
import { surveyKingsCairn } from '../../src/manual-biomes/shattered-peaks-kings-cairn.mjs';
import { openFallenBellWitness, surveyFallenBell } from '../../src/manual-biomes/shattered-peaks-fallen-bell.mjs';
import { openThreeSentinelsWitness, surveyThreeSentinels } from '../../src/manual-biomes/shattered-peaks-three-sentinels.mjs';
import { collides, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';

const emerald = process.argv.includes('--emerald-eye');
const falls = process.argv.includes('--thousand-falls');
const cascade = process.argv.includes('--frozen-cascade');
const root = process.cwd(), seed = emerald ? -743 : 179, x = -361, z = 34;
const releaseRoot = cascade && process.env.UNIFIED_GAME_SOURCE ? resolve(process.env.UNIFIED_GAME_SOURCE) : root;
if (releaseRoot !== root) assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: releaseRoot, encoding: 'utf8' }).trim(),
  'e237994d21538461584ce29cffd3ba770f8c71a4');
const crystal = process.argv.includes('--skyshard'), arch = process.argv.includes('--titans-arch');
const gameplay = process.argv.includes('--cairn-gameplay');
const cairn = gameplay || process.argv.includes('--kings-cairn');
const bell = process.argv.includes('--fallen-bell');
const sentinels = process.argv.includes('--three-sentinels');
assert.ok([crystal, arch, cairn, bell, sentinels, emerald, falls, cascade].filter(Boolean).length <= 1, 'Choose one Peaks fixture');
const solid = crystal || arch || cairn || bell || sentinels || cascade;
const archSite = { x: -656, z: 128, axis: 'x' };
const cairnSite = { x: -661, z: 109, axis: 'z' };
const bellSite = { x: -662, z: 103, axis: 'z' };
const sentinelSite = { x: -658, z: 105, axis: 'z' };
const emeraldSite = { x: -388, z: 63, axis: 'z', offset: -1 };
const fallsSite = { x: -654, z: 136, turn: 2 };
const cascadeSite = { x: -388, z: -154, turn: 3 };
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', gameplay ? 'shattered-peaks-cairn-gameplay' : crystal ? 'shattered-peaks-skyshard' :
  arch ? 'shattered-peaks-titans-arch' : cairn ? 'shattered-peaks-kings-cairn' :
    bell ? 'shattered-peaks-fallen-bell' : sentinels ? 'shattered-peaks-three-sentinels' :
      emerald ? 'shattered-peaks-emerald-eye' : falls ? 'shattered-peaks-thousand-falls' :
        cascade ? 'shattered-peaks-frozen-cascade' : 'shattered-peaks-skywater');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = new ShatteredPeaksStrataWorld(seed);
const study = crystal ? surveySkyshard(terrain, -46, -1) : arch ? surveyTitansArch(terrain, archSite) :
  cairn ? surveyKingsCairn(terrain, cairnSite) : bell ? surveyFallenBell(terrain, bellSite) :
    sentinels ? surveyThreeSentinels(terrain, sentinelSite) :
    emerald ? surveyEmeraldEye(terrain, emeraldSite) : falls ? surveyThousandFalls(terrain, fallsSite) :
      cascade ? surveyFrozenCascade(terrain, cascadeSite) : surveySkywaterPool(terrain, x, z);
assert.equal(study.cells.length, crystal ? 76 : arch ? 210 : cairn ? 48 : bell ? 124 : sentinels ? 88 : emerald ? 23 :
  falls ? 39 : cascade ? 35 : 9);
const [sx, sz] = crystal ? [-376, -6] : arch ? [-662, 141] : cairn ? [study.route[5][0], study.route[5][2]] :
  bell ? [study.route[2][0], study.route[2][2]] : sentinels ? [-653, 105] : emerald ? [-391, 63] : falls ? [-665, 136] :
    cascade ? [-391, -162] : study.shores[0];
const camera = [sx, terrain.terraceColumn(sx, sz).topY + 1, sz];
const fallTargets = falls ? [[-656, 38, 138], [-658, 36, 136], [-656, 38, 134]] : null;
const target = crystal ? [-366, 49, -6] : arch ? [-656, 49, 128] : cairn ? study.crown :
  bell ? [study.lip[0], study.lip[1] - 1, study.lip[2]] : sentinels ? study.heads[1] : falls ? fallTargets[1] :
    cascade ? study.faces.at(-1) : study.origin;
const aim = arch ? [-656, 43, 128] : target;
const expectedId = solid ? study.cells.find(row => target.every((value, i) => row[i] === value))[3] : 76;
const expectedOwners = solid || emerald || falls ? [...new Set(study.cells.map(([a, y, b]) =>
  runtimeMeshKey(Math.floor(a / 16), Math.floor(b / 16), runtimeSectionForY(y))))].sort() : [];
if (sentinels) {
  const world = openThreeSentinelsWitness(terrain, study), [x, feet, z] = camera, eye = [x + .5, feet + 1.55, z + .5];
  assert.ok(!collides(world, x + .5, feet + .01, z + .5) && collides(world, x + .5, feet - .02, z + .5));
  for (const head of study.heads) assert.deepEqual(raycast(world, eye, head.map((value, i) => value + .5 - eye[i]), 24)?.hit, head);
}
if (bell) {
  const eye = [sx + .5, camera[1] + 1.55, sz + .5], world = openFallenBellWitness(terrain, study);
  assert.deepEqual(raycast(world, eye, target.map((value, axis) => value + .5 - eye[axis]), 5)?.hit, target);
}
if (cascade) {
  const [a, feet, b] = camera, eye = [a + .5, feet + 1.55, b + .5];
  const world = openFrozenCascadeWitness(terrain, study);
  assert.deepEqual(raycast(world, eye, target.map((value, axis) => value + .5 - eye[axis]), 8)?.hit, target);
}
if (falls) {
  const world = openThousandFallsWitness(terrain, study), [a, feet, b] = camera, eye = [a + .5, feet + 1.55, b + .5];
  assert.ok(!collides(world, eye[0], feet + .01, eye[2]) && collides(world, eye[0], feet - .02, eye[2]));
  for (const point of fallTargets) {
    assert.equal(world.get(...point), 76);
    const hit = raycast(world, eye, point.map((value, i) => value + .5 - eye[i]), 24)?.hit;
    assert.ok(hit && hit[2] === point[2] && world.get(...hit) === 76);
  }
}
const game = await readFile(resolve(releaseRoot, 'src/main.mjs'), 'utf8'), marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
const releasedMount = releaseRoot === root ? 'const mountPeaksTerrain=terrain=>new Pack2LiveWorld(terrain);\n' : `
import { FourRegionWorld as CascadeWorld, fourRegionProfile as cascadeProfile } from './manual-biomes/profile-world.mjs';
import { VEILREACH_GENERATOR as cascadeGenerator } from './environment-ground.mjs';
function mountPeaksTerrain(terrain){
  const released=new CascadeWorld(terrain.seed,cascadeProfile(terrain.seed,cascadeGenerator));
  const get=(x,y,z)=>{
    const id=released.get(x,y,z);
    return id||y<20||released.environmentCaves.get(x,y,z)!==undefined?id:terrain.get(x,y,z);
  };
  const fixture=Object.create(released,{
    get:{value:get},naturalAndLandmarkBlock:{value:get},
    upperSourceProfile:{value:released.upperSourceProfile},
    upperNaturalRevision:{value:released.upperNaturalRevision},
    upperNaturalOccupied:{value:key=>released.upperNaturalOccupied(key)||terrain.upperNaturalOccupied(key)},
    upperSupportedCells:{value:(...cell)=>released.upperSupportedCells(...cell)},
    set:{value(){throw Error('Cascade fixture is read-only');}},save:{value(){throw Error('Cascade fixture is read-only');}}
  });
  return new Pack2LiveWorld(fixture);
}
`;
const injected = releasedMount + "import { ShatteredPeaksStrataWorld } from './manual-biomes/shattered-peaks-strata.mjs';\n" +
  "import { surveyEmeraldEye, surveySkywaterPool, openSkywaterPoolWitness } from './manual-biomes/shattered-peaks-skywater.mjs';\n" +
  (falls ? "import { surveyThousandFalls } from './manual-biomes/shattered-peaks-thousand-falls.mjs';\n" : '') +
  (cascade ? "import { openFrozenCascadeWitness, surveyFrozenCascade } from './manual-biomes/shattered-peaks-frozen-cascade.mjs';\n" : '') +
  "import { openSkyshardWitness, surveySkyshard } from './manual-biomes/shattered-peaks-skyshard.mjs';\n" +
  "import { openTitansArchWitness, surveyTitansArch } from './manual-biomes/shattered-peaks-titans-arch.mjs';\n" +
  "import { openKingsCairnWitness, surveyKingsCairn } from './manual-biomes/shattered-peaks-kings-cairn.mjs';\n" +
  (bell ? "import { openFallenBellWitness, surveyFallenBell } from './manual-biomes/shattered-peaks-fallen-bell.mjs';\n" : '') +
  "import { openThreeSentinelsWitness, surveyThreeSentinels } from './manual-biomes/shattered-peaks-three-sentinels.mjs';\n" +
  "import { VoxelWorld as CairnVoxelWorld } from './voxel.mjs';\n" +
  `function openCairnFixture(terrain,site){
    const witness=openKingsCairnWitness(terrain,surveyKingsCairn(terrain,site));
    if(!${gameplay})return witness;
    return Object.create(witness,{
      get:{value:CairnVoxelWorld.prototype.get},set:{value:CairnVoxelWorld.prototype.set}
    });
  }\n` +
  game.replace(marker, marker + `\n    const mode=developerWorldFixtures&&new URLSearchParams(location.search).get('peaks-proof');
    if(mode){
      const terrain=new ShatteredPeaksStrataWorld(${seed});
      storageReadOnly=true;
      if(mode==='formed')return mountPeaksTerrain(${arch ?
        `openTitansArchWitness(terrain,surveyTitansArch(terrain,${JSON.stringify(archSite)}))` :
        cairn ? `openCairnFixture(terrain,${JSON.stringify(cairnSite)})` :
          bell ? `openFallenBellWitness(terrain,surveyFallenBell(terrain,${JSON.stringify(bellSite)}))` :
          sentinels ? `openThreeSentinelsWitness(terrain,surveyThreeSentinels(terrain,${JSON.stringify(sentinelSite)}))` :
            cascade ? `openFrozenCascadeWitness(terrain,surveyFrozenCascade(terrain,${JSON.stringify(cascadeSite)}))` :
              'openSkyshardWitness(terrain,surveySkyshard(terrain,-46,-1))'});
      return mode==='wet'?openSkywaterPoolWitness(terrain,${emerald ? `surveyEmeraldEye(terrain,${JSON.stringify(emeraldSite)})` :
        falls ? `surveyThousandFalls(terrain,${JSON.stringify(fallsSite)})` : `surveySkywaterPool(terrain,${x},${z})`}):mountPeaksTerrain(terrain);
    }`);
const entry = releaseRoot === root ? injected : injected.replaceAll("from './manual-biomes/shattered-peaks-", "from '/__peaks/src/manual-biomes/shattered-peaks-");
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const regional = path.startsWith('/__peaks/'), base = regional ? root : releaseRoot;
    const file = resolve(base, '.' + (regional ? path.slice('/__peaks'.length) : path === '/' ? '/index.html' : path));
    if (!file.startsWith(base + sep)) throw Error('Outside fixture checkout');
    const bytes = path === '/src/main.mjs' ? entry : await readFile(file);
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
  const rows = [], errors = [], diagnostics = new Set();
  let edits;
  for (const mode of gameplay ? ['formed'] : solid ? ['bare', 'formed'] : ['dry', 'wet']) {
    const viewport = solid || emerald || falls ? { width: 824, height: 392 } : { width: 956, height: 440 };
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?peaks-proof=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const fence = await page.evaluate(({ camera, origin }) => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      const frame = Number(d.renderedFrames ?? 0);
      api.teleportCave(...camera);
      api.aimAt(...origin);
      return frame;
    }, { camera, origin: aim });
    const wetOwners = mode === 'wet' ? emerald || falls ? expectedOwners.length : 1 : 0;
    const requiredOwners = mode === 'formed' || mode === 'wet' ? expectedOwners : [];
    const settled = await page.waitForFunction(({ camera: [x, feet, z], fence, wetOwners, requiredOwners }) => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      const center = Math.floor(x / 16) + ',' + Math.floor(z / 16), pose = api.m5ObservedPose();
      return d.chunkCenter?.startsWith(center + '|') && Number(d.renderedFrames) > fence + 4 &&
        Number(d.pendingChunks) === 0 && Number(d.loadedChunks) === 25 && Number(d.waterSections) === wetOwners &&
        pose.onGround && Math.abs(pose.feet - feet) < .12 && requiredOwners.every(key => api.snapshot().chunks.includes(key));
    }, { camera, fence, wetOwners, requiredOwners }, { timeout: falls || cascade ? 60000 : 30000 }).catch(async error => {
      const seen = await page.evaluate(([x, feet, z]) => {
        const d = document.querySelector('#scene').dataset, api = window.__mythwroughtTest, state = api.snapshot();
        return { center: d.chunkCenter, phase: d.renderedFrames, owners: state.chunks,
          waterOwners: Number(d.waterSections), pending: state.pending, pose: api.m5ObservedPose(),
          support: api.block(x, feet - 1, z), body: api.block(x, feet, z) };
      }, camera);
      throw new Error('Peaks water scene did not settle ' + JSON.stringify({ mode, wetOwners, requiredOwners, seen, errors }), { cause: error });
    });
    await settled.dispose();
    const state = await page.evaluate(({ origin, expectedOwners }) => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset, api = window.__mythwroughtTest;
      return { id: api.block(...origin), pose: api.m5ObservedPose(), owners: Number(d.loadedChunks),
        waterOwners: Number(d.waterSections), upperOwners: Number(d.upperGpuOwners), upperBytes: Number(d.upperGpuBytes),
        targetText: document.querySelector('#targetInfo').textContent,
        witnessOwners: api.snapshot().chunks.filter(key => expectedOwners.includes(key)).sort(),
        error: canvas.getContext('webgl2').getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    }, { origin: target, expectedOwners });
    assert.equal(state.pose.seed, seed);
    assert.equal(state.id, mode === 'wet' || mode === 'formed' ? expectedId : terrain.get(...target));
    assert.ok(state.pose.onGround && Math.abs(state.pose.feet - camera[1]) < .12);
    assert.equal(state.error, 0);
    assert.ok(state.upperOwners <= 8 && state.upperBytes <= 7077888);
    if (mode === 'formed' || mode === 'wet') assert.deepEqual(state.witnessOwners, expectedOwners);
    assert.deepEqual(state.worldKeys, []);
    if (sentinels) {
      state.heads = await page.evaluate(heads => heads.map(head => window.__mythwroughtTest.block(...head)), study.heads);
      assert.deepEqual(state.heads, study.heads.map(point => mode === 'formed' ? expectedId : terrain.get(...point)));
    }
    if (falls) {
      state.falls = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), fallTargets);
      assert.deepEqual(state.falls, fallTargets.map(point => mode === 'wet' ? 76 : terrain.get(...point)));
    }
    const file = mode + '.png', screenshot = await page.screenshot({ path: resolve(out, file) });
    rows.push({ mode, file, sha256: digest(screenshot), ...state });
    if (bell) {
      if (mode === 'formed') assert.match(state.targetText, /Alpine slate/i);
      rows.at(-1).walks = await crossLandmark(page, study.route, { name: 'Fallen Bell', axis: 'z', far: study.route.at(-3) });
    }
    if (cascade && mode === 'formed') {
      assert.match(state.targetText, /glacier ice/i);
      rows.at(-1).walks = await crossLandmark(page, study.route, { name: 'Frozen Cascade', axis: 'x', far: study.route.at(-1) });
    }
    if (gameplay) {
      const stage = cell => page.evaluate(cell => {
        const canvas = document.querySelector('#scene'), d = canvas.dataset;
        return { id: window.__mythwroughtTest.block(...cell), batches: Number(d.meshEditBatches),
          upperBytes: Number(d.upperGpuBytes), upperOwners: Number(d.upperGpuOwners), owners: Number(d.loadedChunks),
          changedOwners: d.lastEditedChunks.split(';').filter(Boolean), error: canvas.getContext('webgl2').getError(),
          worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      }, cell);
      async function aimAt(cell) {
        await page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), cell);
        const ready = await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
          cell.join(','), { timeout: 10000 });
        await ready.dispose();
      }
      async function changed(cell, id, prior) {
        const ready = await page.waitForFunction(({ cell, id, batches }) =>
          window.__mythwroughtTest.block(...cell) === id && Number(document.querySelector('#scene').dataset.meshEditBatches) > batches,
        { cell, id, batches: prior.batches }, { timeout: 15000 });
        await ready.dispose();
        const next = await stage(cell);
        const [x, y, z] = cell, owner = runtimeMeshKey(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y));
        assert.ok(next.changedOwners.includes(owner));
        assert.equal(next.owners, 25);
        assert.equal(next.error, 0);
        assert.deepEqual(next.worldKeys, []);
        assert.ok(next.upperOwners <= 8 && next.upperBytes <= 7077888);
        return next;
      }
      await aimAt(target);
      const before = await stage(target);
      await page.locator('#dig').click();
      const mined = await changed(target, 0, before);
      assert.notEqual(mined.upperBytes, before.upperBytes);
      await aimAt([target[0], target[1] - 1, target[2]]);
      const placement = await page.locator('#scene').getAttribute('data-target-place');
      assert.match(placement, /^-?\d+,-?\d+,-?\d+$/);
      const cell = placement.split(',').map(Number);
      assert.equal((await stage(cell)).id, 0);
      await page.locator('#place').click();
      const placed = await changed(cell, 3, mined);
      await aimAt(cell);
      await page.locator('#dig').click();
      const cleared = await changed(cell, 0, placed);
      assert.equal(cleared.upperBytes, mined.upperBytes);
      await page.evaluate(({ target, expectedId }) => window.__mythwroughtTest.placeFixture(...target, expectedId), { target, expectedId });
      const restored = await changed(target, expectedId, cleared);
      assert.equal(restored.upperBytes, before.upperBytes);
      edits = { before, mined, cell, placed, cleared, restored };
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  if (!gameplay) assert.notEqual(rows[0].sha256, rows[1].sha256);
  const report = { seed, chromium: browser.version(), origin: study.origin, target, camera,
    ...(falls ? { falls: study.falls, cells: study.cells.length, fallTargets } : {}),
    ...(cascade ? { cascade: { head: study.head, drop: study.drop, cells: study.cells.length, footings: study.footings.length } } : {}),
    originalSha256: digest(game), injectedSha256: digest(entry), diagnostics: [...diagnostics], rows, edits };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function crossLandmark(page, route, { name, axis, far }) {
  const near = route[0], walks = [], coordinate = axis === 'x' ? 0 : 2;
  await page.evaluate(start => window.__mythwroughtTest.teleportCave(...start), near);
  await page.locator('#scene').focus();
  for (const [start, end] of [[near, far], [far, near]]) {
    const direction = Math.sign(end[coordinate] - start[coordinate]);
    const standing = await page.waitForFunction(({ start: [x, feet, z], axis }) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && Math.abs(pose.x - x - .5) < (axis === 'x' ? .85 : .1) &&
        Math.abs(pose.z - z - .5) < (axis === 'z' ? .85 : .1) &&
        Math.abs(pose.feet - feet) < .12 && pose;
    }, { start, axis }, { timeout: 5000 }).catch(async error => {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw new Error(name + ' could not start from ' + JSON.stringify({ start, pose }), { cause: error });
    });
    const before = await standing.jsonValue();
    await standing.dispose();
    const yaw = axis === 'x' ? direction * Math.PI / 2 : direction > 0 ? 0 : Math.PI;
    await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), yaw);
    await page.keyboard.down('w');
    let after;
    try {
      const arrival = await page.waitForFunction(({ end: [x, feet, z], direction, axis }) => {
        const actor = window.__mythwroughtTest.m5ObservedPose();
        const side = axis === 'x' ? actor.z - z - .5 : actor.x - x - .5;
        const remaining = axis === 'x' ? x + .5 - actor.x : z + .5 - actor.z;
        if (!actor.onGround || actor.creative || Math.abs(actor.feet - feet) >= .12 ||
            Math.abs(side) >= .1 || remaining * direction > .17) return false;
        const canvas = document.querySelector('#scene');
        return { actor, owners: Number(canvas.dataset.loadedChunks), upper: Number(canvas.dataset.upperGpuOwners),
          error: canvas.getContext('webgl2').getError() };
      }, { end, direction, axis }, { timeout: 45000 });
      after = await arrival.jsonValue();
      await arrival.dispose();
    } catch (error) {
      const actor = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw new Error(name + ' crossing stopped at ' + JSON.stringify(actor), { cause: error });
    } finally {
      await page.keyboard.up('w');
    }
    assert.ok(after.owners <= 25 && after.owners > 0 && after.upper <= 8);
    assert.equal(after.error, 0);
    walks.push({ before, ...after });
  }
  return walks;
}
