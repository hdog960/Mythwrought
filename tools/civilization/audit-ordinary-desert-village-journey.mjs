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
import { inspectDesertVillageWorkplaces, inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { cinnabarProduceWorkday } from '../../src/civilization/original-cinnabar-produce.mjs';
import { inspectOriginalBlacksmithWorkplace } from '../../src/civilization/original-blacksmith-workplace.mjs';
import { inspectOriginalCivicHall } from '../../src/civilization/original-civic-hall.mjs';
import { desertLumberyardWorkday } from '../../src/civilization/original-desert-lumberyard.mjs';
import { originalDesertShopWorkplaces } from '../../src/civilization/original-desert-shop-workplaces.mjs';
import { readProductionResidenceCatalog } from '../../src/civilization/desert-village-residents.mjs';
import { inspectProductionVillageServices, openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { originalForestBathhouses } from '../../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalGrainBarns } from '../../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { inspectPlacedDesertLibrary } from '../../src/civilization/original-library-service.mjs';
import { originalRegionalStableShelters } from '../../src/civilization/original-stable-shelters.mjs';
import { redwashCounterAt } from '../../src/civilization/redwash-counter.mjs';
import { VILLAGE_ROAD_PAVING_ID, pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { inspectOrdinarySaffrongateSchool } from '../../src/civilization/saffrongate-teacher.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { desertTempleServices, inspectPlacedSettlementTemple } from '../../src/civilization/settlement-temple.mjs';
import { findWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, stagesPath, nativePath, approachPath, guestReferencePath, ...extra] = process.argv.slice(2);
assert.ok(output && stagesPath && nativePath && approachPath && !extra.length,
  'Pass OUTPUT STAGES NATIVE_DRAFT SPAWN_APPROACH and an original guest room course when applicable.');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async filename => {
  const bytes = await readFile(filename);
  return JSON.parse(filename.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const [{ placement, paving }, { rows }, overland] = await Promise.all([stagesPath, nativePath, approachPath].map(read));
const scope = villagePlacementStageScope(placement);
assert.equal(overland.approach?.site ?? overland.scope?.site, scope.site);
assert.deepEqual([overland.seed, overland.generator], [scope.seed, scope.generator]);
assert.ok(overland.terrainAndPack2Exact);
if (!overland.arrivalOnly) {
  assert.equal(digest(JSON.stringify(overland.route)), overland.routeSha256);
  assert.ok(overland.forward.ok && overland.reverse.ok);
}
const { stage } = openVillagePlacementStage(paving, scope), { seed, generator } = scope;
const draft = rows.find(row => row.site.id === scope.site && row.state === 'native-draft');
assert.ok(draft && ['desert', 'temperate', 'mountain', 'enchanted-forest'].includes(draft.site.biome));
const regional = draft.site.biome !== 'desert';
assert.ok(draft.verifiedServices?.ok || regional && draft.verifiedServices === undefined);
const town = draft.site.classification === 'town';
const city = draft.site.classification === 'city';
if (overland.arrivalOnly) {
  assert.ok(city && overland.point?.length === 3);
  assert.deepEqual(overland.surveyedCenter, draft.site.center);
}
assert.ok(!regional || !town && !city);
assert.ok(town ? guestReferencePath : (city || draft.site.classification === 'village') && (regional || !guestReferencePath));
assert.deepEqual([digest(placement), digest(paving)], [draft.placementSha256, draft.pavingSha256]);
const storage = storageForVillageImage(seed, stage.staged);
const initialStorage = Array.from({length:storage.length}, (_,idx)=>[storage.key(idx),storage.getItem(storage.key(idx))]);
const { world: live, source } = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(source, 'primary');
assert.equal(live.base.generationProfile.generator, generator);
const base = live.base;
const world = mountClosedV41Entrance(live, storage);
mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3'), allowCompactPack1: true });
if (regional && draft.verifiedServices === undefined) {
  const { templates } = await readProductionResidenceCatalog();
  assert.ok(inspectProductionVillageServices(world, draft.site, stage.plots, templates).ok);
}
const initial = JSON.stringify(live.save()), initialPack2 = JSON.stringify(world.pack2Snapshot());
const originalStart = overland.arrivalOnly ? overland.point : overland.route.at(-1);
const [x, , z] = originalStart;
const roads = stage.road.map(({ at: [rx, y, rz] }) => [rx, y + 1, rz]);
roads.sort(([a, , b], [c, , d]) => Math.hypot(a - x, b - z) - Math.hypot(c - x, d - z));
const redwash = stage.plots.find(plot => redwashCounterAt(plot));
assert.ok(regional || city || redwash, 'Original Redwash placement required');
const counter = redwash && redwashCounterAt(redwash);
const workplaces = regional ? inspectVillageWorkplaces(world, stage.plots,
  [...originalRegionalGrainBarns, ...originalFiberBarns, ...originalRegionalInns, ...originalForestBathhouses]) :
  inspectDesertVillageWorkplaces(world, stage.plots);
const barn = workplaces.find(row => row.contract.occupation === 'barn-worker');
const bath = workplaces.find(row => row.contract.occupation === 'bath-attendant');
const inn = workplaces.find(row => row.contract.occupation === 'innkeeper');
assert.ok(city || (town ? inn : barn && (bath || inn)), 'Missing original settlement workplace');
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
    let usable=feet>=terrainHeight(Math.floor(x),Math.floor(z),seed)-2||id===key(goal)||id===key(start);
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
function search(stride, bounds){
  const first={point:start,cost:0,score:priority(start),prior:null};
  const heap=[first],best=new Map([[key(start),first]]);
  const [west, north, east, south] = bounds ?? [Math.min(start[0],goal[0])-64, Math.min(start[2],goal[2])-64,
    Math.max(start[0],goal[0])+64, Math.max(start[2],goal[2])+64];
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
      const nx=x+dx*stride,nz=z+dz*stride;
      if(nx<west||nx>east||nz<north||nz>south)continue;
      for(const dy of [0,1,-1,.5,-.5]){
        const point=[nx,feet+dy,nz],next=key(point);
        const cost=row.cost+Math.hypot(dx,dz)*stride+.11*Math.abs(dy);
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
function connect(from, to, { stride = 1, bounds } = {}) {
  start = from;
  goal = to;
  checked.clear();
  excluded.clear();
  assert.ok(isDry(start) && isDry(goal), JSON.stringify({ from, to, dryStart: isDry(start), dryGoal: isDry(goal) }));
  const rejected = [];
  for (let attempt = 0; attempt < 18; attempt++) {
    const grid = search(stride, bounds), route = grid?.map(precise);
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
  for (const offset of [.6, .4, .375, .625, .25, .75, .1875, .8125, .5]) {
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
const outward = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
function publicLane(canonicalId) {
  const { positions } = draft.travel.approaches.find(row => row.canonicalId === canonicalId);
  const { entrances } = draft.plots.find(row => row.canonicalId === canonicalId);
  if (city) {
    const placed = draft.roads?.find(attempt => attempt.complete)?.plots.find(row => row.canonicalId === canonicalId);
    const course = findWalkableSettlementEntrance(world, { plan: { entrances }, approaches: placed?.approaches ?? [positions] });
    assert.ok(course, 'Original City entrance is unusable for ' + canonicalId);
    const route = course.map(({ x, feet, z }) => [x, feet, z]);
    const from = positions.at(-1), to = route.at(-1);
    return { from, to, route, ...verifyCourse(route), routeSha256: digest(JSON.stringify(route)) };
  }
  if (town) {
    const placed = draft.roads?.find(attempt => attempt.complete)?.plots.find(row => row.canonicalId === canonicalId);
    for (const [index, entrance] of entrances.entries()) {
      const approach = placed?.approaches[index] ?? (index === 0 ? positions : null);
      if (!approach?.length) continue;
      const lane = verifiedLane(approach, entrance);
      if (lane.route) return lane;
    }
    throw Error('Original settlement entrance is unusable for ' + canonicalId);
  }
  const entrance = entrances.find(({ at: [x, , z], facing }) => {
    const [dx, dz] = outward[facing];
    return [1, 2].some(distance => positions[0][0] === x + dx * distance && positions[0][2] === z + dz * distance);
  });
  assert.ok(entrance, 'The paved approach must match an original entrance for ' + canonicalId);
  const lane = verifiedLane(positions, entrance);
  assert.ok(lane.route, JSON.stringify(lane));
  return lane;
}
function verifyLeg(name, from, to) {
  const leg = connect(from, to);
  assert.ok(leg.route, JSON.stringify({ name, ...leg }));
  console.log(JSON.stringify({ site: scope.site, leg: name, positions: leg.route.length }));
  return leg;
}
function testCourse(cells) {
  const points = mapped(cells);
  const select = ([x, feet, z]) => selectScene(x + .5, feet, z + .5);
  select(cells[0]);
  const forward = traverseRetainedDescent(world, points, controller);
  select(cells.at(-1));
  const reverse = traverseRetainedDescent(world, points.toReversed(), controller);
  return { forward, reverse };
}
function verifyCourse(cells) {
  const course = testCourse(cells);
  assert.ok(course.forward.ok && course.reverse.ok);
  return course;
}
function verifyDoorway(lane, inside) {
  const cells = [...lane.route, ...inside.route.slice(1)];
  return { route: cells.map(([x, feet, z]) => [x + .5, feet, z + .5]), ...verifyCourse(cells) };
}
const evidence = leg => ({ scope, ...leg, routeSha256: digest(JSON.stringify(leg.route)), terrainAndPack2Exact: true,
  stages: { placement: draft.placementSha256, paving: draft.pavingSha256 } });
let report;
if (regional) {
  const match = stage.plots.flatMap(plot => originalRegionalStableShelters.filter(contract => contract.canonicalId === plot.canonicalId &&
    contract.sourceVersion === plot.sourceVersion && contract.turns === plot.turns).map(contract => ({ plot, contract })));
  assert.equal(match.length, 1, 'Original regional pen placement required');
  const [{ plot: stable, contract }] = match;
  const roadColumns = new Set(stage.road.map(row => row.at.join(',')));
  function regionalCourse(...legs) {
    const route = legs.flatMap(({ route }, index) => {
      if (!index) return route;
      assert.deepEqual(route[0], legs[index - 1].route.at(-1));
      return route.slice(1);
    });
    const pavingStops = route.flatMap(([x, feet, z], index) => roadColumns.has([x, Math.floor(feet - .02), z].join(',')) ? [index] : []);
    return evidence({ route, pavingStops, ...verifyCourse(route) });
  }
  function visitRegional(from, workplace) {
    const { canonicalId } = workplace.contract, lane = publicLane(canonicalId);
    return regionalCourse(verifyLeg(canonicalId + ' approach', from, lane.from), lane,
      verifyLeg(canonicalId + ' interior', lane.to, workplace.publicCell));
  }
  const ground = regionalCourse(overland, street);
  const barnRoute = visitRegional(street.to, barn);
  const service = inn ?? bath;
  const serviceRoute = visitRegional(barn.publicCell, service);
  let roomRoute;
  if (inn) {
    const innPlot = stage.plots.find(row => row.canonicalId === inn.contract.canonicalId);
    const guest = inspectVillageGuestRooms(world, innPlot)?.rooms.find(row => row.id === inn.contract.rooms[0]?.id);
    assert.ok(guest);
    const guestCell = [guest.stance[0] - .5, guest.stance[1], guest.stance[2] - .5];
    if (guestReferencePath) {
      const reference = await read(guestReferencePath);
      assert.equal(digest(JSON.stringify(reference.route)), reference.routeSha256);
      let route = reference.route;
      if (reference.scope.site === scope.site) {
        assert.deepEqual(reference.scope, scope);
        assert.deepEqual(reference.stages, { placement: draft.placementSha256, paving: draft.pavingSha256 });
      } else {
        const original = reference.originalPlacement;
        assert.deepEqual([original.canonicalId, original.sourceVersion, original.turns],
          [innPlot.canonicalId, innPlot.sourceVersion, innPlot.turns]);
        const offset = innPlot.origin.map((coordinate, axis) => coordinate - original.origin[axis]);
        route = route.map(point => point.map((coordinate, axis) => coordinate + offset[axis]));
      }
      assert.deepEqual(route[0], inn.publicCell);
      assert.deepEqual(route.at(-1), guestCell);
      roomRoute = regionalCourse({ route });
    } else {
      const [innX, , innZ] = innPlot.origin;
      const { x: width, z: depth } = inn.contract.extents;
      const [innWidth, innDepth] = innPlot.turns % 2 ? [depth, width] : [width, depth];
      const guestLeg = connect(inn.publicCell, guestCell, { stride: .25,
        bounds: [innX - 1, innZ - 1, innX + innWidth, innZ + innDepth] });
      assert.ok(guestLeg.route, JSON.stringify({ name: 'original guest room', ...guestLeg }));
      roomRoute = regionalCourse(guestLeg);
    }
  } else assert.equal(guestReferencePath, undefined);
  const [x, y, z] = stable.origin;
  const stableLane = publicLane(stable.canonicalId);
  const exterior = verifyLeg('original stable approach', street.to, stableLane.from);
  const returnToStreet = [roomRoute, serviceRoute, barnRoute].filter(Boolean).map(leg => ({ route: leg.route.toReversed() }));
  let stableRoute;
  for (const [dx, dz] of contract.columns) {
    const pen = [x + dx, y + 1, z + dz];
    if (!isDry(pen)) continue;
    const candidate = connect(stableLane.to, pen);
    if (candidate.route) {
      stableRoute = regionalCourse(...returnToStreet, exterior, stableLane, candidate);
      break;
    }
  }
  assert.ok(stableRoute, 'No grounded route reaches the exact original pen');
  report = { scope, service: inn ? 'lodging' : 'bathhouse', routes: [ground, barnRoute, serviceRoute,
    ...(roomRoute ? [roomRoute] : []), stableRoute] };
} else if (city) {
  const { catalog } = await openOrdinaryDesertProduction({
    assets: new URL('http://localhost/assets/civilization/'),
    async fetcher(url) { return new Response(await readFile(new URL('../../' + new URL(url).pathname.slice(1), import.meta.url))); },
  });
  const neighbors = new Map();
  for (const road of draft.travel.streets) {
    for (const [index, point] of road.entries()) {
      const id = key(point);
      if (!neighbors.has(id)) neighbors.set(id, []);
      if (index > 0) neighbors.get(id).push(road[index - 1]);
      if (index + 1 < road.length) neighbors.get(id).push(road[index + 1]);
    }
  }
  // Traverse the already verified road network once and replay each route on the paved world.
  const origin = { point: street.to, prior: null }, reachable = new Map([[key(origin.point), origin]]), paths = [origin];
  for (const prior of paths) {
    for (const point of neighbors.get(key(prior.point)) ?? []) {
      if (reachable.has(key(point))) continue;
      const next = { point, prior };
      paths.push(next);
      reachable.set(key(point), next);
    }
  }
  function cityStreet(label, to) {
    const cells = [];
    for (let step = reachable.get(key(to)); step; step = step.prior) cells.push(precise(step.point));
    const route = cells.reverse();
    if (route.length > 1) {
      const course = testCourse(route);
      if (course.forward.ok && course.reverse.ok) return { from: street.to, to, route, ...course,
        routeSha256: digest(JSON.stringify(route)), fromPavedNetwork: true };
    }
    return verifyLeg(label + ' approach', street.to, to);
  }

  const visits = [{ service: 'map-discovery', ...street }];
  function visit(service, plot, point, secondPoint) {
    assert.ok(point?.length === 3, 'Missing original public anchor for ' + service);
    const { canonicalId, sourceVersion } = plot, lane = publicLane(canonicalId);
    visits.push({ service, canonicalId, sourceVersion, point, lane, road: cityStreet(service, lane.from),
      inside: verifyLeg(service + ' interior', lane.to, point),
      ...(secondPoint && { followup: verifyLeg(service + ' second room', point, secondPoint) }) });
  }
  const staffed = inspectVillageWorkplaces(world, stage.plots, [cinnabarProduceWorkday, ...originalDesertShopWorkplaces]);
  assert.ok(staffed.some(({ contract }) => contract === cinnabarProduceWorkday));
  for (const { contract, publicCell } of [...staffed, ...workplaces]) {
    if (publicCell) visit(contract.key, stage.plots.find(plot => plot.canonicalId === contract.canonicalId), publicCell);
  }
  const cell = ([x, feet, z]) => [Math.floor(x), feet, Math.floor(z)];
  for (const plot of stage.plots) {
    const type = catalog.get(plot.canonicalId)?.category;
    if (!['blacksmith', 'civic-hall', 'library', 'schoolhouse'].includes(type)) continue;
    const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: 'city', version: plot.sourceVersion });
    assert.ok(blueprint);
    if (type === 'blacksmith') {
      const forge = inspectOriginalBlacksmithWorkplace(world, blueprint, plot);
      visit('forge', plot, forge?.publicCell);
    } else if (type === 'civic-hall') {
      const hall = inspectOriginalCivicHall(world, blueprint, plot);
      visit('civic', plot, hall?.records, hall?.council);
    } else if (type === 'library') {
      const library = inspectPlacedDesertLibrary(world, blueprint, plot);
      visit('library', plot, library?.catalogue, library?.reading);
    } else {
      const school = inspectOrdinarySaffrongateSchool(world, blueprint, plot);
      assert.ok(school?.study.route.length > 1);
      visit('school', plot, cell(school.study.route[0]), cell(school.study.route.at(-1)));
    }
  }
  for (const temple of desertTempleServices) {
    const point = inspectPlacedSettlementTemple(world, stage.plots, temple);
    if (point) visit('temple', stage.plots.find(plot => plot.canonicalId === temple.canonicalId), point);
  }
  assert.ok(['cinnabar-produce-counter', 'forge', 'civic', 'temple'].every(service => visits.some(visit => visit.service === service)) &&
    visits.some(visit => ['library', 'school'].includes(visit.service)));
  report = { scope, originalStart, visits, terrainAndPack2Exact: true,
    stages: { placement: draft.placementSha256, paving: draft.pavingSha256 } };
} else if (town) {
  const vendors = inspectVillageWorkplaces(world, stage.plots, [cinnabarProduceWorkday, desertLumberyardWorkday]);
  assert.equal(vendors.length, 2);
  const visits = [{ service: 'map-discovery', ...street }];
  const services = [['redwash', redwash.canonicalId, counter],
    ...vendors.map(({ contract, publicCell }) => [contract.key, contract.canonicalId, publicCell]),
    [inn.contract.key, inn.contract.canonicalId, inn.publicCell]];
  for (const [service, canonicalId, point] of services) {
    const direct = service === 'desert-lumberyard' ? connect(street.to, point) : null;
    if (direct?.route) visits.push({ service, ...direct });
    else {
      const lane = publicLane(canonicalId);
      visits.push({ service, lane, road: verifyLeg(service + ' approach', street.to, lane.from),
        inside: verifyLeg(service + ' interior', lane.to, point) });
    }
  }
  const original = await read(guestReferencePath);
  const plot = stage.plots.find(row => row.canonicalId === inn.contract.canonicalId);
  assert.deepEqual([original.canonicalId, original.sourceVersion, plot.turns], [plot.canonicalId, plot.sourceVersion, 0]);
  assert.equal(original.unchanged, true);
  const { rooms: guestRooms } = inspectVillageGuestRooms(world, plot);
  const room = guestRooms.find(row => row.id === 'west-sleeping');
  const prior = original.rooms.find(row => row.room === room.id);
  assert.ok(prior.forward.ok && prior.reverse.ok);
  const move = point => point.map((coordinate, axis) => coordinate - original.arrival[axis] + inn.publicCell[axis]);
  assert.deepEqual([move(prior.bed), prior.variant, prior.rotation], [room.bed, room.variant, room.rotation]);
  const route = prior.path.map(point => {
    const [x, feet, z] = move(point);
    return [x - .5, feet, z - .5];
  });
  assert.deepEqual(route[0], inn.publicCell);
  assert.deepEqual(route.at(-1), [room.stance[0] - .5, room.stance[1], room.stance[2] - .5]);
  const guest = { room, inside: { route, ...verifyCourse(route), routeSha256: digest(JSON.stringify(route)) } };
  report = { scope, originalStart, visits, guestRooms, guest, terrainAndPack2Exact: true,
    stages: { placement: draft.placementSha256, paving: draft.pavingSha256 } };
} else {
  const lane = publicLane(redwash.canonicalId);
  const exterior = verifyLeg('exterior', street.to, lane.from), inside = verifyLeg('inside', lane.to, counter);
  const barnWalk = verifyLeg('barn', lane.from, barn.publicCell);
  report = { street: evidence(street), exterior: evidence(exterior), doorway: evidence(verifyDoorway(lane, inside)), barn: evidence(barnWalk) };
  if (bath) report.bath = evidence(verifyLeg('bath', barn.publicCell, bath.publicCell));
  else {
    const innLane = publicLane(inn.contract.canonicalId);
    report.lodging = evidence(verifyLeg('inn', barn.publicCell, innLane.from));
    report.lodgingDoor = evidence(verifyDoorway(innLane, verifyLeg('reception', innLane.to, inn.publicCell)));
  }
}
assert.equal(JSON.stringify(live.save()), initial);
assert.equal(JSON.stringify(world.pack2Snapshot()), initialPack2);
assert.deepEqual(Array.from({length:storage.length}, (_,idx)=>[storage.key(idx),storage.getItem(storage.key(idx))]), initialStorage);
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
