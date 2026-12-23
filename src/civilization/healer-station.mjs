// Reusable healer workday derived from a healer house's own authored rooms.
// The station is read from the original blueprint: its single waiting room and
// single treatment room, the authored navigation cells and the front entrance.
// Nothing here places a building, grants a site or changes a treatment rule.
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';

const key = (x, z) => x + ',' + z;
// Fixed neighbour order makes the route deterministic: +z, -z, -x, +x.
const steps = [[0, 1], [0, -1], [-1, 0], [1, 0]];
const floorBlocks = Object.freeze({ 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE, 'live:deepstone': BLOCK.DEEPSTONE });

function route(walk, from, to) {
  const previous = new Map([[key(...from), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head];
    if (x === to[0] && z === to[1]) break;
    for (const [dx, dz] of steps) {
      const next = [x + dx, z + dz];
      if (walk.has(key(...next)) && !previous.has(key(...next))) {
        previous.set(key(...next), [x, z]);
        queue.push(next);
      }
    }
  }
  if (!previous.has(key(...to))) return null;
  const path = [];
  for (let cell = to; cell; cell = previous.get(key(...cell))) path.unshift(cell);
  return path;
}

/**
 * Read the healer's station from an original healer house. Every refusal is reported at once.
 * Returns building-coordinate cells; feet level is the authored room level.
 */
export function deriveHealerStation(blueprint) {
  const reasons = [];
  if (blueprint?.type !== 'healers-house') reasons.push('not-a-healers-house');
  const level = 2;
  const walk = new Set((blueprint?.navigation ?? [])
    .filter(({ at, mode }) => mode === 'walk' && at?.[1] === level).map(({ at }) => key(at[0], at[2])));
  const rooms = kind => (blueprint?.spaces ?? []).filter(space => space.kind === kind && space.level === level);
  const [waiting, ...extraWaiting] = rooms('waiting');
  const [treatment, ...extraTreatment] = rooms('treatment');
  if (!waiting || extraWaiting.length) reasons.push('needs-exactly-one-waiting-room');
  if (!treatment || extraTreatment.length) reasons.push('needs-exactly-one-treatment-room');
  const inside = (room, [x, z]) => room.footprint.some(([fx, fz]) => fx === x && fz === z);
  const access = room => room && [room.access[0], room.access[2]];
  for (const room of [waiting, treatment]) {
    if (room && (!inside(room, access(room)) || !walk.has(key(...access(room))))) reasons.push('room-access-not-walkable:' + room.id);
  }
  const entrances = (blueprint?.openings ?? []).filter(opening => opening.kind === 'entrance');
  if (entrances.length !== 1) reasons.push('needs-exactly-one-entrance');
  const entrance = entrances[0] && [entrances[0].at[0], entrances[0].at[2]];
  const entry = entrance && waiting && route(walk, entrance, access(waiting));
  if (entrance && waiting && !entry) reasons.push('entrance-does-not-reach-waiting-room');
  const path = waiting && treatment && route(walk, access(waiting), access(treatment));
  if (waiting && treatment && !path) reasons.push('waiting-room-does-not-reach-treatment-room');
  if (path && path.length < 3) reasons.push('treatment-too-close-to-waiting');
  const patient = path?.at(-2);
  if (patient && path.length >= 3 && !inside(treatment, patient)) reasons.push('patient-cell-outside-treatment-room');
  const support = patient && (blueprint.cells ?? []).find(({ at, role }) =>
    role === 'floor' && at[0] === patient[0] && at[1] === level - 1 && at[2] === patient[1]);
  const floor = support && floorBlocks[support.asset];
  if (patient && floor === undefined) reasons.push('patient-floor-not-a-known-block');
  // Every door the healer or the patient crosses must be one straight, closable pack2 leaf.
  const doorAt = (cells, kinds) => (blueprint?.openings ?? []).filter(opening => kinds.includes(opening.kind) &&
    opening.at?.[1] === level && cells?.some(([x, z]) => x === opening.at[0] && z === opening.at[2]));
  const doors = doorAt(path, ['door', 'entrance']), front = entrances[0];
  if (doors.length > 1) reasons.push('treatment-route-crosses-more-than-one-door');
  if (front && (front.facing !== 'north' || front.plannedClosure !== 'pack2:020' || front.at[1] !== level)) reasons.push('entrance-not-a-north-pack2-door');
  if (entry && doorAt(entry.slice(1), ['door']).length) reasons.push('entrance-path-crosses-an-inner-door');
  if (doors[0] && doors[0].plannedClosure !== 'pack2:020') reasons.push('route-door-not-pack2');
  if (reasons.length) {
    const error = new Error('Healer station refused: ' + reasons.join(', '));
    error.reasons = reasons;
    throw error;
  }
  return Object.freeze({
    canonicalId: blueprint.id, waitingRoom: waiting.id, treatmentRoom: treatment.id, level, floor,
    entranceSteps: entry.length - 1,
    cells: Object.freeze(path.map(cell => Object.freeze([...cell]))),
    course: Object.freeze(path.map(([x, z]) => Object.freeze([x + .5, level, z + .5]))),
    patient: Object.freeze([patient[0], level, patient[1]]),
    extents: Object.freeze({ x: blueprint.bounds[0], z: blueprint.bounds[2] }),
    entrance: Object.freeze({ at: Object.freeze([...front.at]), facing: front.facing }),
    entry: Object.freeze(entry.map(cell => Object.freeze([...cell]))),
    doorway: doors[0] ? Object.freeze({ at: Object.freeze([...doors[0].at]), facing: doors[0].facing, plannedClosure: doors[0].plannedClosure }) : null,
  });
}

/** Turn a station into the inputs openWorkplaceCitizen and the treatment observer need at one placement. */
export function createHealerRoutine(station, { at, playerAt }, { healerId, placementDigest }) {
  const course = station.course.map(playerAt);
  const home = course[0], treatment = course.at(-1);
  return Object.freeze({
    course, home, treatment, patientPoint: at(station.patient),
    assignment: { id: healerId, occupation: 'healer', home, treatment, placement: placementDigest },
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-treatment', 'return-to-waiting'], rest: ['staff-treatment', 'staff-waiting'] },
  });
}

/** The same staffed-station check the Garden-Court clinic applies, for any derived healer routine. */
export function createHealerTreatmentObserver({ getWorld, readPlayer, readCitizen, isCurrent, routine, station,
  healerId, registrationRevision, source }) {
  return function readTreatment() {
    const healer = readCitizen(healerId);
    const actor = healer?.actor;
    if (healer?.registrationRevision !== registrationRevision || healer.intent !== 'staff-treatment' ||
        actor?.grounded !== true || !['active', 'idle'].includes(actor.state) ||
        Math.hypot(...actor.position.map((coordinate, axis) => coordinate - routine.treatment[axis])) > .18) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent, point: routine.patientPoint, floor: station.floor,
      source: { ...source, healerId, registrationRevision } })?.read() ?? null;
  };
}
