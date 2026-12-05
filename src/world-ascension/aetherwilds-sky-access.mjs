import { BLOCK, collides, raycast } from '../voxel.mjs';
import { AETHERWILDS_AERIAL_BUILDINGS } from './aetherwilds-aerial-buildings.mjs';

const sites = [
  ['sky-grain-locker', 'Sky grain locker', 'Verdant Highlands',
    [-1821, 38, -1644], [-1823, 38, -1644], [-1824, 184, -1639], [-1826, 184, -1639]],
  ['windwatch-lantern', 'Windwatch lantern', 'Verdant Highlands',
    [-672, 32, -4136], [-674, 32, -4136], [-672, 180, -4136], [-674, 180, -4136]],
  ['canopy-grain-locker', 'Canopy grain locker', 'Elderwood',
    [-2787, 34, -1645], [-2789, 34, -1645], [-2784, 166, -1639], [-2786, 166, -1639]],
  ['leafwatch-lantern', 'Leafwatch lantern', 'Elderwood',
    [-856, 40, -886], [-854, 40, -886], [-864, 171, -872], [-866, 171, -872]],
  ['skycap-grain-locker', 'Skycap grain locker', 'Fungal Expanse',
    [-2012, 45, -1626], [-2010, 45, -1626], [-2016, 183, -1629], [-2018, 183, -1629]],
  ['sporewatch-lantern', 'Sporewatch lantern', 'Fungal Expanse',
    [-1827, 39, -1451], [-1829, 39, -1451], [-1824, 181, -1448], [-1826, 181, -1448]],
  ['moonfen-grain-locker', 'Moonfen grain locker', 'Dreadmire',
    [-471, 19, -670], [-469, 19, -670], [-480, 173, -680], [-482, 173, -680]],
  ['duskwatch-lantern', 'Duskwatch lantern', 'Dreadmire',
    [-1440, 17, -3753], [-1442, 17, -3753], [-1440, 181, -3753], [-1442, 181, -3753]],
  ['skyfacet-grain-locker', 'Skyfacet grain locker', 'Prismatic Valley',
    [-3165, 26, -2795], [-3163, 26, -2795], [-3168, 188, -2792], [-3170, 188, -2792]],
  ['aurorawatch-lantern', 'Aurorawatch lantern', 'Prismatic Valley',
    [-3165, 27, -2028], [-3165, 27, -2030], [-3168, 176, -2025], [-3170, 176, -2025]],
  ['skygrass-grain-locker', 'Skygrass grain locker', 'Golden Savannah',
    [-672, 37, -2984], [-672, 37, -2986], [-672, 168, -2984], [-674, 168, -2984]],
  ['sunwatch-lantern', 'Sunwatch lantern', 'Golden Savannah',
    [-290, 51, -2218], [-292, 51, -2218], [-288, 183, -2217], [-290, 183, -2217]],
];
const landing = ([x, y, z]) => Object.freeze({ x: x + .5, feet: y + .001, z: z + .5, yaw: 0, pitch: 0 });
const waypoint = ([x, y, z]) => Object.freeze({ x, y, z });
const newSites = AETHERWILDS_AERIAL_BUILDINGS.map(entry => entry[6]);
export const AETHERWILDS_SKY_ROUTES = Object.freeze([...sites, ...newSites].flatMap(
  ([site, islandName, surfaceName, surfaceCell, surfaceMarker, islandCell, islandMarker]) => {
    const surface = landing(surfaceCell), island = landing(islandCell);
    return [
      Object.freeze({ id: site + ':ascend', direction: 'ascend', name: islandName, marker: waypoint(surfaceMarker),
        departure: surface, destination: island }),
      Object.freeze({ id: site + ':descend', direction: 'descend', name: surfaceName, marker: waypoint(islandMarker),
        departure: island, destination: surface }),
    ];
  }));

export function matchesAetherwildsSkyDeparture(route, pose) {
  const { departure } = route;
  return Math.abs(pose.feet - departure.feet) < .08 &&
    Math.hypot(pose.x - departure.x, pose.z - departure.z) <= .8;
}

export function supportedAetherwildsLanding(world, { x, feet, z }) {
  return !collides(world, x, feet, z) && collides(world, x, feet - .05, z);
}

export function observeAetherwildsSkyRoute(world, pose, eye, forward, resident) {
  if (world.seed !== 19 || !pose?.onGround) return null;
  const route = AETHERWILDS_SKY_ROUTES.find(candidate => matchesAetherwildsSkyDeparture(candidate, pose));
  if (!route) return null;
  const { x, y, z } = route.marker;
  if (![y - 1, y, y + 1].every(level => resident(x, level, z)) ||
      world.get(x, y - 1, z) === BLOCK.AIR || world.get(x, y, z) !== BLOCK.AIR ||
      world.get(x, y + 1, z) !== BLOCK.AIR || !supportedAetherwildsLanding(world, pose)) return null;
  const delta = [x + .5 - eye[0], y + .72 - eye[1], z + .5 - eye[2]];
  const reach = Math.hypot(...delta);
  if (reach > 2.7 || delta.reduce((dot, value, axis) => dot + value * forward[axis], 0) < reach * .97 ||
      raycast(world, eye, delta, reach)) return null;
  return route;
}
