// S74 exact-geometry epoch rebase, not arbitrary changed geometry or source migration.
// Original legacy VoxelWorld only. No generation policy, terrain write, or
// navigation cache promotion. Historical paths remain stale for original AI.
import {VoxelWorld} from '../voxel.mjs';
import {rebindOwnedState} from './owned-generation-authority.mjs';
import {restoreOwnedManagers} from './canonical-owned-mixed.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),nat=x=>Number.isSafeInteger(x)&&x>=0;
const bare=w=>Object.getPrototypeOf(w)===VoxelWorld.prototype&&w.generationProfile==null&&!w.pack3Runtime&&!w.manual14Layer&&!w.pack5Layer&&!w.stagedNonblockCollision&&!w.manual14Collision&&!w.pack5Collision;
export function rebindOwnedTerrainState(raw,from,to,revision){
 try{
  const rebased=rebindOwnedState(raw,from,to);if(rebased===null)return null;
  const s=JSON.parse(rebased),a=s.simulationContinuity,b=s.ownedContinuity,old=a[1][5],navigation=a[3][1];
  if(!nat(old)||!nat(revision)||revision<=old||navigation?.worldRevision!==old||!Array.isArray(navigation.paths)||navigation.paths.some(row=>!nat(row?.[1]?.revision)||row[1].revision>old))return null;
  a[1][5]=revision;b[1][5]=revision;navigation.worldRevision=revision;
  const next=JSON.stringify(s);return next.length<=65536?next:null;
 }catch{return null;}
}
export function createOwnedTerrainRebaseAuthority({previousTerrain,terrain,previousWorld,world,expectedTerrainBytes,sourceCommit,species,isCurrent,verifyTerrain,verifyTopology,verifyMount,authorizeGeneration}={}){
 if(typeof expectedTerrainBytes!=='string'||expectedTerrainBytes.length>262144||![isCurrent,verifyTerrain,verifyTopology,verifyMount,authorizeGeneration].every(f=>typeof f==='function'))throw Error('Missing exact terrain rebase authority');
 return facts=>{
  let old,next;
  try{
   const a=JSON.parse(facts.prior),b=JSON.parse(facts.next),s=JSON.parse(a.state),t=JSON.parse(b.state),from=facts.previousScope,to=facts.scope;
   const previous=s.ownedContinuity[1][5],revision=world.revision();
   if(!nat(previous)||!nat(revision)||revision<=previous||previousWorld.revision()!==previous||s.ownedContinuity[1][3]!==sourceCommit||
      a.scope!==JSON.stringify([from.worldId,from.profileId,from.generation])||b.scope!==JSON.stringify([to.worldId,to.profileId,to.generation])||
      a.revision!==facts.revision||!same({...a,scope:b.scope,state:b.state},b)||rebindOwnedTerrainState(a.state,from,to,revision)!==b.state)return false;
   const evidence={...facts,previousTerrainRevision:previous,terrainRevision:revision,terrainBytes:expectedTerrainBytes};
   const verify=()=>isCurrent()===true&&bare(previousTerrain)&&bare(terrain)&&previousWorld.revision()===previous&&world.revision()===revision&&
    JSON.stringify(previousTerrain.save())===expectedTerrainBytes&&JSON.stringify(terrain.save())===expectedTerrainBytes&&
    verifyTerrain(copy(evidence))===true&&verifyTopology(copy(evidence))===true&&authorizeGeneration(copy(evidence))===true&&world.revision()===revision&&previousWorld.revision()===previous;
   if(!verify())return false;
   const restore=(scope,v,w)=>restoreOwnedManagers({scope,sourceCommit,world:w,roster:v.roster,simulation:v.simulationContinuity,entry:v.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>same(sc,scope)&&r===v.roster&&same(e,v.simulationContinuity)&&same(o,v.ownedContinuity)&&verify(),verifyMount});
   old=restore(from,s,previousWorld);next=restore(to,t,world);
   const states=d=>[d.engine.privateCheckpoint(),d.ecology.checkpoint(),d.behavior.checkpoint(),d.companions.privateCheckpoint(),d.animals.privateCheckpoint(),d.combat.privateCheckpoint()];
   const prior=states(old),after=states(next);
   for(const p of prior)p.worldRevision=revision;
   prior[2].navigation.worldRevision=revision;
   return same(prior,after)&&verify();
  }catch{return false;}finally{old?.engine.dispose();next?.engine.dispose();}
 };
}
