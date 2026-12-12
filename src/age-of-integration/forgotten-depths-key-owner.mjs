import { compileKeyProgression } from '../forgotten-depths/key-progression.mjs';

const keySource = 'dungeon:key:claim';
const hatchSource = 'dungeon:stair-hatch:open';
const atStation = (player, [x, y, z]) => player?.onGround === true && Math.abs(player.feet - y) <= .08 &&
  Math.hypot(player.x - x - .5, player.z - z - .5) <= .24;

export function createForgottenDepthsKeyOwner({ world, binding, readPlayer, resident }) {
  const { graph, geometry, furnishing, readWithDoors } = world.forgottenDepthsLayout;
  const source = compileKeyProgression(graph, geometry, furnishing, binding);
  const revision = () => graph.digest;
  const read = (x, y, z) => world.get(x, y, z);
  const byOperation = new Map();
  for (const row of source.rows) {
    for (const kind of ['key', 'hatch']) {
      byOperation.set(JSON.stringify([...source.scope, kind, row.keyId, row.gateId]), { kind, row });
    }
  }

  function validate(dungeon, receipts) {
    if (!Array.isArray(receipts) || receipts.length > byOperation.size) return false;
    const operations = new Set(), ids = new Set();
    for (const receipt of receipts) {
      const match = byOperation.get(receipt?.operationId);
      if (!match || operations.has(receipt.operationId) || ids.has(receipt.receiptId) ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.kind !== match.kind ||
          receipt.status !== 'committed' || JSON.stringify(receipt.scope) !== JSON.stringify(source.scope) ||
          receipt.keyId !== match.row.keyId || receipt.gateId !== match.row.gateId ||
          receipt.sourceRevision !== revision() || !dungeon.discovered.includes(match.row.roomId)) return false;
      if (match.kind === 'key') {
        if (receipt.keyReceiptId !== null) return false;
      } else {
        if (!dungeon.openDoors.includes(match.row.gateId) || receipt.settledRevision !== revision() ||
            !receipts.some(key => key.kind === 'key' && key.keyId === receipt.keyId && key.receiptId === receipt.keyReceiptId &&
              Number(key.receiptId.slice(4)) < Number(receipt.receiptId.slice(4)))) return false;
      }
      operations.add(receipt.operationId);
      ids.add(receipt.receiptId);
    }
    return source.rows.every(row => !dungeon.openDoors.includes(row.gateId) ||
      receipts.some(receipt => receipt.kind === 'hatch' && receipt.gateId === row.gateId));
  }

  function verifiedSnapshot(dungeon, receipts, aggregate) {
    if (!receipts.length) return true;
    const indexed = new Map(aggregate.receipts.map(row => ['gi2:' + row.revision, row]));
    for (const receipt of receipts) {
      const row = indexed.get(receipt.receiptId);
      const wanted = receipt.kind === 'key' ? keySource : hatchSource;
      if (!row || row.request.source !== wanted || JSON.stringify(JSON.parse(row.outcome).receipt) !== JSON.stringify(receipt))
        return false;
    }
    source.restore(dungeon, operation => receipts.find(row => row.operationId === operation),
      readWithDoors(dungeon.openDoors), revision, receipt => receipts.includes(receipt));
    return true;
  }

  function interaction(dungeon, receipts) {
    const player = readPlayer();
    if (!player?.onGround) return null;
    for (const row of source.rows) {
      if (dungeon.openDoors.includes(row.gateId)) continue;
      if (dungeon.discovered.includes(row.roomId) && atStation(player, row.keyCell) && resident(row.keyCell) &&
          !receipts.some(receipt => receipt.kind === 'key' && receipt.keyId === row.keyId))
        return { source: keySource, id: row.keyId, kind: 'key' };
      if (dungeon.discovered.includes(row.upperRoom) && atStation(player, row.hatchCell) && resident(row.hatchCell) &&
          row.gateCells.every(resident))
        return { source: hatchSource, id: row.gateId, kind: 'hatch',
          hasKey: receipts.some(receipt => receipt.kind === 'key' && receipt.keyId === row.keyId) };
    }
    return null;
  }

  function settle(request, dungeon, receipts) {
    const action = interaction(dungeon, receipts);
    if (!action || request.source !== action.source || request.attemptId !== action.id) return null;
    const row = source.rows.find(item => action.kind === 'key' ? item.keyId === action.id : item.gateId === action.id);
    const player = readPlayer();
    if (!player) return null;
    const event = { kind: action.kind, keyId: row.keyId, gateId: row.gateId, scope: source.scope, revision: revision(),
      body: [player.x, player.feet, player.z] };
    const verify = receipt => receipts.includes(receipt);
    const key = receipts.find(receipt => receipt.kind === 'key' && receipt.keyId === row.keyId);
    const proposal = source.proposal(dungeon, event, read, revision, observation => observation === event, key, verify);
    if (!proposal.request) return null;
    const receipt = { ...proposal.request, receiptId: 'gi2:' + (request.expectedRevision + 1), status: 'committed' };
    if (action.kind === 'key') return { receipt, dungeon };
    receipt.settledRevision = revision();
    const next = source.reflectHatch(dungeon, row.gateId, key, receipt,
      readWithDoors([...dungeon.openDoors, row.gateId]), revision, proof => proof === receipt || verify(proof));
    return next.changed ? { receipt, dungeon: next.state } : null;
  }

  return { accepts: name => name === keySource || name === hatchSource, validate, verifiedSnapshot, interaction, settle };
}
