// An old summit trail built from shallow stone treads on unedited rock.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { replayShatteredPeaksGroundRoute } from './shattered-peaks-ground-route.mjs';

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const columnKey = (x, z) => x + ',' + z;
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

export function surveyForgottenAscent(world, { from, to, reservedAt = () => false }) {
  if (![from, to].every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isSafeInteger)) ||
      typeof reservedAt !== 'function' || world.edits.size) return null;
  const [minX, maxX] = [Math.min(from[0], to[0]) - 8, Math.max(from[0], to[0]) + 8];
  const [minZ, maxZ] = [Math.min(from[1], to[1]) - 8, Math.max(from[1], to[1]) + 8];
  if ((maxX - minX + 1) * (maxZ - minZ + 1) > 900) return null;
  const source = new Map();
  const protectedAt = (x, y, z) => reservedAt(x, y, z) || world.environmentCaves?.get(x, y, z) !== undefined;
  const air = (x, y, z) => !protectedAt(x, y, z) && world.get(x, y, z) === BLOCK.AIR && world.originalNatural(x, y, z) === BLOCK.AIR;
  function cap(x, z) {
    const key = columnKey(x, z);
    if (!source.has(key)) {
      const y = world.terraceColumn(x, z)?.topY;
      source.set(key, y >= 188 && y <= 239 && [0, 1].every(dy =>
        !protectedAt(x, y - dy, z) && mountainV8Material(world.get(x, y - dy, z))?.terrain) ? y : null);
    }
    return source.get(key);
  }
  const start = cap(...from), finish = cap(...to);
  if (start === null || finish === null || finish - start < 8 || finish - start > 22 ||
      ![from, to].every(([x, z]) => [1, 2].every(dy => air(x, cap(x, z) + dy, z)))) return null;
  const first = { x: from[0], feet: start + 1, z: from[1] }, last = { x: to[0], feet: finish + 1, z: to[1] };
  const used = new Set([columnKey(...from)]);
  let expanded = 0;
  const maxExpansions = 12000;
  function explore(path, length) {
    if (++expanded > maxExpansions) return null;
    const current = path.at(-1);
    if (path.length + Math.max(last.feet - current.feet, distance(current, last)) > length) return null;
    if (current.x === last.x && current.z === last.z) {
      if (current.feet !== last.feet) return null;
      const cells = [], footings = [];
      for (const { x, feet, z } of path) {
        const y = cap(x, z);
        if (feet === y + 1) continue;
        footings.push([x, y, z]);
        for (let level = y + 1; level < feet; level++) cells.push([x, level, z, level === feet - 1 ? material.slate : material.gneiss]);
      }
      if (!cells.length) return null;
      const plan = { name: 'The Forgotten Ascent', origin: [first.x, start, first.z], route: path, cells, footings };
      const witness = openForgottenAscentWitness(world, plan);
      const forward = replayShatteredPeaksGroundRoute(witness, path), reverse = replayShatteredPeaksGroundRoute(witness, [...path].reverse());
      return forward.ok && reverse.ok ? { ...plan, forward, reverse, expanded } : null;
    }
    const moves = [];
    for (const [dx, dz] of directions) {
      const x = current.x + dx, z = current.z + dz, column = columnKey(x, z);
      if (used.has(column) || x < minX || x > maxX || z < minZ || z > maxZ) continue;
      const y = cap(x, z);
      if (y === null) continue;
      for (const feet of [current.feet + 1, current.feet]) {
        const fill = feet - y - 1;
        if (feet > last.feet || fill < 0 || fill > 2) continue;
        if (!Array.from({ length: fill + 2 }, (_, i) => y + i + 1).every(level => air(x, level, z))) continue;
        const point = { x, feet, z }, rank = distance(point, last) + fill * .5 + (feet === current.feet ? 2 : 0);
        moves.push({ column, point, rank });
      }
    }
    for (const { column, point } of moves.sort((a, b) => a.rank - b.rank)) {
      used.add(column);
      const result = explore([...path, point], length);
      used.delete(column);
      if (result) return result;
      if (expanded >= maxExpansions) break;
    }
    return null;
  }
  const firstLength = Math.max(last.feet - first.feet, distance(first, last)) + 1;
  for (let length = firstLength; length <= 30 && expanded < maxExpansions; length++) {
    const plan = explore([first], length);
    if (plan) return plan;
  }
  return null;
}

export const openForgottenAscentWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'ascent');
