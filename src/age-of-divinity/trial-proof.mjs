import {sacredTrials} from './trials-discovery.mjs';
import {religionSettlement} from './settlement.mjs';
import {covenantPolicies} from './policies.mjs';
function makeTrialProof(trials,settlement,policies){
 const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys=["worldId","profileId","generation","actorId"];
 // Read the existing Adventure completion, never create a quest or grant.
 function review(snapshot,policyId,reservationRevision,host,transition,adventure){
  try{
   if(!snapshot?.ok||host.verifySnapshot(copy(snapshot))!==true)return null;
   const checked=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!checked.ok||checked.raw!==snapshot.raw||checked.revision!==snapshot.revision)return null;
   const root=JSON.parse(JSON.parse(checked.raw).state),st=settlement.validate(root.divinity),p=policies.catalog.find(x=>x.trial.id===policyId);
   if(!p||st.core.active!==p.covenant||!root.adventure||!keys.every(k=>root.adventure.scope?.[k]===host.scope[k]))return null;
   const record=st.core.records.find(r=>r.id===p.covenant);
   if(!record||record.devotion<350)return null;
   const mapping=copy(host.readMapping(policyId,copy(checked)));
   const bound=trials.bind(policyId,mapping,(proposal,m)=>host.verifyMapping(copy(proposal),copy(m),copy(checked))===true,adventure.validateQuest);
   if(!bound)return null;
   const h=adventure.readQuestReservation({raw:checked.raw,host:host.gi,transition,actorId:host.scope.actorId,reservationRevision,ports:host.adventurePorts});
   if(!h.ok||h.result?.status!=="committed"||h.result.kind!=="complete"||h.result.questId!==bound.questId||!h.clearance)return null;
   const rows=root.adventure.runs.filter(x=>x.definition.id===bound.questId&&x.run.status==="completed");
   if(rows.length!==1)return null;
   const {definition,run}=rows[0];
   if(!same(definition,mapping.definition)||run.attempt!==h.result.attempt||run.completionClaim!==h.result.claim||!adventure.validateQuestRun(definition,run)||!keys.every(k=>run.scope[k]===host.scope[k]))return null;
   // Owner must prove sacred acceptance and objective provenance for this
   // exact attempt, including allegiance eligibility; ordinary quest completion
   // or a later religion switch cannot establish those facts.
   if(host.verifySacredAttempt(copy(bound),copy(run),copy(h),copy(checked),copy(st))!==true||!same(host.readMapping(policyId,copy(checked)),mapping))return null;
   return {policyId,covenant:p.covenant,questId:bound.questId,definitionVersion:bound.definitionVersion,mappingRevision:bound.mappingRevision,attempt:run.attempt,completionClaim:run.completionClaim,receiptRevision:h.result.receiptRevision,requiresOwnerCommit:true,acknowledgmentAuthorized:false};
  }catch{return null}
 }
 return review;
}
export const reviewSacredTrialCompletion=makeTrialProof(sacredTrials,religionSettlement,covenantPolicies);
