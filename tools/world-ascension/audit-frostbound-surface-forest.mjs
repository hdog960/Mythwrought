import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR as current,
  WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, meshChunk } from '../../src/voxel.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { FrostboundSixRegionsCandidate } =
  await import(pathToFileURL(resolve(source, 'src/frostbound/s4-silverwood-barrens.mjs')).href);
const digest = mesh => createHash('sha256').update(new Uint8Array(mesh.buffer)).digest('hex');

const cases = [], worlds = new Map();
for (const [seed, cx, cz, family, count] of [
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
  assert.equal(site.reservation, 'surface');
  assert.equal(cells.size, count);
  assert.equal(owners.size, 0);
  for (const [key, material] of cells) {
    const [x, y, z] = key.split(',').map(Number);
    assert.ok(y <= WORLD_MAX_Y);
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
  cases.push({ seed, chunk: [cx, cz], ...site, cells: count, meshSha256: sha256, editedTrunk: [...trunk, material] });
}
const retainedLandmarks = [[-28480, 1480, 65, 1736, 4], [-84, -183, 23, 471, 275], [5, -108, 21, 363, 275]];
for (const [seed, x, y, z, id] of retainedLandmarks)
  assert.equal(worlds.get(seed)[2].get(x, y, z), id);
console.log(JSON.stringify({ sourceHead, generator: current, previous, retainedLandmarks, cases }, null, 2));
