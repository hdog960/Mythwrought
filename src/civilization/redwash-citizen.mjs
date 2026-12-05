import { privateRedwashPlacement, privateRedwashPlacementsFor } from './redwash-counter.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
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

export async function openRedwashCitizen(ports, placement) {
  if (!placement || !privateRedwashPlacementsFor(placement.scope.seed, ports.scope.profileId).includes(placement)) return null;
  const reference = villagePlacementReceiptReference(placement.scope, placement.digest, 'service', placement.service);
  // The reviewed placements share rotation and native room geometry.
  const offset = placement.point.map((value, axis) => value - privateRedwashPlacement.point[axis]);
  const translate = point => Object.freeze(point.map((value, axis) => value + offset[axis]));
  const home = translate(packingBay);
  const shifts = paths.map(path => path.map(translate));
  const id = 'citizen:redwash:' + placement.scope.seed + ':merchant';
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts, displayName: 'Redwash Merchant',
    appearance: 'aw:seed-trader', biome: 'desert', workplace: 'redwash', trackCycles: true,
    assignment: { id, occupation: 'merchant', home, counter: shifts[0].at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-counter', 'walk-to-packing-bay'], rest: ['staff-counter', 'pack-provisions'] },
  });
}
