// Pair the original game and detached desert surface plans on the same seed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { openDesertDuneWitness, surveyDesertDuneRelief } from '../../src/manual-biomes/forgotten-sands-dune-relief.mjs';
import { openDesertWorldwyrmWitness, surveyDesertWorldwyrm } from '../../src/manual-biomes/forgotten-sands-worldwyrm.mjs';
import { openThreeMoonObservatoryWitness, surveyThreeMoonObservatory } from '../../src/manual-biomes/forgotten-sands-three-moon-observatory.mjs';
import { openDesertDiscoveryWitness, surveyDesertDiscovery } from '../../src/manual-biomes/forgotten-sands-small-discoveries.mjs';
import { openHollowSunWitness, surveyHollowSun } from '../../src/manual-biomes/forgotten-sands-hollow-sun.mjs';
import { openDesertCelestialFormWitness, surveyDesertCelestialForm } from '../../src/manual-biomes/forgotten-sands-celestial-forms.mjs';
import { openDesertGlassScarWitness, prepareDesertGlassScarFlames, surveyDesertGlassScar }
  from '../../src/manual-biomes/forgotten-sands-glass-scar.mjs';
import { openLostOasisWitness, surveyLostOasis } from '../../src/manual-biomes/forgotten-sands-lost-oasis.mjs';
import { openTwinMawSentinelWitness, surveyTwinMawSentinel } from '../../src/manual-biomes/forgotten-sands-twin-maw.mjs';
import { openLostTempleWitness, surveyLostTemple } from '../../src/manual-biomes/forgotten-sands-lost-temple.mjs';
import { surveyDesertFallenGiant } from '../../src/manual-biomes/forgotten-sands-fallen-giant.mjs';
import { surveySandstoneArch } from '../../src/manual-biomes/forgotten-sands-sandstone-arch.mjs';
import { openDesertBasinWitness, surveyDesertBasin } from '../../src/manual-biomes/forgotten-sands-dry-basin.mjs';

const swim = process.argv.includes('--lost-oasis-swim');
const lostTemple = process.argv.includes('--lost-temple');
const fallenGiant = process.argv.includes('--fallen-giant');
const sandstoneArch = process.argv.includes('--sandstone-arch');
const dryBasin = process.argv.includes('--dry-basin');
const geology = fallenGiant || sandstoneArch;
const unifiedRelease = swim || lostTemple || geology || dryBasin;
const sourceCommit = dryBasin ? '9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f' :
  unifiedRelease ? 'e237994d21538461584ce29cffd3ba770f8c71a4' : P0_TILE_BASE;
const source = unifiedRelease ? process.env.UNIFIED_GAME_SOURCE : process.env.P0_CURRENT_SOURCE;
assert.ok(source, unifiedRelease ? 'Set UNIFIED_GAME_SOURCE to the pinned game release' : 'Set P0_CURRENT_SOURCE');
const root = resolve(source);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), sourceCommit);
const duneField = process.argv.includes('--dune-field');
const dunes = duneField || process.argv.includes('--dunes');
const duneRadius = duneField ? 64 : 24;
const fossil = process.argv.includes('--worldwyrm');
const observatory = process.argv.includes('--observatory');
const discoveries = process.argv.includes('--discoveries');
const hollow = process.argv.includes('--hollow-sun');
const spires = process.argv.includes('--singing-spires'), altar = process.argv.includes('--serpent-altars');
const glass = process.argv.includes('--glass-scar');
const lostOasis = swim || process.argv.includes('--lost-oasis');
const twinMaw = process.argv.includes('--twin-maw');
const celestialFamily = spires ? 'singing-spires' : altar ? 'serpent-altars' : null;
assert.ok([dunes, fossil, observatory, discoveries, hollow, spires, altar, glass, lostOasis, twinMaw, lostTemple, fallenGiant, sandstoneArch, dryBasin].filter(Boolean).length <= 1,
  'Choose one Desert fixture');
const landform = dunes || fossil || observatory || discoveries || hollow || glass || lostOasis || twinMaw || lostTemple || geology || dryBasin || celestialFamily !== null;
const scarSite = { x: 510, z: -75, axis: 'x' };
const oasisSite = { x: 566, z: 34, turn: 1 };
const fossilSite = { x: 711, z: -230, axis: 'z' };
const celestialSite = { x: spires ? 713 : 714, z: -241, axis: 'z', family: celestialFamily };
const observatorySite = { x: 700, z: -241 };
const sunSite = { x: 705, z: -238, axis: 'z' };
const twinMawSite = { x: 695, z: 141, axis: 'z' };
const templeSite = { x: 1559, z: 1336, axis: 'x' };
const giantSite = { x: 1429, z: 859, axis: 'x' };
const archSite = { x: 1732, z: 1059, axis: 'z' };
const basinSite = { x: 558, z: -157, axis: 'z' };
const discoverySites = [{ x: 693, z: -222, axis: 'x', family: 'exposed-fossil' },
  { x: 714, z: -222, axis: 'z', family: 'buried-fragment' }];
