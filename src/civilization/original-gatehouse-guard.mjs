// Ordinary service receiver for the guard of one exact original gatehouse.
// The guard alternates between its two authored posts: the gateway watch point and the
// guard room, both read from the gatehouse's own spaces and navigation. It never touches
// the gate (original-gatehouse-gate.mjs owns that), and adds no combat, hostile watching,
// weapons, garrison or admission policy.
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// Builder adcdef73, master-builder/session29-gatehouses.mjs blob 06dad98a, getMasterSession29Gatehouses()[0].
// The stock module materializer places module originals only in their source pose.
export const temperateSmallGatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:temperate:small:1',
  sourceVersion: '012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1',
  turns: Object.freeze([0]),
});
// Builder adcdef73, master-builder/session30-gatehouses.mjs blob 06c2ed79, getMasterSession30Gatehouses(): same authored
// guard room, gateway and "guard staffing" feature. Each source keeps its own registry so Temperate saves are unchanged.
export const mountainSmallGatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:mountain:small:1',
  sourceVersion: '39e1f0340320a89e1a3b143ac6959374a8318e99260844d49d0a8a59b1346026',
  turns: Object.freeze([0]),
});
// Same Builder blob 06c2ed79: the Snow small gatehouse's guard room, gateway and guard staffing feature.
export const snowSmallGatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:snow:small:1',
  sourceVersion: '8c8335e721881202095d2db11e2caf9d5fd4d757b6198f11c5f06ba410c5cd55',
  turns: Object.freeze([0]),
});
// Same Builder blob 06c2ed79: the Forest small gatehouse's guard room, gateway and guard staffing feature.
export const forestSmallGatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:enchanted-forest:small:1',
  sourceVersion: '17049b054e307032349c88e7a715617c919778cdade5cd1aa62b60f8b08eff85',
  turns: Object.freeze([0]),
});
// Builder adcdef73 unified catalog, Mountain small gatehouse 2: its own guard room, gateway and guard staffing feature.
export const mountainSmall2GatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:mountain:small:2',
  sourceVersion: '50e873146f84db6bcc8048bb98197f29f7d600ab895429797f3789e4d4dcb5f1',
  turns: Object.freeze([0]),
});
// Builder adcdef73 unified catalog, Temperate small gatehouse 2: its own guard room, gateway and guard staffing feature.
export const temperateSmall2GatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:temperate:small:2',
  sourceVersion: '5590539233b02e012a3b837d0f30c5aabdef18937d80006814365f2740ef09ca',
  turns: Object.freeze([0]),
});
// Builder adcdef73 unified catalog, Desert small gatehouse 1, Snow small gatehouse 2 and Forest small gatehouse 2: each authors its own
// guard room, gateway and guard staffing feature.
export const desertSmallGatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:desert:small:1',
  sourceVersion: '05196ccf9f51d9a9d5e72946a432c482c92e05e81dd0cd2c604809b452fe8c65',
  turns: Object.freeze([0]),
});
export const desertSmall2GatehouseGuardSource=Object.freeze({canonicalId:"r3:gatehouse:desert:small:2",sourceVersion:"dee6a8a66d75055df51dc060055dfd543056d2987532840afbabad1a9678bd5d",turns:Object.freeze([0])});
export const snowSmall2GatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:snow:small:2',
  sourceVersion: '4699990bc024183b0c7360433e5546c80c36ed59268751e8fd8bbc9d6befd8a9',
  turns: Object.freeze([0]),
});
export const forestSmall2GatehouseGuardSource = Object.freeze({
  canonicalId: 'r3:gatehouse:enchanted-forest:small:2',
  sourceVersion: 'a077fa6756d5974c125851698657c8cf52954413490fa884d32696c32dfebba5',
  turns: Object.freeze([0]),
});
const guardSources = new Map([
  ['temperate', { source: temperateSmallGatehouseGuardSource, registryGeneration: 'civ-temperate-gatehouse-guard', habitat: 'meadow' }],
  ['mountain', { source: mountainSmallGatehouseGuardSource, registryGeneration: 'civ-mountain-gatehouse-guard', habitat: 'mountain' }],
  ['snow', { source: snowSmallGatehouseGuardSource, registryGeneration: 'civ-snow-gatehouse-guard', habitat: 'snow' }],
  ['enchanted-forest', { source: forestSmallGatehouseGuardSource, registryGeneration: 'civ-forest-gatehouse-guard', habitat: 'enchanted-forest' }],
  ['temperate-small-2', { source: temperateSmall2GatehouseGuardSource, registryGeneration: 'civ-temperate-small-2-gatehouse-guard', habitat: 'meadow' }],
  ['mountain-small-2', { source: mountainSmall2GatehouseGuardSource, registryGeneration: 'civ-mountain-small-2-gatehouse-guard', habitat: 'mountain' }],
  ['desert', { source: desertSmallGatehouseGuardSource, registryGeneration: 'civ-desert-gatehouse-guard', habitat: 'desert' }],
  ['desert-small-2', {source:desertSmall2GatehouseGuardSource,registryGeneration:'civ-desert-small-2-gatehouse-guard',habitat:'desert'}],
  ['snow-small-2', { source: snowSmall2GatehouseGuardSource, registryGeneration: 'civ-snow-small-2-gatehouse-guard', habitat: 'snow' }],
  ['forest-small-2', { source: forestSmall2GatehouseGuardSource, registryGeneration: 'civ-forest-small-2-gatehouse-guard', habitat: 'enchanted-forest' }],
]);
const guardFor = plot => [...guardSources].find(([, { source }]) => plot?.canonicalId === source.canonicalId);
export const gatehouseGuardIntents = Object.freeze({ travel: Object.freeze(['walk-to-guard-room', 'return-to-gateway']),
  rest: Object.freeze(['staff-guard-room', 'watch-gateway']) });
