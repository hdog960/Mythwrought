import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPrivateCommerceInventory, privateCivilizationActor,
  readPrivateInventory, replayPrivateCommerceInventory, replayPrivateCommercePending } from '../src/age-of-integration/private-inventory-ports.mjs';
import { allowsRegisteredMerchantWare, deliveryStockForPolicy, desertBlacksmithStockPolicy, grainBarnForStockPolicy,
  merchantRestockQuantity, saltwindDeliveryLots, saltwindGrainStockPolicy,
  snowrootGrainStockPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { originalStallMerchantId } from '../src/civilization/market-stall-identity.mjs';
import { sunbarterWesternProduceWare, switchbackCliffOreWare, switchbackCliffWoolWare,
  switchbackMountainProvisionsWare } from '../src/civilization/original-shop-wares.mjs';

test('commerce applies one catalog item delta to the existing inventory', () => {
  const inventory = readPrivateInventory('{}', privateCivilizationActor);
  const itemId = 'artifice:material:dry-twig';
  const otherId = Object.keys(inventory.capacity).find(id => id !== itemId);
  const bought = applyPrivateCommerceInventory(inventory, { itemId, playerItemDelta: 2 });
  assert.deepEqual(bought, { ...inventory, stock: { [itemId]: 2 }, revision: 1 });

  const stocked = { ...bought, stock: { ...bought.stock, [otherId]: 1 } };
  const sold = applyPrivateCommerceInventory(stocked, { itemId, playerItemDelta: -2 });
  assert.deepEqual(sold, { ...stocked, stock: { [otherId]: 1 }, revision: 2 });
  assert.deepEqual(stocked.stock, { [itemId]: 2, [otherId]: 1 });

  for (const delta of [0, .5, -3, stocked.capacity[itemId] - 1]) {
    assert.equal(applyPrivateCommerceInventory(stocked, { itemId, playerItemDelta: delta }), null);
  }
  assert.equal(applyPrivateCommerceInventory(stocked, { itemId: 'foreign', playerItemDelta: 1 }), null);
});

test('original barn grain is bounded by completed workdays and adds capacity only on acquisition', () => {
  for (const [policy, canonicalId] of [[saltwindGrainStockPolicy, 'r1:farm-barn:desert:medium:001'],
    [snowrootGrainStockPolicy, 'r1:farm-barn:snow:small:001'],
    ['adventure:ad6:brookrail-grain-v1', 'r1:farm-barn:temperate:medium:001'],
    ['adventure:ad6:wheatfield-grain-v1', 'r1:farm-barn:temperate:small:001'],
    ['adventure:ad6:talus-storehouse-grain-v1', 'r1:farm-barn:mountain:small:001'],
    ['adventure:ad6:switchback-quarry-granary-grain-v1', 'r1:farm-barn:mountain:medium:001'],
    ['adventure:ad6:r1-farm-barn-desert-medium-002-grain-v1', 'r1:farm-barn:desert:medium:002']]) {
    assert.equal(grainBarnForStockPolicy(policy), canonicalId);
    const offer = { stockCapacity: saltwindDeliveryLots, stockPolicyRevision: policy };
    assert.equal(merchantRestockQuantity(offer, 0, 0, 0), 0);
    assert.equal(merchantRestockQuantity(offer, 0, 0, 1), 1);
    assert.equal(merchantRestockQuantity(offer, 1, 1, 1), 0);
    assert.equal(merchantRestockQuantity(offer, 1, 1, saltwindDeliveryLots), saltwindDeliveryLots - 1);
    assert.equal(merchantRestockQuantity(offer, 7, 1, saltwindDeliveryLots), 0);
    assert.equal(merchantRestockQuantity(offer, 7, saltwindDeliveryLots, saltwindDeliveryLots + 1), 0);
  }
  const itemId = 'artifice:material:threshed-grain';
  const before = readPrivateInventory('{}', privateCivilizationActor);
  assert.equal(Object.hasOwn(before.capacity, itemId), false);
  assert.equal(applyPrivateCommerceInventory(before, { itemId, playerItemDelta: -1 }), null);
  const bought = applyPrivateCommerceInventory(before, { itemId, playerItemDelta: 1 });
  assert.equal(bought.stock[itemId], 1);
  assert.equal(bought.capacity[itemId], 32);
  assert.deepEqual(readPrivateInventory(JSON.stringify({ inventory: bought }), privateCivilizationActor), bought);
  assert.equal(Object.hasOwn(before.capacity, itemId), false);
});

test('original smithies process one exact Artifice recipe per completed founding-stock workday', () => {
  for (const size of ['medium', 'large']) {
    const canonicalId = `r3:blacksmith:desert:${size}:1`;
    const stockPolicyRevision = desertBlacksmithStockPolicy(canonicalId);
    const supply = deliveryStockForPolicy(stockPolicyRevision);
    assert.equal(supply.canonicalId, canonicalId);
    assert.equal(supply.crafting.id, 'artifice:recipe:flint-flake');
    assert.deepEqual(supply.crafting.ingredients, [{ itemId: 'artifice:material:flint-shard', quantity: 1 }]);
    const terms = { stockCapacity: supply.capacity, stockPolicyRevision };
    assert.equal(merchantRestockQuantity(terms, 0, 0, 0), 0);
    assert.equal(merchantRestockQuantity(terms, 0, 0, 1), 2);
    assert.equal(merchantRestockQuantity(terms, 1, 1, 1), 0);
    assert.equal(merchantRestockQuantity(terms, 1, 1, 4), 6);
    assert.equal(merchantRestockQuantity(terms, 3, 1, 4), 0);
    assert.equal(merchantRestockQuantity(terms, 0, 4, 12), 0);
    const inventory = readPrivateInventory('{}', privateCivilizationActor);
    const admitted = allowsRegisteredMerchantWare({ ...terms, itemId: supply.itemId });
    assert.equal(applyPrivateCommerceInventory(inventory, { itemId: supply.itemId, playerItemDelta: 1 }, admitted).stock[supply.itemId], 1);
  }
});

test('authored market lots bind to the exact original stall and its registered commodity', () => {
  const wares = [
    [sunbarterWesternProduceWare, 'r2:market-square:desert:large:03/stall/western-shaded-stalls', 'artifice:material:dried-produce'],
    [switchbackCliffOreWare, 'r2:market-square:mountain:medium:01/stall/cliff-ore', 'artifice:material:cliff-ore'],
    [switchbackCliffWoolWare, 'r2:market-square:mountain:medium:01/stall/cliff-wool', 'artifice:material:cliff-wool'],
    [switchbackMountainProvisionsWare, 'r2:market-square:mountain:medium:01/stall/mountain-provisions',
      'artifice:material:mountain-provisions'],
  ];
  for (const [{ stall, policy }, merchantId, itemId] of wares) {
    assert.equal(originalStallMerchantId(stall.canonicalId, stall.sourceVersion, stall.name), merchantId);
    assert.equal(originalStallMerchantId(stall.canonicalId, '0'.repeat(64), stall.name), null);
    assert.deepEqual(deliveryStockForPolicy(policy), { merchantId, itemId, capacity: 8 });
    const terms = { stockCapacity: 8, stockPolicyRevision: policy };
    assert.equal(merchantRestockQuantity(terms, 0, 0, 0), 0);
    assert.equal(merchantRestockQuantity(terms, 0, 0, 1), 1);
    assert.equal(merchantRestockQuantity(terms, 0, 0, 9), 8);
    assert.equal(merchantRestockQuantity(terms, 0, 8, 9), 0);
    const inventory = readPrivateInventory('{}', privateCivilizationActor);
    assert.equal(applyPrivateCommerceInventory(inventory, { itemId, playerItemDelta: 1 }, true).stock[itemId], 1);
  }
});

test('cold trade replay applies the exact settled receipt to the same inventory', () => {
  const inventory = readPrivateInventory('{}', privateCivilizationActor);
  const offer = { itemId: 'artifice:material:dry-twig', merchantId: 'redwash', currencyRef: 'fixture:currency',
    catalogRevision: 'catalog:1', valuationRevision: 'valuation:1', stockPolicyRevision: 'stock:1' };
  const outcome = { kind: 'adventure-trade', pendingRevision: 'q1', quoteId: 'q1', itemId: offer.itemId,
    merchantId: offer.merchantId, currencyRef: offer.currencyRef, side: 'buy', quantity: 2, totalUnits: 240 };
  const { itemId, merchantId, side, quantity } = outcome;
  const scope = { worldId: 'world:42', profileId: 'world:profile', generation: 'civilization:1' };
  const evidence = { scope: { ...scope, actorId: privateCivilizationActor }, attemptId: 'q1:action', expectedAggregateRevision: 1,
    itemId, merchantId, side, quantity, expectedCurrencyRef: offer.currencyRef, expectedTotalUnits: outcome.totalUnits,
    expectedCatalogRevision: offer.catalogRevision, expectedValuationRevision: offer.valuationRevision,
    expectedStockPolicyRevision: offer.stockPolicyRevision };
  const receipt = { claim: 'q1:action', revision: 2, outcome: JSON.stringify(outcome),
    request: { actorId: privateCivilizationActor, source: 'civ:commerce:action', attemptId: 'q1:action',
      expectedRevision: 1, sourceRevision: '1', evidence: JSON.stringify(evidence) } };
  const reservation = { claim: 'q1:reserve', revision: 1,
    request: { actorId: privateCivilizationActor, source: 'civ:commerce:reserve', attemptId: 'q1:reserve',
      expectedRevision: 0, sourceRevision: '1', evidence: 'q1' },
    outcome: JSON.stringify({ kind: 'trade-pending', version: 1, pendingRevision: 'q1', attemptId: 'q1:action',
      pending: { scope, actionKind: 'trade', quoteId: 'q1', pendingRevision: 'q1', request: receipt.request } }) };
  assert.deepEqual(replayPrivateCommerceInventory(inventory, receipt, offer, scope, reservation),
    applyPrivateCommerceInventory(inventory, { itemId, playerItemDelta: 2 }));
  assert.equal(replayPrivateCommerceInventory(inventory, { ...receipt, revision: 3 }, offer, scope, reservation), null);
  assert.equal(replayPrivateCommerceInventory(inventory, { ...receipt,
    outcome: JSON.stringify({ ...outcome, quantity: 3 }) }, offer, scope, reservation), null);
  assert.equal(replayPrivateCommerceInventory(inventory, receipt, { ...offer, currencyRef: 'foreign' }, scope, reservation), null);
  assert.equal(replayPrivateCommerceInventory(inventory, receipt, offer, { ...scope, worldId: 'world:-42' }, reservation), null);
  assert.equal(replayPrivateCommerceInventory(inventory, receipt, offer, scope, { ...reservation, revision: 2 }), null);
  assert.equal(replayPrivateCommerceInventory(inventory, receipt, offer, scope, null), null);

  const { pending } = replayPrivateCommercePending(null, reservation, null, scope);
  const clear = { claim: 'q1:clear', revision: 3, request: { ...receipt.request, source: 'civ:commerce:clear',
    attemptId: 'q1:clear', expectedRevision: 2, evidence: 'trade-action:2' },
    outcome: JSON.stringify({ kind: 'trade-pending-cleared', pendingRevision: 'q1', status: 'committed',
      attemptId: 'q1:action', version: 1, reservationRevision: 1, actionRevision: 2 }) };
  assert.deepEqual(replayPrivateCommercePending(pending, clear, receipt, scope), { pending: null });
  assert.deepEqual(replayPrivateCommercePending(pending, { ...clear, request: { ...clear.request,
    evidence: JSON.stringify(receipt.request) } }, receipt, scope), { pending: null });
  assert.equal(replayPrivateCommercePending(pending, { ...clear, request: { ...clear.request,
    evidence: 'trade-action:1' } }, receipt, scope), null);
  assert.equal(replayPrivateCommercePending(pending, clear, { ...receipt,
    request: { ...receipt.request, evidence: '{}' } }, scope), null);
});
