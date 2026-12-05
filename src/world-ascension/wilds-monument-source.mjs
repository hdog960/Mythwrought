import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { BLOCK, CHUNK_SIZE } from '../voxel.mjs';
import { WILDS_MONUMENTS } from './wilds-monuments.mjs';
import { surveyWildsMonumentTile, WILDS_MONUMENT_TILE_LIMIT as tileLimit, WILDS_MONUMENT_TILE_MARGIN as tileMargin,
  WILDS_MONUMENT_TILE_SIZE as tileSize } from './wilds-monument-tiles.mjs';

const chunksPerTile = tileSize / CHUNK_SIZE;
const maxTiles = 16;
const probeSlice = 64;
const maxProbes = 256;

/** Mount a source-owned monument through the original immutable, bounded tile survey. */
export function createAscensionWildsMonuments(world, readNatural, reserves, { id, sourceVersion }) {
  const monument = WILDS_MONUMENTS.find(candidate => candidate.id === id);
  const ids = Object.freeze([id]);
  const cellMargin = tileMargin - monument.radius;
  const survey = {
    seed: world.seed, edits: new Map(), get: readNatural, naturalAndLandmarkBlock: readNatural,
    _columnPlan: world._columnPlan.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z)
      ? BLOCK.AIR : world.environmentCaves.get(x, y, z) },
    wildsSource: { sourceVersion, reserved: reserves },
  };
  const tiles = new Map();
  let lastKey, lastTile;
  function tile(tx, tz) {
    if (Math.max(Math.abs(tx), Math.abs(tz)) > tileLimit) return null;
    const key = `${tx},${tz}`;
    if (key === lastKey) return lastTile;
    if (!tiles.has(key)) {
      if (tiles.size === maxTiles) tiles.delete(tiles.keys().next().value);
      let cursor = null, probes = 0, result;
      do {
        result = surveyWildsMonumentTile(survey, tx, tz, { ids, cursor, limit: probeSlice });
        probes += result.probes;
        cursor = result.cursor;
      } while (result.state === 'pending' && probes < maxProbes);
      const admitted = result.entry;
      const floor = admitted?.plan.origin[1];
      tiles.set(key, floor >= LEGACY_WORLD_MIN_Y && floor <= WORLD_MAX_Y ? {
        rows: new Map(admitted.plan.cells.map(([x, y, z, id]) => [`${x},${y},${z}`, id])),
        reserved: new Set(admitted.plan.approach.map(([x, y, z]) => `${x},${y},${z}`)),
        owners: new Set(admitted.upperOwners),
      } : null);
    }
    lastKey = key;
    lastTile = tiles.get(key);
    return lastTile;
  }

  function at(x, y, z) {
    if (y <= LEGACY_WORLD_MIN_Y || y > WORLD_MAX_Y + monument.height || ![x, y, z].every(Number.isSafeInteger)) return null;
    const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
    const localX = x - tx * tileSize, localZ = z - tz * tileSize;
    if (Math.min(localX, localZ) < cellMargin || Math.max(localX, localZ) >= tileSize - cellMargin) return null;
    return tile(tx, tz);
  }

  return Object.freeze({
    get(x, y, z) { return at(x, y, z)?.rows.get(`${x},${y},${z}`); },
    reserves(x, y, z) { return at(x, y, z)?.reserved.has(`${x},${y},${z}`) === true; },
    occupied(owner) {
      const match = /^sky:(-?\d+),(-?\d+),0$/.exec(owner);
      if (!match) return false;
      return tile(Math.floor(Number(match[1]) / chunksPerTile), Math.floor(Number(match[2]) / chunksPerTile))?.owners.has(owner) === true;
    },
  });
}
