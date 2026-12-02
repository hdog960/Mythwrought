import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { openWorldscarWitness, surveyWorldscar } from '../src/manual-biomes/shattered-peaks-worldscar.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('The Worldscar cuts an open rift with a supported descent and exit on signed terrain', () => {
  const terrain = new ShatteredPeaksStrataWorld(-743);
  let cursor = null, result;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, 8, -10, { version: 10, limit: 64, cursor });
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.family, 'The Worldscar');
  const plan = result.discovery, witness = openWorldscarWitness(terrain, plan);
  assert.equal(plan.route.length, 25);
  assert.ok(plan.cells.length > 150);
  assert.equal(new Set(plan.cells.map(cell => cell.slice(0, 3).join(','))).size, plan.cells.length);
  const [first, middle, last] = [plan.route[0], plan.route[12], plan.route.at(-1)];
  assert.ok(middle[1] <= Math.min(first[1], last[1]) - 6);
  for (const [x, y, z, id] of plan.cells) assert.equal(witness.get(x, y, z), id);
  for (const point of [...plan.footings, ...plan.rim]) {
    assert.notEqual(terrain.get(...point), BLOCK.AIR);
    assert.equal(witness.get(...point), terrain.get(...point));
  }
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
  const [x, , z] = plan.origin, key = plan.cells[0].slice(0, 3).join(',');
  assert.equal(surveyWorldscar(terrain, { x, z, axis: plan.axis, reservedAt: (...point) => point.join(',') === key }), null);
});
