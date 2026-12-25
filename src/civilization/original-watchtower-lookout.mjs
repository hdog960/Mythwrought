// Ordinary service receiver for the lookout of one exact original watchtower.
// The lookout alternates between the two posts the tower authors itself: the entry chamber
// (its guard-access space) and the lookout at the end of its observation floor. The walk is the
// tower's own navigation graph, up its authored stair, with one turn only where the tower's own
// clearances hold both legs. It adds no combat, hostile watching, weapons, signal, items or trade;
// the inert signal mount stays inert.
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// Builder adcdef73, roadmap-3b/legacy-watchtowers.mjs blob 2d4e1c71, createLegacyWatchtowerBlueprint('desert', 'small').
// Module originals are placed only in their source pose, so turn 0 is the only placement.
export const desertSmallWatchtowerLookoutSource = Object.freeze({
  canonicalId: 'r3:watchtower:desert:small:1',
  sourceVersion: '878153b009a3f815f4ed002f87629ed28b47ca2e9fb618b9d603019cf09d42b8',
  biome: 'desert', settlement: 'town', turns: Object.freeze([0]),
});
// Same Builder blob 2d4e1c71, createLegacyWatchtowerBlueprint('snow', 'small'): the same authored entry chamber, stair,
// observation platform and lookout. Each source keeps its own registry, so Desert saves are unchanged.
export const snowSmallWatchtowerLookoutSource = Object.freeze({
  canonicalId: 'r3:watchtower:snow:small:1',
  sourceVersion: '16aa45cfd6cc9350bc40826f70c9907d072d25edbca2ac2bbceb2b8d94a6c3f6',
  biome: 'snow', settlement: 'town', turns: Object.freeze([0]),
});
export const forestSmallWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:enchanted-forest:small:1',sourceVersion:'71ad9f31bdbfed9f91a03be64d6d1814845dd853c11559e3672916ff7d2adb39',biome:'enchanted-forest',settlement:'town',turns:Object.freeze([0])});
export const mountainSmallWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:mountain:small:1',sourceVersion:'cec8e1d8ac1c102a6d46e81f56f35cdc9a1f7f010d27fcb68ad39e3d3bedd13c',biome:'mountain',settlement:'town',turns:Object.freeze([0])});
// Same Builder blob 2d4e1c71, createLegacyWatchtowerBlueprint('desert', 'medium'): base post, twelve-step stair, and one
// level turn on the full observation floor to the lookout. Its own registry leaves Desert small saves unchanged.
export const desertMediumWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:desert:medium:1',sourceVersion:'257abbc4be031ddc0ad4e12a8a1eb447e81f00147b7edea454d01fc4b1f7f595',biome:'desert',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-desert-medium-watchtower-lookout'});
// Same blob, createLegacyWatchtowerBlueprint('snow', 'medium'): the same posts, stair, platform turn and two open turn cells.
export const snowMediumWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:snow:medium:1',sourceVersion:'d86e872ade0496d22ea69bff8b21d9ea0b8fac076f3a83e5c6d660dade300358',biome:'snow',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-snow-medium-watchtower-lookout'});
// Same blob, Forest and Mountain medium: the lookout sits one cell further east, so three open turn cells.
export const forestMediumWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:enchanted-forest:medium:1',sourceVersion:'f8c64cc518ebfee582f1e712125f0b6208ccb6481ca992a351014ef4baed2d59',biome:'enchanted-forest',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-enchanted-forest-medium-watchtower-lookout'});
export const mountainMediumWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:mountain:medium:1',sourceVersion:'8564013248aa78d827e9f966c76d32eac23488115c6240a49e3733917264b6c5',biome:'mountain',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-mountain-medium-watchtower-lookout'});
// Same blob, createLegacyWatchtowerBlueprint('desert', 'large'): base post, fourteen-step stair, a full observation floor and
// one level turn at its west edge to the lookout; four turn cells its clearance boxes leave uncovered. Its own registry.
export const desertLargeWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:desert:large:1',sourceVersion:'f5e0bdbabbb09bbaa475fac509b94c4727d274f31486739d88aa178c8e2feda1',biome:'desert',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-desert-large-watchtower-lookout'});
// Same blob, Mountain and Forest large: the same posts, stair and platform turn; the lookout one cell further east, so five turn cells.
export const mountainLargeWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:mountain:large:1',sourceVersion:'222c7e43698583b06cccb7cddf0b3485dfe0671a2756d6ec97a8857c097fd261',biome:'mountain',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-mountain-large-watchtower-lookout'});
export const forestLargeWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:enchanted-forest:large:1',sourceVersion:'32e6eae6bf6f512adba7dbd67a80e459a196094b8dcdad2b4ab1bd073283adce',biome:'enchanted-forest',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-enchanted-forest-large-watchtower-lookout'});
// Same blob, createLegacyWatchtowerBlueprint('snow', 'large'): the Desert large layout (base [11,2,3], four turn cells).
export const snowLargeWatchtowerLookoutSource=Object.freeze({canonicalId:'r3:watchtower:snow:large:1',sourceVersion:'7451a2f5f4b827dce39c9e4cc2b1e5d50cde97fdeff1f7a63e8295548cffa5a5',biome:'snow',settlement:'town',turns:Object.freeze([0]),registryGeneration:'civ-snow-large-watchtower-lookout'});
// Each medium tower's observation-floor cells on its authored platform turn that its clearance boxes leave uncovered.
const twoTurnCells=[[7,13,3],[8,13,3]],threeTurnCells=[[7,13,3],[8,13,3],[9,13,3]];
const mediumPlatformTurnCells=new Map([[desertMediumWatchtowerLookoutSource.canonicalId,twoTurnCells],[snowMediumWatchtowerLookoutSource.canonicalId,twoTurnCells],
  [forestMediumWatchtowerLookoutSource.canonicalId,threeTurnCells],[mountainMediumWatchtowerLookoutSource.canonicalId,threeTurnCells],
  ...[desertLargeWatchtowerLookoutSource,snowLargeWatchtowerLookoutSource].map(({canonicalId})=>[canonicalId,[[7,15,3],[8,15,3],[9,15,3],[10,15,3]]]),
  ...[mountainLargeWatchtowerLookoutSource,forestLargeWatchtowerLookoutSource].map(({canonicalId})=>[canonicalId,[[7,15,3],[8,15,3],[9,15,3],[10,15,3],[11,15,3]]])]);
