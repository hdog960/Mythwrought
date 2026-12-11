import { createAdventureCommitGuard } from '../age-of-discovery/adventure-commit-guard.mjs';
import { planPendingClear, planPendingReservation, tradeActionReference } from '../age-of-discovery/pending-trade-plan.mjs';
import { planReservedTrade } from '../age-of-discovery/reserved-commerce.mjs';
import { merchantRestockQuantity, planCommerceSettlement, saffroncupStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { priceQuote } from '../age-of-discovery/commerce-quote.mjs';
import { planEconomicTransfer } from '../age-of-discovery/economic-transfer.mjs';
import { createCanonicalRosterOwner } from './canonical-roster-owner.mjs';
import { gameplayTransition, openGameplayTransactions } from './gameplay-transactions.mjs';
import { applyPrivateCommerceInventory, craftPrivateHandcraft, privateCivilizationActor as actorId, privateHandcraftOutcome, privateHandcraftRecipe, privateInventoryItems,
  readPrivateInventory, replacePrivateInventory, replayPrivateCommerceInventory, replayPrivateCommercePending, validPrivateInventory, verifyStarterAward } from './private-inventory-ports.mjs';
import { retireOriginalMobWriter } from './original-mob-writer-retirement.mjs';
import { NATIVE_STARTER_WITNESS_LIMIT, readNativeStarterBirth } from '../mobs/live-game.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, readVillageServicePlacement,
  validVillagePlacementReceiptOutcome, villagePlacementReceiptRoute }
  from '../civilization/placement-stage.mjs';
import { planPrivateOasisCatch, privateFishingCatchSource, validPrivateOasisCatch } from './private-oasis-catch.mjs';
import { readSettledStarterDamage } from './durable-attack-reservation.mjs';
import { validWorldHealth } from './world-health-owner.mjs';

const adoptionSource = 'mob:adopt-legacy-roster';
const fail = state => ({ ok: false, state });

function scopedPlacementReceipts(receipts, scope, seed, settlement) {
  return receipts.filter(receipt => {
    const { actorId: actor, source, evidence, attemptId } = receipt.request;
    if (actor !== actorId) return false;
    const read = placementReads.get(source);
    if (!read?.(evidence, receipt.outcome)) return false;
    const reference = JSON.parse(evidence), route = villagePlacementReceiptRoute(evidence);
    return source === route.source && reference.site === settlement && reference.seed === seed && reference.generator === scope.profileId &&
      receipt.claim === route.claim && attemptId === route.claim;
  });
}

const placementReads = new Map([['civ:placement', readVillageCohortPlacements],
  ['civ:service', readVillageServicePlacement], ['civ:extension', readVillageExtensionPlacements]]);

const merchantOfferSource = 'civ:merchant-offer';
const natural = value => Number.isSafeInteger(value) && value >= 0;
const validPolicyRef = value => typeof value === 'string' && /^[a-z0-9:._/-]{1,128}$/i.test(value);

function validSharedMerchantOffer(binding) {
  if (!binding || typeof binding.placementReference !== 'string' || !binding.terms) return false;
  const { terms } = binding;
  const { stockCapacity, stock, items, itemId, playerFunds, merchantFunds, productionFunding } = terms;
  const slots = readPrivateInventory('{}', actorId).capacity;
  if (!Object.hasOwn(slots, itemId) || ![stockCapacity, stock, items, playerFunds, merchantFunds].every(natural) ||
      stockCapacity < 1 || stockCapacity > 999 || stock > stockCapacity || items > slots[itemId] ||
      !/^[a-f0-9]{64}$/.test(terms.placementVersion ?? '') ||
      !['currencyRef', 'catalogRevision', 'valuationRevision', 'stockPolicyRevision'].every(key => validPolicyRef(terms[key])))
    return false;
  if (productionFunding !== undefined && (!productionFunding || !natural(productionFunding.treasury) ||
      !natural(productionFunding.units) || productionFunding.units < 1 || productionFunding.units > productionFunding.treasury ||
      !['recipeId', 'revision', 'fundRef'].every(key => validPolicyRef(productionFunding[key])))) return false;
  return priceQuote({ ...terms, side: 'buy', quantity: 1, revision: 0, stock: Math.max(1, stock) }, () => true).ok;
}

const initialMerchantAccount = terms =>
  ({ wallet: terms.playerFunds, funds: terms.merchantFunds, stock: terms.stock, revision: 0 });

function validSharedMerchantAccount(state) {
  const { merchantAccount, adventure, merchantOffer } = state;
  if (merchantAccount === undefined && adventure === undefined) return true;
  if (!merchantOffer || !merchantAccount || !adventure ||
      Object.keys(adventure).length !== 1 || !Object.hasOwn(adventure, 'pendingTrade')) return false;
  const { treasury, lastSupplyCycle } = merchantAccount;
  const keys = ['wallet', 'funds', 'stock', 'revision', ...(treasury === undefined ? [] : ['treasury']),
    ...(lastSupplyCycle === undefined ? [] : ['lastSupplyCycle'])];
  if (Object.keys(merchantAccount).length !== keys.length || !keys.every(key => Object.hasOwn(merchantAccount, key)) ||
      (treasury !== undefined && (!merchantOffer.terms.productionFunding ||
        !natural(treasury) || treasury > merchantOffer.terms.productionFunding.treasury)) ||
      (lastSupplyCycle !== undefined && (merchantOffer.terms.stockPolicyRevision !== saffroncupStockPolicy ||
        !natural(lastSupplyCycle) || lastSupplyCycle === 0))) return false;
  return [merchantAccount.wallet, merchantAccount.funds, merchantAccount.stock, merchantAccount.revision].every(natural) &&
    merchantAccount.stock <= merchantOffer.terms.stockCapacity;
}

function merchantQuoteInput(terms, account, side, quantity) {
  return { ...terms, side, quantity, revision: account.revision, stock: account.stock };
}

const sharedFundingSource = 'civ:commerce:fund';
const sharedRestockSource = 'civ:commerce:restock';
const sharedCommerceSources = new Set(['civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear',
  'civ:commerce:cancel', sharedFundingSource, sharedRestockSource]);

const sameRequest = (a, b) => a && b && Object.keys(a).length === Object.keys(b).length &&
  Object.entries(b).every(([key, value]) => a[key] === value);
