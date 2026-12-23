import { dungeonExplorationCatalog, observeDungeonRoom } from '../age-of-discovery/dungeon-exploration.mjs';
import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { compileDiscovery } from '../forgotten-depths/discovery.mjs';
import { assessCamp, campSites } from '../forgotten-depths/camps.mjs';
import { STATE_FIELDS, validateDungeonState } from '../forgotten-depths/state.mjs';
import { advanceWalkway, breakawayIntent, initialWalkway } from '../forgotten-depths/structural-traps.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../voxel.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { createForgottenDepthsKeyOwner } from './forgotten-depths-key-owner.mjs';
import { createForgottenDepthsPuzzleOwner } from './forgotten-depths-puzzle-owner.mjs';
import { createForgottenDepthsSecretOwner } from './forgotten-depths-secret-owner.mjs';
import { createForgottenDepthsTraps } from './forgotten-depths-traps.mjs';
import { createForgottenDepthsRetractions } from './forgotten-depths-retractions.mjs';
import { createForgottenDepthsFloods } from './forgotten-depths-floods.mjs';
import { createForgottenDepthsPlatforms } from './forgotten-depths-platforms.mjs';
import { createForgottenDepthsGravity } from './forgotten-depths-gravity.mjs';
import { createForgottenDepthsAmbushDoors } from './forgotten-depths-ambush-doors.mjs';
import { createForgottenDepthsBridgeMimics } from './forgotten-depths-bridge-mimics.mjs';
import { createForgottenDepthsMimicChests } from './forgotten-depths-mimic-chests.mjs';
import { createForgottenDepthsDefeats } from './forgotten-depths-defeats.mjs';
import { createForgottenDepthsRewardSites } from './forgotten-depths-rewards.mjs';
import { createForgottenDepthsEquipment } from './forgotten-depths-equipment.mjs';
import { MIMIC_BRIDGE_COLLAPSE_KIND, readCommittedWalkwayCollapses, WALKWAY_COLLAPSE_KIND,
  WALKWAY_COLLAPSE_SOURCE as walkwaySource } from './forgotten-depths-walkway-receipts.mjs';

const actorId = 'player:forgotten-depths';
const roomSource = 'adventure:dungeon-room:observe';
const acceptSource = 'adventure:quest:accept';
const completeSource = 'adventure:quest:complete';
const [originalDefinition] = dungeonExplorationCatalog();
const [objective] = originalDefinition.stages[0];
const definition = { ...originalDefinition,
  stages: [[{ ...objective, description: 'Discover previously unrecorded rooms' }]],
};
const attemptClaim = attempt => definition.id + (attempt === 1 ? '' : ':' + attempt);
const completionClaim = attempt => attemptClaim(attempt) + ':complete';
const acceptanceOutcome = attempt => JSON.stringify({ kind: 'adventure-quest-accept', questId: definition.id, attempt });
const completionOutcome = quest => JSON.stringify({ kind: 'adventure-quest-complete', questId: definition.id,
  attempt: quest.attempt, observedRooms: quest.seen, lastObjectiveRevision: quest.lastRevision });

