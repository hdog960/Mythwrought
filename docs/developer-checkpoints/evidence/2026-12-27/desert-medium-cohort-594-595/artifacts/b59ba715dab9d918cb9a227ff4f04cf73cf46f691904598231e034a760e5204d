import { advanceDeception, encodeDeceptionCheckpoint, initialDeception, restoreAmbushWithReceipts, restoreDeception } from '../forgotten-depths/deceptions.mjs';
import { isGeneratedDungeonGenerator } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';

const source = 'dungeon:ambush:open-alcove';
const actorSource = 'dungeon:ambush:admit-actor';

export function readDungeonDeceptionBudget(engine) {
  const { total: live, awake } = engine.counts();
  const actors = engine.all();
  const occupied = actors.map(({ position: [x, y, z], species: { body: { radius, height } } }) =>
    [x - radius, y, z - radius, x + radius, y + height, z + radius]);
  return { live, awake, occupied, ids: actors.map(({ id }) => id) };
}

export function createForgottenDepthsAmbushDoors({ world, readPlayer, readAmbush, readEncounterEngine = () => null,
  resident, isCurrent, notify }) {
  const { ambushes, roomAt, readAmbushDoor, binding } = world.forgottenDepthsLayout;
  const specs = new Map(ambushes.map(spec => [spec.id, spec]));
  const revision = () => binding.identity.layoutDigest;
  const generated = isGeneratedDungeonGenerator(binding.identity.profile);
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;
  let active = null;

  function validate(dungeon, records) {
    if (!Array.isArray(records) || records.length > specs.size) return false;
    const seen = new Set();
    for (const { id, checkpoint, receipt } of records) {
      const spec = specs.get(id);
      if (!spec || seen.has(id) || !dungeon.discovered.includes(spec.roomId)) return false;
      const state = restoreDeception(spec, checkpoint);
      if (state.phase !== 'ready-actor' || receipt?.sourceRevision !== revision() || receipt.status !== 'committed' ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.tick !== state.tick - 1 ||
          receipt.id !== JSON.stringify([spec.identity, id, state.serial, 'door']) ||
          JSON.stringify(receipt.remove) !== JSON.stringify(spec.door)) return false;
      seen.add(id);
    }
    return true;
  }

  function verifiedSnapshot(records, aggregate) {
    return records.every(record => {
      const spec = specs.get(record.id);
      const entry = aggregate.receipts[Number(record.receipt.receiptId.slice(4)) - 1];
      if (entry?.request.source !== source || entry.request.attemptId !== spec.id ||
          JSON.stringify(JSON.parse(entry.outcome).record) !== JSON.stringify(record) ||
          !spec.door.every(cell => readAmbushDoor(spec, ...cell))) return false;
      const cells = new Set(spec.door.map(String));
      const settled = restoreAmbushWithReceipts(spec, record.checkpoint, () => record.receipt, () => null,
        (...cell) => cells.has(String(cell)) ? BLOCK.AIR : world.get(...cell),
        (...cell) => cells.has(String(cell)) ? 'unmodified-air' : null,
        revision, receipt => receipt === record.receipt);
      return settled.phase === 'ready-actor';
    });
  }

  function observe(spec, dungeon, tick) {
    const player = isCurrent() ? readPlayer() : null, presence = roomAt(player);
    if (presence?.id !== spec.roomId || !dungeon.discovered.includes(spec.roomId) ||
        !resident(presence.cell) || !spec.door.every(resident)) return null;
    const floor = presence.cell[1];
    const feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    return { ...spec.identity, id: spec.id, revision: revision(), tick, body: [player.x, feet, player.z] };
  }

  function actorProposal(spec, dungeon, door) {
    const engine = readEncounterEngine();
    if (!engine || !spec.door.every(cell => readAmbushDoor(spec, ...cell) === 'unmodified-air')) return null;
    const state = restoreDeception(spec, door.checkpoint);
    const observation = observe(spec, dungeon, state.tick + 1);
    if (!observation) return null;
    const event = { ...observation, budget: readDungeonDeceptionBudget(engine) };
    const result = advanceDeception(spec, state, event, read,
      (...cell) => readAmbushDoor(spec, ...cell), revision, witness => witness === event);
    return result.actor ? { result, event } : null;
  }

  function requestActor(dungeon, doors, admissions, id, submit) {
    if (!generated || admissions.some(record => record.id === id)) return false;
    const door = doors.find(record => record.id === id);
    const spec = specs.get(id);
    const proposal = door && spec && actorProposal(spec, dungeon, door);
    return proposal ? submit(actorSource, id, JSON.stringify(proposal.result.actor)) : false;
  }

  function readActor(dungeon, doors, admissions, id) {
    if (!generated || !admissions.some(record => record.id === id)) return null;
    const door = doors.find(record => record.id === id);
    const spec = specs.get(id);
    return door && spec ? actorProposal(spec, dungeon, door)?.result.actor ?? null : null;
  }

  function settleActor(request, dungeon, doors, admissions) {
    const id = request.attemptId;
    if (!generated || admissions.some(record => record.id === id)) return null;
    const door = doors.find(record => record.id === id);
    const spec = specs.get(id);
    const proposal = door && spec && actorProposal(spec, dungeon, door);
    if (!proposal || request.evidence !== JSON.stringify(proposal.result.actor)) return null;
    const { result, event } = proposal;
    const receipt = { id: result.actor.id, actorId: result.actor.actorId, speciesId: spec.speciesId,
      status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1) };
    const committed = { ...event, tick: event.tick + 1, receipt };
    const settled = advanceDeception(spec, result.state, committed, read,
      (...cell) => readAmbushDoor(spec, ...cell), revision, witness => witness === committed, proof => proof === receipt);
    return settled.state.phase === 'spent' ? { id, checkpoint: encodeDeceptionCheckpoint(spec, settled.state), receipt } : null;
  }

  function validateAdmissions(doors, admissions) {
    if (!Array.isArray(admissions) || admissions.length > (generated ? doors.length : 0)) return false;
    const seen = new Set();
    return admissions.every(({ id, checkpoint, receipt }) => {
      const door = doors.find(record => record.id === id);
      const spec = specs.get(id);
      if (!door || !spec || seen.has(id) || !/^gi2:[1-9][0-9]{0,6}$/.test(receipt?.receiptId) ||
          Number(receipt.receiptId.slice(4)) <= Number(door.receipt.receiptId.slice(4))) return false;
      const before = restoreDeception(spec, door.checkpoint);
      const after = restoreDeception(spec, checkpoint);
      if (after.phase !== 'spent' || after.tick !== before.tick + 2 || after.serial !== before.serial) return false;
      const cells = new Set(spec.door.map(String));
      restoreAmbushWithReceipts(spec, checkpoint, () => door.receipt, () => receipt,
        (...cell) => cells.has(String(cell)) ? BLOCK.AIR : world.get(...cell),
        (...cell) => cells.has(String(cell)) ? 'unmodified-air' : null, revision,
        proof => proof === door.receipt || proof === receipt);
      seen.add(id);
      return true;
    });
  }

  function verifiedAdmissions(admissions, aggregate) {
    if (aggregate.receipts.filter(entry => entry.request.source === actorSource).length !== admissions.length) return false;
    return admissions.every(record => {
      const entry = aggregate.receipts[Number(record.receipt.receiptId.slice(4)) - 1];
      const spec = specs.get(record.id);
      const state = restoreDeception(spec, record.checkpoint);
      const intent = { id: record.receipt.id, actorId: record.receipt.actorId, speciesId: spec.speciesId,
        roomId: spec.roomId, center: spec.socket.center, body: spec.socket.body, sourceRevision: revision(), tick: state.tick - 1 };
      return entry?.request.source === actorSource && entry.request.attemptId === record.id &&
        entry.request.sourceRevision === revision() && entry.request.evidence === JSON.stringify(intent) &&
        entry.claim === binding.identity.dungeonId + '/' + revision() + '/' + record.id + ':actor' &&
        entry.outcome === JSON.stringify({ kind: 'dungeon-ambush-actor-admitted', record });
    });
  }

  function inspect(dungeon, records) {
    const spec = readAmbush();
    if (!spec || active || specs.get(spec.id) !== spec || records.some(record => record.id === spec.id)) return null;
    const observation = observe(spec, dungeon, 0);
    if (!observation) return null;
    const event = { ...observation, type: 'inspect' };
    const result = advanceDeception(spec, initialDeception(spec), event, read,
      (...cell) => readAmbushDoor(spec, ...cell), revision, witness => witness === event);
    return result.cue ? { spec, state: result.state } : null;
  }

  function begin(dungeon, records) {
    const inspection = inspect(dungeon, records);
    if (!inspection) return;
    active = inspection;
    notify('Stone rattles inside the alcove');
  }

  function settle(request, dungeon, records) {
    if (!active?.intent || request.attemptId !== active.spec.id || request.evidence !== JSON.stringify(active.intent) ||
        records.some(record => record.id === active.spec.id)) return null;
    const { spec, intent, state } = active;
    const event = observe(spec, dungeon, state.tick + 1);
    if (!event || !spec.door.every(cell => readAmbushDoor(spec, ...cell) === 'generated-ambush-door')) return null;
    const receipt = { id: intent.id, status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1),
      sourceRevision: revision(), tick: intent.tick, remove: intent.remove };
    const committed = { ...event, receipt };
    const cells = new Set(intent.remove.map(String));
    const result = advanceDeception(spec, state, committed, (...cell) => cells.has(String(cell)) ? BLOCK.AIR : read(...cell),
      (...cell) => cells.has(String(cell)) ? 'unmodified-air' : null, revision,
      witness => witness === committed, proof => proof === receipt);
    if (result.state.phase !== 'ready-actor') return null;
    return { id: spec.id, checkpoint: encodeDeceptionCheckpoint(spec, result.state), receipt };
  }

  function step(dungeon, submit) {
    if (!active || active.intent) return;
    const { spec, state } = active;
    const event = observe(spec, dungeon, state.tick + 1);
    if (!event) { active = null; return; }
    const result = advanceDeception(spec, state, event, read, (...cell) => readAmbushDoor(spec, ...cell),
      revision, witness => witness === event);
    if (result.terrain) {
      const pending = { spec, state: result.state, intent: result.terrain };
      active = pending;
      void submit(source, spec.id, JSON.stringify(pending.intent)).then(accepted => {
        if (isCurrent()) notify(accepted ? 'The stone alcove opened' : 'The stone alcove did not open');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        if (active === pending) active = null;
      });
    } else if (result.state.phase === 'warning') active.state = result.state;
    else active = null;
  }

  return { source, actorSource, validate, verifiedSnapshot, settle, step, begin,
    requestActor, readActor, settleActor, validateAdmissions, verifiedAdmissions,
    interaction: (dungeon, records) => active && active.spec === readAmbush() ? active.spec : inspect(dungeon, records)?.spec ?? null };
}