const researchPaths = new Set(['/src/manual-biomes/forgotten-sands-restored-ground.mjs',
  '/src/manual-biomes/forgotten-sands-dune-relief.mjs', '/src/manual-biomes/forgotten-sands-worldwyrm.mjs',
  '/src/manual-biomes/forgotten-sands-three-moon-observatory.mjs', '/src/manual-biomes/forgotten-sands-small-discoveries.mjs',
  '/src/manual-biomes/forgotten-sands-hollow-sun.mjs', '/src/manual-biomes/forgotten-sands-celestial-forms.mjs',
  '/src/manual-biomes/forgotten-sands-glass-scar.mjs', '/src/manual-biomes/forgotten-sands-lost-oasis.mjs',
  '/src/manual-biomes/forgotten-sands-twin-maw.mjs', '/src/manual-biomes/forgotten-sands-lost-temple.mjs',
  '/src/manual-biomes/forgotten-sands-fallen-giant.mjs', '/src/manual-biomes/forgotten-sands-sandstone-arch.mjs',
  '/src/manual-biomes/forgotten-sands-dry-basin.mjs']);
const [P, V, { physicalRegionAt }] = await Promise.all(['src/manual-biomes/profile-world.mjs', 'src/voxel.mjs', 'src/world-height.mjs']
  .map(file => import(pathToFileURL(resolve(root, file)).href)));
const seed = geology ? -743 : landform && !dunes && !lostOasis && !lostTemple && !dryBasin ? 42 : 10301;
const generator = lostTemple || geology || dryBasin ? (await import(pathToFileURL(resolve(root, 'src/environment-ground.mjs')).href)).VEILREACH_GENERATOR :
  P.M8_MOUNTAIN_GENERATOR;
const profile = P.fourRegionProfile(seed, generator);
const Restored = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight);
const restored = new Restored(seed, profile);
const baseline = landform ? restored : new P.FourRegionWorld(seed, profile);
const relief = dunes ? surveyDesertDuneRelief(restored, 510, -75, { radius: duneRadius }) : null;
const formation = fossil ? surveyDesertWorldwyrm(restored, fossilSite) : null;
const monument = observatory ? surveyThreeMoonObservatory(restored, observatorySite) : null;
const finds = discoveries ? discoverySites.map(site => surveyDesertDiscovery(restored, site)) : [];
const sun = hollow ? surveyHollowSun(restored, sunSite) : null;
const celestial = celestialFamily ? surveyDesertCelestialForm(restored, celestialSite) : null;
const scar = glass ? surveyDesertGlassScar(restored, scarSite) : null;
const oasis = lostOasis ? surveyLostOasis(restored, oasisSite) : null;
const sentinel = twinMaw ? surveyTwinMawSentinel(restored, twinMawSite) : null;
const temple = lostTemple ? surveyLostTemple(restored, templeSite) : null;
const giant = fallenGiant ? surveyDesertFallenGiant(restored, giantSite) : null;
const arch = sandstoneArch ? surveySandstoneArch(restored, archSite) : null;
const basin = dryBasin ? surveyDesertBasin(restored, basinSite) : null;
let candidate = restored;
if (dunes) candidate = openDesertDuneWitness(restored, relief);
if (fossil) candidate = openDesertWorldwyrmWitness(restored, formation);
if (observatory) candidate = openThreeMoonObservatoryWitness(restored, monument);
if (discoveries) candidate = openDesertDiscoveryWitness(restored, { cells: finds.flatMap(find => find.cells) });
if (hollow) candidate = openHollowSunWitness(restored, sun);
if (celestialFamily) candidate = openDesertCelestialFormWitness(restored, celestial);
if (glass) candidate = openDesertGlassScarWitness(restored, scar);
if (lostOasis) candidate = openLostOasisWitness(restored, oasis);
if (twinMaw) candidate = openTwinMawSentinelWitness(restored, sentinel, physicalRegionAt);
if (lostTemple) candidate = openLostTempleWitness(restored, temple);
if (fallenGiant) candidate = openDesertDiscoveryWitness(restored, giant);
if (sandstoneArch) candidate = openDesertDiscoveryWitness(restored, arch);
if (dryBasin) candidate = openDesertBasinWitness(restored, basin);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const swimFixtures = [
  { seed, site: oasisSite, banks: [[568, 5, 29], [568, 5, 39]] },
  { seed: -2026, site: { x: 1021, z: -1497, turn: 1 }, banks: [[1018, 6, -1500], [1018, 6, -1492]] }
];
const nativeSwims = swim ? await verifyOasisSwimming() : [];

