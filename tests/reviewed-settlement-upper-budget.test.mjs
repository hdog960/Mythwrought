import test from 'node:test';
import assert from 'node:assert/strict';
import {exactWispglassNativeFinalLimit,reviewedNativeUpperLimit,reviewedSavedBankEquivalence,markReviewedUpperDraw} from '../src/civilization/reviewed-settlement-upper-allowance.mjs';
import {validateUpperSectionGeometry,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,admitUpperGpuBatch} from '../src/world-height-budget.mjs';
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
