// Hang authored winter decorations from existing Frostbound needles.
import { ENVIRONMENT_GROUND } from '../environment-ground.mjs';
import { terrainHeight } from '../voxel.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { createCandidateScene, describeCandidateObject } from '../nonblock/candidate-scene.mjs';
import { FROST_BOUGH_SCENE } from './snow-laden-bough.mjs';

export const FROST_ICICLE_SCENE = 'nonblock:d:icicle-spear';
const needles = new Set([ENVIRONMENT_GROUND.coldNeedles, ENVIRONMENT_GROUND.snowyNeedles]);
const winter = new Set([272, 276, 279]);
const emptyStorage = { getItem: () => null };

export function placeFrostboundCanopyDecoration(world, cx, cz) {
  let order = Math.imul(cx, 0x7feb352d) ^ Math.imul(cz, 0x846ca68b) ^ world.seed;
  order = (Math.imul(order ^ (order >>> 16), 0x45d9f3b) >>> 0);
  const sceneId = [FROST_ICICLE_SCENE, FROST_BOUGH_SCENE][order % 4];
  if (!sceneId) return null;
  const { site, cells } = world.forestChunk(cx, cz);
  if (!site) return null;
  const original = (x, y, z) => world.naturalAndLandmarkBlock(x, y, z) !== 0;
  const branches = [...cells].filter(([, id]) => needles.has(id));
  for (let slot = 0; slot < branches.length; slot++) {
    const [key, id] = branches[(slot + order) % branches.length];
    const [x, y, z] = key.split(',').map(Number);
    const region = v6BiomeAt(x, z, world.seed);
    if (y > 18 || Math.abs(x) >= 9999 || Math.abs(z) >= 9999 || region?.name !== 'snow' || region.weight < .8 ||
        world.naturalAndLandmarkBlock(x, y, z) !== id) continue;
    const column = world._columnPlan(x, z);
    const floor = column.size ? Math.max(...column.keys()) : terrainHeight(x, z, world.seed);
    if (y - floor < 5 || y - floor > 8 || !winter.has(world.naturalAndLandmarkBlock(x, floor, z)) ||
        !original(x, floor - 1, z) || Array.from({ length: y - floor + 2 }, (_, i) => floor - 1 + i)
          .some(height => world.environmentCaves.get(x, height, z) !== undefined)) continue;
    const anchor = [x, y - 1, z], variant = (order >>> 16) % 4;
    const placement = { sceneId, anchor, variant };
    const object = describeCandidateObject(world.seed, placement);
    if (Math.abs(object.max[1] - y) > 1e-5 || object.min[1] - floor - 1 < 2.2) continue;
    const scene = createCandidateScene(world.seed, 'frostbound-scenery-research', [placement],
      { storage: emptyStorage, blockAt: original, voxelPick: () => null });
    if (scene.visible().length) return Object.freeze({ ...placement, anchor: Object.freeze(anchor) });
  }
  return null;
}
