import { planFirstPair } from '../aetherwilds/first-pair.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';

const source = 'aetherwilds:first-pair';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createAetherwildsFirstPairOwner({ pair, actorId, readPose, readArrival, observe }) {
  const claim = pair.id + ':first-pair';
  function validate(record) {
    if (record === null) return true;
    const landing = readArrival();
    return record && Object.keys(record).length === 6 && record.id === claim &&
      record.type === 'reserve-first-dimensional-pair' &&
      Number.isSafeInteger(record.expectedRevision) && record.expectedRevision >= 0 &&
      same(record.source, pair.a) && same(record.counterpart, pair.b) &&
      same(record.arrival, { dimension: DIMENSION, x: Math.floor(landing.x), y: landing.feet, z: Math.floor(landing.z) });
  }
  function plan(request, state) {
    if (request.source !== source || request.attemptId !== claim || request.sourceRevision !== pair.id ||
        state.firstPair !== null || !state.rodInstallation || !same(state.rodInstallation, pair)) return null;
    const pose = readPose();
    if (!pose || !same(pose, JSON.parse(request.evidence))) return null;
    const revision = request.expectedRevision;
    const checked = planFirstPair({ state: { revision, player: pose }, request: { id: claim, expectedRevision: revision, rod: pair.a },
      world: { arrival: readArrival }, observe: rod => {
        const sighting = observe(rod);
        return sighting ? { ...sighting, revision } : null;
      } });
    if (!checked.ok || !validate(checked.command)) return null;
    return { claim, state: JSON.stringify({ ...state, firstPair: checked.command }),
      outcome: JSON.stringify(checked.command) };
  }
  async function pairRod(owner) {
    const pose = readPose();
    if (!pose) return { ok: false, reason: 'first-rod-unavailable' };
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return snapshot;
    const existing = JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === claim);
    if (existing) return owner.recover(existing.request);
    return owner.commit({ actorId, source, sourceRevision: pair.id, attemptId: claim,
      expectedRevision: snapshot.revision, evidence: JSON.stringify(pose) });
  }
  return Object.freeze({ handles: candidate => candidate === source, plan, validate, pairRod });
}
