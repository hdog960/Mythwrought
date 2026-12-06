import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR as current,
  WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, chunkCoord, chunkWindow, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/frostbound', path)).href);
const [{ FrostboundSixRegionsCandidate }, { surveyFrostboundLandmarkTile }] =
  await Promise.all([load('s4-silverwood-barrens.mjs'), load('s9-landmark-tiles.mjs')]);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const cases = [];
for (const { seed, tile, origin, probes, height, rootCells } of [
  { seed: 179, tile: [13, 10], origin: [1720, 12, 1336], probes: 42, height: 60, rootCells: 552 },
  { seed: -28480, tile: [11, 13], origin: [1480, 10, 1736], probes: 49, height: 65, rootCells: 607 },
]) {
  const donor = new FrostboundSixRegionsCandidate(seed);
  const { family, formation, probes: examined, state, walk } =
    surveyFrostboundLandmarkTile(donor, ...tile, { version: 4, limit: 64 });
  assert.equal(state, 'admitted');
  assert.equal(family, 'Frostfather Grove');
  assert.equal(examined, probes);
  assert.deepEqual(formation.origin, origin);
  assert.equal(formation.high[1], height);
  assert.equal(formation.cells.length, 128);
  assert.equal(formation.evergreens.length, 2);
  const [x, y, z] = origin;
  const root = donor.forestChunk(chunkCoord(x), chunkCoord(z));
  assert.equal(root.cells.size, rootCells);
  assert.equal(root.owners.size, 3);
  const profile = fourRegionProfile(seed, current);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  const world = new FourRegionWorld(seed, profile);
  const originalSave = world.save();
  const expected = [...root.cells, ...formation.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id])];
  for (const [key, material] of expected) {
    const [x, y, z] = key.split(',').map(Number);
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), material);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
  }
  for (const anchor of [origin, ...formation.evergreens])
    assert.equal(world.get(...anchor), old.get(...anchor));
  assert.deepEqual(raycast(world, [x + .5, height + 2, z + .5], [0, -1, 0], 4)?.hit, formation.high);
  const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(route.length, 15);
  assert.equal(forward.reached, 15);
  assert.equal(reverse.reached, 15);
  const stance = route[Math.floor(route.length / 2)];
  const ground = chunkWindow(stance.x, stance.z, 2).map(owner => ({ ...owner, section: 0 }));
  const residence = [];
  for (const feet of [stance.feet, 16]) {
    const owners = planHeightStream(world, { x: stance.x + .5, z: stance.z + .5, feet }, ground);
    const occupied = owners.filter(owner => owner.section > 0 && owner.occupied);
    assert.equal(owners.length, 25);
    assert.ok(occupied.length <= UPPER_GPU_OWNERS);
    const keys = new Set(occupied.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
    for (const key of root.owners) {
      assert.ok(world.upperNaturalOccupied(key));
      assert.ok(!old.upperNaturalOccupied(key));
      assert.ok(keys.has(key));
    }
    residence.push({ feet, total: owners.length, occupied: [...keys].sort() });
  }
  const buffers = [];
  for (const key of root.owners) {
    const [cx, cz, upperSection] = key.slice(4).split(',').map(Number);
    const mesh = meshChunk(world, cx, cz, upperSection + 1);
    assert.ok(mesh.length > 0);
    const sha256 = digest(new Uint8Array(mesh.buffer));
    buffers.push({ owner: key, sha256, bytes: validateUpperSectionGeometry(mesh, new Float32Array()) });
  }
  assert.ok(buffers.reduce((sum, buffer) => sum + buffer.bytes, 0) <= UPPER_STAGE_BYTES);
  const crest = [...formation.high, world.get(...formation.high)];
  assert.equal(world.set(...formation.high, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(...formation.high), BLOCK.AIR);
  assert.deepEqual(reopened.save().edits, [[...formation.high, BLOCK.AIR]]);
  assert.equal(reopened.set(...crest), true);
  assert.deepEqual(reopened.save(), originalSave);
  cases.push({ family, seed, tile, origin, probes, height, ancientCells: rootCells, snowpineCells: formation.cells.length,
    evergreens: formation.evergreens, originalWalk: walk, route: formation.route, forward, reverse, residence, buffers, crest });
}
const retained = [[86, 107, 9, 407, 276], [86, 108, 6, 406, 272], [5, -108, 21, 363, 275]];
for (const [seed, x, y, z, id] of retained)
  assert.equal(new FourRegionWorld(seed, fourRegionProfile(seed, current)).get(x, y, z), id);
console.log(JSON.stringify({ sourceHead, generator: current, previous, retained, cases }, null, 2));
