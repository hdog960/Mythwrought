// A Dungeon acknowledgment proves exact retained receipts in the committed GI2 snapshot.
// Non-defeat sources must be explicitly classified by the owner; unknown layouts fail closed.
import {gameplayTransition} from './gameplay-transactions.mjs';
export function createDungeonReceiptConsumer({host,actorId,settlements,verifyIrrelevant}={}){
 if(!host||!Array.isArray(settlements)||!settlements.length||settlements.length>64||settlements.some(s=>typeof s?.recover!=='function')||typeof verifyIrrelevant!=='function')throw Error('Missing Dungeon consumer authority');
 const verify=(ack,raw)=>{
  try{
   const snap=gameplayTransition(raw,{kind:'snapshot'},host).result;
   if(!snap.ok||ack?.consumer!=='dungeon'||ack.expectedRevision!==snap.revision||!Number.isSafeInteger(ack.through)||ack.through<1||ack.through>snap.revision||ack.witness!=='fd-reviewed:'+ack.through)return false;
   const views=settlements.map(s=>s.recover(raw,host,actorId));
   if(views.some(v=>!v||v.revision!==snap.revision||typeof v.verifyReceipt!=='function'))return false;
   // Global prefix, not actor-filtered pages: another actor's receipt cannot be silently skipped.
   const record=JSON.parse(snap.raw);
   for(const row of record.receipts.slice(0,ack.through)){
    if(row.request.actorId!==actorId)return false;
    if(row.request.source==='fd:defeat'){
     if(views.filter(v=>v.verifyReceipt(row)).length!==1)return false;
    }else if(verifyIrrelevant(row,host.scope)!==true)return false;
   }
   return true;
  }catch{return false;}
 };
 return Object.freeze({verify});
}
