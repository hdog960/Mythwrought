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
import { auditGatewayConnectors } from '../../dev-recovery/aetherwilds-gateway-connectors.mjs';
import { gatewayBlueprint } from '../../src/aetherwilds/gateway.mjs';
import { observeAetherwildsPedestal } from '../../src/world-ascension/aetherwilds-relic-claim.mjs';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR } from '../../src/environment-ground.mjs';

const args = process.argv.slice(2);
const sharedSurvey = args.includes('--surveyed-frontier');
const [output, originalPath] = args.filter(arg => arg !== '--surveyed-frontier');
assert.ok(output, 'Pass a fresh gateway route output path');
if (sharedSurvey) assert.equal(originalPath, undefined, 'Use the original surveyed gateway for this replay');
const original = originalPath ? JSON.parse(await readFile(originalPath, 'utf8')) : null;
if (original) assert.ok(original.naturalThresholds && original.schema1Reopened);
const seed = original?.seed ?? -757;
const generator = original?.generator ?? (sharedSurvey ? WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR :
  WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR);
const previousGenerator = original?.previousGenerator ?? 'mythwrought-world-ascension-v48';
const exposed = original ? [[original.surface.x, original.surface.feet, original.surface.z]] : [
  [121,2,204], [121,1,203], [120,1,202], [120,0,201], [119,0,200],
  [119,-1,199], [118,-1,198], [118,-2,197], [118,-3,196],
];
const [goal] = exposed;
const anchor = original?.anchor ?? { x: 104, feet: -27, z: 161 };
const bounds = original ? [4,251,4,251,-47,33] : [60,160,110,210,-35,10];
const base = new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const live = new Pack2LiveWorld(base);
const initial = JSON.stringify(live.save());
const deny = () => { throw Error('Read-only original surface survey'); };
const storage = { getItem:()=>null, setItem:deny, removeItem:deny };
const world = mountClosedV41Entrance(live,storage);
const spawn = newPlayer(world);
const site=base.aetherwildsGatewaySite;
if (original) assert.deepEqual(site, original.site);
else assert.equal(site.id, 'aw:gateway:v2:-757:96:-28:155');
assert.ok(site.artifactEligible);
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
    const blueprint=gatewayBlueprint();
    const originalWorld=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,previousGenerator)));
    const originalMaterials=[...new Set(blueprint.cells.map(cell=>'aw:'+cell.material))]
      .map(id=>({id,solid:true,boxes:[[0,0,0,1,1,1]]}));
    let galleryError;
    let result={seed,generator,spawn,surface:goal,gateway:site.id,discovery:{checked:checked.size,rejected,forward,backward},
      surfaceRoute:route,terrainSaveExact:true};
    try {
      const mouth=mapped(exposed).at(-1);
      const gateway=auditGatewayConnectors(originalWorld,site.origin,blueprint,originalMaterials,anchor,mouth,bounds);
      if (original) assert.deepEqual(gateway.surfaceAccess.complete.map(row=>row.positions), original.routes.map(row=>row.positions));
      const cells=path=>path.map(({x,feet,z})=>[x,feet,z]);
      const { x: gateX, y: gateFloor, z: gateZ } = site.origin;
      const interior=gateway.routes.find(({route})=>route.at(-1).z===gateZ+4);
      assert.ok(interior);
      const course=[...route,...exposed.slice(1),...cells(gateway.surfaceAccess.projected.route.slice(1)),
        ...cells(interior.route.slice(1)),[gateX,gateFloor+1,gateZ+3],[gateX,gateFloor+1,gateZ+2]];
      if (generator === 'mythwrought-world-ascension-v119' && seed === -941) {
        const blocked = course.findIndex(cell => cell.join(',') === '141,-22,102');
        assert.deepEqual(course.slice(blocked-1, blocked+3), [
          [141,-22,101], [141,-22,102], [141,-22,103], [141,-23,104],
        ]);
        course.splice(blocked, 2, [142,-22,102], [142,-22,103]);
      }
      const replay=(path)=>{
        const [x,feet,z]=path[0];selectScene(x+.5,feet,z+.5);
        return traverseRetainedDescent(world,mapped(path),controller);
      };
      const nativeForward=replay(course),nativeBackward=replay(course.toReversed());
      result={...result,route:course,routeSha256:createHash('sha256').update(JSON.stringify(course)).digest('hex'),
        nativeForward,nativeBackward};
      assert.ok(nativeForward.ok&&nativeBackward.ok,JSON.stringify({nativeForward,nativeBackward}));
      const player={x:gateX+.5,feet:gateFloor+1,z:gateZ+2.5,onGround:true};
      const eye=[player.x,player.feet+1.55,player.z];
      const facing=[0,site.pedestal.y+.5-eye[1],site.pedestal.z+.5-eye[2]], norm=Math.hypot(...facing);
      const seen=observeAetherwildsPedestal(world,player,eye,facing.map(v=>v/norm),()=>true,()=>0);
      assert.deepEqual(seen?.site,site);
      assert.equal(JSON.stringify(live.save()),initial);
      result.originalRelicRay=true;
    } catch(error) {
      galleryError=String(error);
      result.galleryError=galleryError;
    }
    await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({seed,start,goal,surfaceCount:route.length,positions:result.route?.length,
      forward:result.nativeForward,reverse:result.nativeBackward,galleryError}));
    if(galleryError) process.exitCode=1;
    break;
  }
  const [failure,ordered]=forward.ok?[backward,route.toReversed()]:[forward,route];
  const pair=ordered.slice(failure.reached-1,failure.reached+1);
  assert.equal(pair.length,2,JSON.stringify(failure));
  excluded.add(edge(...pair));
  rejected.push({pair,failure});
}
assert.ok(found,JSON.stringify({seed,checked:checked.size,rejected}));
