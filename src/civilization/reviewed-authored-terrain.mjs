import { WORLD_MIN_Y } from '../depth.mjs';
import { isBiome130BlockId } from '../biome130-registry.mjs';
import { usesMountainV8Terrain } from '../environment-ground.mjs';
import { PHYSICAL_MAX_Y } from '../world-height.mjs';
import { BLOCK } from '../voxel.mjs';
import { MAX_TERRAIN_RUN_ROWS, packTerrainRuns } from '../terrain-save-runs.mjs';
import { MAX_VILLAGE_PLACEMENT_STAGE_LENGTH, openVillagePlacementStage } from './placement-stage.mjs';

const nativeMaterials = new Set(Object.values(BLOCK));
const digest = async record => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
};

export async function readReviewedAuthoredStage({ seed, generator, site, record, sha256 }) {
  if (typeof site !== 'string' || typeof record !== 'string' || record.length > MAX_VILLAGE_PLACEMENT_STAGE_LENGTH ||
      typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || await digest(record) !== sha256) return null;
  const { stage } = openVillagePlacementStage(record, { seed, generator, site });
  return stage ?? null;
}

// The receiving owner pins each final stage. Authored cells stay out of edits.
export async function openReviewedAuthoredTerrain({ seed, generator, sources, version = 1 }) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof generator !== 'string' ||
      ![1, 2].includes(version) || !Array.isArray(sources) || sources.length !== version + 1) return null;
  const inputs = sources.map(source => ({ ...source }));
  const packedSites = [];
  for (const { site, record, sha256, extensionPins } of inputs) {
    const stage = await readReviewedAuthoredStage({ seed, generator, site, record, sha256 });
    const extension = version === 2 && extensionPins?.at(-1);
    if (!stage || !(extension ? stage.extension === extension.extension && sha256 === extension.sha256 : stage.road?.length)) return null;
    const packed = packTerrainRuns(stage.staged.base[0]);
    if (packed?.seed !== seed) return null;
    packedSites.push({ site, sha256, buildings: stage.plots.length, runs: packed.runs });
  }
  return indexReviewedTerrainRuns({ seed, generator, packedSites, version });
}

// The caller authenticates either the reviewed stages or their compact asset
// before passing these runs. Always enforce the original per-site bounds.
export function indexReviewedTerrainRuns({ seed, generator, packedSites, version = 1 }) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof generator !== 'string' ||
      ![1, 2].includes(version) || !Array.isArray(packedSites) || packedSites.length !== version + 1 ||
      packedSites.some(site => !site) || new Set(packedSites.map(({ site }) => site)).size !== packedSites.length) return null;
  const sitePattern = new RegExp('^civ:surface-v1:' + seed + ':-?\\d+:-?\\d+$');
  const registeredTerrain = usesMountainV8Terrain(generator);
  const indexes = new Map();
  const sites = [];
  for (const { site, sha256, buildings, runs: packedRuns } of packedSites) {
    if (typeof site !== 'string' || !sitePattern.test(site) || typeof sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(sha256) || !Number.isSafeInteger(buildings) || buildings < 1 ||
        !Array.isArray(packedRuns) || packedRuns.length === 0 || packedRuns.length > MAX_TERRAIN_RUN_ROWS) return null;
    let rows = 0;
    for (const row of packedRuns) {
      if (!Array.isArray(row) || (row.length !== 4 && row.length !== 5) || !row.every(Number.isSafeInteger)) return null;
      const [x, y, z, id, count = 1] = row;
      const end = z + count;
      if (y < WORLD_MIN_Y || y > PHYSICAL_MAX_Y || (!nativeMaterials.has(id) && !(registeredTerrain && isBiome130BlockId(id))) ||
          !Number.isSafeInteger(end) ||
          count < 1 || rows + count > MAX_TERRAIN_RUN_ROWS) return null;
      let column = indexes.get(x);
      if (!column) indexes.set(x, column = new Map());
      let runs = column.get(y);
      if (!runs) column.set(y, runs = []);
      runs.push([z, end, id]);
      rows += count;
    }
    sites.push(Object.freeze({ site, sha256, buildings, runs: packedRuns.length, rows }));
  }
  let columns = 0;
  for (const column of indexes.values()) {
    for (const runs of column.values()) {
      runs.sort((a, b) => a[0] - b[0]);
      if (runs.some((run, index) => index > 0 && run[0] < runs[index - 1][1])) return null;
      columns++;
    }
  }
  function get(x, y, z) {
    const runs = indexes.get(x)?.get(y);
    if (!runs || !Number.isSafeInteger(z)) return undefined;
    let first = 0, last = runs.length;
    while (first < last) {
      const index = (first + last) >> 1;
      const [start, end, id] = runs[index];
      if (z < start) last = index;
      else if (z >= end) first = index + 1;
      else return id;
    }
  }
  return Object.freeze({ seed, generator, version, sites: Object.freeze(sites), columns, get });
}
