import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planAnimalCommand,planBreeding,planRenewableProduct} from '../src/age-of-discovery/livestock-actions.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const frame={scope,animalId:"cow1",speciesId:"cow",ownerId:"a",sourceRevision:"r1",mode:"survival",active:true,resident:true,alive:true,inReach:true,safeStay:true,safeRelease:true,ownerReleaseAllowed:true,followAllowed:true};
 const req={scope,animalId:"cow1",attemptId:"a1",expectedSourceRevision:"r1",command:"follow"};
 const command=(r=req,f=frame)=>planAnimalCommand(r,f,()=>true);
 assert(command().ok,"follow");assert(command({...req,command:"stay"}).ok,"stay");assert(!command({...req,command:"release"}).ok,"release confirmation");
 assert(command({...req,command:"release",confirmed:true}).plan.ownerMutation==="release","release plan");assert(!command({...req,command:"release",confirmed:true},{...frame,safeRelease:false}).ok,"unsafe release");assert(!command(req,{...frame,ownerId:"other"}).ok,"owner");assert(!command(req,{...frame,resident:false}).ok,"unloaded");
 const a={...frame,mature:true,careReady:true,breedingPending:false,nextBreedingTick:0},b={...a,animalId:"cow2"};
 const p={speciesId:"cow",revision:"b1",cooldownTicks:100,gestationTicks:50,feedItemId:"fixture:feed",feedPerParent:2};
 const c={scope,mode:"survival",active:true,tick:100,population:2,reservedSlots:0,populationLimit:4,populationRevision:"p1",feedAvailable:4,safeBirthSpace:true,compatiblePair:true};
 const br={scope,attemptId:"b1",parentIds:["cow1","cow2"]};
 const breed=(parents=[a,b],policy=p,context=c)=>planBreeding(br,parents,policy,context,()=>true);
 const result=breed();assert(result.ok,"eligible breeding");assert(result.plan.reserveBirthSlots===1&&result.plan.birthNotBefore===150,"bounded birth");assert(result.plan.nextBreedingTick===200,"cooldown");assert(result.plan.feedCost.quantity===4,"resource cost");
 assert(!breed([a,a]).ok,"same animal");assert(!breed([a,{...b,mature:false}]).ok,"juvenile");assert(!breed([a,{...b,nextBreedingTick:101}]).ok,"cooldown");assert(!breed([a,{...b,speciesId:"horse"}]).ok,"species");assert(!breed([a,b],p,{...c,population:4}).ok,"population cap");assert(!breed([a,b],p,{...c,feedAvailable:3}).ok,"feed");assert(!breed([a,b],p,{...c,compatiblePair:false}).ok,"pair");
 const pf={...a,tick:100,nextProductionTick:100,feedAvailable:2,outputCapacity:2};
 const pp={speciesId:"cow",revision:"p1",productItemId:"fixture:product",feedItemId:"fixture:feed",quantity:2,feedCost:1,interval:20};
 const produce=(f=pf,policy=pp)=>planRenewableProduct(req,f,policy,()=>true);
 assert(produce().ok&&produce().plan.nextProductionTick===120,"production");assert(!produce({...pf,tick:99}).ok,"cooldown");assert(!produce({...pf,feedAvailable:0}).ok,"feed");assert(!produce({...pf,outputCapacity:1}).ok,"capacity");assert(!produce({...pf,careReady:false}).ok,"care");assert(!planRenewableProduct(req,pf,pp,()=>false).ok,"owner denied");
}
test('animal management, breeding and renewable production proposals',()=>tests((ok,msg)=>assert.ok(ok,msg)));
