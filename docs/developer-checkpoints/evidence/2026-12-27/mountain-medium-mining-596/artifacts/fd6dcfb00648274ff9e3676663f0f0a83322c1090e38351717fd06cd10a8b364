// AU3/AU6: original LR tables, single GI2 semantic claim, no extra loot ledger.
// Owner must resolve an actual immutable death receipt and canonical inventory.
import {resolvePreview,lootTables,known,mobIds} from '../age-of-artifice/lr/loot.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const short=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const tables=JSON.parse(JSON.stringify(lootTables));
export function createStarterLootPlan({scope,readInventory,replaceInventory,resolveDeath,verifyDeath}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readInventory,replaceInventory,resolveDeath,verifyDeath].every(f=>typeof f==='function'))throw Error('Missing loot owner');
 const identity=Object.freeze({...scope}),ids=new Set(known);
 return(q,raw)=>{
  try{
   if(!q||q.source!=='artifice:loot:mob-death'||!id(q.actorId)||!id(q.attemptId)||!id(q.sourceRevision)||typeof raw!=='string')return null;
   const v=resolveDeath(q,raw);
   if(!v||!['worldId','profileId','generation'].every(k=>v[k]===identity[k])||v.actorId!==q.actorId||v.sourceRevision!==q.sourceRevision||!short(v.deathId)||!short(v.seed)||v.mode!=='survival'||v.defeated!==true||v.natural!==true||v.creditedActorId!==q.actorId||!mobIds.includes(v.speciesId)||verifyDeath(Object.freeze({...v}),q,raw)!==true)return null;
   const table=tables.find(t=>t.sourceRef===v.speciesId);
   if(!table)return null;
   const claim='loot:'+v.deathId,before=readInventory(raw,q.actorId);
   if(!before||!nat(before.revision)||before.revision===Number.MAX_SAFE_INTEGER||before.revision!==v.inventoryRevision||!before.stock||!before.capacity)return null;
   for(const [k,n] of Object.entries(before.capacity))if(!id(k)||!nat(n)||n>100000)return null;
   for(const [k,n] of Object.entries(before.stock))if(!Object.hasOwn(before.capacity,k)||!nat(n)||n>before.capacity[k])return null;
   const result=resolvePreview(table,{authority:'isolated-preview',sourceRef:v.speciesId,claimId:claim,seed:v.seed},known,mobIds);
   if(!result.ok)return null;
   const stock={...before.stock};
   for(const a of result.awards){if(!ids.has(a.itemId)||!Object.hasOwn(before.capacity,a.itemId))return null;const n=(stock[a.itemId]??0)+a.quantity;if(!nat(n)||n>before.capacity[a.itemId])return null;stock[a.itemId]=n;}
   const inventory={...before,stock,revision:before.revision+1};
   const next=replaceInventory(raw,q.actorId,inventory);
   if(typeof next!=='string'||next===raw||!same(readInventory(next,q.actorId),inventory)||replaceInventory(next,q.actorId,before)!==raw)return null;
   return {claim,state:next,outcome:JSON.stringify({version:1,kind:'starter-mob-loot',deathId:v.deathId,speciesId:v.speciesId,sourceRevision:v.sourceRevision,tableId:table.id,awards:result.awards,inventoryRevision:inventory.revision})};
  }catch{return null;}
 };
}
