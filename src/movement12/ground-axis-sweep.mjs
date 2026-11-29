// Continuous horizontal axis sweep for the original player's physical body.
// This uses original authored cell geometry, not a replacement walking engine.
// Host still owns completeness of mounted overlays and resident region data.
import {BLOCK,BODY_RADIUS,BODY_HEIGHT} from '../voxel.mjs';
import {isPack2LiveId,pack2ShapeOf} from '../pack2-integration.mjs';
import {isBiome130BlockId,biome130Block} from '../biome130-registry.mjs';
import {isMountainV8Flora,mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {VEILREACH_GRASS_ID,veilreachGrass} from '../veilreach/flora.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y,physicalRegionAt} from '../world-height.mjs';
import {FULL_CUBE,validateShape} from '../voxel-shape-interactions.mjs';
const EPS=1e-5, CONTACT=.002;
function bounds(a,b){
 if(!a||!b||![a.x,a.z,a.feet,b.x,b.z,b.feet].every(Number.isFinite)||
    a.feet!==b.feet||a.x!==b.x&&a.z!==b.z||
    Math.hypot(b.x-a.x,b.z-a.z)>.050000001||
    a.feet<PHYSICAL_MIN_Y||a.feet+BODY_HEIGHT>PHYSICAL_MAX_Y+1+EPS||
    Math.max(Math.abs(a.x),Math.abs(a.z),Math.abs(b.x),Math.abs(b.z))>=1e7)
  throw new TypeError('invalid bounded axis segment');
 return [Math.min(a.x,b.x)-BODY_RADIUS,a.feet,Math.min(a.z,b.z)-BODY_RADIUS,
  Math.max(a.x,b.x)+BODY_RADIUS,a.feet+BODY_HEIGHT,Math.max(a.z,b.z)+BODY_RADIUS];
}
function cells(box,visit){
 for(let x=Math.floor(box[0]+EPS);x<=Math.floor(box[3]-EPS);x++)
  for(let y=Math.floor(box[1]+EPS);y<=Math.floor(box[4]-EPS);y++)
   for(let z=Math.floor(box[2]+EPS);z<=Math.floor(box[5]-EPS);z++)visit(x,y,z);
}
const overlap=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-EPS&&a[i+3]>b[i]+EPS);
export function sweptGroundRegionKeys(a,b){
 const box=bounds(a,b);box[1]=Math.max(PHYSICAL_MIN_Y,box[1]-CONTACT);
 const keys=new Set();cells(box,(x,y,z)=>{const region=physicalRegionAt(x,y,z);if(!region)throw Error('region unknown');keys.add(region.key);});
 return Object.freeze([...keys].sort());
}
function cellBoxes(world,x,y,z){
 const id=world.get(x,y,z);
 if(id===BLOCK.AIR)return [];
 if(!Number.isInteger(id))throw Error('unverified cell');
 let shape;
 if(isPack2LiveId(id)){
  const state=world.getPack2State?.(x,y,z);
  if(!state)throw Error('missing Pack2 state');
  if(id===76)return [];
  shape=pack2ShapeOf(id,state);
 }else if(id===VEILREACH_GRASS_ID)shape=veilreachGrass;
 else if(isMountainV8Flora(id))shape=mountainV8Material(id);
 else if(isBiome130BlockId(id))shape=biome130Block(id,world.rotationAt?.(x,y,z)??0);
 else shape=FULL_CUBE;
 if(shape.solid===false&&!isPack2LiveId(id))return [];
 if(!validateShape(shape))throw Error('unverified cell shape');
 return shape.boxes.map(b=>b.map((v,i)=>v+[x,y,z][i%3]));
}
export function checkGroundAxisSweep(world,a,b){
 try{
  const body=bounds(a,b),scan=[...body];scan[1]=Math.max(PHYSICAL_MIN_Y,scan[1]-CONTACT);
  const boxes=[];cells(scan,(x,y,z)=>boxes.push(...cellBoxes(world,x,y,z)));
  if(boxes.some(box=>overlap(body,box)))return 'collision';
  // An axis sweep's union is exactly its traversed body volume.
  if(world.pack3Runtime?.size?.()>0){
   const q=world.pack3Runtime.playerFits(body);
   if(typeof q?.fits!=='boolean')return 'geometry-unverified';
   if(!q.fits)return 'collision';
  }
  for(const key of ['manual14Collision','pack5Collision','stagedNonblockCollision']){
   if(typeof world[key]!=='function')continue;
   const hit=world[key](body);
   if(typeof hit!=='boolean')return 'geometry-unverified';
   if(hit)return 'collision';
  }
  // A support interval is the range of axis centers for which the original
  // near-contact probe intersects a physical terrain box. Union must cover
  // the entire segment; disjoint/touching intervals leave an unsupported gap.
  const axis=a.x!==b.x?0:2,other=axis===0?2:0;
  const start=Math.min(axis===0?a.x:a.z,axis===0?b.x:b.z);
  const end=Math.max(axis===0?a.x:a.z,axis===0?b.x:b.z);
  const intervals=boxes.filter(box=>body[other]<box[other+3]-EPS&&body[other+3]>box[other]+EPS&&
   a.feet-CONTACT<box[4]-EPS&&a.feet+BODY_HEIGHT-CONTACT>box[1]+EPS)
   .map(box=>[box[axis]-BODY_RADIUS+EPS,box[axis+3]+BODY_RADIUS-EPS])
   .sort((x,y)=>x[0]-y[0]);
  let reach=start;
  for(const [lo,hi] of intervals){
   if(hi<=reach)continue;
   if(lo>=reach)break;
   reach=hi;if(reach>end)return 'clear';
  }
  // Overlay-only support has no continuous interval proof yet. Fail closed.
  return 'unsupported';
 }catch{return 'geometry-unverified';}
}
