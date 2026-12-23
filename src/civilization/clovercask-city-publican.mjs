// Clovercask Fairground Tavern publican for an ordinary City placement.
// Scoped staffed service. Pattern follows the Saffroncup
// publican adapter (ordinary plot gate, mounted ledger, native road course,
// grounded service visit, ordinary resident workday). Deliberately NOT carried
// over: Saffroncup's stock terms and openStockSettlementCommerce (no borrowed
// paid stock or schedule), the desert biome and the STONE service floor.
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { moveBody, supportedPosition } from '../mobs/movement.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { inspectSettlementHomes, openOrdinaryVillageResidents, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { observeGroundedService, matchesServiceFloor } from './grounded-service-visit.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import {
  CLOVERCASK, LEDGER_ROTATION, authoredServiceStation, coursePoints, staffCourse, toLocal,
} from './clovercask-publican-station.mjs';

const { canonicalId, sourceVersion, title } = CLOVERCASK;
const station = authoredServiceStation();
if (!station) throw new Error('clovercask: authored excerpt no longer yields exactly one staffed ledger');
export const CLOVERCASK_STATION = Object.freeze({
  ledger: toLocal(station.at), staff: toLocal(station.staff), standing: toLocal(station.public), room: station.roomId,
});
const interior = coursePoints(staffCourse());
function mountedInteriorCourse(origin) {
  // Same authored entrances and aisle. The stock open leaf collides at exact
  // center, and the complete mounted source has a pier omitted by the excerpt.
  const lane = interior.map(point => [...point]);
  for (const index of [0, 1, 10, 11, 12]) lane[index][0] += .15;
  lane.splice(13, 2, [17.5, 1, 13.5], [17.5, 1, 14.5]);
  return lane.map(point => positioned(origin, point));
}
const serving = 'staff-tavern-ledger';
const appearance = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:seed-trader').species;
const species = { ...appearance, movement: { ...appearance.movement, stepHeight: 1.01 } };
const cardinal = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const columnKey = (x, z) => x + ',' + z;
const samePoint = (a, b) => a?.length === b.length && a.every((value, axis) => value === b[axis]);
const positioned = (origin, point) => origin.map((coordinate, axis) => coordinate + point[axis]);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function mountedClovercaskLedger(world, at) {
  const cell = world.pack5Layer?.cell(at);
  return cell?.symbolicId === 'pack5:086' && cell.variant === 'ledger-service' &&
    cell.rotation === LEDGER_ROTATION && samePoint(cell.anchor, at);
}

export function cityClovercaskPlot(plots, catalog) {
  const plot = plots?.find(row => row.canonicalId === canonicalId);
  const entry = plot && catalog?.get(canonicalId);
  return plot?.sourceVersion === sourceVersion && plot.turns === 0 &&
    entry?.sourceVersion === sourceVersion && entry.biome === 'temperate' &&
    entry.settlements?.includes('city') && entry.placement?.canonicalId === canonicalId &&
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
    const [x, , z] = at;
    if (!settlementRegionContains(rx, rz, x, z) || world.get(...at) !== VILLAGE_ROAD_PAVING_ID) continue;
    const id = columnKey(x, z);
    if (graph.has(id)) return new Map(); // ambiguous stacked road
    graph.set(id, { id, at });
  }
  return graph;
}

function roadCourse(graph, entrances, destinations) {
  const queue = entrances.map(entry => entry.node);
  const previous = new Map(entrances.map(entry => [entry.node.id, { entry }]));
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
        if (prior.entry) return { nodes: nodes.reverse(), first: prior.entry.path, last: destination.path };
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
  }
  return null;
}

