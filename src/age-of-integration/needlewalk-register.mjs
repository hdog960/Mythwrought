import { applyPuzzle, initialPuzzleState } from '../forgotten-depths/puzzles.mjs';
import { awardNeedlewalkLevel, surveyorsSpiritLevel } from '../age-of-artifice/lr/needlewalk-surveyors-level.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { observeNeedlewatchRelay } from '../veilreach-expansion/needlewatch-source.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const actorId = 'player:forgotten-depths';
const puzzleSource = 'dungeon:puzzle:interact';
const doorSource = 'dungeon:concealed-door:reveal';
const rewardSource = 'artifice:loot:dungeon-site';
const panelId = 'concealed-stone';
const relaySource = 'adventure:inscription:needlewatch-relay';
const relayId = 'needlewatch-relay';

export async function openNeedlewalkRegister({ indexedDB, world, readPlayer, resident, isCurrent, onOpen }) {
  const base = world.base ?? world;
  const vault = base.celestialFrontierNeedlewalkVault;
  if (!vault || !isCurrent()) return null;
  const spec = vault.puzzle, { sourceVersion } = vault;
  const scope = { worldId: 'world:' + base.seed, profileId: base.generationProfile.generator, generation: sourceVersion };
  const initialState = { progress: initialPuzzleState(spec), openDoors: [] };
  const native = (...point) => base.naturalAndLandmarkBlock(...point);
  const read = (...point) => resident(point) ? world.get(...point) : null;
  const doorStance = [vault.hiddenDoor[0], vault.hiddenDoor[1], vault.hiddenDoor[2] - 1];
  const aerie = base.celestialFrontierNeedlewalk;
  const relay = base.celestialFrontierNeedlewatchRelay;
  const chamber = vault.rooms.find(room => room.id === vault.reward.source);
  if (!aerie || !chamber || chamber.role !== 'secret') return null;
  const [minX, minZ, maxX, maxZ] = chamber.bounds;
  const relicStance = [aerie.x + Math.floor((minX + maxX) / 2), doorStance[1], aerie.z + Math.floor((minZ + maxZ) / 2)];
  const award = awardNeedlewalkLevel(base.seed, vault);
  if (!award) return null;
  const feetOf = body => [Math.floor(body[0]), Math.floor(body[1] + .025), Math.floor(body[2])];
  const pointIs = (a, b) => a.length === b.length && a.every((value, axis) => value === b[axis]);

  const relayOutcome = () => ({ kind: 'needlewatch-inscription-read', landmark: relayId,
    text: relay.inscription, point: relay.sightingLine });

  function validState(raw) {
    try {
      const state = JSON.parse(raw), p = state?.progress;
      return Object.keys(state).length === 2 + Number(Boolean(state.inventory)) + Number(state.relayInscription !== undefined) &&
        (state.relayInscription === undefined || relay?.inscription === state.relayInscription) &&
        (!state.inventory || state.openDoors.length === 1 && JSON.stringify(state.inventory) === JSON.stringify(award.inventory)) &&
        Object.keys(p).length === 5 && p.id === spec.id && p.step === 0 &&
        Number.isSafeInteger(p.revision) && p.revision >= 0 && p.dials.length === spec.target.length &&
        p.dials.every(value => Number.isInteger(value) && value >= 0 && value <= 3) &&
        typeof p.solved === 'boolean' && p.solved === pointIs(p.dials, spec.target) &&
        Array.isArray(state.openDoors) && (state.openDoors.length === 0 ||
          state.openDoors.length === 1 && state.openDoors[0] === panelId && p.solved);
    } catch { return false; }
  }

  function currentBody() {
    const p = isCurrent() ? readPlayer() : null;
    if (p?.onGround !== true || collides(world, p.x, p.feet, p.z) || !collides(world, p.x, p.feet - .002, p.z)) return null;
    return [p.x, p.feet, p.z];
  }

  function eligibleStation(body, cell) {
    return Math.abs(body[1] - cell[1]) < .035 && Math.hypot(body[0] - cell[0] - .5, body[2] - cell[2] - .5) < .65;
  }

  function observe(state) {
    const body = currentBody();
    if (!body) return null;
    if (relay?.inscription && observeNeedlewatchRelay(world,
      { x: body[0], feet: body[1], z: body[2], onGround: true }, (...cell) => resident(cell))) {
      return { source: relaySource, station: relayId, inscription: relay.inscription, body };
    }
    const stance = feetOf(body);
    const support = [stance[0], stance[1] - 1, stance[2]];
    if (read(...support) === BLOCK.AIR || read(...support) !== native(...support) ||
        world.edits?.has(worldKey(...support))) return null;
    if (!state.progress.solved) {
      const index = spec.stations.findIndex(row => eligibleStation(body, row.cell) && read(...row.cell) === BLOCK.AIR);
      if (index < 0) return null;
      const station = spec.stations[index];
      return { source: puzzleSource, station: station.id, clue: spec.clues[index], body };
    }
    if (state.openDoors.length) {
      if (state.inventory || !pointIs(stance, relicStance) || Math.abs(body[1] - relicStance[1]) >= .035 ||
          [stance,[stance[0],stance[1]+1,stance[2]]].some(cell=>read(...cell)!==BLOCK.AIR||
            native(...cell)!==BLOCK.AIR||world.edits?.has(worldKey(...cell)))) return null;
      return { source: rewardSource, station: chamber.id, item: surveyorsSpiritLevel, body };
    }
    if (!pointIs(stance, doorStance) || Math.abs(body[1] - doorStance[1]) >= .035 ||
        vault.hiddenPanel.some(cell => read(...cell) === BLOCK.AIR || read(...cell) !== native(...cell) ||
          world.edits?.has(worldKey(...cell)))) return null;
    return { source: doorSource, station: panelId, body };
  }

  const attemptId = (action, state) => action.source === relaySource ? relayId + ':inscription' : action.source === rewardSource ? vault.id + ':' + chamber.id :
    action.source === doorSource ? panelId : spec.id + '/' + (state.progress.revision + 1);
  function transition(state, operation, readCell) {
    const { source, station, body } = operation;
    if (!Array.isArray(body) || body.length !== 3 || !body.every(Number.isFinite)) return null;
    if (source === relaySource) {
      if (!relay?.inscription || state.relayInscription !== undefined || station !== relayId ||
          !pointIs(feetOf(body), relay.sightingLine) || Math.abs(body[1] - relay.sightingLine[1]) >= .025) return null;
      return { state: { ...state, relayInscription: relay.inscription }, outcome: relayOutcome() };
    }
    if (source === puzzleSource) {
      const dial = spec.stations.find(row => row.id === station);
      if (!dial || state.openDoors.length || !eligibleStation(body, dial.cell)) return null;
      const next = applyPuzzle(spec, state.progress, { type: 'interact', body, station,
        expectedRevision: state.progress.revision }, readCell);
      if (next.state.revision === state.progress.revision) return null;
      return { state: { ...state, progress: next.state },
        outcome: { kind: next.solvedNow ? 'dungeon-puzzle-solved' : 'dungeon-puzzle-progress', station, progress: next.state } };
    }
    if (source === rewardSource) {
      if (station !== chamber.id || state.inventory || !state.progress.solved || !state.openDoors.includes(panelId) ||
          !pointIs(feetOf(body), relicStance) || Math.abs(body[1] - relicStance[1]) >= .035) return null;
      return { state: { ...state, inventory: award.inventory },
        outcome: { kind: 'dungeon-reward-taken', room: chamber.id, awards: award.awards } };
    }
    if (source !== doorSource || station !== panelId || !state.progress.solved || state.openDoors.length ||
        !pointIs(feetOf(body), doorStance) || Math.abs(body[1] - doorStance[1]) >= .035) return null;
    return { state: { ...state, openDoors: [panelId] },
      outcome: { kind: 'dungeon-concealed-door-revealed', edgeId: panelId, remove: vault.hiddenPanel, layoutDigest: sourceVersion } };
  }

  const plan = (request, raw) => {
    const state = JSON.parse(raw), live = observe(state);
    if (!live || request.actorId !== actorId || request.sourceRevision !== sourceVersion ||
        request.source !== live.source || request.attemptId !== attemptId(live, state)) return null;
    const witness = JSON.parse(request.evidence);
    if (witness.station !== live.station || !Array.isArray(witness.body) || witness.body.length !== 3 ||
        Math.hypot(...live.body.map((value, axis) => value - witness.body[axis])) > .15) return null;
    const next = transition(state, { source: live.source, station: witness.station, body: witness.body }, read);
    return next && { claim: request.attemptId, state: JSON.stringify(next.state), outcome: JSON.stringify(next.outcome) };
  };
  const owner = await openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
    canInitialize: isCurrent, initialState: JSON.stringify(initialState), validateState: validState, plan,
  });
  if (!owner) return null;

  function verify(raw) {
    const { receipts, state } = JSON.parse(raw);
    let replay = initialState;
    for (const receipt of receipts) {
      const { request, claim, outcome } = receipt;
      const evidence = JSON.parse(request.evidence);
      const operation = { source: request.source, station: evidence.station, body: evidence.body };
      const next = transition(replay, operation, native);
      if (!next || request.actorId !== actorId || request.sourceRevision !== sourceVersion ||
          claim !== attemptId(operation, replay) || request.attemptId !== claim ||
          JSON.stringify(next.outcome) !== outcome) return null;
      replay = next.state;
    }
    return JSON.stringify(replay) === state ? replay : null;
  }

  let current = null;
  async function refresh() {
    const saved = await owner.snapshot();
    const state = saved.ok && verify(saved.raw);
    if (!state || !isCurrent()) return false;
    current = { state, revision: saved.revision };
    if (state.openDoors.length) onOpen(vault.projectOpenDoor());
    return true;
  }
  try {
    const initial = await owner.read();
    if (!initial.ok && (initial.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh()) {
      owner.close();
      return null;
    }
  } catch (error) {
    owner.close();
    throw error;
  }
  let pending = false;
  const interaction = () => !pending && current ? observe(current.state) : null;
  return Object.freeze({
    interaction, read: () => current?.state ?? null,
    level: () => current?.state.inventory?.stock[surveyorsSpiritLevel.id] === 1 ? surveyorsSpiritLevel : null,
    async use() {
      const live = interaction();
      if (!live) return null;
      if (live.source === relaySource && current.state.relayInscription) return relayOutcome();
      const request = { actorId, source: live.source, sourceRevision: sourceVersion,
        attemptId: attemptId(live, current.state), expectedRevision: current.revision,
        evidence: JSON.stringify({ station: live.station, body: live.body }) };
      pending = true;
      try {
        const result = await owner.commit(request).catch(() => null);
        const recorded = result?.ok ? result : await owner.recover(request);
        const refreshed = await refresh();
        return recorded.ok && refreshed ? JSON.parse(recorded.receipt.outcome) : null;
      } finally { pending = false; }
    },
    dispose() { current = null; owner.close(); },
  });
}
