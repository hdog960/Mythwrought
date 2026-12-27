// Offline commerce only. Actor/workday, native-road, custody and exact live
// ownership checks belong to the paired receiver. Never project a split journal.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { readPrivateCreatureRoster } from '../../src/age-of-integration/private-roster-adoption.mjs';
import { deliveryStockForPolicy, merchantRestockQuantity } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { combinedVillagePlacementScope } from '../../src/civilization/service-placement.mjs';
import { consecutiveVillageRoadStages, readVillageCohortPlacements, villageCohortPlacementOutcome,
  villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { smallForgeCandidates } from '../../src/civilization/original-blacksmith-workplace.mjs';
import { generalStoreSources } from '../../src/civilization/original-general-store.mjs';
import { redwashTerms } from '../../src/civilization/redwash-stock-commerce.mjs';
import { nativeJournalDatabases } from '../../tests/helpers/duplicative-rpg-native-journal-db.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const smith = smallForgeCandidates.find(r => r.canonicalId === 'r3:blacksmith:enchanted-forest:small:3');
const butcher = generalStoreSources.find(r => r.canonicalId === 'r2:butcher:enchanted-forest:medium:02');
const registry = [smith, butcher];

function policy(row) {
  const { canonicalId, sourceVersion, stockPolicyRevision } = row;
  const supply = deliveryStockForPolicy(stockPolicyRevision);
  const forge = row === smith, key = forge ? 'enchanted-forest-blacksmith' : row.key;
  const { capacity, crafting, itemId } = supply;
  assert.equal(supply.canonicalId, canonicalId);
  if (forge) {
    assert.deepEqual([supply.foundingLots, capacity, crafting.id], [4, 8, 'artifice:recipe:flint-flake']);
    assert.deepEqual(crafting.ingredients, [{ itemId: 'artifice:material:flint-shard', quantity: 1 }]);
    assert.deepEqual(crafting.outputs, [{ itemId: 'artifice:material:flint-flake', quantity: 2 }]);
  } else assert.deepEqual(supply, { canonicalId, itemId: row.itemId, capacity: 8 });
  return {
    terms: { ...redwashTerms, merchantId: canonicalId, placementVersion: sourceVersion, itemId,
      catalogRevision: 'civ:' + key + ':wares-v1', valuationRevision: 'adventure:ad5:' + key + '-v1',
      stockPolicyRevision, stockCapacity: capacity, stock: 0 },
    suffix: forge ? 'blacksmith' : row.key + ':' + row.occupation,
    payments: forge ? [120, -80] : [120, -80, 120], crafting,
  };
}

function readBytes(ledger) {
  assert(Buffer.isBuffer(ledger));
  const doc = JSON.parse(ledger);
  assert(Buffer.from(JSON.stringify(doc)).equals(ledger), 'Noncanonical Forest journal');
  return doc;
}

// Every saved prefix must replay through the game's read-only stock reducer,
// including all earlier merchants and the same player's inventory and wallet.
async function snapshot(bytes, scope, final, revision, shops, wallet, stock, actions) {
  const doc = readBytes(bytes), owner = combinedVillagePlacementScope(scope);
  assert.deepEqual([doc.version, doc.revision, doc.scope, doc.receipts],
    [1, revision, final.scope, final.receipts.slice(0, revision)]);
  const state = JSON.parse(doc.state);
  assert.equal(state.settlement, scope.site);
  assert.equal(state.additionalMerchants?.length ?? 0, shops.length - 1);
  const { indexedDB, databases } = nativeJournalDatabases({ abortPut: () => assert.fail('Unexpected journal write') });
  const profiles = new Map([[JSON.stringify(doc.scope), bytes.toString('utf8')]]);
  databases.set(GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, profiles]]));
  const accounts = [];
  for (const [i, { terms, offer, account }] of shops.entries()) {
    const saved = await readPrivateCreatureRoster({ indexedDB, scope: owner, seed: scope.seed,
      isCurrent: () => true, merchantId: terms.merchantId });
    assert(saved.ok, saved.reason);
    assert.deepEqual(saved.merchantOffer, { terms, placementReference: final.receipts[0].request.evidence });
    assert.deepEqual(saved.merchantOfferReceipt, offer);
    assert.equal(saved.merchantPrimary, i === 0);
    assert.equal(saved.merchantPending, null);
    assert.deepEqual(saved.merchantAccount, { wallet, ...account });
    assert.deepEqual(saved.inventory.stock, stock);
    assert.equal(saved.inventory.revision, actions);
    accounts.push(saved.merchantAccount);
  }
  return { wallet, inventory: stock, accounts, revision };
}

