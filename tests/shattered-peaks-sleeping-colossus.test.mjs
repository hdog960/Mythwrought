import assert from 'node:assert/strict';
import test from 'node:test';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { openSleepingColossusWitness, surveySleepingColossus } from '../src/manual-biomes/shattered-peaks-sleeping-colossus.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

function survey(terrain, tile, version, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyShatteredPeaksDiscoveryTile(terrain, ...tile, { version, limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { family: result.family, plan: result.discovery, probes };
}

for (const { seed, tile, cells } of [{ seed: -743, tile: [6, -9], cells: 342 }, { seed: 10301, tile: [4, 5], cells: 345 }]) {
  test(`The Sleeping Colossus is a connected outcrop on a retained walking shelf on seed ${seed}`, () => {
    const terrain = new ShatteredPeaksStrataWorld(seed);
    const result = survey(terrain, tile, 9, 64);
    assert.equal(result.family, 'The Sleeping Colossus');
    assert.deepEqual(survey(terrain, tile, 9, 19), result);
    assert.notEqual(survey(terrain, tile, 8, 64).family, result.family);
    const { plan } = result, witness = openSleepingColossusWitness(terrain, plan);
    assert.equal(plan.cells.length, cells);
    assert.equal(plan.footings.length, 95);
    const occupied = new Set(plan.cells.map(cell => cell.slice(0, 3).join(',')));
    assert.equal(occupied.size, plan.cells.length);
    const connected = [plan.crest];
    assert.ok(occupied.delete(plan.crest.join(',')));
    for (const [x, y, z] of connected) {
      for (const point of [[x+1,y,z], [x-1,y,z], [x,y+1,z], [x,y-1,z], [x,y,z+1], [x,y,z-1]]) {
        if (occupied.delete(point.join(','))) connected.push(point);
      }
    }
    assert.equal(occupied.size, 0);
    for (const point of plan.footings) assert.equal(witness.get(...point), terrain.get(...point));
    const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.equal(route.length, 23);
    assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
    assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
    const [x, , z] = plan.origin, key = plan.crest.join(',');
    assert.equal(surveySleepingColossus(terrain, { x, z, axis: plan.axis, direction: plan.direction,
      reservedAt: (...point) => point.join(',') === key }), null);
  });
}