const fundingClaim = craft => 'earn:' + craft.claim;
const fundingEvidence = craft => JSON.stringify({ claim: craft.claim, revision: craft.revision, recipeId: craft.request.source });

const restockClaim = cycle => 'supply:' + cycle + ':restock';

function planSharedMerchantRestock({ terms, account, pending, request }) {
  const cycle = Number(request.evidence);
  const claim = restockClaim(cycle);
  const sourceRevision = Number(request.sourceRevision);
  if (terms?.stockPolicyRevision !== saffroncupStockPolicy || pending || !natural(cycle) ||
      cycle <= (account.lastSupplyCycle ?? 0) || request.evidence !== String(cycle) ||
      !natural(sourceRevision) || request.sourceRevision !== String(sourceRevision) ||
      request.actorId !== actorId || request.source !== sharedRestockSource || request.attemptId !== claim ||
      !natural(account.revision + 1)) return null;
  const quantity = merchantRestockQuantity(terms, account.stock);
  if (quantity <= 0) return null;
  return { claim, account: { ...account, stock: account.stock + quantity,
    revision: account.revision + 1, lastSupplyCycle: cycle },
    outcome: JSON.stringify({ kind: 'adventure-merchant-restock', merchantId: terms.merchantId,
      itemId: terms.itemId, cycle, quantity }) };
}

/**
 * Pure plan for one finite treasury payout of an exact committed handcraft receipt.
 * The caller supplies the earliest eligible revision in the same aggregate.
 */
export function planSharedCraftFunding({ scope, terms, account, pending, request, craft, afterRevision }) {
  const policy = terms?.productionFunding;
  if (!policy || pending || !craft || !natural(afterRevision) || craft.revision <= afterRevision ||
      craft.revision > request.expectedRevision ||
      craft.request.actorId !== actorId || craft.request.source !== policy.recipeId || !privateHandcraftRecipe(policy.recipeId) ||
      craft.claim !== 'craft:' + craft.request.attemptId || request.actorId !== actorId || request.source !== sharedFundingSource ||
      request.attemptId !== fundingClaim(craft) || request.sourceRevision !== String(craft.revision) ||
      request.evidence !== fundingEvidence(craft)) return null;
  const treasury = account.treasury ?? policy.treasury;
  const fields = { scope: { ...scope, actorId }, currencyRef: terms.currencyRef, policyRevision: policy.revision,
    sourceRevision: request.sourceRevision, sourceRef: policy.recipeId, fundRef: policy.fundRef, kind: 'acquisition' };
  const transfer = planEconomicTransfer({ ...fields, attemptId: request.attemptId,
    expectedAggregateRevision: request.expectedRevision, expectedUnits: policy.units }, {
    ...fields, mode: 'survival', active: true, authorized: true, aggregateRevision: request.expectedRevision,
    playerBalance: account.wallet, fundBalance: treasury, units: policy.units, claimed: false,
    semanticId: fundingClaim(craft), activity: 'production', sourceCommitted: true, sourceReviewOnly: false,
    sourceReceiptId: craft.claim,
  }, (claim, frame) => claim.attemptId === frame.semanticId && frame.sourceReceiptId === craft.claim);
  if (!transfer.ok) return null;
  const { playerDelta, fundDelta } = transfer.plan;
  return { account: { ...account, wallet: account.wallet + playerDelta, treasury: treasury + fundDelta },
    claim: fundingClaim(craft), outcome: JSON.stringify({ kind: 'adventure-production-funding', sourceReceipt: craft.claim,
      sourceReceiptRevision: craft.revision, currencyRef: terms.currencyRef, units: playerDelta }) };
}

/**
 * Exact committed handcraft receipts that the recorded funding policy covers and has not paid, oldest first.
 * Crafts at or before the offer, other recipes and other actors are outside the verified scope.
 */
export function readUnpaidSharedProduction(receipts, terms, offerRevision) {
  const policy = terms?.productionFunding;
  if (!policy || !natural(offerRevision) || !privateHandcraftRecipe(policy.recipeId)) return [];
  const paid = new Set(receipts.filter(row => row.request.source === sharedFundingSource).map(row => row.claim));
  return receipts.filter(row => row.revision > offerRevision && row.request.actorId === actorId &&
    row.request.source === policy.recipeId && row.claim === 'craft:' + row.request.attemptId && !paid.has(fundingClaim(row)));
}

function applySharedMerchantEconomy(account, plan) {
  return { ...account, wallet: account.wallet + plan.playerCurrencyDelta, funds: account.funds + plan.merchantCurrencyDelta,
    stock: account.stock + plan.merchantStockDelta, revision: account.revision + 1 };
}

function sharedCommerceFrame(scope, terms, account, inventory, request, accessible) {
  const { side, quantity } = JSON.parse(request.evidence);
  return { scope: { ...scope, actorId }, accessId: terms.merchantId, currencyRef: terms.currencyRef,
    catalogRevision: terms.catalogRevision, valuationRevision: terms.valuationRevision, stockPolicyRevision: terms.stockPolicyRevision,
    mode: 'survival', active: true, authorized: accessible, inReach: accessible, aggregateRevision: request.expectedRevision,
    stockCapacity: terms.stockCapacity, balance: account.wallet, merchantFunds: account.funds,
    inventoryQuantity: inventory.stock[terms.itemId] ?? 0, inventoryCapacity: inventory.capacity[terms.itemId],
    quoteInput: merchantQuoteInput(terms, account, side, quantity) };
}

function replaySharedCommerce({ scope, terms, account, pending, inventory, receipt, prior }) {
  const next = replayPrivateCommercePending(pending, receipt, prior, scope);
  if (!next) return null;
  if (receipt.request.source !== 'civ:commerce:action') return { pending: next.pending, inventory, account };
  const updated = replayPrivateCommerceInventory(inventory, receipt, terms, scope, prior);
  if (!updated) return null;
  const request = receipt.request;
  const proposal = planCommerceSettlement(JSON.parse(request.evidence), sharedCommerceFrame(scope, terms, account, inventory, request, true),
    () => true);
  return proposal.ok ? { pending: next.pending, inventory: updated, account: applySharedMerchantEconomy(account, proposal.plan) } : null;
}