// Individual historical journals can be replayed as regression controls only.
export async function replayForestCommerce({ scope, ledger, roles }, open) {
  const doc = readBytes(ledger), owner = combinedVillagePlacementScope(scope);
  assert.equal(doc.scope, JSON.stringify([owner.worldId, owner.profileId, owner.generation]));
  assert.equal(settlementClassForSite(scope.site), 'village');
  const { receipts } = doc;
  const plots = readVillageCohortPlacements(receipts[0].request.evidence, receipts[0].outcome);
  assert(roles.length === 1 || roles.length === 2);
  assert.equal(plots?.length, roles.length);
  const shops = [], inventory = {}, quotes = new Set();
  let wallet = 1000, revision = 2, actions = 0;
  const take = source => {
    const receipt = receipts[revision++];
    assert.equal(receipt.request.source, 'civ:' + source);
    return receipt;
  };
  const check = async step => {
    if (!open) return;
    const bytes = await open(step.ledgerSha256);
    assert.equal(sha(bytes), step.ledgerSha256);
    await snapshot(bytes, scope, doc, revision, shops, wallet, inventory, actions);
  };

  for (const [i, role] of roles.entries()) {
    const row = roles.length === 2 ? registry[i] : registry.find(r => r.canonicalId === role.canonicalId);
    const { terms, suffix, payments, crafting } = policy(row);
    const { merchantId, itemId, currencyRef } = terms;
    const workerId = scope.site + ':' + suffix;
    assert.deepEqual([role.canonicalId, role.sourceVersion, role.workerId], [merchantId, row.sourceVersion, workerId]);
    assert(plots.some(p => p.canonicalId === merchantId && p.sourceVersion === row.sourceVersion && p.turns === 0));
    if ('itemId' in role) assert.equal(role.itemId, itemId);
    if ('policy' in role) assert.equal(role.policy, terms.stockPolicyRevision);
    if ('id' in role.firstShift) assert.equal(role.firstShift.id, workerId);
    const cycle = role.firstShift.completedCycles;
    assert(Number.isSafeInteger(cycle) && cycle >= 1 && cycle < terms.stockCapacity);
    // The stock engine can batch missed forge cycles. A catch-up lot cannot
    // establish separate cycle-1 and cycle-2 recipe receipts for this job.
    if (crafting) assert.equal(cycle, 1, 'Expected a distinct first forge delivery');
    assert(Number.isSafeInteger(role.savedCycles) && role.savedCycles >= cycle + 1);
    assert.equal(role.trades.length, payments.length);
    assert.equal(role.restocks.length, 2);
    const account = { funds: terms.merchantFunds, stock: 0, revision: 0, lastSupplyCycle: 0 };
    shops.push({ terms, offer: take('merchant-offer'), account });
    function deliver(index) {
      const day = cycle + index;
      const quantity = merchantRestockQuantity(terms, account.stock, account.lastSupplyCycle, day);
      assert.equal(quantity, crafting ? 2 : index ? 1 : cycle);
      const outcome = JSON.parse(take('commerce:restock').outcome);
      assert.deepEqual(outcome, { kind: 'adventure-merchant-restock', merchantId, itemId, cycle: day, quantity,
        ...(crafting && { recipeId: crafting.id, consumed: crafting.ingredients }) });
      assert.deepEqual(role.restocks[index], outcome);
      account.stock += quantity;
      account.lastSupplyCycle = day;
      account.revision++;
    }
    deliver(0);
    for (const [j, cost] of payments.entries()) {
      const sign = Math.sign(cost), side = sign === 1 ? 'buy' : 'sell';
      take('commerce:reserve');
      const payment = JSON.parse(take('commerce:action').outcome);
      take('commerce:clear');
      const { quoteId } = payment;
      assert(typeof quoteId === 'string' && quoteId.length && !quotes.has(quoteId));
      quotes.add(quoteId);
      assert.deepEqual(payment, { kind: 'adventure-trade', pendingRevision: quoteId, quoteId, merchantId, itemId,
        side, quantity: 1, currencyRef, totalUnits: Math.abs(cost) });
      const trade = role.trades[j];
      assert.deepEqual(trade.actual, payment);
      if ('worker' in trade) assert.deepEqual([trade.worker.id, trade.worker.completedCycles], [workerId, cycle]);
      account.stock -= sign;
      account.funds += cost;
      account.revision++;
      wallet -= cost;
      if (sign === 1) inventory[itemId] = 1;
      else delete inventory[itemId];
      actions++;
      await check(role.trades[j]);
    }
    deliver(1);
    if (role.refill && 'worker' in role.refill) {
      assert.deepEqual([role.refill.worker.id, role.refill.worker.completedCycles], [workerId, cycle + 1]);
    }
    await check(role.refill);
  }
  assert.equal(receipts.length, revision);
  if (open) assert.equal(roles.at(-1).refill.ledgerSha256, sha(ledger));
  return snapshot(ledger, scope, doc, revision, shops, wallet, inventory, actions);
}

export async function verifyForestLedger({ scope, placement, paving, ledger, roles }) {
  assert.equal(roles.length, 2, 'Expected forge and butcher');
  assert(consecutiveVillageRoadStages(placement, paving, scope), 'Foreign or nonconsecutive placement and paving');
  const { receipts } = readBytes(ledger);
  for (const [i, bytes] of [placement, paving].entries()) {
    const evidence = villagePlacementReceiptReference(scope, sha(bytes), i ? 'road' : 'placement');
    const { claim, source } = villagePlacementReceiptRoute(evidence);
    const outcome = i ? evidence : villageCohortPlacementOutcome(evidence, placement);
    assert(outcome);
    assert.deepEqual(receipts[i], { revision: i + 1, request: { actorId: 'civ-builder', source,
      sourceRevision: '0', attemptId: claim, expectedRevision: i, evidence }, claim, outcome });
  }
  return replayForestCommerce({ scope, ledger, roles });
}

export async function verifyForestPrefixes({ scope, ledger, roles, open }) {
  assert.equal(roles.length, 2, 'Expected forge and butcher');
  assert.equal(typeof open, 'function');
  return replayForestCommerce({ scope, ledger, roles }, open);
}
