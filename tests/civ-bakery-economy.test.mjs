import assert from 'node:assert/strict';
import test from 'node:test';
import { allowsRegisteredMerchantWare, deliveryStockForPolicy, merchantRestockQuantity, planCommerceSettlement }
  from '../src/age-of-discovery/commerce-settlement.mjs';
import { applyPrivateCommerceInventory, privateCivilizationActor as actorId, privateCommerceInventoryCapacity,
  privateInventoryItems, readPrivateInventory } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock, validPrivateCivilizationState } from '../src/age-of-integration/private-roster-adoption.mjs';
import { villageBakeryTerms } from '../src/civilization/ordinary-village-bakery.mjs';
import { ordinaryTheaterHillDoorLanes } from '../src/civilization/ordinary-theater-hill.mjs';
import { originalShopWares, villageBakeryWares, villageButcherWares } from '../src/civilization/original-shop-wares.mjs';
import { villageBakeries, villageBakeryForPlot } from '../src/civilization/original-village-bakeries.mjs';
import { villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';

const itemId = 'artifice:material:bread';
const scope = { worldId: 'world:179', profileId: 'mythwrought-world-ascension-v120', generation: 'v1', actorId };
const site = 'civ:surface-v1:179:-8:0';
const placementReference = villagePlacementReceiptReference({ site, seed: 179, generator: scope.profileId }, 'a'.repeat(64));
const restock = (terms, account, cycle) => planSharedMerchantRestock({ terms, account, pending: null, request: {
  actorId, source: 'civ:commerce:restock', attemptId: 'supply:' + cycle + ':restock', sourceRevision: '3', evidence: String(cycle),
} });
const distance = (a, b) => a.reduce((steps, n, i) => steps + Math.abs(n - b[i]), 0);

test('Bread is a single inventory item, limited to independently stocked village bakeries', () => {
  assert.ok(villageBakeries.length);
  assert.deepEqual(privateInventoryItems.filter(item => item.id === itemId), [{ id: itemId, name: 'Bread', stackMax: 16 }]);
  // Other approved merchants also have recurring workdays; Bread and bakery source policies remain exclusive.
  const bakerySources = new Set(villageBakeries.map(row => row.canonicalId));
  assert.deepEqual(originalShopWares.filter(ware => ware.item.id === itemId || bakerySources.has(ware.canonicalId)), villageBakeryWares);
  assert.equal(new Set(villageBakeryWares.map(ware => ware.policy)).size, villageBakeries.length);
  assert.equal(new Set(villageBakeryWares.map(ware => ware.canonicalId)).size, villageBakeries.length);
  for (const ware of villageButcherWares) {
    const terms = { stockPolicyRevision: ware.policy, stockCapacity: ware.capacity };
    assert.equal(merchantRestockQuantity(terms, 0, 8, 9), 0);
    assert.equal(allowsRegisteredMerchantWare({ ...terms, itemId }), false);
  }
});

for (const row of villageBakeries) {
  const terms = villageBakeryTerms(row);
  test(row.key + ' binds one exact baker, an oven, a service counter and both public approaches', () => {
    const { canonicalId, sourceVersion, turns, fixtures, route, publicCell, paired } = row;
    assert.equal(villageBakeryForPlot({ canonicalId, sourceVersion, turns }), row);
    assert.equal(villageBakeryForPlot({ canonicalId, sourceVersion, turns: 1 }), undefined);
    assert.equal(villageBakeryForPlot({ canonicalId, sourceVersion: '0'.repeat(64), turns }), undefined);
    assert.deepEqual([row.occupation, row.displayName, row.intents.rest[row.publicShift], row.intents.rest[1]],
      ['baker', 'Baker', 'attend-bakery-counter', 'bake-bread']);
    if (row.hearth) {
      const [x, y, z] = row.hearth;
      assert.deepEqual(fixtures.find(f => f.numericId === 177), {at: row.hearth, numericId: 177, orientation: 0});
      assert.deepEqual(route[0], [x, y, z - 1]);
      const crossings = path => path.filter(p => paired.doors.some(d => !d.external && distance(p, d.at) === 0));
      const { worker, customer } = {
        slatecrust: { worker: [[30, 2, 23], [15, 2, 20]], customer: [[15, 2, 12]] },
        honeygrain: { worker: [[42, 2, 31], [30, 2, 22], [17, 2, 16]], customer: [[17, 2, 15]] },
        mossgrain: { worker: [[36, 2, 30], [20, 2, 25]], customer: [[20, 2, 16]] },
      }[row.key];
      assert.deepEqual(crossings(route), worker);
      for (const path of paired.publicCourses) assert.deepEqual(crossings(path.route), customer);
    } else {
      assert.equal(distance(route[0], fixtures.find(f => f.asset === 'pack5:090' && f.variant === 'ashstone-bake-oven').at), 1);
    }
    const counter = fixtures.find(f => f.asset === 'pack5:086' && f.variant === 'ledger-service');
    assert.deepEqual(route.at(-1).map((v, i) => (v + publicCell[i]) / 2), counter.at);
    assert.equal(distance(publicCell, counter.at), 1);
    const contract = { canonicalId, sourceVersion, dimensions: row.contractDimensions, entrances: paired.entrances, orientations: [0] };
    const pose = { origin: [0, 0, 0], turns };
    const lanes = ordinaryTheaterHillDoorLanes(contract, pose);
    assert.equal(paired.publicCourses.length, 2);
    for (const [index, path] of paired.publicCourses.entries()) {
      assert.deepEqual(path.route[0], paired.entrances[index].at);
      assert.deepEqual(path.route.at(-1), publicCell);
      assert.ok(lanes.has(paired.corridors[index].boundaryExit.join(',')));
      if (path.facing === 'west') assert.equal(ordinaryTheaterHillDoorLanes({ ...contract, sourceVersion: '' }, pose), null);
    }
    for (const path of [route, ...paired.publicCourses.map(p => p.route)])
      assert.ok(path.slice(1).every((point, index) => distance(point, path[index]) === 1 && point[1] === path[0][1]));
  });

  test(row.key + ' credits one lot per finished day, survives reopening and caps the shelf at eight', () => {
    assert.deepEqual(deliveryStockForPolicy(terms.stockPolicyRevision),
      { canonicalId: row.canonicalId, itemId, capacity: 8, recurringLot: true });
    assert.deepEqual([terms.merchantId, terms.placementVersion, terms.stock, terms.stockCapacity],
      [row.canonicalId, row.sourceVersion, 0, 8]);
    let account = { wallet: terms.playerFunds, funds: terms.merchantFunds, stock: terms.stock, revision: 0 };
    assert.equal(restock(terms, account, 0), null);
    for (let cycle = 1; cycle <= 8; cycle++) {
      const plan = restock(terms, account, cycle);
      assert.equal(JSON.parse(plan.outcome).quantity, 1);
      account = plan.account;
      assert.deepEqual([account.stock, account.lastSupplyCycle], [cycle, cycle]);
      assert.equal(restock(terms, account, cycle), null);
    }
    const full = restock(terms, account, 9);
    assert.deepEqual(JSON.parse(full.outcome), { kind: 'adventure-merchant-restock', merchantId: row.canonicalId,
      itemId, cycle: 9, quantity: 0, capped: true });
    assert.deepEqual(full.account, { ...account, lastSupplyCycle: 9, revision: account.revision + 1 });
    const afterBuy = { ...full.account, stock: 7, revision: full.account.revision + 1, wallet: 880, funds: 1120 };
    assert.equal(restock(terms, afterBuy, 9), null, 'reopening after buying cannot recover capped bread');
    account = restock(terms, afterBuy, 10).account;
    assert.deepEqual([account.stock, account.lastSupplyCycle], [8, 10]);
    assert.equal(restock(terms, { ...account, stock: 3 }, 11).account.stock, 4);
    account = restock(terms, { ...account, stock: 6 }, 12).account;
    assert.deepEqual([account.stock, account.lastSupplyCycle], [8, 12]);
    assert.equal(restock(terms, { ...account, stock: 7 }, 12), null);
    const saved = { settlement: site, merchantOffer: { terms, placementReference }, merchantAccount: account, adventure: { pendingTrade: null } };
    assert.ok(validPrivateCivilizationState(JSON.stringify(saved)));
    assert.equal(validPrivateCivilizationState(JSON.stringify({ ...saved, merchantAccount: { ...account, stock: 9 } })), false);
  });

  test(row.key + ' trades Bread at 120/80 through the shared settlement and inventory owners', () => {
    let inventory = readPrivateInventory('{}', actorId);
    const registered = allowsRegisteredMerchantWare(terms);
    let account = restock(terms, { wallet: 1000, funds: 1000, stock: 0, revision: 0 }, 1).account;
    for (const [side, price] of [['buy', 120], ['sell', 80], ['buy', 120]]) {
      const request = { scope, attemptId: 'bread-' + account.revision, side, quantity: 1, itemId, merchantId: terms.merchantId,
        expectedStockRevision: account.revision, expectedAggregateRevision: account.revision, expectedTotalUnits: price,
        expectedCatalogRevision: terms.catalogRevision, expectedValuationRevision: terms.valuationRevision,
        expectedStockPolicyRevision: terms.stockPolicyRevision, expectedCurrencyRef: terms.currencyRef };
      const frame = { ...terms, scope, accessId: terms.merchantId, mode: 'survival', active: true, authorized: true, inReach: true,
        aggregateRevision: account.revision, balance: account.wallet, merchantFunds: account.funds, inventoryQuantity: inventory.stock[itemId] ?? 0,
        inventoryCapacity: privateCommerceInventoryCapacity(inventory, itemId, registered),
        quoteInput: { ...terms, side, quantity: 1, stock: account.stock, revision: account.revision } };
      assert.equal(planCommerceSettlement(request, { ...frame, inReach: false }, () => true).ok, false);
      const { plan } = planCommerceSettlement(request, frame, () => true);
      assert.equal(plan.totalUnits, price);
      inventory = applyPrivateCommerceInventory(inventory, plan, registered);
      account = { ...account, stock: account.stock + plan.merchantStockDelta, revision: account.revision + 1,
        wallet: account.wallet + plan.playerCurrencyDelta, funds: account.funds + plan.merchantCurrencyDelta };
      assert.equal(inventory.stock[itemId] ?? 0, side === 'buy' ? 1 : 0);
    }
    assert.deepEqual([account.wallet, account.funds, account.stock], [840, 1160, 0]);
    const saved = JSON.stringify({ settlement: site, inventory, merchantOffer: { terms, placementReference },
      merchantAccount: account, adventure: { pendingTrade: null } });
    assert.ok(validPrivateCivilizationState(saved));
    assert.equal(readPrivateInventory(saved, actorId).stock[itemId], 1);
  });
}