function matchingMerchantPlacement(placements, binding) {
  const placement = placements.find(receipt => receipt.request.evidence === binding.placementReference);
  const recorded = placement && placementReads.get(placement.request.source)(placement.request.evidence, placement.outcome);
  const plots = Array.isArray(recorded) ? recorded : recorded ? [recorded] : [];
  return plots.some(plot => plot.canonicalId === binding.terms.merchantId &&
    plot.sourceVersion === binding.terms.placementVersion) ? placement : null;
}

const merchantOfferClaim = binding => 'offer:' + binding.terms.merchantId;
const merchantOfferOutcome = binding => JSON.stringify({ kind: 'civ-merchant-offer', binding });

function readSharedMerchantOffer(receipts, placements, binding) {
  const offers = receipts.filter(row => row.request.source === merchantOfferSource);
  if (!binding) return offers.length === 0 ? undefined : null;
  const prior = matchingMerchantPlacement(placements, binding), [offer] = offers;
  const claim = merchantOfferClaim(binding);
  return prior && offers.length === 1 && offer.revision > prior.revision && offer.claim === claim &&
    offer.request.actorId === actorId && offer.request.attemptId === claim &&
    natural(Number(offer.request.sourceRevision)) && String(Number(offer.request.sourceRevision)) === offer.request.sourceRevision &&
    offer.request.evidence === JSON.stringify(binding) && offer.outcome === merchantOfferOutcome(binding) ? offer : null;
}

function readBoundMerchantCounter(terms, readCounter, isCurrent) {
  if (isCurrent() !== true) return null;
  const counter = readCounter();
  return counter?.canonicalId === terms.merchantId && counter.sourceVersion === terms.placementVersion &&
    natural(counter.sourceRevision) ? counter : null;
}

export async function quoteSharedMerchantOffer({ indexedDB, scope, seed, isCurrent, readCounter, side, quantity }) {
  if (typeof isCurrent !== 'function' || typeof readCounter !== 'function') return fail('merchant-unavailable');
  const canonical = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent });
  const quote = priceSharedMerchantOffer(canonical, { scope, readCounter, isCurrent, side, quantity });
  return quote.ok ? { ...quote, quoteId: crypto.randomUUID() } : quote;
}

function priceSharedMerchantOffer(canonical, { scope, readCounter, isCurrent, side, quantity }) {
  if (!canonical.ok) return canonical;
  if (!canonical.merchantOffer) return fail('merchant-offer-unavailable');
  if (canonical.merchantPending) return fail('pending-trade');
  const { terms } = canonical.merchantOffer;
  const counter = readBoundMerchantCounter(terms, readCounter, isCurrent);
  if (!counter) return fail('merchant-unavailable');
  const account = canonical.merchantAccount ?? initialMerchantAccount(terms);
  const quote = priceQuote(merchantQuoteInput(terms, account, side, quantity), () =>
    readBoundMerchantCounter(terms, readCounter, isCurrent)?.sourceRevision === counter.sourceRevision);
  return quote.ok ? { ...quote, scope: { ...scope, actorId }, placementReference: canonical.merchantOffer.placementReference,
    offerRevision: canonical.merchantOfferReceipt.revision, aggregateRevision: canonical.merchantOfferAggregateRevision,
    sourceRevision: counter.sourceRevision, currencyRef: terms.currencyRef, catalogRevision: terms.catalogRevision,
    valuationRevision: terms.valuationRevision, stockPolicyRevision: terms.stockPolicyRevision } : quote;
}

const isSharedQuoteId = value => typeof value === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);

function sharedTradeDetails(terms, quoteId) {
  return { scope: terms.scope, attemptId: quoteId + ':action', itemId: terms.itemId, merchantId: terms.merchantId,
    side: terms.side, quantity: terms.quantity, expectedAggregateRevision: terms.aggregateRevision + 1,
    expectedStockRevision: terms.revision, expectedCatalogRevision: terms.catalogRevision,
    expectedValuationRevision: terms.valuationRevision, expectedStockPolicyRevision: terms.stockPolicyRevision,
    expectedCurrencyRef: terms.currencyRef, expectedTotalUnits: terms.totalUnits };
}

export async function recoverSharedMerchantOffer({ indexedDB, scope, seed, isCurrent, quote }) {
  if (!quote?.ok || !isSharedQuoteId(quote.quoteId) || typeof isCurrent !== 'function' ||
      quote.scope?.actorId !== actorId || ['worldId', 'profileId', 'generation'].some(key => quote.scope[key] !== scope?.[key]))
    return fail('invalid-merchant-quote');
  const canonical = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent, merchantQuoteId: quote.quoteId });
  if (!canonical.ok) return canonical;
  if (canonical.merchantOfferReceipt?.revision !== quote.offerRevision ||
      canonical.merchantOffer?.placementReference !== quote.placementReference ||
      !Number.isSafeInteger(quote.aggregateRevision) || quote.aggregateRevision < quote.offerRevision ||
      quote.aggregateRevision > canonical.merchantOfferAggregateRevision)
    return fail('different-merchant-quote');
  const receipt = canonical.merchantTradeReceipt;
  if (!receipt) return { ok: true, verified: true, status: 'denied' };
  if (receipt.request.evidence !== JSON.stringify(sharedTradeDetails(quote, quote.quoteId)) ||
      receipt.request.sourceRevision !== String(quote.sourceRevision))
    return fail('different-merchant-quote');
  return { ok: true, verified: true, status: 'committed', receipt };
}

