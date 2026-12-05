import { dungeonExplorationCatalog, observeDungeonRoom } from '../age-of-discovery/dungeon-exploration.mjs';
import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { graphStateBinding } from '../forgotten-depths/graph.mjs';
import { STATE_FIELDS, validateDungeonState } from '../forgotten-depths/state.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const generation = 'fd-v41-relocated-candidate-r1';
const actorId = 'player:forgotten-depths';
const roomSource = 'adventure:dungeon-room:observe';
const acceptSource = 'adventure:quest:accept';
const doorSource = 'dungeon:concealed-door:open';
const stairSource = 'dungeon:stair-hatch:open';
const [originalDefinition] = dungeonExplorationCatalog();
const [objective] = originalDefinition.stages[0];
const definition = { ...originalDefinition,
  stages: [[{ ...objective, description: 'Discover previously unrecorded rooms' }]],
};

export async function openForgottenDepthsDiscovery({ indexedDB, world, readPlayer, resident, isCurrent, canAccept, readGate, onOpenDoors }) {
  const { graph, roomAt } = world.forgottenDepthsLayout;
  const profileId = world.base.generationProfile.generator;
  const scope = { worldId: 'world:' + world.seed, profileId, generation };
  const actorScope = { ...scope, actorId };
  const binding = graphStateBinding(graph, { profile: profileId, sourceVersion: generation });
  const canonical = state => validateDungeonState(state, binding.identity, binding.catalog);
  const initialState = JSON.stringify(canonical({ schema: 1, ...binding.identity,
    ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
  }));
  const keyRooms = new Map(graph.keys.map(key => [key.id, key.room]));
  const gateEdges = new Map(graph.edges.filter(edge => edge.kind === 'hidden' || edge.kind === 'stair')
    .map(edge => [edge.id, edge]));
  const hasKey = (dungeon, keyId) => dungeon.discovered.includes(keyRooms.get(keyId));
  const claimPrefix = graph.dungeonId + '/' + graph.digest + '/';
  let projected = null, busy = false;

  function unpack(raw) {
    const value = JSON.parse(raw);
    if (!Object.hasOwn(value, 'quest')) return { dungeon: canonical(value), quest: null };
    const { quest } = value, dungeon = canonical(value.dungeon);
    validateQuestRun(definition, quest);
    if (!['active', 'ready'].includes(quest.status) || quest.attempt !== 1 ||
        !Object.keys(actorScope).every(key => quest.scope[key] === actorScope[key]) ||
        quest.counts[objective.id] !== quest.seen.length ||
        !quest.seen.every(claim => claim.startsWith(claimPrefix) &&
          dungeon.discovered.includes(claim.slice(claimPrefix.length)))) throw Error('Invalid Forgotten Passages state');
    return { dungeon, quest };
  }

  // Existing discovery-only records keep their original on-disk shape until
  // the player accepts this quest. Previously discovered rooms stay known.
  const pack = ({ dungeon, quest }) => JSON.stringify(quest ? { dungeon, quest } : dungeon);


  function room() {
    if (!isCurrent()) return null;
    const presence = roomAt(readPlayer());
    return presence && resident(presence.cell) ? presence.id : null;
  }

  function plan(request, raw) {
    if (request.sourceRevision !== graph.digest || request.evidence !== request.attemptId) return null;
    const current = unpack(raw);
    if (request.source === acceptSource) {
      if (current.quest !== null || request.attemptId !== definition.id || !canAccept()) return null;
      const history = { completed: [], acceptedAfterRevision: request.expectedRevision + 1 };
      const quest = startQuest(definition, actorScope, 1, history, witness => witness === history);
      return { claim: definition.id, state: pack({ ...current, quest }),
        outcome: JSON.stringify({ kind: 'adventure-quest-accept', questId: definition.id, attempt: 1 }) };
    }
    if (request.source === doorSource || request.source === stairSource) {
      const gate = readGate(), id = request.attemptId, edge = gateEdges.get(id);
      const stair = request.source === stairSource;
      if (gate?.id !== id || edge?.kind !== (stair ? 'stair' : 'hidden') ||
          current.dungeon.openDoors.includes(id) ||
          ![edge.a, edge.b].some(roomId => current.dungeon.discovered.includes(roomId)) ||
          (stair && (gate.keyId !== edge.keyId || !hasKey(current.dungeon, edge.keyId)))) return null;
      const dungeon = canonical({ ...current.dungeon, openDoors: [...current.dungeon.openDoors, id] });
      const layoutDigest = graph.digest;
      const outcome = stair
        ? { kind: 'dungeon-stair-hatch-opened', gateId: id, keyId: edge.keyId, layoutDigest }
        : { kind: 'dungeon-concealed-door-opened', gateId: id, layoutDigest };
      return { claim: claimPrefix + 'gate/' + id, state: pack({ ...current, dungeon }), outcome: JSON.stringify(outcome) };
    }
    const roomId = request.attemptId;
    if (request.source !== roomSource || room() !== roomId || current.dungeon.discovered.includes(roomId)) return null;
    const dungeon = canonical({ ...current.dungeon, discovered: [...current.dungeon.discovered, roomId] });
    const result = observeDungeonRoom({ graph, binding, roomId, host: {
      read: () => room() === roomId ? { scope: actorScope, sourceRevision: graph.digest, layoutDigest: graph.digest,
        mode: 'survival', active: true, resident: true, roomId, dungeon } : null,
      verifyBinding: (candidate, sourceBinding) => candidate === graph && sourceBinding === binding,
      verifyPresence: (_, observedRoom) => room() === observedRoom.id,
    } });
    if (!result.ok) return null;
    let quest = current.quest;
    if (quest?.status === 'active') {
      const event = { id: result.observation.semanticId, scope: result.observation.scope,
        revision: request.expectedRevision + 1, kind: objective.kind, sourceRef: objective.sourceRef, quantity: 1 };
      const advanced = applyQuestReceipt(definition, quest, event, receipt => receipt === event);
      if (!advanced.ok) return null;
      quest = advanced.run;
    }
    return { claim: result.observation.semanticId, state: pack({ dungeon, quest }),
      outcome: JSON.stringify(result.observation) };
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, initialState, canInitialize: isCurrent,
    readContext: () => ({ ...actorScope, active: isCurrent(), writable: isCurrent(), mode: 'survival' }),
    validateState: raw => pack(unpack(raw)) === raw,
    plan,
  });
  async function refresh() {
    const result = await owner.read();
    if (result.ok) {
      const next = { revision: result.revision, ...unpack(result.state) };
      if (!isCurrent()) return false;
      onOpenDoors(next.dungeon.openDoors);
      projected = next;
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

  async function commit(source, attemptId) {
    if (busy || !isCurrent()) return false;
    busy = true;
    try {
      const result = await owner.commit({ actorId, source, sourceRevision: graph.digest, attemptId,
        evidence: attemptId, expectedRevision: projected.revision });
      if (isCurrent()) await refresh();
      return result.ok && !result.replayed;
    } finally {
      busy = false;
    }
  }

  return {
    read: () => projected,
    status: () => projected.quest?.status ?? 'available',
    accept: () => commit(acceptSource, definition.id),
    hasKey: keyId => hasKey(projected.dungeon, keyId),
    openGate(gate) {
      return commit(gate.kind === 'stair-hatch' ? stairSource : doorSource, gate.id);
    },
    readJournal(filter) {
      const entries = projected.quest ? [{ definition, run: projected.quest }] : [];
      return buildAdventureJournal(actorScope, entries, entry => entry === entries[0], filter);
    },
    async recordRoom() {
      if (busy) return false;
      const roomId = room();
      if (!roomId || projected.dungeon.discovered.includes(roomId)) return false;
      return commit(roomSource, roomId);
    },
    dispose: () => owner.close(),
  };
}
