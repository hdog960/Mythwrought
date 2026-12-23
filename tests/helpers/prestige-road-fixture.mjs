import { readFile } from 'node:fs/promises';
import { groundCell } from '../../src/block-packs/pack-2/ground.mjs';
import { waterCell } from '../../src/block-packs/pack-2/water.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { settlementEarthworksDigest } from '../../src/civilization/settlement-earthworks.mjs';
import { settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { paveVillageRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, baseBlock, VoxelWorld, worldKey } from '../../src/voxel.mjs';

export const generator = 'mythwrought-world-ascension-v120';
export const originalId = 'r1:house:temperate:small:001';
export const top = 8, feet = top + 1;
const seed = 179;

// A controlled plain inside one real Temperate region. Only the named
// obstacles differ from level ground, and each uses its own native owner.
function findPlain() {
  for (let x = 120; x < 640; x += 16) for (let z = 120; z < 640; z += 16) {
    let clear = true;
    for (let dx = -48; clear && dx <= 48; dx += 4) for (let dz = -48; clear && dz <= 48; dz += 4)
      clear = settlementBiomeAt(x + dx, z + dz, seed) === 'temperate';
    if (clear) return [x, z];
  }
  throw Error('No Temperate fixture plain');
}
export const [cx, cz] = findPlain();
export const at = (dx, dz, y = feet) => [cx + dx, y, cz + dz];
const column = (x, z) => x + ',' + z;

/** Obstacles are lists of [dx, dz] columns measured from the doorway lane. */
export function openPlain({ tree = [], landmark = [], cave = [], water = [], court = [], shell = [], absent = [], saved = [], relief = () => 0, trunk = [], spurs = [] } = {}) {
  const sets = Object.fromEntries(Object.entries({ tree, landmark, cave, water, court, shell, absent })
    .map(([name, rows]) => [name, new Set(rows.map(([dx, dz]) => column(cx + dx, cz + dz)))]));
  const has = (name, x, z) => sets[name].has(column(x, z));
  const height = (x, z) => top + relief(x - cx, z - cz);
  let reads = 0;
  const base = new class extends VoxelWorld {
    get generationProfile() { return { generator }; }
    naturalAndLandmarkBlock(x, y, z) {
      const surface = height(x, z);
      if (y > surface) return has('tree', x, z) && y <= surface + 5 ? BLOCK.WOOD : BLOCK.AIR;
      if (y === surface && has('water', x, z)) return 76;
      return y === surface ? (has('court', x, z) || has('shell', x, z) ? BLOCK.STONE : BLOCK.GRASS) : BLOCK.STONE;
    }
    naturalUnderworldCutAt() { return false; }
    shatteredPeaksTerraceTopY() { return undefined; }
    shatteredPeaksDiscoveryReserves() { return false; }
    legacyBlockAt(x, y, z) { return baseBlock(x, y, z, seed); }
    liveDistrictAt() { return this.district; }
    surfaceLandmarkReserved(x, y, z) { return has('landmark', x, z) && y >= height(x, z) && y <= height(x, z) + 3; }
    environmentWaterState(x, y, z) { return has('water', x, z) && y === height(x, z) ? waterCell({ level: 0, source: true }) : null; }
    environmentCaves = { get: (x, y, z) => has('cave', x, z) && y === height(x, z) - 1 ? BLOCK.STONE : undefined };
    // A shell is standing unnamed source stone. An absent feature is still
    // named by the old district, but none of its wood stands in this world.
    district = { trees: [], get: (x, y, z, legacy) => y !== height(x, z) ? legacy :
      has('shell', x, z) ? BLOCK.STONE : has('absent', x, z) ? BLOCK.WOOD : legacy,
      fallenGiant: { cells: absent.map(([dx, dz]) => [cx + dx, height(cx + dx, cz + dz), cz + dz, BLOCK.WOOD]) },
      court: { cells: court.map(([dx, dz]) => [cx + dx, height(cx + dx, cz + dz), cz + dz, BLOCK.STONE]) } };
  }(seed);
  const world = new Pack2LiveWorld(base);
  for (const [dx, dz] of [...trunk, ...spurs]) {
    const y = height(cx + dx, cz + dz);
    if (!paveVillageRoad(world, [{ at: [cx + dx, y, cz + dz], prior: world.get(cx + dx, y, cz + dz),
      state: groundCell(VILLAGE_ROAD_PAVING_ID, 1) }])) throw Error('Fixture road refused');
  }
  for (const [dx, dz] of saved) world.set(cx + dx, height(cx + dx, cz + dz) + 1, cz + dz, BLOCK.WOOD);
  const get = world.get.bind(world);
  world.get = (x, y, z) => { reads++; return get(x, y, z); };
  const site = { id: 'civ:surface-v1:' + seed + ':0:0', classification: 'village', biome: 'temperate',
    center: [cx, top, cz], radius: 16 };
  return { world, site, reads: () => reads, resetReads: () => { reads = 0; } };
}

let production;
export async function openProduction() {
  const assets = new URL('../../assets/civilization/', import.meta.url);
  return production ??= openOrdinaryDesertProduction({ assets: new URL('http://localhost/assets/civilization/'),
    fetcher: async url => new Response(await readFile(new URL(new URL(url).pathname.replace('/assets/civilization/', ''), assets))) });
}

export const reservedAt = () => false;
export const knownEmptyOwners = ['manual14', 'pack3', 'pack5'];

export async function openPreflight(fixture, parcels) {
  const { world, site } = fixture;
  const { catalog, buildHearthsDoorSuccessor } = await openProduction();
  const entries = new Map();
  const storage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key), key: index => [...entries.keys()][index] ?? null, get length() { return entries.size; } };
  const keys = villagePlacementSaveKeys(world.seed, { includePack3: true });
  storage.setItem(keys.base[0], JSON.stringify(world.save()));
  if (world.pack2Cells.size) storage.setItem(keys.pack2[0], JSON.stringify(world.pack2Snapshot()));
  const beforeSha256 = await settlementEarthworksDigest(JSON.stringify(
    readVillagePlacementSave(storage, world.seed, { includePack3: true })));
  const { canonicalId, sourceVersion } = catalog.get(originalId);
  const image = () => JSON.stringify([[...entries], world.save(), world.pack2Snapshot()]);
  return { image, storage, buildHearthsDoorSuccessor, input: { world, storage, site, catalog, original: { canonicalId, sourceVersion },
    beforeSha256, reviewedParcels: parcels, reservedAt, knownEmptyOwners } };
}

/** The doorway lane leads north from the original's fixed entrance to [0, 0]. */
export const lane = [at(0, 2), at(0, 1), at(0, 0)];
export const origin = [cx - 4, feet, cz + 3];
export const parcel = (roadAnchor, rest = {}) => ({ id: 'lot', pose: { origin, turns: 0 }, approach: lane, roadAnchor, ...rest });
export const bounds = { min: [origin[0] - 1, feet, origin[2] - 1], max: [origin[0] + 12, feet + 11, origin[2] + 13] };
export const straight = (length, dx = 0) => {
  const route = Array.from({ length: length + 1 }, (_, i) => at(dx, -i));
  return { route, cells: route.slice(1, -1).map(([x, y, z]) =>
    ({ at: [x, y - 1, z], prior: BLOCK.GRASS, state: groundCell(VILLAGE_ROAD_PAVING_ID, 0) })) };
};
export const row = (from, to, dz) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, dz]);
export const keyOf = cell => worldKey(...cell);