/** Settle an observed quote in one strict write to the civilization aggregate. */
export async function settleSharedMerchantOffer({ indexedDB, scope, seed, isCurrent, readCounter, quote }) {
  if (!quote?.ok || !isSharedQuoteId(quote.quoteId) || typeof isCurrent !== 'function' ||
      typeof readCounter !== 'function') return fail('invalid-merchant-quote');
  const { quoteId: token, ...priorQuote } = quote;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const canonical = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent });
  const fresh = priceSharedMerchantOffer(canonical, { scope, readCounter, isCurrent, side: quote.side, quantity: quote.quantity });
  if (!fresh.ok || !equal(priorQuote, fresh)) return fail('stale-merchant-quote');
  const { terms } = canonical.merchantOffer;
  const sourceRevision = String(fresh.sourceRevision);
  const route = request => request.source.split(':').at(-1);
  const request = (action, expectedRevision, evidence) => ({ actorId, source: 'civ:commerce:' + action,
    sourceRevision, attemptId: token + ':' + action, expectedRevision, evidence });
  const details = sharedTradeDetails(fresh, token);
  const reserve = request('reserve', fresh.aggregateRevision, token);
  const action = request('action', fresh.aggregateRevision + 1, JSON.stringify(details));
  const clear = request('clear', action.expectedRevision + 1, tradeActionReference(action.expectedRevision + 1));
  const pending = { scope, actionKind: 'trade', quoteId: token, pendingRevision: token, request: action };
  const observes = () => readBoundMerchantCounter(terms, readCounter, isCurrent)?.sourceRevision === fresh.sourceRevision;
  function applyCommerce(raw, plan) {
    const state = JSON.parse(raw);
    const inventory = applyPrivateCommerceInventory(readPrivateInventory(raw, actorId), plan);
    return inventory && replacePrivateInventory(JSON.stringify({ ...state,
      merchantAccount: applySharedMerchantEconomy(state.merchantAccount, plan),
    }), actorId, inventory);
  }
  const host = { scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    existingOnly: true, canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
    commitGuard: createAdventureCommitGuard({ upstreamGuard: () => true, route, headroom: () => true,
      authorize: (_before, _after, request) => route(request) === 'clear' || observes() }),
    verifyReservation: (request, proposed) => equal(request, reserve) && equal(proposed, pending) && observes(),
    reservationClaim: request => request.attemptId,
    verifyPending: value => equal(value, pending),
    resolveCommerceRequest: request => JSON.parse(request.evidence),
    readCommerceFrame(raw, request) {
      const state = JSON.parse(raw);
      return sharedCommerceFrame(scope, terms, state.merchantAccount, readPrivateInventory(raw, actorId), request, observes());
    },
    verifyCommerce: (_request, frame) => frame.authorized && observes(),
    applyCommerce,
    verifyCommerceEffect: (before, after, plan) => after === applyCommerce(before, plan),
    tradeClaim: request => request.attemptId,
    plan(request, raw, snapshot) {
      const state = JSON.parse(raw);
      if (!equal(state.merchantOffer, canonical.merchantOffer)) return null;
      if (route(request) === 'reserve') {
        const initialized = JSON.stringify({ ...state, merchantAccount: state.merchantAccount ?? initialMerchantAccount(terms),
          adventure: state.adventure ?? { pendingTrade: null } });
        return planPendingReservation(request, initialized, pending, host);
      }
      if (route(request) === 'action') return planReservedTrade(request, raw, host);
      if (route(request) !== 'clear') return null;
      return planPendingClear({ raw: snapshot, host, transition: gameplayTransition, request, rawState: raw, ports: {
        verifyPending: host.verifyPending,
        verifySnapshot: observed => observed.raw === snapshot,
        verifyReservationRow: row => equal(row.request, reserve),
        verifyOutcome: (row, expected) => equal(row.request, expected.request) && JSON.parse(row.outcome).kind === 'adventure-trade',
        verifyFinalDenial: () => false,
        verifyClear: (candidate, _expected, result) => result.status === 'committed' && equal(candidate, clear) &&
          candidate.evidence === tradeActionReference(result.receiptRevision),
        clearClaim: candidate => candidate.attemptId,
      } });
    },
  };
  const owner = await openGameplayTransactions({ indexedDB, ...host });
  if (!owner) return fail('merchant-offer-unavailable');
  try {
    const result = await owner.commitSequence([reserve, action, clear]);
    return result.ok ? { ok: true, status: 'committed', receipt: result.receipts[1] } : result;
  } finally { owner.close(); }
}

async function restockObservedMerchant({ indexedDB, scope, readCounter, readSupplyCycle, isCurrent }, saved) {
  const terms = saved.merchantOffer?.terms;
  if (!saved.ok || terms?.stockPolicyRevision !== saffroncupStockPolicy || typeof readSupplyCycle !== 'function') return false;
  const counter = readBoundMerchantCounter(terms, readCounter, isCurrent);
  const cycle = counter && readSupplyCycle();
  if (!counter || !natural(cycle)) return false;
  const request = { actorId, source: sharedRestockSource, attemptId: restockClaim(cycle),
    expectedRevision: saved.merchantOfferAggregateRevision, sourceRevision: String(counter.sourceRevision), evidence: String(cycle) };
  if (!planSharedMerchantRestock({ terms, account: saved.merchantAccount ?? initialMerchantAccount(terms),
    pending: saved.merchantPending, request })) return false;

  const owner = await openGameplayTransactions({ indexedDB, scope, existingOnly: true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
    plan(candidate, raw) {
      const state = JSON.parse(raw);
      const observed = readBoundMerchantCounter(terms, readCounter, isCurrent);
      if (!sameRequest(candidate, request) || JSON.stringify(state.merchantOffer) !== JSON.stringify(saved.merchantOffer) ||
          observed?.sourceRevision !== counter.sourceRevision || readSupplyCycle() !== cycle) return null;
      const adventure = state.adventure ?? { pendingTrade: null };
      const plan = planSharedMerchantRestock({ terms, account: state.merchantAccount ?? initialMerchantAccount(terms),
        pending: adventure.pendingTrade, request: candidate });
      return plan && { claim: plan.claim, outcome: plan.outcome,
        state: JSON.stringify({ ...state, merchantAccount: plan.account, adventure }) };
    },
  });
  if (!owner) return false;
  try {
    let result;
    try { result = await owner.commit(request); }
    catch { result = await owner.recover(request); }
    return result.ok;
  } finally { owner.close(); }
}

