import {inspectExclusiveCreativeReadiness} from '../src/age-of-integration/creative-authority-readiness.mjs';
import {gameplayWriterLockName,openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {readRegisteredSnapshot} from '../src/creative-integration/registry-snapshot.mjs';
import {replayCreativeVoxelBatch} from '../src/creative-integration/creative-voxel-batch.mjs';
import {createCreativeHistory} from '../src/creative-integration/creative-history.mjs';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
export async function run(){
 let n=0,checks=0,reads=0,mode='creative',permit=true,writers=true,record=null,change=false,revision=0;
 const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
 const scope={worldId:'s97-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',lockName=gameplayWriterLockName(scope),registry=readRegisteredSnapshot();
 const facts={scope,actorId,revision,registryRevision:registry.revision,lockName};
 const options={locks:navigator.locks,scope,actorId,readContext:()=>({scope,actorId,mode,active:true,writable:true,revision}),readAuthority:()=>{reads++;return record;},verifyAuthority:()=>{checks++;if(change)revision++;return permit;},verifyAllWriters:()=>writers};
 const inspect=()=>inspectExclusiveCreativeReadiness(options);
 eq((await inspect()).reason,'owner-unverified');record={durable:true,facts};permit=false;eq((await inspect()).reason,'owner-unverified');permit=true;
 writers=false;eq((await inspect()).reason,'owner-unverified');writers=true;mode='survival';eq((await inspect()).reason,'context');mode='creative';
 await navigator.locks.request(lockName,async()=>eq((await inspect()).reason,'writer-busy'));
 change=true;eq((await inspect()).reason,'authority-changed');change=false;revision=0;
 eq((await inspect()).ok,true);eq((await inspect()).writeAuthorized,false);
 let available=false;await navigator.locks.request(lockName,{ifAvailable:true},l=>{available=!!l;});eq(available,true);
 // Detached original Creative transaction under a controlled lease, not
 // granted by the readiness witness; original physical save is sole format.
 const world=new VoxelWorld(9701),cells=[[1,120,1],[1,121,1],[2,120,1]],read=c=>({id:world.get(...c),rotation:world.rotationAt(...c)}),initial=JSON.stringify(world.save()),before=cells.map(read),after=[BLOCK.STONE,BLOCK.WOOD,BLOCK.STONE].map(id=>({id,rotation:0})),history=createCreativeHistory();
 let saves=0,writes=0,rebuilds=0,protectedCount=0,raw=initial,allowed=true;
 const apply=(entry,desired,expected)=>replayCreativeVoxelBatch({cells:entry.target,desired,expected,read,allowed:()=>allowed,write:(c,v)=>{writes++;return world.set(...c,v.id,v.rotation);},rebuild:()=>rebuilds++,save:()=>{saves++;raw=JSON.stringify(world.save());return true;},protect:()=>protectedCount++});
 await navigator.locks.request(lockName,async()=>{
  allowed=false;eq(apply({target:cells},after,before),false);eq(writes,0);eq(raw,initial);allowed=true;
  eq(apply({target:cells},after,before),true);eq(history.record({worldToken:scope.worldId,owner:'fixture:creative-voxel',target:cells,before,after}),true);
  const committed=raw;eq(cells.map(c=>{const v=VoxelWorld.restore(JSON.parse(committed));return {id:v.get(...c),rotation:v.rotationAt(...c)};}),after);
  const adapter={worldToken:scope.worldId,read:e=>e.target.map(read),apply};
  eq(history.undo(adapter).ok,true);eq(raw,initial);eq(history.redo(adapter).ok,true);eq(raw,committed);
  eq(history.undo({...adapter,worldToken:'other'}).ok,false);eq(raw,committed);
  eq((await inspect()).reason,'writer-busy');
 });
 const ports={base:{scope,initialState:JSON.stringify({healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7}),readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:()=>null}],health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>false,route:()=>null,headroom:()=>false},divinity:{authorize:()=>false,headroom:()=>false,owner:{}}};
 mode='survival';const w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports});try{eq((await w.transactions.initialize()).ok,true);const prior=await w.transactions.snapshot();mode='creative';eq((await inspect()).reason,'writer-busy');const denied=await w.transactions.commit({actorId,source:'fixture:ordinary',sourceRevision:'initial',attemptId:'creative',expectedRevision:0,evidence:''});eq(denied.reason,'context');mode='survival';eq((await w.transactions.snapshot()).raw,prior.raw);}finally{await w.close();}
 eq(protectedCount,0);eq(saves,3);eq(writes,9);eq(rebuilds,3);
 return {assertions:n,ownerReads:reads,ownerChecks:checks,registryRecords:registry.records.length,originalCreativeWrites:writes,originalSaveReadbacks:saves,undoRedo:2,cooperativeExclusion:true,canonicalCreativeDenied:true,canonicalStateUnchanged:true,actualAuthorityGranted:false,productionActivation:false};
}
