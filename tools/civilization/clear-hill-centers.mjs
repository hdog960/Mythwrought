// Hill centres for one exact original at its source turn, nominated from the survey's own natural ground.
// Read-only and advisory. A named landmark, an old seeded landmark post or water is never a clearing candidate, so ground that
// touches one is not nominated. The stock tree, cut, fill, water, owner, door and road checks still decide every nominated pose.
import {chooseInstitutionHillBase} from '../../src/civilization/institution-hill-base-pick.mjs';
import {claimedColumns} from './plan-initial-prestige-frontage.mjs';
import {chunkCoord} from '../../src/voxel.mjs';

const steps={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},approach=5,rampReach=8;
// Seeded surface landmarks (Forest rune circles, moonwells and lantern groves, and their Snow and Desert kin) publish only their
// three-high walk-in. Every landmark block stands within four columns of it.
const surfaceReach=4;

/** Names what a refused cell belongs to, or touches: a landmark kind, an old landmark post, a seeded grove or a surface landmark. */
export function hillRefusalOwner(world,at){
 if(!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger))return null;
 const [x,y,z]=at,records=new Map();
 if(!claimedColumns(world.base,x-1,z-1,x+1,z+1,world,undefined,undefined,true,records))return 'unread-owner';
 const kinds=(a,b,c)=>[...new Set((records.get(a+','+c)??[]).filter(r=>!r.plan||r.plan.cells.some(q=>q[0]===a&&q[1]===b&&q[2]===c)).map(r=>r.kind))].sort().join('+');
 const own=kinds(x,y,z);if(own)return own;
 const near=[[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,-1,0],[0,1,0]].map(([a,b,c])=>kinds(x+a,y+b,z+c)).find(Boolean);
 if(near)return 'beside '+near;
 for(let a=-surfaceReach;a<=surfaceReach;a++)for(let c=-surfaceReach;c<=surfaceReach;c++)for(let b=-7;b<=3;b++)
  if(world.base.surfaceLandmarkReserved?.(x+a,y+b,z+c))return 'surface-landmark';
 return null;
}

/** 0: the door steps onto natural ground inside the stock five-step lane. 1: it needs a bounded downhill ramp. Null: neither. */
function doorRamp({at,facing},[x,y,z],groundAt){
 const [dx,dz]=steps[facing]??[];if(dx===undefined)return null;
 const top=i=>groundAt(x+at[0]+dx*i,z+at[2]+dz*i),pad=y-1;let feet=y+at[1];
 for(let i=1;i<=approach;i++){
  const natural=top(i);if(natural===null&&i>1)return null;
  // The stock Mountain bench steps down two, then four, outside its one-column setback.
  const ground=i===1?pad:i===2?Math.max(natural,pad-2):i===3?Math.max(natural,pad-4):natural,next=Math.max(ground+1,i<4?y+at[1]-i:ground+1);
  if(next-feet>1||next-ground-1>4)return null;
  if(feet-next>1){for(let j=2;j<=rampReach;j++){const land=top(i-1+j);if(land===null)return null;if(land+1<=feet&&land+1>=feet-j)return 1;}return null;}
  feet=next;
 }
 return 0;
}

