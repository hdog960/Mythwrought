// AU2/AU4: fixed canonical prepared-water debit and credit. No source admission,
// world sidecar mutation, invented vessel, heat or station authority.
import {createPreparedWaterPlan} from './prepared-water-settlement.mjs';
import {createPreparedWaterStage} from '../liquids/water/content/prepared-water-stage.mjs';
import {createLiquidEngine} from '../liquids/core/engine.mjs';
import {preparedWaterPreparation} from '../age-of-endurance/starter-acquisition.mjs';
const ITEM='artifice:material:prepared-water-portion';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,80}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createCanonicalPreparedWaterRoute({scope,actorId,source,codec,engineOptions,readObservation,verifyObservation}={}){
 if(!scope||!id(actorId)||!id(source)||!codec||!engineOptions||typeof readObservation!=='function'||typeof verifyObservation!=='function')throw Error('Missing water authority');
 const identity=Object.freeze({...scope});
 function readState(raw,actor,item){
  if(actor!==actorId||item!==ITEM)return null;
  const a=JSON.parse(raw),i=a.inventory;
  if(typeof a.liquidEncoded!=='string'||!obj(i)||!nat(i.revision)||i.revision===Number.MAX_SAFE_INTEGER||!obj(i.stock)||!obj(i.capacity)||!Object.hasOwn(i.capacity,ITEM)||!nat(i.capacity[ITEM])||i.capacity[ITEM]>100000)return null;
  const units=Object.hasOwn(i.stock,ITEM)?i.stock[ITEM]:0;
  if(!nat(units)||units>i.capacity[ITEM])return null;
  return {liquidEncoded:a.liquidEncoded,inventoryRevision:String(i.revision),units,capacity:i.capacity[ITEM]};
 }
 function plan(q,raw){
  try{
   if(q?.source!==source||q.actorId!==actorId)return null;
   const b=readState(raw,actorId,ITEM);
   if(!b||b.units>=b.capacity)return null;
   const observation=readObservation(q,raw);
   if(!observation||verifyObservation(observation,q,raw)!==true)return null;
   const frozen=JSON.parse(JSON.stringify(observation));
   const fresh=()=>{const current=readObservation(q,raw);return same(current,frozen)&&verifyObservation(current,q,raw)===true?current:null;};
   const stage=createPreparedWaterStage({codec,createLiquidEngine,engineOptions,unitsPerPortion:preparedWaterPreparation.unitsPerPortion,readAuthority:()=>fresh()?.authority}).stage;
   const settle=createPreparedWaterPlan({scope:identity,preparation:preparedWaterPreparation,codec,stage,readState,
    resolveAttempt(){const v=fresh();return v?{...v,claim:'water:'+source+':'+q.sourceRevision}:null;},
    applyPreparation(before,delta){
     const prior=readState(before,delta.actorId,ITEM);
     if(!prior||prior.units>=prior.capacity||delta.itemId!==ITEM||delta.quantity!==1||delta.expectedInventoryRevision!==prior.inventoryRevision||delta.expectedLiquidRevision!==Number(q.sourceRevision)||!fresh())return null;
     const a=JSON.parse(before),i=a.inventory;
     return JSON.stringify({...a,liquidEncoded:delta.liquidEncoded,inventory:{...i,revision:i.revision+1,stock:{...i.stock,[ITEM]:prior.units+1}}});
    }
   });
   return settle(q,raw);
  }catch{return null;}
 }
 return Object.freeze({source,plan});
}
