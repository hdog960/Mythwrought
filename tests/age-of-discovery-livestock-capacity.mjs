import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planBreeding,planRenewableProduct} from '../src/age-of-discovery/livestock-actions.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const parent=id=>({scope,animalId:id,speciesId:"cow",sourceRevision:"r1",ownerId:"a",resident:true,alive:true,mature:true,careReady:true,inReach:true,breedingPending:false,nextBreedingTick:0});
 const parents=[parent("fixture:a"),parent("fixture:b")],q={scope,attemptId:"fixture:breed",parentIds:parents.map(p=>p.animalId)};
 const policy={revision:"p1",speciesId:"cow",cooldownTicks:10,gestationTicks:20,feedItemId:"fixture:feed",feedPerParent:1};
 const c={scope,mode:"survival",active:true,tick:100,population:6,reservedSlots:1,populationLimit:8,populationRevision:"r1",feedAvailable:4,safeBirthSpace:true,compatiblePair:true};
 const plan=(ctx=c,v=()=>true)=>planBreeding(q,parents,policy,ctx,v);
 const p=plan();assert(p.ok&&p.plan.reserveBirthSlots===1&&p.plan.expectedReservedSlots===1,"last available reservation");
 assert(!plan({...c,reservedSlots:2}).ok,"existing reservations fill limit");
 assert(!plan({...c,reservedSlots:undefined}).ok,"unknown reservations fail closed");
 assert(!plan({...c,reservedSlots:-1}).ok,"invalid reservations");assert(!plan({...c,reservedSlots:100}).ok,"excess reservation");
 const mutable={...c};assert(!plan(mutable,()=>{mutable.reservedSlots=0;return true}).ok,"mutated capacity");
 const frame={...parent("fixture:a"),mode:"survival",active:true,feedAvailable:4,outputCapacity:2,tick:100,nextProductionTick:0};
 const pp={speciesId:"cow",revision:"p1",productItemId:"fixture:product",feedItemId:"fixture:feed",quantity:1,feedCost:1,interval:20};
 const pq={scope,animalId:frame.animalId,attemptId:"fixture:product",expectedSourceRevision:"r1"};
 assert(planRenewableProduct(pq,frame,pp,()=>true).ok,"approved controlled product");
 assert(!planRenewableProduct(pq,frame,pp,()=>false).ok,"owner denied");
 assert(!planRenewableProduct(pq,frame,pp,()=>{pp.quantity=2;return true}).ok,"mutated product policy");
}
test('existing reservations and production mutation fences',()=>tests((ok,msg)=>assert.ok(ok,msg)));
