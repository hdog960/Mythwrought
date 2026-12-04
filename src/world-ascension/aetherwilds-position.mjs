import { BOUNDS, DIMENSION } from '../aetherwilds/provider.mjs';
import { validAetherwildsWildlife } from './aetherwilds-native-wildlife.mjs';

const source = 'aetherwilds:save-position';
const keys = ['x', 'feet', 'z', 'yaw', 'pitch'];
const exact = (record, fields) => record && Object.keys(record).length === fields.length &&
  fields.every(field => Object.hasOwn(record, field));
const eligible = pose => exact(pose, keys) && keys.every(key => Number.isFinite(pose[key])) &&
  Math.abs(pose.x) < 2 ** 30 - 1 && Math.abs(pose.z) < 2 ** 30 - 1 &&
  pose.feet >= BOUNDS.minY + 1 && pose.feet <= BOUNDS.maxY - 1 &&
  Math.abs(pose.pitch) < Math.PI / 2;
const id = value => typeof value === 'string' && /^crossing:[0-9]+$/.test(value);

export function createAetherwildsPositionOwner(actorId, seed, readGroundedPose, readWildlife) {
  function validate(record) {
    const hasWildlife = record && Object.hasOwn(record, 'wildlife');
    return exact(record, hasWildlife ? ['crossingId', 'pose', 'wildlife'] : ['crossingId', 'pose']) &&
      id(record.crossingId) && eligible(record.pose) && (!hasWildlife || validAetherwildsWildlife(record.wildlife, seed));
  }
  function observe() {
    const pose = readGroundedPose();
    if (!eligible(pose)) return null;
    const wildlife = readWildlife();
    if (wildlife && !validAetherwildsWildlife(wildlife, seed)) return null;
    return wildlife ? { pose, wildlife } : { pose };
  }
  const evidence = observed => JSON.stringify(observed.wildlife ? observed : observed.pose);
  function matchingObservation(request, state) {
    const crossing = state.crossing, observed = observe();
    return observed && request.source === source && request.attemptId === String(request.expectedRevision + 1) &&
      crossing?.player.dimension === DIMENSION && !crossing.pending && id(crossing.lastCrossingId) &&
      request.sourceRevision === crossing.lastCrossingId && request.evidence === evidence(observed) ? observed : null;
  }
  function plan(request, state) {
    const observed = matchingObservation(request, state);
    if (!observed) return null;
    const saved = { crossingId: state.crossing.lastCrossingId, ...observed };
    if (JSON.stringify(state.aetherwildsPosition) === JSON.stringify(saved)) return null;
    return { claim: 'aw:save-position:' + request.attemptId,
      state: JSON.stringify({ ...state, aetherwildsPosition: saved }), outcome: JSON.stringify(saved) };
  }
  async function save(owner) {
    const observed = observe();
    if (!observed) return { ok: false, reason: 'position-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const state = JSON.parse(snapshot.state);
    if (state.crossing?.player.dimension !== DIMENSION || state.crossing.pending)
      return { ok: false, reason: 'crossing-unavailable' };
    const crossingId = state.crossing.lastCrossingId;
    const request = { actorId, source, sourceRevision: crossingId, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: evidence(observed) };
    if (matchingObservation(request, state) &&
        JSON.stringify(state.aetherwildsPosition) === JSON.stringify({ crossingId, ...observed }))
      return { ok: true, unchanged: true };
    return owner.commit(request);
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, save });
}
