import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveRecoverableTerrainWorld} from '../src/age-of-integration/exclusive-recoverable-terrain-world.mjs';
import {MIXED_SOURCE,CLAIM_SOURCE} from '../src/age-of-integration/mixed-group-transition.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-input.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
import {createOwnedTerrainRebaseAuthority} from '../src/age-of-integration/owned-terrain-rebase-authority.mjs';
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {readOwnedArchiveBudget} from '../src/age-of-integration/owned-mixed-batch-settlement.mjs';
import {createLiveMobSession,mobSaveKey} from '../src/mobs/live-game.mjs';
import {retireOriginalMobWriter} from '../src/age-of-integration/original-mob-writer-retirement.mjs';
import {mountCommittedInputRuntime} from '../src/age-of-integration/committed-input-runtime-mount.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 let scope={worldId:'s76-input-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='86467475089752f975c19d666b0a5cefc62bcd24',species=['goblin','skeleton'];
 const terrain=new VoxelWorld(179);
 for(let x=0;x<=18;x++)for(let z=-4;z<=4;z++){terrain.set(x,13,z,BLOCK.STONE);for(let y=14;y<=18;y++)terrain.set(x,y,z,BLOCK.AIR);}
 const epoch=createMobSourceRevision(terrain),terrainBytes=JSON.stringify(terrain.save()),world=createWorldQuery(terrain,{resident:()=>true,revision:epoch,observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const key=mobSaveKey(179),backupKey=key+'.backup';if(localStorage.getItem(key)!==null||localStorage.getItem(backupKey)!==null)throw Error('existing fixture');
 let outside=true,external={},legacy=createLiveMobSession({world:terrain,seed:179,storage:localStorage,resident:()=>true,biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),playerAt:()=>[10,14,0],sourceRevision:epoch,allowWrites:()=>true});
 eq(legacy.save(),true);const firstBytes=localStorage.getItem(key),pet=legacy.engine.spawn('glownewt',[10,14,1]),horse=legacy.engine.spawn('horse',[10,14,0]),shooter=horse,pet2=null,goblin=legacy.engine.spawn('goblin',[14,14,0]),skeleton=null;
 eq(!!pet&&!!horse,true);
 const retired=retireOriginalMobWriter({session:legacy,storage:localStorage,scope,seed:179,authorizeFlush:f=>f.primary===firstBytes,verifyOtherWriters:()=>outside===true});
 const roster=retired.facts().primary;eq(retired.facts().backup,firstBytes);eq(legacy.save(),false);eq(legacy.status().enabled,false);
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:12,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let seq=0,ms=1000,w,rt,rev=0,observed,permitGroup=true,allowSecond=true,aborts=0,lost=0,attack=new Map(),groupChecks=0,carryPolicy={},topology=true,terrainProof=true,mountProof=true,carryChecks=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:s=>retired.readLegacy(s),verifyLegacy:retired.verifyLegacy,readAttack:q=>JSON.parse(q.evidence),verifyAttack:(e,q)=>attackInput!==null&&attackAuthority===true&&e.hitId===attackInput.hitId&&e.attemptId===attackInput.attemptId&&JSON.stringify(e.eye)===JSON.stringify(attackInput.eye)&&JSON.stringify(e.forward)===JSON.stringify(attackInput.forward)&&e.worldRevision===epoch(),verifyNatural:m=>[goblin,skeleton].includes(m.id),readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:s=>retired.isCurrent()&&s.worldId===scope.worldId&&s.profileId===scope.profileId,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>mountProof===true&&v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory,replaceInventory,verifyTerminal:v=>v.amount===2&&((v.sourceId===pet&&v.deathId===goblin)||(allowSecond&&v.sourceId===pet2&&v.deathId===skeleton)),readBatch:()=>null,verifyBatch:()=>false});
 };
 const previousTerrain=VoxelWorld.restore(JSON.parse(terrainBytes)),previousWorld=createWorldQuery(previousTerrain,{resident:()=>true,revision:createMobSourceRevision(previousTerrain),observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const authorizeCarry=createOwnedTerrainRebaseAuthority({previousTerrain,terrain,previousWorld,world,expectedTerrainBytes:terrainBytes,sourceCommit,species,isCurrent:()=>true,verifyTerrain:()=>terrainProof===true,verifyTopology:()=>topology,verifyMount:v=>mountProof===true&&v.owner===actorId&&v.id===horse,authorizeGeneration:f=>{carryChecks++;return carryPolicy;}});
 let recoveryProof=true,recoveryChecks=0,attackInput=null,attackAuthority=true;
 const open=()=>openExclusiveRecoverableTerrainWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeCarry,readTargetRevision:epoch,authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=(s,sc=scope)=>restoreOwnedManagers({scope:sc,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(a,r,e,o)=>JSON.stringify(a)===JSON.stringify(sc)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 const act=async(action,args=[],dt=0)=>{if(dt)ms+=Math.round(dt*1000);const s=state(await snap());observed={scope,actorId,attemptId:'a-'+rev,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:epoch(),sequence:seq+1,position:[10,14,0],height:1.72,activeMs:ms,action,args,dt,regions:[]};const request=q(OWNED_SOURCE,observed.attemptId,observed.sourceRevision,JSON.stringify(observed));const r=await commit(request);seq++;return {request,r};};
 const budget=async()=>readOwnedArchiveBudget(await snap(),w.host,await w.transactions.archiveStatus());
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});eq(!!gl,true);gl.viewport(0,0,320,240);gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.04,.07,1);
 const camera={eye:[10,15,-5],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:4/3,light:[1,1,1],fog:[.03,.04,.07],time:0};
 let renderRevision=0,renderChecksum=null,allowProjection=true,requests=0,externalChecks=0;
 const mount=(carry,recoverCarry)=>mountCommittedInputRuntime({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),retirement:retired,verifyOtherWriters:f=>{externalChecks++;return external===true&&f.scope.generation===scope.generation&&f.retirement.primary===roster;},terrain:world,gl,scope,sourceCommit,species,actorId,authorizeArchive:()=>false,authorizeGroup:()=>false,authorizeCarry,carry,recoverCarry,verifyRecovery:f=>{recoveryChecks++;return recoveryProof;},verifyCommittedRevision:f=>allowProjection&&f.revision===renderRevision&&f.checksum===renderChecksum,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyRequest:()=>{requests++;return true;},verifyAttackInput:v=>attackAuthority===true&&JSON.stringify(v)===JSON.stringify(attackInput)});
 const draw=()=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const d=rt.render(camera);gl.finish();eq(gl.getError(),gl.NO_ERROR);return d;};
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 const interact=async(action,position,args=[])=>{const s=state(await snap());observed={scope,actorId,attemptId:'input-'+rev,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:epoch(),sequence:seq+1,position,height:1.72,activeMs:ms,action,args,dt:0,regions:[]};const req=q(OWNED_SOURCE,observed.attemptId,observed.sourceRevision,JSON.stringify(observed));const receipt=await commit(req);seq++;return {req,out:JSON.parse(receipt.outcome)};};
 const tame=await interact('interact',[10,14,0]);eq(tame.out.result,{id:horse,action:'tame'});
 const bond=await interact('interact',[10,14,1]);eq(bond.out.result,{id:pet,action:'bond'});
 eq((await interact('toggle-mount',[10,14,0])).out.result,{id:horse,action:'mount'});
 eq((await interact('toggle-mount',[10,14,0])).out.result,{action:'dismount'});
 eq((await interact('order-nearby',[10,14,1],['stay'])).out.result,{id:pet,action:'order',mode:'stay'});
 const prior=await snap(),s=state(prior),rawRoster=JSON.parse(JSON.parse(s.roster).payload);
 const target=rawRoster.engine.entities.find(x=>x.id===goblin);eq(!!target,true);
 const beforeInventory=s.inventory;const model=restore(s);let eye,forward;
 try{const m=model.engine.get(goblin);eye=[12,14+m.species.body.height*.58,0];forward=[1,0,0];}finally{model.engine.dispose();}
 await w.close();w=await open();eq((await w.transactions.activateArchive(prior.raw)).ok,true);await w.close();w=null;
 external=true;renderRevision=rev;renderChecksum=JSON.parse(s.roster).checksum;
 const mounted=await mount();eq(mounted.ok,true);rt=mounted.runtime;eq(draw().actors,3);
 const input=(i,dir=forward)=>({attemptId:'attack-'+i,hitId:'hit-'+i,sourceRevision:'initial',eye,forward:dir,worldRevision:epoch(),playerAlive:true});
 attackInput=input('miss',[0,0,1]);eq((await rt.attack(attackInput)).reason,'attack-denied');
 attackInput=input('noauth');attackAuthority=false;eq((await rt.attack(attackInput)).reason,'authority');attackAuthority=true;
 let health=target.health,nonlethal=0,lethal=0,receipt,lastRequest;
 for(let i=0;i<8&&health>0;i++){
  attackInput=input(i);const r=await rt.attack(attackInput);if(!r.ok)throw Error('attack '+JSON.stringify(r));rev++;receipt=r.receipt;lastRequest=r.request;
  const o=JSON.parse(receipt.outcome);eq(o.healthBefore,health);eq(o.healthAfter,Math.max(0,health-8));health=o.healthAfter;
  if(health){nonlethal++;eq(receipt.claim,'mob:hit:'+attackInput.hitId);}else{lethal++;eq(receipt.claim,'loot:'+goblin);}
  eq((await rt.recover(r.request)).receipt,receipt);eq((await rt.attack(attackInput)).reason,'hit-replayed');eq((await rt.commit(r.request)).reason,'runtime-route');
 }
 eq(lethal,1);eq(nonlethal,Math.ceil(target.health/8)-1);
 eq((await rt.budget()).used,5);await rt.close();eq(rt.stats().bytes,0);
 w=await open();const final=await snap(),f=state(final),entities=JSON.parse(JSON.parse(f.roster).payload).engine.entities;
 eq(entities.some(x=>x.id===goblin),false);eq(entities.some(x=>x.id===pet),true);eq(entities.some(x=>x.id===horse),true);eq(f.inventory.revision,beforeInventory.revision+1);eq(f.health,s.health);eq(f.ownedContinuity[1][4],seq);eq(f.ownedContinuity[2],s.ownedContinuity[2]);eq(f.ownedContinuity[3],s.ownedContinuity[3]);eq((await w.transactions.recover(lastRequest)).receipt,receipt);
 renderRevision=rev;renderChecksum=JSON.parse(f.roster).checksum;await w.close();w=null;
 const reopened=await mount();eq(reopened.ok,true);rt=reopened.runtime;eq(draw().actors,2);eq((await rt.recover(lastRequest)).receipt,receipt);
 eq(localStorage.getItem(key),roster);eq(localStorage.getItem(backupKey),firstBytes);eq(JSON.stringify(terrain.save()),terrainBytes);
 await rt.close();eq(rt.stats().bytes,0);
 return {assertions:n,originalInteractionActions:5,actualNonlethalHits:nonlethal,actualLethalHits:lethal,originalLootClaims:1,inventoryRevision:f.inventory.revision,remainingActors:entities.length,quotaUsed:5,actualRestart:true,revision:rev,sequence:seq,disposedBytes:rt.stats().bytes};
 }finally{await rt?.close();await w?.close();retired.retire();legacy.dispose();localStorage.removeItem(key);localStorage.removeItem(backupKey);}
}
