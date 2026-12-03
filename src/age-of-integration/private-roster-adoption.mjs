import { createCanonicalRosterOwner } from './canonical-roster-owner.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { retireOriginalMobWriter } from './original-mob-writer-retirement.mjs';

const actorId = 'civ-builder';
const adoptionSource = 'mob:adopt-legacy-roster';
const fail = state => ({ ok: false, state });

export function validPrivateCivilizationState(raw) {
  try {
    const state = JSON.parse(raw), keys = Object.keys(state);
    return keys.every(key => key === 'settlement' || key === 'roster') &&
      typeof state.settlement === 'string' && /^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(state.settlement) &&
      (state.roster === undefined || state.roster === null || typeof state.roster === 'string');
  } catch {
    return false;
  }
}

function rosterField(raw) {
  const state = JSON.parse(raw);
  return Object.hasOwn(state, 'roster') ? raw : JSON.stringify({ ...state, roster: null });
}

export async function readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent }) {
  if (!isCurrent()) return fail('write-authority');
  const owner = await openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: raw => raw === '{}' || validPrivateCivilizationState(raw),
    plan: () => null,
  });
  try {
    const snapshot = await owner.snapshot();
    if (!isCurrent()) return fail('write-authority');
    if (!snapshot.ok) return snapshot.reason === 'missing-profile' ? { ok: true } : fail('current-aggregate');
    const { state: raw, receipts } = JSON.parse(snapshot.raw);
    const { roster } = JSON.parse(raw);
    const adoption = receipts.find(entry => entry.claim === 'mob:legacy-roster-adopted');
    if (roster == null && !adoption) return { ok: true };
    try {
      const outcome = JSON.parse(adoption.outcome), source = JSON.parse(roster);
      if (adoption.request.source === adoptionSource && adoption.request.evidence === source.checksum &&
          adoption.revision === adoption.request.expectedRevision + 1 && outcome.kind === 'legacy-roster-adopted' &&
          outcome.checksum === source.checksum && outcome.seed === seed && JSON.parse(source.payload).engine.seed === seed)
        return { ok: true, roster };
    } catch { /* A malformed aggregate cannot authorize an original writer. */ }
    return fail('roster-receipt');
  } finally {
    owner.close();
  }
}

// The caller already holds the private host lease and owns the only legacy
// session. This adapter adopts a roster into that world's existing UNI aggregate.
export async function adoptPrivateCreatureRoster({ indexedDB, scope, seed, session, storage, isCurrent } = {}) {
  if (typeof isCurrent !== 'function' || isCurrent() !== true) return fail('write-authority');
  let owner, retired, tx;
  try {
    tx = await openGameplayTransactions({ indexedDB, scope,
      readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent() === true, writable: true }),
      canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
      plan: (request, raw) => owner?.migrationPlan(request, rosterField(raw)) ?? null,
      commitGuard: (before, after, request) => {
        if (!owner || request?.source !== adoptionSource) return false;
        const previous = JSON.parse(before);
        return owner.guard(JSON.stringify({ ...previous, state: rosterField(previous.state) }), after, request);
      },
    });
    const snapshot = await tx.snapshot();
    if (!snapshot.ok || isCurrent() !== true) return fail('current-aggregate');
    const previous = JSON.parse(snapshot.raw), state = JSON.parse(previous.state);
    if (state.roster !== undefined && state.roster !== null) return fail('already-adopted');
    const placement = previous.receipts.find(receipt => receipt.claim === state.settlement &&
      receipt.request?.source === 'civ:placement' && receipt.request.evidence === receipt.outcome);
    const reference = placement ? JSON.parse(placement.outcome) : null;
    if (reference?.seed !== seed || reference?.generator !== scope.profileId || reference.site !== state.settlement)
      return fail('placement-receipt');

    const worldQuery = session.query, revision = worldQuery.revision();
    const currentWorld = () => isCurrent() === true && worldQuery.revision() === revision;
    retired = retireOriginalMobWriter({ session, storage, scope, seed,
      authorizeFlush: currentWorld, verifyOtherWriters: currentWorld });
    owner = createCanonicalRosterOwner({ world: worldQuery, scope, lease: currentWorld,
      verifyAllWriters: retired.verifyAllWriters, readLegacy: retired.readLegacy, verifyLegacy: retired.verifyLegacy });
    const facts = retired.facts();
    if (!facts) return fail('retirement-unverified');
    const request = { actorId, source: adoptionSource, sourceRevision: String(revision),
      attemptId: 'civ-private-roster-adoption', expectedRevision: snapshot.revision,
      evidence: JSON.parse(facts.primary).checksum };
    const committed = await tx.commit(request);
    if (!committed.ok) return fail(committed.reason);
    const recovered = await tx.recover(request);
    const after = await tx.read();
    if (!recovered.ok || !recovered.replayed || !after.ok || !retired.isCurrent() ||
        owner.readRoster(after.state) !== facts.primary || JSON.parse(after.state).settlement !== state.settlement)
      return fail('receipt-unverified');
    return { ok: true, revision: after.revision, receipt: recovered.receipt };
  } finally {
    tx?.close();
    retired?.retire();
  }
}
