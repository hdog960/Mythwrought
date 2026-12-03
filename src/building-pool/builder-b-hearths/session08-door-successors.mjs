// Same-ID isolated door overlay; the original candidate remains immutable.
// The legacy validator requires an empty walkable portal voxel. Do not register
// these conditional occupancy cells as ordinary static placements or alter saves.
import {getHearthsSession02Houses} from './session02-houses.mjs';
import {getHearthsSession03Houses} from './session03-houses.mjs';
import {getHearthsSession04Houses} from './session04-houses.mjs';
import {getHearthsSession05Houses} from './session05-houses.mjs';
import {getHearthsSession06Buildings} from './session06-buildings.mjs';
import {getHearthsSession07Houses} from './session07-houses.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
import {BODY_RADIUS,BODY_HEIGHT} from '../../voxel.mjs';
const key=a=>a.join(',');
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const inside=(r,x,z)=>r&&x>=r.min[0]&&x<r.max[0]&&z>=r.min[2]&&z<r.max[2];
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const translate=(b,p)=>b.map((v,i)=>v+p[i%3]);
const body=(x,feet,z)=>[x-BODY_RADIUS,feet,z-BODY_RADIUS,x+BODY_RADIUS,feet+BODY_HEIGHT,z+BODY_RADIUS];
const finiteBox=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3]);
const full=Object.freeze([0,0,0,1,1,1]);
const descriptorCache=new Map();
function panel(yaw,open){const k=yaw+':'+open;if(!descriptorCache.has(k))descriptorCache.set(k,resolvePack2BuilderAsset('pack2:020',yaw,{open}));return descriptorCache.get(k);}
export function hearthsDoorBoxes(door,open){
 if(typeof open!=='boolean')throw Error('Invalid paired door state');
 const shape=panel(door.yaw,open);
 return door.cells.flatMap(p=>shape.shape.boxes.map(b=>translate(b,p)));
}
export function hearthsDoorCrossing(door,offset=door.openOffset){
 if(!Number.isFinite(offset)||Math.abs(offset)>.5-BODY_RADIUS)throw Error('Invalid crossing offset');
 const [x,y,z]=door.portalAt,[dx,dz]=door.axis;
 return body(x+.5+Math.abs(dz)*offset,y,z+.5+Math.abs(dx)*offset);
}
// Swept body along the straight crossing, not a sampled center-only test.
export function hearthsDoorCrossingSweep(door,offset=door.openOffset){
 const a=hearthsDoorCrossing(door,offset),[dx,dz]=door.axis;
 return [a[0]-Math.abs(dx),a[1],a[2]-Math.abs(dz),a[3]+Math.abs(dx),a[4],a[5]+Math.abs(dz)];
}
export function buildHearthsDoorSuccessor(original){
 const map=new Map(original.placements.map(p=>[key(p.at),p])),walk=new Set(original.walkable.map(key)),rooms=new Map(original.rooms.map(r=>[r.id,r]));
 const doors=[],restored=[],claimed=new Set();
 for(const portal of original.portals){
  const [x,y,z]=portal.at;
  const axis=directions.find(([dx,dz])=>{const a=[x-dx,z-dz],b=[x+dx,z+dz];return (portal.from==='outside'?a[0]===x&&a[1]===0:inside(rooms.get(portal.from),...a))&&inside(rooms.get(portal.to),...b)&&walk.has(key([a[0],y,a[1]]))&&walk.has(key([b[0],y,b[1]]));});
  if(!axis)throw Error('No authentic portal approach '+original.id+' '+key(portal.at));
  const leaves=original.placements.filter(p=>p.role==='door'&&p.mount?.[0]===x&&p.mount?.[1]===z);
  if(leaves.length!==1)throw Error('Missing unique historical stowed leaf');
  const old=leaves[0],jamb=map.get(key([old.at[0],3,old.at[2]]));
  const solidStoneJamb=jamb?.asset==='live:stone'&&jamb.occupancy?.kind==='full-cell';
  if(!jamb||!['wall','partition'].includes(jamb.role)||(!solidStoneJamb&&!['live:wood','pack1:006','pack2:013','pack5:080'].includes(jamb.asset)))throw Error('Unknown historical jamb material '+original.id+' '+key(old.at));
  const cells=[[x,y,z],[x,y+1,z]];
  if(cells.some(c=>map.has(key(c))||claimed.has(key(c))))throw Error('Portal overlay occupancy conflict');
  cells.forEach(c=>claimed.add(key(c)));
  const [dx,dz]=axis;
  const yawOptions=dx!==0?[1,3]:[0,2];
  // Pick a hinge that opens toward the former stowed side when possible.
  const oldSide=dx!==0?old.at[2]-z:old.at[0]-x;
  const yaw=oldSide>0?yawOptions[1]:yawOptions[0];
  const openOffset=yaw===0||yaw===1?.10:-.10;
  const door={id:original.id+'#portal:'+key(portal.at),portalAt:[...portal.at],axis:[...axis],cells,yaw,openOffset,asset:'pack2:020',initialOpen:true,sourceStowedAt:[...old.at],from:portal.from,to:portal.to};
  // Restore the exact material and role from the same original jamb column.
  restored.push({...jamb,at:[...old.at]});doors.push(door);
 }
 const restore=new Map(restored.map(p=>[key(p.at),p]));
 const staticPlacements=original.placements.map(p=>restore.get(key(p.at))??p);
 const obstacles=new Set(staticPlacements.map(p=>key(p.at)));
 for(const r of original.footprintReservations??[])for(const p of r.extraCells)obstacles.add(key(p));
 for(const d of doors){
  const sweep=hearthsDoorCrossingSweep(d);
  if(hearthsDoorBoxes(d,true).some(b=>overlap(b,sweep)))throw Error('Open producer geometry blocks crossing '+d.id);
  if(!hearthsDoorBoxes(d,false).some(b=>overlap(b,sweep)))throw Error('Closed producer geometry does not block crossing '+d.id);
  // Entire intersecting unit-cell neighborhood checked conservatively. Any
  // unrelated occupied static cell rejects the candidate; no guessed AABB.
  for(let x=Math.floor(sweep[0]);x<Math.ceil(sweep[3]);x++)for(let y=Math.floor(sweep[1]);y<Math.ceil(sweep[4]);y++)for(let z=Math.floor(sweep[2]);z<Math.ceil(sweep[5]);z++)if(obstacles.has(key([x,y,z]))&&overlap(sweep,translate(full,[x,y,z])))throw Error('Static approach obstructed '+d.id+' '+key([x,y,z]));
 }
 return {id:original.id,original,staticPlacements,doors,restoredJambs:restored,quotaDelta:0,worldPlacement:false,liveIntegration:false,sourceKind:'hearths-paired-door-overlay-v1'};
}
export function getHearthsDoorSuccessors(){return [getHearthsSession02Houses(),getHearthsSession03Houses(),getHearthsSession04Houses(),getHearthsSession05Houses(),getHearthsSession06Buildings(),getHearthsSession07Houses()].flat().map(buildHearthsDoorSuccessor);}
// Atomic source-only two-panel state transition. No state is changed if any
// current actor intersects the proposed closed geometry. Does not certify
// continuous hinge animation or host save/input integration.
export function transitionHearthsDoor(door,currentOpen,actors=[]){
 if(typeof currentOpen!=='boolean'||!Array.isArray(actors)||!actors.every(finiteBox))throw Error('Invalid door transition');
 const open=!currentOpen,boxes=hearthsDoorBoxes(door,open);
 if(actors.some(a=>boxes.some(b=>overlap(a,b))))return {ok:false,open:currentOpen,reason:'occupied-destination'};
 return {ok:true,open,panels:door.cells.map(at=>({at:[...at],asset:door.asset,rotation:door.yaw,open}))};
}
