// Exact reviewed archived pair in place of a fresh native request. The pair, plan, placement, paving, before banks,
// source and (where the archive has one) native measurement must match the stock reviewed registry, and a current
// stock owner lifecycle record must bind those same bytes and the current build. Descriptive only: no receipt,
// approval, catalog row or write. The stock passive review still checks the installed report, launch and stages.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectReviewedSettlementUpperArchive} from '../../src/civilization/reviewed-settlement-upper-allowance.mjs';
import {lifecycleSchema} from './record-reviewed-archive-lifecycle.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const lifecycleOutput=sections=>({stockOwnerRecovery:true,realNativeSave:true,distantUnsavedPreserved:true,
 distantSavedPreserved:true,distantColdPreserved:true,mutationRevoked:true,sections,rendered:false,controlledIDB:true});
export async function verifyReviewedArchiveSite({pairBytes,sourceBytes,measurementBytes,lifecycleBytes,harnessBytes,build}){
 const archive=await inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes,measurementBytes);
 assert(archive,'Not an exact reviewed archived pair, source and measurement');
 const pair=JSON.parse(pairBytes),plan=JSON.parse(pair.planBytes),lifecycle=JSON.parse(lifecycleBytes);
 assert.deepEqual(pair.scope,archive.scope);assert.deepEqual(plan.scope,pair.scope);
 assert.equal(plan.kind,'mythwrought.settlement-prestige.v1');
 assert.deepEqual(pair.proposal?.original,plan.original);
 assert.deepEqual(lifecycle,{schema:lifecycleSchema,harnessSha256:sha(harnessBytes),pairSha256:sha(pairBytes),sourceSha256:sha(sourceBytes),
  measurementSha256:measurementBytes?sha(measurementBytes):null,build,lockManager:lifecycle.lockManager,
  output:lifecycleOutput(archive.sectionKeys),authority:false},'Lifecycle record is not the current stock run on these exact bytes');
 assert(['platform','single-process-stock-test-shim'].includes(lifecycle.lockManager));
 const measurement=measurementBytes&&JSON.parse(measurementBytes);
 if(measurement)assert(measurement.ok&&measurement.sourceUnchanged&&!measurement.admitted&&measurement.pairSha256===sha(pairBytes)&&
  measurement.planSha256===sha(pair.planBytes)&&measurement.beforeSha256===plan.beforeSha256,'Archived native measurement differs');
 return {scope:pair.scope,planSha256:sha(pair.planBytes),beforeSha256:plan.beforeSha256,sections:archive.sectionKeys,
  road:archive.road,pendingIntrinsic:measurement?.pendingIntrinsic??null,lifecycleSha256:sha(lifecycleBytes),authority:false};
}
