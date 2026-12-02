// AD1/AD4 owner-approved acceptance and reward preview. No reward grant or new canonical authority.
import {startQuest,validateQuest} from './quest-engine.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
import {selectQuestOutcome} from './adventure-policies.mjs';
export function planQuestAcceptance({scope,state,definition,request,host}){
 const fail=reason=>({ok:false,reason});
 try{
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>typeof a[k]==="string"&&a[k]===b[k]);
 if(!same(scope,state?.scope)||!same(scope,request?.scope)||request.questId!==definition.id||request.definitionVersion!==definition.version||request.expectedAdventureRevision!==state.revision||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision===Number.MAX_SAFE_INTEGER||!Number.isSafeInteger(request.aggregateRevision)||request.aggregateRevision<0||!validateCompleteRuns(scope,state.runs,(rs,s)=>host.verifyRuns(rs,s)===true)||state.runs.length>=32||!validateQuest(definition)||host.verifyDefinition(definition,scope)!==true||host.verifyAccess(request,definition,state)!==true)return fail("unverified-acceptance");
 const completed=state.runs.filter(x=>x.run.status==="completed");
 if(completed.some(x=>host.verifyCompletion(x.definition,x.run,scope)!==true))return fail("unverified-history");
 const previous=state.runs.filter(x=>x.definition.id===definition.id);
 if(previous.some(x=>["active","ready"].includes(x.run.status)))return fail("already-active");
 const last=Math.max(0,...previous.map(x=>x.run.attempt));
 if(last===Number.MAX_SAFE_INTEGER||request.attempt!==last+1)return fail("wrong-attempt");
 const history={completed:completed.map(x=>x.definition.id),acceptedAfterRevision:request.aggregateRevision};
 const run=startQuest(definition,scope,request.attempt,history,()=>true);
 const next={...state,revision:state.revision+1,runs:[...state.runs,{definition:JSON.parse(JSON.stringify(definition)),run}]};
 if(JSON.stringify(next).length>48000)return fail("adventure-state-budget");
 return {ok:true,expectedAdventureRevision:state.revision,expectedAggregateRevision:request.aggregateRevision,next};
 }catch{return fail("unavailable");}
}

export function previewQuestRewards(def,run,policy,host){
 try{
 const initial=selectQuestOutcome(def,run,policy,null,(p,v)=>host.verifyOutcomePolicy(p,v)===true);
 if(!initial.ok)return {ok:false,reason:initial.reason};
 const rows=[];
 for(const id of initial.eligible){
 const p=selectQuestOutcome(def,run,policy,id,(v,x)=>host.verifyOutcomePolicy(v,x)===true);
 if(!p.ok)return {ok:false,reason:"changed-policy"};
 const reward=host.readReward(p.plan);
 if(!reward||host.verifyReward(reward,p.plan)!==true||typeof reward.rewardRef!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(reward.rewardRef)||typeof reward.revision!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(reward.revision)||typeof reward.label!=="string"||!reward.label.trim()||reward.label.length>128)return {ok:false,reason:"unverified-reward"};
 rows.push({outcomeId:id,label:reward.label,rewardRef:reward.rewardRef,rewardRevision:reward.revision,policyVersion:policy.version});
 }
 return {ok:true,rows,previewOnly:true};
 }catch{return {ok:false,reason:"unavailable"};}
}