async function verifyOasisSwimming() {
  const [{ Pack2LiveWorld }, { stepPlayer, waterImmersion, waterHeadImmersion }] = await Promise.all(
    ['src/pack2-world.mjs', 'src/physics.mjs'].map(file => import(pathToFileURL(resolve(root, file)).href)));
  const rows = [];
  for (const fixture of swimFixtures) {
    const { seed, site, banks } = fixture;
    const terrain = new Restored(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const plan = surveyLostOasis(terrain, site), wetCells = plan.water;
    const released = new Pack2LiveWorld(new P.FourRegionWorld(seed, terrain.generationProfile));
    const before = new Pack2LiveWorld(terrain), after = new Pack2LiveWorld(openLostOasisWitness(terrain, plan));
    assert.equal(wetCells.length, 49);
    for (const point of wetCells) {
      assert.equal(after.get(...point), 76);
      assert.deepEqual(after.getPack2State(...point), released.getPack2State(...point));
    }
    for (const [column, cells] of terrain._oasisNear(site.x, site.z).columns) {
      const [x, z] = column.split(',').map(Number);
      for (const y of cells.keys()) assert.equal(after.get(x, y, z), released.get(x, y, z));
    }
    const results = [before, after].map(world => [banks, [...banks].reverse()].map(([start, end]) => {
      const direction = Math.sign(end[2] - start[2]);
      const [x, feet, z] = start;
      const player = { x: x + .5, feet, z: z + .5, yaw: direction > 0 ? 0 : Math.PI, pitch: 0,
        onGround: true, vX: 0, vY: 0, vZ: 0, coyote: 0, jumpBuffer: 0 };
      assert.equal(waterImmersion(world, player), 0);
      assert.ok(V.collides(world, player.x, feet - .02, player.z));
      let frames = 0, wetFrames = 0, peak = 0;
      while ((end[2] + .5 - player.z) * direction > .12 && frames < 340) {
        if (wetFrames && Math.abs(player.z - end[2] - .5) < 4) player.pitch = -.55;
        stepPlayer(world, player, { forward: 1 }, 1 / 60);
        const immersion = waterImmersion(world, player);
        if (immersion >= .35) wetFrames++;
        peak = Math.max(peak, immersion);
        assert.equal(waterHeadImmersion(world, player), 0);
        assert.equal(V.collides(world, player.x, player.feet, player.z), false);
        frames++;
      }
      for (let settle = 0; settle < 20; settle++) stepPlayer(world, player, {}, 1 / 60);
      assert.ok(frames < 340 && wetFrames >= 70 && peak > .5);
      assert.ok(player.onGround && Math.abs(player.feet - end[1]) < .12 && Math.abs(player.z - end[2] - .5) < .24);
      assert.equal(waterImmersion(world, player), 0);
      return { frames, wetFrames, peak };
    }));
    assert.deepEqual(results[0], results[1]);
    assert.equal(terrain.edits.size, 0);
    rows.push({ seed, banks, water: wetCells.length, traversals: results[1] });
  }
  return rows;
}

function cameraFor(cell) {
  const [x, y, z] = cell;
  for (const [dx, dz] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, 2], [2, -2]]) {
    for (const feet of [y + 1, y + 2, y, y - 1]) {
      const camera = [x + dx, feet, z + dz];
      const eye = [camera[0] + .5, feet + 1.55, camera[2] + .5];
      const direction = [x + .5, y + .94, z + .5].map((value, axis) => value - eye[axis]);
      if (![baseline, candidate].every(world => !V.collides(world, eye[0], feet + .01, eye[2]) &&
          V.collides(world, eye[0], feet - .02, eye[2]) &&
          V.raycast(world, eye, direction, 6)?.hit.every((value, axis) => value === cell[axis]))) continue;
      const [a, b, c] = direction;
      return { camera, angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))] };
    }
  }
  return null;
}
const scenes = [];
if (basin) {
  const camera = basin.route[14], cell = camera;
  const before = baseline.get(...cell), after = candidate.get(...cell);
  assert.notEqual(before, V.BLOCK.AIR);
  assert.equal(after, V.BLOCK.AIR);
  scenes.push({ name: 'dry-basin', cell, camera, before, after, angles: [0, -.25] });
}
if (arch) {
  const camera = arch.route[4], cell = [1732, 17, 1058];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const [a, b, c] = cell.map((coordinate, axis) => coordinate + .5 - eye[axis]);
  assert.deepEqual(V.raycast(candidate, eye, [a, b, c], 6)?.hit, cell);
  const before = baseline.get(...cell), after = candidate.get(...cell);
  assert.deepEqual([before, after], [V.BLOCK.AIR, 261]);
  scenes.push({ name: 'sandstone-arch', cell, camera, before, after,
    angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))] });
}
if (giant) {
  const camera = [1429, 9, 828], cell = [1429, 13, 856];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const [a, b, c] = cell.map((coordinate, axis) => coordinate + .5 - eye[axis]);
  assert.deepEqual(V.raycast(candidate, eye, [a, b, c], 30)?.hit, cell);
  const before = baseline.get(...cell), after = candidate.get(...cell);
  assert.deepEqual([before, after], [V.BLOCK.AIR, 262]);
  scenes.push({ name: 'fallen-giant', cell, camera, before, after,
    angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))] });
}
if (temple) {
  const camera = temple.route[13], cell = [1563, 7, 1332];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const [a, b, c] = cell.map((coordinate, axis) => coordinate + .5 - eye[axis]);
  assert.deepEqual(V.raycast(candidate, eye, [a, b, c], 6)?.hit, cell);
  const after = candidate.get(...cell);
  assert.equal(after, 262);
  scenes.push({ name: 'temple-interior', cell, camera, after,
    angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))] });
}
if (sentinel) {
  for (const [index, crest] of sentinel.crests.entries()) {
    const camera = sentinel.routes[index][2];
    const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
    const direction = crest.map((coordinate, axis) => coordinate + .5 - eye[axis]);
    const cell = V.raycast(candidate, eye, direction, 8)?.hit;
    assert.ok(cell && cell[0] === crest[0] && cell[2] === crest[2] && cell[1] >= crest[1] - 1);
    assert.ok(baseline.get(...cell) !== candidate.get(...cell));
    const [a, b, c] = direction;
    scenes.push({ name: 'twin-maw-' + (index + 1), cell, camera,
      angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))], before: baseline.get(...cell), after: candidate.get(...cell) });
  }
}
if (lostOasis) {
  const cell = oasis.cells[2].slice(0, 3);
  for (const [name, point, camera] of [['oasis-marker', cell, oasis.approach[3]], ['oasis-pool', oasis.origin, oasis.approach.at(-1)]]) {
    const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
    const [a, b, c] = point.map((coordinate, index) => coordinate + .5 - eye[index]);
    scenes.push({ name, cell: point, camera, angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))],
      before: baseline.get(...point), after: candidate.get(...point) });
  }
}
if (glass) {
  const { anchors } = prepareDesertGlassScarFlames(candidate, scar), [x, y, z] = anchors[1];
  const cell = [x, y - 1, z], before = baseline.get(...cell), after = candidate.get(...cell);
  const view = cameraFor(cell);
  assert.ok(view && before !== after && anchors.length === 3);
  scenes.push({ name: 'flaming-wastes', cell, ...view, before, after, flameCount: 6 });
  const farCell = [0, V.terrainHeight(0, 0, seed), 0], far = cameraFor(farCell);
  assert.ok(far);
  const id = baseline.get(...farCell);
  scenes.push({ name: 'culled-flames', cell: farCell, ...far, before: id, after: id, flameCount: 0 });
}
if (dunes) {
  const desiredViews = duneField ? 2 : 1;
  for (const [x, z, bottom, top] of relief.columns) {
    if (top - bottom < 5 || scenes.some(({ cell }) => Math.hypot(x - cell[0], z - cell[2]) < 42)) continue;
    const cell = [x, top, z];
    for (const [dx, dz] of [[-10, -7], [10, 7], [-7, 10], [7, -10], [0, -8], [8, 0]]) {
      const a = x + dx, b = z + dz, feet = Math.max(...baseline._columnPlan(a, b).keys()) + 1;
      if (![baseline, candidate].every(world => !V.collides(world, a + .5, feet + .01, b + .5) &&
          V.collides(world, a + .5, feet - .02, b + .5))) continue;
      const pitch = Math.atan2(top + .9 - feet - 1.55, Math.hypot(dx, dz));
      const hit = V.raycast(candidate, [a + .5, feet + 1.55, b + .5], [-dx, top + .9 - feet - 1.55, -dz], 24);
      if (!hit?.hit.every((value, axis) => value === cell[axis])) continue;
      const name = duneField ? 'dune-field-' + (scenes.length + 1) : 'dune-relief';
      scenes.push({ name, cell, camera: [a, feet, b], angles: [Math.atan2(-dx, -dz), pitch],
        before: baseline.get(...cell), after: candidate.get(...cell) });
      break;
    }
    if (scenes.length === desiredViews) break;
  }
  assert.equal(scenes.length, desiredViews, 'No supported original camera can see the added dune crests');
}
if (fossil) {
  const camera = [695, 9, -243], look = [711, 12, -232];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const direction = look.map((value, index) => value + .5 - eye[index]);
  const cell = V.raycast(candidate, eye, direction, 30)?.hit;
  assert.deepEqual(cell, [710, 12, -232]);
  const [a, b, c] = direction, angles = [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))];
  scenes.push({ name: 'fossilized-worldwyrm', cell, camera, angles, before: baseline.get(...cell), after: candidate.get(...cell) });
}
if (observatory) {
  const camera = monument.route.at(-1), eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  for (const [bay, aperture] of monument.apertures.entries()) {
    const cell = [aperture[0], aperture[1] + 2, aperture[2]];
    const [a, b, c] = cell.map((value, index) => value + .5 - eye[index]);
    assert.deepEqual(V.raycast(candidate, eye, [a, b, c], 10)?.hit, cell);
    assert.equal(V.raycast(candidate, eye, [a, Math.max(0, aperture[1] + .5 - eye[1]), c], 7), null);
    scenes.push({ name: 'observatory-bay-' + (bay + 1), cell, camera,
      angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))], before: baseline.get(...cell), after: candidate.get(...cell) });
  }
}
if (hollow) {
  const [x, mid, z] = sun.center, cell = [x, mid + 5, z];
  const feet = Math.max(...restored._columnPlan(x, z - 10).keys()) + 1;
  const camera = !V.collides(candidate, x + .5, feet + .01, z - 9.5) && V.collides(candidate, x + .5, feet - .02, z - 9.5) ?
    [x, feet, z - 10] : sun.route[0];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const [a, b, c] = [x + .5, mid - 1, z + .5].map((value, index) => value - eye[index]);
  assert.equal(V.raycast(candidate, eye, [a, b, c], Math.hypot(a, b, c) + 1.8), null);
  scenes.push({ name: 'hollow-sun', cell, camera, angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))],
    before: baseline.get(...cell), after: candidate.get(...cell) });
}
if (celestialFamily) {
  const [x, floor, z] = celestial.origin, cell = celestial.crest;
  const feet = Math.max(...restored._columnPlan(x, z - 11).keys()) + 1;
  const camera = !V.collides(candidate, x + .5, feet + .01, z - 10.5) && V.collides(candidate, x + .5, feet - .02, z - 10.5) ?
    [x, feet, z - 11] : celestial.route[0];
  const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
  const [a, b, c] = [x + .5, floor + (spires ? 4 : 2), z + .5].map((value, index) => value - eye[index]);
  scenes.push({ name: celestialFamily, cell, camera, angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))],
    before: baseline.get(...cell), after: candidate.get(...cell) });
}
for (const find of finds) {
  let scene;
  for (const camera of find.approach) {
    const eye = [camera[0] + .5, camera[1] + 1.55, camera[2] + .5];
    for (const row of find.cells) {
      const cell = row.slice(0, 3), [a, b, c] = cell.map((value, index) => value + .5 - eye[index]);
      if (!V.raycast(candidate, eye, [a, b, c], 5)?.hit.every((value, index) => value === cell[index])) continue;
      scene = { name: find.family, cell, camera, angles: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))],
        before: baseline.get(...cell), after: candidate.get(...cell) };
      break;
    }
    if (scene) break;
  }
  assert.ok(scene, 'No supported camera reaches ' + find.name);
  scenes.push(scene);
}
for (const [name, before, after, bounds] of landform ? [] : [
  ['golden-sandstone', 256, 261, [680, 710, -235, -205]],
  ['red-dune', 259, 257, [447, 569, -110, 110]],
  ['dry-pan', 259, 258, [447, 569, -110, 110]]
]) {
  const [x0, x1, z0, z1] = bounds;
  let scene;
  survey: for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const column = baseline._columnPlan(x, z), y = Math.max(...column.keys());
    if (column.get(y) !== before || candidate.get(x, y, z) !== after) continue;
    const cell = [x, y, z], point = cameraFor(cell);
    if (!point) continue;
    scene = { name, cell, before, after, ...point };
    break survey;
  }
  assert.ok(scene, 'No original camera at ' + name);
  scenes.push(scene);
}

