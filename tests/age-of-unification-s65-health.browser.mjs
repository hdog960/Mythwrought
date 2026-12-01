import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveSegmentedWorld} from '../src/age-of-integration/exclusive-segmented-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-batched.mjs';
import {settleOwnedBatch} from '../src/age-of-integration/owned-batch-settlement.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s65-health-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='2ad36ed30fcc83a5e610a3db0717c6792a390374',species=['skeleton'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:p=>({hazard:false,biome:p[0]>8?'meadow':'cave',light:p[0]>8?.8:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,63),horse=seed.spawn('horse',[10,1,0]),skeleton=seed.spawn('skeleton',[0,1,0]);
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:5,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,batch,w,rev=0,seq=0,submissions=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>true});
 };
 const open=()=>openExclusiveSegmentedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 async function commit(request){const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;}
 async function act(action,args){observed={scope,actorId,attemptId:'a'+rev,sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:seq+1,position:[10,1,0],height:1.72,activeMs:0,action,args,dt:0,regions:[]};await commit(q(OWNED_SOURCE,observed.attemptId,JSON.stringify(observed)));seq++;}
 const make=count=>({scope,actorId,attemptId:'health-batch-'+count,sourceRevision:'initial',sourceCommit,worldRevision:1,startSequence:seq+1,height:1.72,frames:Array.from({length:count},(_,i)=>[[4,1,0],1000+100*(i+1),.1,[]])});
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));await act('tame',[horse]);await act('mount',[horse]);
 while(rev<31)await commit(q('fixture:ordinary','ordinary-'+rev));
 const original=await snap();await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);eq((await snap()).raw,original.raw);
 // Pure owner previews choose the first actual canonical health boundary.
 // No trial frame is written; only the witnessed final span is committed.
 let count=0,expected;
 for(let i=2;i<60;i++){batch=make(i);const request=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch));const p=w.host.plan(request,JSON.parse(original.raw).state);if(p&&JSON.parse(p.outcome).health){count=i;expected=JSON.parse(p.outcome);break;}}
 eq(count>=2,true);eq(expected.health.down,true);eq(expected.health.healthBefore,5);eq(expected.health.healthAfter,0);
 batch=make(count+1);const premature=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch));eq((await w.transactions.commit(premature)).ok,false);eq((await snap()).raw,original.raw);
 batch=make(count);const request=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch));
 const settled=await settleOwnedBatch({transactions:{snapshot:()=>w.transactions.snapshot(),commit:async req=>{submissions++;const r=await w.transactions.commit(req);if(r.ok&&!r.replayed)throw Error('lost final health batch acknowledgment');return r;}},host:w.host,request,isCurrent:()=>w.isCurrent(),verifyRequest:()=>true});
 eq(settled.status,'committed');eq(settled.fresh,false);eq(settled.playEffect,false);eq(settled.consumed,count);rev++;seq+=count;
 const final=await snap(),s=state(final),out=JSON.parse(settled.receipt.outcome);eq(out,expected);eq(s.health.health,0);eq(s.health.healthRevision,'health:32');eq(s.ownedContinuity[1][4],seq);eq(s.ownedContinuity[3][2],[]);eq(s.ownedContinuity[4][3],null);eq(s.ownedContinuity[4][6],[]);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 try{eq(d.engine.checkpoint(),JSON.parse(JSON.parse(s.roster).payload).engine);eq(d.combat.projectiles.length,0);}finally{d.engine.dispose();}
 const stats=await w.transactions.archiveStatus();eq(stats.segments,1);eq(stats.tail,0);eq(stats.revision,32);
 await w.close();w=await open();eq((await snap()).raw,final.raw);const recovered=await settleOwnedBatch({transactions:w.transactions,host:w.host,request,isCurrent:()=>w.isCurrent(),verifyRequest:()=>true,recoveryOnly:true});eq(recovered.status,'committed');eq(recovered.receipt,settled.receipt);eq(recovered.playEffect,false);eq(submissions,1);eq((await snap()).raw,final.raw);
 return {assertions:n,actualBatchedFrames:count,fixedSteps:out.steps,healthDeaths:1,earlyHealthDenied:true,archivedHealthReceipt:true,actualOwnerRestart:true,lossRecovered:true,revision:rev,sequence:seq,storedChars:stats.storedChars};
 }finally{await w?.close();}
}
