// Candidate exact adjacent material proof composed with existing canonical prefix witness. Owner supplies historical bytes and current-effect proof; no archive or acknowledgment authority.
import {reviewProcessedPrefix} from './consumer-witness.mjs';
import {verifyMaterialEffect} from './material-effect-proof.mjs';
export function reviewVerifiedMaterialPrefix({raw,host,actorId,consumer,transition,ports}){
 try{
 const exact=JSON.parse(raw),state=JSON.parse(exact.state).adventure;
 if(!state||!Number.isSafeInteger(state.cursor))return {ok:false};
 return reviewProcessedPrefix({raw,host,actorId,consumer,transition,ports:{...ports,verifyMaterialCommit:(row,current,snap)=>{
 const pair=ports.readHistoricalPair(row.revision,snap);
 if(!pair||typeof pair.before!=="string"||typeof pair.after!=="string")return false;
 const historical=JSON.parse(pair.after);
 if(historical.revision!==row.revision||JSON.stringify(historical.receipts)!==JSON.stringify(exact.receipts.slice(0,row.revision)))return false;
 const proof=verifyMaterialEffect({before:pair.before,after:pair.after,host,actorId,transition,ports:ports.recoveryPorts,verifyHistoricalSnapshot:ports.verifyHistoricalSnapshot,authorize:ports.authorizeHistorical});
 return proof.ok&&proof.claim===row.claim&&proof.through===current.cursor&&ports.verifyCurrentEffect(historical.state,exact.state,row,snap)===true;
 }}});
 }catch{return {ok:false};}
}
