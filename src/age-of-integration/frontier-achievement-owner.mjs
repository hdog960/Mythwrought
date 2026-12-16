import { frontierAchievementLedger, frontierAchievementOperation, frontierAchievementSource as achievementSource }
  from '../duplicative-rpg/receipts.mjs';
import { frontierAchievements } from '../veilreach-expansion/frontier-achievements.mjs';
import { frontierProgressAchievements, proposeFrontierAchievement } from '../veilreach-expansion/frontier-progress-achievements.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateCivilizationActor } from './private-inventory-ports.mjs';
import { frontierRouteAwards, frontierRouteGeneration } from './frontier-route-owner.mjs';
import { frontierLandmarkGeneration, isFrontierLandmarkAward } from './frontier-landmark-owner.mjs';
import { frontierFaunaGeneration, isFrontierFaunaAward } from './frontier-fauna-observation.mjs';
import { frontierScenarioGeneration } from './frontier-timed-scenario.mjs';
import { frontierScenarioProfiles } from '../veilreach-expansion/frontier-scenario-profiles.mjs';
import { frontierEncounterGeneration } from './frontier-encounter-settlement.mjs';
import { frontierEncounterProfiles } from '../veilreach-expansion/frontier-encounter-profiles.mjs';

const actorId = 'player:veilreach';
const generation = 'adventure:frontier-achievements';
const initial = '[]';
const gatheringGeneration = 'frontier-survival-v1';
const mineralAward = 'veilreach:achievement:weathered-seams';
const treeAward = 'veilreach:achievement:green-return';
const treeGeneration = 'frontier-tree-renewal';
const dungeonActor = 'player:forgotten-depths';
const trapAward = 'veilreach:achievement:quiet-sill-and-warning';
const questSources = new Map([
  ['discovery:quest:frontier-survey-return-route', 'adventure:gleamstep-return-route'],
  ['discovery:quest:frontier-survey-needlewatch-level', 'adventure:needlewatch-level'],
  ['discovery:quest:frontier-expedition-carry-the-sounding', 'adventure:cloudwell-soundings'],
  ['discovery:quest:frontier-expedition-ledger-by-basin', 'adventure:lantern-ledger'],
  ['discovery:quest:frontier-expedition-trace-on-surface', 'adventure:cradle-safe-line'],
  ['discovery:quest:frontier-expedition-last-sill', 'adventure:keel-trim-ledger'],
  ['discovery:quest:frontier-expedition-pair-of-readings', 'adventure:gleamstep-two-readings'],
]);
const gatheringKinds = new Set(['native-mineral-recovered', 'frontier-mineral-acquired', 'frontier-plant-harvest-verified',
  'frontier-ancient-recovered', 'frontier-organic-recovered', 'frontier-atmosphere-collected', 'artifice-crafted']);
const dungeonKinds = ['dungeon-puzzle-inspected-verified', 'dungeon-reward-inspected-verified'];
const isDungeonAward = ({ requires }) => requires.length === dungeonKinds.length &&
  requires.every(({ kind }, index) => kind === dungeonKinds[index]);
const scenarioSources = new Set(frontierScenarioProfiles.map(({ scenario }) => scenario.id));
const isScenarioAward = ({ requires }) => requires.length === 1 &&
  requires[0].kind === 'frontier-scenario-completed' && scenarioSources.has(requires[0].source);
const encounterSources = new Set(frontierEncounterProfiles.flatMap(({ encounters }) => encounters ?? []));
const isEncounterAward = ({ requires }) => requires.length === 2 &&
  requires.every(({ kind, source }) => kind === 'frontier-encounter-defeated' && encounterSources.has(source));
const gatheringAwards = new Map([...frontierAchievements, ...frontierProgressAchievements]
  .filter(({ requires }) => requires.every(({ kind }) => gatheringKinds.has(kind)))
  .map(({ id }) => [id, id === mineralAward ? 'minerals' : 'resources']));
