import { advanceRetract, encodeRetractCheckpoint, initialRetract, restoreRetract } from '../forgotten-depths/retracting-stairs.mjs';

const retractionSource = 'dungeon:stairs:retract';

export function createForgottenDepthsRetractions({ world, readPlayer, resident, isCurrent, notify }) {
  const { roomAt, retracts, readRetractingCell, binding } = world.forgottenDepthsLayout;
  const specs = new Map(retracts.map(spec => [spec.id, spec]));
  const byRoom = new Map(retracts.map(spec => [spec.roomId, spec]));
  const revision = () => binding.identity.layoutDigest;
  let tick = 0, active = null;

  function validate(dungeon, records) {
    if (!Array.isArray(records) || records.length > specs.size) return false;
    const seen = new Set();
    for (const { id, checkpoint, receipt } of records) {
      const spec = specs.get(id);
      if (!spec || seen.has(id) || !dungeon.discovered.includes(spec.roomId) || receipt?.status !== 'committed' ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.sourceRevision !== revision()) return false;
      const state = restoreRetract(spec, checkpoint);
      if (state.phase !== 'retracted' || receipt.id !== JSON.stringify([spec.identity, spec.id, state.serial]) ||
          JSON.stringify(receipt.cells) !== JSON.stringify(spec.cells)) return false;
      seen.add(id);
    }
    return true;
  }

  function verifiedSnapshot(records, aggregate) {
    return records.every(record => {
      const revision = Number(record.receipt.receiptId.slice(4)), entry = aggregate.receipts[revision - 1];
      return entry?.request.source === retractionSource && entry.request.attemptId === record.id &&
        JSON.stringify(JSON.parse(entry.outcome).record) === JSON.stringify(record);
    });
  }

  function settle(request, dungeon, records) {
    if (!active?.intent || request.attemptId !== active.spec.id || request.evidence !== JSON.stringify(active.intent) ||
        !readPlayer() || !dungeon.discovered.includes(active.spec.roomId) ||
        records.some(record => record.id === active.spec.id)) return null;
    const { spec, intent, state } = active;
    if (!spec.cells.every(cell => resident(cell) && readRetractingCell(spec, ...cell) === 'generated-step')) return null;
    const receipt = { id: intent.id, status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1),
      sourceRevision: revision(), cells: intent.remove };
    const event = { ...spec.identity, id: spec.id, revision: revision(), tick: state.tick + 1, receipt };
    const changed = new Set(intent.remove.map(String));
    const preview = (...cell) => changed.has(String(cell)) ? 'unmodified-air' : null;
    const result = advanceRetract(spec, state, event, preview, revision,
      observation => observation === event, proof => proof === receipt);
    if (result.state.phase !== 'retracted') return null;
    return { id: spec.id, checkpoint: encodeRetractCheckpoint(spec, result.state), receipt };
  }

  function step(dungeon, records, submit) {
    if (!isCurrent() || !retracts.length || active?.intent) return;
    const player = readPlayer();
    if (!player) return;
    const presence = roomAt(player), spec = active?.spec ?? (presence && byRoom.get(presence.id));
    if (!spec || !dungeon.discovered.includes(spec.roomId) || records.some(record => record.id === spec.id)) return;
    if (!spec.cells.every(resident)) { active = null; return; }
    const body = player.onGround ? [player.x, player.feet, player.z] : null;
    const event = { ...spec.identity, id: spec.id, revision: revision(), tick: ++tick, body };
    const result = advanceRetract(spec, active?.state ?? initialRetract(spec), event,
      (...cell) => readRetractingCell(spec, ...cell), revision, witness => witness === event);
    if (result.state.phase === 'ready') { active = null; return; }
    active = { spec, state: result.state, intent: result.intent };
    if (result.cue) notify('The stone steps are retracting');
    if (result.intent) {
      const pending = active;
      void submit(retractionSource, spec.id, JSON.stringify(result.intent)).then(accepted => {
        if (accepted && isCurrent()) notify('The stone steps retracted');
      }).catch(() => {
        if (isCurrent()) notify('Forgotten Depths records are unavailable');
      }).finally(() => {
        if (active === pending) active = null;
      });
    }
  }

  return { source: retractionSource, validate, verifiedSnapshot, settle, step };
}
