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
import { replayForestCommerce, verifyForestLedger, verifyForestPrefixes } from '../tools/civilization/forest-pair-commerce.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');

function historical(path, file, pin) {
  const dir = new URL('../docs/developer-checkpoints/evidence/' + path + '/', import.meta.url);
  const report = readFileSync(new URL(file, dir)), ledger = readFileSync(new URL('ledger.json', dir));
  assert.equal(sha(report), pin);
  const r = JSON.parse(report), { receipts, state } = JSON.parse(ledger);
  if (r.warm.serving) {
    assert.equal(r.saved.ledgerSha256, sha(ledger));
    assert(r.cold.exactLedger && r.cold.exactWorkday);
  } else assert.deepEqual([r.warm.ledgerSha256, r.cold.ledgerSha256], [sha(ledger), sha(ledger)]);
  const firstShift = (r.warm.serving ?? r.warm.workers[0]).w;
  const role = { ...r.plot, workerId: firstShift.id, firstShift, trades: r.trades,
    restocks: r.restock ?? receipts.filter(r => r.request.source === 'civ:commerce:restock').map(r => JSON.parse(r.outcome)),
    savedCycles: r.saved.cycle ?? r.cold.workers[0].w.completedCycles };
  return { scope: r.scope, ledger, roles: [role], terms: JSON.parse(state).merchantOffer.terms };
}
const forge = historical('2026-12-27/pixel-forest-small3-forge-job-ready', 'report.json',
  '2b06b9b02ee555ea700e1fa8e740f686964099ac0a5dbf8e0c7529eec10739ad');
const butcher = historical('2026-12-26/claude-five-butchers-batch3/mosscleaver-butcher-job-ready/site-1',
  'actual-job-report.json', '75dc69ef43db0a30974a6d2bc8e56d17c533a6f3c4f8e0e2a2656baf2fec7964');

test('archived Forest jobs replay independently but neither qualifies as a pair', async () => {
  assert.deepEqual(await replayForestCommerce(forge), { wallet: 960, revision: 11, inventory: {},
    accounts: [{wallet:960, funds:1040, stock:4, revision:4, lastSupplyCycle:2}] });
  assert.deepEqual(await replayForestCommerce(butcher), { wallet: 840, revision: 14,
    inventory: { [butcher.terms.itemId]: 1 }, accounts: [{wallet:840, funds:1160, stock:1, revision:5, lastSupplyCycle:2}] });
  for (const role of [forge,butcher]) {
    await assert.rejects(verifyForestLedger(role), /forge and butcher/);
    await assert.rejects(verifyForestPrefixes(role), /forge and butcher/);
  }
  await assert.rejects(replayForestCommerce({ ...forge, scope: butcher.scope }));
});

