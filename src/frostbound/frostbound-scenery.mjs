// Pockets and clearances from Frostbound S3 at 9546093f7.
import { biome130Block } from '../biome130-registry.mjs';
import { ENVIRONMENT_GROUND as G } from '../environment-ground.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { createCandidateScene, describeCandidateObject } from '../nonblock/candidate-scene.mjs';
import { BLOCK, terrainHeight } from '../voxel.mjs';
import { FROST_BERRY_SCENE, registerFrostBerryCandidate } from './frost-berries.mjs';
import { FROST_BOUGH_SCENE, registerFrostboundBough } from './snow-laden-bough.mjs';

const caps = new Set([272, 276, 279]);
const needles = new Set([G.coldNeedles, G.snowyNeedles]);
const emptyStorage = { getItem: () => null };

const inSnow = (x, z, seed) => {
  if (Math.abs(x) >= 9999 || Math.abs(z) >= 9999) return false;
  const region = v6BiomeAt(x, z, seed);
  return region?.name === 'snow' && region.weight >= .8;
};

function surfaceFloor(world, x, z) {
  const column = world._columnPlan(x, z);
  return column.size ? Math.max(...column.keys()) : terrainHeight(x, z, world.seed);
}

function protectedColumn(world, x, bottom, top, z) {
  for (let y = bottom; y <= top; y++) {
    if (world.naturalUnderworldCutAt(x, y, z) || world.environmentCaves.get(x, y, z) !== undefined) return true;
  }
  return false;
}

function berryPlacement(world, cx, cz, clearPlacement) {
  const x = cx * 16 + 12, z = cz * 16 + 6;
  if (!inSnow(x, z, world.seed)) return null;
  let hash = Math.imul(x ^ 1847, 0x7feb352d) ^ Math.imul(z ^ world.seed, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const roll = (hash ^ (hash >>> 16)) >>> 0;
  if (roll % 100 >= 40) return null;
  const y = surfaceFloor(world, x, z) + 1;
  if (y < 3 || y > 17 || protectedColumn(world, x, y - 2, y + 1, z)) return null;
  const material = world.naturalAndLandmarkBlock(x, y - 1, z);
  if (!caps.has(material) || !world.naturalAndLandmarkBlock(x, y - 2, z) ||
      !biome130Block(material).boxes.some(([x0, , z0, x1, y1, z1]) => x0 === 0 && z0 === 0 && x1 === 1 && y1 === 1 && z1 === 1))
    return null;
  const placement = { sceneId: FROST_BERRY_SCENE, anchor: [x, y, z], variant: (roll >>> 20) % 4 };
  const object = describeCandidateObject(world.seed, placement);
  return Math.abs(object.min[1] - y) < 1e-5 && object.max[1] <= y + 1 && clearPlacement(placement) ? placement : null;
}

function boughPlacement(world, cx, cz, clearPlacement) {
  let order = Math.imul(cx, 0x7feb352d) ^ Math.imul(cz, 0x846ca68b) ^ world.seed;
  order = Math.imul(order ^ (order >>> 16), 0x45d9f3b) >>> 0;
  if (order % 4 !== 1 || !inSnow(cx * 16 + 8, cz * 16 + 8, world.seed)) return null;
  const branches = world.frostboundCanopyNeedles(cx, cz);
  for (let slot = 0; slot < branches.length; slot++) {
    const [x, y, z] = branches[(slot + order) % branches.length];
    if (y > 18 || !inSnow(x, z, world.seed) || !needles.has(world.naturalAndLandmarkBlock(x, y, z))) continue;
    const floor = surfaceFloor(world, x, z);
    if (y - floor < 5 || y - floor > 8 || protectedColumn(world, x, floor - 1, y, z) ||
        !caps.has(world.naturalAndLandmarkBlock(x, floor, z)) || !world.naturalAndLandmarkBlock(x, floor - 1, z)) continue;
    const placement = { sceneId: FROST_BOUGH_SCENE, anchor: [x, y - 1, z], variant: (order >>> 16) % 4 };
    const object = describeCandidateObject(world.seed, placement);
    if (Math.abs(object.max[1] - y) < 1e-5 && object.min[1] - floor - 1 >= 2.2 && clearPlacement(placement))
      return placement;
  }
  return null;
}

export function addFrostboundScenery(world, cx, cz, layout) {
  registerFrostBerryCandidate();
  registerFrostboundBough();
  const output = [...layout], chunks = new Map(), anchors = new Set();
  for (const { anchor } of layout) {
    const [x, , z] = anchor, key = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    anchors.add(anchor.join(','));
    chunks.set(key, (chunks.get(key) ?? 0) + 1);
  }
  const deps = { storage: emptyStorage, blockAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z) !== BLOCK.AIR,
    voxelPick: () => null };
  const clearPlacement = placement => !anchors.has(placement.anchor.join(',')) &&
    createCandidateScene(world.seed, world.generationProfile.generator, [placement], deps).visible().length === 1;
  for (let tx = cx - 1; tx <= cx + 1; tx++) for (let tz = cz - 1; tz <= cz + 1; tz++) {
    let used = chunks.get(tx + ',' + tz) ?? 0;
    for (const plan of [berryPlacement, boughPlacement]) {
      if (used >= 3 || output.length >= 27) break;
      const placement = plan(world, tx, tz, clearPlacement);
      if (!placement) continue;
      anchors.add(placement.anchor.join(','));
      output.push(placement);
      used++;
    }
  }
  return output;
}
