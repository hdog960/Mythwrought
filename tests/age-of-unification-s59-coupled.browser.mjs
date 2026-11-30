import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreCommittedContinuity,SIMULATION_SOURCE} from '../src/age-of-integration/canonical-private-continuity-combat.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {PopulationManager} from '../src/age-of-integration/continuity-ecology.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!indexedDB||!navigator.locks)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s59-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='46c9d4f34debc8364b6632c6d6e48f4b054c4913',species=['goblin'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day'}),medium:()=> 'air'};
 const engine=new MobEngine(world,179),victim=engine.spawn('goblin',[1,1,1]);
 const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});
 // The reference begins at the schema-1 adoption boundary: pre-adoption events are not persisted.
 engine.drainEvents();
 const eco=new PopulationManager(engine,world,{seed:179,species,spawnOnFirstVisit:true}),ai=new BehaviorController(engine,world);
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,inventory,protected:7,health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null});
 const policy={maxCheckpoints:12,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let frame,attack,allowAttack=true,writer=true,w,seq=0,rev=0,steps=0,births=0,hits=0,restores=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>attack,verifyAttack:()=>allowAttack,verifyNatural:m=>m.id===victim,readInventory:r=>JSON.parse(r).inventory,replaceInventory:(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i})});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>writer,verifyAllWriters:()=>writer,
 routes:[{source:'fixture:forge',plan:(q,r)=>({claim:'forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),simulationContinuity:null}),outcome:'{}'})}],
 health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>frame,verifyFrame:()=>true,authorizeBootstrap:()=>true});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'r'+attemptId,expectedRevision:rev,evidence});
 const snapshot=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;};
 const state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);eq(r.ok,true);eq(r.replayed,false);rev++;return r.receipt;};
 const compare=async()=>{const x=state(await snapshot()),r=restoreCommittedContinuity({scope,sourceCommit,world,roster:x.roster,entry:x.simulationContinuity,species,verifyCommitted:(s,b,e)=>JSON.stringify(s)===JSON.stringify(scope)&&b===x.roster&&JSON.stringify(e)===JSON.stringify(x.simulationContinuity)});try{eq(r.engine.privateCheckpoint(),engine.privateCheckpoint());eq(r.ecology.checkpoint(),eco.checkpoint());eq(r.behavior.checkpoint(),ai.checkpoint());eq(x.protected,7);restores++;return x;}finally{r.engine.dispose();}};
 async function tick(dt){
   seq++;const a='sim'+seq;frame={scope,actorId,attemptId:a,sourceRevision:'r'+a,sourceCommit,worldRevision:1,sequence:seq,observer:[0,1,0],regions:[{cx:0,cz:0,section:0,feet:1}],seconds:.5,aiSeconds:dt};
   const expected=eco.advance(.5,frame.observer,frame.regions),count=ai.advance(dt,{});
   const receipt=await commit(q(SIMULATION_SOURCE,a,JSON.stringify(frame))),out=JSON.parse(receipt.outcome);
   eq(out.steps,count);eq(out.spawned,expected.spawned);eq(out.evaluated,expected.evaluated);steps+=count;births+=Number(!!expected.spawned);await compare();
 }
 async function hit(i){
   const x=state(await snapshot()),m=engine.get(victim),a='hit'+i;
   attack={...scope,actorId,attemptId:a,sourceRevision:'r'+a,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(x.roster).checksum,hitId:a,eye:[m.position[0]-.8,m.position[1]+m.species.body.height*.58,m.position[2]],forward:[1,0,0],worldRevision:1};
   const lethal=m.health<=8,request=q(lethal?'mob:starter-lethal-hit':'mob:starter-nonlethal-hit',a);
   const prior=await snapshot();allowAttack=false;eq((await w.transactions.commit(request)).ok,false);allowAttack=true;eq((await snapshot()).raw,prior.raw);
   const receipt=await commit(request),out=JSON.parse(receipt.outcome);eq(engine.damage(victim,8),true);if(lethal)ai.forget(victim);hits++;
   eq(out.healthBefore,m.health);eq(out.healthAfter,lethal?0:m.health-8);eq((await w.transactions.recover(request)).replayed,true);const after=await compare();
   if(lethal){eq(receipt.claim,'loot:'+victim);eq(after.inventory.revision,1);for(const k of known)eq(after.inventory.stock[k],out.awards.find(x=>x.itemId===k)?.quantity??0);}
   else eq(after.inventory,inventory);
 }
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 // Noninteger frame inputs cross fixed-step boundaries; each is committed and restored.
 await tick(.019);await tick(.057);await hit(1);await tick(.071);await hit(2);
 const prior=await snapshot();await w.close();w=await open();eq((await snapshot()).raw,prior.raw);await compare();
 await tick(.021);await hit(3);await tick(.089);await hit(4);eq(engine.get(victim),undefined);
 await tick(.041);await tick(.11);await tick(.052);
 eq(steps>10,true);eq(births>0,true);eq(hits,4);eq(engine.privateCheckpoint().motion.some(r=>r[0]===victim),false);eq(ai.checkpoint().memory.some(r=>r[0]===victim),false);
 const final=await snapshot();eq(state(final).inventory.revision,1);eq((await w.transactions.commit(q('fixture:forge','forge'))).ok,false);eq((await snapshot()).raw,final.raw);
 return {assertions:n,steps,births,hits,simulationCommits:seq,restores,revision:rev,sidecarBytes:JSON.stringify(state(final).simulationContinuity).length,rosterBytes:state(final).roster.length};
 }finally{await w?.close();engine.dispose();}
}