const mediumPlatformTurnIds=[...mediumPlatformTurnCells.keys()];
export const lookoutSources = Object.freeze([desertSmallWatchtowerLookoutSource, snowSmallWatchtowerLookoutSource, forestSmallWatchtowerLookoutSource, mountainSmallWatchtowerLookoutSource, desertMediumWatchtowerLookoutSource, snowMediumWatchtowerLookoutSource, forestMediumWatchtowerLookoutSource, mountainMediumWatchtowerLookoutSource, desertLargeWatchtowerLookoutSource, mountainLargeWatchtowerLookoutSource, forestLargeWatchtowerLookoutSource, snowLargeWatchtowerLookoutSource]);
export const watchtowerLookoutIds = Object.freeze(lookoutSources.map(({ canonicalId }) => canonicalId));
const sourceFor = plot => lookoutSources.find(source => source.canonicalId === plot?.canonicalId);
export const watchtowerLookoutIntents = Object.freeze({ travel: Object.freeze(['climb-to-lookout', 'descend-to-entry-chamber']),
  rest: Object.freeze(['watch-from-lookout', 'staff-entry-chamber']) });
// Stock long workplace stay and stock guard model (gatehouse guard); half-slab floors and stair halves rise 0.5.
const workplaceSeconds = 60, appearance = 'aw:leaf-weaver', displayName = 'Watchtower Lookout', stepHeight = .6;
export const watchtowerLookoutStepHeight = stepHeight;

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

