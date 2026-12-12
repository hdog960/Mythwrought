import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { frontierArenaActorId, frontierArenaSource } from './frontier-live-arena.mjs';
import { observeFrontierEncounterDefeat } from '../veilreach-expansion/frontier-encounters.mjs';

export const frontierEncounterGeneration = 'adventure:frontier-encounter-settlement';
const actorId = 'player:veilreach';
const action = 'frontier-encounter-defeated';
const text = JSON.stringify;
const empty = '[]';
const title = id => id.split(':').at(-1).split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

export async function openFrontierEncounterSettlement({ indexedDB, world, isCurrent, readDowned }) {
  const native = frontierArenaSource(world);
  if (!native || !isCurrent()) return null;
  const base = world.base ?? world;
  const scope = { worldId: 'world:' + base.seed, profileId: base.generationProfile.generator, generation: frontierEncounterGeneration };
  const actorScope = { ...scope, actorId };
  const source = native.source, sourceVersion = source.profile.sourceVersion;
  const plans = new Map(native.plans.map(plan => [plan.proposal.id, plan]));
  let cleared = [], receipts = [], pending = null, disposed = false;
  const available = () => !disposed && isCurrent();
  function encode(id) {
    const plan = plans.get(id);
    return plan ? { encounter: id, actorId: frontierArenaActorId(source.profile, id),
      point: plan.anchor, artifact: plan.proposal.reward, sourceVersion } : null;
  }
  function observed() {
    const downed = available() && readDowned();
    const plan = plans.get(downed?.encounter);
    const confirmed = observeFrontierEncounterDefeat({ plan, source, receipt: downed, verifyDefeat: (row, mounted) =>
      row === downed && row.actorId === frontierArenaActorId(source.profile, mounted.proposal.id) &&
      text(row.point) === text(mounted.anchor) });
    return confirmed ? encode(confirmed.encounter) : null;
  }
  function decode(raw) {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) && ids.length <= plans.size && new Set(ids).size === ids.length &&
      ids.every(id => plans.has(id)) ? ids : null;
  }
  function requestFor(proof, index) {
    return { actorId, source: action, sourceRevision: sourceVersion, attemptId: proof.encounter,
      expectedRevision: index, evidence: text(proof) };
  }
  function isLive(request) {
    return pending && available() && text(request) === text(requestFor(pending, cleared.length)) &&
      text(observed()) === text(pending);
  }
  const transactions = await openGameplayTransactions({ indexedDB, scope, initialState: empty, canInitialize: available,
    readContext: () => ({ ...actorScope, mode: 'survival', active: available(), writable: available() }),
    validateState: raw => Boolean(decode(raw)),
    commitGuard: (_prior, _next, request) => Boolean(isLive(request)),
    plan(request, before) {
      const ids = decode(before);
      if (!ids || ids.includes(request.attemptId) || !isLive(request)) return null;
      return { claim: request.attemptId, state: text([...ids, request.attemptId]), outcome: request.evidence };
    },
  });
  async function refresh() {
    const snapshot = await transactions.snapshot();
    if (!snapshot.ok || !available()) return false;
    const saved = JSON.parse(snapshot.raw), ids = decode(saved.state);
    if (!ids || ids.length !== saved.receipts.length) return false;
    const verified = [];
    for (const [index, entry] of saved.receipts.entries()) {
      const proof = encode(ids[index]);
      if (!proof || entry.claim !== proof.encounter || entry.revision !== index + 1 || entry.outcome !== text(proof) ||
          text(entry.request) !== text(requestFor(proof, index))) return false;
      verified.push(Object.freeze({ ...proof, source: proof.encounter, revision: entry.revision, kind: action }));
    }
    cleared = ids;
    receipts = verified;
    return true;
  }
  try {
    const loaded = await transactions.read();
    if (!loaded.ok && loaded.reason === 'missing-profile') await transactions.initialize();
    if (!await refresh()) throw Error('Frontier encounter rewards could not be recovered');
  } catch (error) {
    transactions.close();
    throw error;
  }
  return Object.freeze({
    readCleared: () => available() ? [...cleared] : null,
    readEvidence: () => available() ? { scope: actorScope, sourceVersion, receipts: [...receipts] } : null,
    readLore: () => ({ name: 'Frontier relics', entries: receipts.map(({ encounter, artifact }) =>
      ({ name: title(artifact), text: 'Recovered after defeating ' + plans.get(encounter).proposal.name + '.' })) }),
    collectible: () => !pending && Boolean(observed()),
    async collect() {
      if (pending) return null;
      const proof = observed();
      if (!proof || cleared.includes(proof.encounter)) return null;
      pending = proof;
      const request = requestFor(proof, cleared.length);
      try {
        const committed = await transactions.commit(request).catch(() => null);
        const result = committed?.ok ? committed : await transactions.recover(request);
        return await refresh() && result.ok ? title(proof.artifact) : null;
      } finally { pending = null; }
    },
    dispose() { disposed = true; transactions.close(); },
  });
}
