import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveMixedIndexedWorld} from '../src/age-of-integration/exclusive-mixed-indexed-world.mjs';
import {MIXED_SOURCE,CLAIM_SOURCE} from '../src/age-of-integration/mixed-group-transition.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-mixed.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
import {createCommittedOwnedRuntime} from '../src/age-of-integration/committed-mixed-runtime.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 const scope={worldId:'s68-nonlethal-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='12c455d16a8e0a03776b934fbd952b6e0cd0b7ad',species=['goblin','skeleton'];
 const world={revision:()=>1,volume:(p,b)=>p[1]<1?'solid':b?.height===1.28&&![[10,1.6],[11.6,0]].some(([x,z])=>Math.hypot(p[0]-x,p[2]-z)<.045)?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:(a,b)=>!(Math.abs(a[1]-1.9216)<.0001&&Math.abs(b[1]-2.2384)<.0001),environment:()=>({hazard:false,biome:'cave',light:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,68),pet=seed.spawn('glownewt',[10,1,1]),pet2=seed.spawn('glownewt',[11,1,0]),goblin=seed.spawn('goblin',[10,1,1.6]),skeleton=seed.spawn('goblin',[11.6,1,0]),shooter=seed.spawn('skeleton',[6,1,0]),horse=seed.spawn('horse',[10,1,0]);
 seed.damage(goblin,seed.get(goblin).health-2);seed.damage(skeleton,seed.get(skeleton).health-2);seed.transition(goblin,'active');seed.transition(skeleton,'active');eq([seed.get(goblin).health,seed.get(skeleton).health],[2,2]);
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:22,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let seq=2,ms=0,w,rt,rev=0,observed,permitGroup=true,allowSecond=true,aborts=0,lost=0,attack=new Map(),groupChecks=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:q=>attack.get(q.attemptId),verifyAttack:(e,q)=>q.attemptId!=='kill-2'||allowSecond,verifyNatural:m=>[goblin,skeleton].includes(m.id),readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory,replaceInventory,verifyTerminal:v=>v.amount===2&&((v.sourceId===pet&&v.deathId===goblin)||(allowSecond&&v.sourceId===pet2&&v.deathId===skeleton)),readBatch:()=>null,verifyBatch:()=>false});
 };
 const open=()=>openExclusiveMixedIndexedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10,1,0],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond','initial',JSON.stringify(observed)));
 observed={...observed,attemptId:'bond2',sequence:2,args:[pet2]};await commit(q(OWNED_SOURCE,'bond2','initial',JSON.stringify(observed)));
 const act=async(action,args,dt=0,position=[10,1,0])=>{if(dt)ms+=Math.round(dt*1000);observed={scope,actorId,attemptId:'frame-'+rev,sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:++seq,position,height:1.72,activeMs:ms,action,args,dt,regions:[]};return commit(q(OWNED_SOURCE,observed.attemptId,'initial',JSON.stringify(observed)));};
 await act('order',[pet,'stay']);await act('order',[pet2,'stay']);await act('tame',[horse]);await act('mount',[horse]);
 let shot=null;
 for(let k=0;k<35;k++){await act('frame',[],.1);const s=state(await snap());eq(s.health.health,100);const p=s.ownedContinuity[4][6].find(x=>x.source===shooter);if(p&&p.position[0]>=8.7&&p.position[0]<9.8){shot=p;break;}}
 eq(!!shot,true);
 await act('order',[pet,'follow']);await act('order',[pet2,'follow']);
 // This distinct nonlethal cohort converts without padding; all receipts are actual setup or gameplay.
 const original=await snap(),old=state(original),baseRevision=rev;await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);
 const p=old.ownedContinuity[4][6].find(x=>x.id===shot.id);eq(!!p,true);
 const target=[p.position[0]+p.velocity[0]/30,p.position[1]+p.velocity[1]/30-1.72*.72,p.position[2]+p.velocity[2]/30];
 observed={scope,actorId,attemptId:'mixed-frame',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:seq+1,position:target,height:1.72,activeMs:ms+100,action:'frame',args:[],dt:.034,regions:[]};
 const request=q(MIXED_SOURCE,'mixed-frame','initial',JSON.stringify(observed));
 const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl2');if(!gl)throw Error('WebGL2 unavailable');
 let authority={},proof=0;
 rt=createCommittedOwnedRuntime({world:w,terrain:world,gl,scope,sourceCommit,species,actorId,verifyRetiredWriters:()=>true,verifyCommittedRevision:()=>false,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyRequest:()=>{proof++;return authority;}});
 const initialBudget=await rt.budget();eq(initialBudget.used,seq);eq(initialBudget.remainingByCount,1);eq(initialBudget.canAttemptMixedGroup,true);eq(initialBudget.maximumQuietSeconds,6);
 eq((await rt.commit(request)).reason,'authority');eq(proof,1);eq((await snap()).raw,original.raw);
 authority=true;const result=await rt.commit(request);if(!result.ok)throw Error('runtime mixed '+JSON.stringify(result));eq(result.replayed,false);eq(proof,2);
 rev+=3;seq++;const final=await snap(),s=state(final),out=JSON.parse(result.receipts[0].outcome);
 eq(result.receipts.map(x=>x.claim),['loot:'+goblin,'loot:'+skeleton,'mob:owned-continuity:'+seq]);eq(out.health.healthBefore,100);eq(out.health.healthAfter,95);eq(out.health.down,false);eq(s.health.health,95);eq(s.health.healthRevision,'health:'+String(baseRevision+1));eq(s.inventory.revision,2);eq(s.ownedContinuity[1][4],seq);eq(s.ownedContinuity[3][2].length,1);eq(s.ownedContinuity[4][3].health,95);eq(out.steps,1);
 const exhausted=await rt.budget();eq(exhausted.used,initialBudget.used+1);eq(exhausted.remainingByCount,0);eq(exhausted.canAttempt,false);eq(exhausted.canAttemptMixedGroup,false);eq(exhausted.finite,true);eq(exhausted.maximumQuietSeconds,0);
 const next={...observed,attemptId:'exhausted',sequence:seq+1,sourceRevision:s.health.healthRevision,activeMs:ms+200};
 const nextRequest=q(OWNED_SOURCE,next.attemptId,next.sourceRevision,JSON.stringify(next));
 eq((await rt.commit(nextRequest)).reason,'budget-or-pending');eq(proof,2);eq((await snap()).raw,final.raw);
 authority=false;const recovered=await rt.recover(request);eq(recovered.ok,true);eq(recovered.replayed,true);eq(recovered.receipts,result.receipts);eq((await rt.commit(request)).receipts,result.receipts);eq(proof,2);eq((await snap()).raw,final.raw);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 try{eq(d.engine.get(goblin),undefined);eq(d.engine.get(skeleton),undefined);eq(d.target.health,95);eq(d.combat.events.filter(e=>e.type==='damage').map(e=>[e.source,e.target,e.amount]),[[pet,goblin,2],[pet2,skeleton,2],[shooter,actorId,5]]);}finally{d.engine.dispose();}
 await rt.close();eq(rt.stats().disposed,true);
 return {assertions:n,actualCompanionDefeats:2,actualNonlethalHealth:95,distinctClaims:3,actualFixedSteps:out.steps,mountPreserved:true,usedBefore:initialBudget.used,usedAfter:exhausted.used,receiptDelta:3,exhaustedPreflight:true,revision:rev,sequence:seq};
 }finally{await rt?.close();await w?.close();}
}
