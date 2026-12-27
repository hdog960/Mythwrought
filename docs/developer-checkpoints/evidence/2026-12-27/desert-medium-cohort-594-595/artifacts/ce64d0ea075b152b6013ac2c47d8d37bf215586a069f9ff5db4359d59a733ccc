import { BLOCK, baseBlock, terrainHeight } from '../voxel.mjs';
import { LEGACY_WORLD_MIN_Y } from '../depth.mjs';

const neighbors = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const maxCaveCells = 256;
const maxCachedCells = 4096;
const compareCells = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export function createGeneratedCaveSurvey(seed) {
  const cache = new Map();
  const isCave = ([x, y, z]) => y >= LEGACY_WORLD_MIN_Y + 2 &&
    y < terrainHeight(x, z, seed) - 2 && baseBlock(x, y, z, seed) === BLOCK.AIR;

  function locationId(cell) {
    if (!Array.isArray(cell) || cell.length !== 3 || !cell.every(Number.isSafeInteger)) return null;
    const firstKey = cell.join(',');
    if (cache.has(firstKey)) return cache.get(firstKey);
    if (!isCave(cell)) return null;

    const queue = [cell], visited = new Set([firstKey]);
    let first = cell;
    for (let index = 0; index < queue.length && queue.length <= maxCaveCells; index++) {
      const [x, y, z] = queue[index];
      for (const [dx, dy, dz] of neighbors) {
        const next = [x + dx, y + dy, z + dz];
        const key = next.join(',');
        if (visited.has(key) || !isCave(next)) continue;
        visited.add(key);
        queue.push(next);
        if (compareCells(next, first) < 0) first = next;
      }
    }
    // The entire source component must fit the search before it can be named.
    const id = queue.length <= maxCaveCells ? 'cave:legacy:v46:' + seed + ':' + first.join(':') : null;
    if (cache.size + visited.size > maxCachedCells) cache.clear();
    for (const key of visited) cache.set(key, id);
    return id;
  }

  return {
    locationId,
    location(position) {
      if (position?.onGround !== true) return null;
      const y = Math.round(position.feet);
      if (Math.abs(position.feet - y) > .025) return null;
      const cell = [Math.floor(position.x), y, Math.floor(position.z)];
      const id = locationId(cell);
      return id ? { id, cell } : null;
    },
  };
}
