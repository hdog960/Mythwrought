// Read-only readiness; does not authorize writes, change modes or mount GI2.
import {gameplayWriterLockName} from './exclusive-gameplay-world.mjs';
import {readRegisteredSnapshot} from '../creative-integration/registry-snapshot.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const denied=reason=>Object.freeze({ok:false,reason,writeAuthorized:false});
export async function inspectExclusiveCreativeReadiness({locks,scope,actorId,readContext,readAuthority,verifyAuthority,verifyAllWriters}={}){
 try{
  if(typeof locks?.request!=='function'||typeof actorId!=='string'||!actorId||![readContext,readAuthority,verifyAuthority,verifyAllWriters].every(f=>typeof f==='function'))return denied('unavailable');
  const name=gameplayWriterLockName(scope);
  return await locks.request(name,{mode:'exclusive',ifAvailable:true},lock=>{
   if(!lock||lock.name!==name||lock.mode!=='exclusive')return denied('writer-busy');
   const registry=readRegisteredSnapshot();
   const context=readContext();
   if(!context||!same(context.scope,scope)||context.actorId!==actorId||context.mode!=='creative'||context.active!==true||context.writable!==true||!Number.isSafeInteger(context.revision)||context.revision<0)return denied('context');
   const facts=Object.freeze({scope:Object.freeze({...scope}),actorId,revision:context.revision,registryRevision:registry.revision,lockName:name});
   const raw=readAuthority(facts);if(!raw||raw.durable!==true||!same(raw.facts,facts))return denied('owner-unverified');
   const bytes=JSON.stringify(raw),ctx=JSON.stringify(context);
   if(verifyAuthority(raw,facts)!==true||verifyAllWriters(facts)!==true)return denied('owner-unverified');
   if(JSON.stringify(readAuthority(facts))!==bytes||JSON.stringify(readContext())!==ctx||readRegisteredSnapshot().revision!==registry.revision||verifyAuthority(raw,facts)!==true||verifyAllWriters(facts)!==true)return denied('authority-changed');
   return Object.freeze({ok:true,facts,readOnly:true,writeAuthorized:false,canonicalMount:false,scopeLeaseReleasedOnReturn:true});
  });
 }catch{return denied('unavailable');}
}
