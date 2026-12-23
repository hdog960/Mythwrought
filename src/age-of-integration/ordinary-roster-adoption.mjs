import { isAetherwildsGatewayGenerator, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,
  WORLD_ASCENSION_DEEP_STAIR_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR } from '../environment-ground.mjs';
import { mobSaveKey } from '../mobs/live-game.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { createCanonicalRosterOwner } from './canonical-roster-owner.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { retireOriginalMobWriter } from './original-mob-writer-retirement.mjs';
import { hasLivestockFeedPending } from './livestock-feed-pending.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';

const source = 'mob:adopt-legacy-roster';
const claim = 'mob:legacy-roster-adopted';
const attemptId = 'ordinary-roster-adoption';
const actorId = 'ordinary-player';
const initialState = '{"roster":null}';
const fail = state => ({ ok: false, state });

function realmScope(world) {
  const seed = world?.seed;
  const profileId = world?.base?.generationProfile?.generator;
  if (!Number.isInteger(seed) || seed !== (seed | 0) ||
      (profileId !== WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR && profileId !== WORLD_ASCENSION_DEEP_STAIR_GENERATOR &&
        profileId !== WORLD_ASCENSION_LOWEST_STAIR_GENERATOR && !isAetherwildsGatewayGenerator(profileId))) return null;
  return { worldId: 'world:' + seed, profileId, generation: 'ordinary-roster-v1' };
}

function validState(raw) {
  const state = JSON.parse(raw);
  return state && Object.keys(state).length === 1 && (state.roster === null || typeof state.roster === 'string');
}

function openRealm(indexedDB, scope, current, commands = {}) {
  return openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: current() === true, writable: true }),
    canInitialize: commands.canInitialize ?? (() => false),
    initialState, validateState: validState, plan: commands.plan ?? (() => null), commitGuard: commands.commitGuard });
}

function readCommitted(snapshot, seed, storage) {
  if (!snapshot.ok) return snapshot.reason === 'missing-profile' ? { ok: true, roster: null } : fail(snapshot.reason);
  const { state, receipts } = JSON.parse(snapshot.raw);
  const { roster } = JSON.parse(state);
  if (snapshot.revision === 0 && roster === null) return { ok: true, roster: null };
  if (snapshot.revision !== 1 || typeof roster !== 'string') return fail('roster-receipt');
  try {
    const [receipt] = receipts;
    const { request } = receipt;
    const { checksum, payload } = JSON.parse(roster);
    const { engine } = JSON.parse(payload);
    const expected = JSON.stringify({ kind: 'legacy-roster-adopted', checksum, seed, next: engine.next });
    if (typeof payload !== 'string' || checksum !== saveFingerprint(payload) ||
        receipt.claim !== claim || request.actorId !== actorId || request.source !== source ||
        request.attemptId !== attemptId || request.expectedRevision !== 0 || request.evidence !== checksum ||
        receipt.outcome !== expected || engine.seed !== seed) return fail('roster-receipt');
    if (storage.getItem(mobSaveKey(seed)) !== roster) return fail('legacy-roster-changed');
    return { ok: true, revision: 1, roster, receipt };
  } catch {
    return fail('roster-receipt');
  }
}

export async function readOrdinaryCreatureRoster({ indexedDB, world, storage, isCurrent }) {
  const scope = realmScope(world);
  if (!scope) return fail('world-profile');
  if (typeof isCurrent !== 'function' || isCurrent() !== true) return fail('write-authority');
  const tx = await openRealm(indexedDB, scope, isCurrent);
  try {
    const snapshot = await tx.snapshot();
    return isCurrent() === true ? readCommitted(snapshot, world.seed, storage) : fail('write-authority');
  } finally {
    tx.close();
  }
}

// The embedding host keeps the native roster lease through retirement and the
// strict transaction. Only that host can continue into a read-only projection.
export async function adoptOrdinaryCreatureRoster({ indexedDB, world, storage, writer, isCurrent }) {
  const scope = realmScope(world);
  if (!scope) return fail('world-profile');
  if (typeof isCurrent !== 'function' || writer?.isCurrent() !== true || isCurrent() !== true) return fail('write-authority');
  // A pending livestock feed may already be debited. Its roster marker must land before the legacy writer retires.
  if (hasLivestockFeedPending(storage) || hasLivestockFeedPending(mountainV8Storage(storage))) return fail('livestock-feed-pending');
  const { seed } = world, { session } = writer;
  const revision = session.query.revision();
  const current = () => writer.isCurrent() === true && isCurrent() === true && revision === session.query.revision();
  let owner, retired, tx;
  try {
    tx = await openRealm(indexedDB, scope, current, {
      canInitialize: current,
      plan: (request, state) => owner?.migrationPlan(request, state) ?? null,
      commitGuard: (before, after, request) => owner?.guard(before, after, request) === true,
    });
    const existing = await tx.snapshot();
    const known = readCommitted(existing, seed, storage);
    if (!current() || !known.ok) return current() ? known : fail('write-authority');
    if (known.roster !== null) return fail('already-adopted');
    if (!existing.ok && !(await tx.initialize()).ok) return fail('initialization');
    retired = retireOriginalMobWriter({ session, storage, scope, seed,
      authorizeFlush: current, verifyOtherWriters: current });
    owner = createCanonicalRosterOwner({ world: session.query, scope, lease: current,
      verifyAllWriters: retired.verifyAllWriters, readLegacy: retired.readLegacy, verifyLegacy: retired.verifyLegacy });
    const facts = retired.facts();
    if (!facts) return fail('retirement-unverified');
    const request = { actorId, source, sourceRevision: String(revision), attemptId, expectedRevision: 0,
      evidence: JSON.parse(facts.primary).checksum };
    const committed = await tx.commit(request);
    if (!committed.ok) return fail(committed.reason);
    const recovered = await tx.recover(request);
    const after = readCommitted(await tx.snapshot(), seed, storage);
    if (!recovered.replayed || !after.ok || !retired.isCurrent() || after.roster !== facts.primary ||
        storage.getItem(facts.key + '.backup') !== facts.backup) return fail('receipt-unverified');
    return after;
  } finally {
    tx?.close();
    retired?.retire();
  }
}
