import assert from 'node:assert/strict';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';

const roles = {
  butcher: { visitor: /counter|retail|order|sales/i, staff: /prep|cutting|packing|portioning/i, appearance: 'aw:seed-trader' },
  temple: { visitor: /altar(?! (?:ante|foyer))|chancel/i,
    staff: /attendant|vestry|sacristy|prepar|votive|offerings?|registry|records|vestments/i,
    alternateStaff: /linen gallery|scribes room|lamp stores|vessels/i, appearance: 'aw:root-archivist' },
  bookshop: { visitor: /counter|front orders|front catalog/i, staff: /conservation workroom|binding (?:room|shop)/i,
    appearance: 'aw:root-archivist' },
  theater: { visitor: /ticket|box office|warming foyer|forest foyer/i,
    staff: /costume|wardrobe|performer holding|rehearsal|warmup/i, appearance: 'aw:seed-trader' },
  jeweler: { visitor: /service counter|public sales|public jewel|ledger and counter|orders|(?:sales|warming sales) (?:hall|room)/i,
    staff: /lapidary|secure workroom|polishing|setting shop|finework|secured work hall/i, appearance: 'aw:seed-trader' },
  tailor: { visitor: /orders|sales hall|storefront|order lobby/i,
    staff: /sewing|cutting|repair and alteration floor/i, appearance: 'aw:seed-trader' },
  'market-square': { visitor: /stands|stalls|merchant arcade/i,
    staff: /stock(?:ing)? (?:shed|room|arcade)|reserve (?:store|shed)|loading pavilion|produce hall/i,
    appearance: 'aw:seed-trader' },
};
export const authoredServiceWorkdayCategories = Object.freeze(Object.keys(roles));
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const point = ({ x, y, z }) => [x, y, z];
const horizontalNeighbors = ([x, y, z]) => directions.map(([dx, dz]) => [x + dx, y, z + dz]);

function authoredMarketStalls(blueprint, targets, grounded) {
  const sections = blueprint.rooms.filter(room => room.uses?.includes('vendor-stalls')).map(room => room.bounds);
  const within = ([x, , z], { x0, x1, z0, z1 }) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  return targets.flatMap(visitor => {
    const visitorAt = point(visitor);
    const section = sections.find(bounds => within(visitorAt, bounds));
    if (!section || !grounded(visitorAt)) return [];
    const counters = blueprint.voxels.filter(cell => cell.material === 'pack5:086' && cell.role === visitor.name + '-trade-counter');
    const supplies = blueprint.voxels.filter(cell => cell.role === visitor.name + '-stock' || cell.role === visitor.name + '-supply');
    if (!counters.length || supplies.length !== 1 || !within(point(supplies[0]), section)) return [];
    const stock = supplies[0];
    return horizontalNeighbors(visitorAt).flatMap(station => {
      if (!within(station, section) || !grounded(station)) return [];
      const counter = counters.find(cell => horizontalNeighbors(point(cell)).some(at => at.join(',') === station.join(',')));
      if (!counter) return [];
      return horizontalNeighbors(point(stock)).filter(at => within(at, section) && grounded(at) &&
        at.join(',') !== station.join(',') && at.join(',') !== visitorAt.join(',')).map(([x, y, z]) => ({
        visitor, staff: { name: stock.role, x, y, z }, serving: [station],
        sourceAnchors: { counter: point(counter), stock: point(stock) },
      }));
    });
  });
}
const snowHearthRoles = {
  'farm-barn': { visitor: 'sled-loading-hall', staff: 'cold-grain-store', occupation: 'barn-worker' },
  bathhouse: { visitor: 'dry-warming-zone', staff: 'snow-entry-changing', occupation: 'bath-attendant' },
  tavern: { visitor: 'taproom', staff: 'kitchen', occupation: 'publican' },
};
const originalBarnRoles = new Map([
  ['r1:farm-barn:temperate:small:001', { visitor: 'wagon-unload', staff: 'grain-and-hay', activity: 'grain handling' }],
  ['r1:farm-barn:temperate:medium:001', { visitor: 'front-carts-and-loading', staff: 'west-high-grain-store', activity: 'grain handling' }],
  ['r1:farm-barn:mountain:small:001', { visitor: 'stone-unloading-deck', staff: 'west-dry-granary-bin', activity: 'grain handling' }],
  ['r1:farm-barn:enchanted-forest:small:001', { visitor: 'front-empty-cart-and-fiber', staff: 'west-shaded-drying-bay', activity: 'fiber drying' }],
  ['r1:farm-barn:enchanted-forest:medium:001', { visitor: 'wagon-inbound-and-loading', staff: 'west-drying-bay', activity: 'drying and sorting' }],
]);

