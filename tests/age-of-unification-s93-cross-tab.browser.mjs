import {createLiveMobSession,mobSaveKey} from '../src/mobs/live-game.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {retireOriginalMobWriter} from '../src/age-of-integration/original-mob-writer-retirement.mjs';
import {openExclusiveGameplayWorld,gameplayWriterLockName} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
let legacy,retired,w,key,scope,seed,events=[],n=0,actualChecks=0;
const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,2000));};
const session=seed=>createLiveMobSession({world:{seed,get:(x,y,z)=>y<1?BLOCK.STONE:BLOCK.AIR},seed,storage:localStorage,resident:()=>true,biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),playerAt:()=>[10.5,1,.5],sourceRevision:()=>1,allowWrites:()=>true});
const ports=()=>({base:{scope,initialState:JSON.stringify({healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7,ordinary:0}),readContext:()=>({...scope,actorId:'player',mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:retired.verifyAllWriters,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:JSON.parse(r).ordinary+1}),outcome:'{}'})}],health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:(a,b,q)=>q?.source==='fixture:ordinary',route:()=>null,headroom:()=>false},divinity:{authorize:()=>false,headroom:()=>false,owner:{}}});
const request=(revision)=>({actorId:'player',source:'fixture:ordinary',attemptId:'step-'+revision,sourceRevision:'initial',expectedRevision:revision,evidence:''});
export async function begin(){
 seed=930179;key=mobSaveKey(seed);scope={worldId:'s93-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'};eq(localStorage.getItem(key),null);
 legacy=session(seed);eq(legacy.save(),true);const first=localStorage.getItem(key);eq(typeof legacy.engine.spawn('glownewt',[10.5,1,1.5]),'string');
 retired=retireOriginalMobWriter({session:legacy,storage:localStorage,scope,seed,authorizeFlush:f=>f.primary===first,verifyOtherWriters:f=>{actualChecks++;return f.scope.worldId===scope.worldId;}});
 eq(legacy.status().enabled,false);eq(legacy.save(),false);const facts=retired.facts();eq(facts.backup,first);
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);const r=await w.transactions.commit(request(0));if(!r.ok)throw Error('setup commit '+JSON.stringify(r));eq(r.ok,true);const snap=await w.transactions.snapshot();eq(snap.revision,1);
 addEventListener('storage',e=>{if(e.key===key||e.key===key+'.backup')events.push({key:e.key,old:e.oldValue,new:e.newValue});});
 return {scope,seed,key,primary:facts.primary,backup:facts.backup,raw:snap.raw,lock:gameplayWriterLockName(scope),assertions:n};
}
export async function compete(f){
 scope=f.scope;let acquired=null;await navigator.locks.request(f.lock,{mode:'exclusive',ifAvailable:true},lock=>{acquired=!!lock;});eq(acquired,false);
 const before=localStorage.getItem(f.key);eq(before,f.primary);
 const competing=session(f.seed);try{eq(competing.status().enabled,true);eq(typeof competing.engine.spawn('goblin',[14.5,1,.5]),'string');eq(competing.save(),true);const after=localStorage.getItem(f.key);eq(after!==before,true);eq(localStorage.getItem(f.key+'.backup'),before);return {assertions:n,primary:after,backup:before,lockDenied:true};}finally{competing.dispose();}
}
async function rawRead(){
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction(GAMEPLAY_STORE,'readonly').objectStore(GAMEPLAY_STORE).get(JSON.stringify([scope.worldId,scope.profileId,scope.generation]));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}
}
export async function verify(f,other){
 eq(localStorage.getItem(key),other.primary);eq(localStorage.getItem(key+'.backup'),other.backup);eq(events.some(e=>e.key===key&&e.old===f.primary&&e.new===other.primary),true);
 eq(retired.isCurrent(),false);eq(w.isCurrent(),false);eq((await w.transactions.commit(request(1))).reason,'owner-lease');eq((await w.transactions.snapshot()).reason,'owner-lease');await w.close();eq(await rawRead(),f.raw);
 // Restoring exact bytes does not reactivate a revoked local witness.
 localStorage.setItem(key,f.primary);localStorage.setItem(key+'.backup',f.backup);eq(retired.isCurrent(),false);eq(legacy.save(),false);
 let denied=false;try{await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});}catch{denied=true;}eq(denied,true);
 let available=false;await navigator.locks.request(f.lock,{mode:'exclusive',ifAvailable:true},lock=>{available=!!lock;});eq(available,true);
 eq(await rawRead(),f.raw);const result={assertions:n,storageEvents:events.length,actualChecks,canonicalRevision:JSON.parse(f.raw).revision,canonicalBytesUnchanged:true,otherTabLegacyMutation:true,cooperativeLockDenied:true,revokedAfterRestore:true,productionActivation:false};retired.retire();legacy.dispose();localStorage.removeItem(key);localStorage.removeItem(key+'.backup');return result;
}
