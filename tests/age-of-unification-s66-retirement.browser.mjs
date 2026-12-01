import {createLiveMobSession,mobSaveKey} from '../src/mobs/live-game.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {retireOriginalMobWriter} from '../src/age-of-integration/original-mob-writer-retirement.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveIndexedAtomicWorld} from '../src/age-of-integration/exclusive-indexed-atomic-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-batched.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 const seed=crypto.getRandomValues(new Int32Array(1))[0],key=mobSaveKey(seed),backupKey=key+'.backup',oldPrimary=localStorage.getItem(key),oldBackup=localStorage.getItem(backupKey);
 if(oldPrimary!==null||oldBackup!==null)throw Error('Unexpected existing fixture seed');
 const scope={worldId:'s66-retire-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='bf68fa6f00516da275acc8400cbfa9ea245927b8',species=['goblin'];
 let legacy,retired,w,rev=0,observed,batch,permit=false,otherWriters=true,flushes=0,seq=0;
 const voxel={seed,get:(x,y,z)=>y<1?BLOCK.STONE:BLOCK.AIR};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:8,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let world,pet;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:retired.readLegacy,verifyLegacy:retired.verifyLegacy,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:retired.verifyAllWriters,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:()=>false,verifyExternalMount:()=>false,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>true});
 };
 const open=()=>openExclusiveIndexedAtomicWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:()=>false});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 async function commit(request){const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;}
 const exactLegacy=()=>{eq(localStorage.getItem(key),retired.facts().primary);eq(localStorage.getItem(backupKey),retired.facts().backup);};
 const blockKey=JSON.stringify(['gi2-receipt-segments-v1',scope.worldId,scope.profileId,scope.generation,0]);
 async function changeBlock(mutator){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const t=db.transaction(GAMEPLAY_STORE,'readwrite',{durability:'strict'}),s=t.objectStore(GAMEPLAY_STORE),r=s.get(blockKey);let before;r.onsuccess=()=>{before=r.result;mutator(s,before);};t.oncomplete=()=>resolve(before);t.onabort=()=>reject(t.error);});}finally{db.close();}}
 try{
 legacy=createLiveMobSession({world:voxel,seed,storage:localStorage,resident:()=>true,biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),playerAt:()=>[10.5,1,0.5],sourceRevision:()=>1,allowWrites:()=>true});
 world=legacy.query;eq(legacy.save(),true);const first=localStorage.getItem(key);eq(typeof first,'string');
 pet=legacy.engine.spawn('glownewt',[10.5,1,1.5]);eq(typeof pet,'string');
 const opts={session:legacy,storage:localStorage,scope,seed,authorizeFlush:f=>{flushes++;return permit&&f.primary===first;},verifyOtherWriters:()=>otherWriters};
 let denied=false;try{retireOriginalMobWriter(opts);}catch{denied=true;}eq(denied,true);eq(legacy.status().enabled,true);eq(localStorage.getItem(key),first);
 permit=true;retired=retireOriginalMobWriter(opts);eq(retired.isCurrent(),true);eq(legacy.status().enabled,false);eq(legacy.save(),false);eq(legacy.engine.spawn('goblin',[4.5,1,.5]),null);eq(legacy.drawEntities(),[]);eq(retired.facts().backup,first);eq(JSON.parse(JSON.parse(retired.facts().primary).payload).engine.entities[0].id,pet);exactLegacy();
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));eq(state(await snap()).roster,retired.facts().primary);await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10.5,1,.5],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond',JSON.stringify(observed)));seq=1;
 while(rev<64)await commit(q('fixture:ordinary','ordinary-'+rev));const original=await snap();await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);
 const cold=await w.transactions.archiveStatus();eq(cold.segments,2);eq(cold.hydration,{blockReads:2,reused:0,decoded:2,reassembled:true});
 const warm=await w.transactions.archiveStatus();eq(warm.hydration,{blockReads:2,reused:2,decoded:0,reassembled:false});eq((await snap()).raw,original.raw);
 batch={scope,actorId,attemptId:'runtime-batch',sourceRevision:'initial',sourceCommit,worldRevision:1,startSequence:2,height:1.72,frames:Array.from({length:10},(_,i)=>[[10.5,1,.5],(i+1)*100,.1,[]])};
 const receipt=await commit(q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch)));seq+=10;eq(JSON.parse(receipt.outcome).steps,30);eq(JSON.parse(receipt.outcome).lastSequence,seq);const after=await w.transactions.archiveStatus();eq(after.hydration,{blockReads:2,reused:2,decoded:0,reassembled:true});eq(after.tail,1);
 const final=await snap(),s=state(final);eq(s.ownedContinuity[1][4],seq);eq(s.protected,7);exactLegacy();eq(legacy.save(),false);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 try{eq(d.companions.slots()[0].id,pet);eq(Math.abs(d.combat.privateCheckpoint().time-1)<1e-8,true);}finally{d.engine.dispose();}
 // Cache cannot bypass actual persisted segment deletion or corruption.
 const oldBlock=await changeBlock((store,raw)=>store.put(raw+' ',blockKey));
 eq((await w.transactions.snapshot()).reason,'archive-corrupt');eq((await w.transactions.commit(q('fixture:ordinary','corrupt'))).reason,'archive-corrupt');
 await changeBlock(store=>store.put(oldBlock,blockKey));const restored=await w.transactions.archiveStatus();eq(restored.hydration,{blockReads:2,reused:0,decoded:2,reassembled:true});eq((await snap()).raw,final.raw);
 await w.close();w=await open();const reopened=await w.transactions.archiveStatus();eq(reopened.hydration,{blockReads:2,reused:0,decoded:2,reassembled:true});eq((await snap()).raw,final.raw);eq((await w.transactions.recover(receipt.request)).receipt,receipt);
 // Any uncooperative localStorage change revokes the scoped owner, not
 // silently overwriting or trusting the historical retirement witness.
 localStorage.setItem(key,retired.facts().primary+' ');eq(retired.isCurrent(),false);eq(w.isCurrent(),false);eq((await w.transactions.snapshot()).reason,'owner-lease');eq(legacy.save(),false);
 return {assertions:n,actualOriginalWriterRetired:true,actualLocalStoragePrimaryAndBackup:true,flushChecks:flushes,canonicalFrames:10,fixedSteps:30,revision:rev,sequence:seq,segments:2,warmReconstructionAvoided:true,warmDecodedBlocks:0,changedTailDecodedBlocks:0,corruptionDenied:true,externalWriterRevoked:true,storedChars:after.storedChars};
 }finally{await w?.close();retired?.retire();legacy?.dispose();localStorage.removeItem(key);localStorage.removeItem(backupKey);}
}
