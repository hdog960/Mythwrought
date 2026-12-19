import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { inspectWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

/** Optional, placement-stage-only approach evidence; no candidate authority or interior proof. */
export function captureCityAuditEntranceCourse({enabled,scope,classification,placement,readback,candidate,contract}) {
  if (!enabled) return undefined;
  const {source,world}=readback.reopened;
  const winner=inspectWalkableSettlementEntrance(world,candidate);
  if (!winner) return null;
  assert.ok(winner.course.length<=64,'Audit approach exceeds evidence bound');
  const {stage}=openVillagePlacementStage(placement,scope);
  assert.ok(stage && stage.road===undefined && stage.service===undefined && stage.extension===undefined &&
    source==='primary' && world.seed===scope.seed && world.base.generationProfile.generator===scope.generator,
    'Audit entrance requires the exact mounted placement scope');
  const {canonicalId,sourceVersion,origin,turns}=candidate.plan;
  const plot={canonicalId,sourceVersion,origin,turns};
  assert.deepEqual(stage.plots,[plot]);
  assert.equal(contract.canonicalId,canonicalId);
  assert.equal(contract.sourceVersion,sourceVersion);
  assert.deepEqual(readVillagePlacementSave(readback.storage,scope.seed,{
    includePack3:Object.hasOwn(stage.staged,'pack3'),includeConstructionFence:Object.hasOwn(stage.staged,'constructionFence'),
  }),stage.staged,'Audit entrance changed persisted owners');
  assert.equal(JSON.stringify(world.save()),stage.staged.base[0],'Audit entrance changed native terrain');
  const pack2=world.pack2Snapshot();
  assert.ok(stage.staged.pack2[0]===null ? pack2.cells.length===0 : JSON.stringify(pack2)===stage.staged.pack2[0],
    'Audit entrance changed native Pack 2 owner');
  return {publicApproachCourse:{kind:'candidate-only-stock-native-entrance-course',version:1,scope,classification,
    plot,contractSha256:sha(JSON.stringify(contract)),placementSha256:sha(placement),
    mountedImageSha256:sha(JSON.stringify(stage.staged)),walkedStage:'placement',winner}};
}