const definitions = [...frontierAchievements, ...frontierProgressAchievements]
  .filter(definition => definition.id === treeAward || definition.id === trapAward || gatheringAwards.has(definition.id) ||
    questSources.has(definition.requires[0].source) || isDungeonAward(definition) || frontierRouteAwards.has(definition.id) ||
    isFrontierLandmarkAward(definition.id) || isFrontierFaunaAward(definition.id) || isScenarioAward(definition) ||
    isEncounterAward(definition));
const definitionById = new Map(definitions.map(definition => [definition.id, definition]));
const lifetimeQuestAwards = frontierAchievements.filter(({ requires }) => requires[0].kind === 'quest-settled');
const lifetimeQuestAwardById = new Map(lifetimeQuestAwards.map(definition => [definition.id, definition]));

function gatheringReference(definition, field, rows) {
  if (!Array.isArray(rows)) return null;
  const recovered = definition.requires.map(({ source }) => rows.find(row => row?.resourceId === source));
  for (const [index, row] of recovered.entries()) {
    if (!Number.isSafeInteger(row?.revision) || row.revision < 1 || typeof row.claim !== 'string') return null;
    if (definition.requires[index].kind === 'artifice-crafted') {
      if (!/^craft:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(row.claim) ||
          recovered.slice(index + 1).some(later => !(later?.revision > row.revision))) return null;
      continue;
    }
    const prefix = row.resourceId.replace(/^veilreach:(?:flora|resource):/, '') + ':';
    if (!row.claim.startsWith(prefix) || !/^-?[0-9]+:-?[0-9]+:-?[0-9]+:1$/.test(row.claim.slice(prefix.length))) return null;
  }
  if (new Set(recovered.map(row => row.revision)).size !== recovered.length) return null;
  const selected = recovered.map(({ resourceId, revision, claim }) => ({ resourceId, revision, claim }));
  return { sourceGeneration: gatheringGeneration, [field]: selected,
    requirements: selected.map(row => gatheringGeneration + ':' + row.revision) };
}

function sourceRevision(reference) {
  const gathered = reference.minerals ?? reference.resources;
  if (reference.encounters) return reference.sourceGeneration + ':' + reference.encounters.map(row => row.revision).join('.');
  if (reference.fauna) return reference.sourceGeneration + ':' + reference.fauna.map(row => row.revision).join('.');
  if (reference.landmarks) return reference.sourceGeneration + ':' + reference.landmarks.map(row => row.revision).join('.');
  if (reference.routes) return reference.sourceGeneration + ':' + reference.routes.map(row => row.revision).join('.');
  if (reference.trees) return reference.sourceGeneration + ':' + reference.trees.map(row => row.renewedAt).join('.');
  if (reference.warning) return reference.sourceGeneration + ':' + reference.warning.revision + '.' + reference.puzzle.revision;
  if (reference.dungeonId) return reference.sourceGeneration + ':' + reference.puzzle.revision + '.' + reference.reward.revision;
  return reference.sourceGeneration + ':' + (gathered ? gathered.map(row => row.revision).join('.') : reference.revision);
}

