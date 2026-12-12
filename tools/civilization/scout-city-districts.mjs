import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isWorldAscensionGenerator, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';

const [distribution, biome, ...extra] = process.argv.slice(2);
const rankCompact = extra.includes('--rank-compact');
const town = extra.includes('--town');
const classification = town ? 'town' : 'city';
assert.ok(distribution && biome && extra.length === Number(rankCompact) + Number(town),
  'Pass an archived site distribution and biome. Add --town for town sites and --rank-compact to count compact squares.');
const { generator, firstWitnesses } = JSON.parse(await readFile(distribution, 'utf8'));
const candidates = firstWitnesses?.[biome + '/' + classification];
assert.ok(isWorldAscensionGenerator(generator) && Array.isArray(candidates) && candidates.length > 0);
const radius = 260, spacing = 32, reach = 12, maxSampledRelief = 4, regionSize = 768;
const neighbors = [[0, 0], [reach, 0], [0, reach], [-reach, 0], [0, -reach]];
const sites = [];
for (const candidate of candidates) {
  const [seed, rx, rz] = candidate.id.split(':').slice(2).map(Number);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const discover = generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR ? discoverProceduralSettlementSite : discoverSettlementSite;
  const site = discover(world, rx, rz);
  assert.equal(site?.id, candidate.id);
  assert.equal(site.biome, biome);
  assert.equal(site.classification, classification);
  assert.deepEqual(site.center, candidate.center);
  const [cx, , cz] = site.center;
  let surveyed = 0, dry = 0, stable = 0, totalRelief = 0;
  const stableSamples = rankCompact ? new Map() : null;
  const minX = Math.max(rx * regionSize, cx - radius), maxX = Math.min((rx + 1) * regionSize, cx + radius);
  const minZ = Math.max(rz * regionSize, cz - radius), maxZ = Math.min((rz + 1) * regionSize, cz + radius);
  for (let z = minZ; z < maxZ; z += spacing) for (let x = minX; x < maxX; x += spacing) {
    surveyed++;
    const columns = neighbors.map(([dx, dz]) => settlementBiomeAt(x + dx, z + dz, seed) === biome ?
      readSettlementBearingColumn(world, x + dx, z + dz) : null);
    if (!columns.every(column => column && !column.water)) continue;
    dry++;
    const heights = columns.map(({ topY }) => topY);
    const relief = Math.max(...heights) - Math.min(...heights);
    stable += Number(relief <= maxSampledRelief);
    if (stableSamples && relief <= maxSampledRelief) {
      const row = stableSamples.get(z) ?? new Set();
      row.add(x);
      stableSamples.set(z, row);
    }
    totalRelief += relief;
  }
  let compactSquares = 0;
  if (stableSamples) for (const [z, row] of stableSamples) {
    const next = stableSamples.get(z + spacing);
    if (!next) continue;
    for (const x of row) if (row.has(x + spacing) && next.has(x) && next.has(x + spacing)) compactSquares++;
  }
  sites.push({ id: site.id, surveyed, dry, stable, meanHeightSpan: dry ? totalRelief / dry : null,
    ...(rankCompact ? { compactSquares } : {}) });
}
sites.sort((a, b) => (rankCompact ? b.compactSquares - a.compactSquares : 0) || b.stable / b.surveyed - a.stable / a.surveyed);
console.log(JSON.stringify({ generator, biome, ...(town ? { classification } : {}), radius, spacing, reach, maxSampledRelief, sites }, null, 2));
