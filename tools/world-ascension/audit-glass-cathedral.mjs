import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR as cathedral,
  WORLD_ASCENSION_ECHOING_HALL_GENERATOR as hall, WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR as forest,
  WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR as sanctuaries, WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR as vaultRidge, WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR as colossus,
  WORLD_ASCENSION_WORLDSCAR_GENERATOR as worldscarGenerator,
  WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR as peaksAtlas } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(mode === undefined || mode === '--echoing-hall' || mode === '--crown-and-sanctuary' || mode === '--vault-and-ridge' || mode === '--sleeping-colossus' || mode === '--worldscar' || mode === '--peaks-atlas');
const echoingHall = mode === '--echoing-hall';
const crownAndSanctuary = mode === '--crown-and-sanctuary';
const vaultAndRidge = mode === '--vault-and-ridge';
const sleepingColossus = mode === '--sleeping-colossus';
const worldscar = mode === '--worldscar';
const finalAtlas = mode === '--peaks-atlas';
const current = finalAtlas ? peaksAtlas : worldscar ? worldscarGenerator : sleepingColossus ? colossus : vaultAndRidge ? vaultRidge : crownAndSanctuary ? sanctuaries : echoingHall ? hall : cathedral;
const previous = finalAtlas ? worldscarGenerator : worldscar ? colossus : sleepingColossus ? vaultRidge : vaultAndRidge ? sanctuaries : crownAndSanctuary ? hall : echoingHall ? cathedral : forest;
const sourceHead = '0f415334a1d965e097824e144f861e089989bfcd';
assert.ok(source, 'Pass the pinned Shattered Peaks source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/manual-biomes', path)).href);
const [{ ShatteredPeaksStrataWorld }, { surveyShatteredPeaksDiscoveryTile }, { surveyGlassCathedral }] =
  await Promise.all([load('shattered-peaks-strata.mjs'), load('shattered-peaks-discovery-tiles.mjs'),
    load('shattered-peaks-glass-cathedral.mjs')]);
const digest = mesh => createHash('sha256').update(new Uint8Array(mesh.buffer)).digest('hex');

function auditSite({ seed, tile, origin, probes, cells, crest, version = echoingHall ? 4 : 3,
  family = echoingHall ? 'The Echoing Hall' : 'The Glass Cathedral', footings = echoingHall ? 14 : 10, roof = 0, rim = 0, stations = 13 }) {
  const donor = new ShatteredPeaksStrataWorld(seed);
  let scan, cursor, examined = 0;
  do {
    scan = surveyShatteredPeaksDiscoveryTile(donor, ...tile, { version, limit: 64, cursor });
    cursor = scan.cursor;
    examined += scan.probes;
  } while (cursor);
  assert.equal(scan.family, family);
  assert.equal(scan.state, 'admitted');
  assert.equal(examined, probes);
  const formation = scan.discovery;
  assert.deepEqual(formation.origin, origin);
  const pinnacle = formation.crest ?? formation.marker;
  assert.deepEqual(pinnacle, crest);
  assert.equal((formation.roof ?? []).length, roof);
  assert.equal((formation.rim ?? []).length, rim);
  assert.equal(formation.cells.length, cells);
  assert.equal(formation.footings.length, footings);
  assert.equal(formation.route.length, stations);
  const profile = fourRegionProfile(seed, current);
  const world = new FourRegionWorld(seed, profile);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  for (const [x, y, z, id] of formation.cells) {
    assert.equal(old.get(x, y, z), roof || rim ? donor.get(x, y, z) : BLOCK.AIR);
    if (id === BLOCK.AIR) assert.notEqual(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const point of [...formation.footings, ...(formation.roof ?? []), ...(formation.rim ?? [])])
    assert.equal(world.get(...point), old.get(...point));
  const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const { x, feet, z } = route[4];
  const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
  const loops = (formation.loops ?? []).map(path => {
    const track = path.map(([x, feet, z]) => ({ x, feet, z }));
    const outbound = traverseRetainedDescent(world, track);
    const inbound = traverseRetainedDescent(world, track.toReversed());
    assert.equal(outbound.reached, track.length);
    assert.equal(inbound.reached, track.length);
    return { path, outbound, inbound };
  });
  const residents = planHeightStream(world, { x: x + .5, feet, z: z + .5 }, ground);
  assert.equal(residents.length, 25);
  const occupied = residents.filter(owner => owner.section > 0 && owner.occupied);
  assert.ok(occupied.length <= UPPER_GPU_OWNERS);
  const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
  const meshes = [];
  for (const { cx, cz, section } of occupied) {
    const key = runtimeMeshKey(cx, cz, section);
    if (!owners.has(key)) continue;
    const mesh = meshChunk(world, cx, cz, section);
    const sha256 = digest(mesh);
    assert.notEqual(sha256, digest(meshChunk(old, cx, cz, section)));
    meshes.push({ key, bytes: validateUpperSectionGeometry(mesh, new Float32Array()), sha256 });
  }
  assert.equal(meshes.length, owners.size);
  assert.ok(meshes.reduce((total, buffer) => total + buffer.bytes, 0) <= UPPER_STAGE_BYTES);
  const initial = world.save(), crestBlock = [...pinnacle, world.get(...pinnacle)];
  assert.equal(world.set(...pinnacle, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(...pinnacle), BLOCK.AIR);
  assert.deepEqual(reopened.save().edits, [[...pinnacle, BLOCK.AIR]]);
  assert.equal(reopened.set(...crestBlock), true);
  assert.deepEqual(reopened.save(), initial);
  assert.deepEqual(old.save(), initial);
  return { seed, tile, probes: examined, origin: formation.origin, crest: crestBlock, cells: formation.cells.length,
    footings: formation.footings, ...(roof ? { roof: formation.roof, cuts: formation.cells.filter(([, , , id]) => id === BLOCK.AIR).length } : {}),
    ...(rim ? { rim: formation.rim, marker: [...formation.marker, world.get(...formation.marker)],
      cuts: formation.cells.filter(([, , , id]) => id === BLOCK.AIR).length } : {}),
    route: formation.route, forward, reverse, ...(loops.length ? { loops } : {}),
    residents: residents.length, upperResidents: occupied.length, meshes };
}

if (finalAtlas) {
  const cases = [
    { seed: 10301, tile: [-13, -10], origin: [-1593, 37, -1181], crest: [-1590, 38, -1178], probes: 503, cells: 385,
      version: 11, family: 'The Starwatch Observatory', footings: 77, stations: 19 },
    { seed: -743, tile: [2, -11], origin: [348, 26, -1386], crest: [351, 36, -1390], probes: 1089, cells: 138,
      version: 12, family: 'The Lost Valley', footings: 26, stations: 19 },
    { seed: 10301, tile: [-5, -1], origin: [-520, 57, -112], crest: [-520, 61, -112], probes: 1858, cells: 395,
      version: 13, family: 'The Marble Labyrinth', footings: 125, roof: 114, stations: 19 },
  ].map(auditSite);
  const observatory = new FourRegionWorld(10301, fourRegionProfile(10301, current));
  for (let y = 38; y <= 57; y++) assert.equal(observatory.get(-1593, y, -1181), BLOCK.AIR);
  const retained = [[10301, -1471, 32, -2709, 505], [-743, -670, 24, -99, BLOCK.AIR]];
  for (const [seed, x, y, z, id] of retained)
    assert.equal(new FourRegionWorld(seed, fourRegionProfile(seed, current)).get(x, y, z), id);
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, retained }, null, 2));
  process.exit(0);
}

