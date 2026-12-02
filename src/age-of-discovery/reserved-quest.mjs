// Shared pending slot: exact owner-approved quest request; retained canonical reward receipt review, not a grant or new store.
import {planQuestLifecycle} from './quest-lifecycle-plan.mjs';
export function planReservedQuest(request,rawState,host){
 try{
 const p=JSON.parse(rawState).adventure?.pendingTrade;
 if(!p||p.actionKind!=="quest"||JSON.stringify(p.request)!==JSON.stringify(request)||!["worldId","profileId","generation"].every(k=>p.scope?.[k]===host.scope[k]))return null;
 Object.freeze(p.request);Object.freeze(p.scope);Object.freeze(p);
 if(host.verifyPending(p,rawState)!==true)return null;
 const result=planQuestLifecycle(request,rawState,host);
 if(!result||JSON.stringify(JSON.parse(result.state).adventure.pendingTrade)!==JSON.stringify(p))return null;
 return result;
 }catch{return null;}
}

export function readQuestOutcome({raw,host,transition,pending,verifySnapshot,verifyPending,verifyRewardEffect}){
 try{
 const p=JSON.parse(JSON.stringify(pending)),q=p.request;
 if(p.actionKind!=="quest"||!q||!["worldId","profileId","generation"].every(k=>p.scope?.[k]===host.scope[k])||verifyPending(p)!==true)return {ok:false};
 const s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||verifySnapshot(s,host.scope,q.actorId)!==true)return {ok:false};
 const rec=transition(raw,{kind:"recover",request:q},host).result;
 if(!rec.ok||rec.replayed!==true||!rec.receipt)return {ok:false};
 const row=rec.receipt,i=JSON.parse(q.evidence),o=JSON.parse(row.outcome),state=JSON.parse(JSON.parse(raw).state).adventure;
 if(row.revision!==q.expectedRevision+1||o.kind!=="adventure-quest-"+i.kind||o.questId!==i.questId||o.attempt!==i.attempt||!["worldId","profileId","generation","actorId"].every(k=>state.scope?.[k]===(k==="actorId"?q.actorId:host.scope[k])))return {ok:false};
 const run=state.runs.find(x=>x.definition.id===i.questId&&x.definition.version===i.definitionVersion&&x.run.attempt===i.attempt)?.run;
 if(!run)return {ok:false};
 if(i.kind==="complete"&&(run.status!=="completed"||run.completionClaim!==row.claim||o.rewardRef!==i.rewardRef||o.outcomeId!==i.outcomeId||o.policyVersion!==i.policyVersion||verifyRewardEffect(row,run,s,p)!==true))return {ok:false};
 if(i.kind==="abandon"&&run.status!=="abandoned")return {ok:false};
 if(!["accept","complete","abandon"].includes(i.kind)||JSON.stringify(pending)!==JSON.stringify(p))return {ok:false};
 return {ok:true,status:"committed",receiptRevision:row.revision,claim:row.claim,questId:i.questId,attempt:i.attempt,kind:i.kind};
 }catch{return {ok:false};}
}
