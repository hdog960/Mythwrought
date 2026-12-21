import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {prepareRetainedPrestigeHillDraft} from '../tools/civilization/prepare-retained-prestige-hill.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
test('unreviewed bytes refuse before catalog or world is read',async()=>{
 const catalog={get(){assert.fail('must not call catalog');}};
 assert.deepEqual(await prepareRetainedPrestigeHillDraft({reviewBytes:'{}',expectedReviewSha256:'b'.repeat(64),catalog}),
  {ok:false,state:'unreviewed-hill-input'});
 const refused=await prepareRetainedPrestigeHillDraft({reviewBytes:'{}',expectedReviewSha256:'b'.repeat(64),catalog,includeFrontage:true});
 assert.deepEqual(refused.frontage,{state:'reject',advisoryOnly:true,reason:'unreviewed-hill-input'});
 const reviewBytes=JSON.stringify({kind:'mythwrought.dev-retained-hill-input.v1',raisedBeforeSha256:'a'.repeat(64)});
 assert.deepEqual(await prepareRetainedPrestigeHillDraft({reviewBytes,expectedReviewSha256:sha(reviewBytes),catalog,
  placement:'x',paving:'y',brushPlan:{},specBytes:'{}',reservationBytes:'{}'}),{ok:false,state:'wrong-reviewed-hill-artifact'});
});

test('joint mode cannot run with an incomplete output pin set or bad retained pair',async()=>{
 const catalog={get(){assert.fail('must not call catalog');}};
 const placement='not a stage',paving='not a road stage',brushPlan={},specBytes='{}',reservationBytes='{}';
 const args={catalog,placement,paving,brushPlan,specBytes,reservationBytes};
 const review={kind:'mythwrought.dev-retained-hill-joint-input.v1',raisedBeforeSha256:'a'.repeat(64),
   placementSha256:sha(placement),pavingSha256:sha(paving),brushSha256:sha(JSON.stringify(brushPlan)),
   specSha256:sha(specBytes),reservationSha256:sha(reservationBytes),roadSha256:'b'.repeat(64),
   planSha256:'c'.repeat(64),buildingSha256:'d'.repeat(64),jointPavingSha256:'e'.repeat(64),
   extension:'hill-road-example',approach:[[0,5,0],[0,5,1],[0,5,2]]};
 const run=async r=>{const reviewBytes=JSON.stringify(r);return prepareRetainedPrestigeHillDraft({...args,reviewBytes,expectedReviewSha256:sha(reviewBytes)});};
 assert.deepEqual(await run(review),{ok:false,state:'wrong-reviewed-hill-artifact'});
 assert.deepEqual(await run({...review,extensionSha256:'f'.repeat(64)}),{ok:false,state:'wrong-retained-road-owner'});
});
