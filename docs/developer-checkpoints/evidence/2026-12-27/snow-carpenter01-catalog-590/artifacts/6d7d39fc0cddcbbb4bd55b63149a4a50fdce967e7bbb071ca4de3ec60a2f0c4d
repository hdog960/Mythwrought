import { PEACEFUL_ROLES, occupationIntent10 } from '../aetherwilds/civilization-ten.mjs';
import { peacefulWorkRoute19 } from '../aetherwilds/functionality-nineteen.mjs';
import { getSpecies } from '../mobs/species.mjs';
import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { ELDERWOOD_WORKPLACES } from './aetherwilds-workplaces.mjs';

const body = Object.freeze({ radius: .29, height: 1.68, collision: 'aabb' });
const movement = Object.freeze({ capabilities: Object.freeze(['walk']), speed: 2.3, stepHeight: 0 });
const habitat = Object.freeze({ biomes: Object.freeze(['elderwood']), depth: Object.freeze([30, 56]), light: Object.freeze([0, 1]) });
const colours = [
  ['#52664d', '#b39e68'],
  ['#615c85', '#add4a5'],
  ['#385c59', '#be9759'],
  ['#576b4e', '#c6bf96'],
];
const parts = [
  { box: [-.18, 1.26, -.17, .18, 1.62, .17], color: 2 },
  { box: [-.22, 1.54, -.19, .22, 1.68, .19], color: 1 },
  { box: [-.19, .54, -.14, .19, 1.29, .14], color: 0 },
  { box: [-.27, .65, -.1, -.17, 1.27, .1], color: 0, joint: -1 },
  { box: [.17, .65, -.1, .27, 1.27, .1], color: 0, joint: 1 },
  { box: [-.16, 0, -.13, -.025, .58, .13], color: 1, joint: 1 },
  { box: [.025, 0, -.13, .16, .58, .13], color: 1, joint: -1 },
];
const palettes = colours.map(([coat, trim]) => [coat, trim, '#ac8968'].map(hex =>
  [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255)));
function meshFor(palette) {
  return Float32Array.from(parts.flatMap(({ box, color, joint = 0 }) => {
    const shape = prototypeSurfaceMesh({ prototypeOnly: true, boxes: [box] });
    const [r, g, b] = palette[color];
    return [...shape.indices].flatMap(vertex => {
      const at = vertex * 3, normal = shape.normals[at + 1], shade = normal > 0 ? 1 : normal < 0 ? .65 : .83;
      return [...shape.positions.subarray(at, at + 3), r * shade, g * shade, b * shade, joint];
    });
  }));
}

const template = getSpecies('fox');
const workers = ELDERWOOD_WORKPLACES.map(({ id, build, center: [cx, floor, cz] }, index) => {
  const room = build();
  const role = PEACEFUL_ROLES.find(entry => entry.id === id);
  const work = peacefulWorkRoute19(id, { biome: room.biome, resident: true });
  if (work?.building !== room.id) throw Error('Original Elderwood workplace does not match ' + id);
  const route = Object.freeze(work.route.map(({ x, y, z }) => Object.freeze([cx - z + .5, floor + y, cz + x + .5])));
  const displayName = id.slice(3).split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  const species = Object.freeze({ ...template, id, displayName, body, habitat, movement,
    render: Object.freeze({ model: id, animation: 'biped' }) });
  return Object.freeze({ id, biome: room.biome, workplace: room.name, role, route, home: route[0],
    hostile: false, species, mesh: meshFor(palettes[index]) });
});
export const ELDERWOOD_WORKERS = Object.freeze(workers);

function routeDistance(position, point) {
  return Math.hypot(position[0] - point[0], position[2] - point[2]);
}
export function workerPositionIsValid(worker, position) {
  if (Math.abs(worker.home[1] - position[1]) > .08) return false;
  // Nav points are one block apart. A saved body may be anywhere on that path.
  return worker.route.some(point => routeDistance(position, point) <= .56);
}
export function advanceWorkplaceActor(worker, actor, state, resident) {
  if (state.waypoint === undefined) {
    const nearest = worker.route.reduce((best, point, index) =>
      routeDistance(actor.position, point) < best.distance ? { index, distance: routeDistance(actor.position, point) } : best,
    { index: 0, distance: Infinity });
    state.waypoint = nearest.index;
  }
  let goal = worker.route[state.waypoint];
  if (routeDistance(actor.position, goal) <= .07 && state.waypoint < worker.route.length - 1) {
    state.waypoint++;
    goal = worker.route[state.waypoint];
  }
  const dx = goal[0] - actor.position[0], dz = goal[2] - actor.position[2];
  const remaining = Math.hypot(dx, dz);
  const working = remaining <= .07 && state.waypoint === worker.route.length - 1;
  state.intent = occupationIntent10(worker.id, { biome: worker.biome, resident: resident(...actor.position),
    workplace: working ? worker.role.workplace : null })?.kind ?? 'hold';
  if (working || !resident(...goal) || state.intent === 'hold') return { direction: [0, 0], mode: 'walk' };
  return { direction: [dx / remaining, dz / remaining], mode: 'walk', pace: Math.min(.8, remaining * 3) };
}
