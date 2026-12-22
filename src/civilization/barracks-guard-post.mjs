// Reusable guard workday derived from a barracks' own authored rooms and navigation.
// The post is read from the original blueprint: its single muster space, its single
// duty room, the one guard door and the authored navigation graph between them.
// Nothing here places a building, grants a site, adds combat, weapons or gate
// controls, or changes any role the source did not author.
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// The barracks source names this staffing as its only unimplemented role.
export const garrisonRoleFeature = 'not-installed garrison AI';
export const guardOccupation = 'barracks-guard';
// The existing long workplace stay used by staffed publicans (seconds on duty per cycle).
export const guardDutySeconds = 60;
const solidRoles = new Set(['wall', 'room-bulkhead', 'equipment-store', 'regional-eave-pier', 'roof',
  'source-bearing-roof-mass', 'foundation', 'floor']);
const key = (x, z) => x + ',' + z;

function nodePath(navigation, from, to) {
  const previous = new Map([[from, null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head];
    if (id === to) break;
    // Authored edge order, both directions, keeps the path deterministic.
    for (const { from: a, to: b } of navigation.edges ?? []) {
      const next = a === id ? b : b === id ? a : null;
      if (next !== null && !previous.has(next)) {
        previous.set(next, id);
        queue.push(next);
      }
    }
  }
  if (!previous.has(to)) return null;
  const path = [];
  for (let id = to; id !== null; id = previous.get(id)) path.unshift(id);
  return path;
}

/**
 * Read the guard's post from an original barracks. Every refusal is reported at once.
 * Returns building-coordinate cells; feet level is the authored room level.
 */
export function deriveGuardPost(blueprint) {
  const reasons = [];
  if (blueprint?.type !== 'barracks') reasons.push('not-a-barracks');
  if (!(blueprint?.features ?? []).some(feature => feature.name === garrisonRoleFeature &&
      /guard/i.test(feature.unresolvedDependency ?? ''))) reasons.push('no-authored-garrison-role');
  const spaces = kind => (blueprint?.spaces ?? []).filter(space => space.kind === kind);
  const [muster, ...extraMuster] = spaces('muster');
  const [duty, ...extraDuty] = spaces('duty');
  if (!muster || extraMuster.length) reasons.push('needs-exactly-one-muster-space');
  if (!duty || extraDuty.length) reasons.push('needs-exactly-one-duty-room');
  const navigation = blueprint?.navigation ?? {};
  const nodes = new Map((navigation.nodes ?? []).map(node => [node.id, node]));
  const doors = blueprint?.openings ?? [];
  if (doors.length !== 1) reasons.push('needs-exactly-one-guard-door');
  const entry = nodes.get(navigation.entry);
  if (!entry || (doors.length === 1 && (doors[0].x !== entry.x || doors[0].z !== entry.z))) reasons.push('entry-is-not-the-guard-door');
  const inside = (space, x, z) => x >= space.bounds.x && x < space.bounds.x + space.bounds.width &&
    z >= space.bounds.z && z < space.bounds.z + space.bounds.depth;
  const postNode = duty && nodes.get(duty.accessNode);
  const musterNode = muster && nodes.get(muster.accessNode);
  if (duty && (!postNode || !inside(duty, postNode.x, postNode.z))) reasons.push('post-outside-duty-room:' + duty.id);
  if (muster && (!musterNode || !inside(muster, musterNode.x, musterNode.z))) reasons.push('muster-node-outside-muster:' + muster.id);
  const level = musterNode?.y;
  if (musterNode && postNode && postNode.y !== level) reasons.push('post-not-on-muster-level');

  // Solid authored cells at the walking level and above; floor support one below.
  const solid = new Set(), support = new Set();
  for (const module of blueprint?.modules ?? []) for (const [x, y, z] of module.cells) {
    if (!solidRoles.has(module.role)) continue;
    if (y === level - 1) support.add(key(x, z));
    if (y >= level && y < level + 3) solid.add(key(x, z));
  }
  const walkable = (x, z) => support.has(key(x, z)) && !solid.has(key(x, z));
  function expand(ids) {
    const cells = [];
    for (let index = 0; index < ids.length; index++) {
      const node = nodes.get(ids[index]);
      if (index === 0) { cells.push([node.x, node.z]); continue; }
      const [px, pz] = cells.at(-1);
      if (node.x !== px && node.z !== pz) return { error: 'diagonal-authored-edge:' + ids[index - 1] + '>' + ids[index] };
      const dx = Math.sign(node.x - px), dz = Math.sign(node.z - pz);
      for (let x = px, z = pz; x !== node.x || z !== node.z;) { x += dx; z += dz; cells.push([x, z]); }
    }
    const blocked = cells.find(([x, z]) => !walkable(x, z));
    return blocked ? { error: 'route-blocked:' + blocked.join(',') } : { cells };
  }
  let toPost, fromDoor;
  if (musterNode && postNode && level !== undefined) {
    const ids = nodePath(navigation, muster.accessNode, duty.accessNode);
    if (!ids) reasons.push('muster-does-not-reach-post');
    else {
      toPost = expand(ids);
      if (toPost.error) reasons.push(toPost.error);
      else if (toPost.cells.length < 3) reasons.push('post-too-close-to-muster');
    }
    const doorIds = entry && nodePath(navigation, navigation.entry, muster.accessNode);
    if (entry && !doorIds) reasons.push('guard-door-does-not-reach-muster');
    else if (doorIds) {
      fromDoor = expand(doorIds);
      if (fromDoor.error) reasons.push('door-' + fromDoor.error);
    }
  }
  if (reasons.length) {
    const error = new Error('Guard post refused: ' + reasons.join(', '));
    error.reasons = reasons;
    throw error;
  }
  const cells = toPost.cells;
  return Object.freeze({
    canonicalId: blueprint.id, musterSpace: muster.id, postRoom: duty.id, level,
    doorSteps: fromDoor.cells.length - 1,
    cells: Object.freeze(cells.map(cell => Object.freeze([...cell]))),
    course: Object.freeze(cells.map(([x, z]) => Object.freeze([x + .5, level, z + .5]))),
    post: Object.freeze([cells.at(-1)[0], level, cells.at(-1)[1]]),
  });
}

/** Turn a post into the inputs openWorkplaceCitizen needs at one placement. */
export function createGuardRoutine(post, { playerAt }, { guardId, placementDigest }) {
  const course = post.course.map(playerAt);
  const home = course[0], station = course.at(-1);
  return Object.freeze({
    course, home, station,
    assignment: { id: guardId, occupation: guardOccupation, home, post: station, placement: placementDigest },
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['report-to-post', 'return-to-muster'], rest: ['on-duty', 'muster'] },
    workplaceSeconds: guardDutySeconds,
  });
}

