import {confirmReviewedHillFootingRaised} from '../src/civilization/reviewed-hill-footing.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareHillsideReceiver} from '../src/civilization/settlement-hillside.mjs';

test('unopened hill proof is rejected by stock receiver before reading world',()=>{
 const result=prepareHillsideReceiver({prestige:true,reviewedHillFooting:Object.freeze({})});
 assert.deepEqual(result,{ok:false,reason:'unverified-hill-footing'});
});
test('unopened opt-in is also refused for ordinary, unscoped and proposed new roads',()=>{
 const proof=Object.freeze({});
 for(const opts of [{prestige:false},{prestige:true,deferredRoad:{}},{prestige:true,hillFootingStorage:{}}]){
  assert.deepEqual(prepareHillsideReceiver({...opts,reviewedHillFooting:proof}),{ok:false,reason:'unverified-hill-footing'});
 }
});

test('an arbitrary object cannot be confirmed as a raised six-bank proof',async()=>{
 assert.equal(await confirmReviewedHillFootingRaised({proof:{},expectedRaisedSha256:'1'.repeat(64)}),false);
});
