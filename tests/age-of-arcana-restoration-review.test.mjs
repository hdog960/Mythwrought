import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewLegacyRestoration} from '../src/age-of-arcana/restoration-review.mjs';
function fixture(){
 const c={enabled:true,mode:'survival',writable:true,interrupted:false,inCombat:false,hostileEngagement:false,target:'self',worldId:'w',profileId:'p',generation:'g',attemptId:'a',now:1};
 const s={enabled:true,readonly:false,damaged:false,health:72};
 return {c,s,run:(readContext=()=>c,readStatus=()=>s)=>reviewLegacyRestoration({readContext,readStatus})};
}
test('MA3 deficit observation never claims a cast, amount applied, or reward',()=>{
 const {s,run}=fixture(),before=JSON.stringify(s),r=run();
 assert.equal(r.reason,'owner-cost-and-effect-unavailable');assert.equal(r.observedDeficit,28);
 assert.equal(r.observedHealth,72);assert.equal(r.ok,false);assert.equal(r.authoritative,false);
 assert.equal(r.committed,false);assert.equal(r.eligibleForXp,false);assert.equal('applied' in r,false);
 assert.equal(JSON.stringify(s),before);assert.ok(Object.isFrozen(r));
});
test('MA3 denies full health, downed, invalid and protected owner status',()=>{
 const {s,run}=fixture();for(const [n,reason] of [[100,'full-health'],[0,'downed'],[-1,'health-unavailable'],[101,'health-unavailable'],[NaN,'health-unavailable']]){
  s.health=n;assert.equal(run().reason,reason);
 }
 s.health=72;for(const [k,v] of [['enabled',false],['readonly',true],['damaged',true]]){
  const old=s[k];s[k]=v;assert.equal(run().reason,'health-unavailable');s[k]=old;
 }
});
test('MA3 rejects protected context, nonself, combat and unknown identity',()=>{
 const {c,run}=fixture();for(const [k,v] of [['enabled',false],['mode','creative'],['writable',false],['interrupted',true],['inCombat',true],['hostileEngagement',true],['target','other'],['worldId',''],['now',-1]]){
  const old=c[k];c[k]=v;assert.equal(run().reason,'context-ineligible');c[k]=old;
 }
});
test('MA3 rejects changed health or context including mutable readbacks',()=>{
 const {c,s,run}=fixture();let n=0;
 assert.equal(run(undefined,()=>{if(++n===2)s.health=70;return s;}).reason,'stale-observation');
 for(const [k,v] of [['worldId','w2'],['profileId','p2'],['generation','g2'],['attemptId','b'],['now',2]]){
  n=0;assert.equal(run(()=>++n===1?c:{...c,[k]:v}).reason,'stale-observation');
 }
 assert.equal(run(()=>{throw Error('closed');}).reason,'unavailable');
 assert.equal(reviewLegacyRestoration().reason,'missing-reader');
});
