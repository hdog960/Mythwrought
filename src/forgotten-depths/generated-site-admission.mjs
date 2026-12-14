import { BLOCK, collides } from '../voxel.mjs';
import { WORLD_MIN_Y as DEEP_WORLD_MIN_Y, LEGACY_WORLD_MIN_Y } from '../depth.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { candidateAt } from './foundation.mjs';
import { buildGraph } from './graph.mjs';
import { buildDungeonGeometry, CELLS } from './geometry.mjs';
import { furnishDungeon } from './interior.mjs';

const originalLengths = [44];
const extendedLengths = [44, 64, 84, 104, 124];
const maxVolumeSurveys = 12;
const maxRepeatedObstructionRefusals = 96;
const cellOrder = (a,b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2];
const standing = (world,x,y,z) => !collides(world,x+.5,y,z+.5) && collides(world,x+.5,y-.025,z+.5);
const originalDeepstone = (world,x,y,z) => world.get(x,y,z) === BLOCK.DEEPSTONE &&
  world.base.environmentCaves.get(x,y,z) === undefined;

function passageContains(x,y,z,[cx,level,row],passageLength) {
  const distance = x - cx;
  return distance > 0 && distance <= passageLength && y >= level && y <= level + 2 &&
    Math.abs(z-row) <= (distance >= passageLength-3 ? 1 : 0);
}

function passageFits(world,[cx,y,z],passageLength) {
  for (let distance=1;distance<=passageLength;distance++) {
    const x=cx+distance, width=distance>=passageLength-3?1:0;
    for (let dz=-width;dz<=width;dz++) for (let dy=-1;dy<=2;dy++) {
      if (!originalDeepstone(world,x,y+dy,z+dz) ||
          world.base.naturalUnderworldCutAt(x,y+dy+1,z+dz)) return false;
    }
  }
  return true;
}

function firstVolumeObstruction(world,geometry) {
  for (const [low,high,y,z] of geometry.occupiedRuns()) {
    for (let x=low;x<=high;x++) if (!originalDeepstone(world,x,y,z)) return [x,y,z];
  }
  return null;
}

function walksToHub(world,geometry,graph,connection,passageLength) {
  const view=furnishDungeon(geometry,{architectureVersion:6}).view();
  const overlay={seed:world.seed,
    get:(x,y,z)=>passageContains(x,y,z,connection,passageLength)?BLOCK.AIR:
      view.materialAt(x,y,z)??world.get(x,y,z),
    getPack2State:(x,y,z)=>world.getPack2State(x,y,z)
  };
  const [x,feet,z]=connection;
  const entrance=geometry.rooms.find(room=>room.id===graph.entrance);
  const hub=geometry.rooms.find(room=>room.floor===0&&room.role==='hub');
  const stations=[[x-1,feet,z],[x,feet,z],[x+passageLength-1,feet,z],
    [entrance.x,entrance.y+1,entrance.z],[hub.x,hub.y+1,hub.z]];
  const route=[{x:x-1,feet,z}];
  for(let index=1;index<stations.length;index++){
    const previous=stations[index-1];
    const delta=stations[index].map((value,axis)=>value-previous[axis]);
    const steps=Math.max(...delta.map(Math.abs));
    for(let step=1;step<=steps;step++){
      const [x,feet,z]=previous.map((value,axis)=>Math.round(value+delta[axis]*step/steps));
      route.push({x,feet,z});
    }
  }
  return traverseRetainedDescent(overlay,route).ok && traverseRetainedDescent(overlay,route.toReversed()).ok;
}

export function planGeneratedDungeonSite(world,{extended=false,reuseObstructions=false}={}) {
  if (!world.base.lowestUnderworldLanding || world.edits.size || world.pack2Cells.size) return null;
  const connections=Array.from(world.base.generatedUnderworldCutKeys(),key=>key.split(',').map(Number)).sort(cellOrder);
  const layouts=new Map();
  const lengths=extended?extendedLengths:originalLengths;
  const obstructions=[];
  let volumeSurveys=0,repeatedRefusals=0;
  for (const connection of connections) {
    const [x,y,z]=connection;
    if (y>=LEGACY_WORLD_MIN_Y||!standing(world,x,y,z)||!standing(world,x-1,y,z)) continue;
    const candidate=candidateAt(world.seed,x,z);
    if (!candidate) continue;
    let layout=layouts.get(candidate.id);
    if (!layout) {
      const graph=buildGraph(candidate);
      const geometry=buildDungeonGeometry(candidate,graph);
      layout={graph,socket:geometry.entrySocket.cell,...(reuseObstructions&&{geometry})};
      layouts.set(candidate.id,layout);
    }
    const {minX,minY,minZ,maxX,maxY,maxZ}=candidate.bounds;
    const dy=y-layout.socket[1], dz=z-layout.socket[2];
    if(minY+dy<DEEP_WORLD_MIN_Y||maxY+dy>=LEGACY_WORLD_MIN_Y)continue;
    for(const passageLength of lengths){
      if(!passageFits(world,connection,passageLength))continue;
      const socket=[x+passageLength,y,z], dx=socket[0]-layout.socket[0];
      // A previously measured obstruction is still in the same unedited world.
      // The original occupied shape proves whether the proposed translation intersects it.
      if(reuseObstructions&&obstructions.some(([x,y,z])=>layout.geometry.cell(x-dx,y-dy,z-dz)!==CELLS.outside)){
        if(++repeatedRefusals===maxRepeatedObstructionRefusals)return null;
        continue;
      }
      if(volumeSurveys===maxVolumeSurveys)return null;
      volumeSurveys++;
      const bounds={minX:minX+dx,minY:minY+dy,minZ:minZ+dz,maxX:maxX+dx,maxY:maxY+dy,maxZ:maxZ+dz};
      const geometry=buildDungeonGeometry({...candidate,x:candidate.x+dx,z:candidate.z+dz,bounds},layout.graph);
      const obstruction=firstVolumeObstruction(world,geometry);
      if(obstruction){
        if(reuseObstructions)obstructions.push(obstruction);
        continue;
      }
      if(!walksToHub(world,geometry,layout.graph,connection,passageLength))continue;
      return Object.freeze({region:Object.freeze([candidate.rx,candidate.rz]),graphDigest:layout.graph.digest,
        connection:Object.freeze(connection),approach:Object.freeze([Object.freeze([x-1,y,z])]),
        socket:Object.freeze(socket),offset:Object.freeze([dx,dy,dz])});
    }
  }
  return null;
}
