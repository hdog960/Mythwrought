// Candidate canonical quest lifecycle plan. Existing quest reducer and owner reward effect only; no independent grant/store.
import {abandonQuest,confirmQuestCompletion} from './quest-engine.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
import {planQuestAcceptance} from './quest-access.mjs';
import {planOutcomeSettlement} from './quest-routing.mjs';
export function planQuestLifecycle(request,rawState,host){
 try{
 const root=JSON.parse(rawState),state=root.adventure,scope={...host.scope,actorId:request.actorId};
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const intent=JSON.parse(request.evidence);
 if(!state||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision>=Number.MAX_SAFE_INTEGER||!["worldId","profileId","generation","actorId"].every(k=>state.scope?.[k]===scope[k])||intent.expectedAdventureRevision!==state.revision||!["accept","complete","abandon"].includes(intent.kind)||!token(intent.questId)||!Number.isSafeInteger(intent.attempt)||intent.attempt<1||!validateCompleteRuns(scope,state.runs,(rows,s)=>host.verifyRuns(rows,s)===true))return null;
 const claim=host.lifecycleClaim(request,Object.freeze({...intent}),rawState);if(!token(claim)||host.verifyAction(request,Object.freeze({...intent}),rawState)!==true)return null;
 let next,base=root,outcome={kind:"adventure-quest-"+intent.kind,questId:intent.questId,attempt:intent.attempt};
 if(intent.kind==="accept"){
 const definition=host.readDefinition(intent.questId,intent.definitionVersion);
 if(!definition||definition.id!==intent.questId||definition.version!==intent.definitionVersion)return null;
 const p=planQuestAcceptance({scope,state,definition,request:{...intent,scope,aggregateRevision:request.expectedRevision},host});if(!p.ok)return null;next=p.next;
 }else{
 const idx=state.runs.findIndex(x=>x.definition.id===intent.questId&&x.run.attempt===intent.attempt);if(idx<0)return null;
 const {definition:d,run}=state.runs[idx];
 if(d.version!==intent.definitionVersion||run.lastRevision!==intent.expectedQuestRevision)return null;
 let changed;
 if(intent.kind==="abandon"){changed=abandonQuest(d,run);}
 else{
 const policy=host.readOutcomePolicy(d,run),p=planOutcomeSettlement(d,run,policy,intent.outcomeId,host);
 if(!p.ok||p.plan.expectedCompletionRevision!==intent.expectedCompletionRevision||p.plan.rewardRef!==intent.rewardRef||p.plan.rewardRevision!==intent.rewardRevision||p.plan.outcomePolicyVersion!==intent.policyVersion)return null;
 const proof=Object.freeze({...p.plan,scope:Object.freeze({...p.plan.scope}),objectiveCounts:Object.freeze({...p.plan.objectiveCounts}),claimKey:Object.freeze({...p.plan.claimKey,scope:Object.freeze({...p.plan.claimKey.scope})})});
 const result=host.applyReward(rawState,proof);
 if(typeof result!=="string"||result.length>65536||host.verifyRewardEffect(rawState,result,proof)!==true)return null;
 base=JSON.parse(result);if(JSON.stringify(base.adventure)!==JSON.stringify(state))return null;
 const receipt=Object.freeze({claim});
 const c=confirmQuestCompletion(d,run,receipt,(r,completion)=>host.verifyCompletionProposal(request,r,completion,proof,result)===true);
 if(!c.ok)return null;changed=c.run;outcome={...outcome,rewardRef:proof.rewardRef,outcomeId:proof.outcomeId,policyVersion:proof.outcomePolicyVersion};
 }
 next={...state,revision:state.revision+1,runs:state.runs.map((x,i)=>i===idx?{definition:d,run:changed}:x)};
 }
 if(JSON.stringify(next).length>48000||!validateCompleteRuns(scope,next.runs,()=>true))return null;
 const bytes=JSON.stringify({...base,adventure:next});
 if(bytes.length>65536||host.validateState(bytes)!==true)return null;
 return {claim,state:bytes,outcome:JSON.stringify(outcome)};
 }catch{return null;}
}
