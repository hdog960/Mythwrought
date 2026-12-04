// Frostbound's v4 grove pairs its ancient forest owner with two low snowpines.
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';

export const FROSTFATHER_MAX_Y = 77;

const caps = new Set([272, 276, 279]);
const cardinal = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const mod = (n, d) => ((n % d) + d) % d;

function forestRoll(cx, cz, seed, salt) {
  let hash = Math.imul(cx ^ salt, 0x7feb352d) ^ Math.imul(cz ^ seed, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function rootedConifer(world, x, floor, z, height, ancient, protectedAt) {
  if (!caps.has(world.get(x, floor, z)) || !world.get(x, floor - 1, z) ||
      protectedAt(x, floor, z) || protectedAt(x, floor - 1, z)) return null;
  const cells = new Map();
  function put(dx, dy, dz, id) {
    if (dy < 1 || dy > height) return;
    const a = x + dx, y = floor + dy, b = z + dz, key = worldKey(a, y, b);
    if (!cells.has(key)) cells.set(key, [a, y, b, id]);
  }
  for (let y = 1; y <= height; y++) put(0, y, 0, BLOCK.WOOD);
  const radius = ancient ? 5 : 3, tier = ancient ? 4 : 3;
  const start = Math.max(4, Math.floor(height * .36));
  for (let y = start; y < height; y += tier) {
    const r = Math.max(1, Math.ceil(radius * (height - y) / (height - start)));
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.abs(dx) + Math.abs(dz) <= r + 1) put(dx, y, dz, 406);
      if (Math.abs(dx) + Math.abs(dz) < r) put(dx, y + 1, dz, 407);
    }
  }
  const columns = new Set();
  for (const row of cells.values()) {
    const [a, y, b, id] = row, key = a + ',' + b;
    if (!columns.has(key)) {
      const region = v6BiomeAt(a, b, world.seed);
      if (region?.name !== 'snow' || region.weight < .65) return null;
      columns.add(key);
    }
    if (world.get(a, y, b) !== BLOCK.AIR || protectedAt(a, y, b)) return null;
    if (!ancient && id === BLOCK.WOOD && !cardinal.some(([dx, dz]) => cells.has(worldKey(a + dx, y, b + dz))))
      row[3] = 370;
  }
  return [...cells.values()];
}

export function surveyFrostfatherGrove(world, cx, cz, { reservedAt, inspectWalk }) {
  const { seed } = world;
  // The source selects an ancient site once per 12×12 forest-chunk lattice.
  if (mod(cx - mod(seed, 12), 12) || mod(cz - mod(seed >>> 4, 12), 12) || forestRoll(cx, cz, seed, 81) >= .88)
    return null;
  const x = cx * 16 + 8, z = cz * 16 + 8;
  const floor = Math.max(...world._columnPlan(x, z).keys());
  const height = 35 + Math.floor(forestRoll(cx, cz, seed, 97) * 26);
  if (!Number.isInteger(floor) || floor + height > FROSTFATHER_MAX_Y) return null;
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.environmentCaves.get(a, y, b) !== undefined;
  const ancient = rootedConifer(world, x, floor, z, height, true, protectedAt);
  if (!ancient) return null;
  const owners = new Set(ancient.map(([a, y, b]) => physicalRegionAt(a, y, b)).filter(region => region.kind === 'upper')
    .map(region => region.key));
  if (owners.size > 4) return null;

  const cells = [...ancient], evergreens = [];
  const reserved = new Set(ancient.map(([a, y, b]) => worldKey(a, y, b)));
  const groveProtected = (a, y, b) => protectedAt(a, y, b) || reserved.has(worldKey(a, y, b));
  function cap(a, b) {
    const y = Math.max(...world._columnPlan(a, b).keys());
    if (!Number.isInteger(y) || y < 4 || y > 11 || !caps.has(world.get(a, y, b)) || groveProtected(a, y, b) ||
        groveProtected(a, y - 1, b) || !world.get(a, y - 1, b)) return null;
    return y;
  }
  for (const side of [-1, 1]) for (const [dx, dz] of [[6, -6], [7, -5], [7, -3], [6, 6], [7, 5], [7, 3]]) {
    const a = x + dx * side, b = z + dz, y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3) continue;
    const pine = rootedConifer(world, a, y, b, 8, false, groveProtected);
    if (!pine) continue;
    evergreens.push([a, y, b]);
    for (const cell of pine) {
      reserved.add(worldKey(...cell));
      cells.push(cell);
    }
    break;
  }
  if (evergreens.length !== 2) return null;

  for (const offset of [3, 4, -3, -4, 5, -5]) {
    const route = [];
    for (let run = -7; run <= 7; run++) {
      const a = x + run, b = z + offset, y = cap(a, b);
      if (y === null || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
          ![1, 2].every(dy => world.get(a, y + dy, b) === BLOCK.AIR && !groveProtected(a, y + dy, b))) break;
      route.push([a, y + 1, b]);
    }
    if (route.length !== 15) continue;
    const plan = { name: 'Frostfather Grove', origin: [x, floor, z], evergreens, high: [x, floor + height, z],
      cells, axis: 'x', route };
    const walk = inspectWalk(world, plan);
    if (walk) return { ...plan, walk };
  }
  return null;
}
