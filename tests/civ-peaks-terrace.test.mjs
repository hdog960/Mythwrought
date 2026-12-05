import assert from 'node:assert/strict';
import test from 'node:test';
import { readSettlementBearingColumn, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { prepareVillageRoad } from '../src/civilization/village-road.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as latest, WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR as current,
  WORLD_ASCENSION_WORLDSCAR_GENERATOR as historical }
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

test('Civilization keeps the original Observatory and Starfall access clear', () => {
  const seed = 42;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, latest)));
  const before = world.save();
  for (const [x, y, z] of [[-200, 10, -587], [1595, 8, -237]]) {
    assert.equal(world.get(x, y, z), 0);
    assert.equal(settlementCellProtected(world, x, y, z), true);
    assert.equal(readSettlementBearingColumn(world, x, z), null);
  }
  assert.deepEqual(readSettlementBearingColumn(world, 1595, -239), { topY: 7, id: 404 });
  const site = { classification: 'village', biome: 'enchanted-forest' };
  const road = z => prepareVillageRoad(world, { site,
    route: [1594, 1595, 1596].map(x => [x, 8, z]), reserved: () => false });
  assert.equal(road(-237), null);
  assert.deepEqual(road(-239).cells.map(cell => cell.at), [[1595, 7, -239]]);
  assert.deepEqual(world.save(), before);
});
