import { DIMENSION } from '../aetherwilds/provider.mjs';
import { REGIONAL_BRANCH_PREVIOUS, REGIONAL_BRANCH_STAGES, REGIONAL_CROSSING_EDGES } from './aetherwilds-regional-crossings.mjs';
import { REGIONAL_COUNCIL_STAGES, REGIONAL_RESERVOIR_EDGES } from './aetherwilds-regional-reservoirs.mjs';

const crossingId = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
  state.crossing.lastCrossingId;
const regionalProgress = (state, biome) => [
  null, state.rootMaze, state.sporeTrial, state.regionalTrials?.shadow,
  state.regionalTrials?.facet, state.regionalTrials?.counterweight,
][biome];

function createBranchOwner(actorId, { observe, branch, source, field, stages, edges, qualifies, previous }) {
  const predecessor = stage => previous ? previous[stage] : stages[stages.indexOf(stage) - 1];
  function validate(records, state) {
    return records && typeof records === 'object' && Object.keys(records).length > 0 &&
      Object.entries(records).every(([key, record]) => {
        if (!Object.hasOwn(edges, key) || !qualifies(regionalProgress(state, Number(key))) || !record) return false;
        return Object.hasOwn(record, stages[0]) && Object.entries(record).every(([stage, gate]) => {
          const prior = predecessor(stage);
          return Object.hasOwn(edges[key], stage) && edges[key][stage].gate === gate &&
            (!prior || Object.hasOwn(record, prior));
        });
      });
  }
  function plan(request, state) {
    const target = observe(), crossing = crossingId(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const { biome, stage = stages[0] } = target, edge = edges[biome]?.[stage];
    const prior = state[field]?.[biome], record = { ...prior, [stage]: edge?.gate };
    const records = { ...state[field], [biome]: record };
    if (!edge || prior?.[stage] || !validate(records, state) ||
        !branch.prepare(biome, request.expectedRevision, stage)) return null;
    return { claim: source + ':' + biome + (stage === stages[0] ? '' : ':' + stage),
      state: JSON.stringify({ ...state, [field]: records }), outcome: JSON.stringify({ biome, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'regional-branch-target-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    return owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify(target) });
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
export function createAetherwildsRegionalCrossingOwner(actorId, { observe, crossings }) {
  return createBranchOwner(actorId, { observe, branch: crossings, source: 'aetherwilds:regional-crossing',
    field: 'regionalBranches', stages: REGIONAL_BRANCH_STAGES, edges: REGIONAL_CROSSING_EDGES, previous: REGIONAL_BRANCH_PREVIOUS,
    qualifies: record => record?.gallery === 'trial-verified' });
}
export function createAetherwildsRegionalReservoirOwner(actorId, { observe, reservoirs }) {
  return createBranchOwner(actorId, { observe, branch: reservoirs, source: 'aetherwilds:regional-reservoir',
    field: 'regionalCouncils', stages: REGIONAL_COUNCIL_STAGES, edges: REGIONAL_RESERVOIR_EDGES,
    qualifies: record => (record?.memory ?? record?.relays ?? record?.puzzle)?.complete === true });
}
