import { CHUNK_SIZE } from '../voxel.mjs';
import { AETHERWILDS_AERIAL_BUILDINGS, mountAetherwildsAerialBuilding } from './aetherwilds-aerial-buildings.mjs';
import { AETHERWILDS_CIVIC_SITES } from './aetherwilds-civic-sites.mjs';
import { raiderCamp11, skullRuin11 } from '../aetherwilds/architecture-eleven.mjs';
import { architecture18 } from '../aetherwilds/architecture-eighteen.mjs';
import { architecture19 } from '../aetherwilds/architecture-nineteen.mjs';

import { architecture20 } from '../aetherwilds/architecture-twenty.mjs';
import { architecture21 } from '../aetherwilds/architecture-twentyone.mjs';
import { elevatedOverlay21, elevatedRefuge21 } from '../aetherwilds/elevated-refuge-twentyone.mjs';
import { elevatedFamily22, familyOverlay22 } from '../aetherwilds/elevated-family-twentytwo.mjs';

import { aerialOverlay22, planAerial22 } from '../aetherwilds/aerial-family-twentytwo.mjs';

const air = 'aw:air';
export const ELDERWOOD_WORKPLACES = Object.freeze([
  ['aw:root-archivist', () => architecture19(1, 1), [-2269, 33, -1791]],
  ['aw:leaf-weaver', () => architecture19(1, 0), [-2276, 45, -1892]],
  ['aw:seed-trader', () => architecture18(1, 0), [-2185, 54, -1777]],
  ['aw:canopy-healer', () => architecture18(1, 1), [-2311, 50, -1927]],
].map(([id, build, center]) => Object.freeze({ id, build, center: Object.freeze(center) })));
const catchmentSites = [
  [0, [-1928, 36, -2004], 1],
  [1, [-2234, 45, -1892], 0],
  [2, [-2005, 46, -1604], 0],
  [3, [-764, 27, -673], 1],
  [4, [-1922, 40, -2476], 1],
  [5, [-2341, 28, -2350], 1],
];
const refugeSites = [
  [0, -1914, -2074],
  [1, -2257, -1861],
  [2, -1928, -1514],
  [3, -776, -712],
  [4, -1997, -2513],
  [5, -2274, -2387],
];
const familySites = [
  [0, 'exchange', architecture18, 0, -1890, -1978],
  [1, 'forge', architecture20, 0, -2245, -1743],
  [2, 'records', architecture19, 1, -2036, -1490],
  [3, 'triage', architecture18, 1, -798, -630],
  [4, 'cooking', architecture20, 2, -1913, -2561],
  [5, 'dye', architecture21, 1, -2346, -2411],
];
const skySites = [
  [-10, -9, 4],
  [-4, -22, 5],
  [-15, -9, 4],
  [-5, -5, 5],
  [-11, -9, 4],
  [-10, -8, 5],
  [-3, -4, 4],
  [-8, -20, 5],
  [-17, -15, 4],
  [-17, -11, 5],
  [-4, -16, 4],
  [-2, -12, 5],
];
const savannahLandmarks = [
  [skullRuin11, 0, 'Skull ruin', [-2570, 38, -2288]],
  [skullRuin11, 1, 'Skull ruin', [-2210, 36, -2696]],
  [skullRuin11, 2, 'Skull ruin', [-2330, 35, -2528]],
  [raiderCamp11, 0, 'Raider camp', [-2162, 43, -2600]],
  [raiderCamp11, 1, 'Raider camp', [-2546, 40, -2432]],
  [raiderCamp11, 2, 'Raider camp', [-2570, 39, -2744]],
];
const column = (x, z) => x + ',' + z;
const key = (x, y, z) => x + ',' + y + ',' + z;

