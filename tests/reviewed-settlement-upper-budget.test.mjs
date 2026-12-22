import test from 'node:test';
import {createHash} from 'node:crypto';
import {runtimeMeshKey,runtimeSectionForY,UPPER_MIN_Y} from '../src/world-height.mjs';
import assert from 'node:assert/strict';
import {exactWispglassNativeFinalLimit,reviewedNativeUpperLimit,reviewedSavedBankEquivalence,markReviewedUpperDraw,openNativeUpperReview,bindNativeUpperReview} from '../src/civilization/reviewed-settlement-upper-allowance.mjs';
import {validateUpperSectionGeometry,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,admitUpperGpuBatch,planNativeUpperStaging} from '../src/world-height-budget.mjs';
const subject={scope:{site:'civ:surface-v1:2131249359:-2:2',seed:2131249359,generator:'mythwrought-world-ascension-v120'},
 plan:{canonicalId:'r1:greenhouse:enchanted-forest:medium:002',sourceVersion:'011f4ebe38b55c1ee786fa8f8d8120b1820657d3c2fd9e44fde5c5324afe9085',origin:[-1182,9,1772],turns:0},
 beforeSha256:'9df1828309c40753f95c2af334e9e8c353062d787fb90dd0f01b9352a426a244',
 planSha256:'aab50ee647d1cdffde6710c1cb60eed5fb831caa01a1edb038285e98a2de53c6'};
test('exact source/plan/section token only; no global acceptance or allocation change',()=>{
 const exact=exactWispglassNativeFinalLimit(subject,'sky:-73,111,0');
 assert.equal(reviewedNativeUpperLimit(exact),UPPER_STAGE_BYTES);
 const vertices=new Float32Array(25_000*9),water=new Float32Array(0);
 assert.equal(validateUpperSectionGeometry(vertices,water,undefined,undefined,undefined,false,undefined,exact),900_000);
 for(const bad of [{},{cap:UPPER_STAGE_BYTES},exactWispglassNativeFinalLimit({...subject,beforeSha256:'0'.repeat(64)},'sky:-73,111,0'),
   exactWispglassNativeFinalLimit(subject,'sky:-73,111,1'),exactWispglassNativeFinalLimit({...subject,plan:{...subject.plan,turns:1}},'sky:-73,111,0')]){
   assert.equal(reviewedNativeUpperLimit(bad),UPPER_SECTION_BYTES);
   assert.throws(()=>validateUpperSectionGeometry(vertices,water,undefined,undefined,undefined,false,undefined,bad),/864 KiB/);
 }
 const oversized=new Float32Array(60_000*9);
 assert.throws(()=>validateUpperSectionGeometry(oversized,water,undefined,undefined,undefined,false,undefined,exact),/864 KiB/);
 markReviewedUpperDraw({},'sky:-73,111,0',vertices,undefined,water);
 assert.throws(()=>admitUpperGpuBatch(new Map(),[{key:'sky:-73,111,0',section:1,vertices,water}]),/864 KiB/);
});
test('Save equivalence refuses a changed primary and unknown owner banks',()=>{
 const p={base:['p','q',null],pack3:['roof',null]};
 assert(reviewedSavedBankEquivalence(p,p));
 assert(reviewedSavedBankEquivalence({...p,base:['p','q','p']},p));
 assert(!reviewedSavedBankEquivalence({...p,base:['new','q','p']},p));
 assert(!reviewedSavedBankEquivalence({...p,base:['p','foreign','p']},p));
 assert(!reviewedSavedBankEquivalence({...p,pack3:['other',null]},p));
});

