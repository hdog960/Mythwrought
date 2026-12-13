import assert from 'node:assert/strict';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';

const roles = {
  butcher: { visitor: /counter|retail|order|sales/i, staff: /prep|cutting|packing|portioning/i, appearance: 'aw:seed-trader' },
  temple: { visitor: /altar(?! (?:ante|foyer))|chancel/i,
    staff: /attendant|vestry|sacristy|prepar|votive|offerings?|registry|records|vestments/i,
    alternateStaff: /linen gallery|scribes room|lamp stores|vessels/i, appearance: 'aw:root-archivist' },
};
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const point = ({ x, y, z }) => [x, y, z];
const horizontalNeighbors = ([x, y, z]) => directions.map(([dx, dz]) => [x + dx, y, z + dz]);

export function verifyAuthoredServiceWorkday(world, blueprint, plan) {
  const policy = roles[blueprint.category];
  assert.ok(policy, 'No established workday contract for original role');
  const visitor = blueprint.routeTargets.filter(target => policy.visitor.test(target.name)).at(-1);
  const findStaff = pattern => blueprint.routeTargets.find(target => target !== visitor && pattern?.test(target.name));
  const staff = findStaff(policy.staff) ?? findStaff(policy.alternateStaff);
  assert.ok(visitor && staff, 'Original rooms do not identify both public and staff areas');
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === policy.appearance).species;
  const movement = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const orient = tradePlacementTransform(blueprint, plan);
  const center = ([x, y, z]) => orient([x + .5, y, z + .5], 0);
  const floor = new Set(blueprint.voxels.filter(cell => cell.kind === 'floor').map(({ x, y, z }) => `${x},${y + 1},${z}`));
  const visitorAt = point(visitor), staffAt = point(staff);
  const grounded = local => floor.has(local.join(',')) && query.grounded(center(local), movement.body);
  assert.ok(grounded(visitorAt) && grounded(staffAt), 'Original public or staff stance lacks grounding');
  const serving = horizontalNeighbors(visitorAt).filter(grounded);
  assert.ok(serving.length > 0, 'Original service area lacks a separate grounded staff stance');
  const stations = new Set(serving.map(local => local.join(',')));
  const first = { local: staffAt, previous: null };
  const queue = [first], reached = new Set([staffAt.join(',')]);
  const certified = (a, b) => {
    const result = findRoute(query, movement, a, b, { quota: 6, radius: 2 });
    return result.status === 'complete' && result.nodes.length === 1;
  };
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (current.previous && stations.has(current.local.join(','))) {
      const route = [];
      for (let leg = current; leg; leg = leg.previous) route.unshift(center(leg.local));
      const forward = walkResidentRoute(query, route, world.seed, movement);
      const reverse = walkResidentRoute(query, route.toReversed(), world.seed, movement);
      if (forward.ok && reverse.ok) {
        const mounted = orient(visitorAt);
        return { appearance: policy.appearance, visitor: { name: visitor.name, cell: visitorAt,
          floor: world.get(mounted[0], mounted[1] - 1, mounted[2]) }, staff: { name: staff.name, cell: staffAt },
          station: current.local, route: route.map(at => at.map((value, axis) => value - plan.origin[axis])),
          verifiedMovementTicks: [forward.ticks, reverse.ticks] };
      }
    }
    const from = center(current.local);
    for (const local of horizontalNeighbors(current.local)) {
      const key = local.join(',');
      if (reached.has(key) || key === visitorAt.join(',') || !grounded(local)) continue;
      const to = center(local);
      if (!certified(from, to) || !certified(to, from)) continue;
      reached.add(key);
      queue.push({ local, previous: current });
    }
  }
  throw Error('Original staff area lacks a bidirectional engine route to the service stance');
}
