// S58 isolated canonical continuity route. The original GI2 store/roster owner
// remains the sole writer; this module opens no secondary persistence.
import {MULTI_SOURCE as MULTI,CLAIM_SOURCE as CLAIM,isCompanionGroupActive,companionClaimRequest,MAX_COMPANION_CLAIMS,MIXED_SOURCE as MIXED,mixedHealthClaimRequest} from './mixed-group-transition.mjs';
import {MobEngine} from './continuity-engine.mjs';
import {PopulationManager} from './continuity-ecology.mjs';
import {BehaviorController} from './continuity-behavior.mjs';
import {encodeSimulationContinuity} from './continuity-envelope.mjs';
import {restoreDetachedSimulation} from './continuity-detached.mjs';
import {restoreRoster,serializeRoster} from '../mobs/roster-persistence.mjs';
import {CompanionManager} from './continuity-companion.mjs';
import {AnimalInteractions} from './continuity-animal-interactions.mjs';
import {MobCombat} from './continuity-combat-lineage.mjs';
import {createStarterLootPlan} from './starter-loot-settlement.mjs';
import {createPlayerHealthLifecyclePlan} from './player-health-lifecycle.mjs';
export const BATCH_SOURCE='mob:owned-frame-batch';
const BATCH=BATCH_SOURCE,MAX_FRAMES=60,MAX_BATCH_EVIDENCE=16384;
export const OWNED_SOURCE='mob:owned-continuity';
const OWNED=OWNED_SOURCE, OKEY='ownedContinuity';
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

const oslot=s=>s[OKEY]??null;
const ownedKeys=['worldId','profileId','generation','sourceCommit','sequence','worldRevision'];
function ownedTarget(facts,damage){
 if(facts===null)return null;
 let health=facts.health,position=[...facts.position];
 return {id:facts.id,height:facts.height,get position(){return [...position];},get health(){return health;},get alive(){return health>0;},
  place(p){position=[...p];},damage(amount){const next=damage(amount);if(next===null)return false;health=next;return true;}};
}
function ownedPack(scope,sourceCommit,sequence,worldRevision,roster,comp,animals,combat){
 const base=rosterPayload(roster),c=comp.privateCheckpoint(),a=animals.privateCheckpoint(),b=combat.privateCheckpoint();
 if(!same(c.engine,base.engine)||!same(a.engine,base.engine)||!same(b.engine,base.engine)||!same(c.base,base.companions)||!same(a.base,base.tamed))deny();
 return [1,identity(scope,sourceCommit,sequence,worldRevision),[c.time,c.deadlines],[a.time,a.parents,a.mounts],
  [b.time,b.sequence,b.maxProjectiles,b.target,b.attempts,b.events,b.projectiles]];
}
function ownedShape(entry,scope,sourceCommit,simulation){
 return Array.isArray(entry)&&entry.length===5&&entry[0]===1&&Array.isArray(entry[1])&&entry[1].length===6&&
 same(entry[1],identity(scope,sourceCommit,entry[1][4],entry[1][5]))&&same(entry[1],simulation?.[1])&&
 Array.isArray(entry[2])&&entry[2].length===2&&Array.isArray(entry[3])&&entry[3].length===3&&Array.isArray(entry[4])&&entry[4].length===7;
}
// Restored only from the existing canonical aggregate and separately witnessed rider authority.
export function restoreOwnedManagers({scope,sourceCommit,world,roster,simulation,entry,species,verifyCommitted,verifyMount,damage=()=>null}={}){
 if(!scopeValid(scope)||!ownedShape(entry,scope,sourceCommit,simulation)||typeof verifyCommitted!=='function'||verifyCommitted(scope,roster,simulation,entry)!==true)deny();
 const witness=JSON.stringify([roster,simulation,entry]),d=restoreCommittedContinuity({scope,sourceCommit,world,roster,entry:simulation,species,verifyCommitted:(s,r,e)=>same(s,scope)&&r===roster&&same(e,simulation)&&verifyCommitted(s,r,e,entry)});
 try{
  const base=rosterPayload(roster),worldRevision=entry[1][5],engine=base.engine;
  const [ct,deadlines]=entry[2],[at,parents,mounts]=entry[3],[time,sequence,maxProjectiles,facts,attempts,events,projectiles]=entry[4];
  const cs={version:1,worldRevision,engine,base:base.companions,time:ct,deadlines};
  const as={version:1,worldRevision,engine,base:base.tamed,time:at,parents,mounts};
  const bs={version:1,worldRevision,engine,time,sequence,maxProjectiles,target:facts,attempts,events,projectiles};
  const target=ownedTarget(facts,damage),combat=MobCombat.fromPrivateCheckpoint(d.engine,world,d.behavior,bs,v=>v===JSON.stringify(bs),target);
  const companions=CompanionManager.fromPrivateCheckpoint(d.engine,world,combat,cs,v=>v===JSON.stringify(cs));
  const animals=AnimalInteractions.fromPrivateCheckpoint(d.engine,world,as,v=>v===JSON.stringify(as),verifyMount);
  if(JSON.stringify([roster,simulation,entry])!==witness||verifyCommitted(scope,roster,simulation,entry)!==true||
     !same(ownedPack(scope,sourceCommit,entry[1][4],worldRevision,roster,companions,animals,combat),entry))deny();
  return {...d,companions,animals,combat,target};
 }catch(error){d.engine.dispose();throw error;}
}

