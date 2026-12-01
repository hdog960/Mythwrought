import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveTerrainRebaseWorld} from '../src/age-of-integration/exclusive-terrain-rebase-world.mjs';
import {MIXED_SOURCE,CLAIM_SOURCE} from '../src/age-of-integration/mixed-group-transition.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-mixed.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
import {createOwnedTerrainRebaseAuthority,rebindOwnedTerrainState} from '../src/age-of-integration/owned-terrain-rebase-authority.mjs';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {readOwnedArchiveBudget} from '../src/age-of-integration/owned-mixed-batch-settlement.mjs';
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 let scope={worldId:'s74-epoch-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='52be4afbee88805b6ef2ea8e31c06c0f0325276b',species=['goblin','skeleton'];
 const terrain=new VoxelWorld(179);
 for(let x=0;x<=18;x++)for(let z=-4;z<=4;z++){terrain.set(x,13,z,BLOCK.STONE);for(let y=14;y<=18;y++)terrain.set(x,y,z,BLOCK.AIR);}
 const epoch=createMobSourceRevision(terrain),terrainBytes=JSON.stringify(terrain.save()),world=createWorldQuery(terrain,{resident:()=>true,revision:epoch,observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const seed=new MobEngine(world,73),pet=seed.spawn('glownewt',[10,14,1]),horse=seed.spawn('horse',[10,14,0]),shooter=seed.spawn('goblin',[4,14,0]),pet2=null,goblin=null,skeleton=null;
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
 const previousTerrain=VoxelWorld.restore(JSON.parse(terrainBytes)),previousWorld=createWorldQuery(previousTerrain,{resident:()=>true,revision:createMobSourceRevision(previousTerrain),observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 eq(JSON.stringify(previousTerrain.save()),terrainBytes);eq(previousWorld.revision(),epoch());
 const authorizeCarry=createOwnedTerrainRebaseAuthority({previousTerrain,terrain,previousWorld,world,expectedTerrainBytes:terrainBytes,sourceCommit,species,isCurrent:()=>true,verifyTerrain:f=>terrainProof===true&&f.terrainBytes===terrainBytes,verifyTopology:()=>topology,verifyMount:v=>mountProof===true&&v.owner===actorId&&v.id===horse,authorizeGeneration:f=>{carryChecks++;return carryPolicy;}});
 const open=()=>openExclusiveTerrainRebaseWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeCarry,readTargetRevision:epoch,authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=(s,sc=scope)=>restoreOwnedManagers({scope:sc,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(a,r,e,o)=>JSON.stringify(a)===JSON.stringify(sc)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 const act=async(action,args=[],dt=0)=>{if(dt)ms+=Math.round(dt*1000);const s=state(await snap());observed={scope,actorId,attemptId:'a-'+rev,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:epoch(),sequence:seq+1,position:[10,14,0],height:1.72,activeMs:ms,action,args,dt,regions:[]};const request=q(OWNED_SOURCE,observed.attemptId,observed.sourceRevision,JSON.stringify(observed));const r=await commit(request);seq++;return {request,r};};
 const budget=async()=>readOwnedArchiveBudget(await snap(),w.host,await w.transactions.archiveStatus());
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 const bond=await act('bond',[pet]);await act('order',[pet,'stay']);await act('tame',[horse]);await act('mount',[horse]);
 for(let i=0;i<8;i++)await act('frame',[],.1);
 const first=await snap(),old=state(first),oldScope={...scope},oldEpoch=epoch(),nav=old.simulationContinuity[3][1];eq(nav.worldRevision,oldEpoch);eq(nav.paths.length>0,true);
 await w.close();w=await open();eq((await w.transactions.activateArchive(first.raw)).ok,true);const before=await budget();await w.close();scope={...scope,generation:'g2'};w=await open();
 const move={previousGeneration:'g1',expectedRaw:first.raw};carryPolicy=true;eq((await w.transactions.carryGeneration(move)).reason,'lineage-capacity-or-source');
 const p=[17,15,3],material=terrain.get(...p);eq(terrain.set(...p,BLOCK.STONE),true);const editedEpoch=epoch();eq(editedEpoch>oldEpoch,true);eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');
 eq(terrain.set(...p,material),true);const newEpoch=epoch();eq(newEpoch>editedEpoch,true);eq(JSON.stringify(terrain.save()),terrainBytes);
 // Even exact restored bytes require independent literal historical terrain
 // and topology approval; the prior private checkpoint itself remains stale.
 let stale=false;try{restore(old,oldScope).engine.dispose();}catch{stale=true;}eq(stale,true);
 terrainProof={};eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');terrainProof=true;topology=false;eq((await w.transactions.carryGeneration(move)).reason,'lineage-denied');topology=true;
 const carried=await w.transactions.carryGeneration(move);eq(carried.ok,true);const migrated=await snap(),s=state(migrated);
 eq(JSON.parse(migrated.raw).receipts,JSON.parse(first.raw).receipts);eq(JSON.parse(migrated.raw).state,rebindOwnedTerrainState(JSON.parse(first.raw).state,oldScope,scope,newEpoch));eq(s.ownedContinuity[1][5],newEpoch);eq(s.simulationContinuity[3][1].worldRevision,newEpoch);eq(s.simulationContinuity[3][1].paths,nav.paths);eq(s.roster,old.roster);eq(s.health,old.health);eq((await budget()).used,before.used);eq((await budget()).remainingByCount,before.remainingByCount);eq((await w.transactions.recover(bond.request)).receipt,bond.r);
 const d=restore(s);try{eq(d.engine.checkpoint(),JSON.parse(JSON.parse(old.roster).payload).engine);eq(d.behavior.checkpoint().navigation.paths,nav.paths);eq(d.animals.privateCheckpoint().mounts.length,1);}finally{d.engine.dispose();}
 let steps=0,revalidated=0;
 for(let k=0;k<6;k++){const r=await act('frame',[],.1);steps+=JSON.parse(r.r.outcome).steps;const n=state(await snap()).simulationContinuity[3][1];revalidated=Math.max(revalidated,n.paths.filter(([,p])=>p.revision===newEpoch).length);}
 eq(steps,18);eq(revalidated>0,true);eq(JSON.stringify(terrain.save()),terrainBytes);
 const final=await snap();await w.close();w=await open();eq((await snap()).raw,final.raw);
 return {assertions:n,actualChangedEpoch:true,oldEpoch,editedEpoch,newEpoch,actualChangedGeometryDenied:true,exactTerrainBytes:true,oldPathCount:nav.paths.length,revalidatedPaths:revalidated,actualFixedSteps:steps,exactReceipts:true,quotaBefore:before.used,quotaAfterCarry:before.used,revision:rev,sequence:seq};
 }finally{await w?.close();}
}
