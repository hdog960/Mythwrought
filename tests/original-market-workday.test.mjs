import assert from 'node:assert/strict';
import test from 'node:test';
import { readOriginalMarketFixtures } from '../src/civilization/original-trade-shop-fixtures.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { M7_ENVIRONMENT_GENERATOR } from '../src/manual-biomes/profile-world.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { verifyAuthoredServiceWorkday } from '../tools/civilization/original-service-workday.mjs';

const names = ['west-herbs', 'east-potions'];

function placedMarket(turns = 0) {
  const width = 18, depth = 10, voxels = [];
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
    voxels.push({ x, y: 1, z, kind: 'floor', material: 'live:wood' });
  }
  const routeTargets = names.map((name, i) => {
    const left = 2 + i * 9;
    for (let x = left + 1; x <= left + 3; x++) {
      voxels.push({ x, y: 2, z: 7, kind: 'fixture', material: 'pack5:086', role: name + '-trade-counter' });
    }
    voxels.push({ x: left + 1, y: 2, z: 6, kind: 'fixture', material: 'pack5:087', role: name + '-stock-display' });
    return { name, x: left + 2, y: 2, z: 5 };
  });
  const blueprint = { category: 'market-square', extents: { x: width, z: depth }, voxels, routeTargets,
    rooms: [{ uses: ['vendor-stalls'], bounds: { x0: 2, x1: width - 2, z0: 4, z1: 8 } }] };
  const plan = { origin: [40, 4, 56], turns };
  const orient = tradePlacementTransform(blueprint, plan);
  const world = { seed: 180, generationProfile: { generator: M7_ENVIRONMENT_GENERATOR },
    get: (_x, y) => y <= 5 ? BLOCK.WOOD : BLOCK.AIR };
  const layer = createPack5ConstructionLayer(world);
  world.pack5Layer = layer;
  world.pack5Collision = layer.collidesPack5;
  const choices = readOriginalMarketFixtures(blueprint);
  const replace = (choice, { rotation = (choice.orientation + turns) % 4, variant = choice.variant } = {}) => {
    assert.equal(layer.place(choice.asset, orient(choice.at), rotation, variant).ok, true);
  };
  for (const choice of choices) replace(choice);
  const workdays = () => verifyAuthoredServiceWorkday(world, blueprint, plan, { marketStalls: true });
  const stock = choices.find(choice => choice.authoredUse === 'west-herbs-stock-display');
  const counter = choices.find(choice => choice.at.join(',') === '4,2,7');
  return { workdays, layer, orient, replace, stock, counter, blueprint };
}

function assertWestRefuses(evidence) {
  const [west, east] = evidence;
  assert.deepEqual(west, { name: 'west-herbs', refusal: 'unverified-source-anchors' });
  assert.equal(east.visitor.name, 'east-potions');
  assert.ok(east.verifiedMovementTicks.every(tick => tick > 0));
}

test('both mounted stock display booths keep their own original anchors and bidirectional workday', () => {
  for (const turns of [0, 1]) {
    const rows = placedMarket(turns).workdays();
    assert.deepEqual(rows.map(row => row.visitor.name), names);
    assert.deepEqual(rows[0].sourceAnchors, { counter: [4, 2, 7], stock: [3, 2, 6] });
    assert.deepEqual(rows[0].staff.cell, [3, 2, 5]);
    assert.deepEqual(rows[0].station, [4, 2, 6]);
    assert.ok(rows.every(row => row.verifiedMovementTicks.every(tick => tick > 0)));
  }
});

test('missing, replaced, or rotated display fixtures refuse only their own stall', () => {
  const { workdays, layer, orient, replace, stock, counter } = placedMarket();
  assert.equal(layer.remove(orient(stock.at)), true);
  assertWestRefuses(workdays());
  replace(stock, { variant: 'curio-arcade' });
  assertWestRefuses(workdays());
  assert.equal(layer.remove(orient(stock.at)), true);
  replace(stock);
  assert.equal(layer.remove(orient(counter.at)), true);
  replace(counter, { rotation: (counter.orientation + 2) % 4 });
  assertWestRefuses(workdays());
});

test('the stock display role requires the authored display material and keeps older stock selection', () => {
  const market = placedMarket();
  const stock = market.blueprint.voxels.find(cell => cell.role === 'west-herbs-stock-display');
  stock.material = 'pack5:086';
  assertWestRefuses(market.workdays());
  stock.material = 'pack5:087';
  market.blueprint.voxels.push({ x: 3, y: 2, z: 4, kind: 'fixture', material: 'pack4:057', role: 'west-herbs-stock' });
  const [west] = market.workdays();
  assert.equal(west.staff.name, 'west-herbs-stock');
  assert.deepEqual(west.sourceAnchors.stock, [3, 2, 4]);
});
