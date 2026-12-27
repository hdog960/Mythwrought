import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { validVillagePlacementReceiptOutcome, villagePlacementReceiptRoute, villagePlacementSiteWorldId } from './placement-stage.mjs';

export async function openWorkplaceCitizen({ indexedDB, storage, scope, placement, placementReceipt, reference,
  isCurrent, assignment, displayName, appearance, biome, workplace, shifts, intents,
  registryGeneration = 'civ-host-fixture-citizens', stepHeight = 0, trackCycles = false, watchHostiles = false,
  canStartAtWorkplace, continueUnloaded = false, startUnloaded = true, participates, workplaceSeconds = restSeconds,
  servesAtStation, serviceShift = 0, visitorHandoff,
  scopeToSite = false }) {
  if (scope.worldId !== 'world:' + placement.scope.seed || scope.profileId !== placement.scope.generator ||
      !isCurrent()) return null;
  const { source, claim } = villagePlacementReceiptRoute(reference);
  if (placementReceipt?.claim !== claim ||
      placementReceipt.request?.source !== source || placementReceipt.request.evidence !== reference ||
      !validVillagePlacementReceiptOutcome(reference, placementReceipt.outcome)) return null;

  const citizenScope = { ...scope, worldId: scopeToSite ? villagePlacementSiteWorldId(placement.scope) : scope.worldId,
    generation: registryGeneration };
  const { id, home } = assignment;
  const assignmentBytes = JSON.stringify(assignment);
  const model = ELDERWOOD_WORKERS.find(worker => worker.id === appearance);
  const species = Object.freeze({ ...model.species, id, displayName,
    habitat: Object.freeze({ biomes: Object.freeze([biome]), depth: Object.freeze([0, 20]),
      light: model.species.habitat.light }),
    movement: Object.freeze({ ...model.species.movement, stepHeight }),
    breeding: Object.freeze({ eligible: false }), render: Object.freeze({ model: id, animation: 'biped' }) });
  const request = { actorId, source: 'civ:citizen:register', sourceRevision: String(placementReceipt.revision),
    attemptId: id, expectedRevision: 0, evidence: reference };
  const owner = await openGameplayTransactions({ indexedDB, scope: citizenScope,
    readContext: () => ({ ...citizenScope, actorId, mode: 'survival', writable: isCurrent(), active: isCurrent() }),
    canInitialize: isCurrent, initialState: '{}', validateState: raw => raw === '{}' || raw === assignmentBytes,
    plan: (candidate, before) => before === '{}' && Object.keys(request).every(key => candidate[key] === request[key]) ?
      { claim: id, state: assignmentBytes, outcome: assignmentBytes } : null,
  });
  try {
    const initial = await owner.read();
    if (!initial.ok && (initial.reason !== 'missing-profile' || !(await owner.initialize()).ok)) return null;
    if (initial.ok && (initial.revision === 0 ? initial.state !== '{}' :
      initial.revision !== 1 || initial.state !== assignmentBytes)) return null;
    const receipt = initial.revision === 1 ? await owner.recover(request) : await owner.commit(request);
    if (!receipt.ok || receipt.receipt.claim !== id || receipt.receipt.outcome !== assignmentBytes || !isCurrent()) return null;
    const key = 'mythwrought-civ-' + workplace + '-workday-v1:' + placement.scope.seed;
    const workday = openWorkdayStorage({ storage, key, id, placement: placement.digest, home, shifts, intents,
      isCurrent, trackCycles, canStartAtWorkplace, workplaceSeconds, serviceShift, visitorHandoff });
    // Optional runtime gate: a registered citizen can stand down (for example on a blocked route) and keep
    // its registration and saved workday, so clearing the obstruction restores the same schedule.
    const active = typeof participates === 'function' ? () => isCurrent() && participates() : isCurrent;
    return Object.freeze({ id, species, mesh: model.mesh, isCurrent: active,
      ...(active === isCurrent ? {} : { isRegistered: isCurrent }),
      registrationRevision: receipt.receipt.revision, placementRevision: placementReceipt.revision,
      createWorkday: workday.open, saveWorkday: workday.save,
      ...(visitorHandoff && trackCycles ? { readHandoff: workday.readHandoff, confirmHandoff: workday.confirmHandoff,
        ...(visitorHandoff.inspection && { readInspection: workday.readInspection }) } : {}),
      ...(canStartAtWorkplace ? { firstWorkdayAtWorkplace: workday.openAtWorkplace } : {}),
      ...(servesAtStation || canStartAtWorkplace ? {
        servesAtWorkplace: observer => isCurrent() && (servesAtStation ?? canStartAtWorkplace)(observer) === true,
      } : {}),
      ...(watchHostiles ? { watchHostiles: true } : {}),
      // Only an actual ordinary-site, non-guard authored workplace may use
      // the supplemental visible resident clock. Host fixture and guard time
      // remain on the original game clock.
      ...(scopeToSite && !watchHostiles && !/(guard|patrol|sentry|soldier)/i.test(assignment.occupation) ? { ordinaryResidentClock: true } : {}),
      // Opt-in: the schedule keeps walking its authored route while the route lies outside resident terrain.
      ...(continueUnloaded ? { continueUnloaded: true, startUnloaded, unloadedSpeed: species.movement.speed * citizenWalkPace } : {}),
      ...(trackCycles ? { readCompletedCycles: workday.readCompletedCycles } : {}) });
  } finally { owner.close(); }
}

