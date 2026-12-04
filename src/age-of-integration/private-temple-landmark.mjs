import { religionSettlement } from '../age-of-divinity/settlement.mjs';
import { privateWillowchoirCourt as court, privateWillowchoirPlacement as temple } from '../civilization/willowchoir-altar.mjs';

const discoverySource = 'civ:landmark-discovery';
const activitySource = 'divinity:landmark-activity';
const activityClaim = 'divinity:willowchoir-choir-court';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const positive = value => Number.isSafeInteger(value) && value > 0;

export function validPrivateCourtProgress(mark, covenant) {
  return Object.keys(mark ?? {}).length === 3 && positive(mark.revision) &&
    (mark.covenant === null && mark.joinEpoch === 0 || mark.covenant === covenant && positive(mark.joinEpoch));
}

export function createPrivateTempleLandmark({ actorId, current, readCourtVisit, covenant, religionScope }) {
  let owner, observedSnapshot, busy = false;
  const handles = source => [discoverySource, activitySource].includes(source);
  const request = (source, attemptId, expectedRevision, sourceRevision, evidence) =>
    ({ actorId, source, attemptId, expectedRevision, sourceRevision, evidence });

  function visit() {
    const value = current() ? readCourtVisit() : null;
    return value?.canonicalId === temple.canonicalId && value.sourceVersion === temple.sourceVersion &&
      value.placementDigest === temple.digest && value.landmark === court.id && same(value.point, court.point) ? value : null;
  }
  function sourceMatches(candidate, evidence) {
    return candidate.actorId === actorId && candidate.attemptId === court.id && evidence?.landmark === court.id &&
      evidence.canonicalId === temple.canonicalId && evidence.sourceVersion === temple.sourceVersion &&
      evidence.placementDigest === temple.digest && same(evidence.point, court.point) &&
      Number.isSafeInteger(evidence.sourceRevision) && candidate.sourceRevision === 'terrain:' + evidence.sourceRevision;
  }
  function matchesVisit(candidate) {
    const at = visit();
    return at !== null && sourceMatches(candidate, at) && candidate.evidence === JSON.stringify(at);
  }
  function discovery(snapshot, state) {
    const mark = state.willowchoirCourt, receipt = snapshot.receipts[mark?.revision - 1];
    return receipt?.claim === court.id && receipt.request.source === discoverySource &&
      sourceMatches(receipt.request, JSON.parse(receipt.request.evidence)) &&
      receipt.outcome === JSON.stringify({ kind: discoverySource, landmark: court.id, mark }) ? receipt : null;
  }
  const activityEvidence = receipt => JSON.stringify({ claim: receipt.claim, revision: receipt.revision });
  function activityProof(candidate, raw) {
    if (!current() || !observedSnapshot?.ok || candidate.expectedRevision !== observedSnapshot.revision ||
        candidate.attemptId !== activityClaim || candidate.actorId !== actorId) return null;
    const snapshot = JSON.parse(observedSnapshot.raw), state = JSON.parse(raw);
    if (snapshot.state !== raw || state.divinityPending || state.willowchoirCourt?.covenant !== covenant) return null;
    const receipt = discovery(snapshot, state);
    return receipt && candidate.sourceRevision === receipt.request.sourceRevision &&
      candidate.evidence === activityEvidence(receipt) ? state : null;
  }
  async function finish(snapshot) {
    if (!snapshot.ok) return snapshot;
    const aggregate = JSON.parse(snapshot.raw), state = JSON.parse(aggregate.state);
    const receipt = discovery(aggregate, state);
    if (!receipt) return { ok: false, reason: 'discovery-unavailable' };
    if (state.willowchoirCourt.covenant === null) return { ok: true, recorded: true, credited: 0, discovery: receipt };
    const prior = aggregate.receipts.find(row => row.claim === activityClaim);
    const view = result => result.ok ? { ...result, discovery: receipt, credited: JSON.parse(result.receipt.outcome).credited } : result;
    if (prior) return view(await owner.recover(prior.request));
    if (state.divinityPending) return { ok: false, reason: 'affiliation-pending' };
    observedSnapshot = snapshot;
    try {
      return view(await owner.commit(request(activitySource, activityClaim, snapshot.revision,
        receipt.request.sourceRevision, activityEvidence(receipt))));
    } finally { observedSnapshot = null; }
  }
  return Object.freeze({
    handles,
    authorize: (candidate, raw) => candidate.source === discoverySource ? matchesVisit(candidate) : activityProof(candidate, raw) !== null,
    plan(candidate, raw) {
      if (candidate.source === discoverySource) {
        const state = JSON.parse(raw);
        if (!matchesVisit(candidate) || state.divinityPending || state.willowchoirCourt) return null;
        const active = state.divinity.core.records.find(row => row.id === state.divinity.core.active);
        const mark = { revision: candidate.expectedRevision + 1, covenant: active?.id ?? null, joinEpoch: active?.joins ?? 0 };
        return { claim: court.id, state: JSON.stringify({ ...state, willowchoirCourt: mark }),
          outcome: JSON.stringify({ kind: discoverySource, landmark: court.id, mark }) };
      }
      const state = activityProof(candidate, raw);
      if (!state) return null;
      const event = { kind: 'activity', scope: religionScope, tick: state.divinity.lastTick, committed: true,
        covenant, activity: 'landmark-discovery', target: court.id, quality: 1, joinEpoch: state.willowchoirCourt.joinEpoch,
        sequence: state.divinity.core.cursors.activity + 1, firstDiscovery: true };
      const result = religionSettlement.transition(state.divinity, event);
      return { claim: activityClaim, state: JSON.stringify({ ...state, divinity: result.next }),
        outcome: JSON.stringify({ kind: activitySource, landmark: court.id, credited: result.credited, reason: result.reason }) };
    },
    async connect(writer) {
      owner = writer;
      const snapshot = await owner.snapshot();
      if (snapshot.ok && JSON.parse(JSON.parse(snapshot.raw).state).willowchoirCourt) await finish(snapshot);
    },
    async discover() {
      if (busy) return { ok: false, reason: 'busy' };
      const at = visit();
      if (!at) return { ok: false, reason: 'out-of-reach' };
      busy = true;
      try {
        let snapshot = await owner.snapshot();
        if (!snapshot.ok) return snapshot;
        if (!JSON.parse(JSON.parse(snapshot.raw).state).willowchoirCourt) {
          const result = await owner.commit(request(discoverySource, court.id, snapshot.revision,
            'terrain:' + at.sourceRevision, JSON.stringify(at)));
          if (!result.ok) return result;
          snapshot = await owner.snapshot();
        }
        return await finish(snapshot);
      } finally { busy = false; }
    },
  });
}