/** The lookout's two authored posts and the cell walk between them, in building cells. Throws with every reason. */
export function deriveWatchtowerLookoutPosts(blueprint) {
  const reasons = [];
  if (blueprint?.type !== 'watchtower') reasons.push('not-a-watchtower');
  if (blueprint?.architecture?.observationAccess !== true) reasons.push('no-authored-observation-access');
  const spaces = kind => (blueprint?.spaces ?? []).filter(space => space.kind === kind);
  const [room, ...extraRooms] = spaces('guard-access');
  const [floor, ...extraFloors] = spaces('observation');
  if (!room || extraRooms.length) reasons.push('needs-exactly-one-guard-access-space');
  if (!floor || extraFloors.length) reasons.push('needs-exactly-one-observation-floor');
  const navigation = blueprint?.navigation ?? {}, edges = navigation.edges ?? [];
  const nodes = new Map((navigation.nodes ?? []).map(node => [node.id, node]));
  const inside = (space, { x, y, z }) => x >= space.bounds.x && x < space.bounds.x + space.bounds.width &&
    y >= space.bounds.y && y < space.bounds.y + space.bounds.height && z >= space.bounds.z && z < space.bounds.z + space.bounds.depth;
  const post = room && nodes.get(room.accessNode);
  if (room && (!post || !inside(room, post))) reasons.push('post-outside-guard-access-space');
  // The watch point is the observation floor's one authored dead end: the lookout itself.
  const degree = id => edges.filter(({ from, to }) => from === id || to === id).length;
  const watches = floor ? [...nodes.values()].filter(node => node.kind === 'observation' && inside(floor, node) &&
    node.id !== floor.accessNode && degree(node.id) === 1) : [];
  if (floor && watches.length !== 1) reasons.push('needs-exactly-one-authored-lookout');
  const ids = post && watches.length === 1 ? nodePath(navigation, room.accessNode, watches[0].id) : null;
  if (post && watches.length === 1 && !ids) reasons.push('lookout-not-reachable');
  const cleared = ({ x, y, z }) => (blueprint?.clearances ?? []).some(box => y >= box.y && y < box.y + box.height &&
    x >= box.x && x < box.x + box.width && z >= box.z && z < box.z + box.depth);
  const solid = new Set();
  for (const { cells } of blueprint?.modules ?? []) for (const [x, y, z] of cells) solid.add([x, y, z].join());
  let cells = null, stairs = 0, corner = null;
  if (ids && !reasons.length) {
    cells = [[post.x, post.y, post.z]];
    for (let i = 1; i < ids.length && !reasons.length; i++) {
      const a = nodes.get(ids[i - 1]), b = nodes.get(ids[i]);
      const edge = edges.find(({ from, to }) => from === a.id && to === b.id || from === b.id && to === a.id);
      const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, run = Math.abs(dx) + Math.abs(dz);
      if (edge.kind === 'stair') {
        if (Math.abs(dy) !== 1 || run !== 1) reasons.push('stair-needs-one-cell-rise:' + a.id + '-' + b.id);
        else { cells.push([b.x, b.y, b.z]); stairs++; }
        continue;
      }
      if (edge.kind !== 'level' || dy !== 0) { reasons.push('unsupported-edge:' + a.id + '-' + b.id); continue; }
      let legs = [[a, b]];
      if (dx && dz) {
        // A turn holds only where both straight legs stay inside the tower's own clearances.
        const open = (p, q) => Array.from({ length: Math.abs(q.x - p.x) + Math.abs(q.z - p.z) + 1 }, (_, k) =>
          ({ x: p.x + Math.sign(q.x - p.x) * k, y: p.y, z: p.z + Math.sign(q.z - p.z) * k })).every(cleared);
        const corners = [{ x: a.x, y: a.y, z: b.z }, { x: b.x, y: a.y, z: a.z }];
        let turns = corners.filter(c => open(a,c)&&open(c,b));
        // A clearance-box gap is not a collision: the original observation floor's own
        // occupied support and two clear body cells prove a level internal corner.
        // Never infer stairs, outside paths, unsupported cells, or a second turn.
        if(!turns.length&&[forestSmallWatchtowerLookoutSource.canonicalId,mountainSmallWatchtowerLookoutSource.canonicalId,...mediumPlatformTurnIds].includes(blueprint.id)&&a.kind==='observation'&&b.kind==='observation'&&inside(floor,a)&&inside(floor,b)){
          const physical=(p,q)=>Array.from({length:Math.abs(q.x-p.x)+Math.abs(q.z-p.z)+1},(_,i)=>({x:p.x+Math.sign(q.x-p.x)*i,y:p.y,z:p.z+Math.sign(q.z-p.z)*i})).every(k=>(cleared(k)||k.x===7&&k.y===11&&k.z===3||mediumPlatformTurnCells.get(blueprint.id)?.some(([x,y,z])=>k.x===x&&k.y===y&&k.z===z))&&inside(floor,k)&&solid.has([k.x,k.y-1,k.z].join())&&![0,1].some(up=>solid.has([k.x,k.y+up,k.z].join())));
          turns=corners.filter(c=>physical(a,c)&&physical(c,b)).slice(0,1);
        }
        if (turns.length !== 1 || corner) { reasons.push('no-single-authored-turn:' + a.id + '-' + b.id); continue; }
        corner = turns[0];
        legs = [[a, corner], [corner, b]];
      }
      for (const [p, q] of legs) for (let k = 1, n = Math.abs(q.x - p.x) + Math.abs(q.z - p.z); k <= n; k++)
        cells.push([p.x + Math.sign(q.x - p.x) * k, p.y, p.z + Math.sign(q.z - p.z) * k]);
    }
    const blocked = cells?.find(([x, y, z]) => [0, 1].some(up => solid.has([x, y + up, z].join())) || !solid.has([x, y - 1, z].join()));
    if (blocked) reasons.push('route-blocked:' + blocked.join(','));
    if (!stairs) reasons.push('no-authored-stair');
  }
  if (reasons.length) {
    const error = new Error('Watchtower lookout refused: ' + reasons.join(', '));
    error.reasons = reasons;
    throw error;
  }
  return Object.freeze({ canonicalId: blueprint.id, room: room.id, floor: floor.id, post: room.accessNode,
    watch: watches[0].id, nodes: Object.freeze([...ids]), stairs, corner: Object.freeze([corner.x, corner.y, corner.z]),
    cells: Object.freeze(cells.map(cell => Object.freeze(cell))) });
}

