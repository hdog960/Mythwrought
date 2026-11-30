// S58 isolated canonical continuity route. The original GI2 store/roster owner
// remains the sole writer; this module opens no secondary persistence.
import {MobEngine} from './continuity-engine.mjs';
import {PopulationManager} from './continuity-ecology.mjs';
import {BehaviorController} from './continuity-behavior.mjs';
import {encodeSimulationContinuity} from './continuity-envelope.mjs';
import {restoreDetachedSimulation} from './continuity-detached.mjs';
import {restoreRoster,serializeRoster} from '../mobs/roster-persistence.mjs';
export const SIMULATION_SOURCE='mob:private-continuity';
const COMBAT=new Set(['mob:starter-nonlethal-hit','mob:starter-lethal-hit']);
const SOURCE=SIMULATION_SOURCE,KEY='simulationContinuity',MAX=65536;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,96}$/.test(x);
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const scopeKeys=['worldId','profileId','generation'];
const scopeValid=s=>exact(s,scopeKeys)&&scopeKeys.every(k=>id(s[k]));
const slot=s=>s[KEY]??null;
const deny=()=>{throw TypeError('Invalid canonical private continuity');};
const rosterPayload=bytes=>JSON.parse(JSON.parse(bytes).payload);
const scopeOf=(scope,commit,sequence,worldRevision)=>({worldId:scope.worldId,sourceCommit:commit,sequence,worldRevision});
function identity(scope,commit,seq,revision){return [...scopeKeys.map(k=>scope[k]),commit,seq,revision];}
function pack(scope,commit,sequence,worldRevision,engine,ecology,behavior,roster){
 const s=scopeOf(scope,commit,sequence,worldRevision),e=ecology.checkpoint(),b=behavior.checkpoint(),p=engine.privateCheckpoint();
 const a=JSON.parse(encodeSimulationContinuity(s,e,b));
 if(!same(p.engine,a[2])||!same(rosterPayload(roster).engine,a[2]))deny();
 // Base engine exists only once, in the canonical checksummed roster.
 return [1,identity(scope,commit,sequence,worldRevision),a[3],a[4],[p.fraction,p.motion,p.events]];
}
function unpack(scope,commit,entry,roster){
 if(!Array.isArray(entry)||entry.length!==5||entry[0]!==1||!Array.isArray(entry[1])||entry[1].length!==6||
    !nat(entry[1][4])||entry[1][4]<1||!nat(entry[1][5])||
    !same(entry[1],identity(scope,commit,entry[1][4],entry[1][5]))||
    !Array.isArray(entry[4])||entry[4].length!==3)deny();
 const s=scopeOf(scope,commit,entry[1][4],entry[1][5]),base=rosterPayload(roster).engine;
 const raw=JSON.stringify([1,[s.worldId,s.sourceCommit,s.sequence,s.worldRevision],base,entry[2],entry[3]]);
 const [fraction,motion,events]=entry[4];
 const p={version:1,worldRevision:s.worldRevision,engine:base,fraction,motion,events};
 return {scope:s,raw,p};
}
function ownership(roster){
 const s=rosterPayload(roster);
 return new Set([...(s.creativeSpawnIds??[]),...(s.companions?.slots??[]).map(x=>x.id),...(s.tamed??[]).map(x=>x[0]),...s.engine.entities.filter(x=>x.important||x.encounter||x.juvenile).map(x=>x.id)]);
}
function optionsFor(roster,species){
 const protectedIds=ownership(roster);
 return {seed:rosterPayload(roster).engine.seed,species,spawnOnFirstVisit:true,isProtected:m=>protectedIds.has(m.id)};
}
// Read only committed bytes. No detached engine returned from unverified state.
export function restoreCommittedContinuity({scope,sourceCommit,world,roster,entry,species,verifyCommitted}={}){
 if(!scopeValid(scope)||typeof verifyCommitted!=='function'||verifyCommitted(scope,roster,entry)!==true)deny();
 const u=unpack(scope,sourceCommit,entry,roster),w=JSON.stringify([roster,entry]),praw=JSON.stringify(u.p);
 const result=restoreDetachedSimulation(world,u.scope,u.raw,u.p,optionsFor(roster,species),{envelope:v=>v===u.raw,engine:v=>v===praw});
 try{if(JSON.stringify([roster,entry])!==w||verifyCommitted(scope,roster,entry)!==true)deny();return result;}
 catch(error){result.engine.dispose();throw error;}
}
export function composeCanonicalPrivateContinuity({ports,world,sourceCommit,species,readFrame,verifyFrame,authorizeBootstrap}={}){
 if(!scopeValid(ports?.base?.scope)||typeof sourceCommit!=='string'||!/^[a-f0-9]{40}$/.test(sourceCommit)||
    !Array.isArray(species)||!species.length||species.length>40||new Set(species).size!==species.length||
    ![readFrame,verifyFrame,authorizeBootstrap,ports.makeRosterRoutes,ports.makeRosterOwner].every(f=>typeof f==='function'))deny();
 const scope=Object.freeze({...ports.base.scope}),pool=Object.freeze([...species]);let owner=null;const coupled=new Map();
 const basic=(raw)=>{try{
   const s=JSON.parse(raw),entry=slot(s);if(!Object.hasOwn(s,KEY))return false;
   if(entry!==null)unpack(scope,sourceCommit,entry,s.roster);
   return raw.length<=MAX&&ports.base.validateState(raw)===true;
 }catch{return false;}};
 const plan=(q,raw)=>{
  let detached,legacy,engine;
  try{
   if(q.source!==SOURCE||!owner?.isCurrent()||!basic(raw))return null;
   const state=JSON.parse(raw),before=owner.readRoster(raw),prev=slot(state),f=readFrame(q,raw);
   if(typeof before!=='string'||!owner.verifyContinuity(scope,before,raw)||!owner.validateRoster(before)||
      !exact(f,['scope','actorId','attemptId','sourceRevision','sourceCommit','worldRevision','sequence','observer','regions','seconds','aiSeconds'])||
      !same(f.scope,scope)||f.actorId!==q.actorId||f.attemptId!==q.attemptId||f.sourceRevision!==q.sourceRevision||
      f.sourceCommit!==sourceCommit||!nat(f.worldRevision)||f.worldRevision!==world.revision()||
      f.sequence!==(prev===null?1:prev[1][4]+1)||!point(f.observer)||!Array.isArray(f.regions)||f.regions.length>64||
      f.regions.some(r=>!exact(r,['cx','cz','section','feet'])||![r.cx,r.cz,r.section].every(Number.isSafeInteger)||!Number.isFinite(r.feet))||
      f.seconds!==.5||!Number.isFinite(f.aiSeconds)||f.aiSeconds<0||f.aiSeconds>4/30||
      q.evidence!==JSON.stringify(f)||verifyFrame(f,q,raw)!==true)return null;
   const witness=JSON.stringify(f),protectedIds=ownership(before),old=rosterPayload(before);
   // Initial private clocks require explicit authority; never silently reset.
   if(prev===null){
    if(authorizeBootstrap(f,q,raw)!==true)return null;
    engine=MobEngine.fromCheckpoint(world,old.engine);
    if(!same(engine.checkpoint(),old.engine))return null;
    detached={engine,ecology:new PopulationManager(engine,world,optionsFor(before,pool)),behavior:new BehaviorController(engine,world)};
   }else{
    detached=restoreCommittedContinuity({scope,sourceCommit,world,roster:before,entry:prev,species:pool,verifyCommitted:(s,r,e)=>same(s,scope)&&r===before&&same(e,prev)&&owner.verifyContinuity(s,r,raw)});
    engine=detached.engine;
   }
   const result=detached.ecology.advance(f.seconds,[...f.observer],f.regions.map(r=>({...r})));
   const steps=detached.behavior.advance(f.aiSeconds,{});
   const afterEngine=engine.checkpoint(),now=new Map(afterEngine.entities.map(x=>[x.id,x]));
   // This lane does not settle damage or owned companion/animal movement.
   for(const row of old.engine.entities){
    const next=now.get(row.id);
    if(protectedIds.has(row.id)&&!same(next,row))return null;
    if(next&&next.health!==row.health)return null;
   }
   legacy=restoreRoster(before,world);
   const nextRoster=serializeRoster({...legacy,engine});
   if(!owner.validateRoster(nextRoster))return null;
   const entry=pack(scope,sourceCommit,f.sequence,f.worldRevision,engine,detached.ecology,detached.behavior,nextRoster);
   const next=JSON.stringify({...state,roster:nextRoster,[KEY]:entry});
   if(next.length>MAX||!basic(next)||world.revision()!==f.worldRevision||!owner.isCurrent()||
      JSON.stringify(f)!==witness||!same(readFrame(q,raw),f)||verifyFrame(f,q,raw)!==true||
      world.revision()!==f.worldRevision||!owner.isCurrent())return null;
   return {claim:'mob:private-continuity:'+f.sequence,state:next,outcome:JSON.stringify({kind:'private-continuity',sequence:f.sequence,evaluated:result.evaluated,spawned:result.spawned,steps,rosterChecksum:JSON.parse(nextRoster).checksum})};
  }catch{return null;}finally{legacy?.engine.dispose();engine?.dispose();}
 };

 // Couple only the original two owner-derived starter routes. Reproduce the
 // actual damage transition on the detached private engine, not a caller
 // supplied roster, preserving pending events, fractional time and clocks.
 const wrapCombat=(route)=>(q,raw)=>{
  let d;
  try{
   if(!owner?.isCurrent()||q.source!==route.source||!basic(raw))return null;
   const s=JSON.parse(raw),prior=slot(s),original=route.plan(q,raw);
   if(!original||prior===null)return original;
   const t=JSON.parse(original.state),out=JSON.parse(original.outcome),before=s.roster,after=t.roster;
   if(!same(slot(t),prior)||before===after||!owner.verifyContinuity(scope,before,raw)||
      !owner.validateRoster(after)||prior[1][5]!==world.revision())return null;
   const lethal=q.source==='mob:starter-lethal-hit',target=lethal?out.deathId:out.mobId;
   const old=rosterPayload(before),next=rosterPayload(after),row=old.engine.entities.find(e=>e.id===target);
   if(!row||ownership(before).has(target)||out.healthBefore!==row.health||
      out.kind!==(lethal?'starter-mob-defeat':'starter-mob-hit')||
      out.actorId!==q.actorId||out.rosterBefore!==JSON.parse(before).checksum||out.rosterAfter!==JSON.parse(after).checksum||
      !same({...old,engine:null},{...next,engine:null}))return null;
   d=restoreCommittedContinuity({scope,sourceCommit,world,roster:before,entry:prior,species:pool,verifyCommitted:(sc,r,e)=>same(sc,scope)&&r===before&&same(e,prior)&&owner.verifyContinuity(sc,r,raw)});
   // The original starter producer uses eight damage for hostile starter mobs.
   if(!d.engine.damage(target,8)||!same(d.engine.checkpoint(),next.engine))return null;
   if(lethal)d.behavior.forget(target);
   const eco=d.ecology.checkpoint();
   if(lethal&&eco.away.some(x=>x[0]===target))return null; // active targets cannot have an unresolved away timer
   const entry=pack(scope,sourceCommit,prior[1][4],prior[1][5],d.engine,d.ecology,d.behavior,after);
   const state=JSON.stringify({...t,[KEY]:entry});
   if(state.length>MAX||!basic(state)||!owner.isCurrent()||world.revision()!==prior[1][5])return null;
   return {...original,state};
  }catch{return null;}finally{d?.engine.dispose();}
 };

 return {...ports,base:{...ports.base,validateState:basic,canInitialize(){try{return slot(JSON.parse(ports.base.initialState))===null&&basic(ports.base.initialState)&&ports.base.canInitialize()===true;}catch{return false;}}},
  makeRosterRoutes(o){if(owner!==null&&owner!==o)deny();owner=o;const routes=ports.makeRosterRoutes(o);if(routes.some(r=>r.source===SOURCE))deny();return [...routes.map(route=>{if(!COMBAT.has(route.source))return route;const f=wrapCombat(route);coupled.set(route.source,f);return {...route,plan:f};}),{source:SOURCE,plan}];},
  additionalCommitGuard(before,after,q){try{
   if(ports.additionalCommitGuard&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),prior=slot(s),next=slot(t);
   if(COMBAT.has(q?.source)&&prior!==null){
    const expected=coupled.get(q.source)?.(q,a.state),receipt=b.receipts.at(-1);
    return !!expected&&expected.state===b.state&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request)&&owner.isCurrent();
   }
   if(q?.source!==SOURCE){
    // No stale private state can survive an unrelated roster change. Until
    // a coupled migration is authored, fail closed rather than reset clocks.
    return same(prior,next)&&(prior===null||s.roster===t.roster);
   }
   const policy=s.simulationPolicy,limits=policy?.limits,proof=a.receipts.filter(r=>r.claim==='mob:simulation-policy-admitted');
   if(policy?.version!==1||proof.length!==1||proof[0].request.source!=='mob:simulation-policy'||proof[0].request.evidence!==JSON.stringify(policy)||
      proof[0].outcome!==JSON.stringify({kind:'simulation-policy-admitted',policy})||
      !exact(limits,['maxCheckpoints','minRevisionGap','reserveReceipts','reserveBytes'])||
      !Object.values(limits).every(nat)||limits.maxCheckpoints<1||limits.maxCheckpoints>512||
      limits.minRevisionGap<1||limits.minRevisionGap>2048||limits.reserveReceipts<3||limits.reserveReceipts>=2048||
      limits.reserveBytes<1000000||limits.reserveBytes>=2097152)return false;
   const previous=a.receipts.filter(r=>[SOURCE,'mob:motion-checkpoint','mob:residency-checkpoint'].includes(r.request.source));
   if(previous.length>=limits.maxCheckpoints||(previous.length&&b.revision-previous.at(-1).revision<limits.minRevisionGap))return false;
   const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
   if(b.revision+limits.reserveReceipts>(extended?4096:2048)||after.length+limits.reserveBytes>(extended?4194304:2097152))return false;
   const expected=plan(q,a.state),receipt=b.receipts.at(-1);
   return expected!==null&&expected.state===b.state&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request)&&owner.isCurrent();
  }catch{return false;}}
 };
}
