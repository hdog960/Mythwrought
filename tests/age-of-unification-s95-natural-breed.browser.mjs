import {VoxelWorld,BLOCK,terrainHeight} from '../src/voxel.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {getSpecies} from '../src/mobs/species.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveSegmentedWorld} from '../src/age-of-integration/exclusive-segmented-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-input.mjs';
import {CompanionManager} from '../src/age-of-integration/continuity-companion.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s95-natural-breed-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='2ad36ed30fcc83a5e610a3db0717c6792a390374',species=['horse'];
 const voxel=new VoxelWorld(9502);let voxelReads=0,resident=true,attempts=0,sourceCells=0;
 const physicalBytes=JSON.stringify(voxel.save()),body=getSpecies('horse').body;
 const read=(...p)=>{voxelReads++;return voxel.get(...p);};
 const world=createWorldQuery({get:read,rotationAt:(...p)=>voxel.rotationAt(...p)},{resident:()=>resident,revision:()=>1,observe:()=>({hazard:false,biome:'meadow',light:.8,dayPhase:'day',objects:[],climbable:false})});
 let site=null;
 search:for(let i=0;i<1024;i++){const x=128+(i%32)*8,z=128+Math.floor(i/32)*8,h=terrainHeight(x,z,voxel.seed);attempts++;
  // Pure generated floor and clear volume; no edits or replacement terrain.
  let flat=true;for(let dx=-1;dx<=3&&flat;dx++)for(let dz=-1;dz<=3;dz++){if(terrainHeight(x+dx,z+dz,voxel.seed)!==h){flat=false;break;}}if(!flat)continue;
  for(let dx=-1;dx<=3&&flat;dx++)for(let dz=-1;dz<=3&&flat;dz++)for(let dy=0;dy<=2;dy++){sourceCells++;if(read(x+dx,h+dy,z+dz)!==(dy===0?BLOCK.GRASS:BLOCK.AIR)){flat=false;break;}}if(!flat)continue;
  const a=[x+.5,h+1,z+.5],b=[x+2.1,h+1,z+.5],c=[x+.5,h+1,z+1.9],player=[x+1.3,h+1,z+.5];if(![a,b,c].every(p=>world.grounded(p,body)))continue;
  if(!world.lineOfSight([a[0],a[1]+1,a[2]],[b[0],b[1]+1,b[2]]))continue;site={a,b,c,player,h};break search;
 }
 eq(!!site,true);eq(voxel.edits.size,0);
 const seed=new MobEngine(world,95),horse=seed.spawn('horse',site.a),horse2=seed.spawn('horse',site.b);eq(typeof horse,'string');eq(typeof horse2,'string');
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,batch,w,rev=0,seq=0,submissions=0,mode='survival',permit=true,ms=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>permit===true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>true});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 async function commit(request){const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;}
 function request(action,position,args=[],dt=0){observed={scope,actorId,attemptId:'a'+rev+'-'+action,sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:seq+1,position,height:1.72,activeMs:ms,action,args,dt,regions:[]};return q(OWNED_SOURCE,observed.attemptId,JSON.stringify(observed));}
 async function act(action,position,args=[],dt=0){if(dt)ms+=Math.round(dt*1000);const req=request(action,position,args,dt),receipt=await commit(req);seq++;return {req,receipt,out:JSON.parse(receipt.outcome)};}
 async function lost(action,position,args=[]){const req=request(action,position,args);const before=await snap();let submissions=0;const transport=async()=>{submissions++;const reply=await w.transactions.commit(req);if(!reply.ok)throw Error('actual commit '+JSON.stringify(reply));throw Error('simulated transport loss after durable commit');};try{await transport();throw Error('unexpected acknowledgment');}catch(e){eq(e.message,'simulated transport loss after durable commit');}rev++;seq++;const committed=await snap();eq(JSON.parse(committed.raw).receipts.length,JSON.parse(before.raw).receipts.length+1);await w.close();observed=null;w=await open();eq((await snap()).raw,committed.raw);const recovered=await w.transactions.recover(req);eq(recovered.ok,true);eq(recovered.receipt.request,req);eq(recovered.receipt.revision,rev);eq(submissions,1);eq((await snap()).raw,committed.raw);return {req,receipt:recovered.receipt,out:JSON.parse(recovered.receipt.outcome)};}
 async function denied(req,reason){const before=await snap();const r=await w.transactions.commit(req);eq(r.reason,reason);eq((await snap()).raw,before.raw);}
 function restored(s){return restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});}
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 const initial=await snap();resident=false;await denied(request('breed-nearby',site.player),'owner-denied');resident=true;
 const bred=await lost('breed-nearby',site.player);eq(bred.out.result.action,'breed');eq(bred.out.result.parents,[horse,horse2]);const child=bred.out.result.child,final=await snap(),f=state(final),m=restored(f);
 let childPosition;try{const mob=m.engine.get(child);eq(mob.juvenile,true);eq(mob.species.id,'horse');childPosition=mob.position;eq(world.grounded(childPosition,mob.species.body),true);eq(m.animals.privateCheckpoint().parents.length,2);eq(m.engine.counts().total,3);}finally{m.engine.dispose();}
 await denied(request('breed-nearby',site.player),'owner-denied');eq((await snap()).raw,final.raw);eq(voxel.edits.size,0);eq(JSON.stringify(voxel.save()),physicalBytes);eq(f.protected,7);
 return {assertions:n,seed:voxel.seed,attempts,sourceCells,voxelReads,site,childPosition,canonicalRevision:rev,sequence:seq,naturalTerrainEdits:0,physicalSaveUnchanged:true,actualLostAckRecovery:true,canonicalBreeds:1,controlledHabitatObservation:true,liveNaturalAdmission:false,productionActivation:false};

 }finally{await w?.close();}
}
