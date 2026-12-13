import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, chunkCoord, collides, terrainHeight } from '../../src/voxel.mjs';

const [output, witness] = process.argv.slice(2);
const {seed,generator,observer} = JSON.parse(await readFile(witness,'utf8'));
const base = new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const world = new Pack2LiveWorld(base);
const before = JSON.stringify(world.save());
const source = newPlayer(world);
const start = [Math.floor(source.x),source.feet,Math.floor(source.z)];
const end = [Math.floor(observer[0]),observer[1],Math.floor(observer[2])];
const scenes = new Map();
const storage = { getItem:()=>null,setItem(){ throw Error('Original route audit cannot write'); } };
const occupied = (...cell) => Boolean(world.getPack2State(...cell));
const deps = {storage,voxelPick:()=>null,blockAt(...cell){ const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76; },
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
let scene;
world.stagedNonblockCollision = body => scene?.bodyIntersects(body)??false;
function selectScenery(x,feet,z) {
  const cx=chunkCoord(x),cz=chunkCoord(z);
  const caveSection=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2?Math.floor(feet/8):null;
  const key=[cx,cz,caveSection].join(',');
  if(!scenes.has(key)) scenes.set(key,createCandidateScene(seed,generator,
    planEnvironmentalScenery(base,cx,cz,{occupied,caveSection}),deps));
  scene=scenes.get(key);
}
const controller={
  collides(_world,x,feet,z){selectScenery(x,feet,z);return collides(world,x,feet,z);},
  stepPlayer(_world,player,input,dt){
    selectScenery(player.x,player.feet,player.z);
    stepPlayer(world,player,input,dt);
    assert.equal(waterImmersion(world,player),0);
  },
};
function passable(x,feet,z) {
  const point={x:x+.5,feet,z:z+.5};
  return world.get(x,feet,z)===BLOCK.AIR&&world.get(x,feet+1,z)===BLOCK.AIR&&
    !controller.collides(world,point.x,feet,point.z)&&controller.collides(world,point.x,feet-.002,point.z)&&
    waterImmersion(world,point)===0;
}
const key = point => point.join(',');
const edge = (a,b) => [key(a),key(b)].sort().join('/');
const excluded = new Set();
const blocked = [];
const minX=Math.min(start[0],end[0])-20, maxX=Math.max(start[0],end[0])+20;
const minZ=Math.min(start[2],end[2])-22, maxZ=Math.max(start[2],end[2])+22;
assert.ok(passable(...start)&&passable(...end));
function findCourse(){
  const todo=[{point:start,prior:null}];
  const seen=new Set([key(start)]);
  for(let i=0;i<todo.length&&i<16500;i++){
    const row=todo[i],[x,feet,z]=row.point;
    if(key(row.point)===key(end)){
      const route=[];
      for(let step=row;step;step=step.prior)route.push(step.point);
      return route.reverse();
    }
    for(const [dx,dz] of [[-1,0],[0,-1],[0,1],[1,0]])for(const dy of [0,1,-1]){
      const next=[x+dx,feet+dy,z+dz], site=key(next);
      if(seen.has(site)||next[0]<minX||next[0]>maxX||next[2]<minZ||next[2]>maxZ||
         next[1]<2||next[1]>12||excluded.has(edge(row.point,next))||!passable(...next))continue;
      seen.add(site);
      todo.push({point:next,prior:row});
    }
  }
  return null;
}
let route,forward,reverse;
for(let attempt=0;attempt<20;attempt++){
  route=findCourse();
  assert.ok(route,'No grounded travel to the original native scan stance');
  const positions=route.map(([x,feet,z])=>({x,feet,z}));
  forward=traverseRetainedDescent(world,positions,controller);
  reverse=traverseRetainedDescent(world,positions.toReversed(),controller);
  if(forward.ok&&reverse.ok)break;
  const [failure,ordered]=forward.ok?[reverse,route.toReversed()]:[forward,route];
  const from=ordered[failure.reached-1],to=ordered[failure.reached];
  assert.ok(from&&to,JSON.stringify(failure));
  excluded.add(edge(from,to));
  blocked.push({from,to,failure});
}
assert.ok(forward.ok&&reverse.ok,JSON.stringify({forward,reverse,blocked}));
assert.equal(JSON.stringify(world.save()),before);
const result={seed,generator,start,end,route,forward,reverse,terrainSaveExact:true,
  ...(blocked.length?{blocked}:{}),routeSha256:createHash('sha256').update(JSON.stringify(route)).digest('hex')};
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,positions:route.length,forward,reverse}));
