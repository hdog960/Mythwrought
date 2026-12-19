// GI2 item-only composition of Survival's existing pure reducer. No catalog,
// inventory engine, health write, source approval or live host registration.
// All injected functions belong to the authorized host/owners and MUST be pure.
// readState must decode the same canonical aggregate bytes, not an external copy.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const item=x=>typeof x==='string'&&/^artifice:consumable:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const keys=['version','sessionId','revision','food','water','foodCarry','waterCarry','lastEndMs'];
const sameState=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]);
export function createSurvivalItemPlan({scope,readState,resolveAttempt,planConsumption,validSurvivalState,applyItemConsumption}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readState,resolveAttempt,planConsumption,validSurvivalState,applyItemConsumption].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 const identity=Object.freeze({...scope});
 return (request,raw)=>{
  try{
   if(!request||!item(request.source)||![request.actorId,request.attemptId,request.sourceRevision].every(id)||typeof raw!=='string')return null;
   const before=readState(raw,request.actorId,request.source);
   if(!before||validSurvivalState(before.survival)!==true||!id(before.inventoryRevision)||!count(before.units)||before.units<1)return null;
   const resolved=resolveAttempt(request,raw);
   if(!resolved||resolved.generation!==identity.generation||resolved.inventoryRevision!==before.inventoryRevision||!id(resolved.claim))return null;
   const {action,host,descriptor}=resolved;
   if(!action||!host||!descriptor||descriptor.kind!=='item'||descriptor.sourceId!==request.source||
      action.worldId!==identity.worldId||action.profileId!==identity.profileId||action.actorId!==request.actorId||action.attemptId!==request.attemptId||
      action.sourceId!==request.source||action.sourceRevision!==request.sourceRevision||action.expectedRevision!==before.survival.revision||
      host.availableUnits!==before.units)return null;
   // The owner's actual reducer decides cooldown, activity, revision, eligibility and bounded gain.
   const proposal=planConsumption(before.survival,action,host,descriptor,true);
   if(proposal?.ok!==true||proposal.kind!=='consumption'||proposal.reviewOnly!==true||proposal.committed!==false||
      proposal.debit?.kind!=='item'||proposal.debit.sourceId!==request.source||proposal.debit.units!==1||
      proposal.sourceRevision!==request.sourceRevision||proposal.descriptorRevision!==descriptor.revision||
      validSurvivalState(proposal.nextState)!==true||proposal.nextState.revision!==before.survival.revision+1)return null;
   // Existing owner reducer must settle exactly this debit and survival state in returned aggregate bytes.
   const next=applyItemConsumption(raw,Object.freeze({actorId:request.actorId,itemId:request.source,units:1,
     expectedInventoryRevision:before.inventoryRevision,expectedSurvivalRevision:before.survival.revision,nextSurvival:proposal.nextState}));
   if(typeof next!=='string'||next===raw)return null;
   const after=readState(next,request.actorId,request.source);
   if(!after||!id(after.inventoryRevision)||after.inventoryRevision===before.inventoryRevision||after.units!==before.units-1||
      validSurvivalState(after.survival)!==true||!sameState(after.survival,proposal.nextState))return null;
   // This is a plan, not a committed receipt. GI commits state and outcome together.
   const outcome=JSON.stringify({version:1,kind:'survival-item-consumption',itemId:request.source,units:1,
     sessionId:proposal.nextState.sessionId,sourceRevision:proposal.sourceRevision,descriptorRevision:proposal.descriptorRevision,
     survivalRevision:proposal.nextState.revision,inventoryRevision:after.inventoryRevision,delta:proposal.delta});
   return {claim:resolved.claim,state:next,outcome};
  }catch{return null;}
 };
}
