import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-continuity.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
import {MobCombat} from '../src/age-of-integration/continuity-combat.mjs';
import {CompanionManager} from '../src/age-of-integration/continuity-companion.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s61-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='4d0ba8c79e2408235d482f02cec7c79592ab842e',species=['skeleton'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:p=>({hazard:false,biome:p[0]>8?'meadow':'cave',light:p[0]>8?.8:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,61),horse=seed.spawn('horse',[10,1,0]),other=seed.spawn('horse',[11,1,0]),pet=seed.spawn('glownewt',[10,1,1]),skeleton=seed.spawn('skeleton',[0,1,0]);
 const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:128,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,allowRider=true,allow=true,writer=true,w,rev=0,seq=0,activeMs=1000,restores=0,flights=0,damage=0,steps=0,flightRestart=false,actions=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>writer,verifyAllWriters:()=>writer,
 routes:[{source:'fixture:forge',plan:(q,r)=>({claim:'forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ownedContinuity:null}),outcome:'{}'})},{source:'fixture:health',plan:(q,r)=>({claim:'health-forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),health:{...JSON.parse(r).health,health:1}}),outcome:'{}'})}],
 health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>allow,authorizeOwnedBootstrap:()=>true,verifyMount:v=>allowRider&&v.owner===actorId&&v.id===horse});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snapshot=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;};
 const state=x=>JSON.parse(JSON.parse(x.raw).state);
 const q=(source,attemptId,sourceRevision='initial',evidence='')=>({actorId,source,attemptId,sourceRevision,expectedRevision:rev,evidence});
 const commit=async r=>{const x=await w.transactions.commit(r);eq(x.ok,true);eq(x.replayed,false);rev++;return x.receipt;};
 const restore=(s,verifyMount=()=>true)=>restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount});
 async function act(action,args=[],position=[10,1,0],dt=0,expected=true){
 const prior=await snapshot(),s=state(prior),attemptId='a'+rev+'-'+action;
 observed={scope,actorId,attemptId,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:1,sequence:seq+1,position,height:1.72,activeMs,action,args,dt,regions:[]};
 const r=q(OWNED_SOURCE,attemptId,s.health.healthRevision,JSON.stringify(observed));
 if(!expected){eq((await w.transactions.commit(r)).ok,false);eq((await snapshot()).raw,prior.raw);return null;}
 const receipt=await commit(r);seq++;const out=JSON.parse(receipt.outcome),current=await snapshot(),t=state(current),d=restore(t);
 try{eq(t.ownedContinuity[1],t.simulationContinuity[1]);eq(t.ownedContinuity[1][4],seq);eq(JSON.stringify(t.ownedContinuity).includes('"entities"'),false);eq(t.protected,7);
 eq(d.engine.checkpoint(),JSON.parse(JSON.parse(t.roster).payload).engine);eq(d.companions.checkpoint(),JSON.parse(JSON.parse(t.roster).payload).companions);eq(d.animals.checkpoint(),JSON.parse(JSON.parse(t.roster).payload).tamed);
 restores++;if(action==='frame'){steps+=out.steps;if(d.combat.projectiles.length){flights++;if(!flightRestart){const p=d.combat.privateCheckpoint();await w.close();w=await open();eq((await snapshot()).raw,current.raw);const f=restore(state(await snapshot()));try{eq(f.combat.privateCheckpoint(),p);}finally{f.engine.dispose();}flightRestart=true;}}}
 else actions++;
 if(out.health){damage++;eq(t.health.health,out.health.healthAfter);eq(t.health.healthRevision,'health:'+rev);eq(out.health.healthBefore,s.health.health);eq(t.health.cooldownUntilMs,activeMs+700);}
 else eq(t.health,s.health);
 eq((await w.transactions.recover(r)).replayed,true);eq((await snapshot()).raw,current.raw);return {out,t};
 }finally{d.engine.dispose();}
 }
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 await act('tame',[horse]);allowRider=false;await act('mount',[horse],[10,1,0],0,false);allowRider=true;const mounted=await act('mount',[horse]);let refused=false;try{const d=restore(mounted.t,()=>false);d.engine.dispose();}catch{refused=true;}eq(refused,true);
 await act('steer',[.3,.7,true]);await act('dismount');const bred=await act('breed',[horse,other]);eq(typeof bred.out.result,'string');await act('breed',[horse,other],[10,1,0],0,false);
 await act('bond',[pet]);await act('order',[pet,'stay']);
 const before=await snapshot();await w.close();w=await open();eq((await snapshot()).raw,before.raw);
 // Real ranged combat at a new authorized player position, not synthetic bolts.
 for(let i=0;i<80&&damage<2;i++){activeMs+=100;await act('frame',[],[4,1,0],.1);}
 eq(flights>0,true);eq(flightRestart,true);eq(damage>=1,true);eq(steps>0,true);
 const final=await snapshot();eq((await w.transactions.commit(q('fixture:forge','forge'))).ok,false);eq((await w.transactions.commit(q('fixture:health','forge-health'))).ok,false);eq((await snapshot()).raw,final.raw);
 // Original positive defensive cooldown, real hit, no artificial damage.
 const e=new MobEngine(world,91),p=e.spawn('glownewt',[10,1,1]),enemy=e.spawn('goblin',[10,1,1.6]),ai=new BehaviorController(e,world),combat=new MobCombat(e,world,ai),c=new CompanionManager(e,world,combat),owner={id:actorId,position:[10,1,0],height:1.72,alive:true};
 eq(c.befriend(p,owner),true);const hp=e.get(enemy).health;c.directive(e.get(p),owner,enemy);eq(e.get(enemy).health,hp-2);eq(c.checkpoint().slots[0].defendDelay,3);const cp=c.privateCheckpoint(),cr=CompanionManager.fromPrivateCheckpoint(e,world,combat,cp,v=>v===JSON.stringify(cp));cr.directive(e.get(p),owner,enemy);eq(e.get(enemy).health,hp-2);eq(cr.privateCheckpoint(),cp);e.dispose();
 return {assertions:n,actions,steps,flights,damage,restores,flightRestart,revision:rev,sidecarBytes:JSON.stringify(state(final).ownedContinuity).length,simulationBytes:JSON.stringify(state(final).simulationContinuity).length,rosterBytes:state(final).roster.length,positiveDefendCooldown:3};
 }finally{await w?.close();}
}
