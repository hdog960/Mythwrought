import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createAdventureCommitGuard } from '../../src/age-of-discovery/adventure-commit-guard.mjs';
import { gameplayTransition } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor, readPrivateInventory, replacePrivateInventory, validPrivateInventory }
  from '../../src/age-of-integration/private-inventory-ports.mjs';
import { villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { auditRedwashCounter } from './village-plot-replay.mjs';

const [uni, servicePath, villagePath] = process.argv.slice(2);
assert.ok(uni && servicePath && villagePath, 'Pass pinned UNI, Redwash service and six-building fixture paths');
const git = (...args) => execFileSync('git', args, { cwd: uni, encoding: 'utf8' }).trim();
const uniHead = '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d';
assert.equal(git('rev-parse', 'HEAD'), uniHead);
assert.equal(git('status', '--porcelain'), '');
const load = file => import(pathToFileURL(resolve(uni, 'src/age-of-discovery', file)));
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const [{ priceQuote }, { planReservedTrade }, { planPendingReservation, planPendingClear }, service, village, evidence] = await Promise.all([
  load('commerce-quote.mjs'), load('reserved-commerce.mjs'), load('pending-trade-plan.mjs'), read(servicePath), read(villagePath),
  read(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/redwash-live-counter.json', import.meta.url)),
]);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(hash(service.record), evidence.redwash.serviceWitnessSha256);
assert.equal(hash(village.record), evidence.digest);
const placement = villagePlacementStageScope(service.record);
assert.deepEqual(villagePlacementStageScope(village.record), placement);
const scope = { worldId: String(placement.seed), profileId: placement.generator, generation: 'redwash-commerce-audit' };
const actorId = privateCivilizationActor;
const fullScope = { ...scope, actorId };
const itemId = 'artifice:material:dry-twig';
const currencyRef = 'fixture:currency';
const merchantId = evidence.redwash.canonicalId;
const catalogRevision = 'fixture:catalog:1';
const valuationRevision = 'fixture:valuation:1';
const stockPolicyRevision = 'fixture:stock:1';
const route = request => request.source.split(':').at(-1);
let proof;
const access = auditRedwashCounter(service, village,
  row => row.sourceVersion === evidence.redwash.sourceVersion && row.canonicalId === merchantId,
  readCounter => { proof = tradeAtCounter(readCounter); });
assert.deepEqual(access.point, evidence.redwash.point);
console.log(JSON.stringify({ uniHead, placement, access, proof, fixtureTerms: true }, null, 2));

function tradeAtCounter(readCounter) {
  const verifiedCounter = readCounter();
  assert.equal(verifiedCounter.canonicalId, merchantId);
  assert.deepEqual(verifiedCounter.point, evidence.redwash.point);
  const inventory = readPrivateInventory('{}', actorId);
  assert.ok(inventory.capacity[itemId] > 0);
  const context = { ...fullScope, mode: 'survival', writable: true, active: true };
  const initial = { settlement: placement.site, adventure: { pendingTrade: null }, economy: {
    wallet: 1000, merchantFunds: 1000, stock: 8, revision: 0,
  } };
  const initialState = replacePrivateInventory(JSON.stringify(initial), actorId,
    { ...inventory, stock: { [itemId]: 2 }, revision: 1 });
  let raw, offered, accessCurrent = true, corruptWrite = false;
  const currentAccess = () => accessCurrent && same(readCounter(), verifiedCounter);
  const numeric = value => Number.isSafeInteger(value) && value >= 0;
  function transfer(source, plan) {
    const state = JSON.parse(source);
    const inv = readPrivateInventory(source, actorId);
    const stock = { ...inv.stock, [itemId]: (inv.stock[itemId] ?? 0) + plan.playerItemDelta };
    if (stock[itemId] === 0) delete stock[itemId];
    const { economy } = state;
    return replacePrivateInventory(JSON.stringify({ ...state, economy: {
      wallet: economy.wallet + plan.playerCurrencyDelta, merchantFunds: economy.merchantFunds + plan.merchantCurrencyDelta,
      stock: economy.stock + plan.merchantStockDelta, revision: economy.revision + 1,
    } }), actorId, { ...inv, stock, revision: inv.revision + 1 });
  }
  const host = {
    scope, readContext: () => context, canInitialize: () => true, initialState,
    validateState(image) {
      const state = JSON.parse(image);
      return state.settlement === placement.site && state.inventory && validPrivateInventory(state.inventory) &&
        state.adventure && Object.values(state.economy).every(numeric) && state.economy.stock <= 10;
    },
    commitGuard: createAdventureCommitGuard({ upstreamGuard: () => true, authorize: (before, after, request) =>
      route(request) === 'clear' || currentAccess(), route, headroom: () => true }),
    verifyReservation: (request, pending) => currentAccess() && same(pending, offered.pending),
    reservationClaim: request => request.attemptId,
    verifyPending: pending => same(pending, offered.pending),
    readCommerceFrame(image, request) {
      const { economy } = JSON.parse(image), inv = readPrivateInventory(image, actorId);
      return { scope: fullScope, accessId: 'fixture:redwash:public-counter', currencyRef, catalogRevision,
        valuationRevision, stockPolicyRevision, mode: 'survival', authorized: currentAccess(), active: true,
        inReach: currentAccess(), aggregateRevision: request.expectedRevision, stockCapacity: 10,
        balance: economy.wallet, merchantFunds: economy.merchantFunds, inventoryQuantity: inv.stock[itemId] ?? 0,
        inventoryCapacity: inv.capacity[itemId], quoteInput: quoteInput(offered.expected.side, economy) };
    },
    resolveCommerceRequest: () => offered.expected,
    verifyCommerce: request => currentAccess() && same(request, offered.expected),
    applyCommerce(before, plan) {
      const after = transfer(before, plan);
      if (!corruptWrite) return after;
      const state = JSON.parse(after);
      return JSON.stringify({ ...state, economy: { ...state.economy, stock: state.economy.stock + 1 } });
    },
    verifyCommerceEffect(before, after, plan) {
      const old = JSON.parse(before), next = JSON.parse(after);
      return next.economy.wallet - old.economy.wallet === plan.playerCurrencyDelta &&
        next.economy.merchantFunds - old.economy.merchantFunds === plan.merchantCurrencyDelta &&
        next.economy.stock - old.economy.stock === plan.merchantStockDelta &&
        (next.inventory.stock[itemId] ?? 0) - (old.inventory.stock[itemId] ?? 0) === plan.playerItemDelta &&
        next.inventory.revision === old.inventory.revision + 1 && next.economy.revision === old.economy.revision + 1;
    },
    tradeClaim: request => request.attemptId,
    plan(request, state) {
      switch (route(request)) {
        case 'reserve': return planPendingReservation(request, state, offered.pending, host);
        case 'action': return planReservedTrade(request, state, host);
        case 'clear': return planPendingClear({ raw, host, transition: gameplayTransition, request, rawState: state, ports: {
          verifyPending: host.verifyPending, verifySnapshot: snapshot => snapshot.raw === raw,
          verifyOutcome: receipt => same(receipt, offered.receipt), verifyFinalDenial: () => false,
          verifyClear: (request, pending, review) => review.status === 'committed' && review.receiptRevision === offered.receipt.revision,
          clearClaim: request => request.attemptId,
        } });
        default: return null;
      }
    },
  };
  const initialize = gameplayTransition(undefined, { kind: 'initialize' }, host);
  assert.equal(initialize.result.ok, true);
  raw = initialize.next;
  const commit = request => gameplayTransition(raw, { kind: 'commit', request }, host);
  const deny = request => { const result = commit(request); assert.equal(result.result.ok, false); assert.equal(result.next, undefined); };
  const apply = request => { const result = commit(request); assert.equal(result.result.ok, true, result.result.reason); raw = result.next; return result.result.receipt; };
  const read = () => gameplayTransition(raw, { kind: 'read' }, host).result;
  const quoteInput = (side, economy) => ({ side, itemId, merchantId, revision: economy.revision, quantity: 2,
    stock: economy.stock, baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000 });
  for (const side of ['buy', 'sell']) {
    const { revision, state } = read();
    const input = quoteInput(side, JSON.parse(state).economy);
    const quote = priceQuote(input, value => value === input && currentAccess());
    assert.ok(quote.ok);
    const request = (kind, expectedRevision, evidence) => ({ actorId, source: `fixture:commerce:${kind}`,
      sourceRevision: String(verifiedCounter.sourceRevision), attemptId: `${side}:${kind}`, expectedRevision, evidence });
    const expected = { scope: fullScope, attemptId: `${side}:action`, itemId, merchantId, side, quantity: input.quantity,
      expectedAggregateRevision: revision + 1, expectedStockRevision: input.revision, expectedCatalogRevision: catalogRevision,
      expectedValuationRevision: valuationRevision, expectedStockPolicyRevision: stockPolicyRevision,
      expectedCurrencyRef: currencyRef, expectedTotalUnits: quote.totalUnits };
    const action = request('action', revision + 1, JSON.stringify(expected));
    offered = { expected, pending: { scope, actionKind: 'trade', quoteId: `${side}:offer`, pendingRevision: `${side}:pending`, request: action } };
    const reservation = request('reserve', revision, offered.pending.quoteId);
    const clear = request('clear', revision + 2, action.attemptId);
    deny({ ...action, expectedRevision: revision });
    accessCurrent = false;
    deny(reservation);
    accessCurrent = true;
    apply(reservation);
    accessCurrent = false;
    deny(action);
    accessCurrent = true;
    if (side === 'buy') {
      corruptWrite = true;
      deny(action);
      corruptWrite = false;
    }
    const intercepted = commit(action);
    assert.ok(intercepted.result.ok && intercepted.next);
    offered.receipt = apply(action);
    assert.equal(raw, intercepted.next);
    assert.deepEqual(commit(action).result, { ok: true, replayed: true, receipt: offered.receipt });
    deny({ ...action, evidence: 'changed quote' });
    apply(clear);
    assert.equal(JSON.parse(read().state).adventure.pendingTrade, null);
  }
  const final = read(), after = JSON.parse(final.state);
  assert.equal(after.economy.wallet, 920);
  assert.equal(after.economy.wallet + after.economy.merchantFunds, 2000);
  assert.equal(after.inventory.stock[itemId] + after.economy.stock, 10);
  assert.equal(after.inventory.stock[itemId], 2);
  assert.equal(final.revision, 6);
  const receipts = gameplayTransition(raw, { kind: 'receiptPage', actorId, afterRevision: 0, limit: 6 }, host).result.receipts;
  assert.equal(receipts.length, 6);
  return { itemId, currencyRef, economy: after.economy, inventory: after.inventory.stock,
    revisions: receipts.map(receipt => receipt.revision), outcomes: receipts.map(receipt => JSON.parse(receipt.outcome).kind),
    unreachableBeforeReservationRefused: true, revokedDuringSettlementRefused: true, exactRetryReplayed: true,
    changedQuoteRefused: true, alteredStockWriteRefused: true, conservedCurrencyAndItems: true };
}
