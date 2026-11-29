// Find and physically replay a short route on the existing mountain surface.
import { BLOCK, collides } from '../voxel.mjs';
import { stepPlayer } from '../physics.mjs';

const offsets = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const key = (x, z) => x + ',' + z;

export function surveyShatteredPeaksGroundRoute(world, start, end, { margin = 8, maxNodes = 4096 } = {}) {
  if (![start, end].every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isSafeInteger)) ||
      !Number.isSafeInteger(margin) || margin < 0 || margin > 16 || !Number.isSafeInteger(maxNodes) || maxNodes < 1 || maxNodes > 4096 ||
      world.edits.size) throw TypeError('Expected a bounded pristine mountain route');
  const [minX, maxX] = [Math.min(start[0], end[0]) - margin, Math.max(start[0], end[0]) + margin];
  const [minZ, maxZ] = [Math.min(start[1], end[1]) - margin, Math.max(start[1], end[1]) + margin];
  if ((maxX - minX + 1) * (maxZ - minZ + 1) > maxNodes) throw RangeError('Mountain route survey exceeds its column budget');
  const surfaces = new Map();
  function surface(x, z) {
    const column = key(x, z);
    if (!surfaces.has(column)) {
      const top = world.terraceColumn(x, z)?.topY;
      const feet = top + 1, a = x + .5, b = z + .5;
      const retained = Number.isInteger(top) && top >= 19 && world.get(x, top, z) !== BLOCK.AIR &&
        !collides(world, a, feet + .004, b) && collides(world, a, feet - .004, b);
      surfaces.set(column, retained ? { x, feet, z } : null);
    }
    return surfaces.get(column);
  }
  const first = surface(...start), last = surface(...end);
  if (!first || !last) return { ok: false, reason: 'UNSUPPORTED_ENDPOINT', surveyed: surfaces.size };
  const visited = new Map([[first, null]]), queue = [first];
  for (const at of queue) {
    if (at === last) {
      const route = [];
      for (let step = at; step; step = visited.get(step)) route.push(step);
      route.reverse();
      const forward = replayShatteredPeaksGroundRoute(world, route), reverse = replayShatteredPeaksGroundRoute(world, [...route].reverse());
      return { ok: forward.ok && reverse.ok, reason: forward.ok && reverse.ok ? null : 'ORIGINAL_CONTROLLER_BLOCKED',
        route, surveyed: surfaces.size, forward, reverse };
    }
    for (const [dx, dz] of offsets) {
      const x = at.x + dx, z = at.z + dz;
      if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
      const next = surface(x, z);
      if (!next || visited.has(next) || Math.abs(at.feet - next.feet) > 1) continue;
      visited.set(next, at);
      queue.push(next);
    }
  }
  return { ok: false, reason: 'NO_WALKING_GRADE', surveyed: surfaces.size, reachable: visited.size };
}

export function replayShatteredPeaksGroundRoute(world, route) {
  const start = route[0];
  const p = { x: start.x + .5, feet: start.feet, z: start.z + .5, yaw: 0, vX: 0, vZ: 0, vY: 0, onGround: true };
  let frames = 0, rises = 0;
  for (let i = 1; i < route.length; i++) {
    const next = route[i];
    let reached = false;
    for (let tick = 0; tick < 100; tick++) {
      const dx = next.x + .5 - p.x, dz = next.z + .5 - p.z, distance = Math.hypot(dx, dz);
      if (distance < .075 && p.onGround && Math.abs(next.feet - p.feet) < .028) {
        reached = true;
        break;
      }
      p.yaw = Math.atan2(dx, dz);
      const result = stepPlayer(world, p, { forward: Math.min(1, distance * 4) }, 1 / 60);
      frames++;
      if (result.stepped) rises++;
      if (collides(world, p.x, p.feet, p.z) || p.feet < next.feet - 1.05) break;
    }
    if (!reached) return { ok: false, frames, rises, reached: i, blockedAt: next };
  }
  return { ok: true, frames, rises, reached: route.length, feet: p.feet };
}