// Stock long workplace stay (staffed publicans); stock guard model; the source authors neither name nor look.
const workplaceSeconds = 60, appearance = 'aw:leaf-weaver', displayName = 'Gatehouse Guard';
const key = (x, z) => x + ',' + z;

function nodePath(navigation, from, to) {
  const previous = new Map([[from, null]]), queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head];
    if (id === to) break;
    for (const { from: a, to: b } of navigation.edges ?? []) {
      const next = a === id ? b : b === id ? a : null;
      if (next !== null && !previous.has(next)) { previous.set(next, id); queue.push(next); }
    }
  }
  if (!previous.has(to)) return null;
  const path = [];
  for (let id = to; id !== null; id = previous.get(id)) path.unshift(id);
  return path;
}

/** The guard's two authored posts and the walk between them, in building cells. Throws with every reason. */
export function deriveGatehouseGuardPosts(blueprint) {
  const reasons = [];
  if (blueprint?.type !== 'gatehouse') reasons.push('not-a-gatehouse');
  if (!(blueprint?.features ?? []).some(feature => feature.name === 'future movable gate' &&
      /guard staffing/.test(feature.unresolvedDependency ?? ''))) reasons.push('no-authored-guard-staffing');
  const spaces = kind => (blueprint?.spaces ?? []).filter(space => space.kind === kind);
  const [room, ...extraRooms] = spaces('guard-access');
  const [gateway, ...extraGateways] = spaces('gateway');
  if (!room || extraRooms.length) reasons.push('needs-exactly-one-guard-room');
  if (!gateway || extraGateways.length) reasons.push('needs-exactly-one-gateway');
  const navigation = blueprint?.navigation ?? {};
  const nodes = new Map((navigation.nodes ?? []).map(node => [node.id, node]));
  const inside = (space, { x, y, z }) => x >= space.bounds.x && x < space.bounds.x + space.bounds.width &&
    y >= space.bounds.y && y < space.bounds.y + space.bounds.height && z >= space.bounds.z && z < space.bounds.z + space.bounds.depth;
  const postNode = room && nodes.get(room.accessNode);
  if (room && (!postNode || !inside(room, postNode))) reasons.push('post-outside-guard-room');
  const ids = postNode && nodes.has(navigation.entry) ? nodePath(navigation, navigation.entry, room.accessNode) : null;
  if (postNode && !ids) reasons.push('guard-room-not-reachable');
  const watchNode = ids && ids.length >= 2 && nodes.get(ids.at(-2));
  const inOpening = node => (blueprint?.openings ?? []).some(opening => opening.z === node.z && opening.y === node.y &&
    node.x >= opening.x && node.x < opening.x + opening.width);
  if (ids && (!watchNode || !gateway || !inside(gateway, watchNode) || inOpening(watchNode))) reasons.push('no-gateway-watch-point');
  const level = postNode?.y;
  if (watchNode && watchNode.y !== level) reasons.push('posts-on-different-levels');
  const support = new Set(), solid = new Set();
  for (const { cells } of blueprint?.modules ?? []) for (const [x, y, z] of cells) {
    if (y === level - 1) support.add(key(x, z));
    if (y >= level && y < level + 3) solid.add(key(x, z));
  }
  let cells;
  if (watchNode && postNode && !reasons.length) {
    if (watchNode.x !== postNode.x && watchNode.z !== postNode.z) reasons.push('diagonal-authored-edge');
    else {
      cells = [[watchNode.x, watchNode.z]];
      const dx = Math.sign(postNode.x - watchNode.x), dz = Math.sign(postNode.z - watchNode.z);
      for (let x = watchNode.x, z = watchNode.z; x !== postNode.x || z !== postNode.z;) { x += dx; z += dz; cells.push([x, z]); }
      const blocked = cells.find(([x, z]) => !support.has(key(x, z)) || solid.has(key(x, z)));
      if (blocked) reasons.push('route-blocked:' + blocked.join(','));
      if (cells.length < 3) reasons.push('posts-too-close');
    }
  }
  if (reasons.length) {
    const error = new Error('Gatehouse guard refused: ' + reasons.join(', '));
    error.reasons = reasons;
    throw error;
  }
  return Object.freeze({ canonicalId: blueprint.id, room: room.id, gateway: gateway.id, level,
    cells: Object.freeze(cells.map(cell => Object.freeze(cell))) });
}

