// AU7: single preadmitted heat circuit tick in the existing GI2 aggregate.
// Actual generation, fuel and storage accounting; no live topology or device authority is invented.
import {createCanonicalResonanceFuelRoute} from './canonical-resonance-fuel.mjs';
import {allocateFromChannelGraph} from '../resonance/network36/graph-allocation.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>JSON.parse(JSON.stringify(x));
export function createCanonicalResonanceNetworkRoute({scope,actorId,circuitId,descriptor,fuelItemId,readWindow,verifyWindow,readTopology,verifyTopology}={}){
 if(!id(circuitId)||![readTopology,verifyTopology].every(f=>typeof f==='function'))throw Error('Missing network authority');
 const fuel=createCanonicalResonanceFuelRoute({scope,actorId,descriptor,fuelItemId,readWindow,verifyWindow});
 const pinned=Object.freeze({...scope}), generator=descriptor.id, anchor=[...descriptor.anchor], source='resonance:network:'+circuitId;
 return Object.freeze({source,plan(q,raw){
  try{
   if(q?.source!==source||q.actorId!==actorId||typeof raw!=='string'||raw.length>65536)return null;
   const a=JSON.parse(raw),row=a.resonanceCircuits?.[circuitId],tick=row?.nextTick;
   if(!nat(tick)||tick===Number.MAX_SAFE_INTEGER||String(tick)!==q.sourceRevision||row.generator!==generator||
    !id(row.topologyRevision)||!Array.isArray(row.devices)||!Array.isArray(row.stores)||row.devices.length>64||row.stores.length>64||
    [...row.devices,...row.stores].some(x=>!id(x?.id))||
    new Set([generator,...row.devices.map(x=>x.id),...row.stores.map(x=>x.id)]).size!==1+row.devices.length+row.stores.length)return null;
   const t=copy(readTopology(q,raw));
   if(!t||!['worldId','profileId','generation'].every(k=>t[k]===pinned[k])||t.actorId!==actorId||t.attemptId!==q.attemptId||
    t.circuitId!==circuitId||t.tick!==tick||t.topologyRevision!==row.topologyRevision||
    !Array.isArray(t.channels)||!Array.isArray(t.endpoints)||t.channels.length+t.endpoints.length>4096||
    !same(t.devices,row.devices)||!same(t.stores,row.stores)||verifyTopology(t,q,raw)!==true)return null;
   const members=[generator,...row.devices.map(x=>x.id),...row.stores.map(x=>x.id)].sort();
   if(!same(t.endpoints.map(x=>x.id).sort(),members))return null;
   const e=t.endpoints.find(x=>x.id===generator);
   if(!same([e.x,e.y,e.z],anchor))return null;
   // Never credit an earlier standalone fuel receipt or a catch-up window.
   const staged=fuel.plan({...q,source:fuel.source},raw);
   if(!staged)return null;
   const generated=JSON.parse(staged.outcome);
   if(generated.startTick!==tick||generated.endTick!==tick+1||generated.states.length!==1||
    generated.states[0].tick!==tick||generated.states[0].generated!==generated.generated||generated.deliveryAuthorized!==false)return null;
   const graph=allocateFromChannelGraph({channels:t.channels,endpoints:t.endpoints,generation:[{id:generator,available:generated.generated}],devices:row.devices,stores:row.stores,tick});
   // A detached or ambiguous generator cannot spend fuel in this circuit tick.
   if(graph.disconnected.some(x=>x.id===generator))return null;
   // Disconnected stores remain unchanged.
   const charges=new Map(graph.allocation.networks.flatMap(n=>n.stores).map(s=>[s.id,s.charge]));
   const enabled=new Set(graph.allocation.networks.flatMap(n=>n.enabled));
   const grants=row.devices.map(d=>({id:d.id,delivered:enabled.has(d.id)?d.demand:0}));
   const stores=row.stores.map(s=>({...s,charge:charges.get(s.id)??s.charge}));
   if(!same(readTopology(q,raw),t)||verifyTopology(t,q,raw)!==true)return null;
   // Recheck the same exact fuel settlement after topology observation.
   if(!same(fuel.plan({...q,source:fuel.source},raw),staged))return null;
   const next=JSON.parse(staged.state);
   next.resonanceCircuits={...next.resonanceCircuits,[circuitId]:{...row,nextTick:tick+1,stores}};
   const state=JSON.stringify(next);
   if(state.length>65536)return null;
   return {claim:source+':'+tick,state,outcome:JSON.stringify({version:1,kind:'resonance-network-tick',circuitId,tick,topologyRevision:row.topologyRevision,generated:generated.generated,fuelConsumed:generated.fuelConsumed,totals:graph.allocation.totals,disconnected:graph.disconnected,grants,stores,deliveryAuthorized:false})};
  }catch{return null;}
 }});
}