export async function openForgottenDepthsDiscovery({ indexedDB, world, readPlayer, readBodies = () => null,
  readGravityPlayer = readPlayer, deliverAlarm = () => false, readAmbush = () => null, readEncounterEngine = () => null,
  resident, isCurrent, canAccept, canEquip = () => false, readGate, onProgress, notify }) {
  const { graph, geometry, furnishing, binding, roomAt, routeAt, walkways, readWalkwayCell } = world.forgottenDepthsLayout;
  const scope = { worldId: 'world:' + world.seed, profileId: binding.identity.profile, generation: binding.identity.sourceVersion };
  const actorScope = { ...scope, actorId };
  const navigation = compileDiscovery(graph, geometry, furnishing, binding);
  const maxQuestRuns = Math.floor(graph.rooms.length / objective.target);
  const floors = new Map(graph.rooms.map(room => [room.id, room.floor]));
  const camps = new Map(campSites(geometry, furnishing).map(site => [site.roomId, {
    site, required: [...site.support, ...site.approach, ...site.rest, ...site.roof, ...site.posts],
  }]));
  const canonical = state => validateDungeonState(state, binding.identity, binding.catalog);
  const initialState = JSON.stringify(canonical({ schema: 1, ...binding.identity,
    ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
  }));
  const keyOwner = createForgottenDepthsKeyOwner({ world, binding, readPlayer, resident });
  const puzzleOwner = createForgottenDepthsPuzzleOwner({ world, binding, readPlayer, resident });
  const secretOwner = createForgottenDepthsSecretOwner({ world, binding, readPlayer, readGate, resident });
  const traps = createForgottenDepthsTraps({ world, readPlayer, resident, isCurrent, notify, deliverAlarm });
  const stairs = createForgottenDepthsRetractions({ world, readPlayer, resident, isCurrent, notify });
  const floods = createForgottenDepthsFloods({ world, readPlayer, resident, isCurrent, notify });
  const platforms = createForgottenDepthsPlatforms({ world, readPlayer, readBodies, resident, isCurrent, notify });
  const gravity = createForgottenDepthsGravity({ world, readPlayer: readGravityPlayer, resident, isCurrent, notify });
  const ambushes = createForgottenDepthsAmbushDoors({ world, readPlayer, readAmbush, readEncounterEngine, resident, isCurrent, notify });
  const bridgeMimics = createForgottenDepthsBridgeMimics({ world, readPlayer, readEncounterEngine, resident, isCurrent });
  const mimicChests = createForgottenDepthsMimicChests({ world, readPlayer, readEncounterEngine, resident, isCurrent, notify });
  const defeats = createForgottenDepthsDefeats({ world, scope, actorId, readPlayer, readEngine: readEncounterEngine, resident, isCurrent });
  const rewards = createForgottenDepthsRewardSites({ world, readPlayer, resident, isCurrent });
  const equipmentOwner = createForgottenDepthsEquipment({ canEquip, rewardSource: rewards.source });
  const claimPrefix = graph.dungeonId + '/' + graph.digest + '/';
  const walkwayById = new Map(walkways.map(spec => [spec.id, spec]));
  const sourceRevision = () => graph.digest;
  let projected = null, terminalView = null, busy = false, walkwayTick = 0, activeWalkway = null;
  let walkwayCollapses = null;
  let lastRoom = null, passage = null, lastRouteSample = -Infinity;

  function nextQuestAttempt({ quest, dungeon }) {
    if (graph.rooms.length - dungeon.discovered.length < objective.target) return null;
    if (!quest) return 1;
    return quest.status === 'completed' && quest.attempt < maxQuestRuns ? quest.attempt + 1 : null;
  }

  function beginQuest(revision, attempt) {
    const history = { completed: attempt === 1 ? [] : [definition.id], acceptedAfterRevision: revision };
    return startQuest(definition, actorScope, attempt, history, witness => witness === history);
  }

  function applyRoomObservation(quest, observation, revision) {
    const event = { id: observation.semanticId, scope: observation.scope, revision,
      kind: objective.kind, sourceRef: objective.sourceRef, quantity: 1 };
    return applyQuestReceipt(definition, quest, event, receipt => receipt === event);
  }

  function settleCompletion(request, quest) {
    if (quest?.status !== 'ready' || request.attemptId !== completionClaim(quest.attempt) || request.expectedRevision < quest.lastRevision)
      return null;
    const completed = confirmQuestCompletion(definition, quest, { claim: request.attemptId },
      (_, settlement) => request.evidence === JSON.stringify(settlement));
    return completed.ok ? completed.run : null;
  }

  function verifiedQuest(quest, accepted, completed, preceding, receipts) {
    const owns = (request, source) => request?.actorId === actorId && request.source === source &&
      request.sourceRevision === sourceRevision();
    const claim = attemptClaim(quest.attempt);
    if (!owns(accepted?.request, acceptSource) || accepted.request.attemptId !== claim || accepted.claim !== claim ||
        accepted.request.evidence !== claim || accepted.outcome !== acceptanceOutcome(quest.attempt) ||
        (quest.attempt > 1 && (!preceding || preceding.revision >= accepted.revision))) return false;
    let run = beginQuest(accepted.revision, quest.attempt);
    for (const row of receipts.slice(accepted.revision)) {
      if (run.status !== 'active') break;
      if (row.request.source !== roomSource) continue;
      const observation = JSON.parse(row.outcome);
      if (!owns(row.request, roomSource) || row.request.evidence !== row.request.attemptId ||
          observation.kind !== 'dungeon-room-observed' || observation.sourceType !== 'dungeon-room' ||
          observation.sourceRevision !== sourceRevision() || observation.semanticId !== row.claim ||
          row.claim !== claimPrefix + row.request.attemptId) return false;
      const advanced = applyRoomObservation(run, observation, row.revision);
      if (!advanced.ok) return false;
      run = advanced.run;
    }
    if (completed) {
      if (!owns(completed.request, completeSource) || completed.claim !== completionClaim(quest.attempt) ||
          completed.outcome !== completionOutcome(run)) return false;
      run = settleCompletion(completed.request, run);
    }
    return JSON.stringify(run) === JSON.stringify(quest);
  }

  function verifiedQuests({ quest, priorQuests }, receipts) {
    const runs = quest ? [...priorQuests, quest] : [];
    const acceptances = receipts.filter(row => row.request.source === acceptSource);
    const completions = receipts.filter(row => row.request.source === completeSource);
    if (acceptances.length !== runs.length || completions.length !== priorQuests.length + Number(quest?.status === 'completed'))
      return false;
    return runs.every((run, index) => verifiedQuest(run, acceptances[index], completions[index], completions[index - 1], receipts));
  }

  function unpack(raw) {
    const value = JSON.parse(raw);
    if (!Object.hasOwn(value, 'dungeon')) {
      const dungeon = canonical(value);
      if (!keyOwner.validate(dungeon, []) || !puzzleOwner.validate(dungeon, []))
        throw Error('Missing Forgotten Depths owner receipts');
      return { dungeon, quest: null, priorQuests: [], collapsedWalkways: [], keyReceipts: [], puzzleProgress: [], secretReceipts: [],
        retractedStairs: [], floodRecords: [], platformRecords: [], gravityRecords: [], ambushRecords: [],
        ambushAdmissions: [], bridgeAdmissions: [], chestAdmissions: [], encounterDefeats: 0 };
    }
    const { quest = null, priorQuests = [], collapsedWalkways = [], keyReceipts = [], puzzleProgress = [], secretReceipts = [],
      retractedStairs = [], floodRecords = [], platformRecords = [], gravityRecords = [], ambushRecords = [], ambushAdmissions = [],
      bridgeAdmissions = [], chestAdmissions = [], encounterDefeats = 0, inventory, equipment } = value;
    const dungeon = canonical(value.dungeon);
    if (!keyOwner.validate(dungeon, keyReceipts) || !puzzleOwner.validate(dungeon, puzzleProgress) ||
        !secretOwner.validate(dungeon, secretReceipts) || !stairs.validate(dungeon, retractedStairs) ||
        !floods.validate(dungeon, floodRecords) || !platforms.validate(dungeon, platformRecords, floodRecords) ||
        !gravity.validate(dungeon, gravityRecords) || !ambushes.validate(dungeon, ambushRecords) ||
        !ambushes.validateAdmissions(ambushRecords, ambushAdmissions) ||
        !Array.isArray(bridgeAdmissions) || !Array.isArray(chestAdmissions) ||
        !Number.isSafeInteger(encounterDefeats) || encounterDefeats < 0)
      throw Error('Invalid Forgotten Depths owner receipts');
    if (!Array.isArray(priorQuests) || priorQuests.length + Number(Boolean(quest)) > maxQuestRuns || (!quest && priorQuests.length))
      throw Error('Invalid Forgotten Passages history');
    const runs = quest ? [...priorQuests, quest] : [];
    for (const [index, run] of runs.entries()) {
      validateQuestRun(definition, run);
      if (!['active', 'ready', 'completed'].includes(run.status) || run.attempt !== index + 1 ||
          (index < priorQuests.length && run.status !== 'completed') ||
          !Object.keys(actorScope).every(key => run.scope[key] === actorScope[key]) ||
          run.counts[objective.id] !== run.seen.length ||
          !run.seen.every(claim => claim.startsWith(claimPrefix) &&
            dungeon.discovered.includes(claim.slice(claimPrefix.length)))) throw Error('Invalid Forgotten Passages state');
    }
    if (!Array.isArray(collapsedWalkways) || new Set(collapsedWalkways).size !== collapsedWalkways.length ||
        collapsedWalkways.some((id, index) => !walkwayById.has(id) ||
          !dungeon.discovered.includes(walkwayById.get(id).roomId) ||
          (index > 0 && collapsedWalkways[index - 1] >= id))) throw Error('Invalid Forgotten Depths walkway state');
    return { dungeon, quest, priorQuests, collapsedWalkways, keyReceipts, puzzleProgress, secretReceipts, retractedStairs, floodRecords,
      platformRecords, gravityRecords, ambushRecords, ambushAdmissions, bridgeAdmissions, chestAdmissions,
      encounterDefeats, inventory, equipment };
  }

  // Keep the original on-disk shape until the player adds quest or trap state.
  function pack({ dungeon, quest, priorQuests, collapsedWalkways, keyReceipts, puzzleProgress, secretReceipts,
    retractedStairs, floodRecords, platformRecords, gravityRecords, ambushRecords, ambushAdmissions, bridgeAdmissions,
    chestAdmissions, encounterDefeats, inventory, equipment }) {
    if (!quest && !collapsedWalkways.length && !keyReceipts.length && !puzzleProgress.length && !secretReceipts.length &&
        !retractedStairs.length && !floodRecords.length && !platformRecords.length && !gravityRecords.length &&
        !ambushRecords.length && !ambushAdmissions.length && !bridgeAdmissions.length && !chestAdmissions.length &&
        !encounterDefeats && !inventory && !equipment) return JSON.stringify(dungeon);
    return JSON.stringify({ dungeon, ...(quest ? { quest } : {}), ...(priorQuests.length ? { priorQuests } : {}),
      ...(collapsedWalkways.length ? { collapsedWalkways } : {}),
      ...(keyReceipts.length ? { keyReceipts } : {}), ...(puzzleProgress.length ? { puzzleProgress } : {}),
      ...(secretReceipts.length ? { secretReceipts } : {}), ...(retractedStairs.length ? { retractedStairs } : {}),
      ...(floodRecords.length ? { floodRecords } : {}), ...(platformRecords.length ? { platformRecords } : {}),
      ...(gravityRecords.length ? { gravityRecords } : {}), ...(ambushRecords.length ? { ambushRecords } : {}),
      ...(ambushAdmissions.length ? { ambushAdmissions } : {}),
      ...(bridgeAdmissions.length ? { bridgeAdmissions } : {}),
      ...(chestAdmissions.length ? { chestAdmissions } : {}),
      ...(encounterDefeats ? { encounterDefeats } : {}), ...(inventory ? { inventory } : {}), ...(equipment ? { equipment } : {}) });
  }

  function room(player = readPlayer()) {
    if (!isCurrent()) return null;
    const presence = roomAt(player);
    return presence && resident(presence.cell) ? presence.id : null;
  }

  function readCamp(player = readPlayer()) {
    if (!player?.onGround) return null;
    const id = room(player);
    const camp = id && camps.get(id);
    if (!camp || !projected.dungeon.discovered.includes(id) || !camp.required.every(resident)) return null;
    const { site } = camp, [x,y,z] = site.center;
    if (Math.abs(player.feet - y) > .08 || Math.hypot(player.x - x - .5, player.z - z - .5) > .8) return null;
    return { id: site.id, ...assessCamp(site, (...cell) => world.get(...cell)) };
  }

  function sampleRoute(now) {
    if (!isCurrent() || now - lastRouteSample < 90) return;
    lastRouteSample = now;
    const player = readPlayer();
    if (!player) return;
    const id = room(player);
    if (id && projected.dungeon.discovered.includes(id)) {
      lastRoom = id;
      passage = null;
      return;
    }
    const crossed = routeAt(player, lastRoom);
    if (crossed && resident(crossed.cell)) passage = crossed;
  }

  function plan(request, raw) {
    if (request.sourceRevision !== graph.digest) return null;
    const current = unpack(raw);
    if (request.source === equipmentOwner.source) {
      const settled = equipmentOwner.settle(request, current.inventory, current.equipment);
      if (!settled) return null;
      return { claim: settled.claim, state: pack({ ...current, equipment: settled.equipment }), outcome: settled.outcome };
    }
    if (request.source === rewards.source) {
      const settled = rewards.settle(request, current.dungeon, current.inventory);
      if (!settled) return null;
      return { claim: settled.claim, state: pack({ ...current, dungeon: settled.dungeon, inventory: settled.inventory }),
        outcome: settled.outcome };
    }
    if (request.source === defeats.source) {
      const settled = defeats.settle(request, current.dungeon);
      if (!settled) return null;
      return { claim: settled.claim, state: pack({ ...current, dungeon: settled.dungeon,
        encounterDefeats: current.encounterDefeats + 1 }), outcome: settled.outcome };
    }
    if (request.source === ambushes.source) {
      const record = ambushes.settle(request, current.dungeon, current.ambushRecords);
      if (!record) return null;
      return { claim: claimPrefix + request.attemptId,
        state: pack({ ...current, ambushRecords: [...current.ambushRecords, record] }),
        outcome: JSON.stringify({ kind: 'dungeon-ambush-alcove-opened', record }) };
    }
    if (request.source === ambushes.actorSource) {
      const record = ambushes.settleActor(request, current.dungeon, current.ambushRecords, current.ambushAdmissions);
      if (!record) return null;
      return { claim: claimPrefix + record.id + ':actor',
        state: pack({ ...current, ambushAdmissions: [...current.ambushAdmissions, record] }),
        outcome: JSON.stringify({ kind: 'dungeon-ambush-actor-admitted', record }) };
    }
    if (request.source === bridgeMimics.source) {
      const settled = bridgeMimics.settle(request, current.dungeon, walkwayCollapses, current.bridgeAdmissions);
      return settled ? { claim: settled.claim, outcome: settled.outcome,
        state: pack({ ...current, bridgeAdmissions: [...current.bridgeAdmissions, settled.record] }) } : null;
    }
    if (request.source === mimicChests.source) {
      const settled = mimicChests.settle(request, current.dungeon, current.chestAdmissions);
      return settled ? { claim: settled.claim, outcome: settled.outcome,
        state: pack({ ...current, chestAdmissions: [...current.chestAdmissions, settled.record] }) } : null;
    }
    if (request.source === gravity.source) {
      const settled = gravity.settle(request, current.dungeon, current.gravityRecords);
      if (!settled) return null;
      return { claim: claimPrefix + request.attemptId,
        state: pack({ ...current, gravityRecords: [...current.gravityRecords, settled.record] }),
        outcome: JSON.stringify({ kind: 'dungeon-gravity-displacement', ...settled }) };
    }
    if (request.source === platforms.source) {
      const record = platforms.settle(request, current.dungeon, current.platformRecords, current.floodRecords);
      if (!record) return null;
      const platformRecords = [...current.platformRecords.filter(value => value.id !== record.id), record];
      return { claim: claimPrefix + request.attemptId, state: pack({ ...current, platformRecords }),
        outcome: JSON.stringify({ kind: 'dungeon-platform-station', record }) };
    }
    if (request.source === floods.source) {
      const settled = floods.settle(request, current.dungeon, current.floodRecords);
      if (!settled) return null;
      const { record, receipt } = settled;
      const floodRecords = [...current.floodRecords.filter(value => value.id !== record.id), record];
      return { claim: claimPrefix + request.attemptId, state: pack({ ...current, floodRecords }),
        outcome: JSON.stringify({ kind: receipt.kind === 'fill' ? 'dungeon-basin-filled' : 'dungeon-basin-drained', record, receipt }) };
    }
    if (request.source === stairs.source) {
      const record = stairs.settle(request, current.dungeon, current.retractedStairs);
      if (!record) return null;
      return { claim: claimPrefix + record.id,
        state: pack({ ...current, retractedStairs: [...current.retractedStairs, record] }),
        outcome: JSON.stringify({ kind: 'dungeon-stairs-retracted', record }) };
    }
    if (request.source === walkwaySource) {
      const { spec, intent } = activeWalkway ?? {};
      if (!intent || spec.id !== request.attemptId || request.evidence !== JSON.stringify(intent) ||
          current.collapsedWalkways.includes(spec.id) || !readPlayer() || !current.dungeon.discovered.includes(spec.roomId) ||
          !spec.deck.every(cell => resident(cell) && readWalkwayCell(spec, ...cell) === 'generated-deck')) return null;
      return { claim: claimPrefix + spec.id,
        state: pack({ ...current, collapsedWalkways: [...current.collapsedWalkways, spec.id].sort() }),
        outcome: JSON.stringify({ kind: bridgeMimics.warns(spec.id) ? MIMIC_BRIDGE_COLLAPSE_KIND : WALKWAY_COLLAPSE_KIND,
          walkwayId: spec.id, proposalId: intent.proposalId,
          cells: intent.remove, layoutDigest: graph.digest }) };
    }
    if (request.source === completeSource) {
      if (!canAccept()) return null;
      const quest = settleCompletion(request, current.quest);
      return quest ? { claim: completionClaim(quest.attempt), state: pack({ ...current, quest }), outcome: completionOutcome(quest) } : null;
    }
    if (request.evidence !== request.attemptId) return null;
    if (request.source === acceptSource) {
      const attempt = nextQuestAttempt(current);
      if (!attempt || request.attemptId !== attemptClaim(attempt) || !canAccept()) return null;
      const quest = beginQuest(request.expectedRevision + 1, attempt);
      const priorQuests = current.quest ? [...current.priorQuests, current.quest] : current.priorQuests;
      return { claim: attemptClaim(attempt), state: pack({ ...current, quest, priorQuests }), outcome: acceptanceOutcome(attempt) };
    }
    if (request.source === puzzleOwner.source) {
      const result = puzzleOwner.settle(request, current.dungeon, current.puzzleProgress);
      if (!result) return null;
      return { claim: claimPrefix + request.attemptId,
        state: pack({ ...current, dungeon: result.dungeon, puzzleProgress: result.progress }),
        outcome: JSON.stringify(result.outcome) };
    }
    if (keyOwner.accepts(request.source)) {
      const result = keyOwner.settle(request, current.dungeon, current.keyReceipts);
      if (!result) return null;
      const { dungeon, receipt } = result;
      const isKey = receipt.kind === 'key';
      return { claim: claimPrefix + (isKey ? 'key/' + receipt.keyId : 'gate/' + receipt.gateId),
        state: pack({ ...current, dungeon, keyReceipts: [...current.keyReceipts, receipt] }),
        outcome: JSON.stringify({ kind: isKey ? 'dungeon-key-claimed' : 'dungeon-stair-hatch-opened', receipt }) };
    }
    if (request.source === secretOwner.source) {
      const result = secretOwner.settle(request, current.dungeon);
      if (!result) return null;
      return { claim: claimPrefix + 'gate/' + result.receipt.edgeId,
        state: pack({ ...current, dungeon: result.dungeon, secretReceipts: [...current.secretReceipts, result.receipt] }),
        outcome: JSON.stringify({ kind: 'dungeon-concealed-door-revealed', receipt: result.receipt }) };
    }
    const roomId = request.attemptId, player = readPlayer();
    if (request.source !== roomSource || passage?.destination !== roomId || !player ||
        room(player) !== roomId || current.dungeon.discovered.includes(roomId)) return null;
    const event = { ...binding.identity, kind: lastRoom === null ? 'cave-entry' : 'room-entry',
      roomId, fromRoom: lastRoom, edgeId: passage.id, revision: graph.digest, body: [player.x, player.feet, player.z] };
    const observed = navigation.transition(current.dungeon, event, (...cell) => world.get(...cell),
      sourceRevision, witness => witness === event);
    if (!observed.discovered) return null;
    const dungeon = observed.state;
    const result = observeDungeonRoom({ graph, binding, roomId, host: {
      read: () => room() === roomId ? { scope: actorScope, sourceRevision: graph.digest, layoutDigest: graph.digest,
        mode: 'survival', active: true, resident: true, roomId, dungeon } : null,
      verifyBinding: (candidate, sourceBinding) => candidate === graph && sourceBinding === binding,
      verifyPresence: (_, observedRoom) => room() === observedRoom.id,
    } });
    if (!result.ok) return null;
    let quest = current.quest;
    if (quest?.status === 'active') {
      const advanced = applyRoomObservation(quest, result.observation, request.expectedRevision + 1);
      if (!advanced.ok) return null;
      quest = advanced.run;
    }
    return { claim: result.observation.semanticId, state: pack({ ...current, dungeon, quest }),
      outcome: JSON.stringify({ ...result.observation, fromRoom: event.fromRoom, edgeId: event.edgeId }) };
  }

  function authenticated(raw) {
    const aggregate = JSON.parse(raw);
    const state = unpack(aggregate.state);
    const collapses = readCommittedWalkwayCollapses({ dungeonId: graph.dungeonId, layoutDigest: graph.digest, walkways,
      collapsed: state.collapsedWalkways, receipts: aggregate.receipts, actorId, isMimicBridge: bridgeMimics.warns });
    const verified = collapses && bridgeMimics.verifiedAdmissions(state.bridgeAdmissions, collapses, aggregate) &&
      mimicChests.verifiedAdmissions(state.dungeon, state.chestAdmissions, aggregate) &&
      verifiedQuests(state, aggregate.receipts) &&
      keyOwner.verifiedSnapshot(state.dungeon, state.keyReceipts, aggregate) &&
      puzzleOwner.verifiedSnapshot(state.dungeon, state.puzzleProgress, aggregate) &&
      secretOwner.verifiedSnapshot(state.dungeon, state.secretReceipts, aggregate) &&
      stairs.verifiedSnapshot(state.retractedStairs, aggregate) && floods.verifiedSnapshot(state.floodRecords, aggregate) &&
      platforms.verifiedSnapshot(state.platformRecords, aggregate) && gravity.verifiedSnapshot(state.gravityRecords, aggregate) &&
      ambushes.verifiedSnapshot(state.ambushRecords, aggregate) && ambushes.verifiedAdmissions(state.ambushAdmissions, aggregate) &&
      rewards.verifiedSnapshot(state.dungeon, state.inventory, aggregate) &&
      equipmentOwner.verifiedSnapshot(state.equipment, aggregate);
    const terminal = verified && defeats.terminalSnapshot(aggregate, raw, host, state.dungeon, state.encounterDefeats);
    return terminal ? { state, terminal, collapses } : null;
  }

  const host = { scope, initialState, canInitialize: isCurrent,
    readContext: () => ({ ...actorScope, active: isCurrent(), writable: isCurrent(), mode: 'survival' }),
    validateState: raw => pack(unpack(raw)) === raw,
    commitGuard: (prior, next) => !!authenticated(prior) && !!authenticated(next),
    plan,
  };
  const owner = await openGameplayTransactions({ ...host, indexedDB });
  async function refresh() {
    const result = await owner.snapshot();
    if (result.ok) {
      const current = authenticated(result.raw);
      if (!isCurrent() || !current) return false;
      const next = { revision: result.revision, ...current.state };
      onProgress(next.dungeon.openDoors, next.collapsedWalkways, next.retractedStairs.map(record => record.id),
        floods.wetIds(next.floodRecords), platforms.stations(next.platformRecords), next.ambushRecords.map(record => record.id));
      projected = next;
      terminalView = current.terminal;
      walkwayCollapses = current.collapses;
    }
    return result.ok;
  }

  try {
    const current = await owner.read();
    if (!current.ok && current.reason === 'missing-profile') await owner.initialize();
    if (!await refresh()) throw Error('Forgotten Depths records are unavailable');
  } catch (error) {
    owner.close();
    throw error;
  }

  async function commit(source, attemptId, evidence = attemptId, onCommitted) {
    if (busy || !isCurrent()) return false;
    busy = true;
    try {
      const result = await owner.commit({ actorId, source, sourceRevision: graph.digest, attemptId,
        evidence, expectedRevision: projected.revision });
      if (result.ok && !result.replayed && isCurrent()) onCommitted?.(result.receipt);
      if (isCurrent()) await refresh();
      return result.ok && !result.replayed;
    } finally {
      busy = false;
    }
  }

  function tickWalkway() {
    if (busy || !isCurrent() || walkways.length === 0) return;
    const player = readPlayer();
    if (!player) return;
    const { x, feet, z, onGround } = player, tick = ++walkwayTick;
    const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
    if (!activeWalkway && onGround) {
      const spec = walkways.find(candidate => Math.abs(x - candidate.x) < 10 && Math.abs(z - candidate.z) < 10 &&
        Math.abs(feet - candidate.y) < 5 && !projected.collapsedWalkways.includes(candidate.id) &&
        projected.dungeon.discovered.includes(candidate.roomId) && candidate.deck.every(resident) &&
        breakawayIntent(candidate, { id: candidate.id, tick, revision: graph.digest, body },
          (...cell) => readWalkwayCell(candidate, ...cell), sourceRevision));
      if (spec) activeWalkway = { spec, state: initialWalkway(spec), intent: null };
    }
    if (!activeWalkway) return;
    const active = activeWalkway, { spec, state } = active;
    if (!spec.deck.every(resident)) { activeWalkway = null; return; }
    const next = advanceWalkway(spec, state, { id: spec.id, tick, revision: graph.digest, body },
      (...cell) => readWalkwayCell(spec, ...cell), sourceRevision);
    active.state = next.state;
    if (next.cue) notify(bridgeMimics.warns(spec.id) ? 'The stone walkway is twitching' : 'The stone walkway is cracking');
    if (next.intent) {
      active.intent = next.intent;
      void commit(walkwaySource, spec.id, JSON.stringify(next.intent)).then(accepted => {
        if (accepted && isCurrent()) notify('The stone walkway collapsed');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        if (activeWalkway === active) activeWalkway = null;
      });
    } else if (next.state.phase === 'ready') activeWalkway = null;
  }

  return {
    read: () => projected,
    rewardProposal: () => rewards.proposal(projected.dungeon),
    rewardInteraction: () => rewards.interaction(projected.dungeon),
    takeReward: offer => commit(rewards.source, offer.site.id, JSON.stringify(offer.request)),
    readInventory: () => equipmentOwner.inventoryRows(projected.inventory, projected.equipment),
    equipMainHand: itemId => commit(equipmentOwner.source, equipmentOwner.attempt(projected.revision), itemId ?? 'none'),
    isEncounterTerminal: (id, encounterId) => isCurrent() ? terminalView?.terminal(id, encounterId) ?? null : null,
    recordEncounterDefeat: () => {
      const id = busy ? null : defeats.next(terminalView);
      return id ? defeats.submit(id, commit) : false;
    },
    readMap(player) {
      if (!isCurrent()) return null;
      const presence = roomAt(player);
      if (!presence || !resident(presence.cell) || !projected.dungeon.discovered.includes(presence.id)) return null;
      try {
        return { ...navigation.mapDescriptors(projected.dungeon, floors.get(presence.id)), camp: readCamp(player) };
      } catch {
        // Records from disconnected physical rehearsals have no authored map.
        return null;
      }
    },
    tickWalkway,
    tickRetractions() {
      if (!busy) stairs.step(projected.dungeon, projected.retractedStairs, commit);
    },
    tickFloods() {
      if (!busy) floods.step(projected.dungeon, projected.floodRecords, commit);
    },
    tickPlatforms() {
      if (!busy) platforms.step(projected.dungeon, projected.floodRecords, commit);
    },
    tickGravity() {
      if (!busy) gravity.step(projected.dungeon, projected.gravityRecords, commit);
    },
    tickAmbushes() {
      if (!busy) {
        ambushes.step(projected.dungeon, commit);
        if (!busy) mimicChests.step(projected.dungeon, commit);
      }
    },
    ambushInteraction: () => ambushes.interaction(projected.dungeon, projected.ambushRecords),
    mimicCofferInteraction: aim => mimicChests.interaction(projected.dungeon, projected.chestAdmissions, aim)?.spec ?? null,
    inspectMimicCoffer(aim) {
      if (!busy) mimicChests.begin(projected.dungeon, projected.chestAdmissions, aim);
    },
    mimicCofferDraw: () => mimicChests.disguises(projected.dungeon, projected.chestAdmissions),
    readAdmittedDeception: id => ambushes.readActor(projected.dungeon, projected.ambushRecords, projected.ambushAdmissions, id) ??
      bridgeMimics.readActor(id, projected.dungeon, walkwayCollapses, projected.bridgeAdmissions) ??
      mimicChests.readActor(id, projected.dungeon, projected.chestAdmissions),
    requestDeceptionActor(id) {
      if (!busy) void Promise.resolve(ambushes.requestActor(projected.dungeon, projected.ambushRecords, projected.ambushAdmissions, id, commit) ||
        bridgeMimics.requestActor(id, projected.dungeon, walkwayCollapses, projected.bridgeAdmissions, commit)).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      });
    },
    inspectAmbush() {
      if (!busy) ambushes.begin(projected.dungeon, projected.ambushRecords);
    },
    holdsGravity: gravity.holdsPlayer,
    gravityPicture: gravity.picture,
    platformInteraction: () => platforms.interaction(projected.dungeon, projected.platformRecords, projected.floodRecords),
    usePlatform() {
      if (!busy) platforms.begin(projected.dungeon, projected.platformRecords, projected.floodRecords);
    },
    sampleRoute,
    readCamp,
    tickTraps: () => traps.step(projected.dungeon),
    consumeTrapDamage: traps.consumeDamage,
    settleTrapDamage: traps.settleDamage,
    authorizesTrapDamage: traps.authorizesDamage,
    trapPicture: traps.picture,
    trapStatus: traps.status,
    alarmPicture: traps.alarmPicture,
    alarmStatus: traps.alarmStatus,
    status: () => nextQuestAttempt(projected) ? 'available' : projected.quest?.status ?? 'locked',
    accept() {
      const attempt = nextQuestAttempt(projected);
      return attempt ? commit(acceptSource, attemptClaim(attempt)) : false;
    },
    complete: () => projected.quest?.status === 'ready' && commit(completeSource, completionClaim(projected.quest.attempt),
      JSON.stringify(questCompletionPlan(definition, projected.quest))),
    keyInteraction: () => keyOwner.interaction(projected.dungeon, projected.keyReceipts),
    useKeyInteraction: action => commit(action.source, action.id),
    puzzleInteraction: () => puzzleOwner.interaction(projected.dungeon, projected.puzzleProgress),
    puzzleClue: () => puzzleOwner.clueAt(projected.dungeon),
    usePuzzleInteraction: action => commit(puzzleOwner.source, action.id),
    secretInteraction: () => secretOwner.interaction(projected.dungeon),
    revealConcealedGate: action => commit(secretOwner.source, action.id),
    readJournal(filter) {
      const entries = projected.quest ? [...projected.priorQuests, projected.quest].map(run => ({ definition, run })) : [];
      return buildAdventureJournal(actorScope, entries, entry => entries.includes(entry), filter);
    },
    async recordRoom() {
      if (busy) return false;
      const roomId = room();
      if (!roomId || passage?.destination !== roomId || projected.dungeon.discovered.includes(roomId)) return false;
      return commit(roomSource, roomId);
    },
    dispose: () => owner.close(),
  };
}
