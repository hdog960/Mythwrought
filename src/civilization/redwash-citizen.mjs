import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { openPrivateRedwashCounter, privateRedwashPlacement, readRedwashPlacement } from './redwash-counter.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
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

export async function openCombinedRedwashMerchant({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  if (world?.seed !== 19 || world.base?.generationProfile?.generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent())
    return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed,
    generator: world.base.generationProfile.generator, verifyCurrent: current });
  if (!receipts) return null;
  const { scope, placement: placementReceipt } = receipts;
  const citizenScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const workday = readRedwashWorkday(placementReceipt, citizenScope);
  if (!workday) return null;

  const citizen = await openRedwashCitizen({ indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: citizenScope, placementReceipt, isCurrent: current, registryGeneration: 'civ-stock-redwash-merchant' });
  if (!citizen || !current()) return null;
  const [x, , z] = workday.placement.point;
  function readCounter() {
    const pose = readPlayer();
    if (pose?.onGround !== true || Math.floor(pose.x) !== x || Math.floor(pose.z) !== z) return null;
    return openPrivateRedwashCounter({ getWorld, readPlayer, verifyLease: current, placementReceipt })?.read() ?? null;
  }
  return { citizen, readCounter };
}
