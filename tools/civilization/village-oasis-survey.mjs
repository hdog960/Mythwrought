import { WATER_CANDIDATE_ID } from '../../src/block-packs/pack-2/water.mjs';
import { oasisSites } from '../../src/manual-biomes/environment-oasis.mjs';
import { v6BiomeAt, V6_BIOME_TILE_SIZE } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';

const searchDistance = 168;
const bankLimit = 6;
const distance = ([x, , z], [a, , b]) => Math.abs(x - a) + Math.abs(z - b);
const columnKey = (x, z) => x + ',' + z;

export function readNaturalOasisWater(world, water) {
  return water.map(([x, y, z]) => {
    const natural = world.base.environmentWaterState(x, y, z);
    const actual = world.getPack2State(x, y, z);
    return natural?.source === true && actual?.source === true && world.get(x, y, z) === WATER_CANDIDATE_ID
      ? { at: [x, y, z], state: actual } : null;
  });
}

export function surveyVillageOases(world, point) {
  const { base, seed } = world;
  const [x, , z] = point, size = V6_BIOME_TILE_SIZE;
  const centerX = Math.round(x / size) * size, centerZ = Math.round(z / size) * size;
  const trials = [], oases = new Map();
  for (const dx of [-size, 0, size]) for (const dz of [-size, 0, size]) {
    const region = v6BiomeAt(centerX + dx, centerZ + dz, seed);
    if (region?.name !== 'desert') continue;
    for (const [a, b] of oasisSites(region.center, seed)) {
      if (distance(point, [a, 0, b]) > searchDistance) continue;
      const source = base._oasisNear(a, b, 0, region);
      if (!source) {
        trials.push({ attempt: [a, b], state: 'source-refused' });
        continue;
      }
      const key = source.center.join(',');
      if (oases.has(key)) continue;
      if (distance(point, source.center) > searchDistance) {
        trials.push({ attempt: [a, b], state: 'outside-search', center: source.center });
        continue;
      }
      const water = readNaturalOasisWater(world, source.water);
      if (water.length !== 49 || water.includes(null)) {
        trials.push({ attempt: [a, b], state: 'water-source-changed', center: source.center });
        continue;
      }
      oases.set(key, { center: source.center, water, shore: source.shore });
      trials.push({ attempt: [a, b], state: 'natural', center: source.center });
    }
  }
  return { searchDistance, trials, oases: [...oases.values()].sort((a, b) => distance(point, a.center) - distance(point, b.center)) };
}

export function findVillageOasisWalk(world, site, start, oasis, reserved) {
  const wet = new Set(oasis.water.map(({ at: [x, , z] }) => columnKey(x, z)));
  const banks = [];
  for (const [x, z] of oasis.shore) {
    if (reserved(x, z) ||
        ![[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]].some(([a, b]) => wet.has(columnKey(a, b)))) continue;
    const column = readSettlementBearingColumn(world, x, z);
    if (!column || column.water) continue;
    banks.push([x, column.topY + 1, z]);
  }
  banks.sort((a, b) => distance(start, a) - distance(start, b));
  for (const bank of banks.slice(0, bankLimit)) {
    const result = findVillageConnection(world, site, start, bank, reserved);
    if (result?.forward.ok && result.reverse.ok) return result;
  }
  return null;
}