if (worldscar) {
  const cases = [
    { seed: -743, tile: [-6, -1], origin: [-670, 23, -98], crest: [-667, 35, -98], probes: 964, cells: 513,
      version: 10, family: 'The Worldscar', footings: 85, rim: 26, stations: 25 },
    { seed: 10301, tile: [-12, -22], origin: [-1468, 30, -2706], crest: [-1474, 40, -2704], probes: 832, cells: 456,
      version: 10, family: 'The Worldscar', footings: 85, rim: 26, stations: 25 },
  ].map(auditSite);
  const before = new FourRegionWorld(-743, fourRegionProfile(-743, previous));
  const after = new FourRegionWorld(-743, fourRegionProfile(-743, current));
  const skyVeto = [1088, 26, -1179];
  assert.equal(after.get(...skyVeto), before.get(...skyVeto));
  const priorColossus = [878, 56, -1122];
  assert.equal(after.get(...priorColossus), 504);
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, skyVeto, priorColossus }, null, 2));
  process.exit(0);
}

if (sleepingColossus) {
  const cases = [
    { seed: -743, tile: [6, -9], origin: [878, 47, -1124], crest: [878, 56, -1122], probes: 911, cells: 342,
      version: 9, family: 'The Sleeping Colossus', footings: 95, stations: 23 },
    { seed: 10301, tile: [4, 5], origin: [624, 31, 666], crest: [626, 41, 666], probes: 1138, cells: 345,
      version: 9, family: 'The Sleeping Colossus', footings: 95, stations: 23 },
  ].map(auditSite);
  const world = new FourRegionWorld(-743, fourRegionProfile(-743, current));
  const preserved = [[-391, 36, -144, BLOCK.AIR], [-395, 36, -144, 504], [-669, 48, -141, 504],
    [-362, 41, 9, BLOCK.CRYSTAL]];
  for (const [x, y, z, id] of preserved) assert.equal(world.get(x, y, z), id);
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, preserved }, null, 2));
  process.exit(0);
}