function mountWorkplace(world, room, [cx, floor, cz], rotation = 1) {
  const cos = 1 - rotation, sin = rotation;
  const translate = (x, z) => [cx + cos * x - sin * z, cz + sin * x + cos * z];
  const footprint = room.cells.filter(cell => cell.y === 0);
  const pierSpacing = [4, 3, 2].find(spacing =>
    footprint.filter(({ x, z }) => x % spacing === 0 && z % spacing === 0).length >= 12);
  const cells = [], floors = new Set();
  const put = (x, y, z, material) => cells.push({ x, y, z, material });
  const putPier = (x, z, ground, top, material) => {
    if (world.cell(x, ground, z) === air) return false;
    for (let y = ground + 1; y <= top; y++) if (world.cell(x, y, z) !== air) return false;
    for (let y = ground + 1; y <= top; y++) put(x, y, z, material);
    return true;
  };

  // Every authored voxel is mounted into clear space above the original land.
  for (const { x, y, z, material } of room.cells) {
    const [X, Z] = translate(x, z), Y = floor + y;
    if (world.cell(X, Y, Z) !== air) return null;
    put(X, Y, Z, material);
    if (y === 0) floors.add(column(X, Z));
  }
  const braced = new Set();
  let piers = 0;
  for (const { x, z, material } of footprint) {
    const [X, Z] = translate(x, z), surface = world.surface(X, Z);
    if (surface.biome !== room.biome || surface.height >= floor) return null;
    if (x % pierSpacing === 0 && z % pierSpacing === 0 && putPier(X, Z, surface.height, floor - 1, material)) {
      braced.add(column(x < 0, z < 0));
      piers++;
    }
  }
  if (piers < 12 || braced.size !== 4) return null;

  const tread = footprint.find(({ x, z }) => x === 0 && z === 0).material;
  for (const { x, z } of room.entrances) {
    let step = floor, attached = false;
    for (let distance = 1; distance <= 12; distance++) {
      const [X, Z] = translate(x, z + Math.sign(z) * distance);
      const ground = world.surface(X, Z).height;
      const next = Math.max(ground, step - 1);
      if (Math.abs(next - step) > 1 || world.cell(X, next + 1, Z) !== air ||
          world.cell(X, next + 2, Z) !== air || !putPier(X, Z, ground, next, tread)) return null;
      step = next;
      if (step === ground && distance >= 3) {
        attached = true;
        break;
      }
    }
    if (!attached) return null;
  }
  return workplaceLayer(cells, floors, floor, room.name);
}

function workplaceLayer(geometry, floors, floor, name) {
  const cells = new Map();
  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const { x, y, z, material } of geometry) {
    cells.set(key(x, y, z), material);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
  }
  return {
    minX, minY, minZ, maxX, maxY, maxZ,
    cell(x, y, z) {
      if (x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ) return cells.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && Math.abs(feet - floor - 1) <= .1 &&
        floors.has(column(Math.floor(x), Math.floor(z))) ? name : null;
    },
  };
}

function protectedPlacementWorld(world, placed) {
  return {
    surface: world.surface,
    cell(x, y, z) {
      for (const layer of placed) {
        const occupied = layer.cell(x, y, z);
        if (occupied !== undefined) return occupied;
      }
      return world.cell(x, y, z);
    },
  };
}

const CIVIC_RESIDENT_LIMIT = 4;

function deferredBuilding(residents, bounds, createLayer) {
  const [minX, minY, minZ, maxX, maxY, maxZ] = bounds;
  const contains = (x, y, z) =>
    x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ;

  function mounted() {
    let layer = residents.get(bounds);
    if (layer) {
      residents.delete(bounds);
    } else {
      layer = createLayer();
      if (!layer || !contains(layer.minX, layer.minY, layer.minZ) || !contains(layer.maxX, layer.maxY, layer.maxZ))
        return null;
    }
    residents.set(bounds, layer);
    if (residents.size > CIVIC_RESIDENT_LIMIT) residents.delete(residents.keys().next().value);
    return layer;
  }

  return {
    minX, minY, minZ, maxX, maxY, maxZ,
    cell(x, y, z) {
      return contains(x, y, z) ? mounted()?.cell(x, y, z) : undefined;
    },
    nameAt(pose) {
      return contains(Math.floor(pose.x), Math.floor(pose.feet), Math.floor(pose.z)) ?
        mounted()?.nameAt(pose) ?? null : null;
    },
  };
}

