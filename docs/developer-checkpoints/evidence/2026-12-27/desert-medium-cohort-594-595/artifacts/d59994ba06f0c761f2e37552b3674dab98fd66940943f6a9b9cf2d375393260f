import { claimPreview } from '../age-of-artifice/lr/loot.mjs';
import { applyPuzzle, initialPuzzleState } from '../forgotten-depths/puzzles.mjs';
import { advanceTrap, initialTrapState } from '../forgotten-depths/traps.mjs';
import { BLOCK, BODY_HEIGHT, BODY_RADIUS, collides, worldKey } from '../voxel.mjs';
import { observeArchipelagoDungeonReward } from '../veilreach-expansion/frontier-archipelago-dungeons.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const actorId = 'player:forgotten-depths';
const puzzleSource = 'dungeon:puzzle:interact';
const doorSource = 'dungeon:concealed-door:reveal';
const rewardSource = 'artifice:loot:dungeon-site';
const warningSource = 'dungeon:trap-observed-verified';
const sameCell = (left, right) => left.every((value, axis) => value === right[axis]);
const isPoint = point => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite);
const near = (body, cell, range) =>
  Math.abs(body[1] - cell[1]) < .035 && Math.hypot(body[0] - cell[0] - .5, body[2] - cell[2] - .5) < range;

function secretApproaches(plan) {
  return plan.secretRooms.flatMap(({ id, door }) => {
    const edge = plan.edges.find(row => row.kind === 'hidden' && row.b === id);
    const outside = plan.rooms.find(room => room.id === edge.a);
    const inside = plan.rooms.find(room => room.id === id);
    const dx = Math.sign(inside.x - outside.x), dz = Math.sign(inside.z - outside.z);
    const middle = axis => Math.floor((Math.min(...door.map(cell => cell[axis])) +
      Math.max(...door.map(cell => cell[axis]))) / 2);
    const x = middle(0), z = middle(2), y = Math.min(...door.map(cell => cell[1]));
    // Hidden connections can be stepped. Resolve the actual clear footing on the original parent side.
    const stands = [];
    for (const distance of [1, 2, 3]) for (const level of [0, -1, 1, -2, 2]) {
      const px = x - dx * distance, pz = z - dz * distance, feet = y + level;
      if (plan.closedCell(px, feet - 1, pz) !== BLOCK.AIR && plan.closedCell(px, feet, pz) === BLOCK.AIR &&
          plan.closedCell(px, feet + 1, pz) === BLOCK.AIR) stands.push([px, feet, pz]);
    }
    return stands.length ? [{ id, door, stands }] : [];
  });
}

function rewardStock(plan, seed) {
  const itemId = plan.reward.item, sourceRef = plan.id + ':' + plan.reward.room;
  const inventory = { revision: 0, stock: {}, capacity: { [itemId]: 1 }, claimed: [] };
  const table = { schemaVersion: 1, authority: 'isolated-candidate',
    id: 'artifice:loot:' + plan.id.slice('veilreach:'.length), sourceRef, rolls: 1,
    entries: [{ itemId, weight: 1, min: 1, max: 1 }] };
  const result = claimPreview(inventory, { authority: 'isolated-preview', sourceRef, claimId: sourceRef,
    expectedRevision: 0, seed: 'world:' + seed }, table, [itemId], [sourceRef]);
  return result.ok ? { inventory: result.state, awards: result.receipt.awards } : null;
}

