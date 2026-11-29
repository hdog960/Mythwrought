// Sparse, resumable surveys of the existing mountain source.
import { surveyBrokenStair } from './shattered-peaks-broken-stair.mjs';
import { surveyEmeraldEye } from './shattered-peaks-skywater.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const families = [
  { name: 'The Emerald Eye', region: 'skywater-basins', survey: surveyEmeraldEye,
    variants: ['x', 'z'].flatMap(axis => [-1, 0, 1].map(offset => ({ axis, offset }))) },
  { name: 'The Broken Stair', region: 'broken-ridges', survey: surveyBrokenStair,
    variants: [0, 1, 2, 3].map(turn => ({ turn })) }
];
const byRegion = new Map(families.map(recipe => [recipe.region, recipe]));
const variantsPerSite = Math.max(...families.map(recipe => recipe.variants.length));
const size = 128, margin = 3, width = size - margin * 2, maxProbes = 8192;

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function surveyShatteredPeaksDiscoveryTile(world, tx, tz, { cursor = null, limit = 32 } = {}) {
  if (![tx, tz].every(Number.isSafeInteger) || Math.max(Math.abs(tx), Math.abs(tz)) > 78000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 64 || typeof world?.terraceSourceVersion !== 'string' ||
      world.edits.size) throw TypeError('Expected an unedited mountain source and bounded tile survey');
  const roll = tileHash(world.seed, tx, tz);
  const identity = ['shattered-peaks-discovery-tile-v1', world.terraceSourceVersion, world.seed, tx, tz].join(':');
  const start = cursor?.next ?? 0;
  const assigned = ((roll >>> 20) & 3) === 0;
  if (cursor && (!assigned || cursor.identity !== identity || !Number.isInteger(start) || start < 1 || start >= maxProbes)) {
    throw TypeError('Stale Shattered Peaks discovery cursor');
  }
  if (!assigned) return { state: 'empty', identity, probes: 0, cursor: null };
  const end = Math.min(start + limit, maxProbes);
  const inside = (x, z) => Math.floor(x / size) === tx && Math.floor(z / size) === tz;
  for (let probe = start; probe < end; probe++) {
    const slot = Math.floor(probe / variantsPerSite);
    // A coprime stride visits each interior coordinate once.
    const index = (roll + slot * 191) % (width * width);
    const x = tx * size + margin + index % width, z = tz * size + margin + Math.floor(index / width);
    const recipe = byRegion.get(planMountainSubregionAt(x, z, world.seed));
    const variant = recipe?.variants[(probe + (roll >>> 13)) % variantsPerSite];
    if (!variant) continue;
    const discovery = recipe.survey(world, { x, z, ...variant });
    if (!discovery) continue;
    const cells = [...discovery.cells, ...(discovery.cuts ?? []), ...(discovery.sill ?? []), ...(discovery.footings ?? [])];
    if (!cells.every(([x, , z]) => inside(x, z)) ||
      !(discovery.route ?? []).every(({ x, z }) => inside(x, z)) ||
      !(discovery.shores ?? []).every(([x, z]) => inside(x, z))) continue;
    return { state: 'admitted', family: recipe.name, identity, probes: probe - start + 1, discovery, cursor: null };
  }
  const pending = end < maxProbes;
  return { state: pending ? 'pending' : 'empty', identity, probes: end - start,
    cursor: pending ? { identity, next: end } : null };
}
