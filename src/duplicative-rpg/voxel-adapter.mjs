import {VoxelWorld} from '../voxel.mjs';
import {FourRegionWorld, fourRegionProfile} from '../manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {VEILREACH_GENERATOR} from '../environment-ground.mjs';

export const CURRENT_GENERATOR = VEILREACH_GENERATOR;
export const LEGACY_GENERATOR = 'mythwrought-original-voxel-v1';

// Accept only a new, empty canonical world whose exact generator is pinned by
// the integration owner. Recreate the wrapper (and all its writers) each life.
export function adaptVoxelWorld(world) {
  const base = world.base ?? world;
  if (typeof base.naturalAndLandmarkBlock !== 'function' || base.edits?.size ||
      world.pack2Cells?.size) throw new Error('Expected a fresh canonical voxel world');
  const set = world.set.bind(world);
  const rotationAt = world.rotationAt.bind(world);
  const getPack2State = world.getPack2State?.bind(world);
  return {
    seed: world.seed,
    profile: base.generationProfile,
    naturalShapes: base.hasNaturalNonCubeShapes === true,
    overlayCells: world.pack2Cells,
    biomeCount: () => world.biomeCellCount ?? 0,
    natural: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    edited: (x, y, z) => world.pack2Cells?.get(x + ',' + y + ',' + z)?.id ?? base.edits?.get(x + ',' + y + ',' + z),
    set,
    rotationAt,
    getPack2State,
  };
}

export function openCanonicalOverworld({seed, generator, dimension: home = 'overworld'}, dimension = home) {
  if (dimension !== home) throw new Error('A pinned canonical source is required for dimension ' + dimension);
  const base = generator === LEGACY_GENERATOR ? new VoxelWorld(seed) :
    new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  return adaptVoxelWorld(new Pack2LiveWorld(base));
}