function walkApron(query, path) {
  const actor = { position: [...path[0]], species, velocity: [0, 0, 0], grounded: true };
  for (const point of path.slice(1)) {
    let arrived = false;
    for (let tick = 0; tick < 120; tick++) {
      const [x, y, z] = actor.position;
      const dx = point[0] - x, dz = point[2] - z;
      const remaining = Math.hypot(dx, dz);
      if (remaining < .12 && Math.abs(y - point[1]) < .08 && actor.grounded) { arrived = true; break; }
      if (query.environment(actor.position).hazard) return false;
      moveBody(query, actor, remaining < .06 ? [0, 0] : [dx / remaining, dz / remaining], 1 / 60,
        { mode: 'walk', pace: Math.min(.8, remaining * 4) });
    }
    if (!arrived) return false;
  }
  return true;
}

function existingApron(query, inside, road) {
  const [rx, , rz] = road;
  for (const axes of [[2, 0], [0, 2]]) {
    let current = [...inside];
    const path = [current];
    for (const axis of axes) {
      const target = axis === 0 ? rx : rz;
      while (Math.abs(current[axis] - target) > .001) {
        const next = [...current];
        next[axis] += Math.sign(target - current[axis]) * Math.min(1, Math.abs(target - current[axis]));
        const support = supportedPosition(query, next[0], next[2], current[1] + 1.12, current[1] - 1.18, species.body);
        if (!support || query.environment(support).hazard) break;
        path.push(support);
        current = support;
      }
    }
    if (Math.hypot(current[0] - rx, current[2] - rz) < .001 && Math.abs(current[1] - road[1]) < .025) {
      path[path.length - 1] = road;
      if (walkApron(query, path) && walkApron(query, path.toReversed())) return path;
    }
  }
  return null;
}

// Every refusal names exactly one predicate (see README "Refusal states").
export function inspectCityClovercask(world, scope, plots, catalog, homes, roads, onRefusal) {
  const refuse = (state, details = {}) => { onRefusal?.({ state, ...details }); return null; };
  const plot = cityClovercaskPlot(plots, catalog);
  if (!plot) return refuse('source-plot');
  const ledgerAt = positioned(plot.origin, CLOVERCASK_STATION.ledger);
  const publicAt = positioned(plot.origin, CLOVERCASK_STATION.standing);
  if (!mountedClovercaskLedger(world, ledgerAt)) {
    const cell = world.pack5Layer?.cell(ledgerAt);
    return refuse('taproom-ledger', { ledgerAt, found: cell ? { symbolicId: cell.symbolicId, variant: cell.variant, rotation: cell.rotation, anchor: cell.anchor } : null });
  }
  // The authored floor under the public front, read once and then held fixed.
  const floor = world.get(publicAt[0], publicAt[1] - 1, publicAt[2]);
  if (!floor || !matchesServiceFloor(world, publicAt, floor)) return refuse('public-floor', { publicAt, floor });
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
      const apron = existingApron(query, point, road);
      return apron ? [{ node, path: (intoRoad ? apron : apron.toReversed()).slice(1) }] : [];
    });
  const room = mountedInteriorCourse(plot.origin);
  if (!room.every(dryGround)) return refuse('interior-grounding', { first: room.find(point => !dryGround(point)) });
  if (!walkApron(query, room) || !walkApron(query, room.toReversed())) return refuse('interior-movement');
  const destinations = connectors(room[0], false);
  if (!destinations.length) return refuse('frontage-road', { frontage: room[0], roadCells: graph.size });
  const center = [publicAt[0] + .5, publicAt[1], publicAt[2] + .5];
  if (!dryGround(center)) return refuse('public-grounding', { center });

  const ranked = homes.toSorted((a, b) => distance(a.route[0], room[0]) - distance(b.route[0], room[0]) ||
    a.id.localeCompare(b.id, 'en'));
  const accessByEntrance = new Map();
  for (const home of ranked) {
    const entrance = home.route[0], entranceKey = entrance.join(',');
    if (!accessByEntrance.has(entranceKey))
      accessByEntrance.set(entranceKey, roadCourse(graph, connectors(entrance, true), destinations));
    const result = accessByEntrance.get(entranceKey);
    if (!result) continue;
    const road = result.nodes.map(pose);
    const course = [...home.route.toReversed(), ...result.first, ...road.slice(1), ...result.last, ...room.slice(1)]
      .filter((point, index, values) => index === 0 || !samePoint(point, values[index - 1]));
    const pavers = result.nodes.map(node => node.at);
    const isGrounded = () => mountedClovercaskLedger(world, ledgerAt) &&
      pavers.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID) &&
      matchesServiceFloor(world, publicAt, floor) && course.every(dryGround) && dryGround(center);
    if (isGrounded()) return { home, course, publicAt, floor, ledgerAt, isGrounded };
  }
  return refuse('resident-road', { homes: ranked.length, destinations: destinations.length });
}

