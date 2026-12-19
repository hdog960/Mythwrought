import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR as surface,
  WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR as roster, WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR as tall } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';

import { runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(mode === undefined || mode === '--upper');
const upper = mode === '--upper';
const current = upper ? tall : surface, previous = upper ? surface : roster;
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { FrostboundSixRegionsCandidate } =
  await import(pathToFileURL(resolve(source, 'src/frostbound/s4-silverwood-barrens.mjs')).href);
const digest = mesh => createHash('sha256').update(new Uint8Array(mesh.buffer)).digest('hex');

const cases = [], worlds = new Map();
for (const [seed, cx, cz, family, count, upperOwners = 0] of upper ? [
  [-28480, 92, 102, 'frostspire', 108, 1], [5, -10, 18, 'frostspire', 121, 1],
  [5, -13, 33, 'glacierFir', 272, 1], [-84, -6, 19, 'glacierFir', 261, 1],
  [5, -25, 30, 'glacierFir', 325, 2], [5, 14, 42, 'frostspire', 150, 2],
] : [
  [-28480, 91, 107, 'silverbirch', 99], [-28480, 90, 108, 'snowpine', 94],
  [-28480, 89, 108, 'winterwillow', 114], [-28480, 88, 107, 'blackfrost', 19],
  [5, -7, 21, 'snowpine', 81], [5, -6, 21, 'blackfrost', 17],
  [5, -10, 23, 'silverbirch', 97], [-84, -7, 34, 'winterwillow', 116],
]) {
  if (!worlds.has(seed)) worlds.set(seed, [
    new FrostboundSixRegionsCandidate(seed), new FourRegionWorld(seed, fourRegionProfile(seed, previous)),
    new FourRegionWorld(seed, fourRegionProfile(seed, current)),
  ]);
  const [donor, before, world] = worlds.get(seed);
  const { site, cells, owners } = donor.forestChunk(cx, cz);
  assert.equal(site.family, family);
  assert.equal(site.reservation, upper ? 'upper' : 'surface');
  assert.equal(cells.size, count);
  assert.equal(owners.size, upperOwners);
  for (const [key, material] of cells) {
    const [x, y, z] = key.split(',').map(Number);
    assert.ok(y <= (upper ? site.floor + site.height : WORLD_MAX_Y));
    assert.equal(before.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), material);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.frostboundLandmarkReserved(x, y, z), false);
  }
  const { x, floor, z } = site;
  for (const y of [floor - 1, floor]) assert.equal(world.get(x, y, z), before.get(x, y, z));
  const mesh = meshChunk(world, cx, cz), sha256 = digest(mesh);
  assert.notEqual(sha256, digest(meshChunk(before, cx, cz)));
  const crown = [];
  if (upper) {
    const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
    for (const feet of [floor + 1, 16]) {
      const resident = planHeightStream(world, { x: x + .5, feet, z: z + .5 }, ground);
      const occupied = resident.filter(owner => owner.section > 0 && owner.occupied);
      assert.equal(resident.length, 25);
      assert.ok(occupied.length <= UPPER_GPU_OWNERS);
      const keys = occupied.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section));
      for (const key of owners) {
        assert.ok(world.upperNaturalOccupied(key));
        assert.ok(!before.upperNaturalOccupied(key));
        assert.ok(keys.includes(key));
      }
    }
    for (const key of owners) {
      const [cx, cz, section] = key.slice(4).split(',').map(Number);
      const mesh = meshChunk(world, cx, cz, section + 1);
      assert.ok(mesh.length > 0);
      crown.push({ key, bytes: validateUpperSectionGeometry(mesh, new Float32Array()), sha256: digest(mesh) });
    }
    assert.ok(crown.reduce((total, buffer) => total + buffer.bytes, 0) <= UPPER_STAGE_BYTES);
  }
  const original = world.save();
  const trunk = [x, floor + 1, z], material = world.get(...trunk);
  const edit = restoreFourRegionWorld(original, world.generationProfile);
  assert.equal(edit.set(...trunk, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(edit.save(), world.generationProfile);
  assert.deepEqual(reopened.save().edits, [[...trunk, BLOCK.AIR]]);
  assert.equal(reopened.get(...trunk), BLOCK.AIR);
  assert.equal(reopened.set(...trunk, material), true);
  assert.deepEqual(reopened.save(), original);
  assert.deepEqual(before.save(), original);
  cases.push({ seed, chunk: [cx, cz], ...site, cells: count, meshSha256: sha256, editedTrunk: [...trunk, material],
    ...(upper ? { crown } : {}) });
}
const retainedLandmarks = [[-28480, 1480, 65, 1736, 4], [-84, -183, 23, 471, 275], [5, -108, 21, 363, 275]];
for (const [seed, x, y, z, id] of retainedLandmarks)
  assert.equal(worlds.get(seed)[2].get(x, y, z), id);
console.log(JSON.stringify({ sourceHead, generator: current, previous, retainedLandmarks, cases }, null, 2));
