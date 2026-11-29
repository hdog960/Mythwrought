// Targeted native composition: owner source is supplied from its pinned checkout;
// no copied owner modules, no production item, no browser or persistence claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createSurvivalItemPlan} from '../src/age-of-integration/survival-consumption.mjs';
if(!process.env.GI_ENDURANCE_ROOT)throw Error('Exact Survival source root required');
const load=n=>import(pathToFileURL(resolve(process.env.GI_ENDURANCE_ROOT,n)).href);
const {createSurvivalState,validSurvivalState,stepSurvival}=await load('state.mjs');
const {planConsumption}=await load('actions.mjs');
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='a';
// Same explicitly test-only item ID used by Survival's original actions tests.
const itemId='artifice:consumable:test-fixture';
const request=(p={})=>({actorId,source:itemId,sourceRevision:'r1',attemptId:'try',expectedRevision:0,evidence:'fixture-request',...p});
function fixture({change=()=>{},debitMode='normal',available=2,full=false}={}){
 let survival=createSurvivalState('s');
 if(!full)survival=stepSurvival(survival,{sessionId:'s',expectedRevision:0,active:true,creative:false,visible:true,environmentKnown:true,activity:'walk',startMs:0,endMs:1000},true).state;
 const initialState=JSON.stringify({survival,inventoryRevision:'i0',units:available});let calls=0;
 const readState=(raw,actor,item)=>actor===actorId&&item===itemId?JSON.parse(raw):null;
 const plan=createSurvivalItemPlan({scope,readState,planConsumption,validSurvivalState,
  resolveAttempt(q,raw){const before=JSON.parse(raw),action={...scope,actorId,sessionId:before.survival.sessionId,attemptId:q.attemptId,sourceId:itemId,sourceRevision:'r1',expectedRevision:before.survival.revision};
   const host={...action,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:500,availableUnits:before.units,descriptorRevision:'d1'};
   const descriptor={version:1,sourceId:itemId,kind:'item',revision:'d1',units:1,food:50000,water:0};
   const resolved={generation:scope.generation,inventoryRevision:before.inventoryRevision,claim:'fixture:consumption:'+q.attemptId,action,host,descriptor};change(resolved,q);return resolved;},
  applyItemConsumption(raw,d){calls++;const v=JSON.parse(raw);
   assert.equal(d.expectedInventoryRevision,v.inventoryRevision);assert.equal(d.expectedSurvivalRevision,v.survival.revision);
   if(debitMode==='none')return raw;
   return JSON.stringify({survival:debitMode==='no-survival'?v.survival:d.nextSurvival,inventoryRevision:debitMode==='stale-inventory'?v.inventoryRevision:'i'+calls,units:v.units-(debitMode==='double'?2:debitMode==='no-debit'?0:1)});}
 });
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState,validateState:raw=>{try{const v=JSON.parse(raw);return validSurvivalState(v.survival)&&Number.isSafeInteger(v.units)&&v.units>=0;}catch{return false;}},plan};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 function act(kind,q){const result=gameplayTransition(raw,{kind,request:q},host);if(Object.hasOwn(result,'next'))raw=result.next;return result;}
 return {act,raw:()=>raw,calls:()=>calls,state:()=>JSON.parse(JSON.parse(raw).state)};
}
test('actual Survival reducer composes one bounded gain and one owner fixture debit, not separate writes',()=>{
 const f=fixture(),before=f.state(),q=request(),out=f.act('commit',q);
 assert.equal(before.survival.revision,1);assert.equal(out.result.ok,true);assert.equal(f.state().survival.revision,2);assert.equal(f.state().survival.food,100000);assert.equal(f.state().units,1);assert.equal(f.state().inventoryRevision,'i1');
 assert.equal(JSON.parse(out.result.receipt.outcome).delta.food,20);assert.equal(JSON.parse(out.result.receipt.outcome).survivalRevision,2);assert.equal(out.result.receipt.revision,1);
 const raw=f.raw();assert.deepEqual(f.act('recover',q).result.receipt,out.result.receipt);assert.equal(f.act('commit',q).result.replayed,true);assert.equal(f.calls(),1);assert.equal(f.raw(),raw);
 assert.equal(f.act('commit',request({attemptId:'try2',expectedRevision:1})).result.reason,'owner-denied');assert.equal(f.raw(),raw);
});
test('real reducer and owner identity gates deny without attempting debit',()=>{
 for(const opts of [{available:0},{full:true},{change:r=>r.host.ownerDecision='denied'},{change:r=>r.host.cancelled=true},{change:r=>r.host.creative=true},{change:r=>r.host.availableUnits=9},{change:r=>r.descriptor.revision='stale'},{change:r=>r.inventoryRevision='stale'},{change:r=>r.action.expectedRevision=0},{change:r=>r.generation='foreign'},{change:r=>r.action.sourceRevision='stale'}]){
  const f=fixture(opts),raw=f.raw();assert.equal(f.act('commit',request()).result.reason,'owner-denied');assert.equal(f.raw(),raw);assert.equal(f.calls(),0);
 }
});
test('missing or partial owner settlement is rejected before aggregate commit',()=>{
 for(const debitMode of ['none','no-survival','stale-inventory','double','no-debit']){const f=fixture({debitMode}),raw=f.raw();assert.equal(f.act('commit',request()).result.reason,'owner-denied');assert.equal(f.calls(),1);assert.equal(f.raw(),raw);assert.equal(f.act('recover',request()).result.reason,'not-committed');}
});
test('all currently retrieved Artifice TC mining IDs are ineligible for consumption',()=>{
 const f=fixture(),raw=f.raw();for(const source of ['artifice:tool:bound-wedge','artifice:tool:clay-faced-mallet','artifice:tool:flint-edge-chisel','artifice:tool:flint-point-pick'])assert.equal(f.act('commit',request({source})).result.reason,'owner-denied');
 assert.equal(f.raw(),raw);assert.equal(f.calls(),0);
});
