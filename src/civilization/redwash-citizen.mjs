import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { privateRedwashPlacement, privateRedwashPlacementFor } from './redwash-counter.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';

const model = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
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

export async function openRedwashCitizen({ indexedDB, scope, placement, placementReceipt, isCurrent }) {
  if (!placement || privateRedwashPlacementFor(placement.scope.seed, scope.profileId) !== placement ||
      scope.worldId !== 'world:' + placement.scope.seed || !isCurrent()) return null;
  const reference = villagePlacementReceiptReference(placement.scope, placement.digest, 'service', placement.service);
  const { source, claim } = villagePlacementReceiptRoute(reference);
  if (placementReceipt?.claim !== claim ||
      placementReceipt.request?.source !== source || placementReceipt.request.evidence !== reference ||
      placementReceipt.outcome !== reference) return null;

  // Both signed placements use the same rotation and native room geometry.
  // Their original public counters supply the verified translation.
  const offset = placement.point.map((value, axis) => value - privateRedwashPlacement.point[axis]);
  const translate = point => Object.freeze(point.map((value, axis) => value + offset[axis]));
  const home = translate(packingBay);
  const shifts = paths.map(path => path.map(translate));
  const id = 'citizen:redwash:' + placement.scope.seed + ':merchant';
  const species = Object.freeze({ ...model.species, id, displayName: 'Redwash Merchant',
    habitat: Object.freeze({ biomes: Object.freeze(['desert']), depth: Object.freeze([0, 20]),
      light: model.species.habitat.light }),
    breeding: Object.freeze({ eligible: false }), render: Object.freeze({ model: id, animation: 'biped' }) });
  const assignment = JSON.stringify({ id, occupation: 'merchant', home, counter: shifts[0].at(-1),
    placement: placement.digest });
  const citizenScope = { ...scope, generation: 'civ-host-fixture-citizens' };
  const request = { actorId, source: 'civ:citizen:register', sourceRevision: String(placementReceipt.revision),
    attemptId: id, expectedRevision: 0, evidence: reference };
  const owner = await openGameplayTransactions({ indexedDB, scope: citizenScope,
    readContext: () => ({ ...citizenScope, actorId, mode: 'survival', writable: isCurrent(), active: isCurrent() }),
    canInitialize: isCurrent, initialState: '{}', validateState: raw => raw === '{}' || raw === assignment,
    plan: (candidate, before) => before === '{}' && Object.keys(request).every(key => candidate[key] === request[key]) ?
      { claim: id, state: assignment, outcome: assignment } : null,
  });
  try {
    const initial = await owner.read();
    if (!initial.ok && (initial.reason !== 'missing-profile' || !(await owner.initialize()).ok)) return null;
    if (initial.ok && (initial.revision === 0 ? initial.state !== '{}' :
      initial.revision !== 1 || initial.state !== assignment)) return null;
    const receipt = initial.revision === 1 ? await owner.recover(request) : await owner.commit(request);
    if (!receipt.ok || receipt.receipt.claim !== id || receipt.receipt.outcome !== assignment || !isCurrent()) return null;
    return Object.freeze({ id, species, mesh: model.mesh, home, isCurrent,
      registrationRevision: receipt.receipt.revision, placementRevision: placementReceipt.revision,
      createWorkday: () => createWorkday(shifts) });
  } finally { owner.close(); }
}

function createWorkday(shifts) {
  let shift = 0, waypoint = 0, wait = 0;
  let intent = 'walk-to-counter';
  return {
    get intent() { return intent; },
    command(mob, dt, resident) {
      let goal = shifts[shift][waypoint];
      if (Math.hypot(mob.position[0] - goal[0], mob.position[2] - goal[2]) < .12 &&
          Math.abs(mob.position[1] - goal[1]) < .08) {
        if (waypoint === shifts[shift].length - 1) {
          intent = shift === 0 ? 'staff-counter' : 'pack-provisions';
          wait += dt;
          if (wait < 5) return;
          shift = 1 - shift;
          waypoint = 0;
          wait = 0;
        } else waypoint++;
        goal = shifts[shift][waypoint];
      }
      intent = shift === 0 ? 'walk-to-counter' : 'walk-to-packing-bay';
      if (!resident(goal)) return;
      const dx = goal[0] - mob.position[0], dz = goal[2] - mob.position[2];
      const remaining = Math.hypot(dx, dz);
      if (remaining > 0) return { direction: [dx / remaining, dz / remaining], mode: 'walk',
        pace: Math.min(.8, remaining * 4) };
    },
  };
}
