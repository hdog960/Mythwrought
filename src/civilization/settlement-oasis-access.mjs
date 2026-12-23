import { WATER_CANDIDATE_ID } from '../block-packs/pack-2/water.mjs';
import { oasisSites } from '../manual-biomes/environment-oasis.mjs';
import { v6BiomeAt, V6_BIOME_TILE_SIZE } from '../manual-biomes/v6-balanced-biomes.mjs';
import { readSettlementBearingColumn } from './site-discovery.mjs';
import { scanVillageConnection } from './village-connection.mjs';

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

function finishSurvey(survey) {
  let step = survey.next();
  while (!step.done) step = survey.next();
  return step.value;
}

export function findVillageOasisWalk(world, site, start, oasis, reserved) {
  return finishSurvey(scanVillageOasisWalk(world, site, start, oasis, reserved));
}

function* scanVillageOasisWalk(world, site, start, oasis, reserved, isCurrent) {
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
    const result = yield* scanVillageConnection(world, site, start, bank, reserved, { isCurrent });
    if (result?.forward.ok && result.reverse.ok) return result;
  }
  return null;
}

export function readNaturalSettlementOasis(world, site, { isCurrent, isReserved = () => false }) {
  return finishSurvey(scanNaturalSettlementOasis(world, site, { isCurrent, isReserved }));
}

export function* scanNaturalSettlementOasis(world, site, { isCurrent, isReserved }) {
  if (!isCurrent()) return { ok: false, reason: 'stale-source' };
  if (site?.biome !== 'desert' || typeof world.getPack2State !== 'function' || typeof world.base?._oasisNear !== 'function')
    return { ok: false, reason: 'oasis-site-unavailable' };
  const { oases } = surveyVillageOases(world, site.center);
  for (const oasis of oases) {
    const walk = yield* scanVillageOasisWalk(world, site, site.center, oasis, isReserved, isCurrent);
    if (!isCurrent()) return { ok: false, reason: 'stale-source' };
    if (walk) return { ok: true, site: site.id, oasis: { center: oasis.center, sourceCells: oasis.water.length,
      shore: walk.route.at(-1), ...walk } };
  }
  return isCurrent() ? { ok: true, site: site.id, oasis: null } : { ok: false, reason: 'stale-source' };
}