export async function openSharedMerchantCommerce({ indexedDB, scope, seed, readCounter, readSupplyCycle, isCurrent }) {
  const host = { indexedDB, scope, seed, readCounter, readSupplyCycle, isCurrent };
  const open = () => readPrivateCreatureRoster(host);
  let saved = await open(), selected = null;
  if (!saved.ok || !saved.merchantOffer) return null;
  const { terms } = saved.merchantOffer;
  const item = privateInventoryItems.find(item => item.id === terms.itemId);
  if (!item) return null;
  const label = typeof terms.currencyLabel === 'string' && terms.currencyLabel.trim() ? terms.currencyLabel : terms.currencyRef;
  const isAvailable = () => saved.ok && Boolean(readBoundMerchantCounter(terms, readCounter, isCurrent));
  function readOffers() {
    if (!isAvailable()) return { ok: true, rows: [] };
    const { stock } = saved.merchantAccount ?? initialMerchantAccount(terms);
    const rows = [];
    if (stock > 0) rows.push({ offerId: 'buy', label: 'Buy ' + item.name });
    if (stock < terms.stockCapacity && saved.inventory?.stock[terms.itemId] > 0)
      rows.push({ offerId: 'sell', label: 'Sell ' + item.name });
    return { ok: true, rows };
  }
  return Object.freeze({
    isAvailable,
    craftRecipe: privateHandcraftRecipe(terms.productionFunding?.recipeId),
    currencyLabel: label,
    readInventory: () => saved.ok && isCurrent() ? saved.inventory : undefined,
    /** The player's canonical shared purse, from the same aggregate that settles trades and payouts. */
    readWallet: () => saved.ok && isCurrent() ? (saved.merchantAccount ?? initialMerchantAccount(terms)).wallet : undefined,
    async refresh() {
      saved = await open();
      if (await restockObservedMerchant(host, saved)) saved = await open();
      return isAvailable();
    },
    readOffers,
    readPending() {
      return saved.ok && isCurrent() ? { ok: true, attempt: saved.merchantPending ?? null } : { ok: false };
    },
    async requestQuote(side) {
      selected = null;
      if (!readOffers().rows.some(offer => offer.offerId === side)) return fail('merchant-unavailable');
      const quote = await quoteSharedMerchantOffer({ ...host, side, quantity: 1 });
      if (!quote.ok) return quote;
      selected = quote;
      return { ok: true, quoteId: quote.quoteId, totalUnits: quote.totalUnits, currencyLabel: label };
    },
    async submitTrade({ quoteId, offerId }) {
      const quote = selected;
      if (!quote || quote.quoteId !== quoteId || quote.side !== offerId) return { definitiveDenial: true };
      const result = await settleSharedMerchantOffer({ ...host, quote });
      saved = await open();
      return result.ok ? { committed: true } : { definitiveDenial: true };
    },
    async recoverTrade({ quoteId }) {
      if (!selected || selected.quoteId !== quoteId) return { verified: false };
      const result = await recoverSharedMerchantOffer({ ...host, quote: selected });
      if (result.verified) saved = await open();
      return result;
    },
  });
}

export async function fundSharedMerchantProduction({ indexedDB, scope, seed, isCurrent, request }) {
  if (typeof isCurrent !== 'function' || !isCurrent() || !natural(request?.expectedRevision))
    return fail('unverified-production-receipt');
  const sourceRequest = Object.freeze({ ...request });
  const saved = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent, productionRequest: sourceRequest });
  const craft = saved.productionReceipt;
  const terms = saved.merchantOffer?.terms;
  if (!craft || terms?.productionFunding?.recipeId !== craft.request.source || !isCurrent())
    return fail('unverified-production-receipt');
  if (saved.merchantFundingReceipt) return { ok: true, replayed: true, receipt: saved.merchantFundingReceipt };
  if (saved.merchantPending) return fail('pending-trade');
  const offerRevision = saved.merchantOfferReceipt.revision;
  if (craft.revision <= offerRevision) return fail('craft-before-offer');
  const policy = terms.productionFunding;
  if ((saved.merchantAccount?.treasury ?? policy.treasury) < policy.units) return fail('treasury-exhausted');
  const command = { actorId, source: sharedFundingSource, attemptId: fundingClaim(craft),
    expectedRevision: saved.merchantOfferAggregateRevision, sourceRevision: String(craft.revision), evidence: fundingEvidence(craft) };
  const owner = await openGameplayTransactions({ indexedDB, scope, existingOnly: true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
    plan(candidate, raw, snapshot) {
      const state = JSON.parse(raw);
      if (!sameRequest(candidate, command) || JSON.stringify(state.merchantOffer) !== JSON.stringify(saved.merchantOffer) ||
          JSON.stringify(JSON.parse(snapshot).receipts[craft.revision - 1]) !== JSON.stringify(craft)) return null;
      const adventure = state.adventure ?? { pendingTrade: null };
      const plan = planSharedCraftFunding({ scope, terms, account: state.merchantAccount ?? initialMerchantAccount(terms),
        pending: adventure.pendingTrade, request: candidate, craft, afterRevision: offerRevision });
      return plan && { claim: plan.claim, outcome: plan.outcome,
        state: JSON.stringify({ ...state, merchantAccount: plan.account, adventure }) };
    },
  });
  if (!owner) return fail('merchant-offer-unavailable');
  try { return await owner.commit(command); }
  finally { owner.close(); }
}

/**
 * Pay committed production left unpaid by an interrupted session, oldest first.
 * Stops at the first refusal, such as an exhausted finite treasury; crafted items are never touched.
 */
export async function reconcileSharedMerchantProduction({ indexedDB, scope, seed, isCurrent }) {
  if (typeof isCurrent !== 'function' || !isCurrent()) return fail('write-authority');
  const saved = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent });
  if (!saved.ok) return saved;
  const unpaid = saved.unpaidProduction ?? [];
  const funded = [];
  for (const craft of unpaid) {
    const result = await fundSharedMerchantProduction({ indexedDB, scope, seed, isCurrent, request: craft.request });
    if (!result.ok) return { ok: true, funded, unpaid: unpaid.length - funded.length, refused: result.state ?? result.reason };
    funded.push(result.receipt);
  }
  return { ok: true, funded, unpaid: 0 };
}

