import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { moveBody, supportedPosition } from '../mobs/movement.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { inspectSettlementHomes, openOrdinaryVillageResidents, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { observeGroundedService, matchesServiceFloor } from './grounded-service-visit.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { saffroncupStockTerms } from './saffroncup-stock-terms.mjs';
import { saffroncupOriginal } from './saffroncup-town-identity.mjs';
import { settlementRegionContains,settlementBiomeAt,readSettlementPlotBearing } from './site-discovery.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const { canonicalId, sourceVersion } = saffroncupOriginal;
const ledger = [13, 1, 16], standing = [13, 1, 17];
const serving = 'staff-tavern-ledger';
const appearance = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:seed-trader').species;
const species = { ...appearance, movement: { ...appearance.movement, stepHeight: 1.01 } };
const cardinal = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const columnKey = (x, z) => x + ',' + z;
const samePoint = (a, b) => a?.length === b.length && a.every((value, axis) => value === b[axis]);
const positioned = (origin, point) => origin.map((coordinate, axis) => coordinate + point[axis]);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// Source-local ingress and staff-side counter course from the exact Ochreshade
// witness. The ordinary host must establish both exterior approaches afresh.
const interior = [
  [13.6,1.02,0.5], [13.6,1,1.5], [13.6,1,2.5], [13.5,1,2.5],
  [14.5,1,2.5], [15.5,1,2.5], [16.5,1,2.5], [16.5,1,3.5],
  [16.5,1,4.5], [16.5,1,5.5], [16.5,1,6.5], [16.5,1,7.5],
  [16.5,1,8.5], [16.5,1,9.5], [16.6,1,9.5], [16.6,1,10.5],
  [16.6,1,11.5], [16.5,1,11.5], [15.5,1,11.5], [14.5,1,11.5],
  [14.5,1,12.5], [14.5,1,13.5], [13.5,1,13.5], [13.5,1,14.5],
  [13.5,1,15.5],
];

function mountedLedger(world, at) {
  const cell = world.pack5Layer?.cell(at);
  return cell?.symbolicId === 'pack5:086' && cell.variant === 'ledger-service' &&
    cell.rotation === 0 && samePoint(cell.anchor, at);
}

export function ordinarySaffroncupPlot(plots, catalog) {
  const plot = plots.find(row => row.canonicalId === canonicalId);
  const entry = plot && catalog?.get(canonicalId);
  return plot?.sourceVersion === sourceVersion && plot.turns === 0 &&
    entry?.sourceVersion === sourceVersion && entry.biome === 'desert' &&
    entry.settlements?.includes('town') && entry.placement?.canonicalId === canonicalId &&
    entry.placement.sourceVersion === sourceVersion && Array.isArray(entry.placement.orientations) &&
    entry.placement.orientations.includes(0) ? plot : null;
}

function roadGraph(world, roads, scope) {
  if (!Array.isArray(roads) || roads.length === 0 || roads.length > 4096) return new Map();
  const [, , , rx, rz] = scope.site.split(':').map(Number);
  const graph = new Map();
  for (const cell of roads) {
    const at = typeof cell === 'string' ? cell.split(',').map(Number) : cell?.at;
    if (at?.length !== 3 || !at.every(Number.isSafeInteger)) continue;
    const [x, y, z] = at;
    if (!settlementRegionContains(rx, rz, x, z) || world.get(...at) !== VILLAGE_ROAD_PAVING_ID) continue;
    const id = columnKey(x, z);
    if (graph.has(id)) return new Map(); // ambiguous stacked road
    graph.set(id, { id, at });
  }
  return graph;
}

