// Offline verification of one unmodified combined-civ-placement journal.
// Independent of the live actor, street, geometry and custody checks in the receiver.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { readPrivateCreatureRoster } from '../../src/age-of-integration/private-roster-adoption.mjs';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { combinedVillagePlacementScope } from '../../src/civilization/service-placement.mjs';
import { consecutiveVillageRoadStages, readVillageCohortPlacements, villageCohortPlacementOutcome,
  villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { villageBakeries } from '../../src/civilization/original-village-bakeries.mjs';
import { villageBakeryTerms } from '../../src/civilization/ordinary-village-bakery.mjs';
import { generalStoreSources } from '../../src/civilization/original-general-store.mjs';
import { redwashTerms } from '../../src/civilization/redwash-stock-commerce.mjs';
import { nativeJournalDatabases } from '../../tests/helpers/duplicative-rpg-native-journal-db.mjs';

const sha = raw => createHash('sha256').update(raw).digest('hex');
const registry = [
  villageBakeries.find(r => r.canonicalId === 'r2:bakery:mountain:medium:03'),
  generalStoreSources.find(r => r.canonicalId === 'r2:butcher:mountain:small:04'),
];
const tradeSequence = [['buy', 120], ['sell', 80], ['buy', 120]];
const sequence = ['civ:merchant-offer', 'civ:commerce:restock',
  ...tradeSequence.flatMap(() => ['civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear']),
  'civ:commerce:restock'];

function termsFor(row) {
  const { canonicalId, sourceVersion, key, stockPolicyRevision } = row;
  if (row === registry[0]) return villageBakeryTerms(row);
  const supply = deliveryStockForPolicy(stockPolicyRevision);
  assert.deepEqual(supply, { canonicalId, itemId: row.itemId, capacity: 8 });
  return { ...redwashTerms, merchantId: canonicalId, placementVersion: sourceVersion, itemId: row.itemId,
    stockPolicyRevision, stockCapacity: supply.capacity, stock: 0,
    catalogRevision: 'civ:' + key + ':wares-v1', valuationRevision: 'adventure:ad5:' + key + '-v1' };
}

function verifyReceipts(role, row, receipts, scope) {
  const terms = termsFor(row), merchantId = row.canonicalId, itemId = terms.itemId;
  const workerId = scope.site + ':' + row.key + ':' + row.occupation;
  assert.deepEqual([role.canonicalId, role.sourceVersion, role.workerId], [merchantId, row.sourceVersion, workerId]);
  const cycle = role.firstShift.completedCycles;
  assert(Number.isSafeInteger(cycle) && cycle > 0 && cycle + 1 <= terms.stockCapacity, 'No room for next shift');
  // The first worker may have moved on while the second served the customer.
  assert(Number.isSafeInteger(role.savedCycles) && role.savedCycles >= cycle + 1);
  assert.deepEqual(receipts.map(r => r.request.source), sequence);
  const lots = [receipts[1], receipts.at(-1)].map(r => JSON.parse(r.outcome));
  assert.deepEqual(lots, [cycle, cycle + 1].map((day, i) => ({ kind: 'adventure-merchant-restock',
    merchantId, itemId, cycle: day, quantity: i === 0 ? cycle : 1 })));
  assert.deepEqual(role.restocks, lots);
  assert.equal(role.trades.length, tradeSequence.length);
  for (const [i, [side, totalUnits]] of tradeSequence.entries()) {
    const { actual } = role.trades[i], payment = JSON.parse(receipts[3 + 3 * i].outcome);
    assert.equal(typeof payment.quoteId, 'string');
    assert.deepEqual(payment, { kind: 'adventure-trade', pendingRevision: payment.quoteId, quoteId: payment.quoteId,
      merchantId, itemId, side, quantity: 1, currencyRef: terms.currencyRef, totalUnits });
    assert.deepEqual(actual, payment);
  }
  return { terms, cycle };
}

// Replay only the stock journal. This layer can also inspect an individual historical
// ledger for regression tests. It never grants placement, installed or cohort credit.
export async function replayShopCommerce({ scope, ledger, roles }) {
  assert(Buffer.isBuffer(ledger));
  const raw = ledger.toString('utf8'), aggregate = JSON.parse(raw);
  assert(Buffer.from(JSON.stringify(aggregate)).equals(ledger), 'Noncanonical journal');
  const owner = combinedVillagePlacementScope(scope), { receipts, revision } = aggregate;
  assert.equal(aggregate.scope, JSON.stringify([owner.worldId, owner.profileId, owner.generation]));
  assert.equal(settlementClassForSite(scope.site), 'village');
  assert.equal(aggregate.version, 1);
  assert(roles.length === 1 || roles.length === 2);
  assert.equal(revision, 2 + roles.length * sequence.length);
  const state = JSON.parse(aggregate.state);
  assert.equal(state.settlement, scope.site);
  assert.equal(state.additionalMerchants?.length ?? 0, roles.length - 1);
  const placementReference = receipts[0].request.evidence;
  const plots = readVillageCohortPlacements(placementReference, receipts[0].outcome);
  assert.equal(plots?.length, roles.length);
  const rows = roles.map((role, i) => roles.length === 2 ? registry[i] :
    registry.find(r => r.canonicalId === role.canonicalId));
  const { indexedDB, databases } = nativeJournalDatabases({ abortPut: () => assert.fail('Unexpected replay write') });
  // Supply the exact aggregate bytes to the ordinary read-only snapshot API. Its
  // stock reducer replays reservations, payment, release, inventory and both supplies.
  const profiles = new Map([[JSON.stringify(aggregate.scope), raw]]);
  databases.set(GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, profiles]]));
  const wallet = 1000 - 160 * roles.length, accounts = [];
  const inventory = Object.fromEntries(rows.map(row => [termsFor(row).itemId, 1]));
  assert.equal(Object.keys(inventory).length, roles.length);
  for (const [i, row] of rows.entries()) {
    assert(plots.some(p => p.canonicalId === row.canonicalId && p.sourceVersion === row.sourceVersion && p.turns === 0));
    const start = 2 + i * sequence.length;
    const { terms, cycle } = verifyReceipts(roles[i], row, receipts.slice(start, start + sequence.length), scope);
    const saved = await readPrivateCreatureRoster({ indexedDB, scope: owner, seed: scope.seed, isCurrent: () => true,
      merchantId: row.canonicalId });
    assert(saved.ok, saved.reason);
    assert.deepEqual(saved.merchantOffer, { terms, placementReference });
    assert.deepEqual(saved.merchantOfferReceipt, receipts[start]);
    assert.equal(saved.merchantPrimary, i === 0);
    assert.equal(saved.merchantPending, null);
    assert.deepEqual(saved.merchantAccount, { wallet, funds: 1160, stock: cycle, revision: 5, lastSupplyCycle: cycle + 1 });
    assert.deepEqual(saved.inventory.stock, inventory);
    assert.equal(saved.inventory.revision, 3 * roles.length);
    accounts.push(saved.merchantAccount);
  }
  return { wallet, inventory, accounts, revision };
}

