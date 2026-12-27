// Pockets and clearances from Frostbound S3 at 9546093f7.
import { biome130Block } from '../biome130-registry.mjs';
import { ENVIRONMENT_GROUND as G } from '../environment-ground.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { createCandidateScene, describeCandidateObject } from '../nonblock/candidate-scene.mjs';
import { BLOCK, terrainHeight } from '../voxel.mjs';
import { FROST_BERRY_SCENE, registerFrostBerryCandidate } from './frost-berries.mjs';
import { FROST_BRANCH_SCENE, FROST_LOG_SCENE, FROST_ROOT_SCENE, registerFrostForestDebris } from './forest-debris.mjs';
import { FROST_BOUGH_SCENE, registerFrostboundBough } from './snow-laden-bough.mjs';

const icicle = 'nonblock:d:icicle-spear';
const inherited = [
  'nonblock:d:frost-fern', 'nonblock:d:snowgrass', 'nonblock:d:alpine-wildflower', 'nonblock:d:dwarf-juniper',
  'nonblock:e:pebble-scatter', 'scene48:button-mushroom', 'scene48:cavecap',
  'scene48:clustered-toadstools', 'scene48:woodland-shrub',
];
const originalGroundSlots = [[3, 8], [8, 3], [8, 12]].map(([dx, dz]) => ({ dx, dz, rate: 76, weight: .72 }));
const caps = new Set([272, 276, 279]);
const needles = new Set([G.coldNeedles, G.snowyNeedles]);
const emptyStorage = { getItem: () => null };
const berry = { sceneId: FROST_BERRY_SCENE, dx: 12, dz: 6, rate: 40 };
const debris = [
  { sceneId: FROST_ROOT_SCENE, dx: 6, dz: 12, rate: 30 },
  { sceneId: FROST_BRANCH_SCENE, dx: 11, dz: 10, rate: 30 },
  { sceneId: FROST_LOG_SCENE, dx: 5, dz: 5, rate: 30 },
];

