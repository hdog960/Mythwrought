import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPrivateCommerceInventory, privateCivilizationActor,
  readPrivateInventory } from '../src/age-of-integration/private-inventory-ports.mjs';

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
