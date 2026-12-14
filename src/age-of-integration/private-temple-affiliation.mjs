import { canonicalReligionActions } from '../age-of-divinity/canonical-actions.mjs';
import { verifyReligionPendingHeadroom } from '../age-of-divinity/pending-headroom.mjs';
import { religionPendingPlans } from '../age-of-divinity/pending-plans.mjs';
import { religionSettlement } from '../age-of-divinity/settlement.mjs';
import { gameplayTransition } from './gameplay-transactions.mjs';

const reserveSource = 'divinity-reserve';
const actionSource = 'divinity';
const clearSource = 'divinity-clear';
const upgradeSource = 'divinity:initialize-affiliation';
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const actions = ['join', 'leave'];
const budget = Object.freeze({ receipts: 3, maxAdditionalChars: 32768 });

export function createPrivateTempleAffiliation({ scope, current, visit, covenant, religionScope, validateState, discoveryClaim,
  discoveryKey = 'willowchoir' }) {
  const { actorId } = scope;
  let committed, owner, gi, controller, busy = false;
  const verified = snapshot => current() && snapshot?.ok && snapshot.raw === committed?.raw && snapshot.revision === committed.revision;
  function exactDiscovery(snapshot) {
    if (!verified(snapshot)) return false;
    const receipt = JSON.parse(snapshot.raw).receipts.find(row => row.claim === discoveryClaim);
    return receipt?.request.actorId === actorId && receipt.request.source === 'divinity-discovery' &&
      JSON.parse(receipt.outcome).covenant === covenant;
  }
  const request = (source, attemptId, expectedRevision, sourceRevision, evidence) =>
    ({ actorId, source, attemptId, expectedRevision, sourceRevision, evidence });
  function observed(candidate) {
    const at = visit();
    if (!at || candidate.actorId !== actorId || candidate.sourceRevision !== 'terrain:' + at.sourceRevision) return null;
    try {
      const event = JSON.parse(candidate.evidence);
      return actions.includes(event.kind) && candidate.evidence === JSON.stringify({ kind: event.kind, visit: at }) ? event : null;
    } catch { return null; }
  }
  function maySwitch(raw, kind) {
    const { divinity, [discoveryKey]: discovery } = JSON.parse(raw);
    return discovery?.known && divinity.core.records.some(row => row.id === covenant) &&
      (kind === 'join' ? divinity.core.active === null : divinity.core.active === covenant);
  }
  function pendingFor(reservation) {
    const { expectedRevision, sourceRevision, evidence, attemptId } = reservation;
    return { scope, pendingRevision: expectedRevision + 1, action: JSON.parse(evidence).kind,
      request: request(actionSource, attemptId + ':action', expectedRevision + 1, sourceRevision, evidence) };
  }
  function clearFor(pending, snapshot) {
    return request(clearSource, pending.request.attemptId + ':clear', snapshot.revision,
      pending.request.sourceRevision, JSON.stringify(pending.request));
  }
  const ports = {
    scope, validateState, verifySnapshot: verified,
    get gi() { return gi; },
    async readSnapshot() { committed = await owner.snapshot(); return committed; },
    commit: value => owner.commit(value),
    prepareReservation(command, snapshot) {
      const at = visit();
      if (!at || !verified(snapshot) || !exactDiscovery(snapshot)) return null;
      const reservation = request(reserveSource, discoveryKey + ':' + snapshot.revision + ':' + command.kind,
        snapshot.revision, 'terrain:' + at.sourceRevision, JSON.stringify({ kind: command.kind, visit: at }));
      return { request: reservation, pending: pendingFor(reservation) };
    },
    verifyCommand: (command, prepared, snapshot) => verified(snapshot) &&
      observed(prepared.request)?.kind === command.kind && equal(prepared.pending, pendingFor(prepared.request)),
    resolveReservation: candidate => observed(candidate) ? pendingFor(candidate) : null,
    verifyReservation: (candidate, pending, raw) => equal(pending, pendingFor(candidate)) &&
      maySwitch(raw, pending.action) && observed(candidate) !== null,
    verifyHeadroom: (candidate, raw) => exactDiscovery(committed) &&
      verifyReligionPendingHeadroom(committed, candidate, raw, ports, gameplayTransition, budget),
    verifyReservedBudget: (limit, candidate) => equal(limit, budget) && candidate.evidence.length <= 1024,
    reservationClaim: candidate => candidate.attemptId,
    verifyReservationReceipt: (pending, row, snapshot) => verified(snapshot) &&
      equal(row.request, request(reserveSource, pending.request.attemptId.slice(0, -7),
        pending.pendingRevision - 1, pending.request.sourceRevision, pending.request.evidence)),
    verifyExecution: (candidate, pending, raw) => observed(candidate)?.kind === pending.action && maySwitch(raw, pending.action),
    settlementOwner: {
      validateState, applyEffect: () => null,
      resolve(candidate, raw) {
        const event = observed(candidate);
        if (!event || !maySwitch(raw, event.kind)) return null;
        return { kind: 'switch', scope: religionScope, actorId, expectedRevision: candidate.expectedRevision,
          claim: candidate.attemptId, tick: JSON.parse(raw).divinity.lastTick,
          pendingSettled: true, covenant: event.kind === 'join' ? covenant : null };
      },
    },
    verifyEffect: (pending, result, raw) => {
      const prior = JSON.parse(raw), after = JSON.parse(result.state);
      return equal(prior[discoveryKey], after[discoveryKey]) &&
        after.divinity.core.active === (pending.action === 'join' ? covenant : null) &&
        prior.divinity.core.records[0].devotion === after.divinity.core.records[0].devotion;
    },
    prepareClear: clearFor,
    verifyClearRequest: (candidate, pending, snapshot) => verified(snapshot) && equal(candidate, clearFor(pending, snapshot)),
    resolveClearSnapshot: () => committed,
    verifyCommitted: (pending, row, snapshot) => verified(snapshot) && equal(row.request, pending.request) &&
      row.claim === pending.request.attemptId,
    authorizeCancellation: (_candidate, _pending, snapshot) => verified(snapshot),
    verifyClear: (candidate, pending, _status, snapshot) => verified(snapshot) && equal(candidate, clearFor(pending, snapshot)),
    clearClaim: candidate => candidate.attemptId,
    verifyActionReceipt: (pending, row, snapshot) => ports.verifyCommitted(pending, row, snapshot),
    verifyClearReceipt: (pending, row, snapshot) => verified(snapshot) && equal(row.request, clearFor(pending, { revision: row.revision - 1 })),
    verifyAbsentReservation: (unresolved, snapshot) => verified(snapshot) && unresolved.reservation?.source === reserveSource &&
      snapshot.revision >= unresolved.reservation.expectedRevision &&
      JSON.parse(snapshot.raw).receipts.every(row => row.request.attemptId !== unresolved.reservation.attemptId),
  };
  const recognized = [reserveSource, actionSource, clearSource, upgradeSource];
  return Object.freeze({
    handles: source => recognized.includes(source),
    authorize: candidate => candidate.source === clearSource ? current() : observed(candidate) !== null,
    plan(candidate, raw) {
      switch (candidate.source) {
        case reserveSource: return religionPendingPlans.reserve(candidate, raw, ports);
        case actionSource: return religionPendingPlans.execute(candidate, raw, ports, religionSettlement);
        case clearSource: return religionPendingPlans.clear(candidate, raw, ports, gameplayTransition);
        case upgradeSource: {
          const state = JSON.parse(raw), at = observed(candidate);
          if (!at || candidate.attemptId !== upgradeSource || Object.hasOwn(state, 'divinityPending') ||
              !verified(committed) || !exactDiscovery(committed) || !maySwitch(raw, at.kind)) return null;
          return { claim: upgradeSource, state: JSON.stringify({ ...state, divinityPending: null }),
            outcome: JSON.stringify({ kind: 'divinity-affiliation-initialized' }) };
        }
        default: return null;
      }
    },
    connect(writer, host) {
      owner = writer;
      gi = host;
      controller = canonicalReligionActions.controller(ports, gameplayTransition);
    },
    async recover() { return controller.recover(); },
    async change(kind) {
      if (busy || !actions.includes(kind)) return { ok: false, reason: 'unavailable' };
      busy = true;
      try {
        const at = visit();
        if (!at) return { ok: false, reason: 'out-of-reach' };
        const snapshot = await ports.readSnapshot();
        if (!snapshot.ok || !exactDiscovery(snapshot)) return { ok: false, reason: 'discovery-required' };
        const raw = JSON.parse(snapshot.raw).state;
        const state = JSON.parse(raw);
        if (state.divinityPending) {
          return state.divinityPending.request.attemptId.startsWith(discoveryKey + ':')
            ? controller.recover() : { ok: false, reason: 'affiliation-pending' };
        }
        if (!maySwitch(raw, kind)) return { ok: false, reason: 'allegiance-current' };
        if (!Object.hasOwn(state, 'divinityPending')) {
          const upgraded = await owner.commit(request(upgradeSource, upgradeSource, snapshot.revision,
            'terrain:' + at.sourceRevision, JSON.stringify({ kind, visit: at })));
          if (!upgraded.ok) return upgraded;
        }
        const recovered = await controller.recover();
        if (!recovered.terminal || recovered.status !== 'idle') return recovered;
        return await controller.submit({ kind });
      } finally { busy = false; }
    },
  });
}