function roadCourse(graph, entrances, destinations, bridge) {
  const queue = entrances.map(entry => entry.node);
  const previous = new Map(entrances.map((entry) => [entry.node.id, { entry }]));
  const end = new Map(destinations.map(entry => [entry.node.id, entry]));
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    const destination = end.get(node.id);
    if (destination) {
      const nodes = [];
      let current = node;
      while (current) {
        nodes.push(current);
        const prior = previous.get(current.id);
        if (prior.entry) return { nodes: nodes.reverse(), first: prior.entry.path, last: destination.path, bridges: previous };
        current = prior.node;
      }
    }
    const [x, y, z] = node.at;
    for (const [dx, dz] of cardinal) {
      const next = graph.get(columnKey(x + dx, z + dz));
      if (!next || previous.has(next.id) || Math.abs(y - next.at[1]) > 1) continue;
      previous.set(next.id, { node });
      queue.push(next);
    }
    // A stock street may retain a single natural tread at a corner. Only
    // admit that connector if its real forward and reverse movement succeeds.
    // Independently verified adjacent roads can share one retained natural
    // endpoint instead of laying a paver over it. Bridge exactly that single
    // cardinal tread, never arbitrary gaps in an otherwise disconnected street.
    if(bridge)for(const [dx,dz] of cardinal){
      const middle=[x+dx,z+dz],next=graph.get(columnKey(x+2*dx,z+2*dz));
      if(!next||previous.has(next.id)||graph.has(columnKey(...middle)))continue;
      const path=bridge(node,next,middle);
      if(!path)continue;
      previous.set(next.id,{node,path});queue.push(next);
    }
    if(bridge)for(const dx of [-1,1])for(const dz of [-1,1]){
      const next=graph.get(columnKey(x+dx,z+dz));
      if(!next||previous.has(next.id)||graph.has(columnKey(x+dx,z))||graph.has(columnKey(x,z+dz)))continue;
      const path=bridge(node,next);
      if(!path)continue;
      previous.set(next.id,{node,path});
      queue.push(next);
    }
  }
  return null;
}

// Keep the native authored approach offset through an existing narrow stair.
// The local navigator centers grid nodes, which cannot certify this doorway.
function walkApron(query, path, onRefusal) {
  const actor = { position: [...path[0]], species, velocity: [0, 0, 0], grounded: true };
  for (const point of path.slice(1)) {
    let arrived = false;
    for (let tick = 0; tick < 120; tick++) {
      const [x, y, z] = actor.position;
      const dx = point[0] - x, dz = point[2] - z;
      const remaining = Math.hypot(dx, dz);
      if (remaining < .12 && Math.abs(y - point[1]) < .08 && actor.grounded) {
        arrived = true;
        break;
      }
      if (query.environment(actor.position).hazard) return false;
      moveBody(query, actor, remaining < .06 ? [0, 0] : [dx / remaining, dz / remaining], 1 / 60,
        { mode: 'walk', pace: Math.min(.8, remaining * 4) });
    }
    if (!arrived) { onRefusal?.({target:point,actual:actor.position,grounded:actor.grounded}); return false; }
  }
  return true;
}

function existingApron(query, inside, road, onRefusal) {
  const [x, , z] = inside, [rx, , rz] = road;
  for (const axes of [[2, 0], [0, 2]]) {
    let current = [...inside];
    const path = [current];
    for (const axis of axes) {
      const target = axis === 0 ? rx : rz;
      while (Math.abs(current[axis] - target) > .001) {
        const next = [...current];
        next[axis] += Math.sign(target - current[axis]) * Math.min(1, Math.abs(target - current[axis]));
        const support = supportedPosition(query, next[0], next[2], current[1] + 1.12, current[1] - 1.18, species.body);
        if (!support || query.environment(support).hazard) { onRefusal?.({reason:"apron-support",axis,at:next,prior:current}); break; }
        path.push(support);
        current = support;
      }
    }
    if (Math.hypot(current[0] - rx, current[2] - rz) < .001 &&
        Math.abs(current[1] - road[1]) < .025) {
      path[path.length - 1] = road;
      if (walkApron(query, path, detail=>onRefusal?.({reason:"apron-forward",...detail})) && walkApron(query, path.toReversed(), detail=>onRefusal?.({reason:"apron-reverse",...detail}))) return path;
    } else onRefusal?.({reason:"apron-endpoint",current,road});
  }
  return null;
}

export function inspectOrdinarySaffroncup(world, scope, plots, catalog, homes, roads, onRefusal) {
  const refuse = (state, details = {}) => { onRefusal?.({ state, ...details }); return null; };
  const plot = ordinarySaffroncupPlot(plots, catalog);
  if (!plot || scope.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR) return refuse('source-or-generator');
  const ledgerAt = positioned(plot.origin, ledger), publicAt = positioned(plot.origin, standing);
  if (!mountedLedger(world, ledgerAt) || !matchesServiceFloor(world, publicAt, BLOCK.STONE)) return refuse('ledger-or-public-floor', { ledgerAt, publicAt });
  const room = interior.map(point => positioned(plot.origin, point));
  return inspectResidentStreet(world, scope, homes, roads, { ledgerAt, publicAt, room, refuse });
}

