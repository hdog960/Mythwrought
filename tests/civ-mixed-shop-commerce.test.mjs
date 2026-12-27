import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { openGameplayTransactions } from '../src/age-of-integration/gameplay-transactions.mjs';
import { validPrivateCivilizationState } from '../src/age-of-integration/private-roster-adoption.mjs';
import { combinedVillagePlacementScope } from '../src/civilization/service-placement.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { openStockSettlementCommerce } from '../src/civilization/stock-settlement-commerce.mjs';
import { replayShopCommerce, verifyShopLedger, verifyShopPrefixes } from '../tools/civilization/shop-cohort-commerce.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
function historical(path, file, pin) {
  const dir = new URL('../docs/developer-checkpoints/evidence/2026-12-26/' + path + '/', import.meta.url);
  const report = readFileSync(new URL(file, dir)), ledger = readFileSync(new URL('ledger.json', dir));
  assert.equal(sha(report), pin);
  const r = JSON.parse(report);
  assert.deepEqual([r.warm.ledgerSha256, r.cold.ledgerSha256], [sha(ledger), sha(ledger)]);
  const { receipts, state } = JSON.parse(ledger), firstShift = r.firstShift ?? r.warm.workers[0].w;
  const role = { ...r.plot, workerId: firstShift.id, firstShift, trades: r.trades,
    restocks: receipts.filter(row => row.request.source === 'civ:commerce:restock').map(row => JSON.parse(row.outcome)),
    savedCycles: r.warm.completedCycles ?? r.cold.workers[0].w.completedCycles };
  return { scope: r.scope, ledger, roles: [role], terms: JSON.parse(state).merchantOffer.terms };
}
const bakery = historical('business-three-bakery-verified/frostmill', 'report.json',
  '9550668ae178210ceb2681834a283a693c591020d09be51dfb1037d4dbee69ce');
const butcher = historical('claude-five-butchers-batch4/thornhook-butcher-job-ready/site-1', 'actual-job-report.json',
  '1c2fc1b1c6b5809c4f1590d2db8445f55e9f8eaa406cc1eff1f674c2536ffe70');

for (const role of [bakery, butcher]) {
  test(role.terms.merchantId + ' archived single-site ledger replays, cannot qualify as two', async () => {
    const account = await replayShopCommerce(role);
    assert.deepEqual(account, { wallet: 840, revision: 14, inventory: { [role.terms.itemId]: 1 },
      accounts: [{ wallet: 840, stock: 1, funds: 1160, lastSupplyCycle: 2, revision: 5 }] });
    await assert.rejects(verifyShopLedger(role), /two paid workers/);
    await assert.rejects(replayShopCommerce({ ...role, scope: role === bakery ? butcher.scope : bakery.scope }));
  });
}

