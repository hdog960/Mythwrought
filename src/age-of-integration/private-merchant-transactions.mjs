import { planAtomicTradeCancellation } from '../age-of-discovery/atomic-trade-cancellation.mjs';
import { createAdventureCommitGuard } from '../age-of-discovery/adventure-commit-guard.mjs';
import { priceQuote } from '../age-of-discovery/commerce-quote.mjs';
import { planPendingClear, planPendingReservation } from '../age-of-discovery/pending-trade-plan.mjs';
import { planReservedTrade } from '../age-of-discovery/reserved-commerce.mjs';
import { openGameplayTransactions, gameplayTransition } from './gameplay-transactions.mjs';
import { privateCivilizationActor as actorId, readPrivateInventory, replacePrivateInventory,
  validPrivateInventory } from './private-inventory-ports.mjs';

const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const natural = value => Number.isSafeInteger(value) && value >= 0;
const route = request => request.source.split(':').at(-1);

// The private host supplies its approved offer and observes the actual counter.
// All trade state and receipts belong to the existing strict UNI writer.
export async function openPrivateMerchantTransactions({ indexedDB, scope, terms, readCounter, verifyLease }) {
  const offer = Object.freeze({ ...terms });
  const { itemId, merchantId, currencyRef, catalogRevision, valuationRevision, stockPolicyRevision, stockCapacity } = offer;
  const context = () => ({ ...scope, actorId, mode: 'survival', active: verifyLease() === true, writable: true });
  const inventory = readPrivateInventory('{}', actorId);
  if (!inventory.capacity[itemId] || !Number.isSafeInteger(stockCapacity) || stockCapacity < 1 || stockCapacity > 999)
    throw Error('Invalid merchant stock policy');
  const initial = { policy: offer, adventure: { pendingTrade: null }, economy: {
    wallet: offer.playerFunds, funds: offer.merchantFunds, stock: offer.stock, revision: 0,
  } };
  const initialState = replacePrivateInventory(JSON.stringify(initial), actorId, { ...inventory,
    stock: offer.items ? { [itemId]: offer.items } : {}, revision: 1 });
  function validateState(raw) {
    const state = JSON.parse(raw), { economy } = state;
    return equal(state.policy, offer) && Boolean(state.adventure && Object.hasOwn(state.adventure, 'pendingTrade')) &&
      Boolean(state.inventory && validPrivateInventory(state.inventory)) &&
      [economy?.wallet, economy?.funds, economy?.stock, economy?.revision].every(natural) && economy.stock <= stockCapacity;
  }
  function counter() {
    const access = verifyLease() === true ? readCounter() : null;
    return access?.canonicalId === merchantId && access.sourceVersion === offer.placementVersion ? access : null;
  }
  const observe = request => {
    const access = counter();
    return access && String(access.sourceRevision) === request.sourceRevision;
  };
  function input(side, quantity, economy) {
    return { side, quantity, itemId, merchantId, revision: economy.revision, stock: economy.stock,
      baseUnits: offer.baseUnits, regionBps: offer.regionBps, rarityBps: offer.rarityBps, conditionBps: offer.conditionBps };
  }
  let committedSnapshot = null, reviewed = null, busy = false;
  const host = { scope, readContext: context, canInitialize: () => verifyLease() === true, initialState, validateState,
    commitGuard: createAdventureCommitGuard({ upstreamGuard: () => true, route, headroom: () => true,
      authorize: (before, after, request) => request && (['clear', 'cancel'].includes(route(request)) || observe(request)) === true }),
    verifyReservation: (request, pending) => observe(request) && equal(pending, reviewed?.pending),
    reservationClaim: request => request.attemptId,
    verifyPending: pending => pending.actionKind === 'trade' && pending.request.actorId === actorId,
    resolveCommerceRequest: request => JSON.parse(request.evidence),
    readCommerceFrame(raw, request) {
      const state = JSON.parse(raw), inv = readPrivateInventory(raw, actorId), requested = JSON.parse(request.evidence);
      const accessible = observe(request);
      return { scope: { ...scope, actorId }, accessId: merchantId, currencyRef, catalogRevision, valuationRevision, stockPolicyRevision,
        mode: 'survival', active: true, authorized: accessible, inReach: accessible, aggregateRevision: request.expectedRevision,
        stockCapacity, balance: state.economy.wallet, merchantFunds: state.economy.funds,
        inventoryQuantity: inv.stock[itemId] ?? 0, inventoryCapacity: inv.capacity[itemId],
        quoteInput: input(requested.side, requested.quantity, state.economy) };
    },
    verifyCommerce: (derived, frame, request) => observe(request) && frame.inReach === true,
    applyCommerce(raw, plan) {
      const state = JSON.parse(raw), inv = readPrivateInventory(raw, actorId);
      const stock = { ...inv.stock, [itemId]: (inv.stock[itemId] ?? 0) + plan.playerItemDelta };
      if (!stock[itemId]) delete stock[itemId];
      const economy = { wallet: state.economy.wallet + plan.playerCurrencyDelta, funds: state.economy.funds + plan.merchantCurrencyDelta,
        stock: state.economy.stock + plan.merchantStockDelta, revision: state.economy.revision + 1 };
      return replacePrivateInventory(JSON.stringify({ ...state, economy }), actorId,
        { ...inv, stock, revision: inv.revision + 1 });
    },
    verifyCommerceEffect(before, after, plan) {
      const old = JSON.parse(before), next = JSON.parse(after);
      return next.economy.wallet - old.economy.wallet === plan.playerCurrencyDelta &&
        next.economy.funds - old.economy.funds === plan.merchantCurrencyDelta &&
        next.economy.stock - old.economy.stock === plan.merchantStockDelta &&
        (next.inventory.stock[itemId] ?? 0) - (old.inventory.stock[itemId] ?? 0) === plan.playerItemDelta &&
        next.inventory.revision === old.inventory.revision + 1 && next.economy.revision === old.economy.revision + 1;
    },
    tradeClaim: request => request.attemptId,
    plan(request, rawState) {
      const kind = route(request);
      if (kind === 'reserve') return planPendingReservation(request, rawState, reviewed?.pending, host);
      if (kind === 'action') return planReservedTrade(request, rawState, host);
      if (kind !== 'clear' && kind !== 'cancel') return null;
      const ports = {
        verifyPending: host.verifyPending, verifySnapshot: snapshot => snapshot.raw === committedSnapshot,
        verifyReservationRow: (receipt, pending) => receipt.request.actorId === pending.request.actorId && route(receipt.request) === 'reserve',
        verifyOutcome: (receipt, pending) => equal(receipt.request, pending.request) && JSON.parse(receipt.outcome).kind === 'adventure-trade',
        verifyFinalDenial: () => false,
        verifyClear: (candidate, pending, result) => result.status === 'committed' && candidate.evidence === JSON.stringify(pending.request),
        verifyAtomicCancellation: () => verifyLease() === true,
        clearClaim: candidate => candidate.attemptId,
      };
      const plan = kind === 'clear' ? planPendingClear : planAtomicTradeCancellation;
      return plan({ raw: committedSnapshot, host, transition: gameplayTransition, request, rawState, ports });
    },
  };
  const owner = await openGameplayTransactions({ indexedDB, ...host });
  try {
    const existing = await owner.read();
    if (!existing.ok && (existing.reason !== 'missing-profile' || !(await owner.initialize()).ok))
      throw Error('Merchant aggregate is unavailable');
  } catch (error) {
    owner.close();
    throw error;
  }

  const request = (kind, token, expectedRevision, sourceRevision, evidence) => ({ actorId, source: `civ:commerce:${kind}`,
    attemptId: `${token}:${kind}`, expectedRevision, sourceRevision, evidence });
  async function finish() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return snapshot;
    const pending = JSON.parse(JSON.parse(snapshot.raw).state).adventure.pendingTrade;
    if (!pending) return { ok: true, status: 'idle' };
    const settled = await owner.recover(pending.request);
    if (!settled.ok && settled.reason !== 'not-committed') return settled;
    committedSnapshot = snapshot.raw;
    try {
      const kind = settled.ok ? 'clear' : 'cancel';
      const result = await owner.commit(request(kind, pending.quoteId, snapshot.revision, pending.request.sourceRevision, JSON.stringify(pending.request)));
      return result.ok ? { ok: true, status: settled.ok ? 'committed' : 'denied', receipt: settled.receipt } : result;
    } finally { committedSnapshot = null; }
  }
  async function exclusive(action) {
    if (busy) return { ok: false, reason: 'busy' };
    busy = true;
    try { return await action(); } finally { busy = false; }
  }

  return Object.freeze({
    quote: (side, quantity) => exclusive(async () => {
      const access = counter();
      if (!access) return { ok: false, reason: 'out-of-reach' };
      const saved = await owner.read();
      if (!saved.ok) return saved;
      const state = JSON.parse(saved.state);
      if (state.adventure.pendingTrade) return { ok: false, reason: 'pending-trade' };
      const quote = priceQuote(input(side, quantity, state.economy), () => equal(counter(), access));
      if (!quote.ok) return quote;
      const token = crypto.randomUUID(), sourceRevision = String(access.sourceRevision);
      const details = { scope: { ...scope, actorId }, attemptId: `${token}:action`, itemId, merchantId, side, quantity,
        expectedAggregateRevision: saved.revision + 1, expectedStockRevision: quote.revision,
        expectedCatalogRevision: catalogRevision, expectedValuationRevision: valuationRevision,
        expectedStockPolicyRevision: stockPolicyRevision, expectedCurrencyRef: currencyRef, expectedTotalUnits: quote.totalUnits };
      const action = request('action', token, saved.revision + 1, sourceRevision, JSON.stringify(details));
      reviewed = { pending: { scope, actionKind: 'trade', quoteId: token, pendingRevision: token, request: action },
        reservation: request('reserve', token, saved.revision, sourceRevision, token) };
      return { ...quote, quoteId: token };
    }),
    submit(quoteId) {
      return exclusive(async () => {
        if (reviewed?.pending.quoteId !== quoteId) return { ok: false, reason: 'unknown-quote' };
        try {
          const reserved = await owner.commit(reviewed.reservation);
          if (!reserved.ok) return reserved;
          await owner.commit(reviewed.pending.request);
          return await finish();
        } finally { reviewed = null; }
      });
    },
    recover: () => exclusive(finish),
    read: () => owner.read(),
    receipts: (afterRevision = 0) => owner.receiptPage(actorId, afterRevision),
    close: () => owner.close(),
  });
}
