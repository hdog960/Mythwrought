import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveAuditedLineageWorld} from '../src/age-of-integration/exclusive-audited-lineage-world.mjs';
import {MIXED_SOURCE,CLAIM_SOURCE} from '../src/age-of-integration/mixed-group-transition.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-mixed.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
import {createOwnedGenerationAuthority,rebindOwnedState} from '../src/age-of-integration/owned-generation-authority.mjs';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {readOwnedArchiveBudget} from '../src/age-of-integration/owned-mixed-batch-settlement.mjs';
import {GAMEPLAY_STORE,GAMEPLAY_DB} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 let scope={worldId:'s73-inventory-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='24fe6b1167af3f8f63d1ef15feca097d9b5e97b6',species=['goblin','skeleton'];
 const terrain=new VoxelWorld(179);
 for(let x=0;x<=18;x++)for(let z=-4;z<=4;z++){terrain.set(x,13,z,BLOCK.STONE);for(let y=14;y<=18;y++)terrain.set(x,y,z,BLOCK.AIR);}
 const epoch=createMobSourceRevision(terrain),terrainBytes=JSON.stringify(terrain.save()),world=createWorldQuery(terrain,{resident:()=>true,revision:epoch,observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const seed=new MobEngine(world,73),pet=seed.spawn('glownewt',[10,14,1]),horse=seed.spawn('horse',[10,14,0]),shooter=horse,pet2=null,goblin=null,skeleton=null;
 eq(!!pet&&!!horse&&!!shooter,true);
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:64,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let seq=0,ms=1000,w,rt,rev=0,observed,permitGroup=true,allowSecond=true,aborts=0,lost=0,attack=new Map(),groupChecks=0,carryPolicy={},topology=true,terrainProof=true,mountProof=true,carryChecks=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:q=>attack.get(q.attemptId),verifyAttack:(e,q)=>q.attemptId!=='kill-2'||allowSecond,verifyNatural:m=>[goblin,skeleton].includes(m.id),readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>mountProof===true&&v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory,replaceInventory,verifyTerminal:v=>v.amount===2&&((v.sourceId===pet&&v.deathId===goblin)||(allowSecond&&v.sourceId===pet2&&v.deathId===skeleton)),readBatch:()=>null,verifyBatch:()=>false});
 };
 const authorizeCarry=createOwnedGenerationAuthority({world,sourceCommit,species,isCurrent:()=>true,verifyTerrain:()=>terrainProof===true&&JSON.stringify(terrain.save())===terrainBytes,verifyTopology:()=>topology,verifyMount:v=>mountProof===true&&v.owner===actorId&&v.id===horse,authorizeGeneration:f=>{carryChecks++;return carryPolicy;}});
 const open=()=>openExclusiveAuditedLineageWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeCarry,authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=(s,sc=scope)=>restoreOwnedManagers({scope:sc,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(a,r,e,o)=>JSON.stringify(a)===JSON.stringify(sc)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 const act=async(action,args=[],dt=0)=>{if(dt)ms+=Math.round(dt*1000);const s=state(await snap());observed={scope,actorId,attemptId:'a-'+rev,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:epoch(),sequence:seq+1,position:[10,14,0],height:1.72,activeMs:ms,action,args,dt,regions:[]};const request=q(OWNED_SOURCE,observed.attemptId,observed.sourceRevision,JSON.stringify(observed));const r=await commit(request);seq++;return {request,r};};
 const budget=async()=>readOwnedArchiveBudget(await snap(),w.host,await w.transactions.archiveStatus());
 const tag='gi2-receipt-segments-v1',profileKey=JSON.stringify([scope.worldId,scope.profileId]),manifestKey=g=>JSON.stringify([scope.worldId,scope.profileId,g]),blockKey=(g,i)=>JSON.stringify([tag,scope.worldId,scope.profileId,g,i]);
 // Direct inspection only inside this disposable browser fixture; production
 // runtime never bypasses the owner transaction API.
 const physical=async(kind='read',key,value)=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(GAMEPLAY_STORE,kind==='read'?'readonly':'readwrite'),store=tx.objectStore(GAMEPLAY_STORE);let out;
  if(kind==='read'){const r=store.getAllKeys();r.onsuccess=()=>{out=r.result.filter(k=>typeof k==='string'&&k.includes(scope.worldId)).sort();};}
  else if(kind==='put')store.put(value,key);else store.delete(key);
  tx.oncomplete=()=>resolve(out);tx.onabort=()=>reject(tx.error??Error('fixture abort'));
 });}finally{db.close();}};
 const expectedKeys=(g,n,marked)=>[manifestKey(g),...Array.from({length:n},(_,i)=>blockKey(g,i)),...(marked?[profileKey]:[])].sort();
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 const tamed=await act('tame',[horse]);await act('mount',[horse]);while(rev<65)await commit(q('fixture:ordinary','ordinary-'+rev));
 const first=await snap(),originScope={...scope};await w.close();w=await open();eq((await w.transactions.activateArchive(first.raw)).ok,true);
 const b0=await budget(),a0=await w.transactions.archiveStatus();eq(a0.segments,2);eq(await physical(),expectedKeys('g1',2,false));await w.close();scope={...scope,generation:'g2'};w=await open();carryPolicy=true;
 const move={previousGeneration:'g1',expectedRaw:first.raw};
 // Unexpected blocks in current, retired-looking and target generations are
 // distinct actual storage corruption cases. None may be silently ignored.
 for(const [g,i,reason] of [['g1',99,'lineage-archive-inventory'],['historical',0,'lineage-archive-inventory'],['g2',0,'lineage-target-orphan']]){
  const key=blockKey(g,i);await physical('put',key,'[]');const keys=await physical();
  eq((await w.transactions.carryGeneration(move)).reason,reason);eq(await physical(),keys);await physical('delete',key);
 }
 eq(await physical(),expectedKeys('g1',2,false));
 // Abort after source deletion was requested. Both old and new records
 // must roll back together, including the profile marker.
 const del=IDBObjectStore.prototype.delete;IDBObjectStore.prototype.delete=function(...args){const r=del.apply(this,args);if(this.name===GAMEPLAY_STORE&&args[0]===manifestKey('g1')){aborts++;this.transaction.abort();}return r;};
 try{let fail=false;try{await w.transactions.carryGeneration(move);}catch{fail=true;}eq(fail,true);}finally{IDBObjectStore.prototype.delete=del;}
 eq(aborts,1);eq(await physical(),expectedKeys('g1',2,false));
 // Successful migration, discard the acknowledgment and recover via the
 // actual successor snapshot, not an automatic second migration.
 const moved=await w.transactions.carryGeneration(move);eq(moved.ok,true);await w.close();w=await open();const second=await snap();eq(await physical(),expectedKeys('g2',2,true));eq(JSON.parse(second.raw).receipts,JSON.parse(first.raw).receipts);eq((await w.transactions.recover(tamed.request)).receipt,tamed.r);eq((await budget()).used,b0.used);eq((await budget()).remainingByCount,b0.remainingByCount);
 await w.close();scope={...scope,generation:'g3'};w=await open();const move3=await w.transactions.carryGeneration({previousGeneration:'g2',expectedRaw:second.raw});eq(move3.ok,true);const third=await snap();eq(await physical(),expectedKeys('g3',2,true));eq(JSON.parse(third.raw).receipts,JSON.parse(first.raw).receipts);eq(state(third).roster,state(first).roster);eq((await budget()).used,b0.used);eq((await budget()).remainingByCount,b0.remainingByCount);
 const currentScope={...scope};await w.close();
 for(const retired of ['g1','g2']){
  scope={...originScope,generation:retired};w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.snapshot()).reason,'lineage-inactive');eq((await w.transactions.initialize()).reason,'lineage-inactive');eq((await w.transactions.commit(tamed.request)).reason,'lineage-inactive');await w.close();
  w=await open();eq((await w.transactions.snapshot()).reason,'lineage-inactive');await w.close();
 }
 scope=currentScope;w=await open();eq((await snap()).raw,third.raw);eq(await physical(),expectedKeys('g3',2,true));
 eq((await w.transactions.recover(tamed.request)).receipt,tamed.r);eq(JSON.stringify(terrain.save()),terrainBytes);
 return {assertions:n,actualGenerationMoves:2,retiredGenerations:2,originalWriterDenials:6,orphanDenials:3,actualDeleteStageAbort:aborts,exactArchiveKeys:4,exactReceipts:rev,segments:2,quotaUsed:b0.used,representedBefore:a0.storedChars,representedAfter:move3.storedChars,revision:rev,sequence:seq};
 }finally{await w?.close();}
}
