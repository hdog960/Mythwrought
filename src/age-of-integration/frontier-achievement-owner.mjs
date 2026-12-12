import { frontierAchievements } from '../veilreach-expansion/frontier-achievements.mjs';
import { proposeFrontierAchievement } from '../veilreach-expansion/frontier-progress-achievements.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const actorId = 'player:veilreach';
const generation = 'adventure:frontier-achievements';
const achievementSource = 'adventure:achievement:claim';
const initial = '[]';
const sources = new Map([
  ['discovery:quest:frontier-survey-return-route', 'adventure:gleamstep-return-route'],
  ['discovery:quest:frontier-survey-needlewatch-level', 'adventure:needlewatch-level'],
]);
const definitions = frontierAchievements.filter(({ requires }) =>
  requires.length === 1 && requires[0].kind === 'quest-settled' && sources.has(requires[0].source));
const definitionById = new Map(definitions.map(definition => [definition.id, definition]));

export async function openFrontierAchievementOwner({ indexedDB, world, isCurrent, readQuestSettlement }) {
  const base = world.base ?? world;
  const profileId = base.generationProfile?.generator;
  if (!profileId || !base.celestialFrontierGate || !isCurrent()) return null;
  const scope = { worldId: 'world:' + base.seed, profileId, generation };
  const actorScope = { ...scope, actorId };
  const readContext = () => ({ ...actorScope, mode: 'survival', active: isCurrent(), writable: isCurrent() });

  function sourceReference(definition, receipt) {
    const questId = definition.requires[0].source, sourceGeneration = sources.get(questId);
    if (!receipt || receipt.scope?.worldId !== scope.worldId || receipt.scope.profileId !== profileId ||
        receipt.scope.actorId !== actorId || receipt.scope.generation !== sourceGeneration || receipt.questId !== questId ||
        receipt.claim !== questId + ':complete' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 2)
      return null;
    return { questId, sourceGeneration, revision: receipt.revision, claim: receipt.claim };
  }

  function proposal(definition) {
    const reference = sourceReference(definition, readQuestSettlement(definition.requires[0].source));
    if (!reference) return null;
    const witness = { id: reference.sourceGeneration + ':' + reference.revision, kind: 'quest-settled',
      sourceRef: reference.questId, scope: actorScope };
    const planned = proposeFrontierAchievement({ id: definition.id, scope: actorScope, receipts: [witness],
      alreadyClaimed: () => false, verifyReceipt: row => row === witness });
    return planned ? { ...reference, requirements: planned.requirements } : null;
  }

  function decodeState(raw) {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) && ids.length <= definitions.length && new Set(ids).size === ids.length &&
      ids.every(id => definitionById.has(id)) ? ids : null;
  }

  function matchesRequest(request, definition, reference, index) {
    return reference && request.actorId === actorId && request.source === achievementSource &&
      request.attemptId === definition.id && request.expectedRevision === index &&
      request.sourceRevision === reference.sourceGeneration + ':' + reference.revision &&
      request.evidence === JSON.stringify(reference);
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, readContext,
    canInitialize: isCurrent, initialState: initial, validateState: raw => Boolean(decodeState(raw)),
    plan(request, before) {
      const ids = decodeState(before), definition = definitionById.get(request.attemptId);
      if (!definition || ids.includes(definition.id)) return null;
      const reference = proposal(definition);
      if (!matchesRequest(request, definition, reference, ids.length)) return null;
      return { claim: definition.id, state: JSON.stringify([...ids, definition.id]), outcome: request.evidence };
    },
  });

  let awarded = new Map(), pending = false;
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const { state, receipts } = JSON.parse(snapshot.raw), ids = decodeState(state);
    if (!ids || receipts.length !== ids.length) return false;
    const recovered = new Map();
    for (const [index, receipt] of receipts.entries()) {
      const definition = definitionById.get(ids[index]);
      const saved = JSON.parse(receipt.outcome);
      const source = saved?.sourceGeneration, revision = saved?.revision;
      const questId = definition.requires[0].source;
      if (receipt.claim !== definition.id || receipt.revision !== index + 1 ||
          source !== sources.get(questId) || !Number.isSafeInteger(revision) || revision < 2 ||
          JSON.stringify(saved) !== JSON.stringify({ questId, sourceGeneration: source, revision,
            claim: questId + ':complete', requirements: [source + ':' + revision] }) ||
          !matchesRequest(receipt.request, definition, saved, index)) return false;
      recovered.set(definition.id, receipt.outcome);
    }
    awarded = recovered;
    return true;
  }

  try {
    const read = await owner.read();
    if (!read.ok && read.reason === 'missing-profile') await owner.initialize();
    if (!await refresh()) throw Error('Frontier achievements could not be recovered');
  } catch (error) {
    owner.close();
    throw error;
  }

  return Object.freeze({
    read() {
      if (!isCurrent()) return [];
      return definitions.filter(definition => awarded.has(definition.id) &&
        awarded.get(definition.id) === JSON.stringify(proposal(definition)));
    },
    advance() {
      if (pending || !isCurrent()) return null;
      for (const definition of definitions) {
        if (awarded.has(definition.id)) continue;
        const reference = proposal(definition);
        if (!reference) continue;
        const request = { actorId, source: achievementSource, attemptId: definition.id,
          expectedRevision: awarded.size, sourceRevision: reference.sourceGeneration + ':' + reference.revision,
          evidence: JSON.stringify(reference) };
        pending = true;
        return owner.commit(request).catch(() => owner.recover(request)).then(async result => {
          const loaded = await refresh();
          return loaded && result.ok && !result.replayed ? definition : null;
        }).finally(() => { pending = false; });
      }
      return null;
    },
    dispose: owner.close,
  });
}
