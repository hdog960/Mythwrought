import { puzzle22, puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { BLOOM_SANCTUM, MYCELIAL_GALLERY, SPORE_TRIAL_ENTRY, SPORE_TRIAL_SITE } from './aetherwilds-spore-trial.mjs';

const source = 'aetherwilds:spore-lantern';
const initial = puzzleStart22(2, 0), goal = puzzle22(2).goal;
const exact = (value, fields) => value && Object.keys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(value, field));
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;

export function createAetherwildsSporeTrialOwner(actorId, { observe, trial }) {
  const site = trial.site ?? SPORE_TRIAL_SITE;
  function validRelays(relays) {
    const fields = Object.keys(initial);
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
  function validate(record) {
    if (!record) return false;
    const gallery = Object.hasOwn(record, 'gallery'), sanctum = Object.hasOwn(record, 'sanctum');
    return exact(record, ['site', 'gate', 'relays', ...(gallery ? ['gallery'] : []), ...(sanctum ? ['sanctum'] : [])]) &&
      record.site === site && record.gate === SPORE_TRIAL_ENTRY.gate && validRelays(record.relays) &&
      !(sanctum && trial.supportsSanctum === false) &&
      (!gallery || record.gallery === MYCELIAL_GALLERY.gate && record.relays.complete) &&
      (!sanctum || gallery && record.sanctum === BLOOM_SANCTUM.gate);
  }
  function plan(request, state) {
    const target = observe(), crossing = crossingId(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const prior = state.sporeTrial;
    let record;
    if (target.kind === 'spore-entry') {
      if (prior || !trial.prepareTrial()) return null;
      record = { site, gate: SPORE_TRIAL_ENTRY.gate, relays: initial };
    } else if (target.kind === 'spore-toggle') {
      const relays = prior && !prior.relays.complete && trial.toggle(prior.relays, target);
      if (!relays) return null;
      record = { ...prior, relays };
    } else if (target.kind === 'spore-gallery') {
      if (!prior?.relays.complete || prior.gallery || !trial.prepareGallery(prior.relays, request.expectedRevision)) return null;
      record = { ...prior, gallery: MYCELIAL_GALLERY.gate };
    } else if (target.kind === 'spore-sanctum') {
      if (prior?.gallery !== MYCELIAL_GALLERY.gate || prior.sanctum || !trial.prepareSanctum(request.expectedRevision)) return null;
      record = { ...prior, sanctum: BLOOM_SANCTUM.gate };
    } else return null;
    if (!validate(record)) return null;
    return { claim: site + ':' + request.attemptId,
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
