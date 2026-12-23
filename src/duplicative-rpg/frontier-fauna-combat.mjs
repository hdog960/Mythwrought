import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { archipelagoWildlife } from '../veilreach-expansion/frontier-archipelago-wildlife.mjs';
import { WALLRUNNER_SPECIES, wallrunnerEncounterPerch } from '../veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import { immutableJSON, tick } from './receipts.mjs';

export const frontierFaunaCombatLedger = 'gi2:frontier-fauna-combat';
export const frontierFaunaStrikeOperation = 'frontier-fauna-strike';
const generation = 'frontier-fauna-combat-v1';
const strikeSource = 'combat:frontier:wallrunner';
const player = 'player:veilreach';
const originalSpecies = archipelagoWildlife.find(({species}) => species.id === WALLRUNNER_SPECIES).species;
const fullHealth = originalSpecies.combat.health;
const strikeDamage = originalSpecies.classification === 'hostile' ? 8 : 4;
const exact = value => JSON.stringify(immutableJSON(value));
const samePoint = (a, b) => Array.isArray(a) && a.length === 3 && a.every((value, axis) => value === b[axis]);
const point = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const awake = state => state === 'active' || state === 'idle';

function originalSource(world) {
  if (!world) return null;
  const base = world.base ?? world;
  const origin = wallrunnerEncounterPerch(world);
  const sourceVersion = base.upperSourceProfile?.sourceVersion;
  if (!origin || typeof sourceVersion !== 'string' || !/^[A-Za-z0-9:._/-]{1,128}$/.test(sourceVersion)) return null;
  return { origin, sourceVersion, prefix: 'mob-' + (base.seed >>> 0).toString(36) + '-' };
}

function ordinal(id, prefix) {
  if (typeof id !== 'string' || !id.startsWith(prefix)) return 0;
  const suffix = id.slice(prefix.length);
  const number = Number.parseInt(suffix, 36);
  return Number.isSafeInteger(number) && number > 0 && number.toString(36) === suffix ? number : 0;
}

function nativeRow(source, actor) {
  if (!actor || !ordinal(actor.id, source.prefix) || actor.species !== WALLRUNNER_SPECIES ||
      !samePoint(actor.origin, source.origin) || !point(actor.position) || !point(actor.velocity) ||
      actor.velocity.some(value => Math.abs(value) > 16) || !Number.isFinite(actor.yaw) || Math.abs(actor.yaw) > Math.PI ||
      typeof actor.health !== 'number' || !Number.isFinite(actor.health) || actor.health < 0 || actor.health > fullHealth ||
      actor.homeChunk !== null || actor.important !== false || actor.juvenile !== false ||
      !Number.isSafeInteger(actor.randomState) || actor.randomState < 0 || actor.randomState > 0xffffffff) return null;
  const {id, species, origin, position, velocity, yaw, state, health, homeChunk, important, juvenile, randomState} = actor;
  return {id, species, origin, position, velocity, yaw, state, health, homeChunk, important, juvenile, randomState};
}

function validRevision(value) {
  return Number.isSafeInteger(value) && value >= 0 ||
    typeof value === 'string' && /^[A-Za-z0-9:._/-]{1,128}$/.test(value);
}

function readOutcome(source, outcome) {
  if (!source || !outcome || outcome.sourceVersion !== source.sourceVersion ||
      !tick(outcome.worldTimeMs) || !validRevision(outcome.revision)) return null;
  const actor = nativeRow(source, outcome.actor);
  const {healthBefore, defeatPoint} = outcome;
  if (!actor || !Number.isFinite(healthBefore) || healthBefore <= 0 || healthBefore > fullHealth ||
      actor.health !== Math.max(0, healthBefore - strikeDamage)) return null;
  const removed = actor.health === 0 && defeatPoint === null;
  if (actor.health > 0 ? defeatPoint !== null || !awake(actor.state) :
      !actor.velocity.every(value => value === 0) || actor.state !== (removed ? 'removed' : 'downed') ||
      !removed && !samePoint(defeatPoint, actor.position)) return null;
  const normalized = {kind: frontierFaunaStrikeOperation, sourceVersion: source.sourceVersion,
    worldTimeMs: outcome.worldTimeMs, actor, healthBefore, defeatPoint, revision: outcome.revision, removed};
  return exact(normalized) === exact(outcome) ? normalized : null;
}

export function verifyFrontierFaunaStrike(world, outcome) {
  return readOutcome(originalSource(world), outcome);
}

function acceptWitness(source, witness, worldTimeMs) {
  const actor = nativeRow(source, witness?.actor);
  if (!actor || !awake(actor.state) || actor.health <= 0 || !validRevision(witness.revision) || !tick(worldTimeMs)) return null;
  const healthBefore = actor.health;
  const health = Math.max(0, healthBefore - strikeDamage);
  const defeatPoint = witness.defeatPoint ?? null;
  const removed = health === 0 && defeatPoint === null;
  const state = health ? actor.state : removed ? 'removed' : 'downed';
  const velocity = health ? actor.velocity : [0, 0, 0];
  return readOutcome(source, {kind: frontierFaunaStrikeOperation, sourceVersion: source.sourceVersion, worldTimeMs,
    actor: {...actor, health, state, velocity}, healthBefore, defeatPoint, revision: witness.revision, removed});
}

function follows(source, prior, next) {
  if (!prior) return next.healthBefore === fullHealth;
  if (next.worldTimeMs < prior.worldTimeMs) return false;
  if (next.actor.id === prior.actor.id) return next.healthBefore === prior.actor.health;
  return next.healthBefore === fullHealth && ordinal(next.actor.id, source.prefix) > ordinal(prior.actor.id, source.prefix);
}

