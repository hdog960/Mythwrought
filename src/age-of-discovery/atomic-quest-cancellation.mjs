// Owner-authorized same-revision cancellation; the clear receipt itself fences the original action. No additional store.
import {readQuestReservation} from './quest-pending-history.mjs';
export function planAtomicQuestCancellation({raw,host,transition,request,rawState,ports}){
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result,st=JSON.parse(rawState),p=st.adventure?.pendingTrade;
 if(!snap.ok||snap.raw!==raw||JSON.parse(raw).state!==rawState||!p||p.actionKind!=="quest"||request.actorId!==p.request.actorId||request.expectedRevision!==snap.revision||snap.revision!==p.request.expectedRevision||request.evidence!==JSON.stringify(p.request)||request.source===p.request.source)return null;
 const h=readQuestReservation({raw,host,transition,actorId:request.actorId,reservationRevision:snap.revision,ports});
 if(!h.ok||h.result||h.clearance||JSON.stringify(h.pending)!==JSON.stringify(p)||transition(raw,{kind:"recover",request:p.request},host).result.reason!=="not-committed"||ports.verifyAtomicCancellation(request,p,snap)!==true)return null;
 const claim=ports.clearClaim(request,p,{status:"denied"});
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim))return null;
 const state=JSON.stringify({...st,adventure:{...st.adventure,pendingTrade:null}});
 if(host.validateState(state)!==true)return null;
 return {claim,state,outcome:JSON.stringify({kind:"quest-pending-cleared",version:1,reservationRevision:p.request.expectedRevision,pendingRevision:p.pendingRevision,attemptId:p.request.attemptId,status:"denied",actionRevision:null,atomicCancellation:true})};
 }catch{return null;}
}
