import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { BLOCK } from '../voxel.mjs';
import { UPPER_SECTION_COUNT, runtimeMeshKey } from '../world-height.mjs';
import { planShatteredPeakColumn } from '../manual-biomes/shattered-peaks-sp1.mjs';
import { ShatteredPeaksStrataWorld } from '../manual-biomes/shattered-peaks-strata.mjs';

const baselineTileLimit = 24;
const baselineLayers = WORLD_MAX_Y - LEGACY_WORLD_MIN_Y + 1;

/** Memoize only the immutable source below the upper terrain envelope. */
export function createPeaksBaselineReader(read) {
  const tiles = new Map();
  let previousX, previousZ, cells;
  return (x, y, z) => {
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z) ||
        y < LEGACY_WORLD_MIN_Y || y > WORLD_MAX_Y) return read(x, y, z);
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    if (cx !== previousX || cz !== previousZ) {
      const key = cx + ',' + cz;
      cells = tiles.get(key);
      if (!cells) {
        if (tiles.size === baselineTileLimit) tiles.delete(tiles.keys().next().value);
        cells = new Uint16Array(256 * baselineLayers);
        tiles.set(key, cells);
      }
      previousX = cx;
      previousZ = cz;
    }
    const index = ((z - cz * 16) * 16 + x - cx * 16) * baselineLayers + y - LEGACY_WORLD_MIN_Y;
    const cached = cells[index];
    if (cached) return cached - 1;
    const value = read(x, y, z);
    if (Number.isSafeInteger(value) && value >= 0 && value < 65535) cells[index] = value + 1;
    return value;
  };
}

export function createAscensionPeaks(baseline, readOriginal, sky, entrance, readRaw, entranceProbes) {
  const { seed } = baseline;
  const candidates = new Map(), skyTiles = new Map();
  let source;

  function tileValue(cache, cx, cz, compute) {
    const tile = cx + ',' + cz;
    if (!cache.has(tile)) {
      if (cache.size === 64) cache.delete(cache.keys().next().value);
      cache.set(tile, compute());
    }
    return cache.get(tile);
  }

  function protectedTile(cx, cz) {
    return tileValue(skyTiles, cx, cz, () => {
      for (let section = 1; section <= UPPER_SECTION_COUNT; section++) {
        if (sky.occupied(runtimeMeshKey(cx, cz, section))) return true;
      }
      return false;
    });
  }

  function hasPeakCandidate(cx, cz) {
    return tileValue(candidates, cx, cz, () => {
      for (let dz = 0; dz < 16; dz++) for (let dx = 0; dx < 16; dx++) {
        if (planShatteredPeakColumn(cx * 16 + dx, cz * 16 + dz, seed)) return !protectedTile(cx, cz);
      }
      return false;
    });
  }

  function peaks() {
    source ??= new ShatteredPeaksStrataWorld(seed, {
      baseline, readOriginal, readRaw, entranceProbes,
      columnVeto: (x, z) => entrance?.surfaceCutsAt(x, z) === true ||
        protectedTile(Math.floor(x / 16), Math.floor(z / 16))
    });
    return source;
  }

  return Object.freeze({
    terraceColumn: (x, z) => hasPeakCandidate(Math.floor(x / 16), Math.floor(z / 16)) ? peaks().terraceColumn(x, z) : null,
    originalNatural: (x, y, z) => peaks().originalNatural(x, y, z),
    get(x, y, z) {
      if (y < 3 || ![x, y, z].every(Number.isSafeInteger) ||
          !hasPeakCandidate(Math.floor(x / 16), Math.floor(z / 16))) return BLOCK.AIR;
      return peaks().addedMountainBlock(x, y, z);
    },
    occupied(key) {
      const match = /^sky:(-?\d+),(-?\d+),(\d+)$/.exec(key);
      if (!match) return false;
      const [, cx, cz, section] = match.map(Number);
      if (section >= UPPER_SECTION_COUNT || !Number.isSafeInteger(cx * 16) || !Number.isSafeInteger(cz * 16)) return false;
      return hasPeakCandidate(cx, cz) && peaks().upperNaturalOccupied(key);
    }
  });
}
