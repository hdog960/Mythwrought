// Original Adventure animal-command planner from UNI 57a119b6.
import {speciesEligibility} from './owner-observations.mjs';

export function planAnimalCommand(request,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!request||!frame||typeof verify!=="function"||verify(request,frame)!==true||!same(request.scope,frame.scope)||!token(request.attemptId)||!token(request.animalId)||request.animalId!==frame.animalId||!token(frame.sourceRevision)||request.expectedSourceRevision!==frame.sourceRevision||frame.ownerId!==request.scope.actorId||frame.mode!=="survival"||frame.active!==true||frame.resident!==true||frame.alive!==true||frame.inReach!==true||!["follow","stay","release","graze","drink"].includes(request.command)||!speciesEligibility(frame.speciesId)?.taming)return fail("ineligible-command");
 if(request.command==="release"&&(request.confirmed!==true||frame.safeRelease!==true||frame.ownerReleaseAllowed!==true))return fail("unsafe-release");
 if(request.command==="stay"&&frame.safeStay!==true)return fail("unsafe-stay");
 if(request.command==="follow"&&frame.followAllowed!==true)return fail("follow-denied");
 const careKind=request.command==="graze"?"grass":request.command==="drink"?"water":null;
 if(careKind&&(!["cow","horse"].includes(frame.speciesId)||!token(frame.careSource)||
    !new RegExp("^"+careKind+":-?\\d+/-?\\d+/-?\\d+$").test(frame.careSource)))return fail("care-source-denied");
 return {ok:true,plan:{scope:{...request.scope},animalId:request.animalId,speciesId:frame.speciesId,attemptId:request.attemptId,expectedSourceRevision:frame.sourceRevision,command:request.command,ownerMutation:request.command==="release"?"release":null,...(careKind?{careSource:frame.careSource}:{})}};
 }catch{return fail("unavailable");}
}
