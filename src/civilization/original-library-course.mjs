import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';

const moves = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const key = point => point.join(',');
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');

/** Follow the authored navigation between two original rooms at walking height. */
export function inspectOriginalGroundedInstitutionCourse(world, original, plot, firstKind, destinationKind) {
  const first = original.spaces.find(({ kind }) => kind === firstKind)?.access;
  const destination = original.spaces.find(({ kind }) => kind === destinationKind)?.access;
  if (!first || !destination) return null;
  const { overlay, placement } = originalInstitutionPlacement(original, plot.sourceVersion);
  const facings = ['north', 'east', 'south', 'west'];
  const facing = facings[(facings.indexOf(placement.entrances[0].facing) + plot.turns) % 4];
  const { playerAt } = housePositions(overlay, { ...plot, entrances: [{ facing }] });
  const place = ([x, y, z]) => playerAt([x + .5, y, z + .5]);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const waypoints = new Set(original.navigation.map(({ at }) => key(at)));
  if (!waypoints.has(key(first)) || !waypoints.has(key(destination)) ||
      !query.grounded(place(first), species.body) || !query.grounded(place(destination), species.body)) return null;
  const prior = new Map([[key(first), null]]);
  const queue = [first], goal = key(destination);
  for (let index = 0; index < queue.length && !prior.has(goal); index++) {
    const point = queue[index], [x, y, z] = point;
    for (const [dx, dz] of moves) {
      const next = [x + dx, y, z + dz], id = key(next);
      if (prior.has(id) || !waypoints.has(id) || !query.grounded(place(next), species.body)) continue;
      prior.set(id, point);
      queue.push(next);
    }
  }
  if (!prior.has(goal)) return null;
  const local = [];
  for (let point = destination; point; point = prior.get(key(point))) local.push(point);
  local.reverse();
  if (local.length < 2) return null;
  return { first, destination, local, route: local.map(place) };
}

/** Derive a librarian's course from the original catalogue and reading room. */
export function inspectOriginalLibraryCourse(world, original, plot) {
  if (original.type !== 'library') return null;
  const course = inspectOriginalGroundedInstitutionCourse(world, original, plot, 'catalogue', 'reading-room');
  return course && { catalogue: course.first, reader: course.destination, local: course.local, route: course.route };
}
