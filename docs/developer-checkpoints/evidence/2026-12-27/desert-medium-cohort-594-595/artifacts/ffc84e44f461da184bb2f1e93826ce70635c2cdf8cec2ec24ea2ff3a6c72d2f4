import { divinity } from '../age-of-divinity/covenants.mjs';
import { religionPendingPlans } from '../age-of-divinity/pending-plans.mjs';
import { religionSettlement } from '../age-of-divinity/settlement.mjs';
import { planSacredDiscovery } from '../age-of-divinity/trials-discovery.mjs';
import { privateWillowchoirPlacement } from '../civilization/willowchoir-altar.mjs';
import { desertTempleServices, villageTempleServices } from '../civilization/settlement-temple.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateCivilizationActor } from './private-inventory-ports.mjs';
import { createPrivateTempleAffiliation } from './private-temple-affiliation.mjs';
import { createPrivateTempleLandmark, validPrivateCourtProgress } from './private-temple-landmark.mjs';

const source = 'divinity-discovery';
// This provisional association belongs to the private host fixture.
const willowchoir = Object.freeze({ actorId: privateCivilizationActor, claim: 'civ:willowchoir-altar-visit',
  religionScope: 'civ-fixture:2026:willowchoir', covenant: 'divinity:covenant:wandering-light',
  mappingRevision: 'fixture:willowchoir:1', discoveryKey: 'willowchoir', hasCourt: true });
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
export const stockTempleDiscoveryKeys = Object.freeze(['pearvesper', 'frostward', 'hearth-sanctuary', 'sunveil-sanctuary', ...[...desertTempleServices, ...villageTempleServices].map(({ temple }) => temple.discoveryKey)]);
const unknownDiscovery = Object.freeze({ known: false, revision: 0 });

export async function openPrivateTempleDiscovery({ indexedDB, scope, placement = privateWillowchoirPlacement,
  readVisit, readCourtVisit = () => null, verifyLease, temple = willowchoir, discoveryKeys = [temple.discoveryKey] }) {
  const { actorId, claim, religionScope, covenant, mappingRevision, discoveryKey, hasCourt } = temple;
  const covenantName = divinity.religions.find(religion => religion.id === covenant).name;
  const identity = Object.freeze({ ...scope, actorId });
  const current = () => verifyLease() === true;
  const readContext = () => ({ ...identity, mode: 'survival', active: current(), writable: true });
  const visit = () => {
    const value = current() ? readVisit() : null;
    return value?.canonicalId === placement.canonicalId && value.sourceVersion === placement.sourceVersion &&
      value.placementDigest === placement.digest && same(value.point, placement.point) ? value : null;
  };
  const matchesVisit = request => {
    const value = visit();
    return value !== null && request.source === source && request.attemptId === claim &&
      request.sourceRevision === 'terrain:' + value.sourceRevision && request.evidence === JSON.stringify(value);
  };
  function validateState(raw) {
    const state = JSON.parse(raw), discovered = Object.keys(state).filter(key => discoveryKeys.includes(key));
    const hasPending = Object.hasOwn(state, 'divinityPending');
    const hasCourtProgress = Object.hasOwn(state, 'willowchoirCourt');
    return discovered.length > 0 && Object.keys(state).length === 1 + discovered.length + Number(hasPending) + Number(hasCourtProgress) &&
      discovered.every(key => typeof state[key]?.known === 'boolean' && same(state[key], { known: state[key].known, revision: Number(state[key].known) })) &&
      same(state.divinity, religionSettlement.validate(state.divinity)) && state.divinity.core.scope === religionScope &&
      (!hasCourtProgress || hasCourt && validPrivateCourtProgress(state.willowchoirCourt, covenant)) &&
      (!hasPending || state.divinityPending === null || religionPendingPlans.validPending(state.divinityPending, { scope: identity }));
  }
  const discovery = {
    scope: identity, validateState,
    resolve(request, raw) {
      if (!matchesVisit(request)) return null;
      return { scope: identity, expectedRevision: request.expectedRevision, locationId: placement.canonicalId,
        sourceType: 'civ:temple', sourceRevision: request.sourceRevision, mappingRevision, claim,
        religionScope, expectedDiscoveryRevision: 0, covenant, discoveryKind: 'shrine',
        tick: JSON.parse(raw).divinity.lastTick, request };
    },
    verifyObservation: observation => matchesVisit(observation.request),
    readDiscovery: (_observation, raw) => JSON.parse(raw)[discoveryKey] ?? unknownDiscovery,
    verifyDiscovery: (_observation, mark, raw) => same(mark, JSON.parse(raw)[discoveryKey] ?? unknownDiscovery) && current(),
    markDiscovery(observation, raw) {
      if (!matchesVisit(observation.request)) return null;
      const state = JSON.parse(raw);
      return state[discoveryKey]?.known ? null : JSON.stringify({ ...state, [discoveryKey]: { known: true, revision: 1 } });
    },
  };
  const initialState = JSON.stringify({ divinity: religionSettlement.initial(religionScope),
    [discoveryKey]: unknownDiscovery, divinityPending: null });
  const affiliation = createPrivateTempleAffiliation({ scope: identity, current, visit, covenant, religionScope,
    validateState, discoveryClaim: claim, discoveryKey });
  const court = hasCourt ? createPrivateTempleLandmark({ actorId, current, readCourtVisit, covenant, religionScope, temple: placement }) : null;
  const host = { scope, readContext, canInitialize: current, initialState, validateState,
    plan(request, raw) {
      if (affiliation.handles(request.source)) return affiliation.plan(request, raw);
      if (court?.handles(request.source)) return court.plan(request, raw);
      return planSacredDiscovery(request, raw, discovery);
    },
    commitGuard(prior, _next, request) {
      if (!request) return false;
      if (affiliation.handles(request.source)) return affiliation.authorize(request);
      if (court?.handles(request.source)) return court.authorize(request, JSON.parse(prior).state);
      return matchesVisit(request);
    },
  };
  const owner = await openGameplayTransactions({ indexedDB, ...host });
  try {
    const stored = await owner.read();
    if (!stored.ok && (stored.reason !== 'missing-profile' || !(await owner.initialize()).ok))
      throw Error('Temple discovery aggregate is unavailable');
    affiliation.connect(owner, host);
    const pending = stored.ok ? JSON.parse(stored.state).divinityPending : null;
    if (pending?.request.attemptId.startsWith(discoveryKey + ':')) await affiliation.recover();
    await court?.connect(owner);
  } catch (error) {
    owner.close();
    throw error;
  }
  return Object.freeze({
    covenantName, covenant,
    discoveryKey,
    changeAffiliation: affiliation.change,
    ...(court ? { discoverCourt: court.discover } : {}),
    read: owner.read,
    recover: owner.recover,
    close: owner.close,
    async discover() {
      const at = visit();
      if (!at) return { ok: false, reason: 'out-of-reach' };
      const snapshot = await owner.snapshot();
      if (!snapshot.ok) return snapshot;
      const prior = JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === claim);
      return prior ? owner.recover(prior.request) : owner.commit({ actorId, source, sourceRevision: 'terrain:' + at.sourceRevision,
        attemptId: claim, expectedRevision: snapshot.revision, evidence: JSON.stringify(at) });
    },
  });
}
