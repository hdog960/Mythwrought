// Renderer-owned bounded selection. No voxel reads or GPU allocation.
import {runtimeSectionForY,runtimeMeshKey,runtimeSectionBounds,upperOccupancy,UPPER_SECTION_COUNT,physicalBodyRegions} from './world-height.mjs';
import {UPPER_GPU_OWNERS} from './world-height-budget.mjs';
import {isWorldAscensionGenerator} from './environment-ground.mjs';
import {limitCompositionDepthWindow} from './world-ascension/depth-residency.mjs';
import {createMobSourceRevision} from './mobs/source-edit-epoch.mjs';

// This is a sparse owner index, never a voxel scan. A Pack 5 anchor alone
// cannot prove its footprint, so preserve the legacy window in those worlds.
const surfaceByWorld=new WeakMap();
function constructionAtSurface(world){
 if(typeof world.get!=='function'||!world.edits?.keys||!world.pack2Cells?.keys||
    (world.pack3Runtime!=null&&typeof world.pack3Runtime.entries!=='function')||!world.manual14Layer?.entriesInSection||
    world.pack5Layer&&world.pack5Layer.count?.()!==0)return null;
 let cache=surfaceByWorld.get(world);
 if(!cache){
  cache={read:createMobSourceRevision(world)};
  surfaceByWorld.set(world,cache);
 }
 const revision=cache.read();
 if(cache.revision!==revision){
  const occupied=new Set();
  const mark=([x,y,z])=>{
   if(runtimeSectionForY(y)===0)occupied.add(runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),0));
  };
  for(const cells of [world.edits,world.pack2Cells])
   for(const id of cells.keys())mark(id.split(',').map(Number));
  for(const row of world.pack3Runtime?.entries()??[])mark(row.at);
  cache.occupied=occupied;
  cache.revision=revision;
 }
 return c=>cache.occupied.has(runtimeMeshKey(c.cx,c.cz,0))||
   world.manual14Layer.entriesInSection(c.cx,c.cz,0).length>0;
}
export function planHeightStream(world,player,legacy){
 const {x,feet,z}=player;
 const base=world.base??world;
 const active=runtimeSectionForY(feet)??0,cx=Math.floor(x/16),cz=Math.floor(z/16);
 if(active<0||feet<3){
  return isWorldAscensionGenerator(base.generationProfile?.generator)?limitCompositionDepthWindow(player,legacy):legacy;
 }
 const near=feet>=16,natural=feet>=32,upper=[],ground=legacy.filter(c=>c.section===0);
 const body=new Set((physicalBodyRegions({x,feet,z})??[]).map(r=>r.key));
 const distance=(v,lo,hi)=>Math.max(lo-v,0,v-hi);
 for(let s=1;s<=UPPER_SECTION_COUNT;s++)for(let a=cx-2;a<=cx+2;a++)for(let b=cz-2;b<=cz+2;b++){
  const withinNeighbor=Math.max(Math.abs(a-cx),Math.abs(b-cz))<=1;
  const nearby=near&&withinNeighbor&&Math.abs(s-active)<=1;
  const key=runtimeMeshKey(a,b,s),required=body.has(key);
  const mountainApproach=!near&&s===1&&withinNeighbor&&base.surfaceApproachUpperOccupied?.(key)===true;
  const frostboundCrown=!natural&&s>1&&s<=4&&withinNeighbor&&base.surfaceFrostboundCrownOccupied?.(key)===true;
  // Sky islands use the local physical window in Y as well as X/Z. Edits and
  // surface landmarks still use their original admission rules.
  const withinSkyWindow=!base.upperSourceProfile||Math.abs(s-active)<=2;
  const surfaceLandmark=natural&&!withinSkyWindow&&base.surfaceApproachUpperOccupied?.(key)===true;
  const occupied=mountainApproach||frostboundCrown||surfaceLandmark||
   upperOccupancy(world,key,{natural:natural&&withinSkyWindow||nearby||required});
  if(!required&&!nearby&&!occupied)continue;
  const y=runtimeSectionBounds(s);
  const score=distance(x,a*16,(a+1)*16)**2+distance(z,b*16,(b+1)*16)**2+
    distance(feet+.89,y.minY,y.maxY+1)**2;
  upper.push({cx:a,cz:b,section:s,required,occupied,score});
 }
 if(!upper.length)return legacy;
 upper.sort((a,b)=>Number(b.required)-Number(a.required)||a.score-b.score||a.section-b.section||a.cz-b.cz||a.cx-b.cx);
 const chosen=[],keys=new Set();let occupiedCount=0;
 const insert=c=>{
  const k=runtimeMeshKey(c.cx,c.cz,c.section);
  if(chosen.length>=25||keys.has(k)||c.section>0&&c.occupied&&occupiedCount>=UPPER_GPU_OWNERS)return;
  chosen.push(c);keys.add(k);if(c.section>0&&c.occupied)occupiedCount++;
 };
 for(const c of upper.filter(c=>c.required))insert(c);
 for(const c of ground.filter(c=>body.has(runtimeMeshKey(c.cx,c.cz,c.section))))insert(c);
 if(feet<=52)for(const c of ground.filter(c=>Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz))<=1))insert(c);
 for(const c of upper)insert(c);
 // When a mounted roof competes with distant terrain, keep its matching
 // ground if a free outer slot exists. Preserve all previously selected
 // construction, the inner 3x3, the body and the upper-owner limits.
 if(!natural){
  const tail=ground.filter(c=>!keys.has(runtimeMeshKey(c.cx,c.cz,0)));
  const slots=25-chosen.length;
  // Near a high landing the first upper section can contain ordinary
  // stone, timber or glazing, even in worlds with no Pack 3 roof. Only
  // authored owners already selected above can reprioritize the ground.
  const underRoof=c=>{
   const k=runtimeMeshKey(c.cx,c.cz,1);
   return keys.has(k)&&((!near&&world.pack3Runtime?.upperOccupied?.(k))||
     world.edits?.upperOccupied?.(k)||world.manual14Layer?.upperOccupied?.(k));
  };
  if(tail.length>slots&&ground.some(underRoof)){
   const occupied=constructionAtSurface(world);
   if(occupied){
    const keep=new Set(tail.slice(0,slots).filter(c=>underRoof(c)||occupied(c)));
    for(const c of tail.slice(slots))if(keep.size<slots&&underRoof(c)&&occupied(c))keep.add(c);
    // Adjacent ground-only wings need no corresponding upper roof cell.
    for(const c of tail.slice(slots))if(keep.size<slots&&occupied(c))keep.add(c);
    for(const c of tail)if(keep.size<slots)keep.add(c);
    for(const c of tail)if(keep.has(c))insert(c);
   }
  }
 }
 for(const c of ground)insert(c);
 return chosen;
}
