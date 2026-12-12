import { advanceGravity, encodeGravityCheckpoint, gravityCatalog, initialGravity, restoreGravity } from '../forgotten-depths/gravity.mjs';
import { sweptPlayerDisplacement } from '../physics.mjs';
import { outlineVertices } from '../voxel.mjs';

const source = 'dungeon:gravity:displacement';
const pose = player => [player.x, player.feet, player.z];

export function createForgottenDepthsGravity({ world, readPlayer, resident, isCurrent, notify }) {
  const { geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const specs = new Map(gravityCatalog(geometry, furnishing, binding).map(spec => [spec.id, spec]));
  const revision = () => binding.identity.layoutDigest;
  const support = ({ landing: [x, y, z] }) => [x, y - 1, z];
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;
  let active = null;

  function validate(dungeon, records) {
    if (!Array.isArray(records) || records.length > specs.size) return false;
    const seen = new Set();
    for (const { id, checkpoint, receipt } of records) {
      const spec = specs.get(id);
      if (!spec || seen.has(id) || !dungeon.discovered.includes(id.slice('gravity:'.length))) return false;
      const state = restoreGravity(spec, checkpoint);
      if (state.phase !== 'spent' || receipt?.status !== 'committed' || receipt.sourceRevision !== revision() ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.id !== JSON.stringify([spec.identity, id, state.serial])) return false;
      seen.add(id);
    }
    return true;
  }

  function verifiedSnapshot(records, aggregate) {
    return records.every(record => {
      const entry = aggregate.receipts[Number(record.receipt.receiptId.slice(4)) - 1];
      return entry?.request.source === source && entry.request.attemptId === record.id &&
        JSON.stringify(JSON.parse(entry.outcome).record) === JSON.stringify(record);
    });
  }

  function observe(dungeon, tick) {
    const player = isCurrent() ? readPlayer() : null;
    const room = roomAt(player);
    const spec = room && specs.get('gravity:' + room.id);
    if (!spec || !dungeon.discovered.includes(room.id) || !resident(room.cell) ||
        !spec.lane.every(resident) || !resident(support(spec))) return null;
    return { player, spec, event: { ...spec.identity, id: spec.id, tick, revision: revision(), body: pose(player) } };
  }

  function settle(request, dungeon, records) {
    if (!active?.intent || request.attemptId !== active.spec.id || request.evidence !== JSON.stringify(active.intent) ||
        records.some(record => record.id === active.spec.id)) return null;
    const { spec, intent, previous, state } = active, observation = observe(dungeon, state.tick);
    if (observation?.spec !== spec) return null;
    const { event, player } = observation;
    const checked = advanceGravity(spec, previous, event, read, revision, witness => witness === event);
    if (JSON.stringify(checked.intent) !== request.evidence) return null;
    const destination = sweptPlayerDisplacement(world, player, intent.toward, intent.maxDistance);
    if (!destination) return null;
    const receipt = { id: intent.id, status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1), sourceRevision: revision() };
    const settled = { ...event, tick: event.tick + 1, receipt };
    const result = advanceGravity(spec, state, settled, read, revision, witness => witness === settled, proof => proof === receipt);
    if (result.state.phase !== 'spent') return null;
    return { record: { id: spec.id, checkpoint: encodeGravityCheckpoint(spec, result.state), receipt },
      displacement: { from: event.body, to: destination } };
  }

  function step(dungeon, records, submit) {
    if (active?.intent) return;
    const observation = observe(dungeon, (active?.state.tick ?? -1) + 1);
    if (!observation || records.some(record => record.id === observation.spec.id)) { active = null; return; }
    const { spec, event } = observation;
    const state = active?.spec === spec ? active.state : initialGravity(spec);
    const result = advanceGravity(spec, state, event, read, revision, witness => witness === event);
    if (result.cue) notify('Gravity begins to distort');
    if (result.intent) {
      const pending = active, intent = result.intent;
      Object.assign(pending, { state: result.state, previous: state, intent });
      const release = world.reserveTerrainCells([...spec.lane, support(spec)]);
      void submit(source, spec.id, JSON.stringify(intent), entry => {
        const player = isCurrent() && readPlayer();
        const { record, displacement } = JSON.parse(entry.outcome);
        if (!player || record.receipt.id !== intent.id || !displacement.from.every((coordinate, index) => coordinate === pose(player)[index])) return;
        const destination = sweptPlayerDisplacement(world, player, intent.toward, intent.maxDistance);
        if (!destination || !displacement.to.every((coordinate, index) => coordinate === destination[index])) return;
        [player.x, player.feet, player.z] = destination;
        player.vX = player.vZ = 0;
        notify('Gravity pulled you across the lane');
      }).then(accepted => {
        if (!accepted && isCurrent()) notify('The gravity lane is blocked');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        release();
        if (active === pending) active = null;
      });
    } else if (result.state.phase === 'warning') {
      const picture = active?.spec === spec ? active.picture : { key: spec.id,
        vertices: Float32Array.from(spec.lane.flatMap(cell => Array.from(outlineVertices(cell, [.67,.54,1])))) };
      active = { spec, state: result.state, picture };
    } else active = null;
  }

  return { source, validate, verifiedSnapshot, settle, step, holdsPlayer: () => !!active?.intent,
    picture: () => active?.picture ?? null };
}
