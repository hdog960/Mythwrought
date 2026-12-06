import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { validPrivateCivilizationState } from '../age-of-integration/private-roster-adoption.mjs';
import { createWorldHealthHost } from '../age-of-integration/world-health-owner.mjs';

export async function openAvalancheHospitalHealth({ indexedDB, scope, site, isCurrent, observe, ...ports }) {
  const treatment = createPlayerTreatment({ scope, actorId, source: 'civ:avalanche-hospital-aid', observe,
    isPresent: ({ settlement, roster }) => settlement === site && roster == null });
  const base = { scope, readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: true }),
    canInitialize: () => false, initialState: '{}',
    validateState: raw => validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === site,
    plan: treatment.plan,
    commitGuard(before, _after, request) {
      return treatment.handles(request.source) && Boolean(treatment.plan(request, JSON.parse(before).state));
    },
  };
  const { host, bind } = createWorldHealthHost(base, { ...ports, namespace: 'civ', actorId });
  const owner = await openGameplayTransactions({ indexedDB, ...host, existingOnly: true });
  if (!owner) return null;
  let health;
  try {
    health = await bind(owner);
    if (!health || !isCurrent()) {
      owner.close();
      return null;
    }
  } catch (error) {
    owner.close();
    throw error;
  }
  return Object.freeze({ health, async treat() {
    const projected = health.project();
    if (observe() && projected?.health === projected?.healthMax && projected?.health > 0)
      return { ok: false, reason: 'full-health' };
    const result = await treatment.treat(owner);
    if (result.ok) await health.refresh();
    return result;
  }, close() { health.retire(); owner.close(); } });
}
