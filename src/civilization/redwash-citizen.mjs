import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { BLOCK } from '../voxel.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { matchesServiceFloor } from './grounded-service-visit.mjs';
import { privateRedwashPlacement, readRedwashPlacement, redwashCounterAt } from './redwash-counter.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const packingBay = Object.freeze([-2620.5, 13, -1891.5]);
// The original packing bay and the staff side of the counter are on opposite
// sides of the counters. Both paths were walked with the native UNI body.
const paths = [
  [
    [-2620.5, 13, -1892.5], [-2620.5, 13, -1893.5], [-2620.5, 13, -1894.5],
    [-2620.5, 13, -1895.5], [-2619.5, 13, -1895.5], [-2618.5, 13, -1895.5],
    [-2617.5, 13, -1895.5], [-2616.5, 13, -1895.5], [-2615.5, 13, -1895.5],
    [-2615.5, 13, -1896.5], [-2615.5, 13, -1897.5], [-2615.5, 13, -1898.5],
    [-2615.5, 13, -1899.5], [-2615.5, 13, -1900.5], [-2614.5, 13, -1900.5],
  ],
  [
    [-2614.5, 13, -1899.5], [-2614.5, 13, -1898.5], [-2614.5, 13, -1897.5],
    [-2614.5, 13, -1896.5], [-2615.5, 13, -1896.5], [-2615.5, 13, -1895.5],
    [-2616.5, 13, -1895.5], [-2616.5, 13, -1894.5], [-2617.5, 13, -1894.5],
    [-2617.5, 13, -1893.5], [-2618.5, 13, -1893.5], [-2618.5, 13, -1892.5],
    [-2619.5, 13, -1892.5], [-2619.5, 13, -1891.5], [-2620.5, 13, -1891.5],
  ],
].map(path => Object.freeze(path.map(point => Object.freeze(point))));

function redwashCourse(point) {
  // The reviewed placements share rotation and native room geometry.
  const offset = point.map((value, axis) => value - privateRedwashPlacement.point[axis]);
  const translate = point => Object.freeze(point.map((value, axis) => value + offset[axis]));
  return { home: translate(packingBay), shifts: paths.map(path => path.map(translate)) };
}

export function inspectRedwashWorkday(world, plots) {
  const point = plots.map(redwashCounterAt).find(Boolean);
  if (!point || !matchesServiceFloor(world, point, BLOCK.WOOD)) return false;
  const { home, shifts } = redwashCourse(point);
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader').species;
  const worker = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const [x, y, z] = point;
  if (!query.grounded([x + .5, y, z + .5], worker.body)) return false;
  return shifts.every((path, index) => {
    const course = [index === 0 ? home : shifts[0].at(-1), ...path];
    return path.every((target, step) => {
      const leg = findRoute(query, worker, course[step], target, { quota: 8, radius: 5 });
      return leg.status === 'complete' && leg.nodes.length === 1;
    });
  });
}

export function readRedwashWorkday(placementReceipt, scope) {
  const placement = readRedwashPlacement(placementReceipt, scope);
  if (!placement) return null;
  const { evidence: reference, source } = placementReceipt.request;
  const { home, shifts } = redwashCourse(placement.point);
  const surveyed = source === 'civ:placement';
  const location = surveyed ? placement.scope.site.slice('civ:surface-v1:'.length) : String(placement.scope.seed);
  const id = 'citizen:redwash:' + location + ':merchant';
  const workplace = surveyed ? 'redwash:' + location : 'redwash';
  return { placement, reference, home, shifts, id, workplace };
}

export function readStaffedRedwashCounter(workday, placementRevision, readCounter, readCitizen) {
  if (!workday || typeof readCitizen !== 'function') return null;
  const status = readCitizen(workday.id);
  if (status?.id !== workday.id || status.registrationRevision !== 1 || status.placementRevision !== placementRevision ||
      status.intent !== 'staff-counter' || status.actor?.grounded !== true || !Array.isArray(status.actor.position)) return null;
  const [x, y, z] = status.actor.position;
  const [staffX, staffY, staffZ] = workday.shifts[0].at(-1);
  if (!(Math.abs(y - staffY) < .08 && Math.hypot(x - staffX, z - staffZ) < .18)) return null;
  const counter = readCounter();
  const { service, sourceVersion, point } = workday.placement;
  return counter?.canonicalId === service && counter.sourceVersion === sourceVersion &&
    Number.isSafeInteger(counter.sourceRevision) && counter.sourceRevision >= 0 &&
    point.every((value, axis) => value === counter.point?.[axis]) ? counter : null;
}

export async function openRedwashCitizen(ports) {
  const workday = readRedwashWorkday(ports.placementReceipt, ports.scope);
  if (!workday) return null;
  const { placement, reference, home, shifts, id, workplace } = workday;
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts, displayName: 'Redwash Merchant',
    appearance: 'aw:seed-trader', biome: 'desert', workplace, trackCycles: true,
    assignment: { id, occupation: 'merchant', home, counter: shifts[0].at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-counter', 'walk-to-packing-bay'], rest: ['staff-counter', 'pack-provisions'] },
  });
}