// Call from the City receiver once its residents are known. Returns null when
// any predicate fails; never stages, publishes or writes catalog state.
export async function openCityClovercaskPublican(ports, receipts, plots, catalog, roads, onRefusal) {
  const { scope, placement, paving } = receipts;
  const world = ports.getWorld();
  if (!cityClovercaskPlot(plots, catalog) || !ports.isCurrent()) return null;
  const placementReference = villagePlacementReceiptReference(scope, receipts.placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, receipts.pavedStageSha256, 'road');
  if (placement?.revision !== 1 || placement.request?.evidence !== placementReference ||
      paving?.revision !== 2 || paving.request?.evidence !== pavingReference || paving.outcome !== pavingReference) {
    onRefusal?.({ state: 'placement-receipts' });
    return null;
  }
  const { templates } = await readProductionResidenceCatalog();
  if (!ports.isCurrent()) return null;
  const homes = inspectSettlementHomes(world, scope.site, plots, templates, 'temperate');
  const inspection = inspectCityClovercask(world, scope, plots, catalog, homes, roads, onRefusal);
  if (!inspection || !ports.isCurrent()) return null;
  const { home, course, publicAt, floor, isGrounded } = inspection;
  const counter = course.at(-1), workplace = home.id + ':city-clovercask-ledger';
  const revision = createMobSourceRevision(world);
  let last, clear;
  function routeClear() {
    if (!ports.isCurrent() || ports.getWorld() !== world) return false;
    const current = revision();
    if (current !== last) { clear = isGrounded(); last = current; }
    return clear;
  }
  const visit = () => observeGroundedService({ getWorld: ports.getWorld, readPlayer: ports.readPlayer,
    isCurrent: routeClear, point: publicAt, floor,
    source: { id: CLOVERCASK.visitId, label: title, canonicalId, sourceVersion, citizenId: home.id } })?.read() ?? null;
  const workday = {
    workplace, registryGeneration: workplace, displayName: 'Clovercask Publican',
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-taproom-ledger', 'return-to-bedside'], rest: [serving, 'rest-at-bedside'] },
    assignment: { occupation: 'publican', counter },
    stepHeight: species.movement.stepHeight, trackCycles: true, workplaceSeconds: 60, participates: routeClear,
    canStartAtWorkplace: () => Boolean(visit()),
  };
  const citizens = await openOrdinaryVillageResidents(ports, receipts, 'temperate', {
    workday: id => id === home.id ? workday : null, homes: [home],
  });
  if (!ports.isCurrent()) return null;
  const publican = citizens.find(citizen => citizen.id === home.id);
  if (!publican) { onRefusal?.({ state: 'resident-registration', citizen: home.id }); return null; }
  const readStaff = () => routeClear() ? ports.readCitizen?.(home.id) : null;
  function observe() {
    const staff = readStaff(), actor = staff?.actor;
    if (staff?.id !== home.id || staff.intent !== serving || staff.placementRevision !== publican.placementRevision ||
        staff.registrationRevision !== publican.registrationRevision || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state) || Math.abs(actor.position[1] - counter[1]) > .025 ||
        distance(actor.position, counter) > .2) return null;
    return visit();
  }
  // No commerce: Clovercask has no reviewed stock terms of its own.
  return ports.isCurrent() ? { citizens, observe } : null;
}
