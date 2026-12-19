import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {prepareRetainedPrestigeHillDraft} from '../tools/civilization/prepare-retained-prestige-hill.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
test('unreviewed bytes refuse before catalog or world is read',async()=>{
 const catalog={get(){assert.fail('must not call catalog');}};
 assert.deepEqual(await prepareRetainedPrestigeHillDraft({reviewBytes:'{}',expectedReviewSha256:'b'.repeat(64),catalog}),
  {ok:false,state:'unreviewed-hill-input'});
 const reviewBytes=JSON.stringify({kind:'mythwrought.dev-retained-hill-input.v1',raisedBeforeSha256:'a'.repeat(64)});
 assert.deepEqual(await prepareRetainedPrestigeHillDraft({reviewBytes,expectedReviewSha256:sha(reviewBytes),catalog,
  placement:'x',paving:'y',brushPlan:{},specBytes:'{}',reservationBytes:'{}'}),{ok:false,state:'wrong-reviewed-hill-artifact'});
});
