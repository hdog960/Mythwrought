// Exact material effect recomputation from owner-authenticated adjacent historical snapshots. No independent state archive or live witness grant.
import {planMaterialRecovery} from './material-recovery.mjs';
export function verifyMaterialEffect({before,after,host,actorId,transition,ports,verifyHistoricalSnapshot,authorize}){
 try{
 const prev=transition(before,{kind:"snapshot"},host).result,now=transition(after,{kind:"snapshot"},host).result;
 if(!prev.ok||!now.ok||prev.raw!==before||now.raw!==after||now.revision!==prev.revision+1||verifyHistoricalSnapshot(prev,now,host.scope,actorId)!==true)return {ok:false};
 const old=JSON.parse(before),next=JSON.parse(after),row=next.receipts.at(-1);
 if(!row||row.request.actorId!==actorId||row.request.expectedRevision!==prev.revision||row.revision!==now.revision||JSON.stringify(next.receipts.slice(0,-1))!==JSON.stringify(old.receipts))return {ok:false};
 const plan=planMaterialRecovery({raw:before,host,actorId,transition,ports,verifySnapshot:s=>s.raw===before},row.request,old.state,authorize);
 if(!plan||plan.claim!==row.claim||plan.outcome!==row.outcome||plan.state!==next.state)return {ok:false};
 return {ok:true,materialRevision:row.revision,claim:row.claim,through:JSON.parse(row.outcome).cursor};
 }catch{return {ok:false};}
}
