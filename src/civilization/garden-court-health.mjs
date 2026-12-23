import { review as city } from '../../assets/civilization/negative88-temperate/review.mjs';
import { review as town } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { createWorldHealthHost, validWorldHealth } from '../age-of-integration/world-health-owner.mjs';

const healthScope = ({ scope: { seed, generator } }, namespace) => Object.freeze({
  worldId: 'world:' + seed, profileId: generator, generation: 'civ:' + namespace + '-player-health',
});
/** Per-world player health journal for one clinic namespace. */
export const wardHealthScope = (scope, namespace) => healthScope({ scope }, namespace);
export const temperateHealthScope = healthScope(town, 'temperate-town');
export const temperateCityHealthScope = healthScope(city, 'temperate-city');
const reviewedWards = new Map([
  [town.scope.site, { scope: temperateHealthScope, namespace: 'temperate-town' }],
  [city.scope.site, { scope: temperateCityHealthScope, namespace: 'temperate-city' }],
]);
const currentTownScope = healthScope({ scope: { ...town.scope, generator: 'mythwrought-world-ascension-v120' } }, 'temperate-town');
const actorId = 'ordinary-player';

export async function openGardenCourtHealth({ indexedDB, site = town.scope.site, generator, ...ports }) {
  const ward = site === town.scope.site && generator === currentTownScope.profileId ?
    { scope: currentTownScope, namespace: 'temperate-town' } : reviewedWards.get(site);
  if (!ward || generator !== undefined && ward.scope.profileId !== generator) return null;
  return openWardHealth({ ...ports, indexedDB, site, ward });
}

/** The same ordinary-player health owner and treatment journal for a clinic ward the caller has authenticated. */
export async function openWardHealth({ indexedDB, site, ward: { scope, namespace }, createTreatment, readTreatment,
  isCurrent, isPatientPresent, ...ports }) {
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
  const { host, bind } = createWorldHealthHost(base, { ...ports, namespace, actorId });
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
