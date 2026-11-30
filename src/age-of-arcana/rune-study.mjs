// MA0/MA1 detached study candidate. Archived runes are absent from live chunks.
import {caveRuneVertices,CAVE_RUNE_LIMITS} from '../cave-runes.mjs';
import {FULL_CUBE,raycastShapes} from '../voxel-shape-interactions.mjs';

const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(v);
const cell=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isSafeInteger)&&v[1]>=-210&&v[1]<=256;
const point=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const step=(a,b)=>a.map((v,i)=>v-b[i]);
const deny=reason=>Object.freeze({ok:false,reason,eligibleForXp:false});
// Conservative additional visibility check. Do not replace the host's canonical
// selection ray: every occupied voxel/known overlay is treated as a full cube,
// so partial shapes may deny study rather than admit a source through a wall.
function visibleFace(world,eye,hit,normal){
 const center=hit.map((n,i)=>n+.5+normal[i]*.5);
 const direction=step(center,eye);
 const occupied=(...c)=>{
  const block=world.get(...c);
  if(!Number.isSafeInteger(block)||block<0)throw Error('Unknown voxel');
  const overlay=world.pack3Runtime?.get?.(c)||world.manual14Layer?.get?.(c)||world.pack5Layer?.cell?.(c);
  return block!==0||overlay?FULL_CUBE:null;
 };
 // An overlay on the target itself obscures the original cosmetic face.
 if(world.pack3Runtime?.get?.(hit)||world.manual14Layer?.get?.(hit)||world.pack5Layer?.cell?.(hit))return false;
 const target=raycastShapes(eye,direction,occupied,STUDY_REVIEW_RULES.reach);
 return !!target&&target.distance>0&&target.cell.every((n,i)=>n===hit[i])&&
   target.normal.every((n,i)=>n===normal[i]);
}
const STRIDE=9, GLYPH=CAVE_RUNE_LIMITS.verticesPerSigil*STRIDE;
export const STUDY_REVIEW_RULES=Object.freeze({reach:6,durationMs:1000,maxSampleGapMs:350});

 // Match the actual capped renderer output, not a recreated rune hash.
 // Host supplies the same world and terrain options used by its renderer.
export function inspectRuneStudySource({world,terrain,target,eye,worldId,profileId,generation}={}){
 try{
  if(!world||!Number.isInteger(world.seed)||!id(worldId)||!id(profileId)||!id(generation)||
     terrain?.chunkSize!==16||(terrain.air!==undefined&&terrain.air!==0)||
     !Number.isInteger(terrain.minY??-3)||!Number.isInteger(terrain.maxY??19)||
     (terrain.minY??-3)<-210||(terrain.maxY??19)>256||(terrain.minY??-3)>=(terrain.maxY??19)||!cell(target?.hit)||!cell(target?.adjacent)||!point(eye))return null;
  const h=target.hit,a=target.adjacent,normal=step(a,h);
  if(normal[1]!==0||Math.abs(normal[0])+Math.abs(normal[2])!==1)return null;
  const axis=normal[0]?0:2,side=normal[axis],plane=h[axis]+(side>0?1.008:-.008);
  const center=h.map((n,i)=>i===axis?plane:n+.5);
  if(Math.hypot(...step(eye,center))>STUDY_REVIEW_RULES.reach||
     (eye[axis]-plane)*side<=0||!visibleFace(world,eye,h,normal))return null;
  const vertices=caveRuneVertices(world,Math.floor(h[0]/16),Math.floor(h[2]/16),terrain);
  if(vertices.length%GLYPH!==0||vertices.length>GLYPH*CAVE_RUNE_LIMITS.maxSigilsPerChunk)return null;
  for(let offset=0;offset<vertices.length;offset+=GLYPH){
   let matched=true;
   for(let j=offset;j<offset+GLYPH;j+=STRIDE){
    for(let k=0;k<3;k++){
     const n=vertices[j+k];
     if(!Number.isFinite(n)||(k===axis?Math.abs(n-plane)>.0005:n<h[k]||n>h[k]+1)){matched=false;break;}
    }
    if(!matched)break;
   }
   if(matched)return Object.freeze({kind:'cosmetic-cave-rune-review',sourceAvailability:'archived-not-live',sourceId:JSON.stringify([worldId,profileId,generation,world.seed,...h,...normal]),cell:Object.freeze([...h]),face:Object.freeze(normal),material:vertices[offset+8],eligibleForXp:false});
  }
  return null;
 }catch{return null;}
}

// Review-only progress; caller is not a trusted host until separately approved.
// Never writes save state, changes resources, creates lore or emits award receipts.
export function createRuneStudyReview({readContext,inspectSource=inspectRuneStudySource}={}){
 if(typeof readContext!=='function'||typeof inspectSource!=='function')throw Error('Missing review input');
 let active=null,lastClock=-1;const reviewed=new Set();
 function observe(){
  const c=readContext();
  if(c?.enabled!==true||c.mode!=='survival'||c.writable!==true||
     c.inCombat!==false||c.hostileEngagement!==false||c.interrupted!==false||
     !Number.isSafeInteger(c.now)||c.now<0||c.now<lastClock)return null;
  lastClock=c.now;
  const source=inspectSource(c);
  return source?{source,now:c.now,world:c.world}:null;
 }
 function reset(reason){active=null;return deny(reason);}
 function begin(){
  if(active)return deny('already-studying');
  try{
   const v=observe();
   if(!v)return deny('source-or-context');
   if(reviewed.has(v.source.sourceId))return deny('session-repeat');
   active={...v,start:v.now};
   return Object.freeze({ok:true,kind:'study-started-review',eligibleForXp:false});
  }catch{return reset('unavailable');}
 }
 function advance(){
  if(!active)return deny('no-active-study');
  try{
   const v=observe();
   if(!v||v.world!==active.world||v.source.sourceId!==active.source.sourceId||v.source.material!==active.source.material||
      v.now<=active.now||v.now-active.now>STUDY_REVIEW_RULES.maxSampleGapMs)return reset('interrupted-or-stale');
   active.now=v.now;
   const elapsed=v.now-active.start;
   if(elapsed<STUDY_REVIEW_RULES.durationMs)return Object.freeze({ok:true,kind:'study-progress-review',elapsed,eligibleForXp:false});
   if(reviewed.size>=128)return reset('review-capacity');
   reviewed.add(v.source.sourceId);active=null;
   return Object.freeze({ok:true,kind:'study-completed-review',source:v.source,elapsed,authoritative:false,committed:false,eligibleForXp:false});
  }catch{return reset('unavailable');}
 }
 return Object.freeze({begin,advance,cancel:()=>reset('cancelled')});
}