/** Record terms from a reviewed native merchant in the existing civilization aggregate. */
export async function adoptSharedMerchantOffer({ indexedDB, scope, seed, terms, placementReference, readCounter, isCurrent }) {
  const binding = { terms: structuredClone(terms), placementReference };
  if (typeof isCurrent !== 'function' || isCurrent() !== true || typeof readCounter !== 'function' ||
      !validSharedMerchantOffer(binding)) return fail('merchant-terms');
  const claim = merchantOfferClaim(binding);
  const evidence = JSON.stringify(binding);
  const access = () => readBoundMerchantCounter(binding.terms, readCounter, isCurrent);
  let reviewedRevision;
  const owner = await openGameplayTransactions({ indexedDB, scope, existingOnly: true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
    plan(request, raw) {
      const state = JSON.parse(raw);
      const current = access();
      if (state.merchantOffer !== undefined || !current || request.source !== merchantOfferSource ||
          request.attemptId !== claim || request.evidence !== evidence || request.expectedRevision !== reviewedRevision ||
          request.sourceRevision !== String(current.sourceRevision)) return null;
      return { claim, state: JSON.stringify({ ...state, merchantOffer: binding }), outcome: merchantOfferOutcome(binding) };
    },
  });
  if (!owner) return fail('merchant-placement');
  try {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return snapshot;
    const { state: raw, receipts } = JSON.parse(snapshot.raw);
    const { settlement, merchantOffer } = JSON.parse(raw);
    if (!['world:' + seed, 'world:' + seed + ':' + settlement].includes(scope.worldId)) return fail('merchant-placement');
    const placements = scopedPlacementReceipts(receipts, scope, seed, settlement);
    if (!matchingMerchantPlacement(placements, binding)) return fail('merchant-placement');
    const prior = readSharedMerchantOffer(receipts, placements, merchantOffer);
    if (prior === null) return fail('merchant-offer-receipt');
    if (prior) return prior.request.evidence === evidence ? owner.recover(prior.request) : fail('merchant-offer-conflict');
    const current = access();
    if (!current) return fail('merchant-unavailable');
    reviewedRevision = snapshot.revision;
    return await owner.commit({ actorId, source: merchantOfferSource, sourceRevision: String(current.sourceRevision),
      attemptId: claim, expectedRevision: reviewedRevision, evidence });
  } finally { owner.close(); }
}

export function validPrivateCivilizationState(raw) {
  try {
    const state = JSON.parse(raw), keys = Object.keys(state);
    return keys.every(key => ['settlement', 'roster', 'attackPending', 'inventory', 'fishingCatch', 'health', 'healthPending', 'merchantOffer', 'merchantAccount', 'adventure'].includes(key)) &&
      typeof state.settlement === 'string' && /^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(state.settlement) &&
      (state.roster === undefined || state.roster === null || typeof state.roster === 'string') &&
      validPrivateInventory(state.inventory) &&
      (state.merchantOffer === undefined || validSharedMerchantOffer(state.merchantOffer)) &&
      validSharedMerchantAccount(state) &&
      validPrivateOasisCatch(state.fishingCatch) &&
      validWorldHealth(state) &&
      (state.attackPending == null || (typeof state.attackPending === 'object' && !Array.isArray(state.attackPending)));
  } catch {
    return false;
  }
}

function rosterField(raw) {
  const state = JSON.parse(raw);
  return Object.hasOwn(state, 'roster') ? raw : JSON.stringify({ ...state, roster: null });
}

function verifyStarterInRoster(birth, payload) {
  const actor = payload.engine.entities.find(entry => entry.id === birth.id);
  return actor?.species === birth.species && actor.homeChunk === birth.homeChunk &&
    JSON.stringify(actor.origin) === JSON.stringify(birth.origin) && !actor.important && !actor.juvenile &&
    ['idle', 'active'].includes(actor.state) && !payload.creativeSpawnIds?.includes(actor.id);
}

