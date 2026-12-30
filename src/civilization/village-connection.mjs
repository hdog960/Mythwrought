import { readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { STEP_HEIGHT, WALK_SPEED } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const maxRouteAttempts = 4;
const routeSearchBatch = 256;
const maxCachedWalkCells = 8192;

function roadPose(world, [x, feet, z]) {
  return world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID
    ? pavedRoadPosition(world, x, feet, z) : { x, feet, z };
}

function mountedEntrancePose(world, x, feet, z) {
  const bodyX = x + .5, bodyZ = z + .5;
  const groundedAt = y => !collides(world, bodyX, y, bodyZ) && collides(world, bodyX, y - .002, bodyZ);
  const deck = world.manual14Layer?.get?.([Math.floor(bodyX), feet - 1, Math.floor(bodyZ)]);
  if (!deck || deck.sourcePack !== 1 || groundedAt(feet)) return { x, feet, z };
  // Some original entrances name their cell boundary above a half-height deck.
  // Only use a real top surface under the full player collision body.
  const heights = [...new Set(deck.shape.collisionBoxes.map(box => feet - 1 + box[4]))].sort((a, b) => b - a);
  return { x, feet: heights.find(height => height < feet && groundedAt(height)) ?? feet, z };
}

// A native walk is synchronous and read-only. Cache repeated block reads
// within that walk and delegate the remaining collision ports to the world.
function walkWorld(world) {
  const rows = new Map();
  const methods = new Map();
  let cached = 0;
  const get = (x, y, z) => {
    let levels = rows.get(x);
    let column = levels?.get(y);
    if (column?.has(z)) return column.get(z);
    const id = world.get(x, y, z);
    if (cached >= maxCachedWalkCells) return id;
    if (!levels) rows.set(x, levels = new Map());
    if (!column) levels.set(y, column = new Map());
    column.set(z, id);
    cached++;
    return id;
  };
  return new Proxy({}, { get(_, property) {
    if (property === 'get') return get;
    if (methods.has(property)) return methods.get(property);
    const value = Reflect.get(world, property, world);
    if (typeof value !== 'function') return value;
    const bound = value.bind(world);
    methods.set(property, bound);
    return bound;
  } });
}

/** Walk each selected connection on the fully constructed, paved draft. */
export function verifyPavedVillageConnections(world, routes) {
  for (const [routeIndex, route] of routes.entries()) {
    const terrain = walkWorld(world);
    const poses = route.map(point => roadPose(terrain, point));
    const forward = traverseRetainedDescent(terrain, poses);
    const reverse = traverseRetainedDescent(terrain, poses.toReversed());
    if (!forward.ok || !reverse.ok) return { ok: false, routeIndex, forward, reverse };
  }
  return { ok: true };
}

/** Verify the actual open leaf and raised threshold on the mounted draft. */
export function hasWalkableSettlementEntrance(world, candidate, requiredEntrance) {
  return walkSettlementEntrance(world, candidate, requiredEntrance);
}

/** Read only the stock winner; never expose a forward-only or refused course. */
export function inspectWalkableSettlementEntrance(world, candidate, requiredEntrance) {
  let inspected = null;
  walkSettlementEntrance(world, candidate, requiredEntrance, result => { inspected = result; });
  return inspected;
}

function walkSettlementEntrance(world, { plan, approaches }, requiredEntrance, inspect, independentRoadIndices = null) {
  const roadEnd = approaches[0]?.at(-1);
  if (!roadEnd) return false;
  const terrain = walkWorld(world);
  // Opposite ends of a gatehouse have distinct roads. Adjacent paired leaves
  // still start at the same shared road and must prove their short link.
  const separateGateRoads=plan.canonicalId?.startsWith('r3:gatehouse:')&&plan.entrances.length===2&&
    plan.entrances.some(e=>e.facing==='north')&&plan.entrances.some(e=>e.facing==='south');
  const directions = { north: [0, 1], east: [-1, 0], south: [0, -1], west: [1, 0] };
  return plan.entrances.some(({ at: entry, facing }, index) => {
    const approach = approaches[index];
    if (!approach?.length || requiredEntrance !== undefined && (requiredEntrance?.facing !== facing ||
        !Array.isArray(requiredEntrance.at) || requiredEntrance.at.length !== 3 ||
        entry.some((value, axis) => value !== requiredEntrance.at[axis]))) return false;
    const [ix, iz] = directions[facing], lateral = ix ? 2 : 0;
    const [x, y, z] = entry;
    // Rimebound's authored stone apron is two cells deep. The ground survey
    // predates the foundation at local [32,0,3] and [32,0,4]. Measure the
    // second tread only when both exact original stone cells are mounted.
    const twinApron = plan.canonicalId==='r1:stable:snow:small:005' &&
      plan.sourceVersion==='5c635adecb096c991de41478f2f5a1bcd3319ea2cbf11659c7c5649998455745' &&
      plan.turns===0 && facing==='north' && x===plan.origin[0]+32 && y===plan.origin[1]+1 && z===plan.origin[2]+5 &&
      approach.length>=3 && [1,2].every(i=>approach[i-1][0]===x && approach[i-1][2]===z-i &&
        terrain.get(x,y-1,z-i)===BLOCK.STONE);
    for (const offset of [.1, -.1, 0, .25, -.25, .375, -.375]) {
      const separateRoad = separateGateRoads || independentRoadIndices?.has(index);
      const route = [roadPose(terrain, separateRoad?approach.at(-1):roadEnd)];
      if (index > 0&&!separateRoad) route.push(roadPose(terrain, approach.at(-1)));
      route.push(...approach.toReversed().map(point => {
        const step = roadPose(terrain, point);
        // A raised authored front threshold can occupy the last planned approach.
        // Read its actual supported top, never change terrain or guess new route cells.
        // Both stock journeys below still must pass the exact door and all surrounding steps.
        const tread = twinApron && point===approach[1] ? 2 : 1;
        if(point===approach[tread-1]&&point[1]===y-1&&point[0]===x-ix*tread&&point[2]===z-iz*tread){
          const bx=point[0]+.5,bz=point[2]+.5;
          if(collides(terrain,bx,step.feet,bz)&&!collides(terrain,bx,y,bz)&&collides(terrain,bx,y-.002,bz))step.feet=y;
        }
        if (point[lateral] === entry[lateral]) {
          if (lateral === 2) step.z += offset;
          else step.x += offset;
        }
        return step;
      }), mountedEntrancePose(terrain, x + (lateral === 0 ? offset : 0), y, z + (lateral === 2 ? offset : 0)),
      mountedEntrancePose(terrain, x + ix, y, z + iz));
      const forward = traverseRetainedDescent(terrain, route);
      if (!forward.ok) continue;
      const reverse = traverseRetainedDescent(terrain, route.toReversed());
      if (!reverse.ok) continue;
      if (inspect) {
        const course = Object.freeze(route.map(point => Object.freeze(point)));
        inspect(Object.freeze({
          entrance: Object.freeze({ index, at: Object.freeze([...entry]), facing }),
          offset, roadStart: course[0], approachRoadEnd: course[index > 0&&!separateRoad ? 1 : 0], course, forward, reverse,
        }));
      }
      return true;
    }
    return false;
  });
}


// Opt-in for a caller that also produces and verifies a complete connected
// public-road network. The old shared-road contract remains unchanged elsewhere.
// At most 120 stock 1/60 s frames are allowed per waypoint. A shared direct
// link beyond this generous physical upper bound cannot be the real network.
export function settlementEntranceRoadIndices({plan,approaches}) {
  const first=approaches[0]?.at(-1); if(!first||!Array.isArray(plan.entrances)||plan.entrances.length!==approaches.length)return null;
  const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
  if(!validPoint(first)||approaches.some(a=>!a?.length||!a.every(validPoint)))return null;
  const oppositeGate=plan.canonicalId?.startsWith('r3:gatehouse:')&&plan.entrances.length===2&&plan.entrances.some(e=>e.facing==='north')&&plan.entrances.some(e=>e.facing==='south');
  const indices=[0];
  for(let i=1;i<approaches.length;i++){
    const end=approaches[i].at(-1);
    if(oppositeGate||plan.entrances[i].road===true&&Math.hypot(end[0]-first[0],end[2]-first[2])>2*WALK_SPEED+.12)indices.push(i);
  }
  return Object.freeze(indices);
}
// Preliminary local door access ONLY; never ready or road connected by itself.
export function inspectSettlementEntranceRoadApproaches(world,candidate){
  const indices=settlementEntranceRoadIndices(candidate);if(!indices)return null;
  const courses=[];
  for(const entrance of candidate.plan.entrances){let proof=null;if(!walkSettlementEntrance(world,candidate,entrance,result=>{proof=result;},new Set(indices)))return null;courses.push(proof);}
  return Object.freeze({indices,courses:Object.freeze(courses),publicNetworkVerified:false});
}
// Each independent endpoint must have its own exact real route to the SAME
// nominated public graph anchor. This intentionally rejects partial networks,
// missing paving, grade discontinuity and ungrounded forward/reverse travel.
// The caller must still use stock prepareSurveyedRoadPlacement with owner mask.
export function verifyConnectedSettlementEntrances(world,candidate,routes,anchor){
  const indices=settlementEntranceRoadIndices(candidate),same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((n,i)=>n===b[i]),valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
  if(!indices||!valid(anchor)||!Array.isArray(routes)||routes.length!==indices.length)return {ok:false,reason:'incomplete-independent-roads'};
  for(let j=0;j<indices.length;j++){
    const route=routes[j],index=indices[j];
    if(!Array.isArray(route)||route.length<3||!route.every(valid)||!same(route[0],candidate.approaches[index].at(-1))||!same(route.at(-1),anchor)||new Set(route.map(([x,,z])=>x+','+z)).size!==route.length||route.slice(1).some(([x,y,z],i)=>Math.abs(x-route[i][0])+Math.abs(z-route[i][2])!==1||Math.abs(y-route[i][1])>STEP_HEIGHT))return {ok:false,reason:'disconnected-independent-road',entranceIndex:index};
    if(!route.slice(1,-1).some(([x,y,z])=>world.get(x,y-1,z)===VILLAGE_ROAD_PAVING_ID))return {ok:false,reason:'unpaved-independent-road',entranceIndex:index};
  }
  const graph=verifyPavedVillageConnections(world,routes);if(!graph.ok)return {ok:false,reason:'public-road-walk',detail:graph};
  const local=inspectSettlementEntranceRoadApproaches(world,candidate);if(!local)return {ok:false,reason:'local-entrance-walk'};
  return Object.freeze({ok:true,indices:local.indices,courses:local.courses,publicNetworkVerified:true,anchor:Object.freeze([...anchor])});
}

export function findVillageConnection(...args) {
  const search = scanVillageConnection(...args);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}

export function* scanVillageConnection(world, site, start, end, reserved, {
  canUseStep, bearingColumnAt = (x, z) => readSettlementBearingColumn(world, x, z),
  isCurrent = () => true, detourMargin = 12,
} = {}) {
  if (!Number.isSafeInteger(detourMargin) || detourMargin < 12 || detourMargin > 32)
    throw new RangeError('Invalid settlement road search margin');
  const { seed } = world;
  const key = (x, z) => x + ',' + z;
  const edge = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  const cellKey = ([x, , z]) => key(x, z);
  const endKey = key(end[0], end[2]);
  const x0 = Math.min(start[0], end[0]) - detourMargin, x1 = Math.max(start[0], end[0]) + detourMargin;
  const z0 = Math.min(start[2], end[2]) - detourMargin, z1 = Math.max(start[2], end[2]) + detourMargin;
  const neighbors = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  const surfaces = new Map();
  const blocked = new Set();
  function* shortestRoute() {
    const queue = [{ cell: start, prior: null }];
    const visited = new Set([key(start[0], start[2])]);
    for (let index = 0; index < queue.length; index++) {
      if (index && index % routeSearchBatch === 0) {
        yield 'route-search';
        if (!isCurrent()) return null;
      }
      const current = queue[index];
      const [x, feet, z] = current.cell;
      const here = key(x, z);
      if (here === endKey) {
        const route = [];
        for (let entry = current; entry; entry = entry.prior) route.push(entry.cell);
        return route.reverse();
      }
      for (const [dx, dz] of neighbors) {
        const nx = x + dx, nz = z + dz, id = key(nx, nz);
        if (nx < x0 || nx > x1 || nz < z0 || nz > z1 || visited.has(id)) continue;
        if (id !== endKey && reserved(nx, nz)) continue;
        if (blocked.size && blocked.has(edge(here, id))) continue;
        if (!surfaces.has(id)) surfaces.set(id, settlementBiomeAt(nx, nz, seed) === site.biome
          ? bearingColumnAt(nx, nz) : null);
        const column = surfaces.get(id);
        if (!column || column.water || Math.abs(column.topY + 1 - feet) > STEP_HEIGHT) continue;
        const next = [nx, column.topY + 1, nz];
        if (canUseStep && !canUseStep(current.cell, next)) continue;
        visited.add(id);
        queue.push({ cell: next, prior: current });
      }
    }
    return null;
  }

  // An adjacent height check can miss a thin obstacle between cell centers.
  // Preserve a valid shortest route; otherwise use the native failed segment
  // to search the same bounded terrain for a walkable alternative.
  let first = null;
  for (let attempt = 0; attempt < maxRouteAttempts; attempt++) {
    if (!isCurrent()) return null;
    const route = yield* shortestRoute();
    if (!isCurrent()) return null;
    if (!route) break;
    const terrain = walkWorld(world);
    const poses = route.map(point => roadPose(terrain, point));
    const forward = traverseRetainedDescent(terrain, poses);
    yield 'route-walk';
    if (!isCurrent()) return null;
    const reverseTerrain = walkWorld(world);
    const reverse = traverseRetainedDescent(reverseTerrain, route.toReversed().map(point => roadPose(reverseTerrain, point)));
    const candidate = { route, forward, reverse };
    if (forward.ok && reverse.ok) return candidate;
    first ??= candidate;
    if ((!forward.ok && !forward.reached) || (!reverse.ok && !reverse.reached)) break;
    if (!forward.ok) blocked.add(edge(cellKey(route[forward.reached - 1]), cellKey(route[forward.reached])));
    if (!reverse.ok) blocked.add(edge(cellKey(route[route.length - reverse.reached]),
      cellKey(route[route.length - reverse.reached - 1])));
  }
  return first;
}
