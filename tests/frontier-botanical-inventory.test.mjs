import assert from 'node:assert/strict';
import test from 'node:test';
import * as inventory from '../src/age-of-integration/private-inventory-ports.mjs';

test('the original Milkcup Clover source opens only its own inventory capacity',()=>{
  assert.equal(typeof inventory.grantPrivateBotanicalHarvest,'function');
  const base=inventory.emptyStarterInventory, actor=inventory.privateCivilizationActor;
  const item='artifice:material:frontier-milkcup-clover';
  assert.equal(inventory.grantPrivateBotanicalHarvest(base,'veilreach:flora:prism-fringe'),null);
  assert.equal(inventory.applyPrivateInventoryDelta(base,{itemId:item,playerItemDelta:1}),null);
  const gathered=inventory.grantPrivateBotanicalHarvest(base,'veilreach:flora:milkcup-clover');
  assert.equal(gathered.revision,1);
  assert.deepEqual(gathered.stock,{[item]:1});
  assert.equal(gathered.capacity[item],32);
  assert.equal(base.capacity[item],undefined);
  const saved=inventory.replacePrivateInventory('{}',actor,gathered);
  assert.deepEqual(inventory.readPrivateInventory(saved,actor),gathered);
  assert.equal(inventory.applyPrivateInventoryDelta(gathered,{itemId:item,playerItemDelta:32}),null);
});
