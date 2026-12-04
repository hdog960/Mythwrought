import assert from 'node:assert/strict';
import { LEGACY_WORLD_MIN_Y } from '../../src/depth.mjs';
import { WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR as previous,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { admitEntranceChamber } from '../../src/living-underworld/entrance-chamber.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS as limits } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { surveyUnderworldEntrance } from '../../src/living-underworld/ordinary-surface-entrance.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { BLOCK, baseBlock, collides } from '../../src/voxel.mjs';

const cases = [];
for (const [seed, rx, rz, carves, stations] of [
  [180, -1, 0, 3018, 59], [-743, 0, -1, 3276, 88], [10301, -1, 0, 3089, 65],
]) {
  const historical = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  const profile = fourRegionProfile(seed, generator);
  const base = new FourRegionWorld(seed, profile), world = new Pack2LiveWorld(base);
  const source = {
    naturalAt: (x, y, z) => historical.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => historical.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => historical._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) ||
      historical.shatteredPeaksDiscoveryReserves(x, y, z) || historical.naturalUnderworldCutAt(x, y, z)
  };
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const getPack2State = (x, y, z) => historical.environmentWaterState(x, y, z);
  let cursor, scan, probes = 0;
  do {
    scan = surveyUnderworldEntrance(seed, rx, rz, { source, sourceId: previous, biomeAt, requiredBiome: 'plains',
      controller: { collides, stepPlayer }, getPack2State, limit: 8, cursor });
    cursor = scan.cursor;
    probes += scan.probes;
  } while (cursor);
  assert.equal(scan.state, 'admitted');
  const { plan } = scan;
  const cuts = admitEntranceChamber(seed, plan, source, getPack2State);
  assert.equal(cuts.size, carves);
  for (const key of cuts) {
    const [x, y, z] = key.split(',').map(Number);
    assert.equal(base.naturalUnderworldCutAt(x, y, z), true);
    assert.equal(historical.naturalUnderworldCutAt(x, y, z), false);
    assert.notEqual(historical.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), BLOCK.AIR);
    assert.equal(source.protectedAt(x, y, z), false);
    if (y >= LEGACY_WORLD_MIN_Y) assert.equal(biomeAt(x, z), 'plains');
  }
  for (const key of plan.support) {
    const point = key.split(',').map(Number);
    assert.equal(world.get(...point), historical.get(...point));
  }
  for (const key of plan.openings) {
    const point = key.split(',').map(Number);
    assert.equal(base.naturalDepthOpening(...point), true);
    assert.equal(historical.naturalDepthOpening(...point), false);
  }
  const bounds = actualGallerySectionCosts(cuts, source.naturalAt);
  const positiveFaces = bounds.reduce((sum, owner) => sum + owner.faces, 0);
  assert.ok(positiveFaces <= limits.faceGrowth);
  assert.ok(bounds.every(owner => owner.faces <= limits.perChunkFaceGrowth));
  const route = plan.route;
  assert.equal(route.length, stations);
  const down = traverseRetainedDescent(world, route.toReversed());
  const up = traverseRetainedDescent(world, route);
  assert.equal(down.reached, stations);
  assert.equal(up.reached, stations);
  const edit = [...cuts].find(key => key.split(',').map(Number)[1] < -7).split(',').map(Number);
  assert.equal(world.set(...edit, BLOCK.STONE), true);
  const saved = world.save();
  const reopened = restoreFourRegionWorld(saved, profile);
  assert.deepEqual(reopened.save(), saved);
  assert.equal(reopened.get(...edit), BLOCK.STONE);
  assert.equal(reopened.set(...edit, BLOCK.AIR), true);
  assert.deepEqual(reopened.save().edits, []);
  assert.deepEqual(historical.save().edits, []);
  cases.push({ seed, region: [rx, rz], probes, carves, stations, supports: plan.support.size,
    openings: plan.openings.size, positiveFaces, owners: bounds.length, route, down, up, edit });
}
const starter = new FourRegionWorld(180, fourRegionProfile(180, generator));
assert.equal(starter.naturalUnderworldCutAt(150, -31, 128), true);
assert.equal(starter.get(150, -31, 128), BLOCK.AIR);
assert.equal(starter.get(-528, 127, 0), 505);
console.log(JSON.stringify({ generator, previous, cases }, null, 2));
