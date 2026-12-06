import { puzzle22, puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { REGIONAL_TRIALS } from './aetherwilds-regional-trials.mjs';

const source = 'aetherwilds:regional-trial';
const initial = Object.fromEntries(Object.entries(REGIONAL_TRIALS).map(([name, trial]) => [name, puzzleStart22(trial.biome, 0)]));
const fields = Object.keys(initial.shadow);
const exact = (value, names) => value && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name));
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;

export function createAetherwildsRegionalTrialOwner(actorId, { observe, trials, readTick }) {
  let activeAction;
  function validate(records) {
    if (!records || typeof records !== 'object' || !Object.keys(records).length) return false;
    return Object.entries(records).every(([region, record]) => {
      if (!Object.hasOwn(REGIONAL_TRIALS, region)) return false;
      const { site, edge, biome, galleryEdge, sanctumEdge } = REGIONAL_TRIALS[region], start = initial[region];
      if (!record) return false;
      const gallery = Object.hasOwn(record, 'gallery'), sanctum = Object.hasOwn(record, 'sanctum');
      if (!exact(record, ['site', 'gate', 'puzzle', ...(gallery ? ['gallery'] : []), ...(sanctum ? ['sanctum'] : [])]) ||
          record.site !== site || record.gate !== edge.gate) return false;
      const { puzzle } = record;
      if (gallery && (record.gallery !== galleryEdge.gate || puzzle?.complete !== true) ||
          sanctum && (!gallery || record.sanctum !== sanctumEdge.gate)) return false;
      if (puzzle?.revision === 0) return exact(puzzle, fields) &&
        fields.every(field => JSON.stringify(puzzle[field]) === JSON.stringify(start[field]));
      if (!exact(puzzle, [...fields, 'expectedRevision', 'result']) || puzzle.kind !== start.kind ||
          puzzle.room !== start.room || !Number.isSafeInteger(puzzle.revision) || puzzle.revision < 1 ||
          puzzle.expectedRevision !== puzzle.revision - 1 || !Array.isArray(puzzle.values) || puzzle.values.length !== 3 ||
          !puzzle.values.every(value => Number.isInteger(value) && value >= 0 && value <= 2) ||
          typeof puzzle.complete !== 'boolean' ||
          puzzle.result !== (puzzle.complete ? 'request-owner-puzzle-verification' : 'candidate-puzzle-progress')) return false;
      const total = puzzle.values.reduce((sum, value) => sum + value, 0);
      if (region === 'shadow') return total === 0 && Number.isInteger(puzzle.progress) && puzzle.progress >= 0 &&
        puzzle.progress <= Math.min(puzzle.revision, 3) && Number.isSafeInteger(puzzle.lastTick) &&
        puzzle.lastTick >= puzzle.expectedRevision && puzzle.complete === (puzzle.progress === 3);
      const reached = puzzle.values.every((value, index) => value === puzzle22(biome).goal[index]);
      return puzzle.progress === 0 && puzzle.lastTick === null && puzzle.complete === reached &&
        (region === 'facet' ? puzzle.revision >= total && (puzzle.revision - total) % 3 === 0 : puzzle.revision === total);
    });
  }
  function plan(request, state) {
    const target = observe(), crossing = crossingId(state);
    if (!target || !crossing || !activeAction || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) ||
        request.evidence !== JSON.stringify({ target, tick: activeAction.tick })) return null;
    const { region } = target, { site, edge, galleryEdge, sanctumEdge } = REGIONAL_TRIALS[region], trial = trials[region];
    const prior = state.regionalTrials?.[region];
    let record;
    if (target.kind === 'regional-entry') {
      if (prior || !trial.prepareTrial()) return null;
      record = { site, gate: edge.gate, puzzle: initial[region] };
    } else if (target.kind === 'regional-device') {
      const puzzle = prior && trial.step(prior.puzzle, target, activeAction.tick);
      if (!puzzle) return null;
      record = { ...prior, puzzle };
    } else if (target.kind === 'regional-gallery') {
      if (!prior?.puzzle.complete || prior.gallery || !trial.prepareGallery(prior.puzzle, request.expectedRevision)) return null;
      record = { ...prior, gallery: galleryEdge.gate };
    } else if (target.kind === 'regional-sanctum') {
      if (prior?.gallery !== galleryEdge.gate || prior.sanctum || !trial.prepareSanctum(request.expectedRevision)) return null;
      record = { ...prior, sanctum: sanctumEdge.gate };
    } else return null;
    const records = { ...state.regionalTrials, [region]: record };
    if (!validate(records)) return null;
    return { claim: site + ':' + request.attemptId, state: JSON.stringify({ ...state, regionalTrials: records }),
      outcome: JSON.stringify({ action: target.kind, region, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target || activeAction) return { ok: false, reason: 'regional-trial-target-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing || activeAction) return { ok: false, reason: 'crossing-unavailable' };
    activeAction = { tick: target.region === 'shadow' && target.kind === 'regional-device' ? readTick() : null };
    try {
      return await owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
        attemptId: String(snapshot.revision + 1), evidence: JSON.stringify({ target, tick: activeAction.tick }) });
    } finally { activeAction = null; }
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
