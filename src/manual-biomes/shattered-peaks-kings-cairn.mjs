// Ancient ridge marker supported entirely by the existing alpine column source.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'emerald-highlands', 'crystal-escarpments']);
const stone = new Set([material.stone, material.gneiss, material.slate, material.scree]);
const foundation = [[0, 0], [-2, 0], [-1, -1], [-1, 0], [-1, 1], [0, -2], [0, -1],
  [0, 1], [0, 2], [1, -1], [1, 0], [1, 1], [2, 0]];

export function surveyKingsCairn(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (!regions.has(planMountainSubregionAt(a, b, world.seed))) return null;
    const y = world.terraceColumn(a, b)?.topY;
    if (!Number.isInteger(y) || y < 29 || y > 112 || !stone.has(world.get(a, y - 4, b)) ||
        ![0, 1, 2, 3, 4].every(dy => world.get(a, y - dy, b) !== BLOCK.AIR && !protectedAt(a, y - dy, b))) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  for (let along = -5; along <= 5; along++) {
    const [a, b] = at(along, 3), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [along, across] of foundation) {
    const [a, b] = at(along, across), y = cap(a, b);
    if (y === null || y < floor - 2 || y > floor + 1) return null;
    const distance = Math.abs(along) + Math.abs(across);
    const top = floor + (distance === 0 ? 6 : distance === 1 ? 4 : 2);
    footings.push([a, y, b]);
    for (let level = y + 1; level <= top; level++) {
      if (!clear(a, level, b)) return null;
      const id = distance === 0 && level === top ? material.slate : level <= floor + 2 ? material.scree : material.gneiss;
      cells.push([a, level, b, id]);
    }
  }
  return { name: 'The King’s Cairn', origin: [x, floor, z], axis, cells, footings, route, crown: [x, floor + 6, z] };
}

export const openKingsCairnWitness = (world, cairn) => openShatteredNaturalShapeWitness(world, cairn, 'cairn');
