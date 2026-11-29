// A grounded Glacierlands labyrinth with three ice partitions.
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { stepPlayer } from '../physics.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const waypoints = [[-8, -4], [-5, -4], [-5, 4], [-2, 4], [-2, -4], [1, -4], [1, 4], [8, 4]];
const walls = [];
for (let run = -6; run <= 6; run++) {
  for (let side = -6; side <= 6; side++) {
    const gate = run === -6 && side === -4 || run === 6 && side === 4;
    const boundary = Math.max(Math.abs(run), Math.abs(side)) === 6;
    const partition = (run === -3 || run === 3) && side <= 2 || run === 0 && side >= -2;
    if (!gate && (boundary || partition)) walls.push([run, side]);
  }
}

export function surveyCrystalLabyrinth(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .74) return null;
  const [dx, dz] = directions[turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .58) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 15 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  function station(run, side) {
    const [a, b] = at(run, side), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return false;
    route.push([a, y + 1, b]);
    return true;
  }
  if (!station(...waypoints[0])) return null;
  for (let i = 1; i < waypoints.length; i++) {
    let [run, side] = waypoints[i - 1];
    const [to, across] = waypoints[i], dr = Math.sign(to - run), ds = Math.sign(across - side);
    while (run !== to || side !== across) {
      run += dr;
      side += ds;
      if (!station(run, side)) return null;
    }
  }
  const crests = [];
  for (const [run, side] of walls) {
    const [a, b] = at(run, side), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3) return null;
    const buttress = Math.abs(run) === 6 && Math.abs(side) === 5;
    const height = buttress ? 4 : 2 + Number((run + side + 12) % 4 === 0);
    for (let dy = 1; dy <= height; dy++) {
      if (!clear(a, y + dy, b)) return null;
      cells.push([a, y + dy, b, dy === 1 ? blueIce : dy === height && !buttress ? rime : clearIce]);
    }
    if (buttress) crests.push([a, y + height, b]);
    footings.push([a, y, b]);
  }
  const plan = { name: 'Crystal Labyrinth', origin: [x, floor, z], cells, footings, route, crest: crests[0], crests };
  const walk = inspectCrystalLabyrinthWalk(openFrostboundIceFormationWitness(world, plan), route);
  return walk ? { ...plan, walk } : null;
}

function inspectCrystalLabyrinthWalk(world, route) {
  function walk(stations) {
    const [x, feet, z] = stations[0];
    const player = { x: x + .5, feet, z: z + .5, yaw: 0, vX: 0, vY: 0, vZ: 0,
      onGround: true, coyote: .09, jumpBuffer: 0 };
    let frames = 0;
    for (const [tx, ty, tz] of stations.slice(1)) {
      let reached = false;
      for (let frame = 0; frame < 90; frame++) {
        const dx = tx + .5 - player.x, dz = tz + .5 - player.z;
        if (Math.hypot(dx, dz) <= .14 && player.onGround && Math.abs(player.feet - ty) < .1) {
          reached = true;
          break;
        }
        player.yaw = Math.atan2(dx, dz);
        stepPlayer(world, player, { forward: 1 }, 1 / 60);
        frames++;
        if (collides(world, player.x, player.feet, player.z) || player.feet < ty - 1.05) return 0;
      }
      if (!reached) return 0;
    }
    return frames;
  }
  const forward = walk(route), reverse = walk(route.toReversed());
  return forward && reverse ? { forward, reverse } : null;
}