export function verifyAuthoredHearthWorkday(world, blueprint, plan, overlay, doors) {
  const barn = originalBarnRoles.get(blueprint.id);
  const roles = barn ? { ...barn, occupation: 'barn-worker' } : blueprint.biome === 'snow' && snowHearthRoles[blueprint.category];
  if (!roles) return undefined;
  const visitorRoom = blueprint.rooms.find(room => room.id === roles.visitor);
  const staffRoom = blueprint.rooms.find(room => room.id === roles.staff);
  if (!visitorRoom || !staffRoom) {
    assert.ok(!barn, 'Original barn service rooms are missing');
    return undefined;
  }
  const appearance = 'aw:seed-trader';
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === appearance).species;
  const worker = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const positions = housePositions(overlay, plan);
  const grounded = local => query.grounded(positions.playerAt(local.map((value, axis) => value + (axis === 1 ? 0 : .5))), worker.body);
  function inRoom(room) {
    const distance = local => local.reduce((sum, value, axis) => sum + Math.abs(value - (room.min[axis] + room.max[axis] - 1) / 2), 0);
    return blueprint.walkable.filter(local => local.every((value, axis) => value >= room.min[axis] && value < room.max[axis]) && grounded(local))
      .sort((a, b) => distance(a) - distance(b));
  }
  const publicCells = inRoom(visitorRoom), staffCells = inRoom(staffRoom);
  const visits = new Set(publicCells.map(local => local.join(',')));
  const visit = publicCells.find(local => horizontalNeighbors(local).some(neighbor => visits.has(neighbor.join(','))));
  assert.ok(visit && staffCells.length, 'Original service room has no separate supported public and staff stances');
  const stations = horizontalNeighbors(visit).filter(local => visits.has(local.join(',')));
  const targetKeys = stations.map(local => positions.at(local).join(','));
  const routes = traceOriginalHearthRoutes(world, blueprint, positions, stations.map(positions.at),
    { ...doors, buildHearthsDoorSuccessor: () => overlay }, staffCells[0]);
  for (const key of targetKeys) {
    const route = routes.get(key)?.waypoints;
    if (!route || route.length < 2) continue;
    const outward = walkResidentRoute(query, route, world.seed, worker);
    const returning = walkResidentRoute(query, route.toReversed(), world.seed, worker);
    if (!outward.ok || !returning.ok) continue;
    const [x, y, z] = positions.at(visit);
    return { appearance, occupation: roles.occupation, ...(barn && { activity: barn.activity }),
      visitor: { room: visitorRoom.id, cell: visit, floor: world.get(x, y - 1, z) },
      staff: { room: staffRoom.id, cell: staffCells[0] }, route: route.map(at => at.map((value, axis) => value - plan.origin[axis])),
      verifiedMovementTicks: [outward.ticks, returning.ticks] };
  }
  throw Error('Original service rooms have no shared player and employee route');
}