/** True only while the registered guard stands grounded at its authored post. */
export function createGuardDutyCheck({ readCitizen, guardId, registrationRevision, routine }) {
  return function isOnDuty() {
    const guard = readCitizen(guardId);
    const actor = guard?.actor;
    return guard?.registrationRevision === registrationRevision && guard.intent === 'on-duty' &&
      actor?.grounded === true && ['active', 'idle'].includes(actor.state) &&
      Math.hypot(...actor.position.map((value, axis) => value - routine.station[axis])) <= .18;
  };
}

/**
 * Register the guard through the stock workplace citizen. It still needs the
 * reviewed placement receipt for this barracks; without one it returns null.
 * Name and appearance are not authored by the source, so the caller supplies them.
 */
export function openBarracksGuard(ports, { placement, placementReceipt, reference, routine, displayName, appearance, biome,
  workplace }) {
  if (typeof displayName !== 'string' || !displayName || typeof appearance !== 'string' || !appearance ||
      typeof workplace !== 'string' || !workplace) return Promise.resolve(null);
  return openWorkplaceCitizen({ ...ports, placement, placementReceipt, reference, shifts: routine.shifts, intents: routine.intents,
    assignment: routine.assignment, displayName, appearance, biome, workplace,
    registryGeneration: 'civ-barracks-guard', workplaceSeconds: routine.workplaceSeconds });
}
