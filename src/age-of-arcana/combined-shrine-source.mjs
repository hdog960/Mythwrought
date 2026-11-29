// Detached MA1/MA2 source review for the actual normal-world profile.
// No live host registration, source approval, binding, cost or XP authority.
import {VoxelWorld,BLOCK,CHUNK_SIZE,WORLD_MAX_Y,terrainHeight,baseBlock,raycast} from '../voxel.mjs';
import {FourRegionWorld} from '../manual-biomes/profile-world.mjs';
import {VEILREACH_GENERATOR} from '../environment-ground.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {voxelLandmarksForChunk} from '../voxel-landmarks.mjs';
import {createRuneStudyReview,STUDY_REVIEW_RULES} from './rune-study.mjs';
import {prepareAttunementReview} from './attunement-review.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(v);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const opts={heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y};
export function inspectCombinedShrineSource({world,eye,direction,worldId,profileId,generation}={}){
 try{
  if(!world||Object.getPrototypeOf(world)!==Pack2LiveWorld.prototype||
     !world.base||Object.getPrototypeOf(world.base)!==FourRegionWorld.prototype||
     world.base.generationProfile.generator!==VEILREACH_GENERATOR||generation!==VEILREACH_GENERATOR||
     world.seed!==world.base.seed||world.edits!==world.base.edits||world.stagedNonblockCollision||
     !id(worldId)||!id(profileId)||!vec(eye)||!vec(direction))return null;
  // The original voxel ray already includes Pack 2, 3 and manual 1/4.
  // Require explicit known sidecar query methods; unknown layers fail closed.
  for(const layer of [world.pack3Runtime,world.manual14Layer]){
   if(layer&&(typeof layer.get!=='function'||typeof layer.target!=='function'||typeof layer.size!=='function'))return null;
  }
  if((world.pack5Layer||world.pack5Collision)&&
     (typeof world.pack5Layer?.raycast!=='function'||typeof world.pack5Layer?.cell!=='function'))return null;
  const target=raycast(world,eye,direction,STUDY_REVIEW_RULES.reach);
  if(!target||!vec(target.hit)||!vec(target.adjacent)||!Number.isFinite(target.distance)||target.distance<=0)return null;
  const h=target.hit,face=target.adjacent.map((v,i)=>v-h[i]);
  if(!h.every(Number.isSafeInteger)||!face.every(Number.isSafeInteger)||Math.abs(face[0])+Math.abs(face[1])+Math.abs(face[2])!==1)return null;
  if(world.pack5Layer){
   const furniture=world.pack5Layer.raycast(eye,direction,STUDY_REVIEW_RULES.reach);
   if(furniture&&(!Number.isFinite(furniture.distance)||furniture.distance<=target.distance+1e-8))return null;
  }
  const data=voxelLandmarksForChunk(Math.floor(h[0]/CHUNK_SIZE),Math.floor(h[2]/CHUNK_SIZE),world.seed,opts);
  const site=data.sites.find(s=>s.kind==='shrine'&&same(h,[s.x,s.groundY+2,s.z+2]));
  if(!site)return null;
  const support=[site.x,site.groundY+1,site.z+2];
  for(const [c,expected] of [[h,BLOCK.CRYSTAL],[support,BLOCK.STONE]]){
   const k=c.join(',');
   if(data.blocks.get(k)!==expected||world.edits.has(k)||world.pack2Cells.has(k)||
      world.pack3Runtime?.get(c)||world.manual14Layer?.get(c)||world.pack5Layer?.cell(c)||
      VoxelWorld.prototype.legacyBlockAt.call(world.base,...c)!==expected||
      world.base.naturalAndLandmarkBlock(...c)!==expected||world.get(...c)!==expected)return null;
  }
  return Object.freeze({kind:'combined-shrine-crystal-review',sourceAvailability:'generated-combined-candidate',
   sourceId:JSON.stringify(['combined-shrine',worldId,profileId,generation,world.seed,...h]),
   cell:Object.freeze([...h]),face:Object.freeze(face),material:BLOCK.CRYSTAL,eligibleForXp:false});
 }catch{return null;}
}
export function createCombinedShrineStudyReview({readContext}={}){
 return createRuneStudyReview({readContext,inspectSource:inspectCombinedShrineSource});
}
export function prepareCombinedShrineAttunementReview({readContext,readBinding}={}){
 return prepareAttunementReview({readContext,readBinding,inspectSource:inspectCombinedShrineSource});
}
