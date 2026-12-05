import { observeDungeonRoom } from '../age-of-discovery/dungeon-exploration.mjs';
import { graphStateBinding } from '../forgotten-depths/graph.mjs';
import { STATE_FIELDS, validateDungeonState } from '../forgotten-depths/state.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const generation = 'fd-v41-relocated-candidate-r1';
const actorId = 'player:forgotten-depths';
const source = 'adventure:dungeon-room:observe';

export async function openForgottenDepthsDiscovery({ indexedDB, world, readPlayer, resident, isCurrent }) {
  const { graph, roomAt } = world.forgottenDepthsLayout;
  const profileId = world.base.generationProfile.generator;
  const scope = { worldId: 'world:' + world.seed, profileId, generation };
  const actorScope = { ...scope, actorId };
  const binding = graphStateBinding(graph, { profile: profileId, sourceVersion: generation });
  const canonical = state => validateDungeonState(state, binding.identity, binding.catalog);
  const initialState = JSON.stringify(canonical({ schema: 1, ...binding.identity,
    ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
  }));
  let projected = null, busy = false;

  function room() {
    if (!isCurrent()) return null;
    const presence = roomAt(readPlayer());
    return presence && resident(presence.cell) ? presence.id : null;
  }

  function plan(request, raw) {
    if (request.source !== source || request.sourceRevision !== graph.digest ||
        request.evidence !== request.attemptId || room() !== request.attemptId) return null;
    const roomId = request.attemptId;
    const previous = canonical(JSON.parse(raw));
    if (previous.discovered.includes(roomId)) return null;
    const dungeon = canonical({ ...previous, discovered: [...previous.discovered, roomId] });
    const result = observeDungeonRoom({ graph, binding, roomId, host: {
      read: () => room() === roomId ? { scope: actorScope, sourceRevision: graph.digest, layoutDigest: graph.digest,
        mode: 'survival', active: true, resident: true, roomId, dungeon } : null,
      verifyBinding: (candidate, sourceBinding) => candidate === graph && sourceBinding === binding,
      verifyPresence: (_, observedRoom) => room() === observedRoom.id,
    } });
    if (!result.ok) return null;
    return { claim: result.observation.semanticId, state: JSON.stringify(dungeon),
      outcome: JSON.stringify(result.observation) };
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, initialState, canInitialize: isCurrent,
    readContext: () => ({ ...actorScope, active: isCurrent(), writable: isCurrent(), mode: 'survival' }),
    validateState: raw => JSON.stringify(canonical(JSON.parse(raw))) === raw,
    plan,
  });
  async function refresh() {
    const result = await owner.read();
    if (result.ok) projected = { revision: result.revision, dungeon: canonical(JSON.parse(result.state)) };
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

  return {
    read: () => projected,
    async recordRoom() {
      if (busy) return false;
      const roomId = room();
      if (!roomId || projected.dungeon.discovered.includes(roomId)) return false;
      busy = true;
      try {
        const result = await owner.commit({ actorId, source, sourceRevision: graph.digest, attemptId: roomId,
          evidence: roomId, expectedRevision: projected.revision });
        if (isCurrent()) await refresh();
        return result.ok && !result.replayed;
      } finally {
        busy = false;
      }
    },
    dispose: () => owner.close(),
  };
}