const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
const marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
let injected = "import { createRestoredDesertResearchWorld } from './manual-biomes/forgotten-sands-restored-ground.mjs';\n" +
  "import { openDesertDuneWitness, surveyDesertDuneRelief } from './manual-biomes/forgotten-sands-dune-relief.mjs';\n" +
  "import { openDesertWorldwyrmWitness, surveyDesertWorldwyrm } from './manual-biomes/forgotten-sands-worldwyrm.mjs';\n" +
  "import { openThreeMoonObservatoryWitness, surveyThreeMoonObservatory } from './manual-biomes/forgotten-sands-three-moon-observatory.mjs';\n" +
  "import { openDesertDiscoveryWitness, surveyDesertDiscovery } from './manual-biomes/forgotten-sands-small-discoveries.mjs';\n" +
  "import { openHollowSunWitness, surveyHollowSun } from './manual-biomes/forgotten-sands-hollow-sun.mjs';\n" +
  "import { openDesertCelestialFormWitness, surveyDesertCelestialForm } from './manual-biomes/forgotten-sands-celestial-forms.mjs';\n" +
  "import { openDesertGlassScarWitness, prepareDesertGlassScarFlames, surveyDesertGlassScar } from './manual-biomes/forgotten-sands-glass-scar.mjs';\n" +
  "import { openLostOasisWitness, surveyLostOasis } from './manual-biomes/forgotten-sands-lost-oasis.mjs';\n" +
  (twinMaw ? "import { physicalRegionAt as sentinelOwner } from './world-height.mjs';\n" +
    "import { openTwinMawSentinelWitness, surveyTwinMawSentinel } from './manual-biomes/forgotten-sands-twin-maw.mjs';\n" : '') +
  (lostTemple ? "import { openLostTempleWitness, surveyLostTemple } from './manual-biomes/forgotten-sands-lost-temple.mjs';\n" : '') +
  (fallenGiant ? "import { surveyDesertFallenGiant } from './manual-biomes/forgotten-sands-fallen-giant.mjs';\n" : '') +
  (sandstoneArch ? "import { surveySandstoneArch } from './manual-biomes/forgotten-sands-sandstone-arch.mjs';\n" : '') +
  (dryBasin ? "import { openDesertBasinWitness, surveyDesertBasin } from './manual-biomes/forgotten-sands-dry-basin.mjs';\n" : '') +
  "import { fourRegionProfile as sandsProfile } from './manual-biomes/profile-world.mjs';\n" +
  "import { terrainHeight as sandsTerrainHeight } from './voxel.mjs';\n" +
  game.replace(marker, marker + `\n    const sandsMode=developerWorldFixtures&&new URLSearchParams(location.search).get('sands-ground');
    if(sandsMode){
      const World=${landform}||sandsMode==='candidate'?createRestoredDesertResearchWorld(FourRegionWorld,sandsTerrainHeight):FourRegionWorld;
      const world=new World(${seed},sandsProfile(${seed},${JSON.stringify(generator)}));
      if(${fossil}&&sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openDesertWorldwyrmWitness(world,surveyDesertWorldwyrm(world,${JSON.stringify(fossilSite)})));
      }
      if(${observatory}&&sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openThreeMoonObservatoryWitness(world,surveyThreeMoonObservatory(world,${JSON.stringify(observatorySite)})));
      }
      if(${discoveries}&&sandsMode==='candidate'){
        const cells=${JSON.stringify(discoverySites)}.flatMap(site=>surveyDesertDiscovery(world,site).cells);
        storageReadOnly=true;return new Pack2LiveWorld(openDesertDiscoveryWitness(world,{cells}));
      }
      if(${hollow}&&sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openHollowSunWitness(world,surveyHollowSun(world,${JSON.stringify(sunSite)})));
      }
      if(${Boolean(celestialFamily)}&&sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openDesertCelestialFormWitness(world,surveyDesertCelestialForm(world,${JSON.stringify(celestialSite)})));
      }
      if(${glass}&&sandsMode==='candidate'){
        const scar=surveyDesertGlassScar(world,${JSON.stringify(scarSite)});
        const witness=openDesertGlassScarWitness(world,scar);
        const live=new Pack2LiveWorld(witness);
        live.scarFlames=prepareDesertGlassScarFlames(witness,scar).sample;
        storageReadOnly=true;return live;
      }
      if(${lostOasis}&&sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openLostOasisWitness(world,surveyLostOasis(world,${JSON.stringify(oasisSite)})));
      }
      ${twinMaw ? `if(sandsMode==='candidate'){
        const plan=surveyTwinMawSentinel(world,${JSON.stringify(twinMawSite)});
        storageReadOnly=true;return new Pack2LiveWorld(openTwinMawSentinelWitness(world,plan,sentinelOwner));
      }` : ''}
      ${lostTemple ? `if(sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openLostTempleWitness(world,surveyLostTemple(world,${JSON.stringify(templeSite)})));
      }` : ''}
      ${fallenGiant ? `if(sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openDesertDiscoveryWitness(world,surveyDesertFallenGiant(world,${JSON.stringify(giantSite)})));
      }` : ''}
      ${sandstoneArch ? `if(sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openDesertDiscoveryWitness(world,surveySandstoneArch(world,${JSON.stringify(archSite)})));
      }` : ''}
      ${dryBasin ? `if(sandsMode==='candidate'){
        storageReadOnly=true;return new Pack2LiveWorld(openDesertBasinWitness(world,surveyDesertBasin(world,${JSON.stringify(basinSite)})));
      }` : ''}
      const witness=${dunes}&&sandsMode==='candidate'?openDesertDuneWitness(world,surveyDesertDuneRelief(world,510,-75,{radius:${duneRadius}})):world;
      storageReadOnly=true;return new Pack2LiveWorld(witness);
    }`);
