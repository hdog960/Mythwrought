import { DIMENSION } from '../aetherwilds/provider.mjs';
import { puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { ROOT_GALLERY, ROOT_MAZE_ENTRY, ROOT_MAZE_SITE, ROOT_SANCTUM } from './aetherwilds-root-maze.mjs';
import { validSequentialTrial } from './aetherwilds-wind-trial-owner.mjs';

const source = 'aetherwilds:root-maze';
const initial = puzzleStart22(1, 0);
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;

export function createAetherwildsRootMazeOwner(actorId, { observe, trial }) {
  const { site } = trial;
  function validate(record) {
    const gallery = record && Object.hasOwn(record, 'gallery');
    const sanctum = record && Object.hasOwn(record, 'sanctum');
    return record && Object.keys(record).length === 4 + Number(gallery) + Number(sanctum) && record.site === site &&
      record.gate === ROOT_MAZE_ENTRY.gate && typeof record.cueObserved === 'boolean' &&
      validSequentialTrial(record.memory, initial, ROOT_MAZE_ENTRY.to) &&
      (record.cueObserved || record.memory.revision === 0) &&
      (!gallery || record.gallery === ROOT_GALLERY.gate && record.memory.complete) &&
      (!sanctum || site === ROOT_MAZE_SITE && gallery && record.sanctum === ROOT_SANCTUM.gate);
  }
  function plan(request, state) {
    const crossing = crossingId(state), target = observe();
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const prior = state.rootMaze;
    let record;
    if (target.kind === 'root-entry') {
      if (prior || !trial.prepareTrial()) return null;
      record = { site, gate: ROOT_MAZE_ENTRY.gate, memory: initial, cueObserved: false };
    } else if (target.kind === 'root-cue') {
      if (!prior || prior.cueObserved) return null;
      record = { ...prior, cueObserved: true };
    } else if (target.kind === 'root-recall') {
      const memory = prior?.cueObserved && trial.recall(prior.memory, target);
      if (!memory) return null;
      record = { ...prior, memory };
    } else if (target.kind === 'root-gallery') {
      if (!prior?.memory.complete || prior.gallery || !trial.prepareGallery(prior.memory, request.expectedRevision)) return null;
      record = { ...prior, gallery: ROOT_GALLERY.gate };
    } else if (target.kind === 'root-sanctum') {
      if (prior?.gallery !== ROOT_GALLERY.gate || prior.sanctum || !trial.prepareSanctum(request.expectedRevision)) return null;
      record = { ...prior, sanctum: ROOT_SANCTUM.gate };
    } else return null;
    return { claim: site + ':' + request.attemptId,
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