// Shared mounted street planner. Only the detached City adapter requests a north threshold.
export function inspectResidentStreet(world, scope, homes, roads, { ledgerAt, publicAt, room, refuse, north = false, diagnostics }) {
  const graph = roadGraph(world, roads, scope);
  if (!graph.size) return refuse('no-native-road-cells');
  const query = createWorldQuery(createM7MobCollisionReader(world), {
    resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }),
  });
  const dryGround = point => !query.environment(point).hazard && query.volume(point, species.body) === 'clear' &&
    query.grounded(point, species.body);
  const pose = node => {
    if (!node.pose) {
      const [x, y, z] = node.at;
      node.pose = [x + .5, pavedRoadPosition(world, x, y + 1, z).feet, z + .5];
    }
    return node.pose;
  };
  const connectors = (point, intoRoad) => [...graph.values()].map(node =>
    ({ node, distance: distance(point, [node.at[0] + .5, 0, node.at[2] + .5]) }))
    .filter(row => row.distance <= 8).sort((a, b) => a.distance - b.distance || a.node.id.localeCompare(b.node.id, 'en'))
    .slice(0, 8).flatMap(({ node }) => {
      const road = pose(node);
      if (!dryGround(point) || !dryGround(road)) return [];
      const [from, to] = intoRoad ? [point, road] : [road, point];
      const route = findRoute(query, species, from, to, { quota: 96, radius: 9 });
      const reverse = findRoute(query, species, to, from, { quota: 96, radius: 9 });
      if (route.status === 'complete' && reverse.status === 'complete') return [{ node, path: route.nodes }];
      const apron = existingApron(query, point, road, intoRoad?detail=>diagnostics?.({road:node.at,...detail}):null);
      return apron ? [{ node, path: (intoRoad ? apron : apron.toReversed()).slice(1) }] : [];
    });
  if (north) {
    const [x, y, z] = room[0];
    const outside = supportedPosition(query, x, z - 1, y + 1.12, y - 1.18, species.body) ??
      supportedPosition(query, x, z - 1, y, y - 1.18, species.body);
    if (!outside || !dryGround(outside)) return refuse('north-threshold');
    room = [outside, ...room];
  }
  if (!room.every(dryGround)) return refuse('interior-grounding', { first: room.find(point => !dryGround(point)) });
  const destinations = connectors(room[0], false);
  if (!destinations.length) return refuse('frontage-road', { frontage: room[0], roadCells: graph.size });
  const center = [publicAt[0] + .5, publicAt[1], publicAt[2] + .5];
  if (!dryGround(center)) return refuse('public-grounding', { center });

  const ranked = homes.toSorted((a, b) => distance(a.route[0], room[0]) - distance(b.route[0], room[0]) ||
    a.id.localeCompare(b.id, 'en'));
  const accessByEntrance = new Map();
  for (const home of ranked) {
    // Several residents can share a door. Check each mounted entrance once
    // so a nearer house with many bedrooms cannot hide a connected house.
    const entrance = home.route[0], key = entrance.join(',');
    if (!accessByEntrance.has(key)) { const from=connectors(entrance,true); diagnostics?.({reason:"graph-endpoints",home:home.id,from:from.map(row=>row.node.at),to:destinations.map(row=>row.node.at)}); accessByEntrance.set(key,roadCourse(graph,from,destinations,north?(a,b,middle)=>{
      if(middle){const [x,z]=middle,[,,,rx,rz]=scope.site.split(':').map(Number),biome=settlementBiomeAt(a.at[0],a.at[2],world.seed);
        if(!settlementRegionContains(rx,rz,x,z)||settlementBiomeAt(x,z,world.seed)!==biome)return null;
        const bearing=readSettlementPlotBearing(world,x,z,biome);
        if(!bearing||bearing.water||world.base?.edits?.has([x,bearing.topY,z].join(','))||
          world.base?.naturalAndLandmarkBlock?.(x,bearing.topY,z)!==bearing.id)return null;
      }
      const path=existingApron(query,pose(a),pose(b));
      return path&&(!middle||path.some(([x,,z])=>Math.floor(x)===middle[0]&&Math.floor(z)===middle[1]))?path:null;
    }:null)); }
    const result = accessByEntrance.get(key);
    if (!result) { diagnostics?.({reason:"no-connected-home-road",home:home.id,entrance}); continue; }
    const road = result.nodes.flatMap((node,index)=>index===0?[pose(node)]:(result.bridges.get(node.id)?.path?.slice(1)??[pose(node)]));
    const course = [...home.route.toReversed(), ...result.first, ...road.slice(1), ...result.last, ...room.slice(1)]
      .filter((point, index, values) => index === 0 || !samePoint(point, values[index - 1]));
    // Grid connectivity alone cannot certify stair transitions or the offset door.
    const traversable = () => walkApron(query, course, detail=>diagnostics?.({reason:"forward-walk",...detail})) && walkApron(query, course.toReversed(), detail=>diagnostics?.({reason:"reverse-walk",...detail}));
    const pavers = result.nodes.map(node => node.at);
    const isGrounded = () => mountedLedger(world, ledgerAt) && pavers.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID) &&
      course.every(dryGround) && dryGround(center) && (!north || traversable());
    if (isGrounded()) return { home, course, publicAt, isGrounded }; diagnostics?.({reason:"route-refused",home:home.id,ledger:mountedLedger(world,ledgerAt),road:pavers.every(at=>world.get(...at)===VILLAGE_ROAD_PAVING_ID),firstBad:course.find(p=>!dryGround(p)),stops:course.length});
  }
  return refuse('resident-road', { homes: ranked.length, destinations: destinations.length });
}

