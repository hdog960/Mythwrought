// AU2/AS5: committed allocation is necessary, never sufficient, for shrine power.
import {createCanonicalAncientsRoutes} from './canonical-ancients-routes.mjs';
import {createContinuityCodec} from '../age-of-ancients/portable-continuity.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>JSON.parse(JSON.stringify(x));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
export function composeCommittedAncientsEnergy({ports,ancients,networkRoute,circuitId,generatorId,verifyPhysicalDelivery,verifyCreatorPolicy}={}){
 if(!ports?.base||!Array.isArray(ports.routes)||![verifyPhysicalDelivery,verifyCreatorPolicy,ancients?.readObservation,ancients?.verifyDelivery,networkRoute?.plan].every(f=>typeof f==='function')||!id(circuitId)||!id(generatorId)||networkRoute.source!=='resonance:network:'+circuitId)throw Error('Missing committed energy authority');
 const scope=Object.freeze({...ports.base.scope}),actorId=ancients.actorId,ps={worldKey:ancients.worldKey,actorId},codec=createContinuityCodec();
 if(!same(ancients.scope,scope))throw Error('Inconsistent owner scope');
 const network=Object.freeze({source:networkRoute.source,plan(q,raw){
  const p=networkRoute.plan(q,raw);if(!p)return null;
  const o=JSON.parse(p.outcome);if(o.kind!=='resonance-network-tick'||o.circuitId!==circuitId||o.deliveryAuthorized!==false)return null;
  return {...p,outcome:JSON.stringify({...o,allocationScope:scope})};
 }});
 const owner=createCanonicalAncientsRoutes(ancients),read=raw=>codec.decode(JSON.parse(raw).ancientsEncoded,ps);
 const reference=d=>({receiptRevision:d.receiptRevision,circuitId:d.circuitId,deviceId:d.deviceId,tick:d.tick,topologyRevision:d.topologyRevision});
 const routes=owner.routes.map(r=>Object.freeze({source:r.source,plan(q,raw){
  const p=r.plan(q,raw);if(!p)return null;
  const o=JSON.parse(p.outcome),record=read(p.state).records.find(x=>x.identity===o.identity);
  if(r.source!=='ancients:select'&&!(r.source==='ancients:connection'&&record?.powered))return p;
  const w=ancients.readObservation(q,raw);if(w?.identity!==o.identity||w?.attemptId!==q.attemptId||w.delivery?.deliveryAuthorized!==true)return null;
  return {...p,outcome:JSON.stringify({...o,deliveryReference:reference(w.delivery)})};
 }}));
 const sourceSet=new Set(routes.map(r=>r.source));
 if(ports.routes.some(r=>r.source.startsWith('ancients:')||r.source===network.source||r.source==='resonance:fuel:'+generatorId))throw Error('Duplicate route or competing circuit fuel writer');
 const guard=(before,after,q)=>{
  try{
   if(ports.additionalCommitGuard!==undefined&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state);
   if(!q?.source?.startsWith('ancients:'))return s.ancientsEncoded===t.ancientsEncoded;
   if(!sourceSet.has(q.source)||q.actorId!==actorId||!same(JSON.parse(a.scope),[scope.worldId,scope.profileId,scope.generation])||a.revision+1!==b.revision)return false;
   const outcome=JSON.parse(b.receipts.at(-1).outcome),record=read(b.state).records.find(r=>r.identity===outcome.identity);
   if(!record||outcome.kind!==q.source)return false;
   if(q.source!=='ancients:select'&&!(q.source==='ancients:connection'&&record.powered))return true;
   const observation=copy(ancients.readObservation(q,a.state)),d=observation.delivery;
   if(observation.identity!==record.identity||observation.attemptId!==q.attemptId||!d||d.deliveryAuthorized!==true||!same(outcome.deliveryReference,reference(d))||!nat(d.receiptRevision)||d.receiptRevision<1||d.receiptRevision>a.revision||!id(d.deviceId)||d.circuitId!==circuitId||!nat(d.tick)||!id(d.topologyRevision))return false;
   const entry=a.receipts[d.receiptRevision-1],o=JSON.parse(entry.outcome);
   if(entry.revision!==d.receiptRevision||entry.request.actorId!==actorId||entry.request.source!==network.source||entry.request.sourceRevision!==String(d.tick)||entry.claim!==network.source+':'+d.tick||o.kind!=='resonance-network-tick'||!same(o.allocationScope,scope)||o.circuitId!==d.circuitId||o.tick!==d.tick||o.topologyRevision!==d.topologyRevision||o.deliveryAuthorized!==false)return false;
   const row=s.resonanceCircuits?.[d.circuitId],device=row?.devices?.find(x=>x.id===d.deviceId),grant=o.grants?.find(x=>x.id===d.deviceId);
   if(!row||row.generator!==generatorId||row.nextTick!==d.tick+1||row.topologyRevision!==d.topologyRevision||!device||!nat(device.demand)||device.demand===0||grant?.delivered!==device.demand||o.disconnected?.some(x=>x.id===d.deviceId))return false;
   for(const previous of a.receipts){if(!sourceSet.has(previous.request.source))continue;const p=JSON.parse(previous.outcome);if(p.deliveryReference?.receiptRevision===d.receiptRevision&&p.deliveryReference.deviceId===d.deviceId&&p.identity!==record.identity)return false;}
   const facts={scope,actorId,identity:record.identity,kind:q.source,receipt:entry,device,grant,observation};
   const verify=()=>ancients.verifyObservation(copy(observation),q,a.state)===true&&ancients.verifyDelivery(copy(observation),q,a.state)===true&&verifyPhysicalDelivery(copy(facts),q,a.state)===true&&verifyCreatorPolicy(copy(facts),q,a.state)===true;
   return verify()&&same(ancients.readObservation(q,a.state),observation)&&verify();
  }catch{return false;}
 };
 return {...ports,base:{...ports.base,validateState:raw=>ports.base.validateState(raw)===true&&owner.validate(raw)},routes:[...ports.routes,network,...routes],additionalCommitGuard:guard};
}
