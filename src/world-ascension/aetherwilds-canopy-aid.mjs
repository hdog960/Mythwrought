import { DIMENSION } from '../aetherwilds/provider.mjs';
import { createPlayerHealthLifecyclePlan } from '../age-of-integration/player-health-lifecycle.mjs';

const source = 'aetherwilds:canopy-aid';

function canTreat(state) {
  const { crossing, health } = state;
  return crossing?.player.dimension === DIMENSION && !crossing.pending && !state.healthPending &&
    health?.health > 0 && health.health < health.healthMax;
}

export function createAetherwildsCanopyHealer({ scope, actorId, observe }) {
  const healthPlan = createPlayerHealthLifecyclePlan({ scope, resolveEvent(request, raw) {
    const state = JSON.parse(raw), target = observe();
    if (!target || !canTreat(state) || request.source !== source || request.actorId !== actorId ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const { health } = state;
    return { ...scope, actorId, sourceId: source, attemptId: request.attemptId, healthRevision: health.healthRevision,
      authorized: true, active: true, creative: false, claim: source + ':' + request.attemptId,
      kind: 'heal', activeMs: health.lastActiveMs, amount: health.healthMax - health.health, treatmentApproved: true };
  } });
  async function treat(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'healer-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const state = JSON.parse(saved.state);
    if (!canTreat(state) || JSON.stringify(observe()) !== JSON.stringify(target))
      return { ok: false, reason: state.health && state.health.health === state.health.healthMax ? 'full-health' : 'healer-unavailable' };
    const request = { actorId, source, sourceRevision: state.health.healthRevision, attemptId: String(saved.revision + 1),
      expectedRevision: saved.revision, evidence: JSON.stringify(target) };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: key => key === source, plan: healthPlan, treat });
}
