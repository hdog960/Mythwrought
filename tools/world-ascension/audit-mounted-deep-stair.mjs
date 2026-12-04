import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as baseGenerator } from '../../src/environment-ground.mjs';
import { planGeneratedMiddleStairs } from '../../src/living-underworld/generated-middle-stair.mjs';
import { planGeneratedDeepStair, planGeneratedLowestStair } from '../../src/living-underworld/generated-deep-stair.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { baseBlock, BLOCK } from '../../src/voxel.mjs';

const lowest = process.argv.includes('--lowest');
const generator = lowest ? WORLD_ASCENSION_LOWEST_STAIR_GENERATOR : WORLD_ASCENSION_DEEP_STAIR_GENERATOR;
const priorGenerator = lowest ? WORLD_ASCENSION_DEEP_STAIR_GENERATOR : WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR;
const coordinates = key => key.split(',').map(Number);
const { cases } = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/underworld-mounted-middle-stair-native.json', import.meta.url), 'utf8'));
const results = [];
for (const { seed, region: [rx, rz], shape, stations } of cases) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, baseGenerator));
  const prior = new FourRegionWorld(seed, fourRegionProfile(seed, priorGenerator));
  const profile = fourRegionProfile(seed, generator);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const composed = new Pack2LiveWorld(base);
  const source = {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base.naturalUnderworldCutAt(x, y, z) ||
      base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) || base.shatteredPeaksDiscoveryReserves(x, y, z),
  };
  const middle = planGeneratedMiddleStairs(composed, rx, rz, {
    source, sourceId: baseGenerator, biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => composed.getPack2State(x, y, z),
  }).candidates.find(row => row.shape === shape);
  assert.equal(middle.route.length, stations);
  for (const key of middle.supports) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
  for (const key of middle.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
  const deep = planGeneratedDeepStair(composed, rx, rz, middle, source, () => false);
  if (!deep) {
    assert.equal(seed, 10301);
    assert.equal(world.get(390, -121, 102), prior.get(390, -121, 102));
    assert.deepEqual(world.save(), prior.save());
    results.push({ seed, region: [rx, rz], deepMounted: false, middleRetained: true });
    continue;
  }
  assert.equal(deep.shape, 8);
  assert.equal(deep.joinIndex, 0);
  const stair = lowest ? planGeneratedLowestStair(composed, rx, rz, deep, source, () => false) : deep;
  assert.ok(stair, `No supported lowest stair on seed ${seed}`);
  const predecessor = lowest ? deep : middle;
  if (lowest) {
    for (const key of predecessor.supports) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
    for (const key of predecessor.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
    assert.equal(traverseRetainedDescent(world, deep.route).reached, deep.route.length);
    assert.equal(traverseRetainedDescent(world, deep.route.toReversed()).reached, deep.route.length);
  }
  const added = [...stair.cuts].filter(key => !predecessor.cuts.has(key));
  assert.ok(added.length > 0);
  for (const key of added) {
    const at = coordinates(key);
    assert.notEqual(prior.get(...at), BLOCK.AIR);
    assert.equal(world.get(...at), BLOCK.AIR);
  }
  const up = traverseRetainedDescent(world, stair.route), down = traverseRetainedDescent(world, stair.route.toReversed());
  assert.equal(up.reached, stair.route.length);
  assert.equal(down.reached, stair.route.length);
  assert.deepEqual(world.save(), prior.save());
  const stable = stair.route.slice(1, 8).findIndex((pose, index) => pose.feet === stair.route[index].feet);
  assert.ok(stable >= 0);
  const from = stair.route[stable], at = stair.route[stable + 1];
  let wall;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const distance of [1, 2, 3]) {
      const target = [at.x + dx * distance, at.feet + 1, at.z + dz * distance];
      if (world.get(...target) !== BLOCK.AIR) {
        wall = target;
        break;
      }
    }
    if (wall) break;
  }
  assert.ok(wall);
  const material = world.get(...wall);
  const floor = [at.x, at.feet - 1, at.z];
  const floorMaterial = world.get(...floor);
  assert.equal(world.set(...wall, BLOCK.AIR), true);
  const saved = world.save(), reloaded = restoreFourRegionWorld(saved, profile);
  assert.deepEqual(saved.edits, [[...wall, BLOCK.AIR]]);
  assert.deepEqual(reloaded.save(), saved);
  assert.equal(reloaded.get(...floor), floorMaterial);
  assert.equal(prior.get(...wall), material);
  results.push({ seed, region: [rx, rz], deepMounted: true,
    ...(lowest ? { lowestMounted: true, priorDeepStations: deep.route.length } : {}), shape: stair.shape, joinIndex: stair.joinIndex,
    stations: stair.route.length, newCuts: added.length, residentFaces: stair.residentFaces, stagingFaces: stair.stagingFaces,
    up, down, priorMiddleStations: middle.route.length, mining: { walkFrom: [from.x, from.feet, from.z],
      approach: [at.x, at.feet, at.z], wall, material, floor, floorMaterial }, exactOfflineSavePayload: saved });
}
console.log(JSON.stringify({ generator, priorGenerator, results }, null, 2));
