import { readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { STEP_HEIGHT } from '../physics.mjs';

export function findVillageConnection(world, site, start, end, reserved) {
  const { seed } = world;
  const key = (x, z) => x + ',' + z;
  const endKey = key(end[0], end[2]);
  const x0 = Math.min(start[0], end[0]) - 12, x1 = Math.max(start[0], end[0]) + 12;
  const z0 = Math.min(start[2], end[2]) - 12, z1 = Math.max(start[2], end[2]) + 12;
  const neighbors = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  const queue = [{ cell: start, prior: null }];
  const visited = new Set([key(start[0], start[2])]);
  const surfaces = new Map();
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    const [x, feet, z] = current.cell;
    if (key(x, z) === endKey) {
      const route = [];
      for (let entry = current; entry; entry = entry.prior) route.push(entry.cell);
      route.reverse();
      const poses = route.map(([x, feet, z]) => ({ x, feet, z }));
      const forward = traverseRetainedDescent(world, poses);
      const reverse = traverseRetainedDescent(world, poses.toReversed());
      return { route, forward, reverse };
    }
    for (const [dx, dz] of neighbors) {
      const nx = x + dx, nz = z + dz, id = key(nx, nz);
      if (nx < x0 || nx > x1 || nz < z0 || nz > z1 || visited.has(id)) continue;
      if (id !== endKey && reserved(nx, nz)) continue;
      if (!surfaces.has(id)) surfaces.set(id, settlementBiomeAt(nx, nz, seed) === site.biome
        ? readSettlementBearingColumn(world, nx, nz) : null);
      const column = surfaces.get(id);
      if (!column || column.water || Math.abs(column.topY + 1 - feet) > STEP_HEIGHT) continue;
      visited.add(id);
      queue.push({ cell: [nx, column.topY + 1, nz], prior: current });
    }
  }
  return null;
}
