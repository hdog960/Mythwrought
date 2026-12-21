import assert from 'node:assert/strict';
import test from 'node:test';
import {describeOpenedFrontage,rejectFrontage} from '../tools/civilization/retained-frontage-disposition.mjs';

test('an exact hold retains the first unresolved input or measured coordinate',()=>{
  // Prior Snow center and Cloverstead observations. Neither implies a brushable lot.
  assert.deepEqual(rejectFrontage({reason:'center-bearing-missing',x:-422,z:-1992}),
    {state:'reject',advisoryOnly:true,reason:'center-bearing-missing',at:[-422,-1992]});
  assert.deepEqual(rejectFrontage({ok:false,reason:'protrusion',at:[2766,7,-1147],edits:0}),
    {state:'reject',advisoryOnly:true,reason:'protrusion',at:[2766,7,-1147]});
  assert.equal(rejectFrontage({state:'needs-native-artifact',missing:['plan','source']}).input,'plan');
});

test('an approach estimate, natural landing or copied stamp cannot prove a brush repair',()=>{
  // Project only the fields inspected here from the archived 88-paver joint draft.
  const pin='09c9e139da613d862d2a5084fff84c18c6db385471bc33968268665074e3559f';
  const plan={kind:'mythwrought.settlement-prestige.v1',volumeCells:598,cuts:[],foundation:[],
    volumeSha256:'c5418fc3a31e1033b2d0d4b4cee5de3a8730cc9d46c778b01a73553ec876c708',
    approaches:[[[-1124,12,2765],[-1124,11,2764],[-1125,11,2764],[-1125,11,2763]]],
    road:{route:[[-1125,11,2763],[-1124,11,2763],[-1123,11,2763],[-1123,10,2762],[-1123,10,2761]],
      retainedLanding:[-1123,10,2762]},
    reviewedHillFootingStamp:'a981e59c9c44931efc6bd25a556b4cb4bc28419f604ecc89f3e7f05bebece195'};
  const pavers=[{at:[-1123,9,2761]}];
  assert.equal(describeOpenedFrontage(plan,[],pin).reason,'missing-retained-road');
  assert.equal(describeOpenedFrontage({...plan,volumeCells:0},pavers,pin).reason,'missing-native-bearing-plan');
  assert.equal(describeOpenedFrontage(plan,[{at:plan.road.retainedLanding}],pin).reason,'missing-retained-road-landing');
  assert.equal(describeOpenedFrontage(plan,pavers,pin,{proof:{stampSha256:plan.reviewedHillFootingStamp},
    brushSha256:plan.reviewedHillFootingStamp}).reason,'missing-authenticated-brush-plan');
});
