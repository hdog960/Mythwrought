import { planCrossing, planCrossingCommit, recoverCrossing, settledCrossingDestination } from '../aetherwilds/crossing.mjs';

const reserve = 'aetherwilds:crossing-reserved';
const finish = 'aetherwilds:crossing-settled';
const cancel = 'aetherwilds:crossing-cancelled';
const initial = { player: null, lastCrossingId: null, pending: null };
const encode = value => JSON.stringify(value);
const equal = (a, b) => encode(a) === encode(b);

export function createAetherwildsCrossingOwner({ pair, actorId, readPose, observe }) {
  const closeTo = (point, rod) => point?.dimension === rod.dimension &&
    ['x', 'y', 'z'].every(key => Number.isSafeInteger(point[key])) &&
    Math.abs(point.x - rod.x) + Math.abs(point.y - rod.y) + Math.abs(point.z - rod.z) <= 4;
  const validPoint = point => point && Object.keys(point).length === 4 &&
    (closeTo(point, pair.a) || closeTo(point, pair.b));
  const validId = id => /^crossing:[0-9]+$/.test(id);
  function validate(crossing) {
    if (!crossing || Object.keys(crossing).length !== 3 || !validPoint(crossing.player) ||
        (crossing.lastCrossingId !== null && !validId(crossing.lastCrossingId))) return false;
    const pending = crossing.pending;
    if (pending === null) return true;
    if (!pending || Object.keys(pending).length !== 7 || !validId(pending.id) ||
        pending.pairId !== pair.id || !Number.isSafeInteger(pending.revision) || pending.revision < 0 ||
        !equal(pending.source, crossing.player) || !validPoint(pending.destination)) return false;
    const from = pending.source.dimension === pair.a.dimension ? pair.a : pair.b;
    const to = from === pair.a ? pair.b : pair.a;
    return equal(pending.sourceRod, from) && equal(pending.targetRod, to) && closeTo(pending.destination, to);
  }
  const handles = value => value === reserve || value === finish || value === cancel;
  const requestFor = (revision, source, id, evidence) => ({
    actorId, source, attemptId: id, expectedRevision: revision, sourceRevision: 'pair:' + pair.id, evidence,
  });
  const observation = revision => rod => {
    const current = observe(rod);
    return current ? { ...current, pairId: pair.id, revision } : null;
  };
  const outcome = (state, claim, result) => ({
    claim, state: encode(state), outcome: encode(result),
  });
  function plan(request, state) {
    if (!state.rodInstallation || state.firstPair === null || request.sourceRevision !== 'pair:' + pair.id) return null;
    const crossing = state.crossing ?? initial;
    const revision = request.expectedRevision;
    const current = { ...crossing, revision };
    const pending = current.pending;
    if (request.source === reserve) {
      const player = readPose();
      if (!player || (crossing.player?.dimension ?? pair.a.dimension) !== player.dimension ||
          request.evidence !== encode(player) || request.attemptId !== 'crossing:' + revision) return null;
      const rod = player.dimension === pair.a.dimension ? pair.a : pair.b;
      const result = planCrossing({ state: { ...current, player }, request: {
        id: request.attemptId, expectedRevision: revision, pair, rod },
        observe: observation(revision) });
      if (!result.ok) return null;
      return outcome({ ...state, crossing: { ...crossing, player, pending: result.intent } },
        'aw:reserve:' + result.intent.id, result.intent);
    }
    if (!pending || request.attemptId !== pending.id || request.evidence !== encode(pending)) return null;
    if (request.source === finish && equal(readPose(), pending.source)) {
      const result = planCrossingCommit({ state: current, intent: pending,
        receipt: { id: pending.id, revision, durable: true }, observe: observation(revision) });
      if (!result.ok) return null;
      return outcome({ ...state, crossing: { player: result.command.destination, pending: null, lastCrossingId: pending.id } },
        'aw:crossed:' + pending.id, result.command);
    }
    const reservedRevision = pending.revision + 1;
    // Cancel at the current ledger revision after verifying the original
    // reservation boundary. A later health receipt cannot finish a crossing.
    if (request.source !== cancel || revision < reservedRevision ||
        recoverCrossing({ ...current, revision: reservedRevision }).action !== 'abort-uncommitted-intent') return null;
    return outcome({ ...state, crossing: { ...crossing, pending: null } },
      'aw:cancelled:' + pending.id, { action: 'retained-source', source: pending.source });
  }
  function verifiesPrior(raw, request, reservedRevision) {
    if (request.source !== finish && request.source !== cancel) return true;
    const aggregate = JSON.parse(raw);
    const revision = request.source === finish ? request.expectedRevision :
      reservedRevision ?? (JSON.parse(aggregate.state).crossing?.pending?.revision + 1);
    const prior = aggregate.receipts[revision - 1];
    return revision <= request.expectedRevision && prior?.revision === revision &&
      prior.request.source === reserve && prior.request.actorId === request.actorId &&
      prior.request.sourceRevision === request.sourceRevision && prior.request.attemptId === request.attemptId &&
      prior.claim === 'aw:reserve:' + request.attemptId && prior.outcome === request.evidence;
  }
  async function settle(owner, request) {
    try { return await owner.commit(request); }
    catch (error) {
      const recovered = await owner.recover(request);
      if (!recovered?.ok && recovered?.reason !== 'not-committed') throw error;
      return recovered;
    }
  }
  async function use(owner) {
    const player = readPose();
    const saved = await resolvePending(owner, await owner.read());
    if (!saved.ok || !player) return saved.ok ? { ok: false, reason: 'crossing-not-in-reach' } : saved;
    const reserved = await settle(owner, requestFor(saved.revision, reserve, 'crossing:' + saved.revision, encode(player)));
    if (!reserved.ok) return reserved;
    const { revision, outcome: evidence } = reserved.receipt;
    return settle(owner, requestFor(revision, finish, reserved.receipt.request.attemptId, evidence));
  }
  async function recover(owner) {
    // Read the landing and its authority at one revision. Later position and health rows are independent.
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return snapshot;
    const { revision, state, receipts } = JSON.parse(snapshot.raw);
    const last = receipts.findLast(row => handles(row.request.source));
    if (last?.request.source === finish) {
      const crossing = JSON.parse(state).crossing;
      const destination = settledCrossingDestination(last, pair);
      if (!destination || last.request.actorId !== actorId || !verifiesPrior(snapshot.raw, last.request) ||
          crossing?.lastCrossingId !== last.request.attemptId || crossing.pending ||
          ['dimension', 'x', 'y', 'z'].some(key => crossing.player[key] !== destination[key]))
        return { ok: false, reason: 'crossing-receipt-mismatch' };
    }
    else if (last?.request.source === cancel) {
      const crossing = JSON.parse(state).crossing, request = last.request;
      let pending;
      try { pending = JSON.parse(request.evidence); } catch {}
      const priorArrival = pending && Number.isSafeInteger(pending.revision) && pending.revision >= 0 ?
        receipts.slice(0, pending.revision).findLast(row => row.request.source === finish) : null;
      const lastCrossingId = priorArrival?.request.attemptId ?? null;
      if (!pending || !validate({ player: pending.source, pending, lastCrossingId }) ||
          pending.id !== request.attemptId || request.actorId !== actorId ||
          request.sourceRevision !== 'pair:' + pair.id ||
          last.claim !== 'aw:cancelled:' + pending.id ||
          !verifiesPrior(snapshot.raw, request, pending.revision + 1) ||
          last.outcome !== encode({ action: 'retained-source', source: pending.source }) ||
          crossing?.pending !== null || crossing.lastCrossingId !== lastCrossingId ||
          !equal(crossing.player, pending.source))
        return { ok: false, reason: 'crossing-receipt-mismatch' };
    }
    return resolvePending(owner, { ok: true, revision, state });
  }
  async function resolvePending(owner, saved) {
    if (!saved.ok) return saved;
    const crossing = JSON.parse(saved.state).crossing;
    if (!crossing?.pending) return saved;
    const pending = crossing.pending;
    const result = await settle(owner, requestFor(saved.revision, cancel, pending.id, encode(pending)));
    return result.ok ? owner.read() : result;
  }
  return Object.freeze({ handles, validate, plan, verifiesPrior, use, recover });
}
