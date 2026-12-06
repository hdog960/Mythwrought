import { compileSecretProgression } from '../forgotten-depths/secrets.mjs';

const secretSource = 'dungeon:concealed-door:reveal';

export function createForgottenDepthsSecretOwner({ world, binding, readPlayer, readGate, resident }) {
  const { graph, geometry, furnishing, readWithDoors } = world.forgottenDepthsLayout;
  const source = compileSecretProgression(graph, geometry, furnishing, binding);
  const specs = new Map(source.rows.map(row => [row.id, row]));
  const revision = () => graph.digest;
  const read = (x, y, z) => world.get(x, y, z);

  function interaction(dungeon) {
    const player = readPlayer(), gate = readGate();
    const row = gate && specs.get(gate.id);
    if (!row || player?.onGround !== true || !dungeon.discovered.includes(row.from) ||
        dungeon.openDoors.includes(row.id) || !resident(row.anchor) || !row.gate.cells.every(resident)) return null;
    const [x, y, z] = row.anchor;
    if (Math.abs(player.feet - y) > .08 || Math.hypot(player.x - x - .5, player.z - z - .5) > .24) return null;
    return { id: row.id, locked: !!row.requiredPuzzle && !dungeon.solvedPuzzles.includes(row.requiredPuzzle) };
  }

  function validate(dungeon, receipts) {
    if (!Array.isArray(receipts) || receipts.length > specs.size) return false;
    const ids = new Set();
    for (const receipt of receipts) {
      const spec = specs.get(receipt?.edgeId);
      if (!spec || ids.has(spec.id) || receipt.operationId !== source.operationId(spec.id) ||
          !/^gi2:[1-9][0-9]{0,6}$/.test(receipt.receiptId) || receipt.status !== 'committed' ||
          receipt.sourceRevision !== revision() || receipt.settledRevision !== revision() ||
          JSON.stringify(receipt.remove) !== JSON.stringify(spec.gate.cells) ||
          !dungeon.openDoors.includes(spec.id)) return false;
      ids.add(spec.id);
    }
    return true;
  }

  function verifiedSnapshot(dungeon, receipts, aggregate) {
    const index = new Map(aggregate.receipts.map(row => ['gi2:' + row.revision, row]));
    for (const receipt of receipts) {
      const row = index.get(receipt.receiptId);
      if (!row || row.request.source !== secretSource ||
          JSON.stringify(JSON.parse(row.outcome).receipt) !== JSON.stringify(receipt)) return false;
    }
    // Authored reveals require their original proofs. Existing closed-trial
    // apertures can be read only against their exact old transaction.
    const trialDoors = new Set();
    for (const id of dungeon.openDoors) {
      if (!specs.has(id) || receipts.some(receipt => receipt.edgeId === id)) continue;
      const row = aggregate.receipts.find(entry => entry.request.source === 'dungeon:concealed-door:open' &&
        entry.request.attemptId === id && entry.request.sourceRevision === revision());
      const outcome = row && JSON.parse(row.outcome);
      if (outcome?.kind !== 'dungeon-concealed-door-opened' || outcome.gateId !== id ||
          outcome.layoutDigest !== revision() || specs.get(id).requiredPuzzle) return false;
      trialDoors.add(id);
    }
    source.restore({ ...dungeon, openDoors: dungeon.openDoors.filter(id => !trialDoors.has(id)) },
      operation => receipts.find(receipt => receipt.operationId === operation),
      readWithDoors(dungeon.openDoors), revision, receipt => receipts.includes(receipt));
    return true;
  }

  function settle(request, dungeon) {
    const action = interaction(dungeon);
    if (!action || action.id !== request.attemptId || action.locked) return null;
    const player = readPlayer();
    if (!player) return null;
    const event = { ...binding.identity, edgeId: action.id, revision: revision(), body: [player.x, player.feet, player.z] };
    const result = source.proposal(dungeon, event, read, revision, observation => observation === event);
    if (!result.request) return null;
    const receipt = { ...result.request, receiptId: 'gi2:' + (request.expectedRevision + 1),
      status: 'committed', settledRevision: revision() };
    const next = source.reflect(dungeon, action.id, receipt,
      readWithDoors([...dungeon.openDoors, action.id]), revision, proof => proof === receipt);
    return next.changed ? { receipt, dungeon: next.state } : null;
  }

  return { source: secretSource, validate, verifiedSnapshot, interaction, settle };
}
