import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planBirthCompletion,planMaturation} from '../src/age-of-discovery/offspring-lifecycle.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const r={scope,reservationId:"fixture:birth",attemptId:"a1",expectedReservationRevision:"r1"};
 const reservation={scope,reservationId:r.reservationId,revision:"r1",committed:true,status:"pending",speciesId:"cow",policyRevision:"p1",birthNotBefore:100,parentIds:["cow1","cow2"]};
 const frame={scope,tick:100,mode:"survival",active:true,resident:true,safeBirthSpace:true,reservationValid:true,populationRevision:"pop1",population:2,reservedSlots:1,populationLimit:3,allocatedActorId:"fixture:calf",actorIdUnused:true,parentsEligible:true};
 const policy={speciesId:"cow",revision:"p1",maturationTicks:200};
 const birth=(v=reservation,f=frame,p=policy)=>planBirthCompletion(r,v,f,p,()=>true);
 const b=birth();assert(b.ok,"birth plan");assert(b.plan.offspring.speciesId==="cow"&&b.plan.offspring.stage==="juvenile","existing species juvenile");assert(b.plan.offspring.matureNotBefore===300,"maturation deadline");assert(b.plan.consumeReservedSlots===1&&b.plan.nextReservationStatus==="completed","reservation consumed");
 assert(!birth({...reservation,status:"completed"}).ok,"duplicate");assert(!birth({...reservation,committed:false}).ok,"not committed");assert(!birth(reservation,{...frame,tick:99}).ok,"early");assert(!birth(reservation,{...frame,population:3}).ok,"capacity");assert(!birth(reservation,{...frame,actorIdUnused:false}).ok,"duplicate actor");assert(!birth(reservation,{...frame,allocatedActorId:"cow1"}).ok,"parent alias");assert(!birth(reservation,{...frame,resident:false}).ok,"unloaded");assert(!birth(reservation,{...frame,parentsEligible:false}).ok,"parent");assert(!birth(reservation,frame,{...policy,speciesId:"horse"}).ok,"wrong species");
 const animal={...b.plan.offspring,scope,sourceRevision:"c1"};
 const mr={scope,attemptId:"m1",animalId:animal.animalId,expectedSourceRevision:"c1"};
 const mf={scope,tick:300,active:true,mode:"survival",resident:true,alive:true,careReady:true};
 const mature=(a=animal,f=mf)=>planMaturation(mr,a,f,()=>true);
 assert(mature().plan.nextStage==="mature","mature");assert(!mature(animal,{...mf,tick:299}).ok,"early maturity");assert(!mature(animal,{...mf,careReady:false}).ok,"care");assert(!mature({...animal,stage:"mature"}).ok,"repeat");assert(!mature({...animal,ownerId:"other"}).ok,"owner");assert(!planMaturation(mr,animal,mf,()=>false).ok,"unverified");
}
test('committed reservation birth and juvenile maturation proposals',()=>tests((ok,msg)=>assert.ok(ok,msg)));
