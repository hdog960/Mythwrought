// AD8/AD9 candidate trust and care plans only; no animal/inventory/clock mutations or product grants.
import {getSpecies} from '../mobs/species.mjs';
import {speciesEligibility} from './owner-observations.mjs';
export function tamingPolicy(speciesId){
 if(!speciesEligibility(speciesId)?.taming)return null;
 // Provisional balance, not a canonical creature profile or food definition.
 return speciesId==="cow"?{speciesId,trustTarget:60,cooldownTicks:12,failureLoss:5}:speciesId==="horse"?{speciesId,trustTarget:100,cooldownTicks:24,failureLoss:10}:null;
}

export function planTrustProgress(proposal,state,observation,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 const policy=tamingPolicy(proposal?.speciesId);
 if(!policy||!state||!observation||typeof verify!=="function"||verify(proposal,state,observation,policy)!==true)return fail("unverified-attempt");
 if(!same(proposal.scope,state.scope)||!same(proposal.scope,observation.scope)||!token(proposal.animalId)||!token(proposal.attemptId)||!token(proposal.baitId)||!token(proposal.baitPolicyRevision)||!token(proposal.sourceRevision)||state.animalId!==proposal.animalId||state.speciesId!==proposal.speciesId||observation.animalId!==proposal.animalId||observation.attemptId!==proposal.attemptId||observation.sourceRevision!==proposal.sourceRevision||state.sourceRevision!==proposal.sourceRevision||!int(state.revision,0,Number.MAX_SAFE_INTEGER-1)||!int(state.trust,0,policy.trustTarget)||!int(state.nextTick,0,Number.MAX_SAFE_INTEGER)||!int(state.lastTick,0,Number.MAX_SAFE_INTEGER)||!int(observation.tick,state.lastTick,Number.MAX_SAFE_INTEGER-policy.cooldownTicks)||!int(proposal.trustGain,1,100)||!int(proposal.quantity,1,999)||!["accepted","refused"].includes(observation.response)||!Array.isArray(state.attempts)||state.attempts.length>=256||!state.attempts.every(token)||new Set(state.attempts).size!==state.attempts.length)return fail("invalid-trust-state");
 if(state.trust===policy.trustTarget)return fail("ownership-settlement-required");
 if(state.attempts.includes(proposal.attemptId))return fail("duplicate-attempt");
 if(observation.tick<state.nextTick)return fail("cooldown");
 const accepted=observation.response==="accepted";
 const trust=accepted?Math.min(policy.trustTarget,state.trust+proposal.trustGain):Math.max(0,state.trust-policy.failureLoss);
 return {ok:true,plan:{scope:{...proposal.scope},animalId:proposal.animalId,speciesId:proposal.speciesId,attemptId:proposal.attemptId,expectedRevision:state.revision,sourceRevision:proposal.sourceRevision,baitPolicyRevision:proposal.baitPolicyRevision,baitCost:{itemId:proposal.baitId,quantity:proposal.quantity},response:observation.response,requiresOwnershipSettlement:trust===policy.trustTarget,next:{...state,revision:state.revision+1,trust,lastTick:observation.tick,nextTick:observation.tick+policy.cooldownTicks,attempts:[...state.attempts,proposal.attemptId]}}};
 }catch{return fail("unavailable");}
}

export function livestockProfile(speciesId){
 const s=getSpecies(speciesId);
 if(!s||s.classification!=="passive"||!speciesEligibility(speciesId)?.breeding)return null;
 return {speciesId:s.id,body:{radius:s.body.radius,height:s.body.height},maximumHealth:s.combat.health,grazes:s.behavior.grazes,habitats:[...s.habitat.biomes],movement:[...s.movement.capabilities],tamingEligible:s.taming.eligible,breedingEligible:true,feedPolicy:"owner-mapping-required",waterPolicy:"owner-mapping-required",shelterPolicy:"owner-mapping-required",productPolicy:"owner-mapping-required"};
}

export function careAssessment(frame,policy,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const p=livestockProfile(frame?.speciesId);
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!p||!policy||typeof verify!=="function"||verify(frame,policy,p)!==true||!frame.scope||!["worldId","profileId","generation","actorId"].every(k=>token(frame.scope[k]))||frame.ownerId!==frame.scope.actorId||!token(frame.animalId)||!token(frame.sourceRevision)||frame.resident!==true||frame.alive!==true||!Number.isFinite(frame.health)||frame.health<=0||frame.health>p.maximumHealth||policy.speciesId!==p.speciesId||!token(policy.revision)||!["requiresWater","requiresShelter","requiresEnclosure"].every(k=>typeof policy[k]==="boolean")||!["fed","watered","sheltered","enclosed"].every(k=>typeof frame[k]==="boolean"))return fail("unverified-care");
 const unmet=[];
 if(!frame.fed)unmet.push("feeding");
 if(policy.requiresWater&&!frame.watered)unmet.push("water");
 if(policy.requiresShelter&&!frame.sheltered)unmet.push("shelter");
 if(policy.requiresEnclosure&&!frame.enclosed)unmet.push("enclosure");
 if(frame.health<p.maximumHealth)unmet.push("health");
 return {ok:true,animalId:frame.animalId,sourceRevision:frame.sourceRevision,policyRevision:policy.revision,unmet,readyForProductionAssessment:unmet.length===0};
 }catch{return fail("unavailable");}
}
