import { DIMENSION } from '../aetherwilds/provider.mjs';
import { REGIONAL_BRANCH_STAGES, REGIONAL_CROSSING_EDGES } from './aetherwilds-regional-crossings.mjs';

const source = 'aetherwilds:regional-crossing';
const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;
const galleryAt = (state, biome) => [
  null, state.rootMaze, state.sporeTrial, state.regionalTrials?.shadow,
  state.regionalTrials?.facet, state.regionalTrials?.counterweight,
][biome]?.gallery === 'trial-verified';

export function createAetherwildsRegionalCrossingOwner(actorId, { observe, crossings }) {
  function validate(records, state) {
    return records && typeof records === 'object' && Object.keys(records).length > 0 &&
      Object.entries(records).every(([key, record]) => {
        if (!Object.hasOwn(REGIONAL_CROSSING_EDGES, key) || !galleryAt(state, Number(key)) || !record) return false;
        const stages = REGIONAL_BRANCH_STAGES.slice(0, Object.keys(record).length);
        return stages.length > 0 && stages.length === Object.keys(record).length &&
          stages.every(stage => record[stage] === REGIONAL_CROSSING_EDGES[key][stage].gate);
      });
  }
  function plan(request, state) {
    const target = observe(), crossing = crossingId(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const { biome, stage = 'crossing' } = target, edge = REGIONAL_CROSSING_EDGES[biome]?.[stage];
    const prior = state.regionalBranches?.[biome], record = { ...prior, [stage]: edge?.gate };
    const regionalBranches = { ...state.regionalBranches, [biome]: record };
    if (!edge || prior?.[stage] || !validate(regionalBranches, state) ||
        !crossings.prepare(biome, request.expectedRevision, stage)) return null;
    return { claim: source + ':' + biome + (stage === 'crossing' ? '' : ':' + stage),
      state: JSON.stringify({ ...state, regionalBranches }),
      outcome: JSON.stringify({ biome, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'regional-crossing-target-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    return owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify(target) });
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
