import { WORLD_MAX_Y } from '../depth.mjs';
import { ENVIRONMENT_GROUND } from '../environment-ground.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { restoreDesertGround } from './desert-ground.mjs';
import { featherSnowShelf, planFrostboundColumn } from './frostbound-ground.mjs';

export function wildsRegionIndex(x, z, seed) {
  const field = Math.sin(x / 86 + seed * .013) + Math.sin(z / 97 - seed * .009);
  const ridge = Math.cos(x / 113 + z / 83 + seed * .007);
  return field > 1.05 ? 0 : field < -.95 ? 2 : ridge > .52 ? 1 : ridge < -.52 ? 4 : 3;
}

// The inherited Wilds E6 patches replace only an admitted loam or peat cap.
function restoreWildsGround(original, x, z, seed) {
  if (!original.size) return original;
  const top = Math.max(...original.keys()), cap = original.get(top);
  const { woodlandLoam, woodlandPeat, woodlandMoss } = ENVIRONMENT_GROUND;
  if (cap !== woodlandLoam && cap !== woodlandPeat) return original;
  const region = wildsRegionIndex(x, z, seed);
  const patch = Math.sin(x / 13 + seed * .01) + Math.cos(z / 17 - seed * .015);
  return patch > [.05, -.35, .45, -.65, .1][region] ? new Map(original).set(top, woodlandMoss) : original;
}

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
    } else if (region?.name === 'enchanted') {
      plan = restoreWildsGround(original, x, z, seed);
    }
    restored.set(original, plan);
    return plan;
  };
}
