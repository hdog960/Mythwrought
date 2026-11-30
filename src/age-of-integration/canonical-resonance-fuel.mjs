// AU7: canonical fuel expenditure for one preadmitted heat generator.
// Owner must approve exact fuel item/unit mapping and actual observed tick window.
// Generated output is historical receipt evidence, NOT delivered or stored power.
import {describeGenerator,CONTRACT} from '../resonance/generation24/index.mjs';
import {createFuelCheckpoint,advanceFuelCheckpoint} from '../resonance/generation24/fuel-continuity.mjs';
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createCanonicalResonanceFuelRoute({scope,actorId,descriptor,fuelItemId,readWindow,verifyWindow}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!id(actorId)||!/^artifice:material:[a-z][a-z0-9-]*$/.test(fuelItemId)||typeof readWindow!=='function'||typeof verifyWindow!=='function')throw Error('Missing fuel authority');
 const d=describeGenerator(descriptor??{});
 if(d.model!=='heat'||!same(d,descriptor)||d.anchor[1]<-210||d.anchor[1]>256)throw Error('Invalid heat generator');
 const identity=Object.freeze({...scope}),source='resonance:fuel:'+d.id;
 return Object.freeze({source,plan(q,raw){
  try{
   if(q?.source!==source||q.actorId!==actorId||!id(q.attemptId)||typeof raw!=='string')return null;
   const a=JSON.parse(raw),row=a.resonanceGenerators?.[d.id],i=a.inventory;
   if(!row||!same(row.descriptor,d)||row.fuelItemId!==fuelItemId||!nat(row.nextTick)||String(row.nextTick)!==q.sourceRevision||!i||!nat(i.revision)||i.revision===Number.MAX_SAFE_INTEGER||!i.stock||!i.capacity||!Object.hasOwn(i.capacity,fuelItemId)||!nat(i.capacity[fuelItemId])||i.capacity[fuelItemId]>100000)return null;
   const stock=Object.hasOwn(i.stock,fuelItemId)?i.stock[fuelItemId]:0;
   if(!nat(stock)||stock>i.capacity[fuelItemId])return null;
   const v=readWindow(q,raw);
   if(!v||!['worldId','profileId','generation'].every(k=>v[k]===identity[k])||v.actorId!==actorId||v.attemptId!==q.attemptId||v.instanceKey!==d.instanceKey||v.startTick!==row.nextTick||v.inventoryRevision!==i.revision||v.fuelItemId!==fuelItemId||v.fuelUnitsPerItem!==1||v.placementApproved!==true||v.acquisitionApproved!==true||v.mappingApproved!==true||!nat(v.fuelBudget)||v.fuelBudget>stock||!Array.isArray(v.observations)||v.observations.length<1||v.observations.length>CONTRACT.maxCatchupTicks||verifyWindow(v,q,raw)!==true)return null;
   const frozen=JSON.parse(JSON.stringify(v));
   const checkpoint=createFuelCheckpoint(d,row.nextTick,frozen.fuelBudget),result=advanceFuelCheckpoint(d,checkpoint,frozen.observations),w=result.window;
   if(!nat(w.fuelConsumed)||w.fuelConsumed>stock||!nat(w.generated)||w.endTick<=row.nextTick||!same(readWindow(q,raw),frozen)||verifyWindow(frozen,q,raw)!==true)return null;
   const inventory=w.fuelConsumed?{...i,revision:i.revision+1,stock:{...i.stock,[fuelItemId]:stock-w.fuelConsumed}}:i;
   const next={...a,inventory,resonanceGenerators:{...a.resonanceGenerators,[d.id]:{...row,nextTick:result.checkpoint.nextTick}}};
   return {claim:source+':'+row.nextTick,state:JSON.stringify(next),outcome:JSON.stringify({version:1,kind:'resonance-fuel-window',instanceKey:d.instanceKey,startTick:w.startTick,endTick:w.endTick,fuelItemId,fuelConsumed:w.fuelConsumed,generated:w.generated,inventoryRevision:inventory.revision,states:w.states,deliveryAuthorized:false})};
  }catch{return null;}
 }});
}
