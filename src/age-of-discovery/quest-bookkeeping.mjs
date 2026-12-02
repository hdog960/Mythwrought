// Explicit, owner-authenticated terminal bookkeeping classification; never an adventure progress receipt.
import {readQuestReservation} from './quest-pending-history.mjs';
export function classifyQuestBookkeeping({raw,host,transition,actorId,row,ports}){
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||ports.verifySnapshot(snap,host.scope,actorId)!==true||!Number.isSafeInteger(row?.revision)||row.revision<1||JSON.stringify(JSON.parse(raw).receipts[row.revision-1])!==JSON.stringify(row))return {ok:false};
 const o=JSON.parse(row.outcome);
 const reserve=o.kind==="trade-pending"&&o.version===1&&o.pending?.actionKind==="quest";
 const clear=o.kind==="quest-pending-cleared"&&o.version===1;
 if(!reserve&&!clear)return {ok:false};
 const h=readQuestReservation({raw,host,transition,actorId,reservationRevision:reserve?row.revision:o.reservationRevision,ports});
 if(!h.ok||!h.clearance||!h.result||(clear&&h.clearance.revision!==row.revision)||ports.verifyBookkeeping(row,h,snap)!==true)return {ok:false};
 return {ok:true,classification:"irrelevant",revision:row.revision};
 }catch{return {ok:false};}
}