test('new native measurement is bound to exact draft pins and never authorizes draw',async()=>{
  // Synthetic source/owner controls only. Real measured alternate is a separate archive.
  const sha=x=>createHash('sha256').update(x).digest('hex');
  const canonicalId='r1:greenhouse:enchanted-forest:medium:900';
  const blueprint={id:canonicalId,placements:[{at:[0,8,0]}]};
  const original={canonicalId,sourceVersion:sha(JSON.stringify(blueprint))};
  const contract={...original,orientations:[0]};
  const scope={site:'civ:surface-v1:9:2:3',seed:9,generator:'mythwrought-world-ascension-v120'};
  const pose={origin:[16,UPPER_MIN_Y,32],turns:0}, section=runtimeMeshKey(1,2,runtimeSectionForY(UPPER_MIN_Y+8));
  const beforeSha256=sha('test exact six banks'), contractSha256=sha(JSON.stringify(contract));
  const planBytes=JSON.stringify({scope,original,pose,beforeSha256}),planSha256=sha(planBytes);
  const request={scope,original,pose,beforeSha256,contractSha256,section};let current=true;
  const actual={scope,original,pose,beforeSha256,contract,blueprint,planBytes,planSha256,isCurrent:()=>current};
  const handle=openNativeUpperReview(request);
  for(const change of [{beforeSha256:sha('foreign')},{planSha256:sha('foreign')},{blueprint:{...blueprint,extra:true}},
    {contract:{...contract,orientations:[0,1]}},{pose:{...pose,origin:[17,8,32]}},{scope:{...scope,site:'civ:surface-v1:9:2:4'}}])
    assert.equal(await bindNativeUpperReview(handle,{...actual,...change}),null);
  assert.equal(await bindNativeUpperReview({},actual),null);
  assert.equal(await bindNativeUpperReview(openNativeUpperReview({...request,section:'sky:19,20,0'}),actual),null);
  const bound=await bindNativeUpperReview(handle,actual), token=bound.tokenFor(section);
  const water=new Float32Array(0), v=new Float32Array(25_000*9);
  const validate=(verts,t)=>validateUpperSectionGeometry(verts,water,undefined,undefined,undefined,false,undefined,t);
  assert.throws(()=>validate(v,bound.tokenFor('sky:19,20,0')),/864 KiB/);
  const tooLarge=(await bindNativeUpperReview(handle,actual)).tokenFor(section);
  assert.throws(()=>validate(new Float32Array(60_000*9),tooLarge),/864 KiB/);
  assert.equal(validate(v,token),900_000);
  assert.equal(bound.evidence().bytes,900_000);
  assert.equal(bound.evidence().sourceOwnedRows,1);
  assert.equal(bound.evidence().planSha256,planSha256);
  assert.throws(()=>validate(new Float32Array(25_001*9),token),/864 KiB/);
  const group=await bindNativeUpperReview(openNativeUpperReview({...request,section:'all-authored'}),actual);
  assert.equal(validate(v,group.tokenFor(section)),900_000);
  assert.deepEqual(group.keys,[section]);
  assert.equal(group.evidence().complete,true);
  assert.equal(group.evidence().bytes,900_000);
  markReviewedUpperDraw(token,section,v,undefined,water);
  assert.throws(()=>admitUpperGpuBatch(new Map(),[{key:section,section:1,vertices:v,water}]),/864 KiB/);
  current=false;
  assert.equal(bound.tokenFor(section),undefined);
  assert.equal(bound.evidence(),undefined);
  assert.throws(()=>validate(v,token),/864 KiB/);
});

test('native phases keep each allocation and cumulative owners within stock bounds',()=>{
  const sizes=[7344,73008,146880,143424,366768,932400,363096,226584,888840,204960,94392,108216];
  const rows=sizes.map((bytes,i)=>({section:'sky:'+i+',0,0',bytes}));
  const schedule=planNativeUpperStaging(rows);
  assert.equal(schedule.residentBytes,3_555_912);
  assert.equal(schedule.residentOwners,12);
  assert.deepEqual(schedule.phases.flatMap(p=>p.sections).sort(),rows.map(r=>r.section).sort());
  assert(schedule.phases.every(p=>p.bytes<=UPPER_STAGE_BYTES));
  assert.deepEqual(planNativeUpperStaging([...rows].reverse()),schedule);
  assert.equal(planNativeUpperStaging([...rows,{section:'sky:14,0,0',bytes:1}]),null);
  assert.equal(planNativeUpperStaging([{section:'sky:1,0,0',bytes:UPPER_STAGE_BYTES+1}]),null);
  assert.equal(planNativeUpperStaging([rows[0],rows[0]]),null);
  assert.equal(planNativeUpperStaging(rows.map(row=>({...row,bytes:UPPER_STAGE_BYTES}))),null);
});
