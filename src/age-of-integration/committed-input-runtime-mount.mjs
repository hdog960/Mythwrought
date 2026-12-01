// S74 production-facing composition boundary, not a main.mjs activation.
// Only the embedding owner can attest all writers; an individual disposed
// session is insufficient. No implicit bootstrap, fallback, replay or reset.
import {openExclusiveRecoverableTerrainWorld} from './exclusive-recoverable-terrain-world.mjs';
import {createCommittedInputRuntime} from './committed-input-runtime.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const fail=(reason,carryCommitted=reason==='carry-unresolved'?null:false)=>Object.freeze({ok:false,reason,carryCommitted});
export async function mountCommittedInputRuntime({locks,indexedDB,keyRange,ports,retirement,verifyOtherWriters,terrain,gl,scope,sourceCommit,species,actorId,authorizeArchive,authorizeGroup,authorizeCarry,carry,recoverCarry,verifyRecovery,verifyCommittedRevision,verifyMount,verifyRequest,verifyAttackInput}={}){
 let owner,rt,carried=false,revoked=false;
 const identity=Object.freeze({...scope});
 const gate=s=>{
  if(revoked)return false;
  try{
   const f=retirement.facts();
   if(same(s,identity)&&f&&f.scope.worldId===s.worldId&&f.scope.profileId===s.profileId&&retirement.isCurrent()===true&&
      verifyOtherWriters(copy({scope:s,retirement:f,sourceCommit}))===true&&retirement.isCurrent()===true)return true;
  }catch{}
  revoked=true;return false;
 };
 try{
  if(!ports?.base||!same(ports.base.scope,identity)||!retirement||![retirement.facts,retirement.isCurrent,verifyOtherWriters,ports.lease,ports.verifyAllWriters,authorizeArchive,authorizeGroup,authorizeCarry,verifyRecovery,verifyCommittedRevision,verifyMount,verifyRequest,verifyAttackInput].every(f=>typeof f==='function')||!gate(identity))return fail('retirement-authority');
  owner=await openExclusiveRecoverableTerrainWorld({locks,indexedDB,keyRange,ports:{...ports,lease:s=>gate(s)&&ports.lease(s)===true,verifyAllWriters:s=>gate(s)&&ports.verifyAllWriters(s)===true},authorizeArchive:f=>gate(identity)&&authorizeArchive(f)===true,authorizeGroup:f=>gate(identity)&&authorizeGroup(f)===true,authorizeCarry:f=>gate(identity)&&authorizeCarry(f)===true,readTargetRevision:()=>terrain.revision()});
  if(carry!==undefined&&recoverCarry!==undefined){await owner.close();return fail('invalid-carry');}
  if(recoverCarry!==undefined){
   if(!recoverCarry||Object.keys(recoverCarry).length!==2||typeof recoverCarry.previousGeneration!=='string'||typeof recoverCarry.expectedRaw!=='string'){await owner.close();return fail('invalid-carry');}
   const request=Object.freeze({...recoverCarry});
   const revision=terrain.revision();
   const witness=()=>gate(identity)&&terrain.revision()===revision&&verifyRecovery(copy({scope:identity,request,terrainRevision:revision}))===true&&terrain.revision()===revision;
   if(!witness()){await owner.close();return fail('recovery-authority');}
   const inspected=await owner.transactions.inspectCarry(request);
   if(!inspected.ok||!witness()){await owner.close();return fail('carry-unresolved');}
   if(inspected.status==='not-committed'){await owner.close();return Object.freeze({ok:false,reason:'carry-not-committed',carryCommitted:false,recoveryStatus:'not-committed'});}
   if(inspected.status!=='committed'){await owner.close();return fail('carry-unresolved');}
   carried=true;
  }
  if(carry!==undefined){
   if(!carry||Object.keys(carry).length!==2||typeof carry.previousGeneration!=='string'||typeof carry.expectedRaw!=='string'){await owner.close();return fail('invalid-carry');}
   let result;try{result=await owner.transactions.carryGeneration(Object.freeze({...carry}));}catch{await owner.close();return Object.freeze({ok:false,reason:'carry-unresolved',carryCommitted:null});}
   if(!result.ok){await owner.close();return fail(result.reason);}
   carried=true;
  }
  rt=createCommittedInputRuntime({world:owner,terrain,gl,scope:identity,sourceCommit,species,actorId,verifyRetiredWriters:gate,verifyCommittedRevision,verifyMount,verifyRequest,verifyAttackInput});
  if(await rt.refresh()!==true){await rt.close();return fail('projection-unavailable',carried);}
  // No writable raw host/transaction surface is returned. Every subsequent
  // simulation passes the committed runtime admission and retirement fences.
  return Object.freeze({ok:true,carryCommitted:carried,runtime:rt});
 }catch{if(rt)await rt.close();else await owner?.close();return fail('mount-unavailable',carried);}
}
