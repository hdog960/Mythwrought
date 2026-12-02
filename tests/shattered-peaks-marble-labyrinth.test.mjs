import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { openMarbleLabyrinthWitness } from '../src/manual-biomes/shattered-peaks-marble-labyrinth.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('The Marble Labyrinth retains its source roof and lets the player round both loops', () => {
  const terrain = new ShatteredPeaksStrataWorld(10301);
  let cursor = null, result;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, -5, -1, { version: 13, limit: 64, cursor });
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.family, 'The Marble Labyrinth');
  const plan = result.discovery, view = openMarbleLabyrinthWitness(terrain, plan);
  assert.ok(plan.roof.length >= 80 && plan.footings.length >= 100);
  assert.equal(plan.loops.length, 2);
  for (const [x, y, z] of [...plan.roof, ...plan.footings]) {
    assert.notEqual(terrain.get(x, y, z), BLOCK.AIR);
    assert.equal(view.get(x, y, z), terrain.get(x, y, z));
  }
  for (const path of [plan.route, ...plan.loops]) {
    const route = path.map(([x, feet, z]) => ({ x, feet, z }));
    assert.ok(replayShatteredPeaksGroundRoute(view, route).ok);
    assert.ok(replayShatteredPeaksGroundRoute(view, route.toReversed()).ok);
  }
});