if (vaultAndRidge) {
  const cases = [
    { seed: -743, tile: [-4, -2], origin: [-391, 34, -148], crest: [-395, 36, -144], probes: 350, cells: 243,
      version: 7, family: 'The Vault of Stone', footings: 87, roof: 69, stations: 17 },
    { seed: -743, tile: [-6, -2], origin: [-672, 31, -141], crest: [-669, 48, -141], probes: 1620, cells: 134,
      version: 8, family: 'Dragonspine Ridge', footings: 22, stations: 21 },
  ].map(auditSite);
  const retained = [[-743, -402, 37, -162, 504], [-743, -362, 41, 9, BLOCK.CRYSTAL], [10301, -396, 63, -21, BLOCK.CRYSTAL]];
  for (const [seed, x, y, z, id] of retained)
    assert.equal(new FourRegionWorld(seed, fourRegionProfile(seed, current)).get(x, y, z), id);
  const donor = new ShatteredPeaksStrataWorld(-743), world = new FourRegionWorld(-743, fourRegionProfile(-743, current));
  let scan, cursor;
  do {
    scan = surveyShatteredPeaksDiscoveryTile(donor, -4, -2, { cursor, version: 4, limit: 64 });
    cursor = scan.cursor;
  } while (cursor);
  assert.equal(scan.family, 'The Echoing Hall');
  for (const [x, y, z, id] of scan.discovery.cells) assert.equal(world.get(x, y, z), id);
  const route = scan.discovery.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.equal(traverseRetainedDescent(world, route).reached, route.length);
  assert.equal(traverseRetainedDescent(world, route.toReversed()).reached, route.length);
  const retainedHall = { seed: -743, tile: [-4, -2], cells: scan.discovery.cells.length, route: scan.discovery.route };
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, retained, retainedHall }, null, 2));
  process.exit(0);
}

if (crownAndSanctuary) {
  const cases = [
    { seed: 10301, tile: [-5, -2], origin: [-538, 27, -156], crest: [-538, 36, -153], probes: 3446, cells: 47,
      version: 5, family: 'The Obsidian Crown', footings: 12, stations: 15 },
    { seed: 10301, tile: [-4, -1], origin: [-392, 53, -21], crest: [-396, 63, -21], probes: 1018, cells: 56,
      version: 6, family: 'The Crystal Sanctuary', footings: 18, stations: 17 },
  ].map(auditSite);
  const world = new FourRegionWorld(10301, fourRegionProfile(10301, current));
  const before = new FourRegionWorld(10301, fourRegionProfile(10301, previous));
  const donor = new ShatteredPeaksStrataWorld(10301);
  let cursor, scan;
  do {
    scan = surveyShatteredPeaksDiscoveryTile(donor, -4, -1, { cursor, version: 4, limit: 64 });
    cursor = scan.cursor;
  } while (cursor);
  assert.equal(scan.family, 'The Echoing Hall');
  for (const [x, y, z, id] of scan.discovery.cells) {
    assert.equal(before.get(x, y, z), id);
    assert.equal(world.get(x, y, z), id);
  }
  const hallRoute = scan.discovery.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.equal(traverseRetainedDescent(world, hallRoute).reached, hallRoute.length);
  assert.equal(traverseRetainedDescent(world, hallRoute.toReversed()).reached, hallRoute.length);
  const retainedHall = { origin: scan.discovery.origin, cells: scan.discovery.cells.length, route: scan.discovery.route };
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, retainedHall }, null, 2));
  process.exit(0);
}

if (echoingHall) {
  const cases = [
    { seed: -743, tile: [-4, -2], origin: [-402, 28, -162], crest: [-402, 37, -162], probes: 296, cells: 149 },
    { seed: 10301, tile: [-4, -1], origin: [-391, 61, -54], crest: [-391, 70, -54], probes: 424, cells: 153 },
  ].map(auditSite);
  const currentWorld = new FourRegionWorld(-743, fourRegionProfile(-743, current));
  const retainedCathedral = [-362, 41, 9, BLOCK.CRYSTAL];
  assert.equal(currentWorld.get(...retainedCathedral), BLOCK.CRYSTAL);
  console.log(JSON.stringify({ sourceHead, generator: current, previous, cases, retainedCathedral }, null, 2));
  process.exit(0);
}

const site = auditSite({ seed: -743, tile: [-3, 0], origin: [-362, 31, 9], crest: [-362, 41, 9], probes: 6038, cells: 116 });
const directSourceChecks = [];
for (const [seed, x, z, cells] of [[-743, -406, -4, 130], [10301, -385, -36, 126]]) {
  const terrain = new ShatteredPeaksStrataWorld(seed);
  const plan = surveyGlassCathedral(terrain, { x, z, turn: 1 });
  const prior = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  assert.equal(plan.cells.length, cells);
  for (const [x, y, z] of plan.cells) assert.equal(prior.get(x, y, z), BLOCK.AIR);
  for (const point of plan.footings) assert.equal(prior.get(...point), terrain.get(...point));
  directSourceChecks.push({ seed, origin: plan.origin, crest: plan.crest, cells, compatible: true });
}
console.log(JSON.stringify({ sourceHead, generator: current, previous, seed: site.seed, tile: site.tile, probes: site.probes,
  origin: site.origin, crystal: site.crest, cells: site.cells, footings: site.footings, route: site.route,
  forward: site.forward, reverse: site.reverse, residents: site.residents, upperResidents: site.upperResidents,
  meshes: site.meshes, directSourceChecks }, null, 2));
