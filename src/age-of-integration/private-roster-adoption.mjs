import { createCanonicalRosterOwner } from './canonical-roster-owner.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { craftPrivateHandcraft, privateCivilizationActor as actorId, privateHandcraftOutcome, privateHandcraftRecipe,
  readPrivateInventory, validPrivateInventory, verifyStarterAward } from './private-inventory-ports.mjs';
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

export function validPrivateCivilizationState(raw) {
  try {
    const state = JSON.parse(raw), keys = Object.keys(state);
    return keys.every(key => ['settlement', 'roster', 'attackPending', 'inventory', 'fishingCatch', 'health', 'healthPending'].includes(key)) &&
      typeof state.settlement === 'string' && /^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(state.settlement) &&
      (state.roster === undefined || state.roster === null || typeof state.roster === 'string') &&
      validPrivateInventory(state.inventory) &&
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

function rosterReceiptMatches(receipts, adoption, births, { original, checksum, settlement, seed, generator, inventory, fishingCatch, payload }) {
  let current = original;
  const starters = new Map(births.map(birth => [birth.id, birth]));
  const defeated = new Set();
  let expectedInventory = readPrivateInventory('{}', actorId);
  let expectedCatch;
  if (starters.size !== births.length) return false;
  for (const receipt of receipts.slice(adoption.revision)) {
    switch (receipt.request.source) {
      case 'mob:attack-reserve':
      case 'mob:attack-clear':
        if (!births.length) return false;
        break;
      case 'civ:road':
      case 'civ:service':
      case 'civ:extension': {
        const { evidence } = receipt.request;
        const reference = JSON.parse(evidence);
        const route = villagePlacementReceiptRoute(evidence);
        if (reference.site !== settlement || reference.seed !== seed || reference.generator !== generator ||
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
        if (!plan || generator !== JSON.parse(receipt.request.evidence).profile || seed !== 180 ||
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
  if (current !== checksum) return false;
  const recorded = expectedInventory.revision === 0 ? undefined : expectedInventory;
  if (JSON.stringify(inventory) !== JSON.stringify(recorded) ||
      JSON.stringify(fishingCatch) !== JSON.stringify(expectedCatch)) return false;
  return births.every(birth => defeated.has(birth.id) ? !payload.engine.entities.some(entry => entry.id === birth.id) :
    verifyStarterInRoster(birth, payload));
}

export async function readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent, productionRequest }) {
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
    const { roster, attackPending, settlement, inventory, fishingCatch } = JSON.parse(raw);
    const placements = scopedPlacementReceipts(receipts, scope, seed, settlement);
    const placementState = placements.length ? { placementReceipts: placements } : {};
    const adoption = receipts.find(entry => entry.claim === 'mob:legacy-roster-adopted');
    if (roster == null && !adoption && inventory === undefined && fishingCatch === undefined) return { ok: true, ...placementState };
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
          rosterReceiptMatches(receipts, adoption, births, { original: outcome.checksum, checksum: source.checksum,
            settlement, seed, generator: scope.profileId, inventory, fishingCatch, payload })) {
        const combatOutcomes = readSettledStarterDamage(receipts, scope, actorId);
        if (combatOutcomes) {
          const productionReceipt = productionRequest && receipts[productionRequest.expectedRevision];
          const matchedProduction = productionReceipt && productionReceipt.revision > adoption.revision &&
            productionReceipt.claim === 'craft:' + productionRequest.attemptId &&
            Object.keys(productionRequest).length === Object.keys(productionReceipt.request).length &&
            Object.entries(productionReceipt.request).every(([key, value]) => productionRequest[key] === value);
          return { ok: true, roster, starterBirths: births, attackPending, inventory, combatOutcomes, ...placementState,
            ...(matchedProduction ? { productionReceipt } : {}) };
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
