import assert from 'node:assert/strict';
import test from 'node:test';
import { biome130Block } from '../src/biome130-registry.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openObsidianCrownWitness, surveyObsidianCrown } from '../src/manual-biomes/shattered-peaks-obsidian-crown.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';
import { BLOCK } from '../src/voxel.mjs';

const obsidian = biome130Block('biome130:107').blockId;

test('the crown roots five obsidian pinnacles beside a preserved, walkable ridge', () => {
  const terrain = new ShatteredPeaksStrataWorld(10301), options = { x: -538, z: -156, axis: 'x' };
  const plan = surveyObsidianCrown(terrain, options);
  assert.equal(plan?.name, 'The Obsidian Crown');
  assert.equal(plan.footings.length, 12);
  assert.equal(plan.cells.length, 47);
  assert.equal(plan.cells.filter(([, , , id]) => id === obsidian).length, 5);
  assert.equal(plan.route.length, 15);
  const witness = openObsidianCrownWitness(terrain, plan), route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.equal(witness.get(...plan.crest), obsidian);
  assert.equal(new Set(plan.cells.map(cell => cell.slice(0, 3).join(','))).size, plan.cells.length);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
  for (const point of plan.footings) assert.equal(witness.get(...point), terrain.get(...point));
  for (const point of [plan.footings[0], plan.crest, plan.route[7]]) {
    assert.equal(surveyObsidianCrown(terrain, { ...options,
      reservedAt: (a, b, c) => a === point[0] && b === point[1] && c === point[2] }), null);
  }
  for (const limit of [13, 64]) {
    let cursor = null, probes = 0;
    do {
      const result = surveyShatteredPeaksDiscoveryTile(terrain, -5, -2, { version: 5, cursor, limit });
      probes += result.probes;
      cursor = result.cursor;
      if (!cursor) assert.deepEqual([result.family, result.discovery, probes], [plan.name, plan, 3446]);
    } while (cursor);
  }
  assert.ok(terrain.set(...plan.crest, BLOCK.WOOD));
  assert.equal(surveyObsidianCrown(terrain, options), null);
});
