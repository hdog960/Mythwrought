import assert from 'node:assert/strict';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR as generator,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as historical } from '../../src/environment-ground.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { planGeneratedMiddleStairs } from '../../src/living-underworld/generated-middle-stair.mjs';
import { measureMiddleStairStaging } from '../../src/living-underworld/middle-stair-staging.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { baseBlock, BLOCK } from '../../src/voxel.mjs';

const coordinates = key => key.split(',').map(Number);
const cases = [];
for (const [seed, rx, rz, shape, stations, stagingFaces] of [
  [180, 1, 0, 9, 199, 2864], [-743, -1, 1, 8, 205, 2973], [10301, 1, 0, 9, 202, 2932]
]) {
  const oldProfile = fourRegionProfile(seed, historical), profile = fourRegionProfile(seed, generator);
  const before = new FourRegionWorld(seed, oldProfile);
  const original = new Pack2LiveWorld(before), world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const source = {
    naturalAt: (x, y, z) => before.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => before.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => before._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) ||
      before.naturalUnderworldCutAt(x, y, z) || before.shatteredPeaksDiscoveryReserves(x, y, z)
  };
  const options = { source, sourceId: historical, biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => original.getPack2State(x, y, z) };
  const candidate = planGeneratedMiddleStairs(original, rx, rz, options).candidates.find(row => row.shape === shape);
  assert.ok(candidate);
  assert.equal(candidate.route.length, stations);
  const rows = actualGallerySectionCosts(candidate.cuts, source.naturalAt);
  assert.ok(rows.every(row => row.faces <= GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth));
  const budget = measureMiddleStairStaging(rows);
  assert.equal(budget.stagingFaces, stagingFaces);
  for (const key of candidate.cuts) {
    const cell = coordinates(key);
    assert.notEqual(original.get(...cell), BLOCK.AIR);
    assert.equal(before.naturalUnderworldCutAt(...cell), false);
    assert.equal(world.base.naturalUnderworldCutAt(...cell), true);
    assert.equal(world.get(...cell), BLOCK.AIR);
  }
  for (const key of candidate.supports) {
    const cell = coordinates(key);
    const id = original.get(...cell);
    assert.notEqual(id, BLOCK.AIR);
    assert.equal(world.get(...cell), id);
  }
  for (const opening of candidate.openings) assert.ok(world.base.naturalDepthOpening(...coordinates(opening)));
  const up = traverseRetainedDescent(world, candidate.route);
  const down = traverseRetainedDescent(world, candidate.route.toReversed());
  assert.equal(up.reached, stations);
  assert.equal(down.reached, stations);
  assert.deepEqual(world.save().edits, []);
  assert.deepEqual(original.save().edits, []);

  const low = candidate.route[0], edit = [low.x, low.feet - 1, low.z];
  const material = world.get(...edit);
  assert.equal(world.set(...edit, BLOCK.AIR), true);
  const saved = world.save();
  assert.deepEqual(saved.edits, [[...edit, BLOCK.AIR]]);
  const reopened = restoreFourRegionWorld(saved, profile);
  assert.deepEqual(reopened.save(), saved);
  assert.equal(reopened.get(...edit), BLOCK.AIR);
  assert.equal(reopened.set(...edit, material), true);
  assert.deepEqual(reopened.save().edits, []);
  assert.equal(original.get(...edit), material);
  cases.push({ seed, region: [rx, rz], shape, stations, cuts: candidate.cuts.size, supports: candidate.supports.size,
    openings: candidate.openings.size, ...budget, low, surface: candidate.route.at(-1), up, down });
}
console.log(JSON.stringify({ generator, historical, cases }, null, 2));
