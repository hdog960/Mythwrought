import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tamingPolicy,planTrustProgress,livestockProfile,careAssessment} from '../src/age-of-discovery/husbandry-policies.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const p={scope,speciesId:"cow",animalId:"cow-1",attemptId:"a1",baitId:"fixture:bait",baitPolicyRevision:"bp",sourceRevision:"s1",trustGain:20,quantity:1};
 const state={scope,speciesId:"cow",animalId:p.animalId,sourceRevision:"s1",revision:0,trust:45,nextTick:0,lastTick:0,attempts:[]};
 const o={scope,animalId:p.animalId,attemptId:"a1",sourceRevision:"s1",tick:10,response:"accepted"};
 const run=(q=p,s=state,v=o)=>planTrustProgress(q,s,v,()=>true);
 assert(tamingPolicy("cow").trustTarget===60,"cow tuning");assert(tamingPolicy("horse").trustTarget===100,"horse tuning");
 assert(tamingPolicy("sheep")===null,"ineligible");
 const result=run();assert(result.ok&&result.plan.next.trust===60,"trust cap");assert(result.plan.requiresOwnershipSettlement,"owner settlement");assert(state.trust===45,"pure");
 assert(run(p,state,{...o,response:"refused"}).plan.next.trust===40,"failed attempt");assert(run(p,{...state,trust:2},{...o,response:"refused"}).plan.next.trust===0,"floor");
 assert(result.plan.next.nextTick===22,"cooldown");assert(!run(p,{...state,nextTick:11}).ok,"early");
 assert(!run(p,{...state,attempts:["a1"]}).ok,"replay");assert(!run(p,state,{...o,sourceRevision:"s2"}).ok,"stale");
 assert(!planTrustProgress(p,state,o,()=>false).ok,"unauthorized");assert(!run(p,{...state,trust:60}).ok,"ownership not already granted");
 const cow=livestockProfile("cow");assert(cow.maximumHealth===31&&cow.body.height===1.45,"actual physical profile");assert(cow.grazes,"actual grazing");
 assert(livestockProfile("sheep").breedingEligible&&!livestockProfile("sheep").tamingEligible,"distinct eligibility");assert(livestockProfile("zombie")===null,"hostile");
 const frame={scope,ownerId:"a",animalId:"cow-1",speciesId:"cow",sourceRevision:"s1",resident:true,alive:true,health:31,fed:true,watered:true,sheltered:true,enclosed:true};
 const policy={speciesId:"cow",revision:"c1",requiresWater:true,requiresShelter:true,requiresEnclosure:true};
 assert(careAssessment(frame,policy,()=>true).readyForProductionAssessment,"care met");
 assert(careAssessment({...frame,fed:false,watered:false,health:20},policy,()=>true).unmet.join(",")==="feeding,water,health","needs");
 assert(!careAssessment({...frame,ownerId:"other"},policy,()=>true).ok,"ownership");
 assert(!careAssessment(frame,policy,()=>false).ok,"authority");assert(!careAssessment({...frame,resident:false},policy,()=>true).ok,"unloaded");
}
test('species trust and care controlled policy',()=>tests((ok,msg)=>assert.ok(ok,msg)));
