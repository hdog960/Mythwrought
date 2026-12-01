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
import {createLiveMobSession,mobSaveKey} from '../src/mobs/live-game.mjs';
import {retireOriginalMobWriter} from '../src/age-of-integration/original-mob-writer-retirement.mjs';
import {mountAuditedOwnedRuntime} from '../src/age-of-integration/audited-owned-runtime-mount.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 let scope={worldId:'s74-runtime-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='52be4afbee88805b6ef2ea8e31c06c0f0325276b',species=['goblin','skeleton'];
 const terrain=new VoxelWorld(179);
 for(let x=0;x<=18;x++)for(let z=-4;z<=4;z++){terrain.set(x,13,z,BLOCK.STONE);for(let y=14;y<=18;y++)terrain.set(x,y,z,BLOCK.AIR);}
 const epoch=createMobSourceRevision(terrain),terrainBytes=JSON.stringify(terrain.save()),world=createWorldQuery(terrain,{resident:()=>true,revision:epoch,observe:()=>({biome:'cave',light:.25,dayPhase:'night',hazard:false,climbable:false,objects:[]})});
 const key=mobSaveKey(179),backupKey=key+'.backup';if(localStorage.getItem(key)!==null||localStorage.getItem(backupKey)!==null)throw Error('existing fixture');
 let outside=true,external={},legacy=createLiveMobSession({world:terrain,seed:179,storage:localStorage,resident:()=>true,biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),playerAt:()=>[10,14,0],sourceRevision:epoch,allowWrites:()=>true});
 eq(legacy.save(),true);const firstBytes=localStorage.getItem(key),pet=legacy.engine.spawn('glownewt',[10,14,1]),horse=legacy.engine.spawn('horse',[10,14,0]),shooter=horse,pet2=null,goblin=null,skeleton=null;
 eq(!!pet&&!!horse,true);
 const retired=retireOriginalMobWriter({session:legacy,storage:localStorage,scope,seed:179,authorizeFlush:f=>f.primary===firstBytes,verifyOtherWriters:()=>outside===true});
 const roster=retired.facts().primary;eq(retired.facts().backup,firstBytes);eq(legacy.save(),false);eq(legacy.status().enabled,false);
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:6,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let seq=0,ms=1000,w,rt,rev=0,observed,permitGroup=true,allowSecond=true,aborts=0,lost=0,attack=new Map(),groupChecks=0,carryPolicy={},topology=true,terrainProof=true,mountProof=true,carryChecks=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:s=>retired.readLegacy(s),verifyLegacy:retired.verifyLegacy,readAttack:q=>attack.get(q.attemptId),verifyAttack:(e,q)=>q.attemptId!=='kill-2'||allowSecond,verifyNatural:m=>[goblin,skeleton].includes(m.id),readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:s=>retired.isCurrent()&&s.worldId===scope.worldId&&s.profileId===scope.profileId,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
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
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});eq(!!gl,true);gl.viewport(0,0,320,240);gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.04,.07,1);
 const camera={eye:[10,15,-5],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:4/3,light:[1,1,1],fog:[.03,.04,.07],time:0};
 let renderRevision=0,renderChecksum=null,allowProjection=true,requests=0,externalChecks=0;
 const mount=carry=>mountAuditedOwnedRuntime({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),retirement:retired,verifyOtherWriters:f=>{externalChecks++;return external===true&&f.scope.generation===scope.generation&&f.retirement.primary===roster;},terrain:world,gl,scope,sourceCommit,species,actorId,authorizeArchive:()=>false,authorizeGroup:()=>false,authorizeCarry,carry,verifyCommittedRevision:f=>allowProjection&&f.revision===renderRevision&&f.checksum===renderChecksum,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyRequest:()=>{requests++;return true;}});
 const draw=()=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const d=rt.render(camera);gl.finish();eq(gl.getError(),gl.NO_ERROR);return d;};
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 const bond=await act('bond',[pet]);await act('tame',[horse]);await act('mount',[horse]);
 const first=await snap();await w.close();w=await open();eq((await w.transactions.activateArchive(first.raw)).ok,true);await w.close();w=null;
 scope={...scope,generation:'g2'};const move={previousGeneration:'g1',expectedRaw:first.raw};carryPolicy=true;renderRevision=rev;renderChecksum=JSON.parse(state(first).roster).checksum;
 eq((await mount(move)).reason,'retirement-authority');external=true;
 // A competing original canonical owner holds the same profile lock.
 w=await open();eq((await mount(move)).reason,'mount-unavailable');await w.close();w=null;
 // Commit migration but deliberately refuse rendering. The result explicitly
 // reports committed carry; retry opens current generation, never resubmits.
 allowProjection=false;const denied=await mount(move);eq(denied.ok,false);eq(denied.reason,'projection-unavailable');eq(denied.carryCommitted,true);
 allowProjection=true;const opened=await mount();eq(opened.ok,true);eq(opened.carryCommitted,false);rt=opened.runtime;
 eq(draw().actors,2);const pixels=new Uint8Array(320*240*4);gl.readPixels(0,0,320,240,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let visible=0;for(let k=0;k<pixels.length;k+=4)if(pixels[k]!==8||pixels[k+1]!==10||pixels[k+2]!==18)visible++;eq(visible>0,true);
 const b=await rt.budget();eq(b.used,3);eq(b.remainingByCount,3);eq(b.finite,true);
 eq((await rt.recover(bond.request)).receipt,bond.r);eq(requests,0);
 const make=()=>{observed={scope,actorId,attemptId:'post-carry-'+rev,sourceRevision:'initial',sourceCommit,worldRevision:epoch(),sequence:seq+1,position:[10,14,0],height:1.72,activeMs:ms+=100,action:'frame',args:[],dt:.1,regions:[]};return q(OWNED_SOURCE,observed.attemptId,'initial',JSON.stringify(observed));};
 let receipt,steps=0;
 for(let k=0;k<3;k++){const req=make(),r=await rt.commit(req);if(!r.ok)throw Error('frame '+JSON.stringify(r));rev++;seq++;receipt=r.receipt;steps+=JSON.parse(receipt.outcome).steps;eq((await rt.recover(req)).receipt,receipt);}
 const exhausted=await rt.budget();eq(exhausted.used,6);eq(exhausted.remainingByCount,0);eq(exhausted.canAttempt,false);eq((await rt.commit(make())).reason,'budget-or-pending');eq(requests,3);
 eq(localStorage.getItem(key),roster);eq(localStorage.getItem(backupKey),firstBytes);eq(legacy.save(),false);
 await rt.close();eq(rt.stats().disposed,true);eq(rt.stats().bytes,0);
 w=await open();const final=await snap();renderRevision=rev;renderChecksum=JSON.parse(state(final).roster).checksum;await w.close();w=null;
 const reopened=await mount();eq(reopened.ok,true);rt=reopened.runtime;eq(draw().actors,2);eq((await rt.recover(receipt.request)).receipt,receipt);
 // An actual write by another storage client invalidates the original local
 // retirement evidence, not just an injected boolean.
 localStorage.setItem(key,roster+' ');eq(draw().actors,0);eq((await rt.commit(make())).reason,'owner-lease');await rt.close();eq(rt.stats().bytes,0);eq(retired.isCurrent(),false);
 eq(JSON.stringify(terrain.save()),terrainBytes);
 return {assertions:n,actualOriginalSessionRetired:true,actualRuntimeMigration:true,committedCarryRecovery:true,actualWebGL2:true,visiblePixels:visible,actors:2,stepsAfterCarry:steps,quotaUsed:exhausted.used,quotaRemaining:exhausted.remainingByCount,requestAuthorizations:requests,externalChecks,legacyMutationRevoked:true,disposedBytes:rt.stats().bytes,revision:rev,sequence:seq};
 }finally{await rt?.close();await w?.close();retired.retire();legacy.dispose();localStorage.removeItem(key);localStorage.removeItem(backupKey);}
}
