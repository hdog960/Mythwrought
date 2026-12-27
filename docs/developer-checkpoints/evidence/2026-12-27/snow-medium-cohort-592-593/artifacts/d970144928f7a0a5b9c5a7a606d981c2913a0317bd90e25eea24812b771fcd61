import { initialPuzzleState, inspectPuzzleClue, puzzleCatalog } from '../forgotten-depths/puzzles.mjs';
import { commitPuzzleSolution, restorePuzzleSolutions } from '../forgotten-depths/secrets.mjs';

const puzzleSource = 'dungeon:puzzle:interact';

export function createForgottenDepthsPuzzleOwner({ world, binding, readPlayer, resident }) {
  const { graph, geometry, furnishing, roomAt } = world.forgottenDepthsLayout;
  const specs = puzzleCatalog(geometry, furnishing);
  const byRoom = new Map(specs.map(spec => [spec.roomId, spec]));
  const byId = new Map(specs.map(spec => [spec.id, spec]));
  const read = (x, y, z) => world.get(x, y, z);

  function stationObservation(dungeon) {
    const player = readPlayer(), presence = roomAt(player);
    const spec = presence && byRoom.get(presence.id);
    if (!spec || !dungeon.discovered.includes(spec.roomId) || dungeon.solvedPuzzles.includes(spec.id)) return null;
    const body = [player.x, player.feet, player.z];
    const station = spec.stations.find(row => resident(row.cell) &&
      Math.hypot(body[0] - row.cell[0] - .5, body[1] - row.cell[1], body[2] - row.cell[2] - .5) <= 1);
    const clue = station && inspectPuzzleClue(spec, furnishing.theme, { station: station.id, body }, read);
    return { spec, body, station, clue };
  }

  function interaction(dungeon, progress) {
    const observed = stationObservation(dungeon);
    if (!observed) return null;
    const { spec, body, station, clue } = observed;
    const current = progress.find(row => row.id === spec.id) ?? initialPuzzleState(spec);
    const type = spec.kind === 'weighted-pedestals' ? 'inspect-weights' : 'interact';
    if (type === 'interact' && !clue) return null;
    if (type === 'inspect-weights') {
      const room = geometry.rooms.find(row => row.id === spec.roomId);
      if (Math.hypot(body[0] - room.x - .5, body[1] - room.y - 1, body[2] - room.z - .5) > 1.25 ||
          !spec.stations.every(row => resident(row.cell))) return null;
    }
    return { id: spec.id + '/' + (current.revision + 1), spec, current, event: {
      type, station: station?.id, body, expectedRevision: current.revision,
    }, clue };
  }

  function validate(dungeon, progress) {
    if (!Array.isArray(progress) || progress.length > specs.length ||
        new Set(progress.map(row => row.id)).size !== progress.length) return false;
    for (const row of progress) {
      const spec = byId.get(row.id);
      if (!spec || !dungeon.discovered.includes(spec.roomId) || Object.keys(row).length !== 5 ||
          !Number.isSafeInteger(row.revision) || row.revision < 1 || !Number.isInteger(row.step) || row.step < 0 || row.step > 4 ||
          !Array.isArray(row.dials) || row.dials.length !== 4 ||
          row.dials.some(value => !Number.isInteger(value) || value < 0 || value > 3) ||
          row.solved !== dungeon.solvedPuzzles.includes(row.id)) return false;
    }
    return dungeon.solvedPuzzles.every(id => progress.some(row => row.id === id && row.solved));
  }

  function verifiedSnapshot(dungeon, progress, aggregate) {
    if (!progress.length) return true;
    const solved = new Map();
    for (const row of progress) {
      const entry = aggregate.receipts.find(receipt => receipt.request.source === puzzleSource &&
        receipt.request.attemptId === row.id + '/' + row.revision);
      if (!entry) return false;
      const witness = JSON.parse(entry.outcome);
      if (JSON.stringify(witness.progress) !== JSON.stringify(row)) return false;
      if (row.solved) {
        if (witness.receipt?.receiptId !== 'gi2:' + entry.revision ||
            JSON.stringify(witness.receipt.progress) !== JSON.stringify(row)) return false;
        solved.set(row.id, witness.receipt);
      }
    }
    restorePuzzleSolutions(graph, geometry, furnishing, dungeon, binding,
      (_, id) => solved.get(id), receipt => solved.get(receipt.puzzleId) === receipt);
    return true;
  }

  function settle(request, dungeon, progress) {
    const action = interaction(dungeon, progress);
    if (!action || action.id !== request.attemptId) return null;
    const { spec, current, event } = action;
    const result = commitPuzzleSolution(graph, geometry, furnishing, dungeon, binding, spec.id, current, event, read);
    if (result.progress.revision === current.revision) return null;
    const receipt = result.solvedNow ? { puzzleId: spec.id, receiptId: 'gi2:' + (request.expectedRevision + 1),
      status: 'committed', identity: binding.identity, progress: result.progress } : null;
    return { dungeon: result.state, progress: [...progress.filter(row => row.id !== spec.id), result.progress],
      outcome: { kind: result.solvedNow ? 'dungeon-puzzle-solved' : 'dungeon-puzzle-progress', station: event.station ?? null,
        progress: result.progress, receipt } };
  }

  return { source: puzzleSource, interaction, validate, verifiedSnapshot, settle,
    clueAt: dungeon => stationObservation(dungeon)?.clue ?? null };
}