const restSeconds = 5;
const arrivalDistance = .12;

export function routePosition(movement, home, shifts) {
  if (!movement || ![0, 1].includes(movement.shift)) return false;
  const { shift, waypoint, wait, position } = movement, path = shifts[shift];
  if (!Number.isSafeInteger(waypoint) || waypoint < 0 || waypoint >= path.length ||
      !Number.isFinite(wait) || wait < 0 || wait >= restSeconds ||
      !Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) return false;
  const target = path[waypoint], from = path[waypoint - 1] ?? (shift === 0 ? home : shifts[0].at(-1));
  if (position[1] <= Math.min(from[1], target[1]) - .08 || position[1] >= Math.max(from[1], target[1]) + .08) return false;
  if (wait > 0 && (waypoint !== path.length - 1 ||
      Math.abs(position[1] - target[1]) >= .08 ||
      Math.hypot(position[0] - target[0], position[2] - target[2]) >= arrivalDistance)) return false;
  return [0, 2].every(axis => position[axis] >= Math.min(from[axis], target[axis]) - .18 &&
    position[axis] <= Math.max(from[axis], target[axis]) + .18);
}

export function openWorkdayStorage({ storage, key, id, placement, home, shifts, intents, isCurrent, trackCycles, canStartAtWorkplace,
  workplaceSeconds, serviceShift, visitorHandoff }) {
  let savedBytes, restored = null, handoff;
  // Record only complete inspection circuits. Keep the latest record and its
  // acknowledgement in the same placement-bound save as the actual worker.
  const tables = visitorHandoff?.inspection;
  const inspectionFor = cycle => tables && cycle > 0 ? {
    kind: tables.kind, inspected: [...tables.tables[0]], recorded: [...tables.tables[1]], cycle,
  } : undefined;
  // The optional visitor acknowledgement shares the placement, cycle and atomic write of its worker.
  const validVisit = visit => visitorHandoff && visit?.canonicalId === visitorHandoff.canonicalId &&
    visit.sourceVersion === visitorHandoff.sourceVersion && Array.isArray(visit.point) &&
    visit.point.length === 3 && visit.point.every((n, i) => n === visitorHandoff.point[i]);
  const receiptFor = cycle => ({ canonicalId: visitorHandoff.canonicalId, sourceVersion: visitorHandoff.sourceVersion,
    point: [...visitorHandoff.point], cycle });
  const validCycles = movement => !trackCycles || (movement.completedCycles === undefined ||
    Number.isSafeInteger(movement.completedCycles) && movement.completedCycles >= 0);
  try {
    savedBytes = storage.getItem(key);
    if (savedBytes && savedBytes.length <= 768) {
      const { payload, checksum } = JSON.parse(savedBytes);
      if (saveFingerprint(payload) === checksum) {
        const record = JSON.parse(payload);
        if (record.version === 1 && record.id === id && record.placement === placement &&
            routePosition(record.movement, home, shifts) && validCycles(record.movement) &&
            (!tables || JSON.stringify(record.inspection) === JSON.stringify(inspectionFor(record.movement.completedCycles)))) {
          restored = record.movement;
          const visit = record.handoff;
          if (trackCycles && validVisit(visit) && Number.isSafeInteger(visit.cycle) &&
              visit.cycle > 0 && visit.cycle <= restored.completedCycles) handoff = receiptFor(visit.cycle);
        }
      }
    }
  } catch { /* A prior workday is optional when the registration reopens. */ }
  function persist(movement, visit) {
    if (!isCurrent() || !routePosition(movement, home, shifts) || !validCycles(movement) ||
        trackCycles && (movement.completedCycles ?? 0) < (restored?.completedCycles ?? 0)) return false;
    const payload = JSON.stringify({ version: 1, id, placement, movement, handoff: visit,
      inspection: inspectionFor(movement.completedCycles) });
    const bytes = JSON.stringify({ payload, checksum: saveFingerprint(payload) });
    try {
      if (storage.getItem(key) !== savedBytes || !isCurrent()) return false;
      if (bytes !== savedBytes) storage.setItem(key, bytes);
      if (storage.getItem(key) !== bytes) return false;
      savedBytes = bytes;
      restored = movement;
      handoff = visit;
      return true;
    } catch { return false; }
  }
  return {
    open: (restart = false) => createCitizenWorkday(shifts, home, intents, restart ? null : restored,
      trackCycles ? restored?.completedCycles ?? 0 : null, false, workplaceSeconds, serviceShift),
    openAtWorkplace(observer, resident) {
      if (savedBytes !== null || !resident(shifts[0].at(-1)) || !isCurrent() || !canStartAtWorkplace(observer)) return null;
      return createCitizenWorkday(shifts, home, intents, null, trackCycles ? 0 : null, true, workplaceSeconds, serviceShift);
    },
    readCompletedCycles: () => isCurrent() ? restored?.completedCycles ?? 0 : null,
    save: movement => persist(movement, handoff),
    readInspection: () => isCurrent() ? inspectionFor(restored?.completedCycles) ?? null : null,
    readHandoff: () => handoff && isCurrent() ? receiptFor(handoff.cycle) : null,
    confirmHandoff() {
      const cycle = restored?.completedCycles;
      if (!trackCycles || !visitorHandoff || !isCurrent() || !Number.isSafeInteger(cycle) || cycle <= (handoff?.cycle ?? 0)) return false;
      return validVisit(visitorHandoff.observe()) && persist(restored, receiptFor(cycle));
    },
  };
}

