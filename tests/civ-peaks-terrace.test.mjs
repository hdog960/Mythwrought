import assert from 'node:assert/strict';
import test from 'node:test';
import { readSettlementBearingColumn, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { scanVillageConnection } from '../src/civilization/village-connection.mjs';
import { prepareVillageRoad } from '../src/civilization/village-road.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as latest, WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR as current,
  WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR as generated,
  WORLD_ASCENSION_WORLDSCAR_GENERATOR as historical }
  from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK } from '../src/voxel.mjs';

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

test('a generated v46 survey still protects the native Peaks rift and reads the original terraces', () => {
  const seed = -743;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generated)));
  const before = world.save();
  assert.deepEqual(readSettlementBearingColumn(world, -657, -97), { topY: 47, id: 503 });
  assert.deepEqual(readSettlementBearingColumn(world, -650, -92), { topY: 57, id: 503 });
  for (const [x, y, z] of [[-670, 24, -99], [-667, 35, -98]]) {
    assert.equal(world.base.shatteredPeaksDiscoveryReserves(x, y, z), true);
    assert.equal(settlementCellProtected(world, x, y, z), true);
    assert.equal(readSettlementBearingColumn(world, x, z), null);
  }
  assert.deepEqual(world.save(), before);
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

test('Civilization preserves Frostfather Grove approach supports and headroom', () => {
  const seed = -28480;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, latest)));
  const before = world.save();
  for (const [x, feet, z] of [[1473, 10, 1739], [1475, 11, 1739]]) {
    assert.equal(world.get(x, feet, z), 0);
    assert.equal(world.get(x, feet - 1, z), 272);
    assert.equal(settlementCellProtected(world, x, feet, z), true);
    assert.equal(settlementCellProtected(world, x, feet - 1, z), true);
    assert.equal(readSettlementBearingColumn(world, x, z), null);
  }
  assert.deepEqual(readSettlementBearingColumn(world, 1471, 1739), { topY: 9, id: 272 });
  const site = { classification: 'village', biome: 'snow' };
  const road = x => prepareVillageRoad(world, { site,
    route: [1738, 1739, 1740].map(z => [x, 10, z]), reserved: () => false });
  assert.equal(road(1473), null);
  assert.deepEqual(road(1471).cells.map(cell => cell.at), [[1471, 9, 1739]]);
  assert.deepEqual(world.save(), before);
});

test('Civilization protects the original Buried Fragment path in Forgotten Sands', () => {
  const seed = 42;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, latest)));
  const before = world.save();
  assert.equal(world.get(687, 9, 59), 0);
  assert.equal(settlementCellProtected(world, 687, 9, 59), true);
  assert.equal(settlementCellProtected(world, 687, 8, 59), true);
  assert.equal(readSettlementBearingColumn(world, 687, 59), null);
  assert.deepEqual(readSettlementBearingColumn(world, 687, 57), { topY: 8, id: 257 });
  const site = { classification: 'village', biome: 'desert' };
  const road = z => prepareVillageRoad(world, { site,
    route: [686, 687, 688].map(x => [x, 9, z]), reserved: () => false });
  assert.equal(road(59), null);
  assert.deepEqual(road(57).cells.map(cell => cell.at), [[687, 8, 57]]);
  assert.deepEqual(world.save(), before);
});

test('Civilization refuses roads with an unsupported or obstructed endpoint', () => {
  const seed = 42;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, latest)));
  const site = { classification: 'village', biome: 'desert' };
  const route = [686, 687, 688].map(x => [x, 9, 57]);
  const plan = () => prepareVillageRoad(world, { site, route, reserved: () => false });
  const initial = plan();
  assert.ok(initial?.isCurrent());

  assert.equal(world.set(686, 8, 57, BLOCK.AIR), true);
  assert.equal(initial.isCurrent(), false);
  assert.equal(plan(), null);
  assert.equal(world.set(686, 8, 57, 257), true);

  assert.equal(world.set(688, 9, 57, BLOCK.STONE), true);
  assert.equal(plan(), null);
  assert.equal(world.set(688, 9, 57, BLOCK.AIR), true);
  assert.deepEqual(plan().cells, initial.cells);
});

test('the reverse settlement walk sees an edit made after the forward walk', () => {
  const seed = 42;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, latest)));
  const start = [686, 9, 57], end = [688, 9, 57];
  const search = scanVillageConnection(world, { biome: 'desert' }, start, end, () => false);
  let step = search.next();
  while (!step.done && step.value !== 'route-walk') step = search.next();
  assert.equal(step.value, 'route-walk');
  assert.equal(world.set(...end, BLOCK.STONE), true);
  do step = search.next(); while (!step.done);
  assert.equal(step.value.forward.ok, true);
  assert.equal(step.value.reverse.reason, 'INITIAL_SUPPORT');
});
