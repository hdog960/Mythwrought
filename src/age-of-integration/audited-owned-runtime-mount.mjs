// S74 production-facing composition boundary, not a main.mjs activation.
// Only the embedding owner can attest all writers; an individual disposed
// session is insufficient. No implicit bootstrap, fallback, replay or reset.
import {openExclusiveAuditedLineageWorld} from './exclusive-audited-lineage-world.mjs';
import {createCommittedOwnedRuntime} from './committed-mixed-runtime.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const fail=(reason,carryCommitted=false)=>Object.freeze({ok:false,reason,carryCommitted});
export async function mountAuditedOwnedRuntime({locks,indexedDB,keyRange,ports,retirement,verifyOtherWriters,terrain,gl,scope,sourceCommit,species,actorId,authorizeArchive,authorizeGroup,authorizeCarry,carry,verifyCommittedRevision,verifyMount,verifyRequest}={}){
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
  if(!ports?.base||!same(ports.base.scope,identity)||!retirement||![retirement.facts,retirement.isCurrent,verifyOtherWriters,ports.lease,ports.verifyAllWriters,authorizeArchive,authorizeGroup,authorizeCarry,verifyCommittedRevision,verifyMount,verifyRequest].every(f=>typeof f==='function')||!gate(identity))return fail('retirement-authority');
  owner=await openExclusiveAuditedLineageWorld({locks,indexedDB,keyRange,ports:{...ports,lease:s=>gate(s)&&ports.lease(s)===true,verifyAllWriters:s=>gate(s)&&ports.verifyAllWriters(s)===true},authorizeArchive:f=>gate(identity)&&authorizeArchive(f)===true,authorizeGroup:f=>gate(identity)&&authorizeGroup(f)===true,authorizeCarry:f=>gate(identity)&&authorizeCarry(f)===true});
  if(carry!==undefined){
   if(!carry||Object.keys(carry).length!==2||typeof carry.previousGeneration!=='string'||typeof carry.expectedRaw!=='string'){await owner.close();return fail('invalid-carry');}
   let result;try{result=await owner.transactions.carryGeneration(Object.freeze({...carry}));}catch{await owner.close();return fail('carry-unresolved');}
   if(!result.ok){await owner.close();return fail(result.reason);}
   carried=true;
  }
  rt=createCommittedOwnedRuntime({world:owner,terrain,gl,scope:identity,sourceCommit,species,actorId,verifyRetiredWriters:gate,verifyCommittedRevision,verifyMount,verifyRequest});
  if(await rt.refresh()!==true){await rt.close();return fail('projection-unavailable',carried);}
  // No writable raw host/transaction surface is returned. Every subsequent
  // simulation passes the committed runtime admission and retirement fences.
  return Object.freeze({ok:true,carryCommitted:carried,runtime:rt});
 }catch{if(rt)await rt.close();else await owner?.close();return fail('mount-unavailable',carried);}
}