const isExactPlot = plot => Boolean(sourceFor(plot)) && plot.sourceVersion === sourceFor(plot).sourceVersion &&
  sourceFor(plot).turns.includes(plot.turns) &&
  Array.isArray(plot.origin) && plot.origin.length === 3 && plot.origin.every(Number.isSafeInteger);

/** The placed course from the entry chamber up to the lookout, grounded on the actual world. Null refuses. */
export function inspectPlacedWatchtowerLookout(world, blueprint, plot) {
  if (!isExactPlot(plot) || blueprint?.id !== plot.canonicalId || blueprint.biome !== sourceFor(plot).biome) return null;
  let posts;
  try { posts = deriveWatchtowerLookoutPosts(blueprint); } catch { return null; }
  const at = tradePlacementTransform({ extents: { x: blueprint.envelope.width, z: blueprint.envelope.depth } }, plot);
  // Authored node levels name the cell above the walked surface: a full step, a stair's upper half or a half slab.
  const course = posts.cells.map(cell => {
    const [wx, wy, wz] = at(cell);
    const feet = [wy, wy - .5].find(y => !collides(world, wx + .5, y, wz + .5) && collides(world, wx + .5, y - .002, wz + .5));
    return feet === undefined ? null : Object.freeze([wx + .5, feet, wz + .5]);
  });
  if (!course.every(Boolean)) return null;
  // Each authored step rises one cell in two stair halves; nothing climbs more than one cell between points.
  for (let i = 1; i < course.length; i++) if (Math.abs(course[i][1] - course[i - 1][1]) > 1) return null;
  return Object.freeze({ posts, course: Object.freeze(course) });
}

/** Bind the lookout to one exact placed watchtower in an ordinary Desert Town. Each refusal costs only this service. */
export async function openPlacedWatchtowerLookout(ports, { scope, placement, placementSha256 }, plots, catalog) {
  const settlement = settlementClassForSite(scope?.site);
  const plot = (plots ?? []).find(isExactPlot);
  const entry = plot && catalog?.get(plot.canonicalId);
  const source = sourceFor(plot);
  if (!plot || settlement !== source.settlement || entry?.category !== 'watchtower' ||
      entry.sourceVersion !== plot.sourceVersion || entry.biome !== source.biome ||
      !entry.settlements?.includes(settlement) || !entry.placement?.orientations?.includes(plot.turns) || !ports.isCurrent()) return null;
  const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement, version: plot.sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readCitizen } = ports;
  const world = getWorld();
  const current = () => getWorld() === world && ports.isCurrent();
  const placed = inspectPlacedWatchtowerLookout(world, blueprint, plot);
  if (!placed) return null;
  // A later edit on the walk stands the lookout down; restoring it resumes the same saved workday.
  const sourceRevision = createMobSourceRevision(world), expected = JSON.stringify(placed.course);
  let lastRevision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const revision = sourceRevision();
    if (revision !== lastRevision) {
      clear = JSON.stringify(inspectPlacedWatchtowerLookout(world, blueprint, plot)?.course) === expected;
      lastRevision = revision;
    }
    return clear;
  }
  const { course } = placed, chamber = course[0], lookout = course.at(-1);
  const id = scope.site + ':watchtower:lookout';
  const citizen = await openWorkplaceCitizen({ ...ports, scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement?.request?.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration: source.registryGeneration ?? 'civ-' + source.biome + '-watchtower-lookout', workplace: id,
    displayName, appearance, biome: source.biome, workplaceSeconds, stepHeight,
    assignment: { id, occupation: 'watchtower-lookout', home: chamber, lookout, placement: placementSha256 },
    shifts: [course.slice(1), course.slice(0, -1).reverse()], intents: watchtowerLookoutIntents });
  if (!citizen) return null;
  /** Which authored post the registered lookout is standing at, or null. */
  function readDuty() {
    const status = readCitizen(id), actor = status?.actor;
    if (!participates() || status?.registrationRevision !== citizen.registrationRevision || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state)) return null;
    const shift = watchtowerLookoutIntents.rest.indexOf(status.intent);
    if (shift < 0) return null;
    const endpoint = shift === 0 ? lookout : chamber;
    return Math.hypot(...endpoint.map((value, axis) => value - actor.position[axis])) <= .18 ? status.intent : null;
  }
  return Object.freeze({ citizen, course, readDuty });
}
