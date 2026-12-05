import { discoveryCatalog, buildAdventureJournal, planDiscoveryProgress } from '../age-of-discovery/discovery-journal.mjs';
import { observeNaturalCave } from '../age-of-discovery/owner-observations.mjs';
import { startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { collides } from '../voxel.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const definition = discoveryCatalog().find(quest => quest.id === 'discovery:quest:first-descent');
const actorId = 'player:first-descent';
const locationId = 'cave:underworld:v41:180:nearby';
const birth = JSON.stringify({ run: null, observation: null });
const acceptSource = 'adventure:quest:accept';
const caveSource = 'adventure:cave:observe';
const passageFloor = -30;
const signedCell = ([x, y, z]) => Number.isSafeInteger(x) && x >= -118 && x <= -105 &&
  y === passageFloor && z === 154;

export function firstDescentLocation(position) {
  if (position?.onGround !== true || Math.abs(position.feet - passageFloor) > .025) return null;
  const cell = [Math.floor(position.x), passageFloor, Math.floor(position.z)];
  return signedCell(cell) ? cell : null;
}

export async function openFirstDescent({ indexedDB, world, readPlayer, readRevision, resident, isCurrent }) {
  const profileId = world.base.generationProfile.generator;
  const scope = { worldId: 'world:' + world.seed, profileId, generation: 'alpha-first-descent' };
  const actorScope = { ...scope, actorId };
  let projected = null, busy = false;

  function frame() {
    const player = readPlayer(), cell = firstDescentLocation(player);
    if (!isCurrent() || !cell || !resident(cell)) return null;
    // The swept player solver can rest a few millionths below an integer
    // floor. Read the same support plane after checking actual body clearance.
    const position = { x: player.x, feet: passageFloor, z: player.z };
    if (collides(world, position.x, passageFloor, position.z) ||
        !collides(world, position.x, passageFloor - .025, position.z)) return null;
    return { ...actorScope, sourceRevision: String(readRevision()), locationId,
      world, position, cell, grounded: true, mode: 'survival', active: true, resident: true };
  }
  function observe() {
    return observeNaturalCave({ read: frame, verifyLocation: current =>
      current.locationId === locationId && current.world === world && world.base.naturalUnderworldCutAt(...current.cell) });
  }
  function validate(raw) {
    if (raw === birth) return true;
    const { run, observation } = JSON.parse(raw);
    if (!validateQuestRun(definition, run) || !Object.keys(actorScope).every(key => actorScope[key] === run.scope[key]))
      return false;
    if (run.status === 'active') return observation === null && run.lastRevision === 1;
    return run.status === 'ready' && observation?.locationId === locationId && observation.id === locationId &&
      observation.revision === run.lastRevision && run.seen.includes(observation.id) &&
      Array.isArray(observation.cell) && observation.cell.length === 3 && signedCell(observation.cell);
  }
  function plan(request, raw) {
    const state = JSON.parse(raw);
    if (request.source === acceptSource) {
      if (raw !== birth || request.evidence !== definition.id || request.expectedRevision !== 0) return null;
      const history = { completed: [], acceptedAfterRevision: request.expectedRevision + 1 };
      const run = startQuest(definition, actorScope, 1, history, witness => witness === history);
      return { claim: definition.id, state: JSON.stringify({ run, observation: null }),
        outcome: JSON.stringify({ kind: 'adventure-quest-accept', questId: definition.id, attempt: 1 }) };
    }
    if (request.source !== caveSource || state.run?.status !== 'active') return null;
    const evidence = observe();
    if (!evidence.ok || request.sourceRevision !== evidence.observation.sourceRevision ||
        request.evidence !== JSON.stringify(evidence.observation)) return null;
    const observation = { ...evidence.observation, id: locationId, locationId,
      sourceType: 'legacy-natural-cave', revision: request.expectedRevision + 1 };
    const undiscovered = { known: false, revision: 0 };
    const result = planDiscoveryProgress(definition, state.run, observation, {
      verifyObservationReceipt: value => value === observation,
      readDiscovery: () => undiscovered,
      verifyDiscoveryState: (location, prior) => location.locationId === locationId && prior === undiscovered,
    });
    if (!result.ok) return null;
    return { claim: locationId, state: JSON.stringify({ run: result.plan.nextQuest, observation }),
      outcome: JSON.stringify(observation) };
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () =>
    ({ ...actorScope, active: isCurrent(), mode: 'survival', writable: isCurrent() }),
    canInitialize: isCurrent, initialState: birth, validateState: validate, plan,
  });
  async function refresh() {
    const result = await owner.read();
    if (!result.ok) return false;
    projected = { ...JSON.parse(result.state), revision: result.revision };
    return true;
  }
  try {
    const current = await owner.read();
    if (!current.ok && (current.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('Adventure journal is unavailable');
  } catch (error) { owner.close(); throw error; }

  async function commit(source, sourceRevision, evidence) {
    if (busy || !isCurrent()) return false;
    busy = true;
    try {
      const result = await owner.commit({ actorId, source, sourceRevision, evidence, expectedRevision: projected.revision,
        attemptId: source === acceptSource ? definition.id : locationId });
      await refresh();
      return result.ok;
    } finally { busy = false; }
  }
  return {
    status: () => projected.run?.status ?? 'available',
    accept: () => commit(acceptSource, '1', definition.id),
    readJournal(filter) {
      const entries = projected.run ? [{ definition, run: projected.run }] : [];
      return buildAdventureJournal(actorScope, entries, row => row === entries[0], filter);
    },
    async recordPassage() {
      if (busy || projected.run?.status !== 'active') return false;
      const evidence = observe();
      return evidence.ok && commit(caveSource, evidence.observation.sourceRevision, JSON.stringify(evidence.observation));
    },
    dispose: () => owner.close(),
  };
}
