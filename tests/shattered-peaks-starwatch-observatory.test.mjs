import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { openStarwatchObservatoryWitness, surveyStarwatchObservatory } from '../src/manual-biomes/shattered-peaks-starwatch-observatory.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('Starwatch Observatory has an open sky above a grounded viewing deck and two walking approaches', () => {
  const terrain = new ShatteredPeaksStrataWorld(10301);
  let cursor = null, result;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, -13, -10, { version: 11, limit: 64, cursor });
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.family, 'The Starwatch Observatory');
  const plan = result.discovery, witness = openStarwatchObservatoryWitness(terrain, plan);
  const [x, floor, z] = plan.origin;
  assert.equal(plan.route.length, 19);
  assert.ok(plan.footings.length >= 60);
  assert.notEqual(witness.get(x, floor, z), BLOCK.AIR);
  for (let y = floor + 1; y <= floor + 20; y++) assert.equal(witness.get(x, y, z), BLOCK.AIR);
  for (const point of plan.footings) assert.equal(witness.get(...point), terrain.get(...point));
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.deepEqual(route[9], { x, feet: floor + 1, z });
  assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
  assert.equal(surveyStarwatchObservatory(terrain, { x, z, axis: plan.axis,
    reservedAt: (a, y, b) => a === x && b === z && y === floor }), null);
});