const isExactPlot = plot => {
  const source = guardFor(plot)?.[1].source;
  return Boolean(source) && plot.sourceVersion === source.sourceVersion && source.turns.includes(plot.turns) &&
    Array.isArray(plot.origin) && plot.origin.length === 3 && plot.origin.every(Number.isSafeInteger);
};

/** The placed course from the gateway watch point to the guard room, checked on the actual world. Null refuses. */
export function inspectPlacedGatehouseGuard(world, blueprint, plot) {
  if (!isExactPlot(plot) || blueprint?.id !== plot.canonicalId || blueprint.biome !== guardFor(plot)[1].source.canonicalId.split(':')[2]) return null;
  let posts;
  try { posts = deriveGatehouseGuardPosts(blueprint); } catch { return null; }
  const at = tradePlacementTransform({ extents: { x: blueprint.envelope.width, z: blueprint.envelope.depth } }, plot);
  const course = posts.cells.map(([x, z]) => {
    const [wx, wy, wz] = at([x, posts.level, z]);
    const feet=[wy,wy-.5].find(y=>!collides(world,wx+.5,y,wz+.5)&&collides(world,wx+.5,y-.002,wz+.5));
    return feet===undefined?null:Object.freeze([wx+.5,feet,wz+.5]);
  });
  if (!course.every(Boolean)) return null;
  return Object.freeze({ posts, course: Object.freeze(course) });
}

/** Bind the guard to one exact placed gatehouse. Each refusal costs only this service. */
export async function openPlacedGatehouseGuard(ports, { scope, placement, placementSha256 }, plots, catalog) {
  const settlement = settlementClassForSite(scope?.site);
  const plot = (plots ?? []).find(isExactPlot);
  const entry = plot && catalog?.get(plot.canonicalId);
  if (!plot || !settlement || entry?.category !== 'gatehouse' || entry.sourceVersion !== plot.sourceVersion ||
      !entry.settlements?.includes(settlement) || !entry.placement?.orientations?.includes(plot.turns) || !ports.isCurrent()) return null;
  const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement, version: plot.sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readCitizen } = ports;
  const world = getWorld();
  const current = () => getWorld() === world && ports.isCurrent();
  const placed = inspectPlacedGatehouseGuard(world, blueprint, plot);
  if (!placed) return null;
  // A later edit on the walk stands the guard down; restoring it resumes the same saved workday.
  const sourceRevision = createMobSourceRevision(world), expected = JSON.stringify(placed.course);
  let lastRevision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const revision = sourceRevision();
    if (revision !== lastRevision) {
      clear = JSON.stringify(inspectPlacedGatehouseGuard(world, blueprint, plot)?.course) === expected;
      lastRevision = revision;
    }
    return clear;
  }
  const { course } = placed, watch = course[0], post = course.at(-1);
  const id = scope.site + ':gatehouse:guard';
  const { registryGeneration, habitat } = guardFor(plot)[1];
  const citizen = await openWorkplaceCitizen({ ...ports, scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement?.request?.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration, workplace: id,
    displayName, appearance, biome: habitat, workplaceSeconds,
    assignment: { id, occupation: 'gatehouse-guard', home: watch, guardRoom: post, placement: placementSha256 },
    shifts: [course.slice(1), course.slice(0, -1).reverse()], intents: gatehouseGuardIntents });
  if (!citizen) return null;
  /** Which authored post the registered guard is standing at, or null. */
  function readDuty() {
    const status = readCitizen(id), actor = status?.actor;
    if (!participates() || status?.registrationRevision !== citizen.registrationRevision || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state)) return null;
    const shift = gatehouseGuardIntents.rest.indexOf(status.intent);
    if (shift < 0) return null;
    const endpoint = shift === 0 ? post : watch;
    return Math.hypot(...endpoint.map((value, axis) => value - actor.position[axis])) <= .18 ? status.intent : null;
  }
  return Object.freeze({ citizen, course, readDuty });
}
