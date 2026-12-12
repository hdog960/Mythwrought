import { review } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { createWorldHealthHost, validWorldHealth } from '../age-of-integration/world-health-owner.mjs';

const { site, seed, generator } = review.scope;
export const temperateHealthScope = Object.freeze({
  worldId: 'world:' + seed, profileId: generator, generation: 'civ:temperate-town-player-health',
});
const actorId = 'ordinary-player';

export async function openGardenCourtHealth({ indexedDB, createTreatment, readTreatment, isCurrent, isPatientPresent, ...ports }) {
  const scope = temperateHealthScope;
  const isPresent = state => state.settlement === site && isCurrent() && isPatientPresent();
  const treatment = createTreatment({ scope, actorId, isPresent });
  const validateState = raw => {
    const state = JSON.parse(raw);
    return Object.keys(state).every(key => ['settlement', 'health', 'healthPending'].includes(key)) &&
      state.settlement === site && validWorldHealth(state);
  };
  const base = {
    scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
    canInitialize: isCurrent,
    initialState: JSON.stringify({ settlement: site }),
    validateState,
    plan: treatment.plan,
    commitGuard(before, _after, request) {
      return treatment.handles(request.source) && Boolean(treatment.plan(request, JSON.parse(before).state));
    },
  };
  const { host, bind } = createWorldHealthHost(base, { ...ports, namespace: 'temperate-town', actorId });
  const owner = await openGameplayTransactions({ indexedDB, ...host });
  if (!owner) return null;
  let health;
  try {
    const existing = await owner.read();
    if (!existing.ok && (existing.reason !== 'missing-profile' || !(await owner.initialize()).ok)) return null;
    health = await bind(owner);
    if (!health || !isCurrent()) return null;
  } finally {
    if (!health || !isCurrent()) {
      health?.retire();
      owner.close();
    }
  }
  const observe = () => isCurrent() ? readTreatment() : null;
  return Object.freeze({ health, observe, async treat() {
    if (observe() && health.project()?.health === 100) return { ok: false, reason: 'full-health' };
    const result = await treatment.treat(owner);
    if (result.ok) await health.refresh();
    return result;
  }, close() { health.retire(); owner.close(); } });
}