function rosterReceiptMatches(receipts, adoption, births, { original, checksum, settlement, seed, scope, inventory, fishingCatch,
  payload, merchantOffer, offer, merchantAccount, adventure }) {
  let current = original;
  const starters = new Map(births.map(birth => [birth.id, birth]));
  const defeated = new Set();
  let expectedInventory = readPrivateInventory('{}', actorId);
  let expectedCatch;
  let account, pending = null;
  const terms = merchantOffer?.terms;
  if (starters.size !== births.length) return false;
  const commerceBeforeAdoption = receipts.slice(0, adoption.revision).some(row => sharedCommerceSources.has(row.request.source));
  for (const receipt of receipts.slice(commerceBeforeAdoption ? 0 : adoption.revision)) {
    if (receipt.revision === adoption.revision) {
      if (pending) return false;
      continue;
    }
    if (sharedCommerceSources.has(receipt.request.source)) {
      if (!offer || receipt.revision <= offer.revision) return false;
      if (receipt.request.source === sharedFundingSource) {
        const craft = receipts[Number(receipt.request.sourceRevision) - 1];
        // The original writer could pay for a craft before the offer. Its already
        // committed payout remains valid under the original adoption boundary.
        const plan = planSharedCraftFunding({ scope, terms, account: account ?? initialMerchantAccount(terms), pending,
          request: receipt.request, craft, afterRevision: adoption.revision });
        if (!plan || receipt.claim !== plan.claim || receipt.outcome !== plan.outcome) return false;
        account = plan.account;
        continue;
      }
      if (receipt.request.source === sharedRestockSource) {
        const plan = planSharedMerchantRestock({ terms, account: account ?? initialMerchantAccount(terms),
          pending, request: receipt.request });
        if (!plan || receipt.claim !== plan.claim || receipt.outcome !== plan.outcome) return false;
        account = plan.account;
        continue;
      }
      const next = replaySharedCommerce({ scope, terms, account: account ?? initialMerchantAccount(terms), pending,
        inventory: expectedInventory, receipt, prior: receipts[receipt.revision - 2] });
      if (!next) return false;
      ({ account, pending, inventory: expectedInventory } = next);
      continue;
    }
    if (pending) return false;
    switch (receipt.request.source) {
      case merchantOfferSource:
        // The canonical placement and exact terms are checked before roster replay.
        break;
      case 'mob:attack-reserve':
      case 'mob:attack-clear':
        if (!births.length) return false;
        break;
      case 'civ:placement':
      case 'civ:road':
      case 'civ:service':
      case 'civ:extension': {
        const { evidence } = receipt.request;
        const reference = JSON.parse(evidence);
        const route = villagePlacementReceiptRoute(evidence);
        if (reference.site !== settlement || reference.seed !== seed || reference.generator !== scope.profileId ||
            typeof reference.digest !== 'string' || !/^[a-f0-9]{64}$/.test(reference.digest) ||
            receipt.claim !== route.claim || receipt.request.attemptId !== route.claim || receipt.request.source !== route.source ||
            !validVillagePlacementReceiptOutcome(evidence, receipt.outcome)) return false;
        break;
      }
      case 'mob:starter-nonlethal-hit': {
        const outcome = JSON.parse(receipt.outcome);
        if (!starters.has(outcome.mobId) || defeated.has(outcome.mobId) || outcome.kind !== 'starter-mob-hit' ||
            outcome.rosterBefore !== current || JSON.parse(receipt.request.evidence).rosterChecksum !== current) return false;
        current = outcome.rosterAfter;
        break;
      }
      case 'mob:starter-lethal-hit': {
        const outcome = JSON.parse(receipt.outcome);
        const birth = starters.get(outcome.deathId);
        if (!birth || defeated.has(birth.id) || outcome.kind !== 'starter-mob-defeat' ||
            outcome.speciesId !== birth.species || outcome.actorId !== actorId || outcome.healthAfter !== 0 ||
            receipt.claim !== 'loot:' + birth.id || outcome.rosterBefore !== current ||
            JSON.parse(receipt.request.evidence).rosterChecksum !== current ||
            outcome.inventoryRevision !== expectedInventory.revision + 1) return false;
        const awards = verifyStarterAward(outcome, receipt.claim, seed);
        if (!awards) return false;
        const stock = { ...expectedInventory.stock };
        for (const { itemId, quantity } of awards) stock[itemId] = (stock[itemId] ?? 0) + quantity;
        expectedInventory = { ...expectedInventory, stock, revision: outcome.inventoryRevision };
        current = outcome.rosterAfter;
        defeated.add(birth.id);
        break;
      }
      case privateFishingCatchSource: {
        const plan = planPrivateOasisCatch(receipt.request, expectedInventory, expectedCatch);
        if (!plan || scope.profileId !== JSON.parse(receipt.request.evidence).profile || seed !== 180 ||
            receipt.claim !== plan.claim || receipt.outcome !== plan.outcome) return false;
        expectedInventory = plan.inventory;
        expectedCatch = plan.fishingCatch;
        break;
      }
      default: {
        const { actorId: actor, source, attemptId, sourceRevision, evidence } = receipt.request;
        const recipe = privateHandcraftRecipe(source);
        if (!recipe) return false;
        const { elapsedTicks } = JSON.parse(evidence);
        if (actor !== actorId || receipt.claim !== 'craft:' + attemptId || sourceRevision !== String(expectedInventory.revision) ||
            elapsedTicks !== recipe.durationTicks) return false;
        expectedInventory = craftPrivateHandcraft(expectedInventory, recipe, attemptId, elapsedTicks);
        if (!expectedInventory || receipt.outcome !== privateHandcraftOutcome(recipe, expectedInventory)) return false;
        break;
      }
    }
  }
  if (current !== checksum ||
      JSON.stringify(merchantAccount) !== JSON.stringify(account) ||
      JSON.stringify(adventure) !== JSON.stringify(account ? { pendingTrade: pending } : undefined)) return false;
  const recorded = expectedInventory.revision === 0 ? undefined : expectedInventory;
  if (JSON.stringify(inventory) !== JSON.stringify(recorded) ||
      JSON.stringify(fishingCatch) !== JSON.stringify(expectedCatch)) return false;
  return births.every(birth => defeated.has(birth.id) ? !payload.engine.entities.some(entry => entry.id === birth.id) :
    verifyStarterInRoster(birth, payload));
}

export async function readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent, productionRequest, merchantQuoteId }) {
  if (!isCurrent()) return fail('write-authority');
  const owner = await openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: raw => raw === '{}' || validPrivateCivilizationState(raw),
    plan: () => null,
  });
  try {
    const snapshot = await owner.snapshot();
    if (!isCurrent()) return fail('write-authority');
    if (!snapshot.ok) return snapshot.reason === 'missing-profile' ? { ok: true } : fail('current-aggregate');
    const { state: raw, receipts } = JSON.parse(snapshot.raw);
    const { roster, attackPending, settlement, inventory, fishingCatch, merchantOffer, merchantAccount, adventure } = JSON.parse(raw);
    const placements = scopedPlacementReceipts(receipts, scope, seed, settlement);
    const offer = readSharedMerchantOffer(receipts, placements, merchantOffer);
    if (offer === null) return fail('merchant-offer-receipt');
    const trade = merchantQuoteId && receipts.find(row => row.request.source === 'civ:commerce:action' &&
      row.request.attemptId === merchantQuoteId + ':action');
    const placementState = { ...(placements.length ? { placementReceipts: placements } : {}),
      ...(offer ? { merchantOffer, merchantOfferReceipt: offer, merchantOfferAggregateRevision: snapshot.revision,
        ...(merchantAccount ? { merchantAccount, merchantPending: adventure?.pendingTrade } : {}),
        ...(trade ? { merchantTradeReceipt: trade } : {}) } : {}) };
    const adoption = receipts.find(entry => entry.claim === 'mob:legacy-roster-adopted');
    const craft = productionRequest && receipts[productionRequest.expectedRevision];
    const productionReceipt = craft && craft.revision > (adoption?.revision ?? 0) &&
      privateHandcraftRecipe(craft.request.source) && craft.claim === 'craft:' + productionRequest.attemptId &&
      sameRequest(productionRequest, craft.request) ? craft : null;
    const merchantFundingReceipt = productionReceipt && receipts.find(row => row.request.source === sharedFundingSource &&
      row.claim === fundingClaim(productionReceipt));
    const unpaidProduction = offer ? readUnpaidSharedProduction(receipts, merchantOffer.terms, offer.revision) : [];
    const productionState = { ...(productionReceipt ? { productionReceipt } : {}),
      ...(merchantFundingReceipt ? { merchantFundingReceipt } : {}),
      ...(unpaidProduction.length ? { unpaidProduction } : {}) };
    const replayContext = { settlement, seed, scope, inventory, fishingCatch, merchantOffer, offer, merchantAccount, adventure };
    if (roster == null && !adoption && fishingCatch === undefined) {
      if (inventory === undefined && merchantAccount === undefined &&
          !receipts.some(row => sharedCommerceSources.has(row.request.source))) return { ok: true, ...placementState };
      try {
        if (offer && rosterReceiptMatches(receipts, { revision: 0 }, [], replayContext))
          return { ok: true, inventory, ...placementState, ...productionState };
      } catch { /* A malformed ledger cannot authorize a merchant. */ }
      return fail('merchant-commerce-receipt');
    }
    try {
      const outcome = JSON.parse(adoption.outcome), source = JSON.parse(roster);
      const payload = JSON.parse(source.payload);
      const births = Object.hasOwn(outcome, 'starterBirths') ? outcome.starterBirths :
        Object.hasOwn(outcome, 'starterBirth') ? [outcome.starterBirth] : [];
      if (adoption.request.source === adoptionSource && adoption.request.evidence === outcome.checksum &&
          adoption.revision === adoption.request.expectedRevision + 1 && outcome.kind === 'legacy-roster-adopted' &&
          outcome.seed === seed && payload.engine.seed === seed &&
          Array.isArray(births) && births.length <= NATIVE_STARTER_WITNESS_LIMIT &&
          (!Object.hasOwn(outcome, 'starterBirths') || births.length > 1 && !Object.hasOwn(outcome, 'starterBirth')) &&
          rosterReceiptMatches(receipts, adoption, births, { ...replayContext, original: outcome.checksum, checksum: source.checksum, payload })) {
        const combatOutcomes = readSettledStarterDamage(receipts, scope, actorId);
        if (combatOutcomes) {
          return { ok: true, roster, starterBirths: births, attackPending, inventory, combatOutcomes, ...placementState,
            ...productionState };
        }
      }
    } catch { /* A malformed aggregate cannot authorize an original writer. */ }
    return fail('roster-receipt');
  } finally {
    owner.close();
  }
}

