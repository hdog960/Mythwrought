// MA1/MA2: a genuinely generated physical legacy shrine candidate, not approved magic.
// Do not reinterpret retired cave rune geometry as a visible player-facing source.
import {VoxelWorld,BLOCK,CHUNK_SIZE,WORLD_MAX_Y,terrainHeight,baseBlock,raycast} from '../voxel.mjs';
import {voxelLandmarksForChunk} from '../voxel-landmarks.mjs';
import {createRuneStudyReview,STUDY_REVIEW_RULES} from './rune-study.mjs';
import {prepareAttunementReview} from './attunement-review.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(v);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const same=(a,b)=>a?.length===3&&a.every((v,i)=>v===b[i]);
const key=c=>c.join(',');
const options={heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y,
 grass:BLOCK.GRASS,air:BLOCK.AIR,stone:BLOCK.STONE,wood:BLOCK.WOOD,crystal:BLOCK.CRYSTAL,ore:BLOCK.ORE};
export function inspectLegacyShrineSource({world,eye,direction,worldId,profileId,generation}={}){
 try{
  // Only the exact original legacy owner is supported. Profile/overlay source
  // qualification needs its actual host and provenance; never infer it.
  if(!world||Object.getPrototypeOf(world)!==VoxelWorld.prototype||world.generationProfile!=null||
     world.pack3Runtime||world.manual14Layer||world.pack5Layer||world.stagedNonblockCollision||
     !id(worldId)||!id(profileId)||!id(generation)||!vec(eye)||!vec(direction))return null;
  const target=raycast(world,eye,direction,STUDY_REVIEW_RULES.reach);
  if(!target||!vec(target.hit)||!vec(target.adjacent)||!Number.isFinite(target.distance)||
     target.distance<=0||target.distance>STUDY_REVIEW_RULES.reach)return null;
  const h=target.hit,face=target.adjacent.map((v,i)=>v-h[i]);
  if(!h.every(Number.isSafeInteger)||Math.abs(face[0])+Math.abs(face[1])+Math.abs(face[2])!==1)return null;
  const cx=Math.floor(h[0]/CHUNK_SIZE),cz=Math.floor(h[2]/CHUNK_SIZE);
  const data=voxelLandmarksForChunk(cx,cz,world.seed,options);
  const site=data.sites.find(v=>v.kind==='shrine'&&same(h,[v.x,v.groundY+2,v.z+2]));
  if(!site)return null;
  const support=[site.x,site.groundY+1,site.z+2];
  for(const [c,expected] of [[h,BLOCK.CRYSTAL],[support,BLOCK.STONE]]){
   if(data.blocks.get(key(c))!==expected||world.edits.has(key(c))||
      world.naturalAndLandmarkBlock(...c)!==expected||world.get(...c)!==expected)return null;
  }
  return Object.freeze({kind:'legacy-shrine-crystal-review',sourceAvailability:'generated-legacy-candidate',
   sourceId:JSON.stringify(['legacy-shrine',worldId,profileId,generation,world.seed,...h]),
   cell:Object.freeze([...h]),face:Object.freeze(face),material:BLOCK.CRYSTAL,eligibleForXp:false});
 }catch{return null;}
}
export function createLegacyShrineStudyReview({readContext}={}){
 return createRuneStudyReview({readContext,inspectSource:inspectLegacyShrineSource});
}
export function prepareLegacyShrineAttunementReview({readContext,readBinding}={}){
 return prepareAttunementReview({readContext,readBinding,inspectSource:inspectLegacyShrineSource});
}