if (glass) {
  const renderEffects = 'const effects=nonblockStage?.effects??worldEffects;';
  assert.equal(injected.split(renderEffects).length, 2);
  injected = injected.replace(renderEffects, 'const effects=world.scarFlames??nonblockStage?.effects??worldEffects;');
}
if (swim) {
  const pose = '      m5ObservedPose(){';
  assert.equal(injected.split(pose).length, 2);
  injected = "import { waterImmersion, waterHeadImmersion } from './physics.mjs';\n" +
    injected.replace(pose, `      sandsSwimPose(){return {...this.m5ObservedPose(), immersion:waterImmersion(world,player),
        head:waterHeadImmersion(world,player), speed:Math.hypot(player.vX,player.vZ)};},\n` + pose);
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('Outside fixture checkout');
    const bytes = path === '/src/main.mjs' ? injected : await readFile(researchPaths.has(path) ? resolve('.', '.' + path) : file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', duneField ? 'forgotten-sands-dune-field' : dunes ? 'forgotten-sands-dune-relief' :
  fossil ? 'forgotten-sands-worldwyrm' : observatory ? 'forgotten-sands-observatory' :
    discoveries ? 'forgotten-sands-small-discoveries' : hollow ? 'forgotten-sands-hollow-sun' :
      'forgotten-sands-' + (celestialFamily ?? (glass ? 'flaming-wastes' : swim ? 'lost-oasis-swim' :
        lostOasis ? 'lost-oasis' : twinMaw ? 'twin-maw' : lostTemple ? 'lost-temple' :
          fallenGiant ? 'fallen-giant' : sandstoneArch ? 'sandstone-arch' : dryBasin ? 'dry-basin' : 'restored-ground')));
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [], diagnostics = new Set();
  for (const mode of temple || basin ? ['candidate'] : ['baseline', 'candidate']) {
    const viewport = swim ? { width: 640, height: 300 } : { width: 844, height: 390 };
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?sands-ground=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose().seed), seed);
    if (observatory) {
      if (!await page.locator('#skySetNight').isVisible()) await page.locator('#menu').click();
      await page.locator('#skySetNight').click();
    }
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    for (const scene of scenes) {
      const result = await page.evaluate(({ camera, angles }) => {
        const game = window.__mythwroughtTest;
        const frame = Number(document.querySelector('#scene').dataset.renderedFrames);
        game.teleportCave(...camera);
        game.setOrientation(...angles);
        return frame;
      }, scene);
      const settled = await page.waitForFunction(({ camera: [x, , z], result, flameCount }) => {
        const d = document.querySelector('#scene').dataset, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
        return (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|')) &&
          Number(d.renderedFrames) > result + 4 && Number(d.loadedChunks) === 25 && Number(d.pendingChunks) === 0 &&
          (flameCount === undefined || Number(d.nonblockEffects ?? 0) === flameCount);
      }, { camera: scene.camera, result, flameCount: mode === 'candidate' ? scene.flameCount : undefined }, { timeout: 35000 }).catch(async error => {
        const state = await page.evaluate(() => ({ pose: window.__mythwroughtTest.m5ObservedPose(),
          canvas: { ...document.querySelector('#scene').dataset } }));
        throw new Error('Desert view did not settle in ' + mode + ' mode ' + JSON.stringify({ state, errors }), { cause: error });
      });
      await settled.dispose();
      const state = await page.evaluate(({ cell, glass, lostOasis }) => {
        const canvas = document.querySelector('#scene'), gl = canvas.getContext('webgl2');
        return { id: window.__mythwroughtTest.block(...cell), pose: window.__mythwroughtTest.m5ObservedPose(),
          target: document.querySelector('#targetInfo').textContent,
          error: gl.getError(), owners: Number(canvas.dataset.loadedChunks),
          ...(glass ? { effectCount: Number(canvas.dataset.nonblockEffects ?? 0),
            effectVertices: Number(canvas.dataset.nonblockEffectVertices ?? 0) } : {}),
          ...(lostOasis ? { waterOwners: Number(canvas.dataset.waterSections) } : {}),
          ...(canvas.dataset.skyMoonPhases ? { skyTime: canvas.dataset.skyClockTime,
            moonPhases: JSON.parse(canvas.dataset.skyMoonPhases) } : {}),
          worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      }, { cell: scene.cell, glass, lostOasis });
      assert.equal(state.id, mode === 'baseline' ? scene.before : scene.after);
      assert.ok(state.pose.onGround && Math.abs(state.pose.feet - scene.camera[1]) < .12);
      assert.equal(state.error, 0);
      assert.deepEqual(state.worldKeys, []);
      if (temple) assert.match(state.target, /^BANDED DESERT ROCK/);
      if (arch && mode === 'candidate') assert.match(state.target, /SANDSTONE/i);
      if (lostOasis) assert.ok(state.waterOwners > 0);
      if (glass) {
        const expected = mode === 'candidate' ? scene.flameCount : 0;
        assert.equal(state.effectCount, expected);
        assert.equal(state.effectVertices > 0, expected > 0);
        assert.ok(state.effectVertices <= 540);
      }
      if (observatory) {
        assert.match(state.skyTime, /^00:/);
        assert.equal(state.moonPhases?.length, 3);
      }
      const file = mode + '-' + scene.name + '.png';
      const image = await page.screenshot({ path: resolve(out, file) });
      rows.push({ mode, ...scene, file, sha256: digest(image), ...state });
    }
    if (swim) rows.push({ mode, ...await crossOasis(page, swimFixtures[0].banks, mode) });
    if (sentinel) rows.push({ mode, ...await walkDesertPassages(page, sentinel.routes, 'twin-maw-walks') });
    if (temple) rows.push({ mode, ...await walkDesertPassages(page, [temple.route], 'lost-temple-walks') });
    if (giant && mode === 'candidate') rows.push({ mode, ...await walkDesertPassages(page, [giant.route], 'fallen-giant-walks') });
    if (arch && mode === 'candidate') rows.push({ mode, ...await walkDesertPassages(page, [arch.route], 'sandstone-arch-walks') });
    if (basin) rows.push({ mode, ...await walkDesertPassages(page, [basin.route], 'dry-basin-walks') });
    await context.close();
  }
  assert.deepEqual(errors, []);
  const report = { game: sourceCommit, chromium: browser.version(), mainSha256: digest(game), injectedSha256: digest(injected),
    seed, readOnly: true, diagnostics: [...diagnostics], ...(swim ? { nativeSwims } : {}), rows };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function walkDesertPassages(page, routes, name) {
  const readPose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const walks = [];
  for (const route of routes) {
    const banks = [route[0], route.at(-1)];
    const along = banks[0][0] === banks[1][0] ? 'z' : 'x', across = along === 'x' ? 'z' : 'x';
    const axis = along === 'x' ? 0 : 2, crossAxis = 2 - axis;
    await page.evaluate(start => window.__mythwroughtTest.teleportCave(...start), banks[0]);
    for (const [start, end] of [banks, [...banks].reverse()]) {
      const sign = Math.sign(end[axis] - start[axis]);
      const before = await readPose();
      assert.ok(before.onGround && !before.creative && Math.abs(before.feet - start[1]) < .12);
      assert.ok(Math.abs(before[across] - start[crossAxis] - .5) < .1 && Math.abs(before[along] - start[axis] - .5) < .7);
      const yaw = along === 'x' ? sign * Math.PI / 2 : sign > 0 ? 0 : Math.PI;
      await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), yaw);
      await page.keyboard.down('w');
      let after;
      try {
        const arrival = await page.waitForFunction(({ end, sign, axis, crossAxis, along, across }) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          const canvas = document.querySelector('#scene');
          if (!pose.onGround || pose.creative || Math.abs(pose[across] - end[crossAxis] - .5) > .1 || Math.abs(pose.feet - end[1]) > .12 ||
              (end[axis] + .5 - pose[along]) * sign > .12) return false;
          return { pose, owners: Number(canvas.dataset.loadedChunks), error: canvas.getContext('webgl2').getError() };
        }, { end, sign, axis, crossAxis, along, across }, { timeout: route.length > 20 ? 90000 : 45000 });
        after = await arrival.jsonValue();
        await arrival.dispose();
      } catch (error) {
        throw new Error(name + ' stopped at ' + JSON.stringify(await readPose()), { cause: error });
      } finally {
        await page.keyboard.up('w');
      }
      assert.ok(after.owners <= 25 && after.owners > 0);
      assert.equal(after.error, 0);
      walks.push({ before, after: after.pose, owners: after.owners });
    }
  }
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes('-world-'))), []);
  return { name, walks };
}

