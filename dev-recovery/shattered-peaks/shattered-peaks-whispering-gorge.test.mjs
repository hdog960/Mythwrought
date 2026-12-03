import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { openWhisperingGorgeWitness, surveyWhisperingGorge } from '../src/manual-biomes/shattered-peaks-whispering-gorge.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('The Whispering Gorge winds through supported narrows with an exposed floor', () => {
  const terrain = new ShatteredPeaksStrataWorld(10301);
  let result, cursor = null;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, 8, 3, { version: 14, limit: 64, cursor });
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.family, 'The Whispering Gorge');
  const plan = result.discovery, view = openWhisperingGorgeWitness(terrain, plan);
  const crosses = plan.route.map(point => point[plan.axis === 'x' ? 2 : 0]);
  assert.ok(new Set(crosses).size >= 4);
  assert.ok(plan.cutStations >= 9 && plan.footings.length >= 50);
  assert.equal(view.get(...plan.marker), plan.cells.find(cell => cell.slice(0, 3).join(',') === plan.marker.join(','))[3]);
  for (const point of plan.footings) {
    assert.notEqual(terrain.get(...point), BLOCK.AIR);
    assert.equal(view.get(...point), terrain.get(...point));
  }
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.ok(replayShatteredPeaksGroundRoute(view, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(view, route.toReversed()).ok);
  const [x, , z] = plan.origin;
  assert.equal(surveyWhisperingGorge(terrain, { x, z, axis: plan.axis,
    reservedAt: (...point) => point.join(',') === plan.marker.join(',') }), null);
});
