import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR as current,
  WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const source = process.argv[2];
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

const seed = -743, tile = [-3, 0];
const donor = new ShatteredPeaksStrataWorld(seed);
let scan, cursor, examined = 0;
do {
  scan = surveyShatteredPeaksDiscoveryTile(donor, ...tile, { version: 3, limit: 64, cursor });
  cursor = scan.cursor;
  examined += scan.probes;
} while (cursor);
assert.equal(scan.family, 'The Glass Cathedral');
assert.equal(scan.state, 'admitted');
assert.equal(examined, 6038);
const formation = scan.discovery;
assert.deepEqual(formation.origin, [-362, 31, 9]);
assert.deepEqual(formation.crest, [-362, 41, 9]);
assert.equal(formation.cells.length, 116);
assert.equal(formation.footings.length, 10);
assert.equal(formation.route.length, 13);
const profile = fourRegionProfile(seed, current);
const world = new FourRegionWorld(seed, profile);
const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
for (const [x, y, z, id] of formation.cells) {
  assert.equal(old.get(x, y, z), BLOCK.AIR);
  assert.equal(world.get(x, y, z), id);
  assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
  assert.equal(world.environmentCaves.get(x, y, z), undefined);
}
for (const feet of formation.footings) assert.equal(world.get(...feet), old.get(...feet));
const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
assert.equal(forward.reached, route.length);
assert.equal(reverse.reached, route.length);
const { x, feet, z } = route[4];
const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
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
const initial = world.save(), crystal = [...formation.crest, BLOCK.CRYSTAL];
assert.equal(world.set(...formation.crest, BLOCK.AIR), true);
const reopened = restoreFourRegionWorld(world.save(), profile);
assert.equal(reopened.get(...formation.crest), BLOCK.AIR);
assert.deepEqual(reopened.save().edits, [[...formation.crest, BLOCK.AIR]]);
assert.equal(reopened.set(...crystal), true);
assert.deepEqual(reopened.save(), initial);
assert.deepEqual(old.save(), initial);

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
console.log(JSON.stringify({ sourceHead, generator: current, previous, seed, tile, probes: examined,
  origin: formation.origin, crystal, cells: formation.cells.length, footings: formation.footings, route: formation.route,
  forward, reverse, residents: residents.length, upperResidents: occupied.length, meshes, directSourceChecks }, null, 2));
