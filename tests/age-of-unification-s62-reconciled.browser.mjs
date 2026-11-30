import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-reconciled.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
import {healthReservationEvidence,healthClearanceEvidence} from '../src/age-of-integration/health-reservation.mjs';
import {settleCanonicalHealth} from '../src/age-of-integration/health-commit-ack.mjs';
import {createSurvivalItemPlan} from '../src/age-of-integration/survival-consumption.mjs';
import {createSurvivalState,validSurvivalState} from '../src/age-of-endurance/state.mjs';
import {planConsumption} from '../src/age-of-endurance/actions.mjs';
import {starterDescriptor} from '../src/age-of-endurance/starter-consumables.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s62-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='dadf10d5e52a31e445a46694a087916eb351f64f',species=['goblin'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,62),horse=seed.spawn('horse',[10,1,0]),victim=seed.spawn('goblin',[14,1,0]),pet=seed.spawn('glownewt',[10,1,1]);
 const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const item='artifice:consumable:trail-ration',descriptor=starterDescriptor(item);
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,survival:{...createSurvivalState('s62'),food:50000},ration:{revision:'r0',units:2},protected:7});
 const policy={maxCheckpoints:32,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,attack,event,allowAttack=true,allowHealth=true,allowMount=true,writer=true,w,rev=0,seq=0,activeMs=1000,restores=0,hits=0,healthActions=0,consumption=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>attack,verifyAttack:()=>allowAttack,verifyNatural:m=>m.id===victim,readInventory:r=>JSON.parse(r).inventory,replaceInventory:(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i})});
 const hp=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>allowHealth&&event?.attemptId===q.attemptId?event:null});
 const food=createSurvivalItemPlan({scope,readState:r=>{const s=JSON.parse(r);return {survival:s.survival,inventoryRevision:s.ration.revision,units:s.ration.units};},
 resolveAttempt(q,r){const s=JSON.parse(r),action={...scope,actorId,sessionId:s.survival.sessionId,attemptId:q.attemptId,sourceId:item,sourceRevision:q.sourceRevision,expectedRevision:s.survival.revision};return {generation:scope.generation,inventoryRevision:s.ration.revision,claim:'food:'+q.attemptId,action,descriptor,host:{...action,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs,cooldownMs:0,lastCommitActiveMs:null,descriptorRevision:descriptor.revision,availableUnits:s.ration.units}};},
 planConsumption,validSurvivalState,applyItemConsumption(r,p){const s=JSON.parse(r);return JSON.stringify({...s,survival:p.nextSurvival,ration:{revision:'r'+p.nextSurvival.revision,units:s.ration.units-1}});}});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>writer,verifyAllWriters:()=>writer,
 routes:[{source:'health:event',plan:hp},{source:item,plan:food},{source:'fixture:forge',plan:(q,r)=>({claim:'forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),health:{...JSON.parse(r).health,health:1}}),outcome:'{}'})}],
 health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>allowMount&&v.owner===actorId&&v.id===horse,verifyExternalMount:v=>allowMount&&v.owner===actorId&&v.id===horse});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const q=(source,attemptId,sourceRevision='initial',evidence='',offset=0)=>({actorId,source,attemptId,sourceRevision,expectedRevision:rev+offset,evidence});
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+request.source+' '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=s=>restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>true});
 async function inspect(){const s=state(await snap()),d=restore(s);try{eq(d.engine.checkpoint(),JSON.parse(JSON.parse(s.roster).payload).engine);eq(s.ownedContinuity[1],s.simulationContinuity[1]);if(d.target)eq(d.target.health,s.health.health);restores++;return s;}finally{d.engine.dispose();}}
 async function act(action,args=[],dt=0){const s=state(await snap()),attemptId='owned'+rev;observed={scope,actorId,attemptId,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:1,sequence:seq+1,position:[10,1,0],height:1.72,activeMs,action,args,dt,regions:[]};await commit(q(OWNED_SOURCE,attemptId,s.health.healthRevision,JSON.stringify(observed)));seq++;return inspect();}
 async function hit(i){const s=await inspect(),d=restore(s);let m;try{m=d.engine.get(victim);}finally{d.engine.dispose();}const attemptId='hit'+i,lethal=m.health<=8;attack={...scope,actorId,attemptId,sourceRevision:'hit-r'+i,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(s.roster).checksum,hitId:attemptId,eye:[m.position[0]-.8,m.position[1]+m.species.body.height*.58,m.position[2]],forward:[1,0,0],worldRevision:1};const r=q(lethal?'mob:starter-lethal-hit':'mob:starter-nonlethal-hit',attemptId,attack.sourceRevision);
 const old=await snap();allowAttack=false;eq((await w.transactions.commit(r)).ok,false);allowAttack=true;eq((await snap()).raw,old.raw);
 const receipt=await commit(r),out=JSON.parse(receipt.outcome),t=await inspect();eq(out.healthBefore,m.health);eq(out.healthAfter,Math.max(0,m.health-8));eq(t.ownedContinuity,s.ownedContinuity);eq(t.health,s.health);eq((await w.transactions.recover(r)).replayed,true);if(lethal){eq(receipt.claim,'loot:'+victim);eq(t.inventory.revision,1);for(const k of known)eq(t.inventory.stock[k],out.awards.find(a=>a.itemId===k)?.quantity??0);}hits++;}
 async function health(kind,amount,drop=false){const s=state(await snap()),attemptId='health'+rev,h=s.health;activeMs+=3000;const request=q('health:event',attemptId,h.healthRevision,'owner-health',1);event={...scope,actorId,sourceId:request.source,attemptId,healthRevision:h.healthRevision,authorized:true,active:true,creative:false,claim:'claim:'+attemptId,activeMs,kind,amount,respawnApproved:true};
 const reserve=q('health:reserve','reserve'+rev,h.healthRevision,healthReservationEvidence(kind,request));await commit(reserve);
 const reserved=await snap();eq((await w.transactions.commit(q(item,'blocked','r0'))).ok,false);eq((await snap()).raw,reserved.raw);
 if(drop){await w.close();w=await open();eq((await snap()).raw,reserved.raw);const ack=await settleCanonicalHealth({transactions:w.transactions,host:w.host,request,kind,recoveryOnly:true});eq(ack.status,'unresolved');eq(ack.playEffect,false);}
 allowHealth=false;eq((await w.transactions.commit(request)).ok,false);allowHealth=true;await commit(request);const after=await inspect();
 if(drop){await w.close();w=await open();}
 const ack=await settleCanonicalHealth({transactions:w.transactions,host:w.host,request,kind,recoveryOnly:true});eq(ack.status,'committed');eq(ack.playEffect,false);eq(ack.health,after.health);eq((await w.transactions.commit(request)).replayed,true);eq((await snap()).revision,rev);
 await commit(q('health:clear','clear'+rev,h.healthRevision,healthClearanceEvidence(request)));eq((await inspect()).healthPending,null);healthActions++;return after;}
 try{w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 await act('tame',[horse]);await act('mount',[horse]);await act('bond',[pet]);await act('order',[pet,'stay']);await act('frame',[],.019);
 for(let i=1;i<=4;i++)await hit(i);
 let s=await inspect();eq(JSON.parse(JSON.parse(s.roster).payload).engine.entities.some(e=>e.id===victim),false);
 const beforeFood=await inspect();const f=q(item,'food1','r0');await commit(f);s=await inspect();eq(s.survival.food,75000);eq(s.ration.units,1);eq(s.ownedContinuity,beforeFood.ownedContinuity);eq(s.roster,beforeFood.roster);eq((await w.transactions.recover(f)).replayed,true);consumption++;
 const damaged=await health('damage',12,true);eq(damaged.health.health,88);eq(damaged.ownedContinuity[4][3].health,88);eq(damaged.ownedContinuity[3][2].length,1);
 const dead=await health('damage',100);eq(dead.health.health,0);eq(dead.ownedContinuity[4][3],null);eq(dead.ownedContinuity[3][2],[]);
 const revived=await health('revive',0,true);eq(revived.health.health,100);eq(revived.ownedContinuity[4][3],null);activeMs+=3000;await act('frame',[],.071);
 const final=await snap();eq((await w.transactions.commit(q('fixture:forge','forged'))).ok,false);eq((await snap()).raw,final.raw);eq(state(final).inventory.revision,1);eq(state(final).health.health,100);
 return {assertions:n,starterHits:hits,healthActions,consumption,restores,revision:rev,sequence:seq,rosterBytes:state(final).roster.length,sidecarBytes:JSON.stringify(state(final).ownedContinuity).length};
 }finally{await w?.close();}
}
