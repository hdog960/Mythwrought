import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createAetherwildsProvider } from '../../src/aetherwilds/provider.mjs';
import { createComposedWorld } from '../../src/aetherwilds/composed-world.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { SURVEYED_AETHERWILDS_GATEWAY_SEED as seed } from '../../src/world-ascension/aetherwilds-gateway.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { raycastShapes } from '../../src/voxel-shape-interactions.mjs';
import { RESOURCE_FAMILIES10 } from '../../src/aetherwilds/content-ten.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a new native cave mining survey report path');
const original=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
const terrain=createAetherwildsArrival(seed,{generator});
const relevant=RESOURCE_FAMILIES10.filter(row=>['fungal-stone','mire-mineral','sun-stone'].includes(row.id));
const {ranges}=JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v877-aetherwilds-native-flora.json', import.meta.url)));
const offsets=[[1,0],[-1,0],[0,1],[0,-1]];
const key=cell=>cell.join(',');
const position=([x,feet,z])=>({x,feet,z});
const stance=(world,[x,y,z])=>!collides(world,x+.5,y,z+.5)&&collides(world,x+.5,y-.002,z+.5);
const visual=(x,y,z)=>terrain.material(terrain.getVisual(x,y,z))??null;
const floor=(entrance,x)=>Math.floor(entrance.from+(entrance.to-entrance.from)*Math.min(200,x-entrance.start)/200);
const protectedRamp=([x,,z])=>{
  const ramp=original.entrance(Math.floor(x/256),Math.floor(z/256));
  return ramp&&x>=ramp.start-2&&x<=ramp.end+5&&Math.abs(z-ramp.z)<=4;
};
function routes(world,course){
  const forward=traverseRetainedDescent(world,course.map(position));
  if(!forward.ok)return {forward,reverse:null};
  const reverse=traverseRetainedDescent(world,course.toReversed().map(position));
  return {forward,reverse};
}
function search(family,entrance){
  const earliest=entrance.start-1;
  const initial=Array.from({length:entrance.end-earliest+1},(_,index)=>{
    const x=earliest+index;
    return [x,index===0?entrance.from+1:floor(entrance,x)+1,entrance.z];
  });
  const native=routes(terrain.world,initial);
  if(!native.forward.ok||!native.reverse?.ok)return {states:0,refusal:'cannot traverse original ramp',native};
  const end=initial.at(-1),queue=[{cell:end,prior:null}],known=new Set([key(end)]),tested=new Set();
  let examined=0;
  while(queue.length&&examined<550){
    const node=queue.shift(),[x,y,z]=node.cell;
    examined++;
    if(terrain.biomeAt(x,z)===family.biome){
      for(const [dx,dz] of offsets)for(const dy of [1,0,2,-1])for(const distance of [1,2,3]){
        const cell=[x+distance*dx,y+dy,z+distance*dz];
        const sampleKey=key(node.cell)+'/'+key(cell);
        if(tested.has(sampleKey)||protectedRamp(cell)||terrain.biomeAt(cell[0],cell[2])!==family.biome)continue;
        tested.add(sampleKey);
        if(original.cell(...cell)!==family.material||visual(...cell)?.id!==family.material)continue;
        const eye=[x+.5,y+1.55,z+.5], aim=cell.map(value=>value+.5);
        const vector=aim.map((value,index)=>value-eye[index]), reach=Math.hypot(...vector);
        const hit=raycastShapes(eye,vector.map(value=>value/reach),visual,4.5);
        if(!hit||key(hit.cell)!==key(cell))continue;
        const cut={get:(X,Y,Z)=>X===cell[0]&&Y===cell[1]&&Z===cell[2]?BLOCK.AIR:terrain.world.get(X,Y,Z)};
        if(!stance(cut,node.cell))continue;
        const tail=[];
        for(let step=node;step?.prior;step=step.prior)tail.unshift(step.cell);
        const course=[...initial,...tail];
        const intact=routes(terrain.world,course);
        if(!intact.forward.ok||!intact.reverse?.ok)continue;
        const after=routes(cut,course);
        if(!after.forward.ok||!after.reverse?.ok)continue;
        return {states:examined,native,site:{cell,stance:node.cell,aim,distance:hit.distance,ramp:entrance,course,intact,after}};
      }
    }
    for(const [dx,dz] of offsets)for(const dy of [0,-1,1]){
      const outside=[x+dx,y+dy,z+dz],k=key(outside);
      if(known.has(k)||Math.abs(outside[0]-end[0])>16||Math.abs(outside[2]-end[2])>16||
         Math.abs(outside[1]-end[1])>8||!stance(terrain.world,outside))continue;
      const edge=routes(terrain.world,[node.cell,outside]);
      if(!edge.forward.ok||!edge.reverse?.ok)continue;
      known.add(k);queue.push({cell:outside,prior:node});
    }
  }
  return {states:examined,refusal:queue.length?'position cap':'original ramp component exhausted',testedRays:tested.size,native};
}
const results=[];
for(const family of relevant){
  const {center}=ranges.find(row=>row.biome===family.biome);
  const entrances=[];
  const [i0,j0]=center.map(value=>Math.floor(value/256));
  for(let j=j0-3;j<=j0+3;j++)for(let i=i0-3;i<=i0+3;i++){
    const entrance=original.entrance(i,j);
    if(entrance&&terrain.biomeAt(entrance.end+5,entrance.z)===family.biome)entrances.push(entrance);
  }
  entrances.sort((a,b)=>Math.hypot(a.end-center[0],a.z-center[1])-Math.hypot(b.end-center[0],b.z-center[1]));
  const tried=[];
  let site=null;
  for(const entrance of entrances.slice(0,10)){
    const {site:found,...review}=search(family,entrance);
    tried.push({ramp:[entrance.start,entrance.z,entrance.from,entrance.to],...review});
    if(found){site=found;break;}
  }
  console.log(JSON.stringify({family:family.id,eligibleRamps:entrances.length,tested:tried.length,site:site?.cell,witness:site?.course.length}));
  results.push({family,center,eligibleRamps:entrances.length,tried,site});
}
await writeFile(output,JSON.stringify({seed,generator,results,terrainUnchanged:terrain.harvestRevision()===0,
  scope:'All-resident read-only controller preflight on original ramps and connected cave cells. Hypothetical support check only after deposit removal.'},null,2)+'\n',{flag:'wx'});