const inSnow = (x, z, seed, weight = .8) => {
  if (Math.abs(x) >= 9999 || Math.abs(z) >= 9999) return false;
  const region = v6BiomeAt(x, z, seed);
  return region?.name === 'snow' && region.weight >= weight;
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

function groundPlacement(world, cx, cz, { sceneId: fixedFamily, dx, dz, rate, weight }, clearPlacement) {
  const x = cx * 16 + dx, z = cz * 16 + dz;
  if (!inSnow(x, z, world.seed, weight)) return null;
  let hash = Math.imul(x ^ 1847, 0x7feb352d) ^ Math.imul(z ^ world.seed, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const roll = (hash ^ (hash >>> 16)) >>> 0;
  if (roll % 100 >= rate) return null;
  const y = surfaceFloor(world, x, z) + 1;
  if (y < 3 || y > 17) return null;
  const sceneId = fixedFamily ?? inherited[(roll >>> 8) % inherited.length];
  const variant = (roll >>> 20) % 4;
  const placement = { sceneId, anchor: [x, y, z], variant };
  const object = describeCandidateObject(world.seed, placement);
  if (Math.abs(object.min[1] - y) > 1e-5 || object.max[1] > y + 1 ||
      !object.supports.every(([a, floor, b]) => snowContact(world, a, floor, b))) return null;
  if (!fixedFamily && (object.min[0] < x || object.max[0] > x + 1 || object.min[2] < z || object.max[2] > z + 1 ||
      object.colliders.length > 0)) return null;
  if (sceneId === FROST_LOG_SCENE && object.supports.some(([a, floor, b]) =>
    world.frostboundLandmarkReserved(a, floor, b) || world.frostboundLandmarkReserved(a, y, b))) return null;
  return clearPlacement(placement, object) ? placement : null;
}

function snowContact(world, x, floor, z) {
  if (protectedColumn(world, x, floor - 1, floor + 2, z)) return false;
  const material = world.naturalAndLandmarkBlock(x, floor, z);
  return caps.has(material) && world.naturalAndLandmarkBlock(x, floor - 1, z) !== BLOCK.AIR &&
    biome130Block(material).boxes.some(([x0, , z0, x1, y1, z1]) => x0 === 0 && z0 === 0 && x1 === 1 && y1 === 1 && z1 === 1);
}

function canopyPlacement(world, cx, cz, sceneId, clearPlacement) {
  let order = Math.imul(cx, 0x7feb352d) ^ Math.imul(cz, 0x846ca68b) ^ world.seed;
  order = Math.imul(order ^ (order >>> 16), 0x45d9f3b) >>> 0;
  if (order % 4 !== (sceneId === icicle ? 0 : 1) || !inSnow(cx * 16 + 8, cz * 16 + 8, world.seed)) return null;
  const branches = world.frostboundCanopyNeedles(cx, cz);
  for (let slot = 0; slot < branches.length; slot++) {
    const [x, y, z] = branches[(slot + order) % branches.length];
    if (y > 18 || !inSnow(x, z, world.seed) || !needles.has(world.naturalAndLandmarkBlock(x, y, z))) continue;
    const floor = surfaceFloor(world, x, z);
    if (y - floor < 5 || y - floor > 8 || protectedColumn(world, x, floor - 1, y, z) ||
        !caps.has(world.naturalAndLandmarkBlock(x, floor, z)) || !world.naturalAndLandmarkBlock(x, floor - 1, z)) continue;
    const placement = { sceneId, anchor: [x, y - 1, z], variant: (order >>> 16) % 4 };
    const object = describeCandidateObject(world.seed, placement);
    if (Math.abs(object.max[1] - y) < 1e-5 && object.min[1] - floor - 1 >= 2.2 && clearPlacement(placement, object))
      return placement;
  }
  return null;
}

export function addFrostboundScenery(world, cx, cz, layout, { includeDebris = false, includeRoster = false } = {}) {
  registerFrostBerryCandidate();
  registerFrostboundBough();
  if (includeDebris) registerFrostForestDebris();
  const output = [...layout], chunks = new Map(), anchors = new Set();
  for (const { anchor } of layout) {
    const [x, , z] = anchor, key = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    anchors.add(anchor.join(','));
    chunks.set(key, (chunks.get(key) ?? 0) + 1);
  }
  const deps = { storage: emptyStorage, blockAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z) !== BLOCK.AIR,
    voxelPick: () => null };
  const clearPlacement = (placement, object) => {
    if (anchors.has(placement.anchor.join(','))) return false;
    if (object.colliders.length && output.some(existing => {
      const prior = describeCandidateObject(world.seed, existing);
      return object.min.every((min, axis) => min < prior.max[axis] && object.max[axis] > prior.min[axis]);
    })) return false;
    return createCandidateScene(world.seed, world.generationProfile.generator, [placement], deps).visible().length === 1;
  };
  for (let tx = cx - 1; tx <= cx + 1; tx++) for (let tz = cz - 1; tz <= cz + 1; tz++) {
    const key = tx + ',' + tz;
    if ((chunks.get(key) ?? 0) >= 3) continue;
    add(groundPlacement(world, tx, tz, berry, clearPlacement), key);
    if ((chunks.get(key) ?? 0) < 3) add(canopyPlacement(world, tx, tz, FROST_BOUGH_SCENE, clearPlacement), key);
  }
  if (includeDebris) for (let tx = cx - 1; tx <= cx + 1; tx++) for (let tz = cz - 1; tz <= cz + 1; tz++) {
    const key = tx + ',' + tz;
    for (const slot of debris) {
      if ((chunks.get(key) ?? 0) >= 3 || output.length >= 27) break;
      add(groundPlacement(world, tx, tz, slot, clearPlacement), key);
    }
  }

  if (includeRoster) for (let tx = cx - 1; tx <= cx + 1; tx++) for (let tz = cz - 1; tz <= cz + 1; tz++) {
    const key = tx + ',' + tz;
    if ((chunks.get(key) ?? 0) >= 3 || output.length >= 27) continue;
    add(canopyPlacement(world, tx, tz, icicle, clearPlacement), key);
    for (const slot of originalGroundSlots) {
      if ((chunks.get(key) ?? 0) >= 3 || output.length >= 27) break;
      add(groundPlacement(world, tx, tz, slot, clearPlacement), key);
    }
  }

  function add(placement, key) {
    if (!placement || output.length >= 27) return;
    anchors.add(placement.anchor.join(','));
    output.push(placement);
    chunks.set(key, (chunks.get(key) ?? 0) + 1);
  }
  return output;
}