async function crossOasis(page, banks, mode) {
  await page.evaluate(start => window.__mythwroughtTest.teleportCave(...start), banks[0]);
  const observed = () => page.evaluate(() => window.__mythwroughtTest.sandsSwimPose());
  const traversals = [];
  for (const [start, end] of [banks, [...banks].reverse()]) {
    const yaw = end[2] > start[2] ? 0 : Math.PI;
    const startPose = await observed();
    assert.ok(startPose.onGround && !startPose.creative && startPose.immersion === 0);
    assert.ok(Math.abs(startPose.z - start[2] - .5) < .3 && Math.abs(startPose.feet - start[1]) < .12);
    await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), yaw);
    await page.keyboard.down('w');
    let inWater;
    try {
      const wet = await page.waitForFunction(() => {
        const pose = window.__mythwroughtTest.sandsSwimPose();
        return pose.immersion >= .45 && pose.speed > 2 && pose.speed < 2.9 && pose;
      }, null, { timeout: 60000 });
      inWater = await wet.jsonValue();
      await wet.dispose();
      const nearBank = await page.waitForFunction(z => Math.abs(window.__mythwroughtTest.sandsSwimPose().z - z) < 4,
        end[2] + .5, { timeout: 60000 });
      await nearBank.dispose();
      await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, -.55), yaw);
      const landed = await page.waitForFunction(({ direction, z, feet }) => {
        const pose = window.__mythwroughtTest.sandsSwimPose();
        return pose.onGround && pose.immersion === 0 && Math.abs(pose.feet - feet) < .12 && (z - pose.z) * direction < .12;
      }, { direction: Math.sign(end[2] - start[2]), z: end[2] + .5, feet: end[1] }, { timeout: 60000 });
      await landed.dispose();
    } catch (error) {
      throw new Error('Oasis traversal stopped in ' + mode + ' at ' + JSON.stringify(await observed()), { cause: error });
    } finally {
      await page.keyboard.up('w');
    }
    assert.equal(inWater.head, 0);
    const still = await page.waitForFunction(() => window.__mythwroughtTest.sandsSwimPose().speed < .01);
    await still.dispose();
    traversals.push({ start: startPose, inWater, end: await observed() });
  }
  const state = await page.evaluate(() => {
    const canvas = document.querySelector('#scene');
    return { error: canvas.getContext('webgl2').getError(), owners: Number(canvas.dataset.loadedChunks),
      waterOwners: Number(canvas.dataset.waterSections), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
  });
  assert.equal(state.error, 0);
  assert.equal(state.owners, 25);
  assert.ok(state.waterOwners > 0);
  assert.deepEqual(state.worldKeys, []);
  return { name: 'oasis-swim', traversals, ...state };
}
