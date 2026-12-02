import {getSpecies} from '../src/mobs/species.mjs';
import {spawnEligible} from '../src/mobs/ecology.mjs';
import {VoxelWorld,BLOCK,terrainHeight,baseBlock} from '../src/voxel.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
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
 const scope={worldId:'s96-natural-rescue-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='2ad36ed30fcc83a5e610a3db0717c6792a390374',species=['glownewt'];
 const voxel=new VoxelWorld(9601);let voxelReads=0,resident=true,hazard=false,attempts=0,sourceReads=0;
 const physicalBytes=JSON.stringify(voxel.save()),body=getSpecies('glownewt').body,playerBody={radius:.3,height:1.72};
 const read=(...p)=>{voxelReads++;return voxel.get(...p);};
 const roof=(p)=>{const [x,y,z]=p.map(Math.floor),h=terrainHeight(x,z,voxel.seed);for(let k=y+1;k<=h;k++)if(read(x,k,z)!==BLOCK.AIR)return true;return false;};
 const world=createWorldQuery({get:read,rotationAt:(...p)=>voxel.rotationAt(...p)},{resident:()=>resident,revision:()=>1,observe:p=>{const cave=roof(p);return {hazard:hazard||!cave,biome:cave?'cave':null,light:cave?.25:null,dayPhase:'night',objects:[],climbable:false};}});
 let site=null;
 search:for(let z=-64;z<=64;z++)for(let x=-64;x<=64;x++){const h=terrainHeight(x,z,voxel.seed);for(let y=-1;y<=h-3;y++){attempts++;if(baseBlock(x,y,z,voxel.seed)!==BLOCK.AIR||baseBlock(x,y-1,z,voxel.seed)===BLOCK.AIR)continue;
 const p=[x+.5,y,z+.5],observer=[x+16.5,y,z+.5];if(!spawnEligible(world,getSpecies('glownewt'),p,observer))continue;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){const owner=[x+dx+.5,y,z+dz+.5];if(!world.grounded(owner,playerBody)||!roof(owner)||!world.lineOfSight([owner[0],y+.5,owner[2]],[p[0],y+.2,p[2]]))continue;
 const facts=[];for(let k=y-1;k<=h;k++){const v=read(x,k,z);sourceReads++;facts.push([x,k,z,v]);}if(!facts.some(q=>q[1]>y&&q[3]!==BLOCK.AIR))continue;site={p,owner,observer,h,facts};break search;}
 }}
 eq(!!site,true);eq(voxel.edits.size,0);eq(spawnEligible(world,getSpecies('glownewt'),site.p,site.observer),true);
 const seed=new MobEngine(world,96),pet=seed.spawn('glownewt',site.p),horse=null;
 eq(typeof pet,'string');const manager=new CompanionManager(seed,world,null),player={id:actorId,position:site.owner,height:1.72,alive:true};eq(manager.befriend(pet,player),true);eq(manager.hurt(pet,1000),true);eq(seed.get(pet).state,'downed');
 const roster=serializeRoster({engine:seed,companions:manager,animals:{checkpoint:()=>[]}});seed.dispose();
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
 await denied(request('rescue',site.owner,[pet]),'owner-denied');
 for(let i=0;i<11;i++)await act('frame',site.owner,[],.1);
 hazard=true;await denied(request('rescue',site.owner,[pet]),'owner-denied');hazard=false;
 permit=false;await denied(request('rescue',site.owner,[pet]),'owner-denied');permit=true;
 const rescue=await lost('rescue',site.owner,[pet]);const final=await snap(),f=state(final),m=restored(f);
 let position;try{const mob=m.engine.get(pet);position=mob.position;eq(mob.health,9);eq(mob.state,'idle');eq(world.grounded(position,body),true);eq(m.companions.slots()[0].mode,'follow');eq(m.companions.privateCheckpoint().deadlines[0][2]>m.companions.privateCheckpoint().time,true);}finally{m.engine.dispose();}
 await denied(request('rescue',site.owner,[pet]),'owner-denied');eq((await snap()).raw,final.raw);eq(voxel.edits.size,0);eq(JSON.stringify(voxel.save()),physicalBytes);eq(f.protected,7);
 return {assertions:n,seed:voxel.seed,attempts,sourceReads,voxelReads,site,position,canonicalRevision:rev,sequence:seq,naturalTerrainEdits:0,physicalSaveUnchanged:true,actualLostAckRecovery:true,canonicalRescues:1,originalHabitatPredicate:true,controlledLightResidencyOwner:true,liveNaturalAdmission:false,productionActivation:false};

 }finally{await w?.close();}
}