function requestFor(outcome, revision) {
  return {actorId: player, source: strikeSource, sourceRevision: String(outcome.revision),
    attemptId: 'strike:' + outcome.actor.id + ':' + revision, expectedRevision: revision, evidence: exact(outcome)};
}

function planStrike(source, request, prior) {
  const outcome = readOutcome(source, JSON.parse(request.evidence));
  if (!outcome || !follows(source, prior, outcome) ||
      exact(requestFor(outcome, request.expectedRevision)) !== exact(request)) return null;
  return {claim: request.attemptId, state: request.evidence, outcome: request.evidence};
}

export function acceptsFrontierFaunaStrike(world, {receipt, dimension}) {
  return dimension === 'overworld' && receipt.domain === 'combat' &&
    receipt.operation === frontierFaunaStrikeOperation && receipt.inventory.length === 0 && receipt.equipment.length === 0 &&
    receipt.provenance?.ledger === frontierFaunaCombatLedger && receipt.provenance.source === strikeSource &&
    receipt.provenance.actor === player && receipt.provenance.sourceRevision === String(receipt.outcome?.revision) &&
    receipt.provenance.claim === receipt.provenance.attempt &&
    receipt.provenance.attempt === 'strike:' + receipt.outcome?.actor?.id + ':' + (receipt.provenance.revision - 1) &&
    Boolean(verifyFrontierFaunaStrike(world, receipt.outcome));
}

export async function openFrontierFaunaCombat({indexedDB, world, temporalCapture, isCurrent, readStrike, applyStrike}) {
  const source = originalSource(world);
  if (!source || !temporalCapture || temporalCapture.world !== world || !isCurrent()) return null;
  const scope = {worldId: 'world:' + world.seed, profileId: temporalCapture.session.original.generator, generation};
  const lifetime = temporalCapture.session.player.id;
  let disposed = false, pending = null, impact = null, revision = 0;
  const current = () => !disposed && isCurrent() && temporalCapture.world === world && temporalCapture.session.player.id === lifetime;
  function matchesWitness(request) {
    return current() && pending && exact(request) === exact(pending) &&
      temporalCapture.authorizesOwnerRead(frontierFaunaCombatLedger, request) &&
      exact(acceptWitness(source, readStrike(request), temporalCapture.readWorldTimeMs())) === request.evidence;
  }
  const owner = await openGameplayTransactions({indexedDB, scope, initialState: 'null',
    readContext: () => ({...scope, actorId: player, mode: 'survival', active: current(), writable: current()}),
    canInitialize: () => current() && temporalCapture.session.canonicalRevision(frontierFaunaCombatLedger) === 0,
    validateState: raw => raw === 'null' || Boolean(readOutcome(source, JSON.parse(raw))),
    plan: (request, raw) => matchesWitness(request) ? planStrike(source, request, JSON.parse(raw)) : null,
    commitGuard: (_prior, _next, request) => Boolean(matchesWitness(request)),
  });
  const binding = {
    ledger: frontierFaunaCombatLedger,
    owner,
    map(outcome, row, ownerState) {
      if (!readOutcome(source, outcome) || row.outcome !== ownerState || row.outcome !== row.request.evidence ||
          exact(requestFor(outcome, row.revision - 1)) !== exact(row.request))
        throw Error('Original Wallrunner combat receipt could not be projected');
      return {domain: 'combat', operation: frontierFaunaStrikeOperation, outcome};
    },
    project(accepted) {
      temporalCapture.projectFrontierFaunaStrike(accepted);
      // The durable owner has accepted the hit while the stock actor is frozen.
      // A restart reconciles the recorded actor during native admission instead.
      if (pending && applyStrike && !impact) {
        impact = applyStrike(temporalCapture.frontierFaunaStrike(), pending);
        if (!impact) throw Error('Accepted encounter strike requires reconciliation');
      }
    },
  };
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok || !current() ||
        temporalCapture.session.canonicalRevision(frontierFaunaCombatLedger) !== snapshot.revision) return false;
    const saved = JSON.parse(snapshot.raw);
    let state = 'null';
    for (const row of saved.receipts) {
      const plan = planStrike(source, row.request, JSON.parse(state));
      if (!plan || plan.claim !== row.claim || plan.outcome !== row.outcome) return false;
      state = plan.state;
    }
    if (saved.state !== state || exact(temporalCapture.frontierFaunaStrike()) !== state) return false;
    revision = saved.revision;
    return true;
  }
  try {
    const status = await owner.read();
    if (!status.ok && (status.reason !== 'missing-profile' || !(await owner.initialize()).ok))
      throw Error('Original Wallrunner combat owner could not initialize');
    await temporalCapture.recoverOwner(binding);
    if (!await refresh()) throw Error('Original Wallrunner combat owner requires recovery');
  } catch (error) {
    owner.close();
    throw error;
  }
  return Object.freeze({
    async strike() {
      if (!current() || pending || temporalCapture.inputBlocked) return {ok: false, reason: 'combat-unavailable'};
      const outcome = acceptWitness(source, readStrike(), temporalCapture.readWorldTimeMs());
      if (!outcome) return {ok: false, reason: 'original-target-unavailable'};
      pending = requestFor(outcome, revision);
      try {
        const result = await temporalCapture.commitOwner(binding, pending);
        if (!(await refresh())) throw Error('Original Wallrunner combat owner requires recovery');
        return result.ok ? {...result, outcome: temporalCapture.frontierFaunaStrike(), impact} : result;
      } finally {
        pending = null;
        impact = null;
      }
    },
    dispose() {
      disposed = true;
      owner.close();
    },
  });
}
