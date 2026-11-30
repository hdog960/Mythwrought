import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { openCrystalSanctuaryWitness, surveyCrystalSanctuary } from '../src/manual-biomes/shattered-peaks-crystal-sanctuary.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('the crystal sanctuary keeps its original court and rooted crystal columns', () => {
  const terrain = new ShatteredPeaksStrataWorld(10301), options = { x: -392, z: -21, axis: 'z' };
  const plan = surveyCrystalSanctuary(terrain, options);
  assert.equal(plan?.name, 'The Crystal Sanctuary');
  assert.equal(plan.route.length, 17);
  assert.equal(plan.footings.length, 18);
  assert.equal(plan.cells.length, 56);
  const witness = openCrystalSanctuaryWitness(terrain, plan);
  assert.equal(witness.get(...plan.crest), BLOCK.CRYSTAL);
  assert.ok(plan.cells.filter(cell => cell[3] === BLOCK.CRYSTAL).length > 20);
  for (const point of plan.footings) assert.equal(witness.get(...point), terrain.get(...point));
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
  assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
  const veto = plan.crest.join(',');
  assert.equal(surveyCrystalSanctuary(terrain, { ...options, reservedAt: (...cell) => cell.join(',') === veto }), null);
  for (const limit of [13, 64]) {
    let cursor = null, probes = 0;
    do {
      const result = surveyShatteredPeaksDiscoveryTile(terrain, -4, -1, { version: 6, cursor, limit });
      probes += result.probes;
      cursor = result.cursor;
      if (!cursor) assert.deepEqual([result.family, result.discovery, probes], [plan.name, plan, 1018]);
    } while (cursor);
  }
});
