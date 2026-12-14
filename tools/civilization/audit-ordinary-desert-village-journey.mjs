import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, collides, terrainHeight } from '../../src/voxel.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { redwashCounterAt } from '../../src/civilization/redwash-counter.mjs';
import { VILLAGE_ROAD_PAVING_ID, pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, stagesPath, nativePath, approachPath] = process.argv.slice(2);
assert.ok(output && stagesPath && nativePath && approachPath, 'Pass OUTPUT STAGES NATIVE_DRAFT SPAWN_APPROACH.');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async filename => {
  const bytes = await readFile(filename);
  return JSON.parse(filename.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const [{ placement, paving }, { rows }, overland] = await Promise.all([stagesPath, nativePath, approachPath].map(read));
const scope = villagePlacementStageScope(placement);
assert.equal(overland.approach.site, scope.site);
assert.deepEqual([overland.seed, overland.generator], [scope.seed, scope.generator]);
assert.equal(digest(JSON.stringify(overland.route)), overland.routeSha256);
assert.ok(overland.forward.ok && overland.reverse.ok && overland.terrainAndPack2Exact);
const { stage } = openVillagePlacementStage(paving, scope), { seed, generator } = scope;
const draft = rows.find(row => row.site.id === scope.site && row.state === 'native-draft');
assert.ok(draft?.verifiedServices?.ok && draft.site.biome === 'desert' && draft.site.classification === 'village');
assert.deepEqual([digest(placement), digest(paving)], [draft.placementSha256, draft.pavingSha256]);
const storage = storageForVillageImage(seed, stage.staged);
const initialStorage = Array.from({length:storage.length}, (_,idx)=>[storage.key(idx),storage.getItem(storage.key(idx))]);
const { world: live, source } = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(source, 'primary');
assert.equal(live.base.generationProfile.generator, generator);
const base = live.base;
const world = mountClosedV41Entrance(live, storage);
mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3'), allowCompactPack1: true });
const initial = JSON.stringify(live.save()), initialPack2 = JSON.stringify(world.pack2Snapshot());
const originalStart = overland.route.at(-1);
const [x, , z] = originalStart;
const roads = stage.road.map(({ at: [rx, y, rz] }) => [rx, y + 1, rz]);
roads.sort(([a, , b], [c, , d]) => Math.hypot(a - x, b - z) - Math.hypot(c - x, d - z));
const redwash = stage.plots.find(plot => redwashCounterAt(plot));
assert.ok(redwash, 'Original Redwash placement required');
const counter = redwashCounterAt(redwash);
const workplaces = inspectDesertVillageWorkplaces(world, stage.plots);
const barn = workplaces.find(row => row.contract.occupation === 'barn-worker');
const bath = workplaces.find(row => row.contract.occupation === 'bath-attendant');
assert.ok(barn && bath, 'Original barn and bathhouse workplace owners required');
let start, goal;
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
    const [vx,feet,vz]=precise(point),x=vx+.5,z=vz+.5;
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
  let nearest=start;
  while(heap.length&&best.size<100000){
    const row=pop(heap), id=key(row.point);
    if(best.get(id)!==row)continue;
    if(priority(row.point)<priority(nearest))nearest=row.point;
    const [x,feet,z]=row.point;
    if(id===key(goal)){
      const route=[];
      for(let next=row;next;next=next.prior)route.push(next.point);
      return route.reverse();
    }
    for(const [dx,dz] of moves){
      const nx=x+dx,nz=z+dz;
      if(nx<west||nx>east||nz<north||nz>south)continue;
      for(const dy of [0,1,-1,.5,-.5]){
        const point=[nx,feet+dy,nz],next=key(point);
        const cost=row.cost+Math.hypot(dx,dz)+.11*Math.abs(dy);
        if((best.get(next)?.cost??Infinity)<=cost||excluded.has(edge(point,row.point))||!isDry(point))continue;
        const node={point,cost,score:cost+1.62*priority(point),prior:row};
        best.set(next,node);
        push(heap,node);
      }
    }
  }
  console.log(JSON.stringify({nearest,best:best.size,fringe:heap.length}));
  return null;
}
const precise = ([x,feet,z])=>[x,world.get(x,feet-1,z)===VILLAGE_ROAD_PAVING_ID?
  pavedRoadPosition(world,x,feet,z).feet:feet,z];
const mapped = route=>route.map(([x,feet,z])=>({x,feet,z}));
const controller={collides,stepPlayer(world,pose,input,seconds){
  selectScene(pose.x,pose.feet,pose.z);
  return stepPlayer(world,pose,input,seconds);
}};
function connect(from, to) {
  start = from;
  goal = to;
  checked.clear();
  excluded.clear();
  assert.ok(isDry(start) && isDry(goal), JSON.stringify({ from, to, dryStart: isDry(start), dryGoal: isDry(goal) }));
  const rejected = [];
  for (let attempt = 0; attempt < 18; attempt++) {
    const grid = search(), route = grid?.map(precise);
    if (!route) return { from, to, rejected, refusal: 'no grounded route' };
    selectScene(from[0]+.5,from[1],from[2]+.5);
    const forward = traverseRetainedDescent(world, mapped(route), controller);
    selectScene(to[0]+.5,to[1],to[2]+.5);
    const reverse = traverseRetainedDescent(world, mapped(route.toReversed()), controller);
    if (forward.ok && reverse.ok) return { from, to, route, forward, reverse, rejected, routeSha256: createHash('sha256').update(JSON.stringify(route)).digest('hex') };
    const failed = forward.ok ? reverse : forward, oriented = forward.ok ? grid.toReversed() : grid;
    if (failed.reached <= 0) break;
    const blocked = edge(oriented[failed.reached - 1], oriented[failed.reached]);
    if (excluded.has(blocked)) break;
    excluded.add(blocked);
    rejected.push({ blocked, failed });
  }
  return { from, to, rejected, refusal: 'native movement refused' };
}
function verifiedLane(approach, entrance) {
  const [x, y, z] = entrance.at;
  const directions = { east: [-1, 0], west: [1, 0], north: [0, 1], south: [0, -1] };
  const [dx, dz] = directions[entrance.facing];
  const axis = dx ? 2 : 0;
  const before = approach.toReversed();
  selectScene(before[0][0]+.5,before[0][1],before[0][2]+.5);
  const inner = [x + dx * 2, y, z + dz * 2];
  const path = [...before, entrance.at, [x + dx, y, z + dz], inner];
  const start = before[0];
  const refusals = [];
  for (const offset of [.6, .4, .375, .625, .25, .75, .1875, .8125]) {
    const route = [precise(start), ...path.map(point => {
      const pose = precise(point);
      pose[axis] += offset - .5;
      return pose;
    }), precise(inner)];
    const poses = mapped(route);
    selectScene(start[0]+.5, start[1], start[2]+.5);
    const forward = traverseRetainedDescent(world, poses, controller);
    selectScene(inner[0]+.5, inner[1], inner[2]+.5);
    const reverse = traverseRetainedDescent(world, poses.toReversed(), controller);
    if (forward.ok && reverse.ok) return { from: start, to: inner, route, forward, reverse, offset,
      routeSha256: createHash('sha256').update(JSON.stringify(route)).digest('hex') };
    refusals.push({ offset, forward, reverse });
  }
  return { refusal: 'original portal lane refused', from: start, to: inner, refusals };
}

let street;
for (const point of roads.slice(0, 8)) {
  const result = connect(originalStart, point);
  if (!result.route) continue;
  street = result;
  break;
}
assert.ok(street, 'The generated approach must lead to a physical village road');
console.log(JSON.stringify({ site: scope.site, leg: 'street', positions: street.route.length }));
const approach = draft.travel.approaches.find(row => row.canonicalId === redwash.canonicalId);
const plot = draft.plots.find(row => row.canonicalId === redwash.canonicalId);
const outward = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const entrance = plot.entrances.find(({ at: [x, , z], facing }) => {
  const [dx, dz] = outward[facing];
  return approach.positions[0][0] === x + dx && approach.positions[0][2] === z + dz;
});
assert.ok(entrance, 'The paved approach must match an original Redwash entrance');
const lane = verifiedLane(approach.positions, entrance);
assert.ok(lane.route, JSON.stringify(lane));
const legs = [['exterior', street.to, lane.from], ['inside', lane.to, counter],
  ['barn', lane.from, barn.publicCell], ['bath', barn.publicCell, bath.publicCell]];
const { exterior, inside, barn: barnWalk, bath: bathWalk } = Object.fromEntries(legs.map(([name, from, to]) => {
  const leg = connect(from, to);
  assert.ok(leg.route, JSON.stringify({ name, ...leg }));
  console.log(JSON.stringify({ site: scope.site, leg: name, positions: leg.route.length }));
  return [name, leg];
}));
const doorway = {
  route: [...lane.route, ...inside.route.slice(1)].map(([x, feet, z]) => [x + .5, feet, z + .5]),
};
const doorwayPoints = mapped(doorway.route.map(([x, feet, z]) => [x - .5, feet, z - .5]));
selectScene(...doorway.route[0]);
doorway.forward = traverseRetainedDescent(world, doorwayPoints, controller);
selectScene(...doorway.route.at(-1));
doorway.reverse = traverseRetainedDescent(world, doorwayPoints.toReversed(), controller);
assert.ok(doorway.forward.ok && doorway.reverse.ok);
assert.equal(JSON.stringify(live.save()), initial);
assert.equal(JSON.stringify(world.pack2Snapshot()), initialPack2);
assert.deepEqual(Array.from({length:storage.length}, (_,idx)=>[storage.key(idx),storage.getItem(storage.key(idx))]), initialStorage);
const evidence = leg => ({ scope, ...leg, routeSha256: digest(JSON.stringify(leg.route)), terrainAndPack2Exact: true,
  stages: { placement: draft.placementSha256, paving: draft.pavingSha256 } });
const routes = { street: evidence(street), exterior: evidence(exterior), doorway: evidence(doorway),
  barn: evidence(barnWalk), bath: evidence(bathWalk) };
await writeFile(output, JSON.stringify(routes, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ scope, positions: Object.fromEntries(Object.entries(routes).map(([name, leg]) => [name, leg.route.length])) }));