export async function openFrontierAchievementOwner({ indexedDB, world, isCurrent, readQuestSettlement, readResources,
  readDungeonSettlement, readRoutes, readLandmarks, readFauna, readScenario, readEncounters, temporalCapture }) {
  const base = world.base ?? world;
  const profileId = base.generationProfile?.generator;
  if (!profileId || !base.celestialFrontierGate || !isCurrent()) return null;
  const activeDefinitions = temporalCapture ? lifetimeQuestAwards : definitions;
  const activeById = temporalCapture ? lifetimeQuestAwardById : definitionById;
  const scope = { worldId: 'world:' + base.seed, profileId, generation };
  const actorScope = { ...scope, actorId };
  const readContext = () => ({ ...actorScope, mode: 'survival', active: isCurrent(), writable: isCurrent() });

  function questReference(definition, receipt) {
    const questId = definition.requires[0].source, sourceGeneration = questSources.get(questId);
    if (!receipt || receipt.scope?.worldId !== scope.worldId || receipt.scope.profileId !== profileId ||
        receipt.scope.actorId !== actorId || receipt.scope.generation !== sourceGeneration || receipt.questId !== questId ||
        receipt.claim !== questId + ':complete' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 2)
      return null;
    return { questId, sourceGeneration, revision: receipt.revision, claim: receipt.claim,
      requirements: [sourceGeneration + ':' + receipt.revision] };
  }

  function treeReference(definition, sourceVersion, rows) {
    if (!sourceVersion || !Array.isArray(rows)) return null;
    const selected = definition.requires.map(({ source }) => rows.find(row => row?.id === source));
    if (selected.some(row => row?.sourceVersion !== sourceVersion || !base.validFrontierTreeRenewal?.(row))) return null;
    const trees = selected.map(({ id, root, sourceVersion, harvestedAt, renewedAt }) =>
      ({ id, root, sourceVersion, harvestedAt, renewedAt }));
    return { sourceGeneration: treeGeneration, sourceVersion, trees,
      requirements: trees.map(({ id }) => treeGeneration + ':' + id) };
  }

  function routeReference(definition, sourceVersion, rows) {
    if (!sourceVersion || sourceVersion !== base.upperSourceProfile?.sourceVersion || !Array.isArray(rows)) return null;
    const selected = definition.requires.map(({ kind, source }) =>
      rows.find(row => row?.kind === kind && row.source === source));
    if (selected.some(row => !Number.isSafeInteger(row?.revision) || row.revision < 1) ||
        new Set(selected.map(row => row.revision)).size !== selected.length) return null;
    if (definition.id === 'veilreach:achievement:lockwater-pair' &&
        selected.some((row, index) => index > 0 && row.revision <= selected[index - 1].revision)) return null;
    const routes = selected.map(({ kind, source, revision }) => ({ kind, source, revision }));
    return { sourceGeneration: frontierRouteGeneration, sourceVersion, routes,
      requirements: routes.map(row => frontierRouteGeneration + ':' + row.revision) };
  }

  const isSpan = kind => kind === 'frontier-route-segment-completed';
  const expectedSource = kind => isSpan(kind) ? frontierRouteGeneration : frontierLandmarkGeneration;
  const scopedRecords = (evidence, generation) => {
    const source = evidence?.scope;
    return source?.worldId === scope.worldId && source.profileId === profileId && source.actorId === actorId &&
      source.generation === generation && evidence.sourceVersion === base.upperSourceProfile?.sourceVersion &&
      Array.isArray(evidence.receipts) ? evidence.receipts.map(row => ({ ...row, generation })) : [];
  };
  function landmarkReference(definition, sourceVersion, rows) {
    if (!sourceVersion || sourceVersion !== base.upperSourceProfile?.sourceVersion || !Array.isArray(rows)) return null;
    const selected = definition.requires.map(({ kind, source }) =>
      rows.find(row => row?.kind === kind && row.source === source && row.generation === expectedSource(kind)));
    if (selected.some(row => !Number.isSafeInteger(row?.revision) || row.revision < 1)) return null;
    const landmarks = selected.map(({ kind, source, revision, generation }) => ({ kind, source, revision, generation }));
    const requirements = landmarks.map(row => row.generation + ':' + row.revision);
    if (new Set(requirements).size !== landmarks.length) return null;
    return { sourceGeneration: frontierLandmarkGeneration, sourceVersion, landmarks, requirements };
  }

  function faunaReference(definition, sourceVersion, rows) {
    if (!sourceVersion || sourceVersion !== base.upperSourceProfile?.sourceVersion || !Array.isArray(rows)) return null;
    const selected = definition.requires.map(({ source }) => rows.find(row => row?.source === source));
    if (selected.some(row => !Number.isSafeInteger(row?.revision) || row.revision < 1) ||
        new Set(selected.map(row => row.revision)).size !== selected.length) return null;
    const fauna = selected.map(({ source, revision }) => ({ source, revision }));
    return { sourceGeneration: frontierFaunaGeneration, sourceVersion, fauna,
      requirements: fauna.map(row => frontierFaunaGeneration + ':' + row.revision) };
  }

  function scenarioReference(definition, evidence) {
    const { source, sourceVersion, revision } = evidence ?? {};
    if (source !== definition.requires[0].source || !sourceVersion ||
        sourceVersion !== base.upperSourceProfile?.sourceVersion || !Number.isSafeInteger(revision) || revision < 2)
      return null;
    return { sourceGeneration: frontierScenarioGeneration, sourceVersion, source, revision,
      requirements: [frontierScenarioGeneration + ':' + revision] };
  }

  function encounterReference(definition, sourceVersion, rows) {
    if (!sourceVersion || sourceVersion !== base.upperSourceProfile?.sourceVersion || !Array.isArray(rows)) return null;
    const selected = definition.requires.map(({ source, kind }) => rows.find(row => row?.source === source && row.kind === kind));
    if (selected.some(row => !Number.isSafeInteger(row?.revision) || row.revision < 1) ||
        new Set(selected.map(row => row.revision)).size !== selected.length) return null;
    const encounters = selected.map(({ source, kind, revision }) => ({ source, kind, revision }));
    return { sourceGeneration: frontierEncounterGeneration, sourceVersion, encounters,
      requirements: encounters.map(row => frontierEncounterGeneration + ':' + row.revision) };
  }

  function dungeonReference(definition, sourceGeneration, dungeonId, puzzle, reward) {
    const plan = base.celestialFrontierDungeon;
    const [puzzleNeed, rewardNeed] = definition.requires;
    if (!plan || sourceGeneration !== base.upperSourceProfile?.sourceVersion || dungeonId !== plan.id ||
        puzzleNeed.source !== plan.puzzle.id || rewardNeed.source !== plan.reward.item ||
        !Number.isSafeInteger(puzzle?.revision) || puzzle.revision < 1 ||
        puzzle.claim !== plan.puzzle.id + '/' + puzzle.revision ||
        !Number.isSafeInteger(reward?.revision) || reward.revision <= puzzle.revision + 1 ||
        reward.claim !== plan.id + ':' + plan.reward.room) return null;
    return { sourceGeneration, dungeonId, puzzle: { revision: puzzle.revision, claim: puzzle.claim },
      reward: { revision: reward.revision, claim: reward.claim },
      requirements: [puzzle, reward].map(row => sourceGeneration + ':' + row.revision) };
  }

  function trapReference(definition, sourceGeneration, dungeonId, puzzle, warning) {
    const plan = base.celestialFrontierDungeon;
    const [warningNeed, puzzleNeed] = definition.requires;
    if (plan?.id !== 'veilreach:cradle-refuge' || dungeonId !== plan.id ||
        sourceGeneration !== base.upperSourceProfile?.sourceVersion ||
        warningNeed.source !== plan.trap.id || puzzleNeed.source !== plan.puzzle.id ||
        warning?.claim !== plan.trap.id || !Number.isSafeInteger(warning.revision) || warning.revision < 1 ||
        !Number.isSafeInteger(puzzle?.revision) || puzzle.revision < 1 || puzzle.revision === warning.revision) return null;
    const puzzleStep = puzzle.revision - Number(warning.revision < puzzle.revision);
    if (puzzleStep < 1 || puzzle.claim !== plan.puzzle.id + '/' + puzzleStep) return null;
    return { sourceGeneration, dungeonId, warning: { revision: warning.revision, claim: warning.claim },
      puzzle: { revision: puzzle.revision, claim: puzzle.claim },
      requirements: [warning, puzzle].map(row => sourceGeneration + ':' + row.revision) };
  }

  function proposal(definition) {
    const source = definition.requires[0].source;
    const field = gatheringAwards.get(definition.id);
    let reference;
    if (field) {
      const evidence = readResources?.(), ownerScope = evidence?.scope;
      if (ownerScope?.worldId !== scope.worldId || ownerScope.profileId !== scope.profileId ||
          ownerScope.generation !== gatheringGeneration || ownerScope.actorId !== privateCivilizationActor) return null;
      reference = gatheringReference(definition, field, evidence.events);
    } else if (definition.id === treeAward) {
      const evidence = base.frontierTreeRenewalEvidence?.();
      reference = treeReference(definition, evidence?.sourceVersion, evidence?.renewals);
    } else if (frontierRouteAwards.has(definition.id)) {
      const evidence = readRoutes?.(), ownerScope = evidence?.scope;
      if (ownerScope?.worldId !== scope.worldId || ownerScope.profileId !== profileId ||
          ownerScope.generation !== frontierRouteGeneration || ownerScope.actorId !== actorId) return null;
      reference = routeReference(definition, evidence.sourceVersion, evidence.receipts);
    } else if (isFrontierLandmarkAward(definition.id)) {
      const landmarks = readLandmarks?.();
      reference = landmarkReference(definition, landmarks?.sourceVersion, [
        ...scopedRecords(landmarks, frontierLandmarkGeneration),
        ...scopedRecords(readRoutes?.(), frontierRouteGeneration),
      ]);
    } else if (isFrontierFaunaAward(definition.id)) {
      const sightings = readFauna?.();
      reference = faunaReference(definition, sightings?.sourceVersion, scopedRecords(sightings, frontierFaunaGeneration));
    } else if (isScenarioAward(definition)) {
      const evidence = readScenario?.(), ownerScope = evidence?.scope;
      if (ownerScope?.worldId !== scope.worldId || ownerScope.profileId !== profileId ||
          ownerScope.generation !== frontierScenarioGeneration || ownerScope.actorId !== actorId) return null;
      reference = scenarioReference(definition, evidence);
    } else if (isEncounterAward(definition)) {
      const evidence = readEncounters?.();
      reference = encounterReference(definition, evidence?.sourceVersion, scopedRecords(evidence, frontierEncounterGeneration));
    } else if (definition.id === trapAward || isDungeonAward(definition)) {
      const evidence = readDungeonSettlement?.(), ownerScope = evidence?.scope;
      if (ownerScope?.worldId !== scope.worldId || ownerScope.profileId !== profileId || ownerScope.actorId !== dungeonActor)
        return null;
      reference = definition.id === trapAward ?
        trapReference(definition, ownerScope.generation, evidence.dungeonId, evidence.puzzle, evidence.warning) :
        dungeonReference(definition, ownerScope.generation, evidence.dungeonId, evidence.puzzle, evidence.reward);
    } else {
      reference = questReference(definition, readQuestSettlement?.(source));
    }
    if (!reference) return null;
    const witnesses = definition.requires.map(({ kind, source: sourceRef }, index) =>
      ({ id: reference.requirements[index], kind, sourceRef, scope: actorScope }));
    const planned = proposeFrontierAchievement({ id: definition.id, scope: actorScope, receipts: witnesses,
      alreadyClaimed: () => false, verifyReceipt: row => witnesses.includes(row) });
    return planned ? reference : null;
  }

  function decodeState(raw) {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) && ids.length <= activeDefinitions.length && new Set(ids).size === ids.length &&
      ids.every(id => activeById.has(id)) ? ids : null;
  }

  function matchesRequest(request, definition, reference, index) {
    return reference && request.actorId === actorId && request.source === achievementSource &&
      request.attemptId === definition.id && request.expectedRevision === index &&
      request.sourceRevision === sourceRevision(reference) &&
      request.evidence === JSON.stringify(reference);
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, readContext,
    canInitialize: () => isCurrent() && (!temporalCapture || temporalCapture.session.canonicalRevision(frontierAchievementLedger) === 0),
    initialState: initial, validateState: raw => Boolean(decodeState(raw)),
    plan(request, before) {
      const ids = decodeState(before), definition = activeById.get(request.attemptId);
      if (!definition || ids.includes(definition.id)) return null;
      const reference = proposal(definition);
      if (!matchesRequest(request, definition, reference, ids.length)) return null;
      return { claim: definition.id, state: JSON.stringify([...ids, definition.id]), outcome: request.evidence };
    },
  });

  const temporalAchievement = temporalCapture && {
    owner, ledger: frontierAchievementLedger,
    map(evidence, receipt, ownerState) {
      const ids = decodeState(ownerState);
      if (ids?.at(-1) !== receipt.claim) throw Error('Frontier achievement differs from the accepted owner state');
      return { domain: 'quest', operation: frontierAchievementOperation, outcome: { achievementId: receipt.claim, evidence } };
    },
  };
  let awarded = new Map(), pending = false;
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const { state, receipts } = JSON.parse(snapshot.raw), ids = decodeState(state);
    if (!ids || receipts.length !== ids.length ||
        temporalAchievement && temporalCapture.session.canonicalRevision(frontierAchievementLedger) !== receipts.length) return false;
    const recovered = new Map();
    for (const [index, receipt] of receipts.entries()) {
      const definition = definitionById.get(ids[index]);
      const saved = JSON.parse(receipt.outcome);
      const field = gatheringAwards.get(definition.id);
      const canonical = field ? gatheringReference(definition, field, saved?.[field]) :
        definition.id === treeAward ? treeReference(definition, saved?.sourceVersion, saved?.trees) :
          frontierRouteAwards.has(definition.id) ? routeReference(definition, saved?.sourceVersion, saved?.routes) :
          isFrontierLandmarkAward(definition.id) ? landmarkReference(definition, saved?.sourceVersion, saved?.landmarks) :
          isFrontierFaunaAward(definition.id) ? faunaReference(definition, saved?.sourceVersion, saved?.fauna) :
          isScenarioAward(definition) ? scenarioReference(definition, saved) :
          isEncounterAward(definition) ? encounterReference(definition, saved?.sourceVersion, saved?.encounters) :
          definition.id === trapAward ? trapReference(definition, saved?.sourceGeneration, saved?.dungeonId, saved?.puzzle, saved?.warning) :
          isDungeonAward(definition) ? dungeonReference(definition, saved?.sourceGeneration, saved?.dungeonId, saved?.puzzle, saved?.reward) :
          questReference(definition, { ...saved, scope: { ...actorScope, generation: saved?.sourceGeneration } });
      if (receipt.claim !== definition.id || receipt.revision !== index + 1 ||
          JSON.stringify(saved) !== JSON.stringify(canonical) ||
          !matchesRequest(receipt.request, definition, canonical, index)) return false;
      recovered.set(definition.id, receipt.outcome);
    }
    awarded = recovered;
    return true;
  }

  try {
    const read = await owner.read();
    if (!read.ok && read.reason === 'missing-profile') await owner.initialize();
    if (temporalAchievement) await temporalCapture.recoverOwner(temporalAchievement);
    if (!await refresh()) throw Error('Frontier achievements could not be recovered');
  } catch (error) {
    owner.close();
    throw error;
  }

  return Object.freeze({
    read() {
      if (!isCurrent()) return [];
      return activeDefinitions.filter(definition => awarded.has(definition.id) &&
        awarded.get(definition.id) === JSON.stringify(proposal(definition)));
    },
    advance() {
      if (pending || !isCurrent() || temporalCapture?.inputBlocked) return null;
      for (const definition of activeDefinitions) {
        if (awarded.has(definition.id)) continue;
        const reference = proposal(definition);
        if (!reference) continue;
        const request = { actorId, source: achievementSource, attemptId: definition.id,
          expectedRevision: awarded.size, sourceRevision: sourceRevision(reference),
          evidence: JSON.stringify(reference) };
        pending = true;
        const commit = temporalAchievement ? temporalCapture.commitOwner(temporalAchievement, request) :
          owner.commit(request).catch(() => owner.recover(request));
        return commit.then(async result => {
          const loaded = await refresh();
          return loaded && result.ok && !result.replayed ? definition : null;
        }).finally(() => { pending = false; });
      }
      return null;
    },
    dispose: owner.close,
  });
}
