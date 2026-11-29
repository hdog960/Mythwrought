// Compose the transferred GH button-mushroom proposal with GI2, never mutate scene sidecars.
// Trusted owner ports read and reduce the SAME aggregate; projection/mount is separately authorized.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const ITEM='artifice:material:button-mushroom';
export function createButtonMushroomPlan({scope,readState,resolveAttempt,proposeButtonMushroomHarvest,applyHarvest}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readState,resolveAttempt,proposeButtonMushroomHarvest,applyHarvest].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 const identity=Object.freeze({...scope});
 return(q,raw)=>{
  try{
   if(!q||![q.actorId,q.source,q.sourceRevision,q.attemptId].every(id)||typeof raw!=='string')return null;
   const b=readState(raw,q.actorId,q.source,ITEM);
   if(!b||!nat(b.sourceRevision)||String(b.sourceRevision)!==q.sourceRevision||b.depleted!==false||!id(b.inventoryRevision)||!nat(b.units)||b.units===Number.MAX_SAFE_INTEGER||typeof b.instanceKey!=='string')return null;
   const v=resolveAttempt(q,raw);
   if(!v||v.generation!==identity.generation||v.inventoryRevision!==b.inventoryRevision||!id(v.claim)||v.sourcePlacementApproved!==true||v.acquisitionApproved!==true)return null;
   const {request:h,descriptor,host}=v;
   if(!h||!host||h.world!==identity.worldId||h.profile!==identity.profileId||h.actor!==q.actorId||h.attempt!==q.attemptId||h.source!==q.source||h.expectedRevision!==b.sourceRevision||host.generation!==identity.generation||host.instanceKey!==b.instanceKey||host.depleted!==b.depleted)return null;
   const p=proposeButtonMushroomHarvest(h,descriptor,host);
   if(!p||p.reviewOnly!==true||p.committed!==false||p.world!==identity.worldId||p.profile!==identity.profileId||p.generation!==identity.generation||p.actor!==q.actorId||p.attempt!==q.attemptId||p.source!==q.source||p.instanceKey!==b.instanceKey||p.expectedRevision!==b.sourceRevision||p.nextRevision!==b.sourceRevision+1||p.depleted!==true||p.itemId!==ITEM||p.quantity!==1)return null;
   const next=applyHarvest(raw,Object.freeze({actorId:q.actorId,source:q.source,instanceKey:p.instanceKey,expectedSourceRevision:p.expectedRevision,nextSourceRevision:p.nextRevision,depleted:true,itemId:ITEM,quantity:p.quantity,expectedInventoryRevision:b.inventoryRevision}));
   if(typeof next!=='string'||next===raw)return null;
   const a=readState(next,q.actorId,q.source,ITEM);
   if(!a||a.instanceKey!==b.instanceKey||a.sourceRevision!==p.nextRevision||a.depleted!==true||a.units!==b.units+1||!id(a.inventoryRevision)||a.inventoryRevision===b.inventoryRevision)return null;
   return {claim:v.claim,state:next,outcome:JSON.stringify({version:1,kind:'button-mushroom-harvest',source:q.source,instanceKey:p.instanceKey,itemId:ITEM,quantity:1,sourceRevision:p.nextRevision,inventoryRevision:a.inventoryRevision})};
  }catch{return null;}
 };
}
