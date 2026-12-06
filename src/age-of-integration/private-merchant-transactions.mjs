import { planAtomicTradeCancellation } from '../age-of-discovery/atomic-trade-cancellation.mjs';
import { createAdventureCommitGuard } from '../age-of-discovery/adventure-commit-guard.mjs';
import { planEconomicTransfer } from '../age-of-discovery/economic-transfer.mjs';
import { planCommerceSettlement } from '../age-of-discovery/commerce-settlement.mjs';
import { priceQuote } from '../age-of-discovery/commerce-quote.mjs';
import { planPendingClear, planPendingReservation } from '../age-of-discovery/pending-trade-plan.mjs';
import { planReservedTrade } from '../age-of-discovery/reserved-commerce.mjs';
import { openGameplayTransactions, gameplayTransition } from './gameplay-transactions.mjs';
import { applyPrivateCommerceInventory, privateCivilizationActor as actorId, readPrivateCommerceReservation, readPrivateInventory, replacePrivateInventory,
  replayPrivateCommerceInventory, validPrivateInventory } from './private-inventory-ports.mjs';

const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const natural = value => Number.isSafeInteger(value) && value >= 0;
const route = request => request.source.split(':').at(-1);

// The private host supplies its approved offer and observes the actual counter.
// All trade state and receipts belong to the existing strict UNI writer.
export async function openPrivateMerchantTransactions({
  indexedDB, scope, terms, readCounter, verifyLease, readProductionReceipt, readSupplyCycle,
}) {
  const offer = Object.freeze(structuredClone(terms));
  const production = offer.productionFunding;
  if (production && (typeof readProductionReceipt !== 'function' || !natural(production.treasury) ||
      !natural(production.units) || production.units === 0)) throw Error('Invalid production funding policy');
  const { itemId, merchantId, currencyRef, catalogRevision, valuationRevision, stockPolicyRevision, stockCapacity } = offer;
  const context = () => ({ ...scope, actorId, mode: 'survival', active: verifyLease() === true, writable: true });
  const inventory = readPrivateInventory('{}', actorId);
  if (!inventory.capacity[itemId] || !Number.isSafeInteger(stockCapacity) || stockCapacity < 1 || stockCapacity > 999)
    throw Error('Invalid merchant stock policy');
  const initial = { policy: offer, adventure: { pendingTrade: null }, economy: {
    wallet: offer.playerFunds, funds: offer.merchantFunds, stock: offer.stock, revision: 0,
    ...(production ? { treasury: production.treasury } : {}),
  } };
  const initialState = replacePrivateInventory(JSON.stringify(initial), actorId, { ...inventory,
    stock: offer.items ? { [itemId]: offer.items } : {}, revision: 1 });
  function validateState(raw) {
    const state = JSON.parse(raw), { economy } = state;
    return equal(state.policy, offer) && Boolean(state.adventure && Object.hasOwn(state.adventure, 'pendingTrade')) &&
      Boolean(state.inventory && validPrivateInventory(state.inventory)) &&
      [economy?.wallet, economy?.funds, economy?.stock, economy?.revision].every(natural) && economy.stock <= stockCapacity &&
      (production ? natural(economy.treasury) && economy.treasury <= production.treasury : economy.treasury === undefined) &&
      (economy.lastSupplyCycle === undefined || natural(economy.lastSupplyCycle) && economy.lastSupplyCycle > 0);
  }
  function counter() {
    const access = verifyLease() === true ? readCounter() : null;
    return access?.canonicalId === merchantId && access.sourceVersion === offer.placementVersion ? access : null;
  }
  const observe = request => {
    const access = counter();
    return access && String(access.sourceRevision) === request.sourceRevision;
  };
  function authorize(request) {
    if (!request) return false;
    const kind = route(request);
    if (kind === 'fund') return fundingProof !== null;
    if (kind === 'clear' || kind === 'cancel') return true;
    if (!observe(request)) return false;
    return kind !== 'restock' || request.evidence === String(readSupplyCycle?.());
  }
  function input(side, quantity, economy) {
    return { side, quantity, itemId, merchantId, revision: economy.revision, stock: economy.stock,
      baseUnits: offer.baseUnits, regionBps: offer.regionBps, rarityBps: offer.rarityBps, conditionBps: offer.conditionBps };
  }
  function commerceFrame(raw, request, accessible) {
    const state = JSON.parse(raw), inv = readPrivateInventory(raw, actorId), requested = JSON.parse(request.evidence);
    return { scope: { ...scope, actorId }, accessId: merchantId, currencyRef, catalogRevision, valuationRevision, stockPolicyRevision,
      mode: 'survival', active: true, authorized: accessible, inReach: accessible, aggregateRevision: request.expectedRevision,
      stockCapacity, balance: state.economy.wallet, merchantFunds: state.economy.funds,
      inventoryQuantity: inv.stock[itemId] ?? 0, inventoryCapacity: inv.capacity[itemId],
      quoteInput: input(requested.side, requested.quantity, state.economy) };
  }
  let committedSnapshot = null, reviewed = null, fundingProof = null, busy = false;
  const host = { scope, readContext: context, canInitialize: () => verifyLease() === true, initialState, validateState,
    commitGuard: createAdventureCommitGuard({ upstreamGuard: () => true, route, headroom: () => true,
      authorize: (_before, _after, request) => authorize(request) }),
    verifyReservation: (request, pending) => observe(request) && equal(pending, reviewed?.pending),
    reservationClaim: request => request.attemptId,
    verifyPending: pending => pending.actionKind === 'trade' && pending.request.actorId === actorId,
    resolveCommerceRequest: request => JSON.parse(request.evidence),
    readCommerceFrame: (raw, request) => commerceFrame(raw, request, observe(request)),
    verifyCommerce: (derived, frame, request) => observe(request) && frame.inReach === true,
    applyCommerce(raw, plan) {
      const state = JSON.parse(raw);
      const inventory = applyPrivateCommerceInventory(readPrivateInventory(raw, actorId), plan);
      if (!inventory) return null;
      const economy = { ...state.economy, wallet: state.economy.wallet + plan.playerCurrencyDelta, funds: state.economy.funds + plan.merchantCurrencyDelta,
        stock: state.economy.stock + plan.merchantStockDelta, revision: state.economy.revision + 1 };
      return replacePrivateInventory(JSON.stringify({ ...state, economy }), actorId, inventory);
    },
    verifyCommerceEffect(before, after, plan) {
      const old = JSON.parse(before), next = JSON.parse(after);
      return next.economy.wallet - old.economy.wallet === plan.playerCurrencyDelta &&
        next.economy.funds - old.economy.funds === plan.merchantCurrencyDelta &&
        next.economy.stock - old.economy.stock === plan.merchantStockDelta &&
        equal(next.inventory, applyPrivateCommerceInventory(readPrivateInventory(before, actorId), plan)) &&
        next.economy.revision === old.economy.revision + 1 &&
        next.economy.treasury === old.economy.treasury;
    },
    tradeClaim: request => request.attemptId,
    plan(request, rawState) {
      const kind = route(request);
      if (kind === 'fund') return planFunding(request, rawState);
      if (kind === 'restock') return planRestock(request, rawState);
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
  const restockQuantity = economy => Math.min(2, offer.stock - economy.stock);
  function planRestock(request, raw) {
    const cycle = readSupplyCycle?.();
    const state = JSON.parse(raw), { economy } = state;
    const quantity = restockQuantity(economy);
    const claim = `supply:${cycle}:restock`;
    if (!natural(cycle) || cycle <= (economy.lastSupplyCycle ?? 0) || quantity <= 0 ||
        state.adventure.pendingTrade || request.attemptId !== claim || request.evidence !== String(cycle)) return null;
    return { claim, state: JSON.stringify({ ...state, economy: { ...economy, stock: economy.stock + quantity,
      revision: economy.revision + 1, lastSupplyCycle: cycle } }),
      outcome: JSON.stringify({ kind: 'adventure-merchant-restock', merchantId, itemId, cycle, quantity }) };
  }
  function planFunding(request, raw) {
    if (!fundingProof || request.evidence !== fundingProof.evidence || request.attemptId !== fundingProof.claim) return null;
    const state = JSON.parse(raw), { economy } = state;
    const common = { scope: { ...scope, actorId }, currencyRef, policyRevision: production.revision,
      sourceRevision: request.sourceRevision, sourceRef: production.recipeId, fundRef: production.fundRef,
      kind: 'acquisition' };
    const facts = { ...common, mode: 'survival', active: verifyLease() === true, authorized: true,
      aggregateRevision: request.expectedRevision, playerBalance: economy.wallet, fundBalance: economy.treasury,
      units: production.units, claimed: false, semanticId: fundingProof.claim, activity: 'production',
      sourceCommitted: true, sourceReviewOnly: false, sourceReceiptId: fundingProof.receipt.claim };
    const result = planEconomicTransfer({ ...common, attemptId: request.attemptId,
      expectedAggregateRevision: request.expectedRevision, expectedUnits: production.units }, facts,
    (claim, frame) => claim.attemptId === fundingProof.claim && frame.sourceReceiptId === fundingProof.receipt.claim);
    if (!result.ok) return null;
    const { playerDelta, fundDelta } = result.plan;
    return { claim: fundingProof.claim, state: JSON.stringify({ ...state, economy: { ...economy,
      wallet: economy.wallet + playerDelta, treasury: economy.treasury + fundDelta,
    } }), outcome: JSON.stringify({ kind: 'adventure-production-funding', sourceReceipt: fundingProof.receipt.claim,
      sourceReceiptRevision: fundingProof.receipt.revision, currencyRef, units: playerDelta }) };
  }

  function replayEconomyReceipt(raw, receipt, prior) {
    const { request: action } = receipt;
    if (action.actorId !== actorId || action.source !== 'civ:commerce:' + route(action)) return null;
    const kind = route(action);
    const state = JSON.parse(raw), { economy, adventure } = state;
    const pending = adventure.pendingTrade;
    const outcome = JSON.parse(receipt.outcome);
    if (kind === 'reserve') {
      const reserved = readPrivateCommerceReservation(receipt, scope);
      return pending === null && reserved ? JSON.stringify({ ...state, adventure: { ...adventure, pendingTrade: reserved } }) : null;
    }
    if (kind === 'clear' || kind === 'cancel') {
      const cleared = kind === 'clear';
      if (!pending || action.attemptId !== pending.quoteId + ':' + kind || action.attemptId !== receipt.claim ||
          action.sourceRevision !== pending.request.sourceRevision || action.evidence !== JSON.stringify(pending.request) ||
          (cleared ? !prior || !equal(prior.request, pending.request) : prior?.request.source !== 'civ:commerce:reserve') ||
          outcome.kind !== 'trade-pending-cleared' || outcome.version !== 1 || outcome.pendingRevision !== pending.pendingRevision ||
          outcome.attemptId !== pending.request.attemptId || outcome.reservationRevision !== pending.request.expectedRevision ||
          outcome.status !== (cleared ? 'committed' : 'denied') || outcome.actionRevision !== (cleared ? prior.revision : null) ||
          (!cleared && outcome.atomicCancellation !== true)) return null;
      return JSON.stringify({ ...state, adventure: { ...adventure, pendingTrade: null } });
    }
    if (kind === 'action') {
      if (!pending || !equal(pending.request, action)) return null;
      const restored = replayPrivateCommerceInventory(readPrivateInventory(raw, actorId), receipt, offer, scope, prior);
      if (!restored) return null;
      const proposed = planCommerceSettlement(JSON.parse(action.evidence), commerceFrame(raw, action, true), () => true);
      if (!proposed.ok || proposed.plan.totalUnits !== outcome.totalUnits) return null;
      const next = host.applyCommerce(raw, proposed.plan);
      return next && equal(restored, readPrivateInventory(next, actorId)) ? next : null;
    }
    if (pending) return null;
    if (kind === 'restock') {
      const cycle = Number(action.evidence), quantity = restockQuantity(economy);
      const claim = 'supply:' + cycle + ':restock';
      if (!natural(cycle) || String(cycle) !== action.evidence || cycle <= (economy.lastSupplyCycle ?? 0) ||
          quantity <= 0 || action.attemptId !== claim || receipt.claim !== claim ||
          !equal(outcome, { kind: 'adventure-merchant-restock', merchantId, itemId, cycle, quantity })) return null;
      return JSON.stringify({ ...state, economy: { ...economy, stock: economy.stock + quantity,
        revision: economy.revision + 1, lastSupplyCycle: cycle } });
    }
    if (kind === 'fund' && production) {
      const source = JSON.parse(action.evidence);
      const claim = 'earn:' + source.claim, units = production.units;
      if (typeof source.claim !== 'string' || !natural(source.revision) || source.revision < 1 ||
          source.recipeId !== production.recipeId || action.attemptId !== claim || receipt.claim !== claim ||
          economy.treasury < units || !natural(economy.wallet + units) ||
          !equal(outcome, { kind: 'adventure-production-funding', sourceReceipt: source.claim,
            sourceReceiptRevision: source.revision, currencyRef, units })) return null;
      return JSON.stringify({ ...state, economy: { ...economy, wallet: economy.wallet + units, treasury: economy.treasury - units } });
    }
    return null;
  }

  const owner = await openGameplayTransactions({ indexedDB, ...host });
  try {
    const existing = await owner.snapshot();
    if (!existing.ok && (existing.reason !== 'missing-profile' || !(await owner.initialize()).ok))
      throw Error('Merchant aggregate is unavailable');
    if (existing.ok) {
      const { state, receipts } = JSON.parse(existing.raw);
      let restored = initialState;
      for (const [index, receipt] of receipts.entries()) {
        restored = replayEconomyReceipt(restored, receipt, receipts[index - 1]);
        if (!restored) break;
      }
      if (!restored || !equal(JSON.parse(restored).economy, JSON.parse(state).economy) ||
          !equal(JSON.parse(restored).adventure.pendingTrade, JSON.parse(state).adventure.pendingTrade) ||
          !equal(readPrivateInventory(restored, actorId), readPrivateInventory(state, actorId)))
        throw Error('Merchant economy or inventory receipts do not match');
    }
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
    ...(readSupplyCycle ? { restock: () => exclusive(async () => {
      const access = counter();
      if (!access) return { ok: false, reason: 'out-of-reach' };
      const saved = await owner.read();
      if (!saved.ok) return saved;
      const state = JSON.parse(saved.state), cycle = readSupplyCycle();
      if (state.adventure.pendingTrade) return { ok: false, reason: 'pending-trade' };
      if (!natural(cycle) || cycle <= (state.economy.lastSupplyCycle ?? 0) || restockQuantity(state.economy) <= 0)
        return { ok: true, status: 'idle' };
      return owner.commit(request('restock', 'supply:' + cycle, saved.revision, String(access.sourceRevision), String(cycle)));
    }) } : {}),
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
    ...(production ? { fund: sourceRequest => exclusive(async () => {
      const receipt = await readProductionReceipt(sourceRequest, production.recipeId);
      if (!receipt || verifyLease() !== true) return { ok: false, reason: 'unverified-production-receipt' };
      const snapshot = await owner.snapshot();
      if (!snapshot.ok) return snapshot;
      const claim = 'earn:' + receipt.claim;
      const prior = JSON.parse(snapshot.raw).receipts.find(row => row.claim === claim);
      if (prior) return { ok: true, replayed: true, receipt: prior };
      const evidence = JSON.stringify({ claim: receipt.claim, revision: receipt.revision, recipeId: production.recipeId });
      fundingProof = { receipt, claim, evidence };
      try {
        return await owner.commit({ actorId, source: 'civ:commerce:fund', attemptId: claim, expectedRevision: snapshot.revision,
          sourceRevision: receipt.request.sourceRevision, evidence });
      } finally { fundingProof = null; }
    }) } : {}),
    recover: () => exclusive(finish),
    read: () => owner.read(),
    receipts: (afterRevision = 0) => owner.receiptPage(actorId, afterRevision),
    close: () => owner.close(),
  });
}
