import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, collides, terrainHeight } from '../../src/voxel.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';

const [output, originalPath, qualification] = process.argv.slice(2);
assert.ok(output && originalPath && qualification, 'Pass the exact original spillway route, course ID and a fresh report path');
const original = JSON.parse(await readFile(originalPath, 'utf8')).find(row => row.qualification === qualification);
assert.ok(original?.saveUnchanged);
const { seed, generator, approach } = original;
const goal = [Math.floor(approach.x), approach.lower, Math.floor(approach.z)];
const exact = [approach.x - .5, approach.lower, approach.z - .5];
const base = new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const live = new Pack2LiveWorld(base);
const initial = JSON.stringify(live.save());
const deny = () => { throw Error('Read-only original surface survey'); };
const storage = { getItem:()=>null, setItem:deny, removeItem:deny };
const world = mountClosedV41Entrance(live,storage);
const spawn = newPlayer(world);
const start=[Math.floor(spawn.x),spawn.feet,Math.floor(spawn.z)];
const scenes=new Map();
const occupied=(x,y,z)=>Boolean(world.getPack2State(x,y,z));
const deps={storage,voxelPick:()=>null,
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
let scene;
world.stagedNonblockCollision=body=>scene?.bodyIntersects(body)??false;
function selectScene(x,feet,z){
  const cx=Math.floor(x/16),cz=Math.floor(z/16);
  const belowSurface=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2;
  const caveSection=belowSurface?Math.floor(feet/8):null;
  const key=[cx,cz,caveSection].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,
    planEnvironmentalScenery(base,cx,cz,{occupied,caveSection}),deps));
  scene=scenes.get(key);
}
const key=point=>point.join(',');
const edge=(a,b)=>[key(a),key(b)].sort().join('/');
const checked=new Map(),excluded=new Set();
function isDry(point){
  const id=key(point);
  if(!checked.has(id)){
    const [vx,feet,vz]=point,x=vx+.5,z=vz+.5;
    let usable=feet>=terrainHeight(vx,vz,seed)-2||id===key(goal)||id===key(start);
    if(usable){
      selectScene(x,feet,z);
      usable=!collides(world,x,feet,z)&&collides(world,x,feet-.002,z)&&waterImmersion(world,{x,feet,z})===0;
    }
    checked.set(id,usable);
  }
  return checked.get(id);
}
const moves=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
function priority(point){return Math.hypot(point[0]-goal[0],point[2]-goal[2]);}
function push(heap,row){
  let index=heap.length;
  heap.push(row);
  while(index>0){
    const parent=(index-1)>>1;
    if(heap[parent].score<=row.score)break;
    heap[index]=heap[parent]; index=parent;
  }
  heap[index]=row;
}
function pop(heap){
  const first=heap[0],last=heap.pop();
  if(!heap.length)return first;
  let index=0;
  while(index*2+1<heap.length){
    let child=index*2+1;
    if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;
    if(heap[child].score>=last.score)break;
    heap[index]=heap[child]; index=child;
  }
  heap[index]=last;
  return first;
}
function search(){
  const first={point:start,cost:0,score:priority(start),prior:null};
  const heap=[first],best=new Map([[key(start),first]]);
  const west=Math.min(start[0],goal[0])-64,east=Math.max(start[0],goal[0])+64;
  const north=Math.min(start[2],goal[2])-64,south=Math.max(start[2],goal[2])+64;
  while(heap.length&&best.size<90000){
    const row=pop(heap), id=key(row.point);
    if(best.get(id)!==row)continue;
    const [x,feet,z]=row.point;
    if(id===key(goal)){
      const route=[];
      for(let next=row;next;next=next.prior)route.push(next.point);
      return route.reverse();
    }
    for(const [dx,dz] of moves){
      const nx=x+dx,nz=z+dz;
      if(nx<west||nx>east||nz<north||nz>south)continue;
      for(const dy of [0,1,-1]){
        const point=[nx,feet+dy,nz],next=key(point);
        const cost=row.cost+Math.hypot(dx,dz)+.11*Math.abs(dy);
        if((best.get(next)?.cost??Infinity)<=cost||excluded.has(edge(point,row.point))||!isDry(point))continue;
        const node={point,cost,score:cost+1.04*priority(point),prior:row};
        best.set(next,node);
        push(heap,node);
      }
    }
  }
  return null;
}
const mapped=route=>route.map(([x,feet,z])=>({x,feet,z}));
const controller={collides,stepPlayer(world,pose,input,seconds){
  selectScene(pose.x,pose.feet,pose.z);
  return stepPlayer(world,pose,input,seconds);
}};
assert.ok(isDry(start)&&isDry(goal),JSON.stringify({start,goal}));
const rejected=[];
let found=false;
for(let attempt=0;attempt<24;attempt++){
  const route=search();
  assert.ok(route,JSON.stringify({start,goal,checked:checked.size,rejected}));
  selectScene(start[0]+.5,start[1],start[2]+.5);
  const forward=traverseRetainedDescent(world,mapped(route),controller);
  selectScene(goal[0]+.5,goal[1],goal[2]+.5);
  const backward=traverseRetainedDescent(world,mapped(route.toReversed()),controller);
  if(forward.ok&&backward.ok){
    found=true;
    assert.equal(JSON.stringify(live.save()),initial);
    assert.deepEqual(world.pack2Snapshot().cells,[]);
    const exactRoute = [...route, exact];
    selectScene(start[0]+.5,start[1],start[2]+.5);
    const exactForward=traverseRetainedDescent(world,mapped(exactRoute),controller);
    selectScene(exact[0]+.5,exact[1],exact[2]+.5);
    const exactReverse=traverseRetainedDescent(world,mapped(exactRoute.toReversed()),controller);
    assert.ok(exactForward.ok&&exactReverse.ok,JSON.stringify({exactForward,exactReverse,exact}));
    assert.equal(JSON.stringify(live.save()),initial);
    assert.deepEqual(world.pack2Snapshot().cells,[]);
    const report={seed,generator,qualification,approach,spawn,route:exactRoute,
      routeSha256:createHash('sha256').update(JSON.stringify(exactRoute)).digest('hex'),
      checked:checked.size,rejected,forward:exactForward,reverse:exactReverse,terrainAndPack2Exact:true};
    await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({seed,generator,qualification,spawn:start,goal,exact,route:exactRoute.length,
      forward:exactForward,reverse:exactReverse,rejected:rejected.length}));
    break;
  }
  const failed = forward.ok ? backward : forward;
  const oriented = forward.ok ? route.toReversed() : route;
  const failure = failed.reached;
  assert.ok(failure > 0 && failure < oriented.length, JSON.stringify({forward,backward}));
  const banned=edge(oriented[failure-1],oriented[failure]);
  assert.ok(!excluded.has(banned));
  rejected.push({banned,forward,backward});
  excluded.add(banned);
}
assert.ok(found,JSON.stringify({start,goal,checked:checked.size,rejected}));
