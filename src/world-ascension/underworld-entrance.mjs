import { LEGACY_WORLD_MIN_Y } from '../depth.mjs';
import { WORLD_ASCENSION_GENERATOR } from '../environment-ground.mjs';
import { admitEntranceChamber } from '../living-underworld/entrance-chamber.mjs';
import { surveyUnderworldEntrance } from '../living-underworld/ordinary-surface-entrance.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { stepPlayer } from '../physics.mjs';
import { baseBlock, collides, worldKey } from '../voxel.mjs';

const entries = new Map();
const nearbyEntries = new Map();
const nearbyRegions = [[-1, 0], [0, -1]];
const controller = { collides, stepPlayer };

// Compile one initial region once per seed. The cold generation result
// is disposable and is reconstructed before replaying any schema-1 edit.
export function initialAscensionEntrance(world, rawAt) {
  const { seed } = world;
  if (entries.has(seed)) return entries.get(seed);
  const source = {
    naturalAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => world.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => rawAt(x, y, z) !== baseBlock(x, y, z, seed)
  };
  const options = {
    source, sourceId: WORLD_ASCENSION_GENERATOR, controller,
    biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => world.environmentWaterState(x, y, z),
    limit: 8
  };
  let cursor = null, result;
  do {
    result = surveyUnderworldEntrance(seed, 0, 0, { ...options, cursor });
    cursor = result.cursor;
  } while (cursor);
  const entrance = result.plan ? indexedEntrance(
    admitEntranceChamber(seed, result.plan, source, options.getPack2State) ?? result.plan.cuts,
    result.plan.openings
  ) : null;
  entries.set(seed, entrance);
  if (entries.size > 4) entries.delete(entries.keys().next().value);
  return entrance;
}

// Search at most two adjacent regions in the fully composed, unedited world.
export function nearbyAscensionEntrance(world, rawAt) {
  const { seed } = world;
  if (nearbyEntries.has(seed)) return nearbyEntries.get(seed);
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const source = {
    naturalAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => world.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => rawAt(x, y, z) !== baseBlock(x, y, z, seed) ||
      world.naturalUnderworldCutAt(x, y, z) || world.shatteredPeaksDiscoveryReserves(x, y, z)
  };
  const getPack2State = (x, y, z) => world.environmentWaterState(x, y, z);
  const options = { source, sourceId: world.generationProfile.generator, biomeAt, requiredBiome: 'plains',
    controller, getPack2State, limit: 8 };
  let entrance = null;
  for (const [rx, rz] of nearbyRegions) {
    let cursor = null, result;
    do {
      result = surveyUnderworldEntrance(seed, rx, rz, { ...options, cursor });
      cursor = result.cursor;
    } while (cursor);
    if (!result.plan) continue;
    const plan = result.plan;
    const cuts = admitEntranceChamber(seed, plan, source, getPack2State);
    if (!cuts) continue;
    if ([...cuts].some(key => {
      const [x, y, z] = key.split(',').map(Number);
      return y >= LEGACY_WORLD_MIN_Y && biomeAt(x, z) !== 'plains';
    })) continue;
    entrance = indexedEntrance(cuts, plan.openings);
    break;
  }
  nearbyEntries.set(seed, entrance);
  if (nearbyEntries.size > 4) nearbyEntries.delete(nearbyEntries.keys().next().value);
  return entrance;
}

function indexedEntrance(cuts, openings) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  const surfaceColumns = new Set();
  for (const key of cuts) {
    const cell = key.split(',').map(Number);
    if (cell[1] >= 3) surfaceColumns.add(cell[0] + ',' + cell[2]);
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], cell[axis]);
      high[axis] = Math.max(high[axis], cell[axis]);
    }
  }
  return Object.freeze({
    cutsAt: (x, y, z) => x >= low[0] && x <= high[0] && y >= low[1] && y <= high[1] &&
      z >= low[2] && z <= high[2] && cuts.has(worldKey(x, y, z)),
    opensAt: (x, z) => openings.has(x + ',' + z),
    surfaceCutsAt: (x, z) => surfaceColumns.has(x + ',' + z)
  });
}
