// AD10: committed reservation completion and juvenile maturation proposals. Canonical MOB allocates actor identity and settles birth; no new spawn, inheritance or lifecycle engine.
import {speciesEligibility} from './owner-observations.mjs';
export function planBirthCompletion(request,reservation,frame,policy,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),nat=v=>Number.isSafeInteger(v)&&v>=0;
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>tok(a[k])&&a[k]===b[k]);
 if(!request||!reservation||!frame||!policy||typeof verify!=="function"||verify(request,reservation,frame,policy)!==true||!same(request.scope,reservation.scope)||!same(request.scope,frame.scope)||!tok(request.attemptId)||!tok(reservation.reservationId)||request.reservationId!==reservation.reservationId||reservation.committed!==true||reservation.status!=="pending"||!tok(reservation.revision)||request.expectedReservationRevision!==reservation.revision||!speciesEligibility(reservation.speciesId)?.breeding||policy.speciesId!==reservation.speciesId||!tok(policy.revision)||policy.revision!==reservation.policyRevision||!nat(reservation.birthNotBefore)||!nat(frame.tick)||frame.tick<reservation.birthNotBefore||!nat(policy.maturationTicks)||policy.maturationTicks<1||policy.maturationTicks>1000000||frame.tick>Number.MAX_SAFE_INTEGER-policy.maturationTicks||frame.mode!=="survival"||frame.active!==true||frame.resident!==true||frame.safeBirthSpace!==true||frame.reservationValid!==true||!tok(frame.populationRevision)||!nat(frame.population)||!nat(frame.reservedSlots)||frame.reservedSlots<1||!nat(frame.populationLimit)||frame.populationLimit<1||frame.populationLimit>128||frame.population+frame.reservedSlots>frame.populationLimit||!Array.isArray(reservation.parentIds)||reservation.parentIds.length!==2||!reservation.parentIds.every(tok)||reservation.parentIds[0]===reservation.parentIds[1]||!tok(frame.allocatedActorId)||reservation.parentIds.includes(frame.allocatedActorId)||frame.actorIdUnused!==true||frame.parentsEligible!==true)return fail("ineligible-birth");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,reservationId:reservation.reservationId,expectedReservationRevision:reservation.revision,expectedPopulationRevision:frame.populationRevision,policyRevision:policy.revision,consumeReservedSlots:1,offspring:{animalId:frame.allocatedActorId,speciesId:reservation.speciesId,parentIds:[...reservation.parentIds],ownerId:request.scope.actorId,bornTick:frame.tick,matureNotBefore:frame.tick+policy.maturationTicks,stage:"juvenile"},nextReservationStatus:"completed"}};
 }catch{return fail("unavailable");}
}

export function planMaturation(request,animal,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),nat=v=>Number.isSafeInteger(v)&&v>=0;
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>tok(a[k])&&a[k]===b[k]);
 if(!request||!animal||!frame||typeof verify!=="function"||verify(request,animal,frame)!==true||!same(request.scope,animal.scope)||!same(request.scope,frame.scope)||!tok(request.attemptId)||!tok(animal.animalId)||request.animalId!==animal.animalId||animal.ownerId!==request.scope.actorId||!tok(animal.sourceRevision)||request.expectedSourceRevision!==animal.sourceRevision||animal.stage!=="juvenile"||!speciesEligibility(animal.speciesId)?.breeding||!nat(animal.bornTick)||!nat(animal.matureNotBefore)||animal.matureNotBefore<=animal.bornTick||!nat(frame.tick)||frame.tick<animal.matureNotBefore||frame.active!==true||frame.mode!=="survival"||frame.resident!==true||frame.alive!==true||frame.careReady!==true)return fail("ineligible-maturation");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,animalId:animal.animalId,speciesId:animal.speciesId,expectedSourceRevision:animal.sourceRevision,nextStage:"mature",maturedTick:frame.tick}};
 }catch{return fail("unavailable");}
}