/** Walking pace of a workday citizen, as a fraction of its species speed. */
export const citizenWalkPace = .8;

export function createCitizenWorkday(shifts, home, { travel, rest }, restored, completedCycles, startAtWorkplace = false,
  workplaceSeconds = restSeconds, serviceShift = 0) {
  // The v1 save records progress on the original 0–5 scale in both shifts.
  const workplaceRestRate = restSeconds / workplaceSeconds;
  const start = restored ?? (startAtWorkplace ?
    { shift: 0, waypoint: shifts[0].length - 1, wait: .001, position: shifts[0].at(-1) } : {});
  let { shift = 0, waypoint = 0, wait = 0 } = start;
  let intent = wait > 0 ? rest[shift] : travel[shift];
  // Route cursor while the citizen walks its authored route outside resident terrain. No terrain is queried.
  let distant = null;
  return {
    start: start.position ?? home,
    restored: Boolean(restored),
    get intent() { return intent; },
    get completedCycles() { return completedCycles; },
    get goal() { return shifts[shift][waypoint]; },
    get position() { return distant; },
    snapshot: position => ({ shift, waypoint, wait, position, ...(completedCycles === null ? {} : { completedCycles }) }),
    enterUnloaded(position) {
      distant = [...position];
    },
    /** Advance the same schedule along the authored route at the citizen's walking speed. */
    advanceUnloaded(dt, speed) {
      if (!distant || !(dt > 0) || !(speed > 0)) return distant;
      let time = dt;
      for (let step = 0; step < 8 && time > 0; step++) {
        const goal = shifts[shift][waypoint];
        const remaining = Math.hypot(goal[0] - distant[0], goal[2] - distant[2]);
        if (remaining < arrivalDistance && Math.abs(distant[1] - goal[1]) < .08) {
          if (waypoint === shifts[shift].length - 1) {
            intent = rest[shift];
            const rate = shift === 0 ? workplaceRestRate : 1;
            const resting = Math.min(time, (restSeconds - wait) / rate);
            wait += resting * rate;
            time -= resting;
            if (wait < restSeconds) break;
            if (shift === 1 && completedCycles !== null) completedCycles++;
            shift = 1 - shift;
            waypoint = 0;
            wait = 0;
          } else waypoint++;
          continue;
        }
        intent = travel[shift];
        const reach = speed * time;
        if (reach >= remaining) {
          distant = [...goal];
          time -= remaining / speed;
        } else {
          const fraction = reach / remaining;
          distant = distant.map((value, axis) => value + (goal[axis] - value) * fraction);
          time = 0;
        }
      }
      return distant;
    },
    command(mob, dt, resident, serving = false) {
      let goal = shifts[shift][waypoint];
      if (Math.hypot(mob.position[0] - goal[0], mob.position[2] - goal[2]) < arrivalDistance &&
          Math.abs(mob.position[1] - goal[1]) < .08) {
        if (waypoint === shifts[shift].length - 1) {
          intent = rest[shift];
          // Keep the authored public station staffed while its grounded customer is being served.
          wait += dt * (shift === 0 ? workplaceRestRate : 1);
          if (shift === serviceShift && serving) wait = Math.min(wait, restSeconds * .99);
          if (wait < restSeconds) return;
          if (shift === 1 && completedCycles !== null) completedCycles++;
          shift = 1 - shift;
          waypoint = 0;
          wait = 0;
        } else waypoint++;
        goal = shifts[shift][waypoint];
      }
      intent = travel[shift];
      if (!resident(goal)) return;
      const dx = goal[0] - mob.position[0], dz = goal[2] - mob.position[2];
      const remaining = Math.hypot(dx, dz);
      if (remaining > 0) return { direction: [dx / remaining, dz / remaining], mode: 'walk',
        pace: Math.min(citizenWalkPace, remaining * 4) };
    },
  };
}
