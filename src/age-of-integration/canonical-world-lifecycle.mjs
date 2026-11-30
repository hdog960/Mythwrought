// AU2 owner-only transition coordinator; no legacy fallback or separate save.
import {openExclusiveGameplayWorld} from './exclusive-gameplay-world.mjs';
import {openCanonicalLiveMobSession} from '../mobs/live-game.mjs';
import {openCanonicalExclusiveUtilities} from './canonical-exclusive-utilities.mjs';
import {inspectCanonicalAncientStatues} from './canonical-ancients-physical-projection.mjs';
const fail=reason=>({ok:false,reason});
const validScope=s=>s&&Object.keys(s).length===3&&['worldId','profileId','generation'].every(k=>typeof s[k]==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(s[k]));
const same=(a,b)=>validScope(a)&&validScope(b)&&['worldId','profileId','generation'].every(k=>a[k]===b[k]);
// Testable coordinator. Production entry below fixes both adapters to actual inherited modules.
export function createWorldLifecycleCoordinator({openWorld,openMob,locks,indexedDB,readScope,makePorts,makeMobOptions,makeHealthAuthority,verifyWorld,authorizeLineageActivation}={}){
 if(![openWorld,openMob,readScope,makePorts,makeMobOptions,makeHealthAuthority,verifyWorld].every(f=>typeof f==='function'))throw Error('Missing world owner');
 let epoch=0,active=null,tail=Promise.resolve(),disposed=false;
 const ownerCurrent=scope=>{try{return same(readScope(),scope)&&verifyWorld(scope)===true;}catch{return false;}};
 const drain=async session=>{if(!session)return;let close;try{close=session.world.close();}finally{try{session.mob?.dispose();}finally{await close;}}};
 const retire=()=>{const old=active;active=null;if(old)return drain(old);};
 function replace(requested){
  if(disposed||!validScope(requested))return Promise.resolve(fail('invalid-world'));
  const scope=Object.freeze({...requested}),serial=++epoch,retired=retire();
  const current=()=>!disposed&&serial===epoch&&ownerCurrent(scope);
  const work=tail.then(async()=>{
   let world=null,mob=null,published=false;
   try{
    try{await retired;}catch{disposed=true;epoch++;return fail('retirement-failed');}if(!current())return fail('stale-world');
    const ports=makePorts(scope);
    if(!same(ports?.base?.scope,scope)||typeof ports?.lease!=='function')return fail('owner-ports');
    world=await openWorld({locks,indexedDB,ports:{...ports,lease:s=>current()&&same(s,scope)&&ports.lease(s)===true}});
    if(!current()||!world.isCurrent())return fail('stale-world');
    let state=await world.transactions.read();
    if(!state?.ok&&['lineage-unregistered','lineage-inactive'].includes(state?.reason)){
     // The owner supplies exact predecessor and revision; never infer them
     // from a missing record or silently initialize a new generation.
     if(typeof authorizeLineageActivation!=='function'||typeof world.transactions.activateLineage!=='function'||!current())return fail('lineage-authorization-required');
     const decision=await authorizeLineageActivation(Object.freeze({scope,reason:state.reason}));
     if(!current()||!world.isCurrent())return fail('stale-world');
     if(!decision||Object.keys(decision).length!==2||!Object.hasOwn(decision,'previousGeneration')||!Object.hasOwn(decision,'expectedRevision')||!(decision.previousGeneration===null||typeof decision.previousGeneration==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(decision.previousGeneration))||!Number.isSafeInteger(decision.expectedRevision)||decision.expectedRevision<0||(state.reason==='lineage-inactive'&&decision.previousGeneration===null)||(state.reason==='lineage-unregistered'&&decision.previousGeneration!==null))return fail('lineage-authorization-required');
     const activated=await world.transactions.activateLineage({...decision});
     if(!activated?.ok||!current()||!world.isCurrent())return fail('lineage-activation-denied');
     state=await world.transactions.read();
     // A carry operation must have an existing successor; never fall back.
     if(decision.previousGeneration!==null&&!state?.ok)return fail('lineage-successor-unavailable');
    }
    if(!state?.ok&&state?.reason==='missing-profile'){
     if(!current())return fail('stale-world');
     const initialized=await world.transactions.initialize();
     if(!initialized?.ok)return fail('initialize-denied');
     state=await world.transactions.read();
    }
    if(!state?.ok||!current()||!world.isCurrent())return fail('canonical-state-unavailable');
    const options=makeMobOptions(scope),health=makeHealthAuthority(scope,world.host);
    if(typeof options?.allowWrites!=='function'||typeof health?.makeRequest!=='function'||typeof health?.makeBookkeeping!=='function'||typeof health?.verifyMount!=='function')return fail('mob-owner-ports');
    const canAct=()=>current()&&world.isCurrent();
    mob=await openMob({...options,allowWrites:()=>canAct()&&options.allowWrites()===true},{...health,reservationMode:true,transactions:world.transactions,host:world.host,lease:canAct,verifyMount:()=>canAct()&&health.verifyMount()===true});
    if(!canAct())return fail('stale-world');
    active=Object.freeze({scope,world,mob});published=true;return {ok:true,scope};
   }catch{return fail('mount-unavailable');}
   finally{if(!published&&world)await drain({world,mob});}
  }).catch(()=>{disposed=true;epoch++;return fail('retirement-failed');});
  tail=work;return work;
 }
 const get=()=>{if(!active)return null;if(!ownerCurrent(active.scope)||!active.world.isCurrent()){epoch++;const revoked=retire();tail=tail.then(()=>revoked).catch(()=>{disposed=true;});return null;}return active.mob;};
 const inspectAncients=async request=>{const session=active;if(!session||!ownerCurrent(session.scope)||!session.world.isCurrent())return null;return inspectCanonicalAncientStatues({...request,world:session.world,isCurrent:()=>active===session&&!disposed&&ownerCurrent(session.scope)&&session.world.isCurrent()});};
 const close=()=>{disposed=true;epoch++;const revoked=retire();tail=tail.then(()=>revoked);return tail;};
 return Object.freeze({replace,get,inspectAncients,close});
}
export function createCanonicalWorldLifecycle(options){return createWorldLifecycleCoordinator({...options,openWorld:openExclusiveGameplayWorld,openMob:openCanonicalLiveMobSession});}

// Fixed utility entry is selected explicitly by the owner, never opened beside an older host.
export function createUtilityWorldLifecycleCoordinator({makeUtilityOptions,openUtilities, ...options}={}){
 if(typeof makeUtilityOptions!=='function'||typeof openUtilities!=='function')throw Error('Missing utility owner factory');
 return createWorldLifecycleCoordinator({...options,openWorld:({locks,indexedDB,ports})=>{
  const utility=makeUtilityOptions(ports.base.scope);
  if(!utility||typeof utility!=='object'||Object.hasOwn(utility,'ports')||Object.hasOwn(utility,'locks')||Object.hasOwn(utility,'indexedDB'))throw Error('Invalid utility owner options');
  return openUtilities({...utility,locks,indexedDB,ports});
 }});
}
export function createCanonicalUtilityWorldLifecycle(options){return createUtilityWorldLifecycleCoordinator({...options,openUtilities:openCanonicalExclusiveUtilities,openMob:openCanonicalLiveMobSession});}
