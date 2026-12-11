import { advanceDeception, encodeDeceptionCheckpoint, initialDeception, MIMIC_COFFER_MODEL,
  restoreDeception, restoreDeceptionWithReceipt } from '../forgotten-depths/deceptions.mjs';
import { FD_SPECIES } from '../forgotten-depths/encounters.mjs';
import { aimedCreature } from '../mobs/behavior.mjs';
import { BLOCK, raycast } from '../voxel.mjs';
import { readDungeonDeceptionBudget } from './forgotten-depths-ambush-doors.mjs';

const source = 'dungeon:mimic-chest:admit-actor';
const cofferHeight = .65 * FD_SPECIES.find(({ id }) => id === 'fd-species:dungeon-mimic').height;
const cofferSpecies = Object.freeze({ id: MIMIC_COFFER_MODEL, body: Object.freeze({ height: cofferHeight }) });

export function createForgottenDepthsMimicChests({ world, readPlayer, readEncounterEngine, resident, isCurrent, notify }) {
  const { mimicChests, binding, roomAt } = world.forgottenDepthsLayout;
  const specs = new Map(mimicChests.map(spec => [spec.id, spec]));
  const revision = () => binding.identity.layoutDigest;
  const claimFor = id => binding.identity.dungeonId + '/' + revision() + '/' + id + ':actor';
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;
  const ownership = () => null;
  let active = null;

  function observation(dungeon, spec, tick) {
    const player = isCurrent() ? readPlayer() : null, room = roomAt(player);
    if (room?.id !== spec.roomId || !dungeon.discovered.includes(room.id) || !resident(room.cell)) return null;
    const floor = room.cell[1], feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    return { ...spec.identity, id: spec.id, revision: revision(), tick, body: [player.x, feet, player.z] };
  }

  function clearSocket(spec) {
    return spec.socket.air.every(cell => read(...cell) === BLOCK.AIR) &&
      spec.socket.support.every(cell => [BLOCK.STONE, BLOCK.DEEPSTONE].includes(read(...cell)));
  }

  function disguises(dungeon, admissions) {
    return mimicChests.flatMap(spec => {
      if (admissions.some(record => record.id === spec.id) || !observation(dungeon, spec, 0) || !clearSocket(spec)) return [];
      return [{ id: spec.id, species: cofferSpecies, position: spec.socket.center, yaw: 0, velocity: [0, 0, 0],
        state: 'idle', visual: active?.spec === spec ? 'prepare-attack' : '' }];
    });
  }

  function interaction(dungeon, admissions, aim) {
    if (!aim || active) return null;
    const focused = aimedCreature(disguises(dungeon, admissions), { lineOfSight(from, to) {
      const direction = to.map((coordinate, axis) => coordinate - from[axis]);
      return !raycast(world, from, direction, Math.hypot(...direction));
    } }, aim.eye, aim.forward);
    const spec = focused && specs.get(focused.id);
    if (!spec) return null;
    const event = { ...observation(dungeon, spec, 0), type: 'inspect' };
    const result = advanceDeception(spec, initialDeception(spec), event, read, ownership, revision, witness => witness === event);
    return result.cue ? { spec, state: result.state } : null;
  }

  function begin(dungeon, admissions, aim) {
    if (active) return;
    active = interaction(dungeon, admissions, aim);
    if (active) notify('The coffer twitches');
  }

  function propose(dungeon, spec, state, tick) {
    const observed = observation(dungeon, spec, tick);
    const engine = observed && readEncounterEngine();
    if (!observed || !clearSocket(spec)) return null;
    const event = { ...observed, budget: engine ? readDungeonDeceptionBudget(engine) : null };
    const result = advanceDeception(spec, state, event, read, ownership, revision, witness => witness === event);
    return { result, event };
  }

  function step(dungeon, submit) {
    if (!active || active.intent) return;
    const { spec, state } = active;
    const proposal = propose(dungeon, spec, state, state.tick + 1);
    if (!proposal || proposal.result.state.phase === 'ready') { active = null; return; }
    const { result } = proposal;
    if (!result.actor) { active.state = result.state; return; }
    const pending = { spec, state: result.state, intent: result.actor };
    active = pending;
    void submit(source, spec.id, JSON.stringify(pending.intent)).catch(() => {
      if (isCurrent()) notify('Forgotten Depths records are unavailable');
    }).finally(() => { if (active === pending) active = null; });
  }

  function requestFromReceipt(dungeon, spec, state) {
    const ready = { ...state, phase: 'ready-actor', tick: state.tick - 1, proposal: null };
    return propose(dungeon, spec, ready, state.tick);
  }

  function settle(request, dungeon, admissions) {
    const id = request.attemptId;
    if (active?.spec.id !== id || !active.intent || admissions.some(record => record.id === id)) return null;
    const { spec, state } = active;
    const proposal = requestFromReceipt(dungeon, spec, state);
    if (!proposal?.result.actor || request.evidence !== JSON.stringify(proposal.result.actor)) return null;
    const actor = proposal.result.actor;
    const receipt = { id: actor.id, actorId: actor.actorId, speciesId: spec.speciesId,
      status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1) };
    const event = { ...proposal.event, tick: proposal.event.tick + 1, receipt };
    const result = advanceDeception(spec, state, event, read, ownership, revision, witness => witness === event, proof => proof === receipt);
    if (result.state.phase !== 'spent') return null;
    const record = { id, checkpoint: encodeDeceptionCheckpoint(spec, result.state), receipt };
    return { claim: claimFor(id), record, outcome: JSON.stringify({ kind: 'dungeon-mimic-chest-admitted', record }) };
  }

  function verifiedAdmissions(dungeon, admissions, aggregate) {
    if (!Array.isArray(admissions) || admissions.length > specs.size ||
        aggregate.receipts.filter(entry => entry.request.source === source).length !== admissions.length) return false;
    const seen = new Set();
    return admissions.every(record => {
      const { id, checkpoint, receipt } = record;
      const spec = specs.get(id);
      if (!spec || !dungeon.discovered.includes(spec.roomId) || seen.has(id) || !/^gi2:[1-9][0-9]{0,6}$/.test(receipt?.receiptId)) return false;
      const state = restoreDeceptionWithReceipt(spec, checkpoint, () => receipt, proof => proof === receipt);
      if (state.phase !== 'spent' || state.tick <= spec.warning || state.serial !== 1) return false;
      const intent = { id: receipt.id, actorId: receipt.actorId, speciesId: spec.speciesId, roomId: spec.roomId,
        center: spec.socket.center, body: spec.socket.body, sourceRevision: revision(), tick: state.tick - 1 };
      const entry = aggregate.receipts[Number(receipt.receiptId.slice(4)) - 1];
      seen.add(id);
      return entry?.request.source === source && entry.request.attemptId === id &&
        entry.request.sourceRevision === revision() && entry.request.evidence === JSON.stringify(intent) &&
        entry.claim === claimFor(id) && entry.outcome === JSON.stringify({ kind: 'dungeon-mimic-chest-admitted', record });
    });
  }

  function readActor(id, dungeon, admissions) {
    const record = admissions.find(candidate => candidate.id === id);
    const spec = specs.get(id);
    if (!record || !spec) return null;
    const state = restoreDeception(spec, record.checkpoint);
    return requestFromReceipt(dungeon, spec, { ...state, tick: state.tick - 1 })?.result.actor ?? null;
  }

  return { source, disguises, interaction, begin, step, settle, readActor, verifiedAdmissions };
}
