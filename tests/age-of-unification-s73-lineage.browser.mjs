import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveLineageIndexedWorld} from '../src/age-of-integration/exclusive-lineage-indexed-world.mjs';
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
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 let scope={worldId:'s73-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='24fe6b1167af3f8f63d1ef15feca097d9b5e97b6',species=['goblin','skeleton'];
 const terrain=new VoxelWorld(179);
 for(let x=0;x<=18;x++)for(let z=-4;z<=4;z++){terrain.set(x,13,z,BLOCK.STONE);for(let y=14;y<=18;y++)terrain.set(x,y,z,BLOCK.AIR);}
 const epoch=createMobSourceRevision(terrain),terrainBytes=JSON.stringify(terrain.save()),world=createWorldQuery(terrain,{resident:()=>true,revision:epoch,observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const seed=new MobEngine(world,73),pet=seed.spawn('glownewt',[10,14,1]),horse=seed.spawn('horse',[10,14,0]),shooter=seed.spawn('skeleton',[4,14,0]),pet2=null,goblin=null,skeleton=null;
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
 const open=()=>openExclusiveLineageIndexedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeCarry,authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=(s,sc=scope)=>restoreOwnedManagers({scope:sc,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(a,r,e,o)=>JSON.stringify(a)===JSON.stringify(sc)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 const act=async(action,args=[],dt=0)=>{if(dt)ms+=Math.round(dt*1000);const s=state(await snap());observed={scope,actorId,attemptId:'a-'+rev,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:epoch(),sequence:seq+1,position:[10,14,0],height:1.72,activeMs:ms,action,args,dt,regions:[]};const request=q(OWNED_SOURCE,observed.attemptId,observed.sourceRevision,JSON.stringify(observed));const r=await commit(request);seq++;return {request,r};};
 const budget=async()=>readOwnedArchiveBudget(await snap(),w.host,await w.transactions.archiveStatus());
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 const bond=await act('bond',[pet]);await act('order',[pet,'stay']);await act('tame',[horse]);await act('mount',[horse]);
 let active=null;
 for(let i=0;i<30;i++){await act('frame',[],.1);const s=state(await snap());if(s.ownedContinuity[4][6].length){active=s;break;}}
 eq(!!active,true);eq(active.ownedContinuity[3][2].length,1);
 while(rev<33)await commit(q('fixture:ordinary','pad-'+rev));
 const original=await snap(),old=state(original),oldScope={...scope};await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);
 const beforeBudget=await budget(),beforeStatus=await w.transactions.archiveStatus();eq(beforeStatus.segments>0,true);eq(beforeBudget.used,seq);
 const d=restore(old);let privateFacts;try{privateFacts=[d.engine.privateCheckpoint(),d.ecology.checkpoint(),d.behavior.checkpoint(),d.companions.privateCheckpoint(),d.animals.privateCheckpoint(),d.combat.privateCheckpoint()];}finally{d.engine.dispose();}
 await w.close();scope={...scope,generation:'g2'};w=await open();
 const move={previousGeneration:'g1',expectedRaw:original.raw};
 eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');carryPolicy=true;topology={};eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');topology=true;
 terrainProof=false;eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');terrainProof=true;mountProof=false;eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');mountProof=true;
 eq((await w.transactions.carryGeneration({...move,expectedRaw:original.raw+' '})).reason,'lineage-cas');
 const add=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(...args){const r=add.apply(this,args);if(this.name===GAMEPLAY_STORE){aborts++;this.transaction.abort();}return r;};
 try{let failed=false;try{await w.transactions.carryGeneration(move);}catch{failed=true;}eq(failed,true);}finally{IDBObjectStore.prototype.add=add;}
 eq(aborts,1);await w.close();scope=oldScope;w=await open();eq((await snap()).raw,original.raw);await w.close();scope={...oldScope,generation:'g2'};w=await open();
 const migrated=await w.transactions.carryGeneration(move);eq(migrated.ok,true);eq(migrated.revision,rev);const carried=await snap(),s=state(carried);
 eq(JSON.parse(carried.raw).receipts,JSON.parse(original.raw).receipts);eq(JSON.parse(carried.raw).state,rebindOwnedState(JSON.parse(original.raw).state,oldScope,scope));eq(s.roster,old.roster);eq(s.simulationPolicy,old.simulationPolicy);eq(s.ownedContinuity[1][4],seq);
 const afterBudget=await budget();eq(afterBudget.used,beforeBudget.used);eq(afterBudget.remainingByCount,beforeBudget.remainingByCount);eq((await w.transactions.recover(bond.request)).receipt,bond.r);
 const restored=restore(s);try{eq([restored.engine.privateCheckpoint(),restored.ecology.checkpoint(),restored.behavior.checkpoint(),restored.companions.privateCheckpoint(),restored.animals.privateCheckpoint(),restored.combat.privateCheckpoint()],privateFacts);}finally{restored.engine.dispose();}
 eq((await w.transactions.carryGeneration(move)).reason,'lineage-conflict');
 // Recover a committed pre-migration operation exactly, then actual new
 // simulation with the inherited in-flight projectile and mounted animal.
 const priorHealth=s.health.health;let damage=false,steps=0;
 for(let i=0;i<16&&!damage;i++){const r=await act('frame',[],.1),o=JSON.parse(r.r.outcome);steps+=o.steps;damage=state(await snap()).health.health<priorHealth;}
 eq(damage,true);eq(state(await snap()).ownedContinuity[3][2].length,1);eq((await budget()).used,seq);
 const final=await snap(),newScope={...scope};await w.close();scope=oldScope;w=await open();eq((await w.transactions.snapshot()).reason,'lineage-inactive');await w.close();
 scope=newScope;w=await open();eq((await snap()).raw,final.raw);eq((await w.transactions.recover(bond.request)).receipt,bond.r);
 // An actual source edit invalidates the migrated private checkpoint.
 const p=[17,15,3],prior=terrain.get(...p);terrain.set(...p,BLOCK.STONE);let denied=false;try{restore(state(final));}catch{denied=true;}eq(denied,true);terrain.set(...p,prior);eq(JSON.stringify(terrain.save()),terrainBytes);
 return {assertions:n,actualGenerationCarry:true,actualAborts:aborts,oldWriterDenied:true,exactPrivateState:true,exactReceiptHistory:true,activeProjectileCarried:true,mountCarried:true,damageAfterCarry:priorHealth-state(final).health.health,stepsAfterCarry:steps,quotaBefore:beforeBudget.used,quotaAfterCarry:afterBudget.used,segmentsBefore:beforeStatus.segments,representedBefore:beforeStatus.storedChars,representedAfter:migrated.storedChars,carryChecks,revision:rev,sequence:seq};
 }finally{await w?.close();}
}
