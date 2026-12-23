import assert from 'node:assert/strict';
import test from 'node:test';
import {describeRoadReceiverPose} from '../tools/civilization/road-pose-evidence.mjs';
const pose={origin:[4,10,8],turns:0};
const inspect={groundPlanComplete:true,conflicts:[],terrain:{cuts:[],foundation:[]}};
test('only complete successful receiver evidence earns a fit label',()=>{
  assert.equal(describeRoadReceiverPose(pose,{ok:true,inspection:inspect}).classification,'fits-untouched');
  for(const value of [{ok:true},{ok:true,inspection:{...inspect,terrain:{cuts:[]}}},null])
    assert.equal(describeRoadReceiverPose(pose,value).classification,'unknown');
  const blocked=describeRoadReceiverPose(pose,{ok:false,reason:'protected-fill',at:[4,9,8]});
  assert.deepEqual(blocked,{pose,classification:'blocked',reason:'protected-fill',at:[4,9,8]});
});
test('measure physical changes without double counting a recessed landing',()=>{
  const fill={fromY:8,toYExclusive:10};
  const result=describeRoadReceiverPose(pose,{ok:true,inspection:{...inspect,
    terrain:{cuts:[{}],foundation:[fill]},derivedApproachFill:[{fromY:9,toYExclusive:10}],
    recessLanding:{kind:'one-block'}}},{cells:[{}]});
  assert.equal(result.classification,'fits-with-bounded-edits');
  assert.deepEqual(result.edits,{cuts:1,foundation:2,approach:1,newPavers:1});
});
