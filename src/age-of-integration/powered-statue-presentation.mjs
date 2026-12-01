// S72: presentation only. No power grant, effect, consumption or new state.
// An awakened record is necessary but not sufficient: exact current network
// receipt and independently verified live delivery are required.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {createContinuityCodec} from '../age-of-ancients/portable-continuity.mjs';
const codec=createContinuityCodec(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),nat=x=>Number.isSafeInteger(x)&&x>=0;
export async function readPoweredStatuePresentation({world,worldKey,actorId,identities,isCurrent,verifyDelivery}={}){
 try{
  if(typeof isCurrent!=='function'||typeof verifyDelivery!=='function'||isCurrent()!==true||world?.isCurrent()!==true||
     !Array.isArray(identities)||identities.length<1||identities.length>8||new Set(identities).size!==identities.length||world.host.readContext()?.actorId!==actorId)return null;
  const snap=await world.transactions.snapshot(),checked=gameplayTransition(snap.raw,{kind:'snapshot'},world.host).result;
  if(!snap.ok||!checked.ok||checked.raw!==snap.raw||checked.revision!==snap.revision)return null;
  const aggregate=JSON.parse(snap.raw),state=JSON.parse(aggregate.state),anc=codec.decode(state.ancientsEncoded,{worldKey,actorId}),scope=world.host.scope,rows=[];
  for(const identity of identities){
   const record=anc.records.find(r=>r.identity===identity);
   if(!record?.discovered||!record.connected||!record.powered||record.destroyed)continue;
   const connection=aggregate.receipts.findLast(e=>{if(e.request.source!=='ancients:connection'||e.request.actorId!==actorId)return false;const o=JSON.parse(e.outcome);return o.kind==='ancients:connection'&&o.identity===identity&&o.shrineRevision===record.revision;});
   if(!connection)continue;
   const d=JSON.parse(connection.outcome).deliveryReference;
   if(!d||!nat(d.receiptRevision)||d.receiptRevision<1||d.receiptRevision>=connection.revision||!nat(d.tick))continue;
   const entry=aggregate.receipts[d.receiptRevision-1],o=JSON.parse(entry.outcome),c=state.resonanceCircuits?.[d.circuitId],device=c?.devices?.find(v=>v.id===d.deviceId),grant=o.grants?.find(v=>v.id===d.deviceId),source='resonance:network:'+d.circuitId;
   if(entry.revision!==d.receiptRevision||entry.request.actorId!==actorId||entry.request.source!==source||entry.request.sourceRevision!==String(d.tick)||entry.claim!==source+':'+d.tick||
      o.kind!=='resonance-network-tick'||o.deliveryAuthorized!==false||!same(o.allocationScope,scope)||o.circuitId!==d.circuitId||o.tick!==d.tick||o.topologyRevision!==d.topologyRevision||
      !c||c.nextTick!==d.tick+1||c.topologyRevision!==d.topologyRevision||!device||!nat(device.demand)||device.demand===0||grant?.delivered!==device.demand||o.disconnected?.some(v=>v.id===d.deviceId))continue;
   const f={scope,actorId,identity,revision:snap.revision,recordRevision:record.revision,connectionRevision:connection.revision,deliveryReference:d,device,grant};
   if(verifyDelivery(copy(f))===true)rows.push(f);
  }
  const after=await world.transactions.snapshot();
  if(!after.ok||after.raw!==snap.raw||isCurrent()!==true||world.isCurrent()!==true||world.host.readContext()?.actorId!==actorId)return null;
  return Object.freeze({scope:Object.freeze({...scope}),revision:snap.revision,rows:Object.freeze(rows.filter(f=>verifyDelivery(copy(f))===true).map(f=>Object.freeze(copy(f))))});
 }catch{return null;}
}
