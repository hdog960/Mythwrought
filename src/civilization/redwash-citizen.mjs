import { privateRedwashPlacement, readRedwashPlacement } from './redwash-counter.mjs';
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

export function readRedwashWorkday(placementReceipt, scope) {
  const placement = readRedwashPlacement(placementReceipt, scope);
  if (!placement) return null;
  const { evidence: reference, source } = placementReceipt.request;
  // The reviewed placements share rotation and native room geometry.
  const offset = placement.point.map((value, axis) => value - privateRedwashPlacement.point[axis]);
  const translate = point => Object.freeze(point.map((value, axis) => value + offset[axis]));
  const home = translate(packingBay);
  const shifts = paths.map(path => path.map(translate));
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
