import assert from 'node:assert/strict';
import { discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';

const [siteArgument, boundsArgument, ...envelopes] = process.argv.slice(2);
const [seed, regionX, regionZ] = (siteArgument ?? '').split(',').map(Number);
const [x0, z0, size] = (boundsArgument ?? '').split(',').map(Number);
const footprints = envelopes.map(argument => argument.split('x').map(Number));
assert.ok([siteArgument, boundsArgument].every(argument => /^-?\d+,-?\d+,-?\d+$/.test(argument ?? '')) &&
  [seed, regionX, regionZ, x0, z0, size].every(Number.isSafeInteger) &&
  seed === (seed | 0) && Number.isSafeInteger(x0 + size) && Number.isSafeInteger(z0 + size) &&
  size > 0 && size <= 768 && footprints.length > 0 && footprints.length <= 16 &&
  footprints.every(dimensions => dimensions.length === 2 && dimensions.every(length =>
    Number.isSafeInteger(length) && length > 0 && length <= Math.min(size, 64))),
'Pass seed,regionX,regionZ x,z,size WxD [WxD …] for a bounded read-only clearing census');
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot()]);
const before = snapshot();
const site = discoverSettlementSite(world, regionX, regionZ);
assert.ok(site, 'The original site shortlist refused the region');
const [siteX, , siteZ] = site.center;

// Each entry counts usable native columns in the rectangle up to this corner.
// Four entries then measure an entire candidate envelope without rereading it.
const edge = size + 1;
const counts = new Int32Array(edge * edge);
const heights = new Int16Array(size * size);
let usableColumns = 0;
for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
  const wx = x0 + x, wz = z0 + z;
  const bearing = settlementBiomeAt(wx, wz, seed) === site.biome ? readSettlementBearingColumn(world, wx, wz) : null;
  const usable = bearing !== null && !bearing.water;
  if (usable) {
    usableColumns++;
    heights[z * size + x] = bearing.topY;
  }
  const corner = (z + 1) * edge + x + 1;
  counts[corner] = counts[corner - 1] + counts[corner - edge] - counts[corner - edge - 1] + Number(usable);
}

const results = footprints.map(([width, depth]) => {
  const centers = [];
  for (let z = 0; z <= size - depth; z++) for (let x = 0; x <= size - width; x++) {
    const end = (z + depth) * edge + x + width;
    const count = counts[end] - counts[end - width] - counts[z * edge + x + width] + counts[z * edge + x];
    if (count !== width * depth) continue;
    let min = Infinity, max = -Infinity;
    for (let row = z; row < z + depth; row++) for (let column = x; column < x + width; column++) {
      const height = heights[row * size + column];
      min = Math.min(min, height);
      max = Math.max(max, height);
    }
    centers.push({ x: x0 + x + Math.floor(width / 2), z: z0 + z + Math.floor(depth / 2), min, max });
  }
  const distance = ({ x, z }) => Math.abs(x - siteX) + Math.abs(z - siteZ);
  centers.sort((a, b) => (a.max - a.min) - (b.max - b.min) || distance(a) - distance(b));
  const minimumSeparation = Math.max(42, width, depth);
  const clearings = [];
  for (const center of centers) {
    if (clearings.some(({ x, z }) => Math.abs(x - center.x) < minimumSeparation &&
        Math.abs(z - center.z) < minimumSeparation)) continue;
    clearings.push(center);
  }
  return { width, depth, completeEnvelopes: centers.length, clearings };
});

assert.equal(snapshot(), before);
console.log(JSON.stringify({ generator, site, bounds: { x0, z0, size }, columns: size ** 2, usableColumns,
  results, sourceSavePreserved: true }, null, 2));
