import { advanceMimicBridge, encodeMimicBridgeCheckpoint, initialMimicBridge,
  restoreMimicBridgeWithReceipts } from '../forgotten-depths/platforms-mimic-bridges.mjs';
import { BLOCK } from '../voxel.mjs';
import { readDungeonDeceptionBudget } from './forgotten-depths-ambush-doors.mjs';

const source = 'dungeon:mimic-bridge:admit-actor';

export function createForgottenDepthsBridgeMimics({ world, readPlayer, readEncounterEngine, resident, isCurrent }) {
  const { mimicBridges, binding, roomAt, readWalkwayCell } = world.forgottenDepthsLayout;
  const specs = new Map(mimicBridges.map(spec => [spec.id, spec]));
  const walkwayIds = new Set(mimicBridges.map(spec => spec.walkway.id));
  const revision = () => binding.identity.layoutDigest;
  const claimFor = id => binding.identity.dungeonId + '/' + revision() + '/' + id + ':actor';
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;

  function propose(id, dungeon, collapses) {
    const spec = specs.get(id);
    const proof = spec && collapses?.get(spec.walkway.id);
    const engine = proof?.mimic && readEncounterEngine();
    const player = engine && isCurrent() ? readPlayer() : null;
    const presence = roomAt(player);
    if (!proof?.mimic || presence?.id !== spec.roomId || !dungeon.discovered.includes(spec.roomId) || !resident(presence.cell) ||
        !spec.walkway.deck.every(cell => resident(cell) && readWalkwayCell(spec.walkway, ...cell) === 'unmodified-air')) return null;

    const initial = initialMimicBridge(spec);
    const pending = { ...initial, deck: { ...initial.deck, phase: 'pending', tick: proof.tick,
      serial: proof.serial, proposalId: proof.proposalId } };
    const floor = presence.cell[1];
    const feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    const event = { ...spec.identity, id, revision: revision(), tick: proof.tick + 1,
      body: [player.x, feet, player.z], receipt: proof };
    const ownership = (...cell) => readWalkwayCell(spec.walkway, ...cell);
    const opened = advanceMimicBridge(spec, pending, event, read, ownership, revision,
      witness => witness === event, receipt => receipt === proof);
    if (opened.state.deck.phase !== 'collapsed') return null;
    const observed = { ...event, tick: event.tick + 1, budget: readDungeonDeceptionBudget(engine) };
    const result = advanceMimicBridge(spec, opened.state, observed, read, ownership, revision, witness => witness === observed);
    return result.actor ? { spec, result, observed, ownership } : null;
  }

  function settle(request, dungeon, collapses, admissions) {
    const id = request.attemptId;
    if (admissions.some(record => record.id === id)) return null;
    const proposal = propose(id, dungeon, collapses);
    if (!proposal || request.evidence !== JSON.stringify(proposal.result.actor)) return null;
    const { spec, result, observed, ownership } = proposal;
    const receipt = { id: result.actor.id, actorId: result.actor.actorId, speciesId: spec.speciesId,
      status: 'committed', receiptId: 'gi2:' + (request.expectedRevision + 1) };
    const committed = { ...observed, tick: observed.tick + 1, receipt };
    const settled = advanceMimicBridge(spec, result.state, committed, read, ownership, revision,
      witness => witness === committed, proof => proof === receipt);
    if (settled.state.actor?.phase !== 'spent') return null;
    const record = { id, checkpoint: encodeMimicBridgeCheckpoint(spec, settled.state), receipt };
    return { claim: claimFor(id), record, outcome: JSON.stringify({ kind: 'dungeon-bridge-mimic-admitted', record }) };
  }

  function verifiedAdmissions(admissions, collapses, aggregate) {
    if (!Array.isArray(admissions) || admissions.length > specs.size ||
        aggregate.receipts.filter(entry => entry.request.source === source).length !== admissions.length) return false;
    const seen = new Set();
    return admissions.every(record => {
      const { id, checkpoint, receipt } = record;
      const spec = specs.get(id);
      const deck = spec && collapses.get(spec.walkway.id);
      if (!deck?.mimic || seen.has(id) || !/^gi2:[1-9][0-9]{0,6}$/.test(receipt?.receiptId) ||
          Number(receipt.receiptId.slice(4)) <= Number(deck.receiptId.slice(4))) return false;
      const cells = new Set(spec.walkway.deck.map(String));
      const state = restoreMimicBridgeWithReceipts(spec, checkpoint, operation =>
        operation === deck.proposalId ? deck : operation === receipt.id ? receipt : null,
        (...cell) => cells.has(String(cell)) ? BLOCK.AIR : world.get(...cell),
        (...cell) => cells.has(String(cell)) ? 'unmodified-air' : null, revision,
        candidate => candidate === deck || candidate === receipt);
      if (state.deck.tick !== deck.tick + 1 || state.actor?.phase !== 'spent' || state.actor.tick !== deck.tick + 3) return false;
      const intent = { id: receipt.id, actorId: receipt.actorId, speciesId: spec.speciesId, roomId: spec.roomId,
        center: spec.socket.center, body: spec.socket.body, sourceRevision: revision(), tick: state.actor.tick - 1 };
      const entry = aggregate.receipts[Number(receipt.receiptId.slice(4)) - 1];
      seen.add(id);
      return entry?.request.source === source && entry.request.attemptId === id &&
        entry.request.sourceRevision === revision() && entry.request.evidence === JSON.stringify(intent) &&
        entry.claim === claimFor(id) && entry.outcome === JSON.stringify({ kind: 'dungeon-bridge-mimic-admitted', record });
    });
  }

  return { source, settle, verifiedAdmissions, warns: walkwayId => walkwayIds.has(walkwayId),
    readActor: (id, dungeon, collapses, admissions) => admissions.some(record => record.id === id) ?
      propose(id, dungeon, collapses)?.result.actor ?? null : null,
    requestActor(id, dungeon, collapses, admissions, submit) {
      if (admissions.some(record => record.id === id)) return false;
      const proposal = propose(id, dungeon, collapses);
      return proposal ? submit(source, id, JSON.stringify(proposal.result.actor)) : false;
    },
  };
}
