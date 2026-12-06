import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPrivateCommerceInventory, privateCivilizationActor,
  readPrivateInventory, replayPrivateCommerceInventory } from '../src/age-of-integration/private-inventory-ports.mjs';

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

test('cold trade replay applies the exact settled receipt to the same inventory', () => {
  const inventory = readPrivateInventory('{}', privateCivilizationActor);
  const offer = { itemId: 'artifice:material:dry-twig', merchantId: 'redwash', currencyRef: 'fixture:currency',
    catalogRevision: 'catalog:1', valuationRevision: 'valuation:1', stockPolicyRevision: 'stock:1' };
  const outcome = { kind: 'adventure-trade', pendingRevision: 'q1', quoteId: 'q1', itemId: offer.itemId,
    merchantId: offer.merchantId, currencyRef: offer.currencyRef, side: 'buy', quantity: 2, totalUnits: 240 };
  const { itemId, merchantId, side, quantity } = outcome;
  const evidence = { scope: { actorId: privateCivilizationActor }, attemptId: 'q1:action', expectedAggregateRevision: 1,
    itemId, merchantId, side, quantity, expectedCurrencyRef: offer.currencyRef, expectedTotalUnits: outcome.totalUnits,
    expectedCatalogRevision: offer.catalogRevision, expectedValuationRevision: offer.valuationRevision,
    expectedStockPolicyRevision: offer.stockPolicyRevision };
  const receipt = { claim: 'q1:action', revision: 2, outcome: JSON.stringify(outcome),
    request: { actorId: privateCivilizationActor, source: 'civ:commerce:action', attemptId: 'q1:action',
      expectedRevision: 1, evidence: JSON.stringify(evidence) } };
  assert.deepEqual(replayPrivateCommerceInventory(inventory, receipt, offer),
    applyPrivateCommerceInventory(inventory, { itemId, playerItemDelta: 2 }));
  assert.equal(replayPrivateCommerceInventory(inventory, { ...receipt, revision: 3 }, offer), null);
  assert.equal(replayPrivateCommerceInventory(inventory, { ...receipt,
    outcome: JSON.stringify({ ...outcome, quantity: 3 }) }, offer), null);
  assert.equal(replayPrivateCommerceInventory(inventory, receipt, { ...offer, currencyRef: 'foreign' }), null);
});
