import assert from 'node:assert/strict';
import test from 'node:test';
import { readSettlementBearingColumn, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR as current, WORLD_ASCENSION_WORLDSCAR_GENERATOR as historical }
  from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';

test('Civilization surveys upper Shattered Peaks terrain and excludes protected landmarks', () => {
  const seed = -743;
  const open = generator => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const world = open(current);
  const previous = open(historical);
  for (const [x, y, z] of [[-657, 47, -97], [-650, 57, -92]]) {
    assert.equal(world.get(x, y, z), 503);
    assert.deepEqual(readSettlementBearingColumn(world, x, z), { topY: y, id: 503 });
    assert.equal(readSettlementBearingColumn(previous, x, z), null);
  }

  const rift = [[-670, 23, -99], [-670, 24, -99], [-667, 35, -98], [-673, 25, -101]];
  assert.deepEqual(rift.map(point => world.get(...point)), [500, 0, 503, 505]);
  for (const point of rift) assert.equal(settlementCellProtected(world, ...point), true);
  for (const [x, , z] of rift) assert.equal(readSettlementBearingColumn(world, x, z), null);
  const observatorySeed = 10301;
  const observatory = new Pack2LiveWorld(new FourRegionWorld(observatorySeed, fourRegionProfile(observatorySeed, current)));
  for (let y = 38; y <= 57; y++) {
    assert.equal(observatory.get(-1593, y, -1181), 0);
    assert.equal(settlementCellProtected(observatory, -1593, y, -1181), true);
  }
  assert.deepEqual(world.save().edits, []);
  assert.deepEqual(previous.save().edits, []);
});
