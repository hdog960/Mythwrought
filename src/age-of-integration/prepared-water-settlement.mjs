// GI2 bounded adoption of the owner-validated finite water snapshot and portion award.
// Full canonical snapshot only; no truncated mirror, extra store, or external liquid writes.
// Trusted host must reserve canonical placement, heat/vessel/station and acquisition.
const MAX=65536, ITEM='artifice:material:prepared-water-portion';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((x,i)=>Number.isSafeInteger(x)&&x===b[i]);
const bounded=x=>typeof x==='string'&&x.length<=MAX;
const at=(s,p)=>s.resident.cells.find(c=>same([c.x,c.y,c.z],p));
export function createPreparedWaterPlan({scope,preparation,codec,stage,readState,resolveAttempt,applyPreparation}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![codec?.decode,codec?.encode,stage,readState,resolveAttempt,applyPreparation].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 if(preparation?.version!==1||preparation.policyId!=='endurance-prepared-water-v1'||preparation.liquid!=='water'||preparation.unitsPerPortion!==2||preparation.credit?.item!==ITEM||preparation.credit.quantity!==1)throw Error('Unsupported owner mapping');
 const identity=Object.freeze({...scope}),units=preparation.unitsPerPortion;
 return(q,raw)=>{
  try{
   if(!q||![q.actorId,q.source,q.sourceRevision,q.attemptId].every(id)||!bounded(raw))return null;
   const b=readState(raw,q.actorId,ITEM);
   if(!b||!bounded(b.liquidEncoded)||!id(b.inventoryRevision)||!nat(b.units)||b.units===Number.MAX_SAFE_INTEGER)return null;
   const old=codec.decode(b.liquidEncoded);
   if(codec.encode(old)!==b.liquidEncoded||old.worldId!==identity.worldId||!nat(old.revision)||String(old.revision)!==q.sourceRevision)return null;
   const v=resolveAttempt(q,raw);
   if(!v||v.worldId!==identity.worldId||v.profileId!==identity.profileId||v.generation!==identity.generation||v.inventoryRevision!==b.inventoryRevision||
      v.canonicalPlacementApproved!==true||v.acquisitionApproved!==true||v.preparationPolicy!==preparation.policyId||!id(v.claim))return null;
   const h=v.request;
   if(!h||h.world!==identity.worldId||h.policy!==old.policyId||h.source!==q.source||h.actor!==q.actorId||h.attempt!==q.attemptId||
      h.expectedRevision!==old.revision||!id(h.vessel)||!id(h.station)||!Array.isArray(h.cell)||h.cell.length!==3||!h.cell.every(Number.isSafeInteger))return null;
   const before=at(old,h.cell);
   if(!before||before.id!=='water'||before.units<units||Object.keys(before.quantities).length)return null;
   const p=stage({shared:old,request:h});
   if(!p||p.expectedRevision!==old.revision||!p.request||!['world','policy','source','actor','attempt','vessel','station','expectedRevision'].every(k=>p.request[k]===h[k])||
      !same(p.request.cell,h.cell)||p.debit?.liquid!=='water'||p.debit.source!==q.source||!same(p.debit.cell,h.cell)||p.debit.units!==units||
      p.proposedCredit?.item!==ITEM||p.proposedCredit.quantity!==1||!bounded(p.encoded))return null;
   const nextLiquid=codec.decode(p.encoded);
   if(codec.encode(nextLiquid)!==p.encoded||codec.encode(p.shared)!==p.encoded||nextLiquid.worldId!==old.worldId||nextLiquid.policyId!==old.policyId||nextLiquid.revision!==old.revision+1)return null;
   const after=at(nextLiquid,h.cell);
   if(before.units===units?after!==undefined:(!after||after.id!=='water'||after.units!==before.units-units||Object.keys(after.quantities).length))return null;
   const next=applyPreparation(raw,Object.freeze({actorId:q.actorId,itemId:ITEM,quantity:1,expectedInventoryRevision:b.inventoryRevision,
      expectedLiquidRevision:old.revision,liquidEncoded:p.encoded}));
   if(!bounded(next)||next===raw)return null;
   const a=readState(next,q.actorId,ITEM);
   if(!a||a.liquidEncoded!==p.encoded||a.units!==b.units+1||!id(a.inventoryRevision)||a.inventoryRevision===b.inventoryRevision)return null;
   return {claim:v.claim,state:next,outcome:JSON.stringify({version:1,kind:'prepared-water-acquisition',source:q.source,cell:h.cell,liquidUnits:units,itemId:ITEM,quantity:1,liquidRevision:nextLiquid.revision,inventoryRevision:a.inventoryRevision,preparationPolicy:preparation.policyId})};
  }catch{return null;}
 };
}