// Structural reducer fixture only. No village stage, world, browser, worker observation
// or export. The normal merchant owner produces every offer, quote, settlement and supply.
async function journal(forgeCycle = 1, butcherCycle = 2) {
  const { indexedDB } = nativeJournalDatabases();
  const identity = {site:'civ:surface-v1:1165802:-2:-3',seed:1165802,generator:forge.scope.generator}, scope = combinedVillagePlacementScope(identity);
  const actorId = 'civ-builder', isCurrent = () => true;
  const pair = [forge, butcher];
  const placements = pair.map(({ roles: [{ canonicalId, sourceVersion }] }, i) =>
    ({ canonicalId, sourceVersion, origin: i ? [-1094,7,-1855] : [-1240,10,-1899], turns: 0 }));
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
      const { canonicalId, sourceVersion } = placements[i], workerId = identity.site + (i ? ':mosscleaver:butcher' : ':blacksmith');
      const completedCycles = i ? butcherCycle : forgeCycle;
      let supply = completedCycles;
      const venue = await openStockSettlementCommerce({ indexedDB, scope, seed: identity.seed, isCurrent,
        readCounter: () => ({ canonicalId, sourceVersion, sourceRevision: 1 }), readSupplyCycle: () => supply },
      { label: 'Unit test', terms, placementReference: reference });
      const shop = await venue.openCommerce();
      assert(shop);
      const paid = [];
      for (const offerId of i ? ['buy', 'sell', 'buy'] : ['buy', 'sell']) {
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

test('memory-only real stock reducers, one purse, separate accounts and all seven confirmations', async () => {
  const fixture = await journal();
  const expected = { wallet:800, revision:23, inventory:{[butcher.terms.itemId]:1}, accounts:[
    { wallet:800, funds:1040, stock:4, revision:4, lastSupplyCycle:2 },
    { wallet:800, funds:1160, stock:2, revision:5, lastSupplyCycle:3 },
  ] };
  assert.deepEqual(await replayForestCommerce(fixture), expected);
  const revisions = [];
  assert.deepEqual(await verifyForestPrefixes({...fixture,open:async pin => {
    const bytes = await fixture.open(pin);
    revisions.push(JSON.parse(bytes).revision);
    return bytes;
  }}), expected);
  assert.deepEqual(revisions,[7,10,11,16,19,22,23]);
  await assert.rejects(verifyForestLedger(fixture), /placement and paving/);
});

test('a real catch-up batch is not separate first and second forge deliveries', async () => {
  const fixture = await journal(2);
  const first = fixture.roles[0].restocks[0];
  assert.deepEqual([first.quantity,first.consumed[0].quantity],[4,2]);
  await assert.rejects(replayForestCommerce(fixture), /distinct first forge delivery/);
});

test('reject proof swaps, independent worker failures, wrong recipe, inventory, funds and extra payments', async () => {
  const { ledger, roles, scope } = await journal();
  for (const [name, change] of Object.entries({
    order: r => r.reverse(),
    alias: ([a,b]) => b.workerId = a.workerId,
    source: ([a,b]) => a.sourceVersion = b.sourceVersion,
    worker: ([a,b]) => a.firstShift.id = b.workerId,
    workerAtTrade: ([a,b]) => b.trades[1].worker = {id:a.workerId,completedCycles:2},
    workerAtRefill: ([a,b]) => a.refill.worker = {id:b.workerId,completedCycles:2},
    swap: ([a,b]) => [a.trades,b.trades] = [b.trades,a.trades],
    forgeUnpaid: ([a]) => a.trades.pop(),
    butcherUnpaid: ([,b]) => b.trades.pop(),
    forgeIncomplete: ([a]) => a.savedCycles--,
    butcherIncomplete: ([,b]) => b.savedCycles--,
    forgeMissingLot: ([a]) => a.restocks.shift(),
    butcherMissingLot: ([,b]) => b.restocks.pop(),
    capacity: ([,b]) => b.firstShift.completedCycles = 8,
    forgedRecipe: ([a],doc) => {
      a.restocks[1].consumed[0].quantity++;
      doc.receipts[10].outcome = JSON.stringify(a.restocks[1]);
    },
    duplicate: (r,doc) => doc.receipts.push(doc.receipts[5]),
    forgeFunds: (r,doc,s) => s.merchantAccount.funds++,
    butcherFunds: (r,doc,s) => s.additionalMerchants[0].account.funds++,
    inventory: (r,doc,s) => s.inventory.stock[forge.terms.itemId] = 1,
    purse: (r,doc,s) => s.merchantAccount.wallet++,
  })) {
    const observations = structuredClone(roles), doc = JSON.parse(ledger), state = JSON.parse(doc.state);
    change(observations,doc,state);
    doc.state = JSON.stringify(state);
    await assert.rejects(replayForestCommerce({ scope, roles:observations, ledger:Buffer.from(JSON.stringify(doc)) }),name);
  }
});

test('neither merchant can borrow any payment or delivery prefix', async () => {
  const fixture = await journal();
  for (const i of [0,1]) {
    const roles = structuredClone(fixture.roles);
    for (const step of [...roles[i].trades, roles[i].refill]) {
      const original = step.ledgerSha256;
      step.ledgerSha256 = roles[1-i].refill.ledgerSha256;
      await assert.rejects(verifyForestPrefixes({...fixture,roles}));
      step.ledgerSha256 = original;
    }
  }
});

test('a rehashed prefix with correct receipts but foreign account state fails the stock reader', async () => {
  const fixture = await journal();
  const step = fixture.roles[1].trades[0];
  const doc = JSON.parse(await fixture.open(step.ledgerSha256)), state = JSON.parse(doc.state);
  state.merchantAccount.stock++;
  doc.state = JSON.stringify(state);
  const tampered = Buffer.from(JSON.stringify(doc));
  step.ledgerSha256 = sha(tampered);
  await assert.rejects(verifyForestPrefixes({...fixture,
    open: async id => id === step.ledgerSha256 ? tampered : fixture.open(id) }));
});
