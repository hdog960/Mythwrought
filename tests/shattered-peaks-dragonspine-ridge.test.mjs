import assert from 'node:assert/strict';
import test from 'node:test';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { openDragonspineRidgeWitness, surveyDragonspineRidge } from '../src/manual-biomes/shattered-peaks-dragonspine-ridge.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('Dragonspine Ridge joins unequal stone spurs on an original walking shelf', () => {
  const terrain = new ShatteredPeaksStrataWorld(-743), site = { x: -672, z: -141, axis: 'z' };
  const plan = surveyDragonspineRidge(terrain, site);
  assert.equal(plan?.name, 'Dragonspine Ridge');
  assert.equal(plan.route.length, 21);
  assert.equal(plan.cells.length, 134);
  assert.equal(plan.footings.length, 22);
  const occupied = new Set(plan.cells.map(cell => cell.slice(0, 3).join(',')));
  const connected = [plan.crest];
  occupied.delete(plan.crest.join(','));
  const adjacent = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const point of connected) for (const offset of adjacent) {
    const neighbor = point.map((coordinate, axis) => coordinate + offset[axis]);
    if (occupied.delete(neighbor.join(','))) connected.push(neighbor);
  }
  assert.equal(connected.length, plan.cells.length);
  const witness = openDragonspineRidgeWitness(terrain, plan);
  for (const point of plan.footings) assert.equal(witness.get(...point), terrain.get(...point));
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
  const key = plan.crest.join(',');
  assert.equal(surveyDragonspineRidge(terrain, { ...site, reservedAt: (...point) => point.join(',') === key }), null);
  for (const limit of [13, 64]) {
    let cursor = null, probes = 0;
    do {
      const result = surveyShatteredPeaksDiscoveryTile(terrain, -6, -2, { version: 8, cursor, limit });
      probes += result.probes;
      cursor = result.cursor;
      if (!cursor) assert.deepEqual([result.family, result.discovery, probes], [plan.name, plan, 1620]);
    } while (cursor);
  }
});
