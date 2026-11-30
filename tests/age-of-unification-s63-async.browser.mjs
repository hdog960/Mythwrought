import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-terminal.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
import {MobCombat} from '../src/age-of-integration/continuity-combat-lineage.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
import {openReservedMobHealth} from '../src/age-of-integration/reserved-mob-health.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
 const scope={worldId:'s63-async-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='5655599f9115499557000cd2115a0d41f39dedae',species=['goblin'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day',objects:[],climbable:false}),medium:()=> 'air'};
 const engine=new MobEngine(world,98),goblin=engine.spawn('goblin',[1,1,0]),pet=engine.spawn('glownewt',[10,1,1]),legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,event,w,port,requestCount=0,submissions=0,actionCommits=0,lost=0,clearDrops=0,blockClear=true,actualPromise=null,ack;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const hp=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>event?.attemptId===q.attemptId?event:null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'health:event',plan:hp}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:()=>false,verifyExternalMount:()=>false,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const s=await w.transactions.snapshot();eq(s.ok,true);return s;},state=s=>JSON.parse(JSON.parse(s.raw).state);
 async function commit(source,attemptId,sourceRevision='initial',evidence=''){const s=await snap(),r=await w.transactions.commit({actorId,source,attemptId,sourceRevision,expectedRevision:s.revision,evidence});eq(r.ok,true);return r;}
 const makePort=()=>openReservedMobHealth({host:w.host,lease:()=>w.isCurrent(),verifyMount:()=>true,
 transactions:{snapshot:()=>w.transactions.snapshot(),commit:async q=>{if(q.source==='health:clear'&&blockClear){clearDrops++;throw Error('clear not submitted');}const r=await w.transactions.commit(q);if(q.source==='health:event'&&r.ok&&!r.replayed){actionCommits++;lost++;throw Error('actual commit acknowledgment lost');}return r;}},
 makeRequest(e,kind,s,h){requestCount++;if(e.source!==goblin||e.target!==actorId||kind!=='damage')return null;const attemptId='legacy-event-'+requestCount;event={...scope,actorId,sourceId:'health:event',attemptId,healthRevision:h.healthRevision,authorized:true,active:true,creative:false,claim:'legacy-damage:'+attemptId,activeMs:1000,kind,amount:e.amount};return {actorId,source:'health:event',sourceRevision:h.healthRevision,attemptId,expectedRevision:s.revision+1,evidence:'witnessed-original-combat'};},
 makeBookkeeping:({source,pending,revision,evidence})=>({actorId,source,sourceRevision:pending.request.sourceRevision,attemptId:source+':'+revision,expectedRevision:revision,evidence})});
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit('mob:adopt-legacy-roster','adopt');await commit('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy));
 const s=await snap();observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10,1,0],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(OWNED_SOURCE,'bond','initial',JSON.stringify(observed));const prior=state(await snap());
 port=await makePort();const ai=new BehaviorController(engine,world),combat=new MobCombat(engine,world,ai);
 const target={id:actorId,height:1.72,position:[0,1,0],get health(){return port.project()?.health??0;},get alive(){return this.health>0;},settleDamage(e){submissions++;actualPromise=port.settleDamage(e).then(a=>{ack=a;return a;});return actualPromise;}};
 // Actual original AI attack, not a synthetic callback. Stop the frame loop
 // once the original asynchronous combat token invokes the reserved owner.
 for(let i=0;i<180&&!actualPromise;i++){combat.advance(1/30,target);await Promise.resolve();}
 eq(!!actualPromise,true);eq(submissions,1);let pendingDenied=false;try{combat.privateCheckpoint();}catch{pendingDenied=true;}eq(pendingDenied,true);
 await actualPromise;for(let i=0;i<10;i++)await Promise.resolve();
 eq(ack.status,'unresolved');eq(ack.playEffect,false);eq(actionCommits,1);eq(lost,1);eq(clearDrops,1);eq(requestCount,1);
 const lostSnapshot=await snap(),damaged=state(lostSnapshot);eq(damaged.health.health,93);eq(damaged.healthPending.kind,'damage');eq(damaged.ownedContinuity,prior.ownedContinuity);eq(damaged.roster,prior.roster);eq(combat.events.some(e=>e.type==='damage'),false);
 port.retire();await w.close();w=await open();blockClear=false;port=await makePort();eq(port.pending,true);eq((await snap()).raw,lostSnapshot.raw);
 const recovered=await port.recover();eq(recovered.status,'committed');eq(recovered.playEffect,false);eq(port.project().health,93);eq(port.pending,false);eq(actionCommits,1);eq(requestCount,1);eq(submissions,1);
 const final=await snap();eq(final.revision,lostSnapshot.revision+1);eq(state(final).healthPending,null);eq(state(final).health,damaged.health);eq(state(final).ownedContinuity,prior.ownedContinuity);
 const reread=await port.recover();eq(reread.status,'unresolved');eq((await snap()).raw,final.raw);
 return {assertions:n,actualAsyncAttacks:submissions,actionCommits,lost,clearDrops,recoveredWithoutEffect:true,pendingCheckpointDenied:true,revision:final.revision};
 }finally{port?.retire();await w?.close();engine.dispose();}
}
