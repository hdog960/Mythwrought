import { advancePlatform, encodePlatformCheckpoint, initialPlatform, restorePlatform } from '../forgotten-depths/platforms-mimic-bridges.mjs';
import { BLOCK } from '../voxel.mjs';

const source = 'dungeon:moving-platform:move';
const attemptId = (spec, serial) => spec.id + '/' + serial;

export function createForgottenDepthsPlatforms({ world, readPlayer, readBodies, resident, isCurrent, notify }) {
  const { roomAt, platforms, floods, binding } = world.forgottenDepthsLayout;
  const revision = () => binding.identity.layoutDigest;
  const specs = new Map(), byRoom = new Map();
  for (const spec of platforms) {
    const volume = spec.stations.flat().flatMap(([x, y, z]) => [[x, y, z], [x, y + 1, z], [x, y + 2, z]]);
    const cells = new Set(volume.map(String));
    const basinIds = floods.filter(flood => flood.cells.some(cell => cells.has(String(cell)))).map(flood => flood.id);
    const entry = { spec, volume, basinIds };
    specs.set(spec.id, entry);
    byRoom.set(spec.roomId, entry);
  }
  const read = (...cell) => world.get(...cell);
  const ownership = (...cell) => world.platformOwnership(...cell);
  const basinSpent = (entry, records) => entry.basinIds.every(id => records.some(record => record.id === id && record.drain));
  let active = null;

  function validate(dungeon, records, floodRecords) {
    if (!Array.isArray(records) || records.length > specs.size) return false;
    const seen = new Set();
    for (const record of records) {
      const entry = specs.get(record.id), receipt = record.receipt;
      if (!entry || seen.has(record.id) || !dungeon.discovered.includes(entry.spec.roomId) || !basinSpent(entry, floodRecords)) return false;
      const { spec } = entry, state = restorePlatform(spec, record.checkpoint);
      if (state.phase !== 'ready' || receipt?.status !== 'committed' || receipt.sourceRevision !== revision() ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.id !== JSON.stringify([spec.identity, spec.id, state.serial])) return false;
      seen.add(record.id);
    }
    return true;
  }

  function verifiedSnapshot(records, aggregate) {
    return records.every(record => {
      const { spec } = specs.get(record.id), state = restorePlatform(spec, record.checkpoint);
      const entry = aggregate.receipts[Number(record.receipt.receiptId.slice(4)) - 1];
      return entry?.request.source === source && entry.request.attemptId === attemptId(spec, state.serial) &&
        JSON.stringify(JSON.parse(entry.outcome).record) === JSON.stringify(record) &&
        spec.stations[state.index].every(cell => ownership(...cell));
    });
  }

  function nearby() {
    if (!isCurrent()) return null;
    const player = readPlayer(), presence = roomAt(player);
    const entry = presence && byRoom.get(presence.id);
    if (!entry || !resident(presence.cell) || !entry.volume.every(resident)) return null;
    const near = entry.spec.stations.flat().some(([x, y, z]) =>
      Math.hypot(player.x - x - .5, player.feet - y, player.z - z - .5) <= 6);
    return near ? entry : null;
  }

  function eligible(dungeon, floodRecords) {
    const entry = nearby();
    return entry && dungeon.discovered.includes(entry.spec.roomId) && basinSpent(entry, floodRecords) ? entry : null;
  }

  function observe(entry, state, tick) {
    const observed = readBodies();
    if (!observed) return null;
    const { spec, volume } = entry;
    const bodies = observed.filter(body => volume.some(cell => cell.every((coordinate, axis) =>
      body[axis] < coordinate + 1 && body[axis + 3] > coordinate)));
    return { ...spec.identity, id: spec.id, revision: revision(), tick, bodies,
      type: state.index < 0 ? 'initialize-platform' : 'step-platform' };
  }

  function interaction(dungeon, records, floodRecords) {
    const entry = eligible(dungeon, floodRecords);
    if (!entry) return null;
    return { label: records.some(record => record.id === entry.spec.id) ? 'Move platform' : 'Start moving platform', busy: !!active };
  }

  function begin(dungeon, records, floodRecords) {
    const entry = eligible(dungeon, floodRecords);
    if (!entry || active) return;
    const { spec } = entry, prior = records.find(record => record.id === spec.id);
    const state = prior ? restorePlatform(spec, prior.checkpoint) : initialPlatform(spec);
    const event = observe(entry, state, state.tick + 1);
    if (!event) return;
    const result = advancePlatform(spec, state, event, read, ownership, revision, witness => witness === event);
    if (!result.cue) {
      if (result.reason === 'blocked-or-occupied') notify('Moving platform needs a clear track');
      return;
    }
    active = { entry, prior, state: result.state };
    notify('The moving platform rattles');
  }

  function settle(request, dungeon, records, floodRecords) {
    if (!active?.intent || request.evidence !== JSON.stringify(active.intent)) return null;
    const { entry, previous, state, intent } = active, { spec } = entry;
    if (eligible(dungeon, floodRecords) !== entry || request.attemptId !== attemptId(spec, state.serial) ||
        records.find(record => record.id === spec.id)?.checkpoint !== active.prior?.checkpoint) return null;
    const event = observe(entry, previous, state.tick);
    if (!event) return null;
    const checked = advancePlatform(spec, previous, event, read, ownership, revision, witness => witness === event);
    if (JSON.stringify(checked.intent) !== request.evidence) return null;
    const receipt = { id: intent.id, status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1), sourceRevision: revision() };
    const committed = { ...event, tick: state.tick + 1, receipt };
    const placed = new Set(intent.place.map(String)), removed = new Set(intent.remove.map(String));
    const nextRead = (...cell) => placed.has(String(cell)) ? BLOCK.STONE : removed.has(String(cell)) ? BLOCK.AIR : read(...cell);
    const nextOwner = (...cell) => placed.has(String(cell)) ? 'generated-platform' : removed.has(String(cell)) ? 'unmodified-air' : ownership(...cell);
    const result = advancePlatform(spec, state, committed, nextRead, nextOwner, revision,
      witness => witness === committed, proof => proof === receipt);
    if (result.reason !== 'committed') return null;
    return { id: spec.id, checkpoint: encodePlatformCheckpoint(spec, result.state), receipt };
  }

  function step(dungeon, floodRecords, submit) {
    if (!active || active.intent) return;
    const { entry, state } = active;
    const event = eligible(dungeon, floodRecords) === entry ? observe(entry, state, state.tick + 1) : null;
    if (!event) { active = null; return; }
    const { spec } = entry, result = advancePlatform(spec, state, event, read, ownership, revision, witness => witness === event);
    if (result.intent) {
      const pending = active, intent = result.intent;
      Object.assign(pending, { previous: state, state: result.state, intent });
      const release = world.reservePlatformCells(intent.place);
      void submit(source, attemptId(spec, result.state.serial), JSON.stringify(intent)).then(accepted => {
        if (isCurrent()) notify(accepted ? 'Moving platform reached its station' : 'Moving platform did not move');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        release();
        if (active === pending) active = null;
      });
    } else if (result.state.phase === 'warning') {
      active.state = result.state;
    } else {
      if (result.reason === 'blocked-or-occupied') notify('Moving platform needs a clear track');
      active = null;
    }
  }

  return { source, validate, verifiedSnapshot, interaction, begin, settle, step,
    stations: records => records.map(({ id, checkpoint }) => ({ id, index: restorePlatform(specs.get(id).spec, checkpoint).index })) };
}
