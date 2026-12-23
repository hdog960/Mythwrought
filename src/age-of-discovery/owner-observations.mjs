// AD2/AD8 read-only proposals; never emit quest receipts or mutate creatures. Original authorities remain canonical.
import {naturalCaveCorridor} from '../exploration-cues.mjs';
import {getSpecies} from '../mobs/species.mjs';
export function observeNaturalCave(host){
 const fail=reason=>({ok:false,reason});
 try{
  const a=host.read();
  const keys=["worldId","profileId","generation","actorId","sourceRevision","locationId"];
  const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
  if(!a||!keys.every(k=>token(a[k]))||a.mode!=="survival"||a.resident!==true||a.active!==true||a.grounded!==true||!a.world||!a.position||![a.position.x,a.position.feet,a.position.z].every(Number.isFinite)||a.position.feet < -210||a.position.feet>255.22||typeof host.verifyLocation!=="function"||host.verifyLocation(a)!==true)return fail("unverified-location");
  if(!naturalCaveCorridor(a.world,a.position))return fail("not-natural-corridor");
  const b=host.read();
  if(!b||!keys.every(k=>a[k]===b[k])||a.world!==b.world||b.mode!=="survival"||b.resident!==true||b.active!==true||b.grounded!==true||!b.position||!["x","feet","z"].every(k=>a.position[k]===b.position[k])||host.verifyLocation(b)!==true)return fail("changed-context");
  return {ok:true,observation:{kind:"natural-cave-observed",sourceRef:a.locationId,sourceRevision:a.sourceRevision,scope:Object.fromEntries(keys.slice(0,4).map(k=>[k,a[k]])),cell:[Math.floor(a.position.x),Math.floor(a.position.feet),Math.floor(a.position.z)]}};
 }catch{return fail("unavailable");}
}

export function speciesEligibility(id){
 const species=getSpecies(id);
 if(!species)return null;
 return {speciesId:species.id,passive:species.classification==="passive",taming:species.classification==="passive"&&species.taming.eligible===true,breeding:species.classification==="passive"&&species.breeding.eligible===true,bonding:species.bonding.eligible===true,existingPersistence:species.lifecycle.persistence};
}

export function proposeTamingAttempt(host,request){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!request||!["actorId","animalId","attemptId","baitId"].every(k=>token(request[k])))return fail("invalid-request");
 const a=host.read(request.animalId,request.actorId);
 if(!a||a.mode!=="survival"||a.active!==true||a.resident!==true||a.alive!==true||a.inReach!==true||a.ownerId!==null||a.actorId!==request.actorId||a.animalId!==request.animalId||!["worldId","profileId","generation","sourceRevision","speciesId"].every(k=>token(a[k])))return fail("ineligible-actor");
 if(!speciesEligibility(a.speciesId)?.taming)return fail("ineligible-species");
 const policy=host.readBaitPolicy(a.speciesId,request.baitId);
 if(!policy||policy.approved!==true||policy.speciesId!==a.speciesId||policy.itemId!==request.baitId||!token(policy.revision)||!Number.isSafeInteger(policy.trustGain)||policy.trustGain<1||policy.trustGain>100||!Number.isSafeInteger(policy.quantity)||policy.quantity<1||policy.quantity>999)return fail("unapproved-bait");
 const b=host.read(request.animalId,request.actorId);
 if(!b||!["worldId","profileId","generation","sourceRevision","speciesId","actorId","animalId","mode","active","resident","alive","inReach","ownerId"].every(k=>a[k]===b[k]))return fail("changed-context");
 return {ok:true,proposal:{...request,speciesId:a.speciesId,scope:{worldId:a.worldId,profileId:a.profileId,generation:a.generation,actorId:a.actorId},sourceRevision:a.sourceRevision,baitPolicyRevision:policy.revision,quantity:policy.quantity,trustGain:policy.trustGain}};
 }catch{return fail("unavailable");}
}