export async function verifyShopLedger({ scope, placement, paving, ledger, roles }) {
  assert.equal(roles.length, 2, 'Expected two paid workers');
  assert(consecutiveVillageRoadStages(placement, paving, scope), 'Foreign or nonconsecutive placement and paving');
  const { receipts } = JSON.parse(ledger);
  for (const [i, bytes] of [placement, paving].entries()) {
    const evidence = villagePlacementReceiptReference(scope, sha(bytes), i ? 'road' : 'placement');
    const { claim, source } = villagePlacementReceiptRoute(evidence);
    const outcome = i ? evidence : villageCohortPlacementOutcome(evidence, placement);
    assert(outcome);
    assert.deepEqual(receipts[i], { revision: i + 1, request: { actorId: 'civ-builder', source,
      sourceRevision: '0', attemptId: claim, expectedRevision: i, evidence }, claim, outcome });
  }
  return replayShopCommerce({ scope, ledger, roles });
}

// Open each actual confirmation and delivery before crediting either role.
// The prefix must pass the stock snapshot reader and exactly prefix the final journal.
export async function verifyShopPrefixes({scope, ledger, roles, open}) {
  const final = JSON.parse(ledger), owner = combinedVillagePlacementScope(scope);
  assert.equal(roles.length, 2);
  for (const [i, role] of roles.entries()) {
    const term = termsFor(registry[i]), cycle = role.firstShift.completedCycles;
    assert.equal(role.trades.length, 3);
    for (const [j, step] of [...role.trades, role.refill].entries()) {
      const bytes = await open(step.ledgerSha256), raw = bytes.toString('utf8'), data = JSON.parse(raw);
      const revision = 2 + i * sequence.length + [5, 8, 11, 12][j];
      assert.equal(sha(bytes), step.ledgerSha256);
      assert.equal(JSON.stringify(data), raw);
      assert.deepEqual([data.version, data.revision, data.scope, data.receipts],
        [1, revision, final.scope, final.receipts.slice(0, revision)]);
      const { indexedDB, databases } = nativeJournalDatabases({ abortPut: () => assert.fail('Unexpected prefix write') });
      const profiles = new Map([[JSON.stringify(data.scope), raw]]);
      databases.set(GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, profiles]]));
      const snapshot = await readPrivateCreatureRoster({ indexedDB, scope: owner, seed: scope.seed, isCurrent: () => true,
        merchantId: role.canonicalId });
      assert(snapshot.ok, snapshot.reason);
      assert.equal(snapshot.merchantPending, null);
      assert.deepEqual(snapshot.merchantOffer.terms, term);
      const spent = [120, 40, 160, 160][j];
      assert.deepEqual(snapshot.merchantAccount, { wallet: 1000 - i * 160 - spent, funds: 1000 + spent,
        stock: cycle - [1, 0, 1, 0][j], revision: j + 2, lastSupplyCycle: cycle + Number(j === 3) });
      assert.equal(snapshot.inventory.stock[term.itemId] ?? 0, Number(j !== 1));
      if (i) assert.equal(snapshot.inventory.stock[termsFor(registry[0]).itemId], 1);
    }
  }
  assert.equal(roles[1].refill.ledgerSha256, sha(ledger));
}
