import assert from 'node:assert/strict';
import test from 'node:test';
import * as ranker from './rank-road-ready-parcels.mjs';

test('a synthetic first refusal keeps the exact pose envelope, without treating missing bearing as safe grade', () => {
  const refusal={reason:'no-bearing',at:[9,19]};
  const p={x:10,z:20,dx:3,dy:1,dz:1,box:[9,17,19,30]};
  const seen={inRegion:true,kind:true,bearing:null};
  const fact=ranker.describeFirstRoadFootingRefusal(refusal,p,1,[14,8,16],seen);
  assert.deepEqual(fact.originXZ,[10,20]);
  assert.deepEqual(fact.doorXZ,[13,21]);
  assert.deepEqual(fact.setbackBox,[9,17,19,30]);
  assert.deepEqual(fact.firstRefusedColumn,[9,19]);
  assert.equal(fact.turns,1);
  assert.equal(fact.observed.bearing,null);
  assert.equal(fact.observed.protection,'retained-paver-not-hit; other-protection-untested');
  assert.equal(fact.nominalRoadAlignedOriginY,7);
  assert.equal(fact.gradeProposal,null);
  assert.equal(fact.grantsPlacementAuthority,false);
  const reserved=ranker.describeFirstRoadFootingRefusal({...refusal,reason:'plot-reserved'},p,1,[14,8,16],seen);
  assert.equal(reserved.observed.protection,'retained-paver');
  assert.equal(reserved.gradeProposal,null);
});