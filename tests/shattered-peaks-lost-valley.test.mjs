import assert from 'node:assert/strict';
import test from 'node:test';
import { openLostValleyWitness, surveyLostValley } from '../src/manual-biomes/shattered-peaks-lost-valley.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('The Lost Valley has an uncut walking floor between grounded ridges', () => {
  const terrain = new ShatteredPeaksStrataWorld(-743);
  let cursor = null, result;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, 2, -11, { version: 12, limit: 64, cursor });
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.family, 'The Lost Valley');
  const plan = result.discovery, view = openLostValleyWitness(terrain, plan);
  assert.equal(plan.route.length, 19);
  assert.ok(plan.shelteredStations >= 7);
  assert.ok(plan.footings.length >= 10);
  for (const [x, feet, z] of plan.route) {
    for (const y of [feet - 1, feet, feet + 1]) assert.equal(view.get(x, y, z), terrain.get(x, y, z));
  }
  for (const point of plan.footings) assert.equal(view.get(...point), terrain.get(...point));
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.ok(replayShatteredPeaksGroundRoute(view, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(view, route.toReversed()).ok);
  const [x, , z] = plan.origin, key = plan.cells[0].slice(0, 3).join(',');
  assert.equal(surveyLostValley(terrain, { x, z, axis: plan.axis, reservedAt: (...point) => point.join(',') === key }), null);
});
