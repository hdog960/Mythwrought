// Offline route planning only. Use the real stock walk, duty and save readers unchanged.
import {inspectPlacedWatchtowerLookout} from '../../src/civilization/original-watchtower-lookout.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {chunkWindow} from '../../src/voxel.mjs';
import {sectionChunkRadius,sectionWindow} from '../../src/depth.mjs';
import {physicalRegionAt,runtimeMeshKey,runtimeSectionForY} from '../../src/world-height.mjs';
import {planHeightStream} from '../../src/world-height-stream.mjs';

// Include the swept body and support probe, not just the owner's feet at each waypoint.
function corridor(course) {
  const {radius,height}=ELDERWOOD_WORKERS.find(w=>w.id==='aw:leaf-weaver').species.body;
  const cells=new Map();
  for (const [i,p] of course.entries()) {
    const q=course[i-1]??p;
    const low=[radius+.12,.035,radius+.12].map((d,j)=>Math.floor(Math.min(p[j],q[j])-d));
    const high=[radius+.12,height,radius+.12].map((d,j)=>Math.floor(Math.max(p[j],q[j])+d));
    for(let x=low[0];x<=high[0];x++)for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++){
      const {key}=physicalRegionAt(x,y,z);
      if(!cells.has(key))cells.set(key,[x,y,z]);
    }
  }
  return [...cells].map(([key,cell])=>({key,cell}));
}

function selected(world,[x,feet,z],owners) {
  const sections=sectionWindow(feet,false), turns=[];
  const legacy=sections.flatMap(section=>chunkWindow(x,z,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
  const plan=planHeightStream(world,{x,feet,z,onGround:true},legacy,turns);
  const keys=new Set(plan.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
  // Only upper stair landings below flight. Ground exchanges are inactive here.
  return owners.every(({key})=>keys.has(key)&&!turns.some(t=>t.key===key));
}

export function planLookoutRetreat(world,blueprint,plot,playerCourse) {
  const {course}=inspectPlacedWatchtowerLookout(world,blueprint,plot)??{};
  const offset=playerCourse?.length-course?.length;
  if(!course||!Array.isArray(playerCourse)||offset<0||!course.every((p,i)=>
      Array.isArray(playerCourse[i+offset])&&playerCourse[i+offset].length===3&&
      p.every((n,j)=>playerCourse[i+offset][j]===n)))throw Error('Unverified mounted lookout course');
  const owners=corridor(course),base=course[0],top=course.at(-1);
  const min=base[1]+Math.min(5,(top[1]-base[1])/2);
  // Walk down the real staircase. Exclude an upper corridor that merely remains near the post.
  for(let i=course.length-3;i>0;i--){
    const [x,y,z]=course[i];
    if(runtimeSectionForY(y)!==1||y>=32||y<min||y>=top[1]||course[i+1][1]<=y||
        Math.hypot(x-base[0],y-base[1],z-base[2])>25)continue;
    // Test the incoming stop and offset controls around the stock .14 arrival radius.
    // A shortlist is never proof of residency. Observe the actual GPU owners during duty.
    if(!selected(world,course[i+1],owners)||!selected(world,[x,y,z],owners))continue;
    if(![-.14,.14].every(dx=>[-.14,.14].every(dz=>selected(world,[x+dx,y,z+dz],owners))))continue;
    const shelterIndex=i+offset;
    return {shelterIndex,courseIndex:i,point:course[i],owners,retreat:playerCourse.slice(shelterIndex,-1).reverse()};
  }
  throw Error('No stable upper stair witness for the mounted route');
}

// Serializable for page.evaluate during the existing duty poll. No wait or mutation.
export function observeLookoutOwners(owners) {
  if(!Array.isArray(owners)||!owners.length||new Set(owners.map(o=>o.key)).size!==owners.length)
    throw Error('Missing route owner list');
  const rows=window.__mythwroughtTest.frontierFormationResidency(owners.map(o=>o.cell));
  if(!Array.isArray(rows)||rows.length!==owners.length||owners.some(({key,cell},i)=>rows[i]?.key!==key||
      !cell.every((n,j)=>rows[i].cell?.[j]===n)||typeof rows[i].resident!=='boolean'))
    throw Error('Missing route residency observation');
  return {rows,missing:rows.filter(r=>!r.resident).map(r=>r.key)};
}
