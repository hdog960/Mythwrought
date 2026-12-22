import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { checkTwoDoorGround, readTwoDoorPlan, twoDoorPlanKind } from './two-door-plan.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// Necessary prelaunch checks only. A codec match can never establish the owner,
// service path or the placement authority that the receipt verifier must review.
export function inspectPrestigeCandidatePair(bytes, expectedSha256, source) {
  assert.equal(sha(bytes), expectedSha256, 'stale-candidate-pair');
  const pair = JSON.parse(bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes, { maxOutputLength: 32*1024*1024 }) : bytes);
  const { placement, paving, planBytes } = pair;
  const scope = Object.hasOwn(pair, 'scope') ? pair.scope : villagePlacementStageScope(placement);
  assert(!Object.hasOwn(pair, 'extension') && !Object.hasOwn(pair, 'next'), 'extension-is-not-initial-placement');
  assert(consecutiveVillageRoadStages(placement, paving, scope), 'not-consecutive-placement-paving');
  const P = openVillagePlacementStage(placement, scope).stage;
  const R = openVillagePlacementStage(paving, scope).stage;
  const { canonicalId, sourceVersion } = source;
  assert(R.road?.length && !R.service && !R.extension, 'missing-candidate-road');
  const match = stage => {
    const plots = stage.plots.filter(p => p.canonicalId === canonicalId);
    assert(plots.length === 1 && plots[0].sourceVersion === sourceVersion, 'candidate-not-in-placement-cohort');
    return plots[0];
  };
  const plot = match(P);
  assert.deepEqual(plot, match(R));
  if (source.placement) assert(source.placement.orientations.includes(plot.turns), 'unbound-candidate-turn');
  const pins = { placementSha256: sha(placement), pavingSha256: sha(paving) };
  if (Object.hasOwn(pair, 'planBytes')) {
    const plan = JSON.parse(planBytes);
    const twoDoor = plan.kind === twoDoorPlanKind;
    if (!twoDoor) assert.equal(plan.kind, 'mythwrought.settlement-prestige.v1');
    assert.deepEqual(pair.scope, plan.scope);
    assert.deepEqual(plan.original, { canonicalId, sourceVersion });
    assert.deepEqual(plan.pose, { origin: plot.origin, turns: plot.turns });
    assert.equal(P.plots.length, 1);
    assert.equal(plan.beforeSha256, sha(JSON.stringify(P.before)));
    assert.deepEqual(plan.road?.cells, R.road);
    if (twoDoor) {
      // An ordinary lot carries no Prestige digest. Both doors, lanes and roads must meet the exact pending contract.
      readTwoDoorPlan(plan, source.placement);
      checkTwoDoorGround(plan, P.staged);
      pins.twoDoorPlanSha256 = sha(planBytes);
      pins.baselineSha256 = plan.beforeSha256;
    } else {
      pins.prestigePlanSha256 = sha(planBytes);
      pins.prestigeBeforeSha256 = plan.beforeSha256;
    }
  } else assert(!Object.hasOwn(pair, 'proposal'), 'missing-typed-plan');
  return { state: 'cohort-match-only', scope, plot, ...pins, provesSite: false };
}
