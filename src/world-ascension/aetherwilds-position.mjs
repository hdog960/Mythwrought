import { BOUNDS, DIMENSION } from '../aetherwilds/provider.mjs';

const source = 'aetherwilds:save-position';
const keys = ['x', 'feet', 'z', 'yaw', 'pitch'];
const exact = (record, fields) => record && Object.keys(record).length === fields.length &&
  fields.every(field => Object.hasOwn(record, field));
const eligible = pose => exact(pose, keys) && keys.every(key => Number.isFinite(pose[key])) &&
  Math.abs(pose.x) < 2 ** 30 - 1 && Math.abs(pose.z) < 2 ** 30 - 1 &&
  pose.feet >= BOUNDS.minY + 1 && pose.feet <= BOUNDS.maxY - 1 &&
  Math.abs(pose.pitch) < Math.PI / 2;
const id = value => typeof value === 'string' && /^crossing:[0-9]+$/.test(value);

export function createAetherwildsPositionOwner(actorId, readGroundedPose) {
  function validate(record) {
    return exact(record, ['crossingId', 'pose']) && id(record.crossingId) && eligible(record.pose);
  }
  function requestFits(request, state) {
    const crossing = state.crossing, pose = readGroundedPose();
    return request.source === source && request.attemptId === String(request.expectedRevision + 1) &&
      crossing?.player.dimension === DIMENSION && !crossing.pending && id(crossing.lastCrossingId) &&
      eligible(pose) && request.sourceRevision === crossing.lastCrossingId &&
      request.evidence === JSON.stringify(pose);
  }
  function plan(request, state) {
    if (!requestFits(request, state)) return null;
    const saved = { crossingId: state.crossing.lastCrossingId, pose: JSON.parse(request.evidence) };
    if (JSON.stringify(state.aetherwildsPosition) === JSON.stringify(saved)) return null;
    return { claim: 'aw:save-position:' + request.attemptId,
      state: JSON.stringify({ ...state, aetherwildsPosition: saved }), outcome: JSON.stringify(saved) };
  }
  async function save(owner) {
    const pose = readGroundedPose();
    if (!eligible(pose)) return { ok: false, reason: 'position-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const state = JSON.parse(snapshot.state);
    if (state.crossing?.player.dimension !== DIMENSION || state.crossing.pending)
      return { ok: false, reason: 'crossing-unavailable' };
    const crossingId = state.crossing.lastCrossingId;
    const request = { actorId, source, sourceRevision: crossingId, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify(pose) };
    if (requestFits(request, state) && JSON.stringify(state.aetherwildsPosition) === JSON.stringify({ crossingId, pose }))
      return { ok: true, unchanged: true };
    return owner.commit(request);
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, save });
}
