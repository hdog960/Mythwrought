import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-batched.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,2200));};
 const scope={worldId:'s64-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='655fc8ba42ceb36de8ea65c734a3727b75276c52',species=['goblin'];
 let terrain=1,allowed=true,observed,batch,w,rev=0,seq=0,ms=0,frames=0,steps=0,restores=0,commits=0,maxBytes=0;
 const world={revision:()=>terrain,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,64),horse=seed.spawn('horse',[10,1,0]),pet=seed.spawn('glownewt',[10,1,1]);
 const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:()=>false,verifyExternalMount:()=>false,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>allowed});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);maxBytes=Math.max(maxBytes,x.raw.length);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+request.source+' '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=s=>restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 async function inspect(){const s=state(await snap()),d=restore(s);try{eq(d.engine.checkpoint(),JSON.parse(JSON.parse(s.roster).payload).engine);eq(s.ownedContinuity[1],s.simulationContinuity[1]);eq(s.ownedContinuity[1][4],seq);eq(s.protected,7);eq(s.health.health,100);eq(d.companions.slots()[0].id,pet);restores++;return {s,c:d.companions.privateCheckpoint(),a:d.animals.privateCheckpoint(),b:d.combat.privateCheckpoint()};}finally{d.engine.dispose();}}
 const make=(count,attemptId='batch-'+rev)=>({scope,actorId,attemptId,sourceRevision:'initial',sourceCommit,worldRevision:terrain,startSequence:seq+1,height:1.72,frames:Array.from({length:count},(_,i)=>[[10+Math.sin((seq+i)/20)*.1,1,0],ms+100*(i+1),.1,[]])});
 async function denied(candidate,reason){batch=candidate;const before=await snap();const result=await w.transactions.commit(q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch)));eq(result.ok,false);if(reason)eq(result.reason,reason);eq((await snap()).raw,before.raw);}
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10,1,0],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond',JSON.stringify(observed)));seq=1;await inspect();
 allowed={};await denied(make(2,'truthy'));allowed=true;
 await denied(make(61,'oversize'));let malformed=make(2,'clock');malformed.frames[1][1]+=1;await denied(malformed);
 let stale=make(2,'stale');stale.startSequence++;await denied(stale);
 const changed=make(2,'terrain');terrain=2;await denied(changed);terrain=1;
 let firstRequest,firstReceipt;
 for(let i=0;i<15;i++){
  batch=make(40);const request=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch));const receipt=await commit(request),out=JSON.parse(receipt.outcome);
  eq(out.kind,'owned-frame-batch');eq(out.firstSequence,seq+1);seq+=40;ms+=4000;frames+=40;steps+=out.steps;commits++;eq(out.lastSequence,seq);eq(out.frames,40);eq(out.steps,120);eq(out.reward,null);eq(out.health,null);eq(receipt.claim,'mob:owned-continuity:'+seq);
  const inspected=await inspect();eq(Math.abs(inspected.c.time-ms/1000)<1e-8,true);eq(Math.abs(inspected.a.time-ms/1000)<1e-8,true);eq(Math.abs(inspected.b.time-ms/1000)<1e-8,true);
  const replay=await w.transactions.recover(request);eq(replay.replayed,true);eq(replay.receipt,receipt);
  if(i===0){firstRequest=request;firstReceipt=receipt;}
  if(i===7){const before=await snap();await w.close();w=await open();eq((await snap()).raw,before.raw);await inspect();}
 }
 eq(frames,600);eq(steps,1800);eq(commits,15);
 await denied(make(2,'quota'),'commit-guard-denied');
 const before=await snap();const replay=await w.transactions.commit(firstRequest);eq(replay.replayed,true);eq(replay.receipt,firstReceipt);eq((await snap()).raw,before.raw);
 const conflict=await w.transactions.commit({...firstRequest,evidence:firstRequest.evidence+' '});eq(conflict.ok,false);eq(conflict.reason,'attempt-conflict');eq((await snap()).raw,before.raw);
 await commit(q('fixture:ordinary','reserve-headroom'));eq(state(await snap()).ordinary,'reserve-headroom');const final=await snap();eq(JSON.parse(final.raw).receipts.length,rev);eq(JSON.parse(final.raw).receipts.filter(r=>r.request.source===BATCH_SOURCE).length,15);eq(JSON.parse(final.raw).receipts[2].claim,'mob:owned-continuity:1');
 return {assertions:n,frames,steps,batchCommits:commits,restores,revision:rev,sequence:seq,maxBytes,policyMax:policy.maxCheckpoints,originalReceiptRetained:true,quotaDenied:true,unrelatedHeadroom:true};
 }finally{await w?.close();}
}
