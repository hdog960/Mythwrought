import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-batched.mjs';
import {readOwnedBatchBudget,settleOwnedBatch} from '../src/age-of-integration/owned-batch-settlement.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s64-semantic-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='655fc8ba42ceb36de8ea65c734a3727b75276c52',species=['goblin'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'cave',light:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,64),pet=seed.spawn('glownewt',[10,1,1]),goblin=seed.spawn('goblin',[10,1,1.6]);seed.damage(goblin,29);seed.transition(goblin,'active');
 const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:2,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,batch,w,rev=0,allow=true,submissions=0,aborts=0,lost=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:noop',plan:()=>null}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:()=>false,verifyExternalMount:()=>false,readInventory,replaceInventory,verifyTerminal:v=>v.sourceId===pet&&v.deathId===goblin&&v.amount===2,readBatch:()=>batch,verifyBatch:()=>allow});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error(JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const make=(attemptId,frames,startSequence=2)=>({scope,actorId,attemptId,sourceRevision:'initial',sourceCommit,worldRevision:1,startSequence,height:1.72,frames});
 const row=(activeMs,dt)=>[[10,1,0],activeMs,dt,[]];
 const call=(request,opts={})=>settleOwnedBatch({transactions:{snapshot:()=>w.transactions.snapshot(),commit:async req=>{submissions++;const r=await w.transactions.commit(req);if(opts.lose&&r.ok&&!r.replayed){lost++;throw Error('acknowledgment lost');}return r;}},host:w.host,request,isCurrent:()=>w.isCurrent(),verifyRequest:()=>opts.witness??true,recoveryOnly:opts.recoveryOnly??false});
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10,1,0],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond',JSON.stringify(observed)));
 const before=await snap(),budget=readOwnedBatchBudget(before,w.host);eq(budget.remainingByCount,1);eq(budget.canAttempt,true);eq(budget.used,1);
 batch=make('terminal-early',[row(34,.034),row(44,.01)]);let denied=await call(q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch)));
 eq(denied.status,'denied');eq(denied.consumed,0);eq((await snap()).raw,before.raw);eq(submissions,1);
 batch=make('terminal-last',[row(10,.01),row(34,.024)]);const request=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch));
 denied=await call(request,{witness:{}});eq(denied.status,'denied');eq(submissions,1);
 // Actual strict IndexedDB transaction abort at the write boundary.
 const put=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(...args){const result=put.apply(this,args);if(this.name==='profiles'&&typeof args[0]==='string'&&args[0].includes('owned-frame-batch')){aborts++;this.transaction.abort();}return result;};
 try{const result=await call(request);eq(result.status,'unresolved');eq(result.consumed,0);}finally{IDBObjectStore.prototype.put=put;}
 eq(aborts,1);eq((await snap()).raw,before.raw);eq(submissions,2);
 // Explicit identical retry only after proving that the abort left no change.
 const result=await call(request,{lose:true});rev++;eq(result.status,'committed');eq(result.consumed,2);eq(result.fresh,false);eq(result.playEffect,false);eq(lost,1);eq(submissions,3);
 const receipt=result.receipt,out=JSON.parse(receipt.outcome),final=await snap(),s=state(final);eq(receipt.claim,'loot:'+goblin);eq(out.reward.deathId,goblin);eq(out.frames,2);eq(out.steps,1);eq(s.inventory.revision,1);eq(s.ownedContinuity[1][4],3);
 for(const k of known)eq(s.inventory.stock[k],out.reward.awards.find(a=>a.itemId===k)?.quantity??0);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 try{eq(d.engine.get(goblin),undefined);eq(d.companions.checkpoint().slots[0].defendDelay,3);}finally{d.engine.dispose();}
 eq(readOwnedBatchBudget(final,w.host).remainingByCount,0);await w.close();w=await open();eq((await snap()).raw,final.raw);
 const recovered=await call(request,{recoveryOnly:true});eq(recovered.status,'committed');eq(recovered.receipt,receipt);eq(recovered.fresh,false);eq(recovered.playEffect,false);eq(submissions,3);
 const replay=await call(request);eq(replay.status,'committed');eq(replay.receipt,receipt);eq(submissions,3);
 batch=make('budget-denied',[row(44,.01),row(54,.01)],4);const next=await call(q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch)));eq(next.status,'denied');eq(next.reason,'budget-or-pending');eq(submissions,3);eq((await snap()).raw,final.raw);
 return {assertions:n,earlyTerminalDenied:true,terminalRewards:1,actualAborts:aborts,lostAcks:lost,submissionCalls:submissions,receiptRecovered:true,budgetPreflightDenied:true,revision:rev};
 }finally{await w?.close();}
}
