import { createHealthReservationHost, healthReservationEvidence } from './health-reservation.mjs';
import { createPlayerHealthLifecyclePlan } from './player-health-lifecycle.mjs';
import { openReservedMobHealth } from './reserved-mob-health.mjs';

const healthSources = new Set(['health:reserve', 'health:event', 'health:clear']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clock = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER - 2000;

export function validWorldHealth(state) {
  const health = state.health, pending = state.healthPending;
  if (!Object.hasOwn(state, 'health')) return !Object.hasOwn(state, 'healthPending');
  if (!health || Object.keys(health).length !== 5 || !Number.isFinite(health.health) || health.health < 0 ||
      health.healthMax !== 100 || health.health > health.healthMax || !/^health:\d+$/.test(health.healthRevision) ||
      !clock(health.lastActiveMs) || !clock(health.cooldownUntilMs) || health.cooldownUntilMs < health.lastActiveMs) return false;
  if (pending == null) return pending === null || !Object.hasOwn(state, 'healthPending');
  try { return same(pending, JSON.parse(healthReservationEvidence(pending.kind, pending.request))); }
  catch { return false; }
}

export function createWorldHealthHost(base, { namespace, actorId, legacyHealth, authorizeDamage, candidateRespawn, now, eagerInitialize = false }) {
  const initializeSource = namespace + ':initialize-health';
  const { scope } = base;
  const current = () => base.readContext()?.active === true;
  let requestInFlight = null, action = null, initialization = null;
  const life = createPlayerHealthLifecyclePlan({ scope, resolveEvent(request) {
    if (!action || !same(request, requestInFlight) || !current()) return null;
    return { ...scope, actorId, sourceId: request.source, attemptId: request.attemptId, healthRevision: request.sourceRevision,
      authorized: true, active: true, creative: false, claim: namespace + '-health:' + request.attemptId, ...action };
  } });
  function initialize(request, raw) {
    if (!current() || !initialization || !same(initialization.request, request) ||
        eagerInitialize && legacyHealth() !== initialization.health) return null;
    const state = JSON.parse(raw);
    if (Object.hasOwn(state, 'health')) return null;
    const health = { health: initialization.health, healthMax: 100, healthRevision: 'health:' + (request.expectedRevision + 1),
      lastActiveMs: 0, cooldownUntilMs: 0 };
    return { claim: namespace + '-health-initialized', state: JSON.stringify({ ...state, health }), outcome: JSON.stringify(health) };
  }
  const guarded = createHealthReservationHost({
    plan(request, raw) {
      if (request.source === initializeSource) return initialize(request, raw);
      if (request.source === 'health:event') return life(request, raw);
      return base.plan(request, raw);
    },
    authorizeReserve: (_request, pending) => current() && same(pending.request, requestInFlight),
    authorizeClear: () => current(),
  });
  const host = { ...base, plan: guarded.plan, commitGuard(before, after, request) {
    if (!request || !guarded.commitGuard(before, after, request)) return false;
    if (request.source === initializeSource) return Boolean(initialize(request, JSON.parse(before).state));
    if (healthSources.has(request.source)) return current();
    return base.commitGuard(before, after, request);
  } };

  async function bind(transactions) {
    let controller, busy = false, retired = false, clockBase = 0;
    const saved = await transactions.read();
    if (!saved.ok || !current()) return null;
    const existingHealth = JSON.parse(saved.state).health;
    const baseline = existingHealth?.health ?? legacyHealth();
    if (!Number.isFinite(baseline) || baseline < 0 || baseline > 100) return null;
    const fallback = Object.freeze({ health: baseline, healthMax: 100 });
    const liveLease = () => !retired && current();
    const isCurrent = () => liveLease() && (!controller || controller.isCurrent());
    async function open() {
      controller = await openReservedMobHealth({ transactions, host, lease: liveLease, verifyMount: liveLease,
        makeRequest(_event, kind, saved, health) {
          if (kind !== action?.kind || !isCurrent()) return null;
          action.activeMs = Math.max(health.lastActiveMs, clockBase + now());
          if (!clock(action.activeMs) || (kind === 'damage' ?
            health.health <= 0 || action.activeMs < health.cooldownUntilMs : health.health !== 0)) return null;
          requestInFlight = { actorId, source: 'health:event', sourceRevision: health.healthRevision,
            attemptId: namespace + ':' + kind + ':' + saved.revision, expectedRevision: saved.revision + 1,
            evidence: JSON.stringify(action) };
          return requestInFlight;
        },
        makeBookkeeping: ({ source, pending, revision, evidence }) => ({ actorId, source,
          sourceRevision: pending.request.sourceRevision, attemptId: source + ':' + revision, expectedRevision: revision, evidence }),
      });
      clockBase = Math.max(0, controller.project().lastActiveMs - now());
      if (controller.pending && (await controller.recover()).status === 'unresolved') await controller.cancelPending();
    }
    async function initializeMeasured() {
      if (!isCurrent()) return false;
      const state = await transactions.read();
      if (!state.ok || !isCurrent()) return false;
      if (Object.hasOwn(JSON.parse(state.state), 'health')) return true;
      // The eager caller must keep the genuine legacy session quiescent until
      // initialization and attachment. Refuse any measured baseline drift.
      if (eagerInitialize && legacyHealth() !== baseline) return false;
      const request = { actorId, source: initializeSource, sourceRevision: 'legacy-player-health',
        attemptId: initializeSource, expectedRevision: state.revision, evidence: JSON.stringify(baseline) };
      initialization = { request, health: baseline };
      try {
        let committed;
        try { committed = await transactions.commit(request); }
        catch { /* The original attempt may already be durable. */ }
        if (!committed?.ok && !(await transactions.recover(request))?.ok) return false;
        if (eagerInitialize) {
          const verified=await transactions.read();
          if(!verified.ok||!isCurrent()||legacyHealth()!==baseline)return false;
          const health=JSON.parse(verified.state).health;
          if(!health||health.health!==baseline||health.healthRevision!=='health:'+(request.expectedRevision+1))return false;
        }
        return true;
      } catch { return false; }
      finally { initialization = null; }
    }
    if (existingHealth) await open();
    else if(eagerInitialize){if(!await initializeMeasured())return null;await open();}

    async function settle(event, kind) {
      if (!isCurrent() || busy || kind === 'damage' && !authorizeDamage(event) ||
          kind === 'revive' && !candidateRespawn()) return null;
      busy = true;
      try {
        if (!controller) {
          if(!await initializeMeasured())return null;
          await open();
        }
        action = kind === 'damage' ? { kind, amount: event.amount, source: event.source } : { kind, respawnApproved: true };
        const result = await (kind === 'damage' ? controller.settleDamage(event) : controller.revive());
        if (result.status === 'unresolved' && controller.pending && isCurrent() &&
            (await controller.recover()).status === 'unresolved') await controller.cancelPending();
        return result;
      } finally { requestInFlight = null; action = null; busy = false; }
    }
    return Object.freeze({ isCurrent, project: () => isCurrent() ? (controller ? controller.project() : fallback) : null,
      settleDamage: event => settle(event, 'damage'), revive: () => settle(null, 'revive'),
      recover: () => controller?.recover(), refresh: () => controller?.refresh(), cancelPending: () => controller?.cancelPending(),
      retire() { retired = true; controller?.retire(); },
    });
  }
  return Object.freeze({ host, bind });
}