export async function openOrdinarySaffroncupPublican(ports, receipts, plots, catalog, roads) {
  const { scope, placement, paving } = receipts;
  const world = ports.getWorld();
  if (!ordinarySaffroncupPlot(plots, catalog) || !ports.isCurrent()) return null;
  const placementReference = villagePlacementReceiptReference(scope, receipts.placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, receipts.pavedStageSha256, 'road');
  if (placement?.revision !== 1 || placement.request?.evidence !== placementReference ||
      paving?.revision !== 2 || paving.request?.evidence !== pavingReference || paving.outcome !== pavingReference) return null;
  const { templates } = await readProductionResidenceCatalog();
  if (!ports.isCurrent()) return null;
  const homes = inspectSettlementHomes(world, scope.site, plots, templates, 'desert');
  const inspection = inspectOrdinarySaffroncup(world, scope, plots, catalog, homes, roads);
  if (!inspection || !ports.isCurrent()) return null;
  const { home, course, publicAt, isGrounded } = inspection;
  const counter = course.at(-1), workplace = home.id + ':ordinary-saffroncup-ledger';
  const revision = createMobSourceRevision(world);
  let last, clear;
  function routeClear() {
    if (!ports.isCurrent() || ports.getWorld() !== world) return false;
    const current = revision();
    if (current !== last) {
      clear = isGrounded();
      last = current;
    }
    return clear;
  }
  const visit = () => observeGroundedService({ getWorld: ports.getWorld, readPlayer: ports.readPlayer,
    isCurrent: routeClear, point: publicAt, floor: BLOCK.STONE,
    source: { id: scope.site + ':saffroncup', label: 'Saffroncup Shade Tavern', canonicalId, sourceVersion, citizenId: home.id } })?.read() ?? null;
  const workday = {
    workplace, registryGeneration: workplace, displayName: 'Saffroncup Publican',
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-tavern-ledger', 'return-to-bedside'], rest: [serving, 'rest-at-bedside'] },
    assignment: { occupation: 'publican', counter },
    stepHeight: species.movement.stepHeight, trackCycles: true, workplaceSeconds: 60, participates: routeClear,
    canStartAtWorkplace: () => Boolean(visit()),
  };
  const citizens = await openOrdinaryVillageResidents(ports, receipts, 'desert', {
    workday: id => id === home.id ? workday : null, homes,
  });
  if (!ports.isCurrent()) return null;
  const publican = citizens.find(citizen => citizen.id === home.id);
  if (!publican) return { citizens, observe: () => null, commerce: null };
  const readStaff = () => routeClear() ? ports.readCitizen?.(home.id) : null;
  function observe() {
    const staff = readStaff(), actor = staff?.actor;
    if (staff?.id !== home.id || staff.intent !== serving || staff.placementRevision !== publican.placementRevision ||
        staff.registrationRevision !== publican.registrationRevision || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state) || Math.abs(actor.position[1] - counter[1]) > .025 ||
        distance(actor.position, counter) > .2) return null;
    return visit();
  }
  const commerce = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent: ports.isCurrent, readSupplyCycle: () => readStaff()?.completedCycles ?? null,
    readCounter: () => ports.canTrade?.() === true ? observe() : null,
  }, { label: 'Saffroncup', terms: { ...saffroncupStockTerms, merchantId: canonicalId, placementVersion: sourceVersion },
    placementReference }).catch(() => null);
  return ports.isCurrent() ? { citizens, observe, commerce } : null;
}
