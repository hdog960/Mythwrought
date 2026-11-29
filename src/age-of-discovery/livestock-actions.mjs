// AD8–AD10 candidate animal commands, breeding and renewable resource plans. No actual ownership, birth, item or clock mutation; one owner-approved atomic settlement required.
import {speciesEligibility} from './owner-observations.mjs';
export function planAnimalCommand(request,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!request||!frame||typeof verify!=="function"||verify(request,frame)!==true||!same(request.scope,frame.scope)||!token(request.attemptId)||!token(request.animalId)||request.animalId!==frame.animalId||!token(frame.sourceRevision)||request.expectedSourceRevision!==frame.sourceRevision||frame.ownerId!==request.scope.actorId||frame.mode!=="survival"||frame.active!==true||frame.resident!==true||frame.alive!==true||frame.inReach!==true||!["follow","stay","release"].includes(request.command)||!speciesEligibility(frame.speciesId)?.taming)return fail("ineligible-command");
 if(request.command==="release"&&(request.confirmed!==true||frame.safeRelease!==true||frame.ownerReleaseAllowed!==true))return fail("unsafe-release");
 if(request.command==="stay"&&frame.safeStay!==true)return fail("unsafe-stay");
 if(request.command==="follow"&&frame.followAllowed!==true)return fail("follow-denied");
 return {ok:true,plan:{scope:{...request.scope},animalId:request.animalId,speciesId:frame.speciesId,attemptId:request.attemptId,expectedSourceRevision:frame.sourceRevision,command:request.command,ownerMutation:request.command==="release"?"release":null}};
 }catch{return fail("unavailable");}
}

export function planBreeding(request,parents,policy,context,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const nat=v=>Number.isSafeInteger(v)&&v>=0;
 const original=JSON.stringify([request,parents,policy,context]);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!request||!Array.isArray(parents)||parents.length!==2||!policy||!context||typeof verify!=="function"||verify(request,parents,policy,context)!==true||!same(request.scope,context.scope)||context.mode!=="survival"||context.active!==true||!token(request.attemptId)||!token(policy.revision)||!nat(context.tick)||!nat(context.population)||!nat(context.populationLimit)||context.populationLimit<1||context.populationLimit>128||!nat(context.reservedSlots)||context.reservedSlots>context.populationLimit||context.population>=context.populationLimit-context.reservedSlots||!token(context.populationRevision)||!nat(policy.cooldownTicks)||policy.cooldownTicks<1||policy.cooldownTicks>1000000||!nat(policy.gestationTicks)||policy.gestationTicks<1||policy.gestationTicks>1000000||context.tick>Number.MAX_SAFE_INTEGER-Math.max(policy.cooldownTicks,policy.gestationTicks)||!token(policy.feedItemId)||!nat(policy.feedPerParent)||policy.feedPerParent<1||policy.feedPerParent>999||!nat(context.feedAvailable)||context.feedAvailable<2*policy.feedPerParent||context.safeBirthSpace!==true)return fail("ineligible-breeding");
 const [a,b]=parents;
 if(a.animalId===b.animalId||a.speciesId!==b.speciesId||a.speciesId!==policy.speciesId||!speciesEligibility(a.speciesId)?.breeding||!Array.isArray(request.parentIds)||request.parentIds.length!==2||request.parentIds[0]!==a.animalId||request.parentIds[1]!==b.animalId)return fail("incompatible-parents");
 for(const p of parents)if(!same(request.scope,p.scope)||!token(p.animalId)||!token(p.sourceRevision)||p.ownerId!==request.scope.actorId||p.resident!==true||p.alive!==true||p.mature!==true||p.careReady!==true||p.inReach!==true||p.breedingPending!==false||!nat(p.nextBreedingTick)||p.nextBreedingTick>context.tick)return fail("parent-ineligible");
 if(context.compatiblePair!==true||JSON.stringify([request,parents,policy,context])!==original)return fail("pair-denied");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,speciesId:a.speciesId,parents:parents.map(p=>({animalId:p.animalId,expectedSourceRevision:p.sourceRevision})),policyRevision:policy.revision,expectedPopulationRevision:context.populationRevision,expectedReservedSlots:context.reservedSlots,feedCost:{itemId:policy.feedItemId,quantity:2*policy.feedPerParent},nextBreedingTick:context.tick+policy.cooldownTicks,birthNotBefore:context.tick+policy.gestationTicks,reserveBirthSlots:1}};
 }catch{return fail("unavailable");}
}

export function planRenewableProduct(request,frame,policy,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),nat=v=>Number.isSafeInteger(v)&&v>=0;
 const original=JSON.stringify([request,frame,policy]);
 if(!request||!frame||!policy||typeof verify!=="function"||verify(request,frame,policy)!==true||!request.scope||!frame.scope||!["worldId","profileId","generation","actorId"].every(k=>token(request.scope[k])&&request.scope[k]===frame.scope[k])||frame.ownerId!==request.scope.actorId||frame.mode!=="survival"||frame.active!==true||frame.alive!==true||frame.resident!==true||frame.mature!==true||frame.careReady!==true||frame.inReach!==true||!speciesEligibility(frame.speciesId)?.passive||!token(request.attemptId)||!token(frame.animalId)||request.animalId!==frame.animalId||!token(frame.sourceRevision)||request.expectedSourceRevision!==frame.sourceRevision||policy.speciesId!==frame.speciesId||!token(policy.revision)||!token(policy.productItemId)||!token(policy.feedItemId)||!nat(policy.quantity)||policy.quantity<1||policy.quantity>999||!nat(policy.feedCost)||policy.feedCost<1||policy.feedCost>999||!nat(frame.feedAvailable)||frame.feedAvailable<policy.feedCost||!nat(frame.outputCapacity)||frame.outputCapacity<policy.quantity||!nat(policy.interval)||policy.interval<1||policy.interval>1000000||!nat(frame.tick)||!nat(frame.nextProductionTick)||frame.tick<frame.nextProductionTick||frame.tick>Number.MAX_SAFE_INTEGER-policy.interval)return fail("ineligible-production");
 if(JSON.stringify([request,frame,policy])!==original)return fail("changed-production-input");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,animalId:frame.animalId,expectedSourceRevision:frame.sourceRevision,policyRevision:policy.revision,feedCost:{itemId:policy.feedItemId,quantity:policy.feedCost},product:{itemId:policy.productItemId,quantity:policy.quantity},nextProductionTick:frame.tick+policy.interval}};
 }catch{return fail("unavailable");}
}