export function createAetherwildsWorkplaces(world) {
  const placed = [
    ...ELDERWOOD_WORKPLACES.map(({ build, center }) => mountWorkplace(world, build(), center)),
    ...catchmentSites.map(([biome, center, rotation]) => mountWorkplace(world, architecture18(biome, 2), center, rotation)),
  ].filter(Boolean);
  function admit(plan, room, overlay) {
    if ((plan.building ?? plan.blueprint?.id) !== room.id || overlay.cells.some(({ x, y, z }) =>
      placed.some(layer => layer.cell(x, y, z) !== undefined))) return;
    const floors = new Set(room.cells.filter(cell => cell.y === 0).map(({ x, z }) => column(plan.x + x, plan.z + z)));
    placed.push(workplaceLayer(overlay.cells, floors, plan.y, room.name));
  }
  for (const [biome, x, z] of refugeSites) {
    const plan = elevatedRefuge21(world, x, z, { experimental: true });
    if (plan) admit(plan, architecture21(biome, 0), elevatedOverlay21(world, plan, { experimental: true }));
  }
  for (const [biome, family, make, variant, x, z] of familySites) {
    const plan = elevatedFamily22(world, x, z, { experimental: true, family });
    if (plan) admit(plan, make(biome, variant), familyOverlay22(world, plan, { experimental: true }));
  }

  for (const [i, j, family] of skySites) {
    const plan = planAerial22(world, i, j, { experimental: true, family });
    if (plan) admit(plan, plan.blueprint, aerialOverlay22(world, plan, { experimental: true }));
  }

  const protectedWorld = protectedPlacementWorld(world, placed);
  for (const [build, variant, name, center] of savannahLandmarks) {
    const room = { ...build(variant), biome: 'golden-savannah', name };
    const site = mountWorkplace(protectedWorld, room, center, 0);
    if (site) placed.push(site);
  }

  const buildingResidents = new Map();
  const protectedWorldSource = protectedPlacementWorld(world, placed.slice());
  placed.push(...AETHERWILDS_CIVIC_SITES.map(([build, biome, variant, center, bounds, name]) =>
    deferredBuilding(buildingResidents, bounds, () => {
      const blueprint = build(biome, variant);
      const room = name ? { ...blueprint, name } : blueprint;
      return mountWorkplace(protectedWorldSource, room, center, 0);
    })));
  const aerialWorld = { ...protectedWorldSource, aerial: world.aerial, aerialSite: world.aerialSite };
  placed.push(...AETHERWILDS_AERIAL_BUILDINGS.map(([build, biome, variant, grid, center, bounds]) =>
    deferredBuilding(buildingResidents, bounds, () => {
      const room = build(biome, variant);
      const geometry = mountAetherwildsAerialBuilding(aerialWorld, room, grid, center);
      if (!geometry) return null;
      const floors = new Set(room.cells.filter(cell => cell.y === 0)
        .map(cell => column(center[0] + cell.x, center[2] + cell.z)));
      return workplaceLayer(geometry, floors, center[1], room.name);
    })));

  const minY = Math.min(...placed.map(site => site.minY)), maxY = Math.max(...placed.map(site => site.maxY));
  const byChunk = new Map();
  const chunkKey = (x, z) => column(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
  for (const layer of placed) {
    const minCX = Math.floor(layer.minX / CHUNK_SIZE), minCZ = Math.floor(layer.minZ / CHUNK_SIZE);
    const maxCX = Math.floor(layer.maxX / CHUNK_SIZE), maxCZ = Math.floor(layer.maxZ / CHUNK_SIZE);
    for (let cz = minCZ; cz <= maxCZ; cz++) for (let cx = minCX; cx <= maxCX; cx++) {
      const key = column(cx, cz), layers = byChunk.get(key) ?? [];
      layers.push(layer);
      byChunk.set(key, layers);
    }
  }
  return Object.freeze({
    civicResidentCount: () => buildingResidents.size,
    cell(x, y, z) {
      if (y < minY || y > maxY) return undefined;
      const layers = byChunk.get(chunkKey(x, z));
      if (!layers) return undefined;
      for (const layer of layers) {
        const cell = layer.cell(x, y, z);
        if (cell !== undefined) return cell;
      }
    },
    nameAt(pose) {
      const layers = byChunk.get(chunkKey(pose.x, pose.z));
      if (!layers) return null;
      for (const layer of layers) {
        const name = layer.nameAt(pose);
        if (name) return name;
      }
      return null;
    },
  });
}
