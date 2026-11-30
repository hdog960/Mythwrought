// AU2: bounded ordinary mob movement checkpoint through the existing roster CAS.
// Not a frame scheduler, full AI/combat simulation, or permission to retire legacy writers.
import {restoreRoster,serializeRoster} from '../mobs/roster-persistence.mjs';
import {FIXED_STEP} from '../mobs/engine.mjs';
const route='mob:motion-checkpoint',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const motionFields=new Set(['position','velocity','yaw','state']);
const immutable=e=>Object.fromEntries(Object.entries(e).filter(([k])=>!motionFields.has(k)));
export function createCanonicalRosterMotionPlan({scope,owner,world,readMotion,verifyMotion,combatOptions}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!['readRoster','replaceRoster','validateRoster','verifyContinuity','isCurrent'].every(k=>typeof owner?.[k]==='function')||typeof world?.revision!=='function'||![readMotion,verifyMotion].every(f=>typeof f==='function'))throw Error('Missing motion owner');
 const identity=Object.freeze({...scope});
 return(q,raw)=>{
  let roster;
  try{
   if(q?.source!==route||!owner.isCurrent())return null;
   const bytes=owner.readRoster(raw),env=JSON.parse(bytes),before=JSON.parse(env.payload),event=readMotion(q,raw);
   if(!event||!['worldId','profileId','generation'].every(k=>event[k]===identity[k])||event.actorId!==q.actorId||event.attemptId!==q.attemptId||event.sourceRevision!==q.sourceRevision||event.mode!=='survival'||!id(event.frameId)||event.rosterChecksum!==env.checksum||!Number.isSafeInteger(event.worldRevision)||event.worldRevision!==world.revision()||!Number.isSafeInteger(event.steps)||event.steps<1||event.steps>4||!Array.isArray(event.headings)||event.headings.length>32||q.evidence!==JSON.stringify(event)||!owner.verifyContinuity(identity,bytes,raw)||verifyMotion(event,q,raw)!==true)return null;
   const original=JSON.stringify(event),headings=new Map();
   // Ordinary-only cohort: do not move important, encounter, creative, companion
   // or tamed actors until their own simulation authority is integrated.
   if(before.engine.entities.some(e=>e.important||e.encounter||e.juvenile)||before.creativeSpawnIds?.length||before.companions?.slots?.length||before.tamed?.length)return null;
   const active=new Set(before.engine.entities.filter(e=>['idle','active'].includes(e.state)).map(e=>e.id));
   for(const h of event.headings){
    if(!h||Object.keys(h).length!==2||!active.has(h.id)||headings.has(h.id)||!Array.isArray(h.direction)||h.direction.length!==2||!h.direction.every(Number.isFinite)||Math.hypot(...h.direction)>1+1e-8)return null;
    headings.set(h.id,Object.freeze([...h.direction]));
   }
   // Require explicit motion for every awake actor; no hidden fallback input.
   if(headings.size!==active.size||!active.size)return null;
   roster=restoreRoster(bytes,world,null,combatOptions);
   const steps=roster.engine.advance(event.steps*FIXED_STEP,mob=>headings.get(mob.id));
   if(steps!==event.steps)return null;
   const nextBytes=serializeRoster(roster),after=JSON.parse(JSON.parse(nextBytes).payload);
   if(nextBytes===bytes||!same({...before,engine:{...before.engine,entities:[]}},{...after,engine:{...after.engine,entities:[]}})||before.engine.entities.length!==after.engine.entities.length)return null;
   for(let i=0;i<before.engine.entities.length;i++){
    const a=before.engine.entities[i],b=after.engine.entities[i];
    if(!same(immutable(a),immutable(b))||(!['active','idle'].includes(a.state)&&b.state!==a.state)||Math.hypot(...b.position.map((v,j)=>v-a.position[j]))>2)return null;
   }
   if(!owner.validateRoster(nextBytes)||!owner.isCurrent()||world.revision()!==event.worldRevision||JSON.stringify(event)!==original||!same(readMotion(q,raw),event)||verifyMotion(event,q,raw)!==true)return null;
   const next=owner.replaceRoster(raw,nextBytes);
   if(next.length>65536||owner.readRoster(next)!==nextBytes||owner.replaceRoster(next,bytes)!==raw)return null;
   return {claim:'mob:motion:'+event.frameId,state:next,outcome:JSON.stringify({kind:'ordinary-motion-checkpoint',frameId:event.frameId,steps,rosterBefore:env.checksum,rosterAfter:JSON.parse(nextBytes).checksum})};
  }catch{return null;}finally{roster?.engine.dispose();}
 };
}
export function composeCanonicalRosterMotionPorts({ports,world,readMotion,verifyMotion,combatOptions}={}){
 if(!ports?.base?.scope||typeof ports.makeRosterOwner!=='function'||typeof ports.makeRosterRoutes!=='function')throw Error('Missing existing roster factory');
 return {...ports,makeRosterRoutes(owner){
  const routes=ports.makeRosterRoutes(owner);
  if(!Array.isArray(routes)||routes.some(r=>r.source===route))throw Error('Duplicate motion route');
  return [...routes,Object.freeze({source:route,plan:createCanonicalRosterMotionPlan({scope:ports.base.scope,owner,world,readMotion,verifyMotion,combatOptions})})];
 }};
}
