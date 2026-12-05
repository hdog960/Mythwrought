import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { saveFingerprint } from '../persistence.mjs';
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

export async function openRedwashCitizen({ indexedDB, storage, scope, placement, placementReceipt, isCurrent }) {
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
    const workday = openWorkdayStorage({ storage, seed: placement.scope.seed, id, placement: placement.digest,
      home, shifts, isCurrent });
    return Object.freeze({ id, species, mesh: model.mesh, isCurrent,
      registrationRevision: receipt.receipt.revision, placementRevision: placementReceipt.revision,
      createWorkday: workday.open, saveWorkday: workday.save });
  } finally { owner.close(); }
}

const restSeconds = 5;
const arrivalDistance = .12;
const shiftIntent = ['walk-to-counter', 'walk-to-packing-bay'];
const restIntent = ['staff-counter', 'pack-provisions'];

function routePosition(movement, home, shifts) {
  if (!movement || ![0, 1].includes(movement.shift)) return false;
  const { shift, waypoint, wait, position } = movement, path = shifts[shift];
  if (!Number.isSafeInteger(waypoint) || waypoint < 0 || waypoint >= path.length ||
      !Number.isFinite(wait) || wait < 0 || wait >= restSeconds ||
      !Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) return false;
  const target = path[waypoint], from = path[waypoint - 1] ?? (shift === 0 ? home : shifts[0].at(-1));
  if (Math.abs(position[1] - target[1]) >= .08) return false;
  if (wait > 0 && (waypoint !== path.length - 1 ||
      Math.hypot(position[0] - target[0], position[2] - target[2]) >= arrivalDistance)) return false;
  return [0, 2].every(axis => position[axis] >= Math.min(from[axis], target[axis]) - .18 &&
    position[axis] <= Math.max(from[axis], target[axis]) + .18);
}

function openWorkdayStorage({ storage, seed, id, placement, home, shifts, isCurrent }) {
  const key = 'mythwrought-civ-redwash-workday-v1:' + seed;
  let savedBytes, restored = null;
  try {
    savedBytes = storage.getItem(key);
    if (savedBytes && savedBytes.length <= 768) {
      const { payload, checksum } = JSON.parse(savedBytes);
      if (saveFingerprint(payload) === checksum) {
        const record = JSON.parse(payload);
        if (record.version === 1 && record.id === id && record.placement === placement &&
            routePosition(record.movement, home, shifts)) restored = record.movement;
      }
    }
  } catch { /* A prior workday is optional when the registration reopens. */ }
  return {
    open: (restart = false) => createWorkday(shifts, home, restart ? null : restored),
    save(movement) {
      if (!isCurrent() || !routePosition(movement, home, shifts)) return false;
      const payload = JSON.stringify({ version: 1, id, placement, movement });
      const bytes = JSON.stringify({ payload, checksum: saveFingerprint(payload) });
      try {
        if (storage.getItem(key) !== savedBytes || !isCurrent()) return false;
        if (bytes !== savedBytes) storage.setItem(key, bytes);
        if (storage.getItem(key) !== bytes) return false;
        savedBytes = bytes;
        restored = movement;
        return true;
      } catch { return false; }
    },
  };
}

function createWorkday(shifts, home, restored) {
  let { shift = 0, waypoint = 0, wait = 0 } = restored ?? {};
  let intent = wait > 0 ? restIntent[shift] : shiftIntent[shift];
  return {
    start: restored?.position ?? home,
    restored: Boolean(restored),
    get intent() { return intent; },
    snapshot: position => ({ shift, waypoint, wait, position }),
    command(mob, dt, resident) {
      let goal = shifts[shift][waypoint];
      if (Math.hypot(mob.position[0] - goal[0], mob.position[2] - goal[2]) < arrivalDistance &&
          Math.abs(mob.position[1] - goal[1]) < .08) {
        if (waypoint === shifts[shift].length - 1) {
          intent = restIntent[shift];
          wait += dt;
          if (wait < restSeconds) return;
          shift = 1 - shift;
          waypoint = 0;
          wait = 0;
        } else waypoint++;
        goal = shifts[shift][waypoint];
      }
      intent = shiftIntent[shift];
      if (!resident(goal)) return;
      const dx = goal[0] - mob.position[0], dz = goal[2] - mob.position[2];
      const remaining = Math.hypot(dx, dz);
      if (remaining > 0) return { direction: [dx / remaining, dz / remaining], mode: 'walk',
        pace: Math.min(.8, remaining * 4) };
    },
  };
}
