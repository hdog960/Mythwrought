// AD9/AD10 candidate care and juvenile body policies; no MOB body change, reservation mutation or item grant.
import {livestockProfile} from './husbandry-policies.mjs';
export function juvenileBody(speciesId,policy,verify){
 try{
 const s=livestockProfile(speciesId);
 if(!s||!policy||policy.speciesId!==speciesId||typeof verify!=="function"||verify(s,policy)!==true||!Number.isFinite(policy.scale)||policy.scale<0.4||policy.scale>=1||!Number.isFinite(policy.healthFraction)||policy.healthFraction<=0||policy.healthFraction>1)return null;
 return {speciesId,stage:"juvenile",radius:s.body.radius*policy.scale,height:s.body.height*policy.scale,maximumHealth:Math.max(1,Math.floor(s.maximumHealth*policy.healthFraction)),adultBody:{...s.body},adultMaximumHealth:s.maximumHealth};
 }catch{return null;}
}

export function planCancelBirth(request,reservation,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const keys=["worldId","profileId","generation","actorId"];
 if(!request||!reservation||!frame||typeof verify!=="function"||verify(request,reservation,frame)!==true||!keys.every(k=>token(request.scope?.[k])&&request.scope[k]===reservation.scope?.[k]&&request.scope[k]===frame.scope?.[k])||!token(request.attemptId)||!token(reservation.reservationId)||request.reservationId!==reservation.reservationId||!token(reservation.revision)||request.expectedReservationRevision!==reservation.revision||reservation.committed!==true||reservation.status!=="pending"||frame.mode!=="survival"||frame.active!==true||frame.reservationValid!==true||!token(frame.populationRevision)||!Number.isSafeInteger(frame.reservedSlots)||frame.reservedSlots<1||!["owner-cancelled","parent-ineligible","site-lost"].includes(frame.reason)||!Array.isArray(reservation.parentIds)||reservation.parentIds.length!==2||!reservation.parentIds.every(token)||reservation.parentIds[0]===reservation.parentIds[1])return fail("ineligible-cancellation");
 if(frame.reason==="owner-cancelled"&&request.confirmed!==true)return fail("confirmation-required");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,reservationId:reservation.reservationId,expectedReservationRevision:reservation.revision,expectedPopulationRevision:frame.populationRevision,releaseReservedSlots:1,parentIds:[...reservation.parentIds],nextReservationStatus:"cancelled",reason:frame.reason,refund:null}};
 }catch{return fail("unavailable");}
}

export function planCareInput(request,frame,policy,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),nat=v=>Number.isSafeInteger(v)&&v>=0;
 if(!request||!frame||!policy||typeof verify!=="function"||verify(request,frame,policy)!==true||!["worldId","profileId","generation","actorId"].every(k=>tok(request.scope?.[k])&&request.scope[k]===frame.scope?.[k])||frame.ownerId!==request.scope.actorId||!tok(request.animalId)||request.animalId!==frame.animalId||!tok(request.attemptId)||!tok(frame.sourceRevision)||request.expectedSourceRevision!==frame.sourceRevision||frame.active!==true||frame.mode!=="survival"||frame.resident!==true||frame.alive!==true||frame.inReach!==true||!livestockProfile(frame.speciesId)||policy.speciesId!==frame.speciesId||!tok(policy.revision)||!["feed","water"].includes(request.kind)||policy.kind!==request.kind||!tok(policy.itemId)||policy.itemId!==request.itemId||policy.approved!==true||!nat(policy.quantity)||policy.quantity<1||policy.quantity>999||!nat(frame.available)||frame.available<policy.quantity||!nat(frame.tick)||!nat(policy.duration)||policy.duration<1||policy.duration>1000000||frame.tick>Number.MAX_SAFE_INTEGER-policy.duration||!nat(frame.satisfiedUntil)||frame.satisfiedUntil>frame.tick)return fail("ineligible-care-input");
 return {ok:true,plan:{scope:{...request.scope},attemptId:request.attemptId,animalId:frame.animalId,expectedSourceRevision:frame.sourceRevision,policyRevision:policy.revision,cost:{itemId:policy.itemId,quantity:policy.quantity},kind:request.kind,satisfiedUntil:frame.tick+policy.duration}};
 }catch{return fail("unavailable");}
}