// Structural reducer fixture only. No village stage, world, browser, worker observation
// or export. The normal merchant owner produces every offer, quote, settlement and supply.
async function journal() {
  const { indexedDB } = nativeJournalDatabases();
  const identity = bakery.scope, scope = combinedVillagePlacementScope(identity);
  const actorId = 'civ-builder', isCurrent = () => true;
  const pair = [bakery, butcher];
  const placements = pair.map(({ roles: [{ canonicalId, sourceVersion }] }, i) =>
    ({ canonicalId, sourceVersion, origin: [i * 100, 7, 0], turns: 0 }));
  const reference = villagePlacementReceiptReference(identity, sha('unit-test-only')),
    road = villagePlacementReceiptReference(identity, sha('unit-test-road-only'), 'road');
  const owner = await openGameplayTransactions({ indexedDB, scope, canInitialize: () => true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
    initialState: JSON.stringify({ settlement: identity.site }), validateState: validPrivateCivilizationState,
    plan(request, state) {
      const { claim } = villagePlacementReceiptRoute(request.evidence);
      return { claim, state, outcome: request.evidence === reference ? JSON.stringify({ reference, placements }) : road };
    } });
  try {
    assert((await owner.initialize()).ok);
    for (const [i, evidence] of [reference, road].entries()) {
      const { source, claim } = villagePlacementReceiptRoute(evidence);
      assert((await owner.commit({ actorId, source, sourceRevision: '0', expectedRevision: i,
        attemptId: claim, evidence })).ok);
    }
    const roles = [], objects = new Map();
    async function record() {
      const { raw } = await owner.snapshot(), pin = sha(raw);
      objects.set(pin, Buffer.from(raw));
      return pin;
    }
    for (const [i, { terms }] of pair.entries()) {
      const { canonicalId, sourceVersion } = placements[i], workerId = identity.site + (i ? ':thornhook:butcher' : ':frostmill:baker');
      const completedCycles = i + 1;
      let supply = completedCycles;
      const venue = await openStockSettlementCommerce({ indexedDB, scope, seed: identity.seed, isCurrent,
        readCounter: () => ({ canonicalId, sourceVersion, sourceRevision: 1 }), readSupplyCycle: () => supply },
      { label: 'Unit test', terms, placementReference: reference });
      const shop = await venue.openCommerce();
      assert(shop);
      const paid = [];
      for (const offerId of ['buy', 'sell', 'buy']) {
        const quote = await shop.requestQuote(offerId);
        assert.equal(quote.totalUnits, offerId === 'sell' ? 80 : 120);
        assert((await shop.submitTrade({ quoteId: quote.quoteId, offerId })).committed);
        paid.push(await record());
      }
      supply++;
      assert(await shop.refresh());
      const { raw } = await owner.snapshot();
      assert(await shop.refresh());
      assert.equal((await owner.snapshot()).raw, raw, 'Same cycle cannot grant another lot');
      const events = kind => JSON.parse(raw).receipts.filter(r => r.request.source === 'civ:commerce:' + kind)
        .map(r => JSON.parse(r.outcome)).filter(r => r.merchantId === canonicalId);
      roles.push({ canonicalId, sourceVersion, workerId, firstShift: { completedCycles },
        savedCycles: supply, trades: events('action').map((actual,j) => ({ actual, ledgerSha256:paid[j] })),
        refill:{ledgerSha256:await record()}, restocks: events('restock') });
    }
    return { scope: identity, open: async pin => objects.get(pin), ledger: Buffer.from((await owner.snapshot()).raw), roles };
  } finally { owner.close(); }
}

test('memory-only two-shop reducer keeps two accounts, two inventory items and one purse', async () => {
  const fixture = await journal();
  assert.deepEqual(await replayShopCommerce(fixture), { wallet: 680, revision: 26,
    inventory: { [bakery.terms.itemId]: 1, [butcher.terms.itemId]: 1 },
    accounts: [1, 2].map(stock => ({ wallet: 680, funds: 1160, stock, revision: 5, lastSupplyCycle: stock + 1 })) });
  await assert.rejects(verifyShopLedger(fixture), /placement and paving/);
});

test('reject cross-role, missing or extra payments, manufactured refill, inventory and purse', async () => {
  const { ledger, roles, scope } = await journal();
  for (const [name, change] of Object.entries({
    alias: ([a, b]) => b.workerId = a.workerId,
    version: ([a, b]) => b.sourceVersion = a.sourceVersion,
    duplicate: ([a, b]) => b.canonicalId = a.canonicalId,
    trades: ([a, b]) => b.trades = a.trades,
    absent: ([a]) => a.trades.pop(),
    late: ([, b]) => b.savedCycles--,
    cap: ([, b]) => b.firstShift.completedCycles = 8,
    refill: ([, b]) => b.restocks.pop(),
    repeat: ([a]) => a.restocks[1].cycle--,
    replayed: (r, l) => l.receipts.push(l.receipts.at(-1)),
    paid: (r, l) => l.receipts[17].request.evidence = l.receipts[5].request.evidence,
    gap: (r, l) => l.receipts.splice(17, 1),
    funds: (r, l, state) => state.additionalMerchants[0].account.funds++,
    purse: (r, l, state) => state.merchantAccount.wallet++,
    inventory: (r, l, state) => state.inventory.stock[butcher.terms.itemId]++,
  })) {
    const observations = structuredClone(roles), aggregate = JSON.parse(ledger), state = JSON.parse(aggregate.state);
    change(observations, aggregate, state);
    aggregate.state = JSON.stringify(state);
    await assert.rejects(replayShopCommerce({ scope, roles: observations, ledger: Buffer.from(JSON.stringify(aggregate)) }), name);
  }
});

test('all eight stock prefixes are independently required, in order and for the right shop', async () => {
  const fixture = await journal();
  await verifyShopPrefixes(fixture);
  for (const substitute of [undefined,fixture.roles[1].trades[1].ledgerSha256,fixture.roles[0].refill.ledgerSha256]) {
    const roles = structuredClone(fixture.roles);
    roles[0].trades[1].ledgerSha256 = substitute;
    await assert.rejects(verifyShopPrefixes({...fixture,roles}));
  }
});
