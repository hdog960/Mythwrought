import { WATER_CANDIDATE_ID, waterCell } from '../block-packs/pack-2/water.mjs';
import { advanceFlood, encodeFloodCheckpoint, initialFlood, restoreFlood } from '../forgotten-depths/final-traps.mjs';

const floodSource = 'dungeon:contained-flood:settle';

export function createForgottenDepthsFloods({ world, readPlayer, resident, isCurrent, notify }) {
  const { roomAt, floods, binding } = world.forgottenDepthsLayout;
  const specs = new Map(floods.map(spec => [spec.id, spec]));
  const byRoom = new Map(floods.map(spec => [spec.roomId, spec]));
  const revision = () => binding.identity.layoutDigest;
  const originalWater = waterCell();
  const read = (...cell) => world.get(...cell);
  const ownership = (...cell) => world.floodOwnership(...cell);
  const waterAt = (...cell) => world.getPack2State(...cell);
  let tick = 0, active = null;

  function validateReceipt(spec, receipt, kind, serial) {
    return receipt?.kind === kind && receipt.status === 'committed' &&
      /^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) && receipt.sourceRevision === revision() &&
      receipt.id === JSON.stringify([spec.identity, spec.id, serial, kind]);
  }

  function validate(dungeon, records) {
    if (!Array.isArray(records) || records.length > specs.size) return false;
    const seen = new Set();
    for (const record of records) {
      const spec = specs.get(record.id);
      if (!spec || seen.has(spec.id) || !dungeon.discovered.includes(spec.roomId)) return false;
      const state = restoreFlood(spec, record.checkpoint), spent = state.phase === 'spent';
      if (!(state.phase === 'wet' || spent) || !validateReceipt(spec, record.fill, 'fill', state.serial - Number(spent))) return false;
      if (spent ? !validateReceipt(spec, record.drain, 'drain', state.serial) : record.drain !== null) return false;
      seen.add(spec.id);
    }
    return true;
  }

  function verifiedSnapshot(records, aggregate) {
    for (const record of records) {
      const entries = record.drain ? [record.fill, record.drain] : [record.fill];
      for (const receipt of entries) {
        const number = Number(receipt.receiptId.slice(4)), entry = aggregate.receipts[number - 1];
        if (entry?.request.source !== floodSource || entry.request.attemptId !== record.id + '/' + receipt.kind ||
            JSON.stringify(JSON.parse(entry.outcome).receipt) !== JSON.stringify(receipt)) return false;
      }
      if (!record.drain && !specs.get(record.id).cells.every(cell => ownership(...cell))) return false;
    }
    return true;
  }

  function settle(request, dungeon, records) {
    if (!active?.intent || request.evidence !== JSON.stringify(active.intent) || !readPlayer()) return null;
    const { spec, state, intent } = active;
    if (!dungeon.discovered.includes(spec.roomId) || ![...spec.cells, ...spec.rim, spec.trigger].every(resident)) return null;
    const filling = state.phase === 'pending-fill', kind = filling ? 'fill' : 'drain';
    if (request.attemptId !== spec.id + '/' + kind) return null;
    const prior = records.find(record => record.id === spec.id);
    if (filling ? !!prior : !prior || !!prior.drain) return null;
    const previousOwner = filling ? 'unmodified-air' : 'generated-flood';
    if (!spec.cells.every(cell => ownership(...cell) === previousOwner)) return null;
    if (filling && !spec.rim.every(cell => [3,4,5,6,8].includes(read(...cell)))) return null;
    const receipt = { id: intent.id, kind, status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1),
      sourceRevision: revision() };
    const event = { ...spec.identity, id: spec.id, revision: revision(), tick: state.tick + 1, receipt };
    const affected = new Set(spec.cells.map(String));
    const simulatedCell = (...cell) => affected.has(String(cell)) ? (filling ? WATER_CANDIDATE_ID : 0) : read(...cell);
    const simulatedOwner = (...cell) => affected.has(String(cell)) ? (filling ? 'generated-flood' : 'unmodified-air') : ownership(...cell);
    const simulatedWater = (...cell) => affected.has(String(cell)) ? (filling ? originalWater : null) : waterAt(...cell);
    const outcome = advanceFlood(spec, state, event, simulatedCell, simulatedOwner, simulatedWater, revision,
      observation => observation === event, proof => proof === receipt);
    if (outcome.state.phase !== (filling ? 'wet' : 'spent')) return null;
    const record = { id: spec.id, checkpoint: encodeFloodCheckpoint(spec, outcome.state),
      fill: filling ? receipt : prior.fill, drain: filling ? null : receipt };
    return { record, receipt };
  }

  function step(dungeon, records, submit) {
    if (!isCurrent() || !floods.length || active?.intent) return;
    const player = readPlayer();
    if (!player) return;
    const presence = roomAt(player), nearbyWet = records.find(record => {
      const source = specs.get(record.id);
      return !record.drain && Math.hypot(player.x - source.trigger[0], player.z - source.trigger[2]) < 18 &&
        Math.abs(player.feet - source.trigger[1]) < 8;
    });
    const spec = active?.spec ?? (nearbyWet ? specs.get(nearbyWet.id) : presence && byRoom.get(presence.id));
    if (!spec || !dungeon.discovered.includes(spec.roomId) || ![...spec.cells, ...spec.rim, spec.trigger].every(resident)) {
      active = null;
      return;
    }
    const prior = records.find(record => record.id === spec.id);
    if (prior?.drain) return;
    const state = active?.state ?? (prior ? restoreFlood(spec, prior.checkpoint) : initialFlood(spec));
    tick = Math.max(tick, state.tick) + 1;
    const event = { ...spec.identity, id: spec.id, revision: revision(), tick,
      body: player.onGround ? [player.x, player.feet, player.z] : null };
    const result = advanceFlood(spec, state, event, read, ownership, waterAt, revision, witness => witness === event);
    if (result.state.phase === 'ready') { active = null; return; }
    active = { spec, state: result.state, intent: result.intent };
    if (result.cue) notify('Water is about to fill the basin');
    if (result.intent) {
      const pending = active, filling = result.state.phase === 'pending-fill';
      void submit(floodSource, spec.id + (filling ? '/fill' : '/drain'), JSON.stringify(result.intent)).then(accepted => {
        if (accepted && isCurrent()) notify(filling ? 'The basin flooded' : 'The basin drained');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        if (active === pending) active = null;
      });
    }
  }

  return { source: floodSource, validate, verifiedSnapshot, settle, step,
    wetIds: records => records.filter(record => !record.drain).map(record => record.id) };
}
