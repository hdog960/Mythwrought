import {forwardVector} from '../../src/camera.mjs';
import {WORLD_ASCENSION_LOWEST_STAIR_GENERATOR} from '../../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {raycast} from '../../src/voxel.mjs';
import {physicalRegionAt,runtimeSectionForY,UPPER_MIN_Y} from '../../src/world-height.mjs';

export const coverageSeed=180;
export const coverageGenerator=WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
export const coverageViews=[
  {name:'downward-west',yaw:-Math.PI/2,pitch:-.809,screenshot:true},
  {name:'downward-diagonal',yaw:-3*Math.PI/4,pitch:-.809},
  {name:'steep-downward',yaw:-Math.PI/2,pitch:-1.3},
  {name:'sideways-below-horizon',yaw:-Math.PI/2,pitch:-.49,screenshot:true},
  {name:'opposite-island-face',yaw:0,pitch:-.35},
  {name:'across-the-rim',x:8,feet:125,z:22,yaw:Math.PI*.37,pitch:-.39,screenshot:true},
];

export function coverageWorld(){
  const profile=fourRegionProfile(coverageSeed,coverageGenerator);
  return new Pack2LiveWorld(new FourRegionWorld(coverageSeed,profile));
}

// Use the original voxel/shape query as the oracle. It works independently
// of candidate planning, residency and GPU buffers, including genuine gaps.
export function sampleUpperCoverage(world,pose,aspect){
  const near=new Map(),wide=new Map();
  const {x,feet,z,yaw,pitch}=pose;
  const eye=[x,feet+1.55,z],forward=forwardVector(yaw,pitch);
  const right=[-Math.cos(yaw),0,Math.sin(yaw)];
  const up=[-Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)];
  const tan=Math.tan(72*Math.PI/360);
  const cx=Math.floor(x/16),cz=Math.floor(z/16),section=runtimeSectionForY(feet);
  let rays=0,upperHits=0;
  for(let row=-10;row<=10;row++)for(let column=-17;column<=17;column++){
    rays++;
    // Sample inside the viewport edges to rule out clip-plane tie cases.
    const u=column/18,v=row/11;
    const direction=forward.map((axis,i)=>axis+tan*(u*aspect*right[i]+v*up[i]));
    const toFloor=direction[1]<0?(eye[1]-UPPER_MIN_Y)*Math.hypot(...direction)/-direction[1]:80;
    const hit=raycast(world,eye,direction,Math.min(80,toFloor));
    if(!hit)continue;
    const owner=physicalRegionAt(...hit.hit);
    if(owner?.kind!=='upper')continue;
    // Respect the four-section extended range in all dimensions.
    if(Math.max(Math.abs(cx-owner.cx),Math.abs(cz-owner.cz),Math.abs(section-1-owner.section))>4)continue;
    upperHits++;
    const band=hit.distance<=48?near:wide;
    const current=band.get(owner.key);
    if(current){
      current.rays++;
      if(current.distance<=hit.distance)continue;
    }
    band.set(owner.key,{key:owner.key,rays:current?.rays??1,screen:[u,v],block:hit.hit,distance:hit.distance});
  }
  return {rays,upperHits,near:[...near.values()],wide:[...wide.values()]};
}