/** Up to `limit` spaced centres: doors that need no ramp first, then least terrain work. Null when the landmark owners cannot be read. */
export function nominateClearHillCenters(world,contract,terrain,{isReserved=()=>false,limit=6,spacing=10,stride=2}={}){
 if(!terrain||!contract?.orientations?.includes(0)||!contract.entrances?.length)return null;
 const [w,,d]=contract.dimensions,{top,missing,size,startX,startZ}=terrain;
 const index=indexHillLandmarks(world,contract,terrain);
 if(!index)return null;
 const {margin,inside,sum,marks}=index;
 const groundAt=(x,z)=>{const u=x-startX,v=z-startZ;return !inside(u,v)||isReserved(x,z)||sum(marks,u,v,u+1,v+1)||sum(missing,u,v,u+1,v+1)?null:top[v*size+u];};
 const poses=[],refusals={landmark:0,bearing:0,door:0};
 for(let v=margin;v+d+margin<=size;v+=stride)for(let u=margin;u+w+margin<=size;u+=stride){
  const x=startX+u,z=startZ+v;
  if([[x-margin,z-margin],[x+w+margin-1,z-margin],[x-margin,z+d+margin-1],[x+w+margin-1,z+d+margin-1]].some(([a,b])=>isReserved(a,b)))continue;
  if(sum(marks,u-margin,v-margin,u+w+margin,v+d+margin)){refusals.landmark++;continue;}
  if(groundAt(x+Math.floor(w/2),z+Math.floor(d/2))===null){refusals.bearing++;continue;}
  const base=chooseInstitutionHillBase(terrain,{x,z,width:w,depth:d,preferredBaseY:0,permitSparse:true});
  if(!base){refusals.bearing++;continue;}
  const ramps=contract.entrances.map(e=>doorRamp(e,[x,base.baseY,z],groundAt));if(ramps.includes(null)){refusals.door++;continue;}
  // An unread column is usually a tree the stock step must prove whole and clear, so it costs more than one block of earth.
  poses.push({center:[x+Math.floor(w/2),base.baseY,z+Math.floor(d/2)],ramps:ramps.filter(Boolean).length,work:base.terrainEditsEstimate+base.unknown*20});
 }
 poses.sort((a,b)=>a.ramps-b.ramps||a.work-b.work||a.center[0]-b.center[0]||a.center[2]-b.center[2]);
 const chosen=[];for(const p of poses){if(chosen.length>=limit)break;if(chosen.every(c=>Math.max(Math.abs(c.center[0]-p.center[0]),Math.abs(c.center[2]-p.center[2]))>=spacing))chosen.push(p);}
 return {centers:chosen.map(p=>p.center),poses:poses.length,refusals};
}

/** District, original voxel and surface landmark columns for one unchanged natural survey. */
export function indexHillLandmarks(world,contract,terrain){
 const {missing,size,stride:row,startX,startZ}=terrain,owners=new Map();
 // Setback plus the face beside it: stock fill and cut checks read exactly that far for a landmark.
 const margin=(contract.setbacks??1)+1;
 if(typeof world.base.surfaceLandmarkReserved!=='function'||
   !claimedColumns(world.base,startX-margin,startZ-margin,startX+size+margin,startZ+size+margin,world,owners,undefined,true))return null;
 const inside=(u,v)=>u>=0&&v>=0&&u<size&&v<size,sum=(table,l,t,r,b)=>table[b*row+r]-table[b*row+l]-table[t*row+r]+table[t*row+l];
 // A walk-in is protected, so inside the window only a column without bearing can hold one; every third height finds its three cells.
 const surface=new Set();
 for(let v=-surfaceReach;v<size+surfaceReach;v++)for(let u=-surfaceReach;u<size+surfaceReach;u++){
  if(inside(u,v)&&!sum(missing,u,v,u+1,v+1))continue;
  let y=3;while(y<=27&&!world.base.surfaceLandmarkReserved(startX+u,y,startZ+v))y+=3;
  if(y<=27)for(let b=v-surfaceReach;b<=v+surfaceReach;b++)for(let a=u-surfaceReach;a<=u+surfaceReach;a++)if(inside(a,b))surface.add(b*size+a);
 }
 // Some Wilds landmarks have authored cells beyond the protected walk-in.
 // Include the actual generator footprint, including negative chunk coordinates.
 for(let cz=chunkCoord(startZ);cz<=chunkCoord(startZ+size-1);cz++)
  for(let cx=chunkCoord(startX);cx<=chunkCoord(startX+size-1);cx++)
   for(const [x,,z] of world.base.wildsLandmarkCellsInChunk?.(cx,cz)??[])
    if(inside(x-startX,z-startZ))owners.set(x+','+z,'landmark');
 const marks=new Uint32Array(row*row);
 for(let v=0;v<size;v++)for(let u=0;u<size;u++){const at=(v+1)*row+u+1;marks[at]=marks[at-1]+marks[at-row]-marks[at-row-1]+Number(owners.get(startX+u+','+(startZ+v))==='landmark'||surface.has(v*size+u));}
 return {margin,inside,sum,marks,owners};
}
