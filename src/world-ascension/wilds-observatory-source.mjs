import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR } from '../environment-ground.mjs';
import { BLOCK, CHUNK_SIZE } from '../voxel.mjs';
import { WILDS_MONUMENTS } from './wilds-monuments.mjs';
import { surveyWildsMonumentTile, WILDS_MONUMENT_TILE_LIMIT as tileLimit, WILDS_MONUMENT_TILE_MARGIN as tileMargin,
  WILDS_MONUMENT_TILE_SIZE as tileSize } from './wilds-monument-tiles.mjs';

const observatory = WILDS_MONUMENTS.find(({ id }) => id === 12);
const chunksPerTile = tileSize / CHUNK_SIZE;
const cellMargin = tileMargin - observatory.radius;
const maxTiles = 16;
const observatoryIds = Object.freeze([observatory.id]);
const probeSlice = 64;
const maxProbes = 256;

/** Mount the first original Observatory that passes an immutable, bounded tile survey. */
export function createAscensionWildsObservatories(world, readNatural, reserves) {
  const survey = {
    seed: world.seed, edits: new Map(), get: readNatural, naturalAndLandmarkBlock: readNatural,
    _columnPlan: world._columnPlan.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z)
      ? BLOCK.AIR : world.environmentCaves.get(x, y, z) },
    wildsSource: { sourceVersion: WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR, reserved: reserves },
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
        result = surveyWildsMonumentTile(survey, tx, tz, { ids: observatoryIds, cursor, limit: probeSlice });
        probes += result.probes;
        cursor = result.cursor;
      } while (result.state === 'pending' && probes < maxProbes);
      const admitted = result.entry;
      const floor = admitted?.plan.origin[1];
      tiles.set(key, floor >= LEGACY_WORLD_MIN_Y && floor <= WORLD_MAX_Y ? {
        rows: new Map(admitted.plan.cells.map(([x, y, z, id]) => [`${x},${y},${z}`, id])),
        owners: new Set(admitted.upperOwners),
      } : null);
    }
    lastKey = key;
    lastTile = tiles.get(key);
    return lastTile;
  }

  return Object.freeze({
    get(x, y, z) {
      if (y <= LEGACY_WORLD_MIN_Y || y > WORLD_MAX_Y + observatory.height || ![x, y, z].every(Number.isSafeInteger)) return undefined;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
      const localX = x - tx * tileSize, localZ = z - tz * tileSize;
      if (Math.min(localX, localZ) < cellMargin || Math.max(localX, localZ) >= tileSize - cellMargin) return undefined;
      return tile(tx, tz)?.rows.get(`${x},${y},${z}`);
    },
    occupied(owner) {
      const match = /^sky:(-?\d+),(-?\d+),0$/.exec(owner);
      if (!match) return false;
      return tile(Math.floor(Number(match[1]) / chunksPerTile), Math.floor(Number(match[2]) / chunksPerTile))?.owners.has(owner) === true;
    },
  });
}