export function composeCanonicalPrivateContinuity({ports,world,sourceCommit,species,readFrame,verifyFrame,authorizeBootstrap,readOwned,verifyOwned,authorizeOwnedBootstrap,verifyMount,verifyExternalMount,readInventory,replaceInventory,verifyTerminal,readBatch,verifyBatch}={}){
 if(!scopeValid(ports?.base?.scope)||typeof sourceCommit!=='string'||!/^[a-f0-9]{40}$/.test(sourceCommit)||
    !Array.isArray(species)||!species.length||species.length>40||new Set(species).size!==species.length||
    ![readFrame,verifyFrame,authorizeBootstrap,ports.makeRosterRoutes,ports.makeRosterOwner,readOwned,verifyOwned,authorizeOwnedBootstrap,verifyMount,verifyExternalMount,readInventory,replaceInventory,verifyTerminal,readBatch,verifyBatch].every(f=>typeof f==='function'))deny();
 const scope=Object.freeze({...ports.base.scope}),pool=Object.freeze([...species]);let owner=null;const coupled=new Map();
 const basic=(raw)=>{try{
   const s=JSON.parse(raw),entry=slot(s);if(!Object.hasOwn(s,KEY))return false;
   if(entry!==null)unpack(scope,sourceCommit,entry,s.roster);
   if(!Object.hasOwn(s,OKEY)||(oslot(s)!==null&&!ownedShape(oslot(s),scope,sourceCommit,entry)))return false;
   return raw.length<=MAX&&ports.base.validateState(raw)===true;
 }catch{return false;}};
 const plan=(q,raw)=>{
  let detached,legacy,engine;
  try{
   if(q.source!==SOURCE||!owner?.isCurrent()||!basic(raw))return null;
   const state=JSON.parse(raw),before=owner.readRoster(raw),prev=slot(state),f=readFrame(q,raw);
   if(oslot(state)!==null)return null;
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
   const owned=oslot(s);
   d=owned===null?restoreCommittedContinuity({scope,sourceCommit,world,roster:before,entry:prior,species:pool,verifyCommitted:(sc,r,e)=>same(sc,scope)&&r===before&&same(e,prior)&&owner.verifyContinuity(sc,r,raw)}):
    restoreOwnedManagers({scope,sourceCommit,world,roster:before,simulation:prior,entry:owned,species:pool,verifyCommitted:(sc,r,e,o)=>same(sc,scope)&&r===before&&same(e,prior)&&same(o,owned)&&owner.verifyContinuity(sc,r,raw),verifyMount:v=>v.owner===q.actorId&&verifyExternalMount(v,q,raw)===true});
   // Do not drop a launched projectile when its source dies; that case
   // needs a source-independent projectile lineage successor.
   if(owned!==null&&lethal&&!d.combat.sealProjectileSource(target))return null;
   // The original starter producer uses eight damage for hostile starter mobs.
   if(!d.engine.damage(target,8)||!same(d.engine.checkpoint(),next.engine))return null;
   if(lethal)d.behavior.forget(target);
   const eco=d.ecology.checkpoint();
   if(lethal&&eco.away.some(x=>x[0]===target))return null; // active targets cannot have an unresolved away timer
   const entry=pack(scope,sourceCommit,prior[1][4],prior[1][5],d.engine,d.ecology,d.behavior,after);
   const state=JSON.stringify({...t,[KEY]:entry,...(owned===null?{}:{[OKEY]:ownedPack(scope,sourceCommit,prior[1][4],prior[1][5],after,d.companions,d.animals,d.combat)})});
   if(state.length>MAX||!basic(state)||!owner.isCurrent()||world.revision()!==prior[1][5])return null;
   return {...original,state};
  }catch{return null;}finally{d?.engine.dispose();}
 };


 const ownedPlan=(q,raw,stagedFrame=null)=>{
  let d,legacy,engine;
  try{
   if(![OWNED,MULTI,MIXED].includes(q.source)||!owner?.isCurrent()||!basic(raw)||([MULTI,MIXED].includes(q.source)&&!isCompanionGroupActive(scope,q)))return null;
   const s=JSON.parse(raw),before=owner.readRoster(raw),prev=slot(s),prior=oslot(s),f=stagedFrame??readOwned(q,raw),h=s.health;
   if(typeof before!=='string'||!owner.verifyContinuity(scope,before,raw)||!owner.validateRoster(before)||
    !exact(f,['scope','actorId','attemptId','sourceRevision','sourceCommit','worldRevision','sequence','position','height','activeMs','action','args','dt','regions'])||
    !same(f.scope,scope)||f.actorId!==q.actorId||f.attemptId!==q.attemptId||f.sourceRevision!==q.sourceRevision||
    f.sourceCommit!==sourceCommit||f.worldRevision!==world.revision()||!nat(f.worldRevision)||f.sequence!==(prev===null?1:prev[1][4]+1)||
    !point(f.position)||!Number.isFinite(f.height)||f.height<.5||f.height>3.5||!nat(f.activeMs)||
    !h||!Number.isFinite(h.health)||h.health<=0||h.health>1000||h.healthRevision!==q.sourceRevision||f.activeMs<h.lastActiveMs||
    !Array.isArray(f.args)||f.args.length>3||!Array.isArray(f.regions)||f.regions.length>64||
    f.regions.some(r=>!exact(r,['cx','cz','section','feet'])||![r.cx,r.cz,r.section].every(Number.isSafeInteger)||!Number.isFinite(r.feet))||
    q.evidence!==JSON.stringify(f)||(stagedFrame===null&&verifyOwned(f,q,raw)!==true))return null;
   if([MULTI,MIXED].includes(q.source)&&(f.action!=='frame'||prior===null))return null;
   if(f.action==='frame'?(!Number.isFinite(f.dt)||f.dt<=0||f.dt>.1||f.args.length!==0):(f.dt!==0||f.regions.length!==0))return null;
   const witness=JSON.stringify(f),base=rosterPayload(before);let healthPlan=null,reward=null,rewards=[];
   // Derive accepted damage from the actual combat callback within the same
   // pure GI2 plan. No async promise, secondary store or receipt replay.
   const damage=amount=>{
    if(healthPlan!==null)return null;
    const plan=createPlayerHealthLifecyclePlan({scope,resolveEvent:()=>({...scope,actorId:q.actorId,sourceId:q.source,attemptId:q.attemptId,healthRevision:h.healthRevision,authorized:true,active:true,creative:false,claim:'mob:owned-continuity:'+f.sequence,activeMs:f.activeMs,kind:'damage',amount})})(q,raw);
    if(!plan)return null;healthPlan=plan;return JSON.parse(plan.state).health.health;
   };
   const rider=v=>v.owner===q.actorId&&v.height===f.height&&verifyMount(v,f,q,raw)===true;
   if(prior!==null){
    d=restoreOwnedManagers({scope,sourceCommit,world,roster:before,simulation:prev,entry:prior,species:pool,verifyCommitted:(sc,r,e,o)=>same(sc,scope)&&r===before&&same(e,prev)&&same(o,prior)&&owner.verifyContinuity(sc,r,raw),verifyMount:rider,damage});
    engine=d.engine;
    if(d.target&&(d.target.id!==q.actorId||d.target.height!==f.height||d.target.health!==h.health))return null;
   }else{
    if(authorizeOwnedBootstrap(f,q,raw)!==true)return null;
    if(prev!==null){d=restoreCommittedContinuity({scope,sourceCommit,world,roster:before,entry:prev,species:pool,verifyCommitted:(sc,r,e)=>same(sc,scope)&&r===before&&same(e,prev)&&owner.verifyContinuity(sc,r,raw)});engine=d.engine;}
    else{engine=MobEngine.fromCheckpoint(world,base.engine);if(!same(engine.checkpoint(),base.engine))return null;d={engine,ecology:new PopulationManager(engine,world,optionsFor(before,pool)),behavior:new BehaviorController(engine,world)};}
    const combat=new MobCombat(engine,world,d.behavior);
    d={...d,combat,companions:CompanionManager.fromCheckpoint(engine,world,combat,base.companions),animals:AnimalInteractions.fromCheckpoint(engine,world,base.tamed),target:null};
   }
   const player={id:q.actorId,height:f.height,position:[...f.position],alive:true};
   const [a,b,c]=f.args;let result=null,steps=0,evaluated=0,spawned=null;
   const near=(id,r)=>{const m=engine.get(id);return m&&Math.hypot(...m.position.map((x,i)=>x-player.position[i]))<=r;};
   switch(f.action){
    // Original live-game interaction priority and nearest eligible selection.
    case 'interact': {
      if(f.args.length!==0||q.source!==OWNED)return null;
      const nearest=engine.all().filter(m=>m.state!=='dormant').map(m=>({mob:m,d:Math.hypot(...m.position.map((x,i)=>x-player.position[i]))})).filter(x=>x.d<=1.8).sort((a,b)=>a.d-b.d)[0]?.mob;
      if(!nearest)return null;
      const id=nearest.id;let action;
      if(nearest.state==='downed'&&d.companions.rescue(id,player))action='rescue';
      else if(d.companions.befriend(id,player))action='bond';
      else if(d.animals.tame(id,player))action='tame';
      else return null;
      result={id,action};break;
    }
    case 'toggle-mount': {
      if(f.args.length!==0||q.source!==OWNED)return null;
      if(d.animals.riderPosition(player)){if(!d.animals.dismount(player))return null;result={action:'dismount'};break;}
      const eligible=engine.all().filter(m=>m.species.riding.eligible&&d.animals.isTamed(m.id,player)&&['idle','active'].includes(m.state)&&near(m.id,2)).sort((a,b)=>Math.hypot(...a.position.map((v,i)=>v-player.position[i]))-Math.hypot(...b.position.map((v,i)=>v-player.position[i])));
      for(const m of eligible)if(rider({owner:q.actorId,id:m.id,height:f.height,worldRevision:f.worldRevision})&&d.animals.mount(m.id,player)){result={id:m.id,action:'mount'};break;}
      if(result===null)return null;break;
    }
    case 'breed-nearby': {
      if(f.args.length!==0||q.source!==OWNED)return null;
      const eligible=engine.all().filter(m=>['idle','active'].includes(m.state)&&m.species.breeding.eligible&&!m.juvenile&&near(m.id,3));
      outer:for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
       const a=eligible[i],b=eligible[j];if(a.species.id!==b.species.id||Math.hypot(...a.position.map((v,k)=>v-b.position[k]))>2.4)continue;
       const child=d.animals.breed(a.id,b.id);if(child){result={action:'breed',parents:[a.id,b.id],child};break outer;}
      }
      if(result===null)return null;break;
    }
    case 'order-nearby': {
      if(f.args.length!==1||q.source!==OWNED||!['follow','stay','return'].includes(a))return null;
      const eligible=d.companions.slots().filter(s=>s.owner===player.id).map(s=>engine.get(s.id)).filter(m=>m&&['idle','active'].includes(m.state)&&near(m.id,8)).sort((a,b)=>Math.hypot(...a.position.map((v,i)=>v-player.position[i]))-Math.hypot(...b.position.map((v,i)=>v-player.position[i])));
      if(!eligible.length||!d.companions.command(eligible[0].id,player,a))return null;
      result={id:eligible[0].id,action:'order',mode:a};break;
    }
    case 'bond': if(f.args.length!==1||!id(a)||!d.companions.befriend(a,player))return null;result=true;break;
    case 'tame': if(f.args.length!==1||!id(a)||!d.animals.tame(a,player))return null;result=true;break;
    case 'mount': if(f.args.length!==1||!id(a)||!rider({owner:q.actorId,id:a,height:f.height,worldRevision:f.worldRevision})||!d.animals.mount(a,player))return null;result=true;break;
    case 'steer': if(f.args.length!==3||![a,b].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||typeof c!=='boolean'||!d.animals.steer(player,[a,b],c))return null;result=true;break;
    case 'dismount': if(f.args.length!==0||!d.animals.dismount(player))return null;result=true;break;
    case 'breed': if(f.args.length!==2||!id(a)||!id(b)||!near(a,3)||!near(b,3)||(result=d.animals.breed(a,b))===null)return null;break;
    case 'order': if(f.args.length!==2||!id(a)||!near(a,8)||!d.companions.command(a,player,b))return null;result=true;break;
    case 'rescue': if(f.args.length!==1||!id(a)||!d.companions.rescue(a,player))return null;result=true;break;
    case 'frame': {
      const dt=f.dt;
      d.companions.advance(dt);d.animals.advance(dt);
      const eco=d.ecology.advance(dt,player.position,f.regions.map(r=>({...r})));evaluated=eco.evaluated;spawned=eco.spawned;
      const peers=engine.all(),beforeCombat=new Map(peers.map(m=>[m.id,m]));
      for(const p of d.combat.privateCheckpoint().projectiles){if(engine.get(p.source)&&!d.combat.sealProjectileSource(p.source))return null;}
      const threat=peers.find(m=>m.species.classification==='hostile'&&m.state==='active'&&near(m.id,8));
      const target=d.target??ownedTarget({id:q.actorId,height:f.height,position:f.position,health:h.health,alive:true},damage);
      target.place(f.position);
      steps=d.combat.advance(dt,target,{override:mob=>d.animals.directive(mob)??d.companions.directive(mob,player,([MULTI,MIXED].includes(q.source)?peers.find(m=>m.species.classification==='hostile'&&(q.source===MIXED?['active','idle'].includes(engine.get(m.id)?.state):engine.get(m.id)?.state==='active')&&near(m.id,8))?.id:threat?.id)??null)??(d.animals.isTamed(mob.id,player)?(near(mob.id,1.5)?{state:'tamed-calm',heading:[0,0]}:{state:'tamed-follow',destination:player.position}):null)});
      // Exactly one natural terminal defeat per aggregate receipt. Use
      // actual original defensive strike event and canonical companion ownership.
      const removed=[...beforeCombat.values()].filter(m=>!engine.get(m.id));
      if([MULTI,MIXED].includes(q.source)?(removed.length<2||removed.length>MAX_COMPANION_CLAIMS||(q.source===MULTI?healthPlan!==null:healthPlan===null)):removed.length>1)return null;
      for(const m of removed){
       const strike=d.combat.events.find(e=>e.type==='damage'&&e.target===m.id);
       const credited=strike&&d.companions.slots().find(v=>v.id===strike.source&&v.owner===q.actorId);
       if(!credited||!['goblin','zombie','skeleton','giant-spider'].includes(m.species.id)||ownership(before).has(m.id)||
          m.important||m.juvenile||m.encounter||!['idle','active'].includes(m.state)||!Number.isFinite(strike.amount)||
          strike.amount<m.health||verifyTerminal(Object.freeze({scope,actorId:q.actorId,sourceId:credited.id,deathId:m.id,speciesId:m.species.id,healthBefore:m.health,amount:strike.amount}),q,raw)!==true)return null;
       const rewardInput=reward===null?raw:reward.state;
       const inventory=readInventory(rewardInput,q.actorId);
       if(!inventory)return null;
       const death={...scope,actorId:q.actorId,creditedActorId:q.actorId,sourceRevision:q.sourceRevision,deathId:m.id,seed:'seed-'+(base.engine.seed>>>0).toString(36),mode:'survival',natural:true,defeated:true,speciesId:m.species.id,inventoryRevision:inventory.revision};
       reward=createStarterLootPlan({scope,readInventory,replaceInventory,resolveDeath:()=>death,verifyDeath:v=>same(v,death)})({...q,source:'artifice:loot:mob-death'},rewardInput);
       if(!reward||!same({...s,inventory:null},{...JSON.parse(reward.state),inventory:null})||!same(slot(s),slot(JSON.parse(reward.state))))return null;
       rewards.push(JSON.parse(reward.outcome));
       d.behavior.forget(m.id);
       if(d.ecology.checkpoint().away.some(x=>x[0]===m.id))return null;
      }
      if(healthPlan!==null&&!d.combat.events.some(e=>e.type==='damage'&&e.target===q.actorId&&e.amount>0))return null;
      if(healthPlan!==null&&JSON.parse(healthPlan.state).health.health===0){
       d.animals.dismount(player);d.combat.clearProjectiles();
      }
      result=true;break;
    }
    default:return null;
   }
   const nextRoster=serializeRoster({engine,companions:d.companions,animals:d.animals,creativeSpawnIds:base.creativeSpawnIds??[]});
   if(!owner.validateRoster(nextRoster))return null;
   const simulation=pack(scope,sourceCommit,f.sequence,f.worldRevision,engine,d.ecology,d.behavior,nextRoster);
   const owned=ownedPack(scope,sourceCommit,f.sequence,f.worldRevision,nextRoster,d.companions,d.animals,d.combat);
   const health=healthPlan===null?h:JSON.parse(healthPlan.state).health;
   if(owned[4][3]&&owned[4][3].health!==health.health)return null;
   const next=JSON.stringify({...reward===null?s:JSON.parse(reward.state),roster:nextRoster,[KEY]:simulation,[OKEY]:owned,health});
   if(next.length>MAX||!basic(next)||world.revision()!==f.worldRevision||!owner.isCurrent()||
      JSON.stringify(f)!==witness||(stagedFrame===null&&(!same(readOwned(q,raw),f)||verifyOwned(f,q,raw)!==true)))return null;
   // Re-run original restore validators on the complete staged successor,
   // including rider authority and projectile/AI ownership before publication.
   const verified=restoreOwnedManagers({scope,sourceCommit,world,roster:nextRoster,simulation,entry:owned,species:pool,verifyCommitted:(sc,r,e,o)=>same(sc,scope)&&r===nextRoster&&same(e,simulation)&&same(o,owned),verifyMount:rider});
   verified.engine.dispose();
   if(!owner.isCurrent()||world.revision()!==f.worldRevision)return null;
   return {claim:reward===null?'mob:owned-continuity:'+f.sequence:'loot:'+rewards[0].deathId,state:next,outcome:JSON.stringify({kind:'owned-continuity',sequence:f.sequence,action:f.action,result,steps,evaluated,spawned,reward:rewards[0]??null,...([MULTI,MIXED].includes(q.source)?{rewards}:{}),health:healthPlan===null?null:JSON.parse(healthPlan.outcome),rosterChecksum:JSON.parse(nextRoster).checksum})};
  }catch{return null;}finally{legacy?.engine.dispose();engine?.dispose();}
 };



 // A bounded, owner-observed contiguous span; each subframe uses the
 // existing original-source plan, not a fabricated aggregate delta.
 // The only new durable receipt covers the entire span. No receipt is
 // deleted, rewritten or reissued. Only the last frame may settle health
 // or a terminal reward, preserving the original single semantic claim.
 const batchPlan=(q,raw)=>{
  try{
   if(q.source!==BATCH||!owner?.isCurrent()||!basic(raw)||q.evidence.length>MAX_BATCH_EVIDENCE)return null;
   const initial=JSON.parse(raw),prior=oslot(initial),sim=slot(initial),f=readBatch(q,raw);
   if(prior===null||!exact(f,['scope','actorId','attemptId','sourceRevision','sourceCommit','worldRevision','startSequence','height','frames'])||
      !same(f.scope,scope)||f.actorId!==q.actorId||f.attemptId!==q.attemptId||f.sourceRevision!==q.sourceRevision||
      f.sourceRevision!==initial.health?.healthRevision||f.sourceCommit!==sourceCommit||f.worldRevision!==world.revision()||
      !nat(f.worldRevision)||f.startSequence!==sim[1][4]+1||!Number.isFinite(f.height)||f.height<.5||f.height>3.5||
      !Array.isArray(f.frames)||f.frames.length<2||f.frames.length>MAX_FRAMES||q.evidence!==JSON.stringify(f)||
      verifyBatch(f,q,raw)!==true)return null;
   const witness=JSON.stringify(f),frozen=JSON.parse(witness);
   let elapsed=0,previousTime=null,current=raw,last=null,steps=0,evaluated=0,births=[];
   for(let i=0;i<frozen.frames.length;i++){
    const row=frozen.frames[i];
    if(!Array.isArray(row)||row.length!==4)return null;
    const [position,activeMs,dt,regions]=row;
    if(!point(position)||!nat(activeMs)||!Number.isFinite(dt)||dt<=0||dt>.1||
       (previousTime!==null&&activeMs-previousTime!==Math.round(dt*1000))||!Array.isArray(regions)||regions.length>64)return null;
    elapsed+=dt;if(elapsed>6+1e-9)return null;previousTime=activeMs;
    const frame={scope,actorId:q.actorId,attemptId:q.attemptId,sourceRevision:q.sourceRevision,sourceCommit,worldRevision:f.worldRevision,
      sequence:f.startSequence+i,position,height:f.height,activeMs,action:'frame',args:[],dt,regions};
    const sub={...q,source:OWNED,evidence:JSON.stringify(frame)};
    const plan=ownedPlan(sub,current,frame);if(!plan)return null;
    const out=JSON.parse(plan.outcome);
    if(out.kind!=='owned-continuity'||out.sequence!==frame.sequence||out.action!=='frame'||
       ((out.reward!==null||out.health!==null)&&i!==frozen.frames.length-1))return null;
    current=plan.state;last={plan,out};steps+=out.steps;evaluated+=out.evaluated;
    if(out.spawned!==null)births.push(out.spawned);
   }
   if(!last||!basic(current)||!owner.isCurrent()||world.revision()!==f.worldRevision||JSON.stringify(f)!==witness||
      !same(readBatch(q,raw),frozen)||verifyBatch(f,q,raw)!==true||!owner.isCurrent()||world.revision()!==f.worldRevision)return null;
   return {claim:last.plan.claim,state:current,outcome:JSON.stringify({kind:'owned-frame-batch',firstSequence:f.startSequence,lastSequence:last.out.sequence,
     frames:frozen.frames.length,steps,evaluated,births,reward:last.out.reward,health:last.out.health,rosterChecksum:last.out.rosterChecksum})};
  }catch{return null;}
 };

 // Original reserved health action is the only external route allowed to
 // modify player health while the owned sidecar is active. The original
 // lifecycle plan and reservation guard still decide eligibility/receipt.
 const healthRoute=ports.routes.find(r=>r.source==='health:event');
 const coupledHealth=(q,raw)=>{
  let d;
  try{
   if(!healthRoute||!owner?.isCurrent()||!basic(raw)||q.source!=='health:event')return null;
   const s=JSON.parse(raw),prior=oslot(s),original=healthRoute.plan(q,raw);
   if(!original||prior===null)return original;
   const t=JSON.parse(original.state),o=JSON.parse(original.outcome),h=s.health,n=t.health;
   if(!same(slot(s),slot(t))||!same(oslot(t),prior)||s.roster!==t.roster||
     !same({...s,health:null},{...t,health:null})||!['damage','revive'].includes(o.kind)||
     o.healthBefore!==h.health||o.healthAfter!==n.health||o.healthRevision!==n.healthRevision||
     n.healthRevision!=='health:'+String(q.expectedRevision+1)||o.healthMax!==h.healthMax||
     n.healthMax!==h.healthMax||o.cooldownUntilMs!==n.cooldownUntilMs||
     o.down!==(n.health===0)||!Number.isFinite(n.health)||n.health<0||n.health>n.healthMax||
     (o.kind==='damage'?n.health>=h.health:h.health!==0||n.health!==h.healthMax))return null;
   const rider=v=>v.owner===q.actorId&&verifyExternalMount(v,q,raw)===true;
   d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:slot(s),entry:prior,species:pool,
    verifyCommitted:(sc,r,e,p)=>same(sc,scope)&&r===s.roster&&same(e,slot(s))&&same(p,prior)&&owner.verifyContinuity(sc,r,raw),verifyMount:rider});
   const next=structuredClone(prior),facts=next[4][3];
   if(facts&&(facts.id!==q.actorId||facts.health!==h.health))return null;
   // Death/revival cancels prior-life flight and mounted authority. Use
   // original manager methods, retaining clocks, history and roster.
   if(n.health===0||o.kind==='revive'){
    d.animals.dismount({id:q.actorId});d.combat.clearProjectiles();
    const c=d.combat.privateCheckpoint(),a=d.animals.privateCheckpoint();
    next[3]=[a.time,a.parents,a.mounts];next[4]=[c.time,c.sequence,c.maxProjectiles,c.target,c.attempts,c.events,c.projectiles];
   }else if(facts){facts.health=n.health;facts.alive=n.health>0;}
   const state=JSON.stringify({...t,[OKEY]:next});
   if(!basic(state)||!owner.isCurrent())return null;
   const restored=restoreOwnedManagers({scope,sourceCommit,world,roster:t.roster,simulation:slot(t),entry:next,species:pool,
    verifyCommitted:(sc,r,e,p)=>same(sc,scope)&&r===t.roster&&same(e,slot(t))&&same(p,next),verifyMount:rider});
   restored.engine.dispose();
   return {...original,state};
  }catch{return null;}finally{d?.engine.dispose();}
 };

 const claimPlan=(q,raw)=>{
  try{
   if(q.source!==CLAIM||!isCompanionGroupActive(scope,q)||!owner?.isCurrent()||!basic(raw))return null;
   const e=JSON.parse(q.evidence);
   if(exact(e,['parent','index','health','sequence'])){
    const s=JSON.parse(raw),h=e.health;
    if(!nat(e.index)||e.index<2||e.index>MAX_COMPANION_CLAIMS||!nat(e.sequence)||e.sequence!==oslot(s)?.[1]?.[4]||
       q.attemptId!==e.parent+':claim:'+e.index||h?.kind!=='damage'||s.health.health!==h.healthAfter||s.health.healthRevision!==h.healthRevision||
       s.health.cooldownUntilMs!==h.cooldownUntilMs)return null;
    return {claim:'mob:owned-continuity:'+e.sequence,state:raw,outcome:JSON.stringify(h)};
   }
   if(!exact(e,['parent','index','reward'])||!nat(e.index)||e.index<1||e.index>=MAX_COMPANION_CLAIMS||
      e.reward?.kind!=='starter-mob-loot'||!id(e.reward.deathId)||q.attemptId!==e.parent+':claim:'+e.index||
      rosterPayload(JSON.parse(raw).roster).engine.entities.some(m=>m.id===e.reward.deathId))return null;
   return {claim:'loot:'+e.reward.deathId,state:raw,outcome:JSON.stringify(e.reward)};
  }catch{return null;}
 };

 return {...ports,routes:ports.routes.map(r=>r.source==='health:event'?{...r,plan:coupledHealth}:r),base:{...ports.base,validateState:basic,canInitialize(){try{return slot(JSON.parse(ports.base.initialState))===null&&oslot(JSON.parse(ports.base.initialState))===null&&basic(ports.base.initialState)&&ports.base.canInitialize()===true;}catch{return false;}}},
  makeRosterRoutes(o){if(owner!==null&&owner!==o)deny();owner=o;const routes=ports.makeRosterRoutes(o);if(routes.some(r=>[SOURCE,OWNED,BATCH,MULTI,MIXED,CLAIM].includes(r.source)))deny();return [...routes.map(route=>{if(!COMBAT.has(route.source))return route;const f=wrapCombat(route);coupled.set(route.source,f);return {...route,plan:f};}),{source:SOURCE,plan},{source:OWNED,plan:ownedPlan},{source:BATCH,plan:batchPlan},{source:MULTI,plan:ownedPlan},{source:MIXED,plan:ownedPlan},{source:CLAIM,plan:claimPlan}];},
  additionalCommitGuard(before,after,q){try{
   if(ports.additionalCommitGuard&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),prior=slot(s),next=slot(t);
   if(q?.source===CLAIM){
    if(!isCompanionGroupActive(scope,q)||a.state!==b.state||!owner.isCurrent())return false;
    const e=JSON.parse(q.evidence),parent=a.receipts[a.revision-e.index],out=JSON.parse(parent.outcome),receipt=b.receipts.at(-1),limits=s.simulationPolicy?.limits;
    if(![MULTI,MIXED].includes(parent.request.source)||parent.request.attemptId!==e.parent||!Array.isArray(out.rewards)||
       !(Object.hasOwn(e,'health')?parent.request.source===MIXED&&e.index===out.rewards.length&&same(out.health,e.health)&&out.sequence===e.sequence&&same(q,mixedHealthClaimRequest(parent.request,e.index,e.health,e.sequence)):same(out.rewards[e.index],e.reward)&&same(q,companionClaimRequest(parent.request,e.index,e.reward)))||
       !limits||b.revision+limits.reserveReceipts>(b.version===2&&b.acknowledgments.every(x=>x.through>=2048)?4096:2048)||
       after.length+limits.reserveBytes>(b.version===2&&b.acknowledgments.every(x=>x.through>=2048)?4194304:2097152))return false;
    const expected=claimPlan(q,a.state);
    return !!expected&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request);
   }
   if(q?.source==='health:event'&&oslot(s)!==null){
    const expected=coupledHealth(q,a.state),receipt=b.receipts.at(-1);
    return !!expected&&expected.state===b.state&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request)&&owner.isCurrent();
   }
   if(![OWNED,BATCH,MULTI,MIXED].includes(q?.source)&&!COMBAT.has(q?.source)){
    if(!same(oslot(s),oslot(t))||(oslot(s)!==null&&(!same(s.health,t.health)||s.roster!==t.roster||!same(prior,next))))return false;
   }
   if(COMBAT.has(q?.source)&&prior!==null){
    const expected=coupled.get(q.source)?.(q,a.state),receipt=b.receipts.at(-1);
    return !!expected&&expected.state===b.state&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request)&&owner.isCurrent();
   }
   if(![SOURCE,OWNED,BATCH,MULTI,MIXED].includes(q?.source)){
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
   const previous=a.receipts.filter(r=>[SOURCE,OWNED,BATCH,MULTI,MIXED,'mob:motion-checkpoint','mob:residency-checkpoint'].includes(r.request.source));
   if(previous.length>=limits.maxCheckpoints||(previous.length&&b.revision-previous.at(-1).revision<limits.minRevisionGap))return false;
   const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
   if(b.revision+limits.reserveReceipts>(extended?4096:2048)||after.length+limits.reserveBytes>(extended?4194304:2097152))return false;
   const expected=(q.source===BATCH?batchPlan:[OWNED,MULTI,MIXED].includes(q.source)?ownedPlan:plan)(q,a.state),receipt=b.receipts.at(-1);
   return expected!==null&&expected.state===b.state&&expected.claim===receipt.claim&&expected.outcome===receipt.outcome&&same(q,receipt.request)&&owner.isCurrent();
  }catch{return false;}}
 };
}
