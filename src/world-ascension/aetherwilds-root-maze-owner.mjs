import { DIMENSION } from '../aetherwilds/provider.mjs';
import { puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { ROOT_MAZE_ENTRY, ROOT_MAZE_SITE } from './aetherwilds-root-maze.mjs';
import { validSequentialTrial } from './aetherwilds-wind-trial-owner.mjs';

const source = 'aetherwilds:root-maze';
const initial = puzzleStart22(1, 0);
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;

export function createAetherwildsRootMazeOwner(actorId, { observe, trial }) {
  function validate(record) {
    return record && Object.keys(record).length === 4 && record.site === ROOT_MAZE_SITE &&
      record.gate === ROOT_MAZE_ENTRY.gate && typeof record.cueObserved === 'boolean' &&
      validSequentialTrial(record.memory, initial, ROOT_MAZE_ENTRY.to) &&
      (record.cueObserved || record.memory.revision === 0);
  }
  function plan(request, state) {
    const crossing = crossingId(state), target = observe();
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const prior = state.rootMaze;
    let record;
    if (target.kind === 'root-entry') {
      if (prior || !trial.prepareTrial()) return null;
      record = { site: ROOT_MAZE_SITE, gate: ROOT_MAZE_ENTRY.gate, memory: initial, cueObserved: false };
    } else if (target.kind === 'root-cue') {
      if (!prior || prior.cueObserved) return null;
      record = { ...prior, cueObserved: true };
    } else if (target.kind === 'root-recall') {
      const memory = prior?.cueObserved && trial.recall(prior.memory, target);
      if (!memory) return null;
      record = { ...prior, memory };
    } else return null;
    return { claim: ROOT_MAZE_SITE + ':' + request.attemptId,
      state: JSON.stringify({ ...state, rootMaze: record }), outcome: JSON.stringify({ action: target.kind, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'root-maze-target-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const crossing = crossingId(JSON.parse(saved.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    return owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: saved.revision,
      attemptId: String(saved.revision + 1), evidence: JSON.stringify(target) });
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
