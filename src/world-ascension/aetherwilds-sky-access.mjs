import { BLOCK, collides, raycast } from '../voxel.mjs';

const surface = Object.freeze({ x: -1820.5, feet: 38.001, z: -1643.5, yaw: 0, pitch: 0 });
const island = Object.freeze({ x: -1823.5, feet: 184.001, z: -1638.5, yaw: 0, pitch: 0 });
const marker = (x, y, z) => Object.freeze({ x, y, z });
export const AETHERWILDS_SKY_ROUTES = Object.freeze([
  Object.freeze({ direction: 'ascend', name: 'Sky grain locker', marker: marker(-1823, 38, -1644),
    departure: surface, destination: island }),
  Object.freeze({ direction: 'descend', name: 'Verdant Highlands', marker: marker(-1826, 184, -1639),
    departure: island, destination: surface }),
]);

export function supportedAetherwildsLanding(world, { x, feet, z }) {
  return !collides(world, x, feet, z) && collides(world, x, feet - .05, z);
}

export function observeAetherwildsSkyRoute(world, pose, eye, forward, resident) {
  if (world.seed !== 19 || !pose?.onGround) return null;
  const route = AETHERWILDS_SKY_ROUTES.find(({ departure }) =>
    Math.abs(pose.feet - departure.feet) < .08 && Math.hypot(pose.x - departure.x, pose.z - departure.z) <= .8);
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
