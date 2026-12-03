import { BLOCK } from '../voxel.mjs';
import { UPPER_SECTION_COUNT, runtimeMeshKey } from '../world-height.mjs';
import { planShatteredPeakColumn } from '../manual-biomes/shattered-peaks-sp1.mjs';
import { ShatteredPeaksStrataWorld } from '../manual-biomes/shattered-peaks-strata.mjs';

export function createAscensionPeaks(baseline, readOriginal, sky, entrance) {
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
      baseline, readOriginal,
      columnVeto: (x, z) => entrance?.surfaceCutsAt(x, z) === true ||
        protectedTile(Math.floor(x / 16), Math.floor(z / 16))
    });
    return source;
  }

  return Object.freeze({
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
