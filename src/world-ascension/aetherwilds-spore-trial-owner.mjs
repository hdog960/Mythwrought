import { puzzle22, puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { SPORE_TRIAL_ENTRY, SPORE_TRIAL_SITE } from './aetherwilds-spore-trial.mjs';

const source = 'aetherwilds:spore-lantern';
const initial = puzzleStart22(2, 0), goal = puzzle22(2).goal;
const exact = (value, fields) => value && Object.keys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(value, field));
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;

export function createAetherwildsSporeTrialOwner(actorId, { observe, trial }) {
  function validate(record) {
    if (!exact(record, ['site', 'gate', 'relays']) || record.site !== SPORE_TRIAL_SITE ||
        record.gate !== SPORE_TRIAL_ENTRY.gate) return false;
    const { relays } = record, fields = Object.keys(initial);
    if (relays?.revision === 0) return exact(relays, fields) &&
      fields.every(field => JSON.stringify(relays[field]) === JSON.stringify(initial[field]));
    return exact(relays, [...fields, 'expectedRevision', 'result']) && relays.room === initial.room &&
      relays.kind === initial.kind && Number.isSafeInteger(relays.revision) && relays.revision > 0 &&
      relays.expectedRevision === relays.revision - 1 && relays.progress === 0 && relays.lastTick === null &&
      Array.isArray(relays.values) && relays.values.length === 3 && relays.values.every(value => value === 0 || value === 1) &&
      relays.values.reduce((total, value) => total + value, 0) % 2 === 0 &&
      relays.complete === relays.values.every((value, index) => value === goal[index]) &&
      relays.result === (relays.complete ? 'request-owner-puzzle-verification' : 'candidate-puzzle-progress');
  }
  function plan(request, state) {
    const target = observe(), crossing = crossingId(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const relays = target.kind === 'spore-entry' ? (!state.sporeTrial && trial.prepareTrial() ? initial : null) :
      target.kind === 'spore-toggle' && state.sporeTrial && trial.toggle(state.sporeTrial.relays, target);
    if (!relays) return null;
    const record = { site: SPORE_TRIAL_SITE, gate: SPORE_TRIAL_ENTRY.gate, relays };
    if (!validate(record)) return null;
    return { claim: SPORE_TRIAL_SITE + ':' + request.attemptId,
      state: JSON.stringify({ ...state, sporeTrial: record }), outcome: JSON.stringify({ action: target.kind, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'spore-trial-target-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    return owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify(target) });
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
