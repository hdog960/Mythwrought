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
 const scope={worldId:'s94-creative-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='bf68fa6f00516da275acc8400cbfa9ea245927b8',species=['goblin','glownewt'];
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
 let permission=true;
 legacy=createLiveMobSession({world:voxel,seed,storage:localStorage,resident:()=>true,biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),playerAt:()=>[10.5,1,.5],sourceRevision:()=>1,allowWrites:()=>permission});
 world=legacy.query;eq(legacy.save(),true);const first=localStorage.getItem(key);
 permission=false;eq(legacy.spawnCreative('glownewt',[10.5,1,2.5]).ok,false);eq(localStorage.getItem(key),first);permission=true;
 eq(legacy.spawnCreative('glownewt',[10.5,1,.5]).ok,false);eq(localStorage.getItem(key),first);
 const spawned=legacy.spawnCreative('glownewt',[10.5,1,2.5]);eq(spawned.ok,true);const id=spawned.id,creativeRaw=localStorage.getItem(key);
 eq(JSON.parse(JSON.parse(creativeRaw).payload).creativeSpawnIds,[id]);eq(localStorage.getItem(backupKey),first);
 eq(legacy.spawnCreative('glownewt',[10.5,1,2.5]).ok,false);eq(localStorage.getItem(key),creativeRaw);
 retired=retireOriginalMobWriter({session:legacy,storage:localStorage,scope,seed,authorizeFlush:f=>f.primary===creativeRaw,verifyOtherWriters:()=>otherWriters});
 eq(legacy.spawnCreative('glownewt',[10.5,1,4.5]).ok,false);eq(retired.facts().primary,creativeRaw);
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);const adoption=q('mob:adopt-legacy-roster','adopt'),receipt=await commit(adoption);eq(state(await snap()).roster,creativeRaw);
 await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10.5,1,1.5],height:1.72,activeMs:0,action:'bond',args:[id],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond',JSON.stringify(observed)));
 const final=await snap(),s=state(final);eq(JSON.parse(JSON.parse(s.roster).payload).creativeSpawnIds,[id]);eq(s.protected,7);exactLegacy();await w.close();
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await snap()).raw,final.raw);eq((await w.transactions.recover(adoption)).receipt,receipt);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 try{eq(d.engine.get(id).species.id,'glownewt');eq(d.companions.slots()[0].id,id);}finally{d.engine.dispose();}
 exactLegacy();eq(legacy.save(),false);return {assertions:n,legacyCreativeSpawn:1,canonicalAdoptions:1,canonicalBond:1,creativeIdentityPreserved:true,canonicalRevision:rev,actualReopen:true,protectedWriteDenied:true,overlapDenied:true,retiredCreativeDenied:true,productionActivation:false};

 }finally{await w?.close();retired?.retire();legacy?.dispose();localStorage.removeItem(key);localStorage.removeItem(backupKey);}
}
