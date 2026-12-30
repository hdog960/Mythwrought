// Developer-only, read-only front camera nomination. A stock draw witness still
// decides acceptance, and the separate full-source exterior review is unchanged.
import assert from 'node:assert/strict';
import {chunkWindow,collides} from '../../src/voxel.mjs';
import {planHeightStream} from '../../src/world-height-stream.mjs';
import {sectionWindow,sectionChunkRadius} from '../../src/depth.mjs';
import {runtimeMeshKey,physicalRegionAt} from '../../src/world-height.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
import {stockCamera,predictStockView} from '../../tests/helpers/civ-prestige-visual-views.mjs';
const directions={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const samples=[[0,0],[-3,0],[3,0],[-3,2],[3,2],[0,3],[-5,1],[5,1]];
const authoredRegions=rows=>[...new Set(rows.map(r=>{assert(vec(r.at));const p=physicalRegionAt(...r.at);assert(p);return p.key;}))].sort();
export function projectShopFrontStock(world,rows,{seat,target,aspect=932/520}){
  assert(vec(seat)&&Array.isArray(rows)&&rows.length&&aspect>0);
  const requiredSelection=authoredRegions(rows),player={x:seat[0]+.5,z:seat[2]+.5,feet:seat[1]+.01,onGround:true,vX:0,vZ:0};
  const sections=sectionWindow(player.feet,false),legacy=sections.flatMap(section=>chunkWindow(player.x,player.z,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
  const planes=world.base?.upperSourceProfile?veilreachSideFrustum(veilreachProductionVP(stockCamera(seat,target,aspect).camera)):null;
  const projectedSelected=[...new Set(planHeightStream(world,player,legacy,[],planes,[]).map(c=>runtimeMeshKey(c.cx,c.cz,c.section)))].sort();
  const selected=new Set(projectedSelected),missing=requiredSelection.filter(k=>!selected.has(k));
  const optical=predictStockView(world,rows,{seat,target,aspect});
  return {requiredSelection,projectedSelected,projectedVisible:optical.visible,projectedIneligible:optical.ineligible,missing,ready:!missing.length&&!optical.ineligible.length&&optical.visible.length>0,authority:false,actualDrawProved:false};
}
export function selectShopFrontCamera(world,rows,{plot,extents,door,aspect=932/520,minimumSpan=6,seatFilter=()=>true}={}){
  assert(vec(plot.origin)&&vec(door.at)&&directions[door.facing]&&Number.isSafeInteger(extents.x)&&extents.x>0&&Number.isSafeInteger(extents.z)&&extents.z>0);
  assert(Number.isSafeInteger(minimumSpan)&&minimumSpan>=6&&minimumSpan<=96);
  const [dx,dz]=directions[door.facing],target=[door.at[0]+.5,door.at[1]+1.8,door.at[2]+.5],inside=([x,,z])=>x>=plot.origin[0]&&z>=plot.origin[2]&&x<plot.origin[0]+extents.x&&z<plot.origin[2]+extents.z;
  const stands=([x,y,z])=>!collides(world,x+.5,y,z+.5)&&collides(world,x+.5,y-.002,z+.5);
  const span=Math.min(96,Math.max(minimumSpan,Math.ceil(Math.max(extents.x,extents.z)/2)+4));
  const candidates=[];
  for(let reach=2;reach<=15;reach++)for(let side=-span;side<=span;side++){
    const x=door.at[0]+dx*reach-dz*side,z=door.at[2]+dz*reach+dx*side;
    const feet=Array.from({length:12},(_,drop)=>door.at[1]+3-drop).find(y=>stands([x,y,z]));
    if(feet===undefined)continue;
    const at=[x,feet,z],recessed=inside(at);
    if((recessed&&reach>3)||!seatFilter(at))continue;
    // Recessed door forecourts have valid exterior standing points within the
    // rectangular bounding box. Count real LOS, not the first in-bounds cell.
    const eye=[x+.5,feet+1.55,z+.5],clear=samples.filter(([across,up])=>{
      const goal=[target[0]-dz*across,target[1]+up,target[2]+dx*across],steps=Math.ceil(Math.hypot(...goal.map((v,i)=>v-eye[i]))*5);
      for(let step=1;step<steps;step++){
        const cell=goal.map((v,i)=>Math.floor(eye[i]+(v-eye[i])*step/steps));
        const obstruction=world.get(...cell)||world.manual14Layer?.get(cell)||world.pack5Layer?.cell(cell);
        if(obstruction){if(!recessed&&inside(cell))return true;if(recessed&&Math.hypot(goal[0]-cell[0]-.5,goal[2]-cell[2]-.5)<=1.5)return true;return false;}
        if(!recessed&&inside(cell))return true;
      }
      return true;
    }).length;
    if(clear>=5)candidates.push({at,clear,score:clear*100-Math.abs(reach-12)*5-Math.abs(side)*4,recessed});
  }
  candidates.sort((a,b)=>b.score-a.score);
  let attempts=0,lastRefusal=null;
  for(const candidate of candidates){
    // Exact per-pose projection; chunk-only caching could hide position-dependent
    // height/selection differences. Prefer the existing frontage score first.
    const projection=projectShopFrontStock(world,rows,{seat:candidate.at,target,aspect});attempts++;
    if(projection.ready)return {ready:true,authority:false,actualDrawProved:false,target,view:{...candidate,...projection},attempts,candidates:candidates.length};
    lastRefusal={at:candidate.at,missing:projection.missing,ineligible:projection.projectedIneligible};
  }
  return {ready:false,authority:false,actualDrawProved:false,target,reason:'no-lawful-front-camera-projects-all-required-stock-regions',attempts,candidates:candidates.length,lastRefusal};
}
