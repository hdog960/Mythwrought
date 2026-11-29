import test from 'node:test';
import assert from 'node:assert/strict';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
const scope={worldId:'fixture-world',profileId:'fixture-profile',generation:'fixture-generator'};
const actorId='fixture-actor';
const request=(p={})=>({actorId,source:'fixture:owner',sourceRevision:'v1',attemptId:'a1',expectedRevision:0,evidence:'one',...p});
function fixture(){
 let raw,enabled=true,calls=0;
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',writable:enabled,active:true}),canInitialize:()=>true,initialState:'0',validateState:s=>/^[0-9]{1,3}$/.test(s),
 plan(q,state){calls++;return q.evidence==='deny'?null:{claim:q.evidence,state:String(Number(state)+1),outcome:'fixture-mutation'};}};
 function act(kind,q){const step=gameplayTransition(raw,{kind,request:q},host);if(Object.hasOwn(step,'next'))raw=step.next;return step.result;}
 return {host,act,raw:()=>raw,disable:()=>{enabled=false;},calls:()=>calls};
}
test('GI2 single aggregate settles owner state and receipt; restart replay exact and neutral',()=>{
 const f=fixture(),q=request();assert.equal(f.act('commit',q).reason,'missing-profile');assert.equal(f.act('initialize').ok,true);
 const result=f.act('commit',q);assert.equal(result.ok,true);assert.equal(result.replayed,false);
 assert.equal(f.act('read').state,'1');const raw=f.raw();
 const recovered=gameplayTransition(raw,{kind:'recover',request:q},f.host);
 assert.deepEqual(recovered.result.receipt,result.receipt);assert.equal(recovered.result.replayed,true);
 assert.equal(Object.hasOwn(recovered,'next'),false);assert.equal(f.act('commit',q).replayed,true);
 assert.equal(f.calls(),1);assert.equal(f.raw(),raw);
});
test('GI2 changed attempt, semantic duplicate, stale revision, denied owner and lost context never mutate',()=>{
 const f=fixture();f.act('initialize');f.act('commit',request());const raw=f.raw();
 for(const [q,reason] of [[request({evidence:'changed'}),'attempt-conflict'],[request({attemptId:'a2',expectedRevision:1}),'semantic-duplicate'],[request({attemptId:'a2',evidence:'two'}),'stale-revision'],[request({attemptId:'a2',expectedRevision:1,evidence:'deny'}),'owner-denied']]){
  assert.equal(f.act('commit',q).reason,reason);assert.equal(f.raw(),raw);
 }
 assert.equal(f.act('recover',request({attemptId:'a3'})).reason,'not-committed');
 f.disable();assert.equal(f.act('commit',request({attemptId:'a2',expectedRevision:1,evidence:'two'})).reason,'context');assert.equal(f.raw(),raw);
});
test('GI2 missing, damaged and contradictory aggregate history fail closed, never reset',()=>{
 const f=fixture();f.act('initialize');f.act('commit',request());
 const r=JSON.parse(f.raw());r.receipts[0].revision=99;
 const damaged=JSON.stringify(r);
 const step=gameplayTransition(damaged,{kind:'commit',request:request({attemptId:'a2',expectedRevision:1,evidence:'two'})},f.host);
 assert.equal(step.result.ok,false);assert.equal(Object.hasOwn(step,'next'),false);
 assert.equal(gameplayTransition(damaged,{kind:'initialize'},f.host).result.reason,'already-initialized');
});
