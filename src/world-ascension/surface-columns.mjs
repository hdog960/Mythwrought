import { WORLD_MAX_Y } from '../depth.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { restoreDesertGround } from './desert-ground.mjs';
import { featherSnowShelf, planFrostboundColumn } from './frostbound-ground.mjs';

export function createAscensionColumnReader(world, terrainHeight) {
  const readOriginal = world._columnPlan.bind(world), restored = new WeakMap();
  const { seed } = world;
  const { raw: readRaw, cave: caveAt } = world._snowSource;
  function unraisedSnowHeight(x, z) {
    const region = v6BiomeAt(x, z, seed);
    if (region?.name !== 'snow' || region.weight < .65 || readOriginal(x, z).size) return null;
    return terrainHeight(x, z, seed);
  }
  return (x, z) => {
    const original = readOriginal(x, z);
    if (restored.has(original)) return restored.get(original);
    const region = v6BiomeAt(x, z, seed);
    let plan = original;
    if (region?.name === 'desert' && original.size) {
      plan = restoreDesertGround(original, {
        x, z, seed, biome: region, legacyHeight: terrainHeight(x, z, seed),
        oasis: world._oasisNear(x, z, 0, region)?.columns.has(x + ',' + z),
        readNeighbor: readOriginal
      });
    } else if (region?.name === 'snow' && region.weight >= .65) {
      const source = { x, z, seed, region, original, oldTop: terrainHeight(x, z, seed),
        readRaw, caveAt, maxY: WORLD_MAX_Y };
      plan = featherSnowShelf({ ...source, plan: planFrostboundColumn(source), neighborTop: unraisedSnowHeight });
    }
    restored.set(original, plan);
    return plan;
  };
}