export function verifyAuthoredInnReception(world, blueprint, plan, overlay) {
  const entry = blueprint.portals.find(portal => portal.from === 'outside');
  const reception = blueprint.rooms.find(room => room.id === entry?.to);
  if (!reception) return undefined;
  const desks = overlay.staticPlacements.filter(cell => cell.room === reception.id && cell.role === 'furnishing' &&
    cell.asset === 'pack5:086' && cell.variant === 'ledger-service');
  if (!desks.length) return undefined;
  assert.equal(desks.length, 1, 'The original inn has ambiguous reception fixtures');
  const desk = desks[0], yaw = ['north', 'east', 'south', 'west'].indexOf(desk.orientation);
  assert.ok(yaw >= 0);
  const { at, playerAt } = housePositions(overlay, plan);
  const fixture = world.pack5Layer.cell(at(desk.at));
  assert.deepEqual([fixture.symbolicId, fixture.variant, fixture.rotation], [desk.asset, desk.variant, (yaw + plan.turns) % 4]);
  const worker = ELDERWOOD_WORKERS.find(member => member.id === 'aw:seed-trader').species;
  const movement = { ...worker, movement: { ...worker.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const toWorld = ([x, y, z]) => playerAt([x + .5, y, z + .5]);
  const walk = new Set(blueprint.walkable.filter(local => local.every((value, axis) =>
    value >= reception.min[axis] && value < reception.max[axis])).map(cell => cell.join(',')));
  const [x, y, z] = desk.at;
  const [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][yaw];
  const side = sign => [1, 2].map(distance => [x + sign * distance * dx, y, z + sign * distance * dz])
    .find(local => walk.has(local.join(',')) && query.grounded(toWorld(local), worker.body));
  const visitor = side(1), counter = side(-1);
  assert.ok(visitor && counter, 'The original reception lacks separate public and innkeeper stances');
  const floorAt = cell => {
    const [x, y, z] = at(cell);
    return world.get(x, y - 1, z);
  };
  const floor = floorAt(visitor);
  for (const home of horizontalNeighbors(counter)) {
    if (!walk.has(home.join(',')) || floorAt(home) !== floor || floorAt(counter) !== floor) continue;
    const route = [toWorld(home), toWorld(counter)];
    const forward = walkResidentRoute(query, route, world.seed, movement);
    const reverse = walkResidentRoute(query, route.toReversed(), world.seed, movement);
    if (forward.ok && reverse.ok) return { fixture: { at: desk.at, asset: desk.asset, variant: desk.variant, orientation: yaw },
      publicCell: visitor, route: [home, counter], floor, verifiedMovementTicks: [forward.ticks, reverse.ticks] };
  }
  throw Error('The original reception lacks a bidirectional innkeeper route');
}

export function verifyAuthoredServiceWorkday(world, blueprint, plan) {
  const policy = roles[blueprint.category];
  assert.ok(policy, 'No established workday contract for original role');
  const targets = readOriginalTradeRouteTargets(blueprint);
  const visitor = targets.filter(target => policy.visitor.test(target.name)).at(-1);
  const findStaff = pattern => targets.find(target => target !== visitor && pattern?.test(target.name));
  const staff = findStaff(policy.staff) ?? findStaff(policy.alternateStaff);
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === policy.appearance).species;
  const movement = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const orient = tradePlacementTransform(blueprint, plan);
  const center = ([x, y, z]) => orient([x + .5, y, z + .5], 0);
  const floor = new Set(blueprint.voxels.filter(cell => cell.kind === 'floor').map(({ x, y, z }) => `${x},${y + 1},${z}`));
  const grounded = local => floor.has(local.join(',')) && query.grounded(center(local), movement.body);
  const workstations = visitor && staff ? [{ visitor, staff, serving: horizontalNeighbors(point(visitor)).filter(grounded) }] :
    blueprint.category === 'market-square' ? authoredMarketStalls(blueprint, targets, grounded) : [];
  assert.ok(workstations.length, 'Original rooms and fixtures do not identify both public and staff areas');
  const certified = (a, b) => {
    const result = findRoute(query, movement, a, b, { quota: 6, radius: 2 });
    return result.status === 'complete' && result.nodes.length === 1;
  };
  for (const workday of workstations) {
    const visitorAt = point(workday.visitor), staffAt = point(workday.staff);
    assert.ok(grounded(visitorAt) && grounded(staffAt), 'Original public or staff stance lacks grounding');
    assert.ok(workday.serving.length > 0, 'Original service area lacks a separate grounded staff stance');
    const stations = new Set(workday.serving.map(local => local.join(',')));
    const walk = workday.sourceAnchors ? (a, b) => walkResidentRoute(query, [a, b], world.seed, movement).ok : certified;
    const queue = [{ local: staffAt, previous: null }], reached = new Set([staffAt.join(',')]);
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      if (current.previous && stations.has(current.local.join(','))) {
        const route = [];
        for (let leg = current; leg; leg = leg.previous) route.unshift(center(leg.local));
        const forward = walkResidentRoute(query, route, world.seed, movement);
        const reverse = walkResidentRoute(query, route.toReversed(), world.seed, movement);
        if (forward.ok && reverse.ok) {
          const mounted = orient(visitorAt);
          return { appearance: policy.appearance, visitor: { name: workday.visitor.name, cell: visitorAt,
            floor: world.get(mounted[0], mounted[1] - 1, mounted[2]) }, staff: { name: workday.staff.name, cell: staffAt },
            station: current.local, route: route.map(at => at.map((value, axis) => value - plan.origin[axis])),
            verifiedMovementTicks: [forward.ticks, reverse.ticks],
            ...(workday.sourceAnchors && { sourceAnchors: workday.sourceAnchors }) };
        }
      }
      const from = center(current.local);
      for (const local of horizontalNeighbors(current.local)) {
        const key = local.join(',');
        if (reached.has(key) || key === visitorAt.join(',') || !grounded(local)) continue;
        const to = center(local);
        if (!walk(from, to) || !walk(to, from)) continue;
        reached.add(key);
        queue.push({ local, previous: current });
      }
    }
  }
  throw Error('Original staff area lacks a bidirectional engine route to the service stance');
}
