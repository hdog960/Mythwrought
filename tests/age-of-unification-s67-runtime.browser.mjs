import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveCompanionIndexedWorld} from '../src/age-of-integration/exclusive-companion-indexed-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-multi.mjs';
import {createCommittedOwnedRuntime} from '../src/age-of-integration/committed-owned-runtime.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s67-render-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='d3319c24b5770784910e662b684e80854a069669',species=['skeleton'];
 let terrainVersion=1;
 const world={revision:()=>terrainVersion,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:p=>({hazard:false,biome:p[0]>8?'meadow':'cave',light:p[0]>8?.8:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,63),horse=seed.spawn('horse',[10,1,0]),skeleton=seed.spawn('skeleton',[0,1,0]);
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:8,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,batch,w,rt,rev=0,seq=0,submissions=0,writerCurrent=true,renderRevision=0,renderChecksum=null;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>writerCurrent,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>true});
 };
 const open=()=>openExclusiveCompanionIndexedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:()=>false});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 async function commit(request){const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;}
 async function act(action,args){observed={scope,actorId,attemptId:'a'+rev,sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:seq+1,position:[10,1,0],height:1.72,activeMs:0,action,args,dt:0,regions:[]};await commit(q(OWNED_SOURCE,observed.attemptId,JSON.stringify(observed)));seq++;}
 const make=count=>({scope,actorId,attemptId:'health-batch-'+count,sourceRevision:'initial',sourceCommit,worldRevision:1,startSequence:seq+1,height:1.72,frames:Array.from({length:count},(_,i)=>[[4,1,0],1000+100*(i+1),.1,[]])});
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));await act('tame',[horse]);await act('mount',[horse]);
 while(rev<31)await commit(q('fixture:ordinary','ordinary-'+rev));
 const original=await snap();await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);eq((await snap()).raw,original.raw);
 const canvas=document.createElement('canvas');canvas.width=667;canvas.height=375;document.body.append(canvas);
 const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('WebGL2 unavailable');
 gl.viewport(0,0,667,375);gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.04,.07,1);
 const camera={eye:[4,2,-6],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:667/375,light:[1,1,1],fog:[.03,.04,.07],time:0};
 const witness=async()=>{const s=await snap();renderRevision=s.revision;renderChecksum=JSON.parse(state(s).roster).checksum;};
 await witness();
 rt=createCommittedOwnedRuntime({world:w,terrain:world,gl,scope,sourceCommit,species,actorId,verifyRetiredWriters:()=>writerCurrent,verifyCommittedRevision:f=>f.revision===renderRevision&&f.checksum===renderChecksum&&f.worldRevision===terrainVersion,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyRequest:()=>true});
 const initialBudget=await rt.budget();eq(initialBudget.used,2);eq(initialBudget.remainingByCount,6);eq(initialBudget.finite,true);eq(initialBudget.maximumQuietSeconds,36);
 eq(await rt.refresh(),true);
 function draw(){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const r=rt.render(camera);gl.finish();eq(gl.getError(),gl.NO_ERROR);return r;}
 const first=draw();eq(first.actors,2);
 let flight=0,frames=0;
 // New distinct render cohort: qualify a real active projectile sourced
 // from committed original AI, not a synthetic renderer entity.
 for(let k=0;k<6;k++){
  batch={scope,actorId,attemptId:'render-'+k,sourceRevision:'initial',sourceCommit,worldRevision:1,startSequence:seq+1,height:1.72,frames:Array.from({length:2},(_,i)=>[[4,1,0],1000+(k*2+i+1)*100,.1,[]])};
  const request=q(BATCH_SOURCE,batch.attemptId,JSON.stringify(batch)),r=await rt.commit(request);
  if(!r.ok)throw Error('runtime commit '+JSON.stringify(r));rev++;seq+=2;frames+=2;await witness();eq(await rt.refresh(),true);
  const s=state(await snap()),shots=s.ownedContinuity[4][6];const d=draw();eq(d.actors,2+shots.length);if(shots.length){flight=shots.length;break;}
 }
 eq(flight>0,true);const pixels=new Uint8Array(667*375*4);gl.readPixels(0,0,667,375,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 let visible=0;for(let k=0;k<pixels.length;k+=4)if(pixels[k]!==8||pixels[k+1]!==10||pixels[k+2]!==18)visible++;
 eq(visible>0,true);
 const b=await rt.budget();eq(b.used,2+frames/2);eq(b.remainingByCount,6-frames/2);eq(b.byteHeadroom<=b.archiveByteHeadroom,true);eq(b.finite,true);
 eq(await rt.refresh(),true);terrainVersion=2;eq(draw().actors,0);eq(await rt.refresh(),false);terrainVersion=1;eq(await rt.refresh(),true);
 const last=draw();eq(last.actors,2+flight);writerCurrent=false;eq(draw().actors,0);await rt.close();eq(rt.stats().disposed,true);eq(rt.stats().bytes,0);
 return {assertions:n,actualWebGL2:true,committedActors:first.actors,committedProjectiles:flight,renderedPixels:visible,batchedFrames:frames,revision:rev,sequence:seq,finiteBudget:true,terrainFence:true,writerRevocation:true,disposedBytes:rt.stats().bytes};
 }finally{await rt?.close();await w?.close();}
}
