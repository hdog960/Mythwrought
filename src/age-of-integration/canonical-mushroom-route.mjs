// AU2/AU4: canonical source depletion and inventory credit, no scene-sidecar writer.
// Register only a genuinely admitted original source. This is not admission authority.
import {harvestFungalIdentity} from '../age-of-harvest/fungal-identity.mjs';
import {proposeButtonMushroomHarvest} from '../age-of-harvest/button-mushroom.mjs';
import {createButtonMushroomPlan} from './button-mushroom-settlement.mjs';
const ITEM='artifice:material:button-mushroom';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
export function createCanonicalMushroomRoute({scope,actorId,descriptor,readObservation,verifyObservation}={}){
 const d=descriptor&&JSON.parse(JSON.stringify(descriptor)),identity=harvestFungalIdentity(d);
 if(!identity||identity.sceneId!=='scene48:button-mushroom'||!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!id(actorId)||typeof readObservation!=='function'||typeof verifyObservation!=='function')throw Error('Missing admitted mushroom owner');
 const source=identity.source;
 function readState(raw,actor,src,item){
  if(actor!==actorId||src!==source||item!==ITEM)return null;
  const a=JSON.parse(raw),row=obj(a.harvestSources)&&Object.hasOwn(a.harvestSources,source)&&a.harvestSources[source],i=a.inventory;
  if(!obj(row)||row.instanceKey!==identity.instanceKey||!nat(row.revision)||typeof row.depleted!=='boolean'||!obj(i)||!nat(i.revision)||i.revision===Number.MAX_SAFE_INTEGER||!obj(i.stock)||!obj(i.capacity)||!Object.hasOwn(i.capacity,ITEM)||!nat(i.capacity[ITEM])||i.capacity[ITEM]>100000)return null;
  const units=Object.hasOwn(i.stock,ITEM)?i.stock[ITEM]:0;
  if(!nat(units)||units>i.capacity[ITEM])return null;
  return {instanceKey:row.instanceKey,sourceRevision:row.revision,depleted:row.depleted,inventoryRevision:String(i.revision),units,capacity:i.capacity[ITEM]};
 }
 const plan=createButtonMushroomPlan({scope,readState,proposeButtonMushroomHarvest,
  resolveAttempt(q,raw){
   const b=readState(raw,q.actorId,q.source,ITEM);
   if(!b||b.units>=b.capacity)return null;
   const v=readObservation(q,raw);
   if(!v||!v.request||!v.host||v.inventoryRevision!==b.inventoryRevision||v.host.revision!==b.sourceRevision||v.host.instanceKey!==identity.instanceKey||verifyObservation(v,q,raw)!==true)return null;
   return {...v,descriptor:d,claim:source};
  },
  applyHarvest(raw,delta){
   const b=readState(raw,delta.actorId,delta.source,delta.itemId);
   if(!b||b.depleted||b.units>=b.capacity||delta.expectedSourceRevision!==b.sourceRevision||delta.nextSourceRevision!==b.sourceRevision+1||delta.expectedInventoryRevision!==b.inventoryRevision||delta.quantity!==1||delta.depleted!==true||delta.instanceKey!==b.instanceKey)return null;
   const a=JSON.parse(raw),i=a.inventory,row=a.harvestSources[source];
   const next={...a,inventory:{...i,revision:i.revision+1,stock:{...i.stock,[ITEM]:b.units+1}},harvestSources:{...a.harvestSources,[source]:{...row,revision:delta.nextSourceRevision,depleted:true}}};
   return JSON.stringify(next);
  }
 });
 return Object.freeze({source,plan});
}