export async function openFrontierDungeon({ indexedDB, world, readPlayer, resident, isCurrent, onOpen, readTrapWarning }) {
  const base = world.base ?? world, plan = base.celestialFrontierDungeon;
  if (!plan || !isCurrent()) return null;
  const profile = base.upperSourceProfile, spec = plan.puzzle, reward = rewardStock(plan, base.seed);
  if (!reward) return null;
  const scope = { worldId: 'world:' + base.seed, profileId: base.generationProfile.generator, generation: profile.sourceVersion };
  const native = plan.closedCell;
  const source = { dungeon: plan, profile, get: native };
  const doors = secretApproaches(plan);
  const chamber = plan.rooms.find(room => room.id === plan.reward.room);
  const workshop = plan.rooms.find(room => room.id === spec.roomId);
  const weighted = spec.kind === 'weighted-pedestals';
  const warningTrap = plan.id === 'veilreach:cradle-refuge' ? plan.trap : null;
  const initial = { progress: initialPuzzleState(spec), openDoors: [], inventory: null };
  const rawInitial = JSON.stringify(initial);
  const stable = cell => resident(cell) && !world.edits?.has(worldKey(...cell)) &&
    !world.getPack2State?.(...cell) && !world.pack3Runtime?.get?.(cell) &&
    !world.manual14Layer?.get?.(cell) && !world.pack5Layer?.cell?.(cell) && world.get(...cell) === native(...cell);

  function validWarning(warning, live) {
    if (!warningTrap || warning?.id !== warningTrap.id || Object.keys(warning).length !== 4 || warning.family !== warningTrap.family ||
        !Number.isSafeInteger(warning.cycle) || warning.cycle < 1 || !isPoint(warning.position)) return false;
    const [x, feet, z] = warning.position, h = Math.round(feet);
    if (Math.abs(feet - h) > .045) return false;
    const cells = [-1, 0, 1].map(dy => [Math.floor(x), h + dy, Math.floor(z)]);
    if (native(...cells[0]) === BLOCK.AIR || cells.slice(1).some(cell => native(...cell) !== BLOCK.AIR) ||
        live && !cells.every(stable)) return false;
    const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
    return advanceTrap(warningTrap, initialTrapState(), { tick: 0, body, readCell: native }).cues.includes('warning');
  }

  function actionAt(state) {
    const player = isCurrent() ? readPlayer() : null;
    if (!player?.onGround || collides(world, player.x, player.feet, player.z) ||
        !collides(world, player.x, player.feet - .002, player.z)) return null;
    const body = [player.x, player.feet, player.z], stance = [
      Math.floor(player.x), Math.floor(player.feet + .025), Math.floor(player.z),
    ];
    if (!stable([stance[0], stance[1] - 1, stance[2]])) return null;
    if (!state.progress.solved) {
      if (weighted && near(body, workshop.point, 1.2) && spec.stations.every(row => resident(row.cell))) {
        const weights = spec.stations.map(row => world.get(...row.cell));
        return { source: puzzleSource, station: null, body, weights, clue: spec.clue };
      }
      const station = !weighted && spec.stations.find(row => near(body, row.cell, .65) && stable(row.cell));
      return station ? { source: puzzleSource, station: station.id, body, clue: spec.clue } : null;
    }
    const door = doors.find(row => !state.openDoors.includes(row.id) && row.stands.some(stand => near(body, stand, .36)));
    if (door?.door.every(stable)) return { source: doorSource, station: door.id, body };
    const witnessed = !state.inventory && observeArchipelagoDungeonReward({ source, world, player,
      isResident: (...cell) => resident(cell), verifyPuzzleSettlement: () => state.openDoors.includes(chamber.id) });
    return witnessed ? { source: rewardSource, station: chamber.id, body, item: witnessed.item } : null;
  }

  function operationId(action, state) {
    if (action.source === puzzleSource) return spec.id + '/' + (state.progress.revision + 1);
    return action.source === rewardSource ? plan.id + ':' + chamber.id : 'concealed:' + action.station;
  }

  function transition(state, action, read) {
    const { source, station, body, weights } = action;
    if (!isPoint(body)) return null;
    if (source === puzzleSource) {
      const stand = weighted ? workshop.point : spec.stations.find(row => row.id === station)?.cell;
      if (!stand || state.progress.solved || !near(body, stand, weighted ? 1.2 : .65)) return null;
      if (weighted && (!Array.isArray(weights) || weights.length !== 4 ||
          weights.some(id => ![BLOCK.AIR, 3, 4, 8].includes(id)))) return null;
      const observation = { type: weighted ? 'inspect-weights' : 'interact', station, body,
        expectedRevision: state.progress.revision };
      const reader = weighted ? (...cell) => {
        const index = spec.stations.findIndex(row => sameCell(row.cell, cell));
        return index >= 0 ? weights[index] : read(...cell);
      } : read;
      const step = applyPuzzle(spec, state.progress, observation, reader);
      if (step.state.revision === state.progress.revision) return null;
      return { state: { ...state, progress: step.state },
        outcome: { kind: step.solvedNow ? 'dungeon-puzzle-solved' : 'dungeon-puzzle-progress', station, progress: step.state } };
    }
    if (!state.progress.solved) return null;
    if (source === doorSource) {
      const door = doors.find(row => row.id === station);
      if (!door || state.openDoors.includes(station) || !door.stands.some(stand => near(body, stand, .36))) return null;
      return { state: { ...state, openDoors: [...state.openDoors, station] },
        outcome: { kind: 'dungeon-concealed-door-revealed', edgeId: station, remove: door.door,
          layoutDigest: profile.sourceVersion } };
    }
    if (source !== rewardSource || station !== chamber.id || state.inventory ||
        !state.openDoors.includes(station) || !near(body, chamber.point, .5)) return null;
    return { state: { ...state, inventory: reward.inventory },
      outcome: { kind: 'dungeon-reward-taken', room: chamber.id, awards: reward.awards } };
  }

  function stateIsValid(raw) {
    try {
      const state = JSON.parse(raw), p = state.progress;
      return Object.keys(state).length === 3 && Object.keys(p).length === 5 && p.id === spec.id &&
        Number.isSafeInteger(p.revision) && p.revision >= 0 && Number.isInteger(p.step) && p.step >= 0 && p.step <= 4 &&
        p.dials.length === 4 && p.dials.every(value => Number.isInteger(value) && value >= 0 && value <= 3) &&
        typeof p.solved === 'boolean' && Array.isArray(state.openDoors) && new Set(state.openDoors).size === state.openDoors.length &&
        state.openDoors.every(id => p.solved && doors.some(door => door.id === id)) &&
        (state.inventory === null || state.openDoors.includes(chamber.id) &&
          JSON.stringify(state.inventory) === JSON.stringify(reward.inventory));
    } catch { return false; }
  }

  function requestAction(request) {
    const { station, body, weights } = JSON.parse(request.evidence);
    return { source: request.source, station, body, weights };
  }

  function applyWarning(rawEvidence, live) {
    const warning = JSON.parse(rawEvidence);
    if (!validWarning(warning, live)) return null;
    if (live && JSON.stringify(readTrapWarning?.()) !== rawEvidence) return null;
    return { claim: warningTrap.id, outcome: rawEvidence };
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, initialState: rawInitial, validateState: stateIsValid,
    canInitialize: isCurrent,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
    plan(request, raw) {
      if (request.source === warningSource) {
        if (request.actorId !== actorId || request.sourceRevision !== profile.sourceVersion ||
            request.attemptId !== warningTrap?.id) return null;
        const result = applyWarning(request.evidence, true);
        return result && { ...result, state: raw };
      }
      const state = JSON.parse(raw), live = actionAt(state), action = requestAction(request);
      if (!live || request.actorId !== actorId || request.sourceRevision !== profile.sourceVersion ||
          live.source !== action.source || live.station !== action.station ||
          !isPoint(action.body) || Math.hypot(...action.body.map((value, axis) => value - live.body[axis])) > .15 ||
          JSON.stringify(action.weights) !== JSON.stringify(live.weights) || request.attemptId !== operationId(action, state)) return null;
      const applied = transition(state, action, (...cell) => resident(cell) ? world.get(...cell) : null);
      return applied && { claim: request.attemptId, state: JSON.stringify(applied.state), outcome: JSON.stringify(applied.outcome) };
    },
  });
  if (!owner) return null;

  let current = null, pending = false;
  async function refresh() {
    const saved = await owner.snapshot();
    if (!saved.ok || !isCurrent()) return false;
    const aggregate = JSON.parse(saved.raw);
    let state = initial;
    let puzzleReceipt = null, rewardReceipt = null, warningReceipt = null;
    for (const { request, claim, outcome, revision } of aggregate.receipts) {
      if (request.source === warningSource) {
        const warning = applyWarning(request.evidence, false);
        if (!warning || warningReceipt || request.actorId !== actorId || request.sourceRevision !== profile.sourceVersion ||
            request.attemptId !== claim || warning.claim !== claim || warning.outcome !== outcome) return false;
        warningReceipt = Object.freeze({ revision, claim });
        continue;
      }
      const action = requestAction(request), applied = transition(state, action, native);
      if (!applied || request.actorId !== actorId || request.sourceRevision !== profile.sourceVersion ||
          request.attemptId !== claim || claim !== operationId(action, state) || JSON.stringify(applied.outcome) !== outcome) return false;
      if (applied.outcome.kind === 'dungeon-puzzle-solved') puzzleReceipt = Object.freeze({ revision, claim });
      if (applied.outcome.kind === 'dungeon-reward-taken') rewardReceipt = Object.freeze({ revision, claim });
      state = applied.state;
    }
    if (JSON.stringify(state) !== aggregate.state) return false;
    const evidence = puzzleReceipt ? Object.freeze({
      scope: Object.freeze({ ...scope, actorId }),
      dungeonId: plan.id,
      puzzle: puzzleReceipt,
      reward: rewardReceipt,
      ...(warningReceipt ? { warning: warningReceipt } : {}),
    }) : null;
    current = { state, revision: saved.revision, evidence, warned: Boolean(warningReceipt) };
    const removals = plan.projectDoors(state.openDoors);
    if (removals.length) onOpen(removals);
    return true;
  }

  try {
    const existing = await owner.read();
    if (!existing.ok && (existing.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh()) {
      owner.close();
      return null;
    }
  } catch (error) {
    owner.close();
    throw error;
  }

  const interaction = () => current && !pending ? actionAt(current.state) : null;
  return Object.freeze({
    interaction, read: () => current?.state ?? null,
    settlementEvidence: () => isCurrent() && (current?.evidence?.reward || current?.evidence?.warning) ? current.evidence : null,
    questEvidence: () => isCurrent() ? current?.evidence ?? null : null,
    watchProgress: () => isCurrent() && current ? { revision: current.revision, evidence: current.evidence } : null,
    recordTrapWarning() {
      if (!warningTrap || !current || current.warned || pending || !isCurrent()) return null;
      const warning = readTrapWarning?.();
      if (!validWarning(warning, true)) return null;
      const request = { actorId, source: warningSource, sourceRevision: profile.sourceVersion,
        attemptId: warningTrap.id, expectedRevision: current.revision, evidence: JSON.stringify(warning) };
      pending = true;
      return owner.commit(request).catch(() => owner.recover(request)).then(async result =>
        await refresh() && result.ok).finally(() => { pending = false; });
    },
    async use() {
      const action = interaction();
      if (!action) return null;
      const { station, body, weights } = action;
      const request = { actorId, source: action.source, sourceRevision: profile.sourceVersion,
        attemptId: operationId(action, current.state), expectedRevision: current.revision,
        evidence: JSON.stringify({ station, body, weights }) };
      pending = true;
      try {
        const result = await owner.commit(request).catch(() => null);
        const recovered = result?.ok ? result : await owner.recover(request);
        return await refresh() && recovered.ok ? JSON.parse(recovered.receipt.outcome) : null;
      } finally { pending = false; }
    },
    dispose() { current = null; owner.close(); },
  });
}

