import { planConsumption } from '../age-of-endurance/actions.mjs';
import { createSurvivalState, ENDURANCE_V1, stepSurvival, validSurvivalState } from '../age-of-endurance/state.mjs';
import { createSurvivalItemPlan } from './survival-consumption.mjs';

export const fieldMetabolismSource = 'survival:active-metabolism';
export const maxFieldActivityMs = 300000;
const natural = value => Number.isSafeInteger(value) && value >= 0;

export function projectFieldEndurance(survival, idleMs, walkMs) {
  if (![idleMs, walkMs].every(natural) || idleMs + walkMs === 0 || idleMs + walkMs > maxFieldActivityMs) return null;
  let next = survival;
  for (const [activity, duration] of [['idle', idleMs], ['walk', walkMs]]) {
    for (let elapsed = 0; elapsed < duration; elapsed += ENDURANCE_V1.maxStepMs) {
      const startMs = next.lastEndMs ?? 0;
      const endMs = startMs + Math.min(duration - elapsed, ENDURANCE_V1.maxStepMs);
      const result = stepSurvival(next, { sessionId: next.sessionId, expectedRevision: next.revision,
        activity, startMs, endMs, active: true, visible: true, environmentKnown: true, creative: false }, true);
      if (!result.ok) return null;
      next = result.state;
    }
  }
  return next;
}

export function createFieldEndurancePlans(scope, actorId, ration) {
  const initial = createSurvivalState(scope.worldId + ':field-endurance');
  const read = state => state.survival ?? initial;
  const consumptionEvidence = state => JSON.stringify({ survivalRevision: read(state).revision,
    inventoryRevision: state.inventory.revision, activeMs: read(state).lastEndMs ?? 0 });
  const metabolismEvidence = (idleMs, walkMs) => JSON.stringify({ idleMs, walkMs });
  const metabolismAttempt = revision => 'field:metabolism:' + revision;
  const consumptionAttempt = state => state.rationConsumed ?
    'field:eat-trail-ration:inventory-' + state.inventory.revision : 'field:eat-trail-ration:1';
  function metabolism(request, raw) {
    const state = JSON.parse(raw), before = read(state);
    const { idleMs, walkMs } = JSON.parse(request.evidence);
    if (!state.prepared || request.actorId !== actorId || request.source !== fieldMetabolismSource ||
        request.sourceRevision !== String(before.revision) || request.attemptId !== metabolismAttempt(before.revision) ||
        request.evidence !== metabolismEvidence(idleMs, walkMs)) return null;
    const survival = projectFieldEndurance(before, idleMs, walkMs);
    return survival ? { claim: request.attemptId, state: JSON.stringify({ ...state, survival }),
      outcome: JSON.stringify({ kind: 'survival-active-metabolism', idleMs, walkMs, food: survival.food,
        water: survival.water, survivalRevision: survival.revision }) } : null;
  }

  const consume = createSurvivalItemPlan({ scope, validSurvivalState, planConsumption,
    readState(raw, actor, id) {
      if (actor !== actorId || id !== ration.id) return null;
      const state = JSON.parse(raw);
      return { survival: state.survival, units: state.inventory.stock[id] ?? 0,
        inventoryRevision: String(state.inventory.revision) };
    },
    resolveAttempt(request, raw) {
      const state = JSON.parse(raw);
      const inventoryRevision = String(state.inventory.revision);
      const claim = consumptionAttempt(state);
      if (!state.prepared || request.attemptId !== claim ||
          request.evidence !== consumptionEvidence(state) || request.sourceRevision !== inventoryRevision) return null;
      const descriptor = ration.effect;
      const action = { ...scope, actorId, sessionId: state.survival.sessionId, attemptId: claim,
        sourceId: ration.id, sourceRevision: inventoryRevision, expectedRevision: state.survival.revision };
      const host = { ...action, active: true, visible: true, creative: false, environmentKnown: true,
        cancelled: false, interrupted: false, ownerDecision: 'eligible', replayStatus: 'unused',
        activeMs: state.survival.lastEndMs, cooldownMs: 0, lastCommitActiveMs: null,
        descriptorRevision: descriptor.revision, availableUnits: state.inventory.stock[ration.id] };
      return { generation: scope.generation, inventoryRevision, claim, action, host, descriptor };
    },
    applyItemConsumption(raw, { itemId, nextSurvival }) {
      const state = JSON.parse(raw), inventory = state.inventory;
      const stock = { ...inventory.stock };
      stock[itemId]--;
      if (stock[itemId] === 0) delete stock[itemId];
      return JSON.stringify({ ...state, inventory: { ...inventory, revision: inventory.revision + 1, stock },
        survival: nextSurvival, rationConsumed: true });
    },
  });

  return { read, metabolism, consume, consumptionAttempt, consumptionEvidence, metabolismEvidence, metabolismAttempt,
    valid(survival) { return validSurvivalState(survival) && survival.sessionId === initial.sessionId; } };
}