export async function readPrivateCraftFundingReceipt({ indexedDB, scope, seed, isCurrent, request, recipeId }) {
  const recipe = privateHandcraftRecipe(recipeId);
  if (!recipe || request?.actorId !== actorId || request.source !== recipe.id ||
      !Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0 ||
      scope?.worldId !== 'world:' + seed) return null;
  const exactRequest = Object.freeze({ ...request });
  const canonical = await readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent, productionRequest: exactRequest });
  return canonical.ok && isCurrent() ? canonical.productionReceipt ?? null : null;
}

// The caller already holds the private host lease and owns the only legacy
// session. This adapter adopts a roster into that world's existing UNI aggregate.
export async function adoptPrivateCreatureRoster({ indexedDB, scope, seed, session, storage, isCurrent, starterBirthId, starterBirthIds } = {}) {
  if (typeof isCurrent !== 'function' || isCurrent() !== true) return fail('write-authority');
  if (starterBirthIds !== undefined && (!Array.isArray(starterBirthIds) || starterBirthIds.length < 2 ||
      starterBirthIds.length > NATIVE_STARTER_WITNESS_LIMIT || new Set(starterBirthIds).size !== starterBirthIds.length ||
      starterBirthId !== undefined)) return fail('starter-birth-unverified');
  const ids = starterBirthIds ?? (starterBirthId === undefined ? [] : [starterBirthId]);
  const births = ids.map(id => readNativeStarterBirth(session, id));
  if (births.some(birth => !birth)) return fail('starter-birth-unverified');
  let owner, retired, tx;
  try {
    tx = await openGameplayTransactions({ indexedDB, scope,
      readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
      canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
      plan: (request, raw) => {
        const proposed = owner?.migrationPlan(request, rosterField(raw)) ?? null;
        if (!proposed || !births.length) return proposed;
        const { roster } = JSON.parse(proposed.state);
        const payload = JSON.parse(JSON.parse(roster).payload);
        if (!births.every(birth => verifyStarterInRoster(birth, payload))) return null;
        const birthEvidence = births.length === 1 ? { starterBirth: births[0] } : { starterBirths: births };
        return { ...proposed, outcome: JSON.stringify({ ...JSON.parse(proposed.outcome), ...birthEvidence }) };
      },
      commitGuard: (before, after, request) => {
        if (!owner || request?.source !== adoptionSource) return false;
        const previous = JSON.parse(before);
        return owner.guard(JSON.stringify({ ...previous, state: rosterField(previous.state) }), after, request);
      },
    });
    const snapshot = await tx.snapshot();
    if (!snapshot.ok || isCurrent() !== true) return fail('current-aggregate');
    const previous = JSON.parse(snapshot.raw), state = JSON.parse(previous.state);
    if (state.roster !== undefined && state.roster !== null) return fail('already-adopted');
    if (state.healthPending != null) return fail('health-recovery');
    if (state.adventure?.pendingTrade) return fail('trade-recovery');
    const placement = previous.receipts.find(receipt => receipt.claim === state.settlement &&
      receipt.request?.source === 'civ:placement' && validVillagePlacementReceiptOutcome(receipt.request.evidence, receipt.outcome));
    const reference = placement ? JSON.parse(placement.request.evidence) : null;
    if (reference?.seed !== seed || reference?.generator !== scope.profileId || reference.site !== state.settlement)
      return fail('placement-receipt');

    const worldQuery = session.query, revision = worldQuery.revision();
    if (births.some(birth => birth.worldRevision !== revision || readNativeStarterBirth(session, birth.id) !== birth))
      return fail('starter-birth-stale');
    const currentWorld = () => isCurrent() === true && worldQuery.revision() === revision;
    retired = retireOriginalMobWriter({ session, storage, scope, seed,
      authorizeFlush: currentWorld, verifyOtherWriters: currentWorld });
    owner = createCanonicalRosterOwner({ world: worldQuery, scope, lease: currentWorld,
      verifyAllWriters: retired.verifyAllWriters, readLegacy: retired.readLegacy, verifyLegacy: retired.verifyLegacy });
    const facts = retired.facts();
    if (!facts) return fail('retirement-unverified');
    const request = { actorId, source: adoptionSource, sourceRevision: String(revision),
      attemptId: 'civ-private-roster-adoption', expectedRevision: snapshot.revision,
      evidence: JSON.parse(facts.primary).checksum };
    const committed = await tx.commit(request);
    if (!committed.ok) return fail(committed.reason);
    const recovered = await tx.recover(request);
    const after = await tx.read();
    if (!recovered.ok || !recovered.replayed || !after.ok || !retired.isCurrent() ||
        owner.readRoster(after.state) !== facts.primary || JSON.parse(after.state).settlement !== state.settlement)
      return fail('receipt-unverified');
    return { ok: true, revision: after.revision, receipt: recovered.receipt };
  } finally {
    tx?.close();
    retired?.retire();
  }
}
