import { diagnoseUnderground25, undergroundOverlay25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { diagnoseFamily28, familyUnderground28 } from '../aetherwilds/underground-family-twentyeight.mjs';
import { diagnoseFamily29, familyUnderground29 } from '../aetherwilds/underground-family-twentynine.mjs';
import { diagnoseFamily30, familyUnderground30 } from '../aetherwilds/underground-family-thirty.mjs';
import { CHUNK_SIZE } from '../voxel.mjs';
import { planAetherwildsUndergroundFootprint } from './aetherwilds-underground-footprint.mjs';

const originalPlacers = new Map([
  ['crypt', [diagnoseUnderground25, undergroundOverlay25]],
  ['family10', [diagnoseFamily28, familyUnderground28]],
  ['family11', [diagnoseFamily28, familyUnderground28]],
  ['family12', [diagnoseFamily28, familyUnderground28]],
  ['family13a', [diagnoseFamily29, familyUnderground29]],
  ['family13b', [diagnoseFamily29, familyUnderground29]],
  ['family14', [diagnoseFamily30, familyUnderground30]],
  ['family15', [diagnoseFamily30, familyUnderground30]],
]);
const UNDERGROUND_RESIDENT_LIMIT = 4;

const sites = [
  {"kind": "crypt", "id": "aw:architecture9:0:below", "name": "Wind crypt", "anchor": [-1397, -50, -2264], "rotation": 0, "bounds": {"L": -1405, "R": -1389, "F": -2263, "B": -2251, "minY": -51, "maxY": -46}, "changes": 1326},
  {"kind": "family10", "id": "aw:architecture10:0:below", "name": "Meadow echo shrine", "anchor": [-2056, -60, -1888], "rotation": 3, "bounds": {"L": -2055, "R": -2041, "F": -1898, "B": -1878, "minY": -61, "maxY": -55}, "changes": 2203},
  {"kind": "family11", "id": "aw:architecture11:0:1", "name": "Verdant-Highlands Underground Hall", "anchor": [-2184, -64, -2392], "rotation": 0, "bounds": {"L": -2193, "R": -2175, "F": -2391, "B": -2373, "minY": -65, "maxY": -60}, "changes": 2166},
  {"kind": "family12", "id": "aw:architecture12:0:1", "name": "Buried wind archive", "anchor": [-1736, -55, -1824], "rotation": 3, "bounds": {"L": -1735, "R": -1717, "F": -1835, "B": -1813, "minY": -56, "maxY": -50}, "changes": 3057},
  {"kind": "family13a", "id": "aw:architecture13:0:2", "name": "Wind cistern", "anchor": [-2184, -58, -2016], "rotation": 3, "bounds": {"L": -2183, "R": -2163, "F": -2026, "B": -2006, "minY": -59, "maxY": -53}, "changes": 3085},
  {"kind": "family13b", "id": "aw:architecture13:0:3", "name": "Meadow root cellar", "anchor": [-1952, -43, -2224], "rotation": 2, "bounds": {"L": -1964, "R": -1940, "F": -2249, "B": -2225, "minY": -44, "maxY": -37}, "changes": 4294},
  {"kind": "family14", "id": "aw:architecture14:0:3", "name": "Buried meadow shrine", "anchor": [-1672, -56, -2144], "rotation": 3, "bounds": {"L": -1671, "R": -1645, "F": -2154, "B": -2134, "minY": -57, "maxY": -51}, "changes": 3967},
  {"kind": "family15", "id": "aw:architecture15:0:5", "name": "Wind reliquary cellar", "anchor": [-2248, -58, -2080], "rotation": 3, "bounds": {"L": -2247, "R": -2219, "F": -2093, "B": -2067, "minY": -59, "maxY": -53}, "changes": 5479},
  {"kind": "crypt", "id": "aw:architecture9:1:below", "name": "Root cistern", "anchor": [-949, -64, -484], "rotation": 1, "bounds": {"L": -964, "R": -950, "F": -494, "B": -474, "minY": -65, "maxY": -60}, "changes": 1890},
  {"kind": "family10", "id": "aw:architecture10:1:below", "name": "Buried root library", "anchor": [-2552, -60, -1512], "rotation": 2, "bounds": {"L": -2561, "R": -2543, "F": -1533, "B": -1513, "minY": -61, "maxY": -55}, "changes": 2793},
  {"kind": "family11", "id": "aw:architecture11:1:1", "name": "Elderwood Underground Hall", "anchor": [-2504, -60, -1512], "rotation": 2, "bounds": {"L": -2515, "R": -2493, "F": -1529, "B": -1513, "minY": -61, "maxY": -56}, "changes": 2346},
  {"kind": "family12", "id": "aw:architecture12:1:1", "name": "Sap reservoir", "anchor": [-2872, -65, -1184], "rotation": 1, "bounds": {"L": -2893, "R": -2873, "F": -1196, "B": -1172, "minY": -66, "maxY": -60}, "changes": 3675},
  {"kind": "family13a", "id": "aw:architecture13:1:2", "name": "Root sanctuary", "anchor": [-2872, -59, -1112], "rotation": 0, "bounds": {"L": -2883, "R": -2861, "F": -1111, "B": -1093, "minY": -60, "maxY": -54}, "changes": 3059},
  {"kind": "family13b", "id": "aw:architecture13:1:3", "name": "Elder aqueduct", "anchor": [-2357, -53, -2148], "rotation": 1, "bounds": {"L": -2380, "R": -2358, "F": -2161, "B": -2135, "minY": -54, "maxY": -47}, "changes": 4320},
  {"kind": "family14", "id": "aw:architecture14:1:3", "name": "Root memory vault", "anchor": [-2936, -55, -1432], "rotation": 0, "bounds": {"L": -2947, "R": -2925, "F": -1431, "B": -1403, "minY": -56, "maxY": -50}, "changes": 4669},
  {"kind": "family15", "id": "aw:architecture15:1:5", "name": "Buried sap sanctuary", "anchor": [-3896, -39, -2528], "rotation": 1, "bounds": {"L": -3927, "R": -3897, "F": -2542, "B": -2514, "minY": -40, "maxY": -34}, "changes": 6292},
  {"kind": "crypt", "id": "aw:architecture9:2:below", "name": "Mycelial vault", "anchor": [-1863, -59, -3428], "rotation": 3, "bounds": {"L": -1862, "R": -1846, "F": -3437, "B": -3419, "minY": -60, "maxY": -55}, "changes": 1938},
  {"kind": "family10", "id": "aw:architecture10:2:below", "name": "Spore cistern", "anchor": [-1607, -58, -3108], "rotation": 3, "bounds": {"L": -1606, "R": -1590, "F": -3119, "B": -3097, "minY": -59, "maxY": -53}, "changes": 2737},
  {"kind": "family11", "id": "aw:architecture11:2:1", "name": "Fungal-Expanse Underground Hall", "anchor": [-1607, -57, -3492], "rotation": 3, "bounds": {"L": -1606, "R": -1584, "F": -3502, "B": -3482, "minY": -58, "maxY": -53}, "changes": 2898},
  {"kind": "family12", "id": "aw:architecture12:2:1", "name": "Cap cellars", "anchor": [-1543, -36, -3492], "rotation": 3, "bounds": {"L": -1542, "R": -1516, "F": -3502, "B": -3482, "minY": -37, "maxY": -31}, "changes": 3969},
  {"kind": "family13a", "id": "aw:architecture13:2:2", "name": "Spore vault", "anchor": [-1991, -59, -3364], "rotation": 3, "bounds": {"L": -1990, "R": -1966, "F": -3376, "B": -3352, "minY": -60, "maxY": -54}, "changes": 4375},
  {"kind": "family13b", "id": "aw:architecture13:2:3", "name": "Fungal reservoir", "anchor": [-1671, -35, -3620], "rotation": 3, "bounds": {"L": -1670, "R": -1642, "F": -3634, "B": -3606, "minY": -36, "maxY": -29}, "changes": 6728},
  {"kind": "family14", "id": "aw:architecture14:2:3", "name": "Spore memory vault", "anchor": [-2055, -57, -3428], "rotation": 3, "bounds": {"L": -2054, "R": -2024, "F": -3440, "B": -3416, "minY": -58, "maxY": -52}, "changes": 5425},
  {"kind": "family15", "id": "aw:architecture15:2:5", "name": "Spore reliquary cellar", "anchor": [-2119, -37, -3428], "rotation": 3, "bounds": {"L": -2118, "R": -2086, "F": -3443, "B": -3413, "minY": -38, "maxY": -32}, "changes": 7161},
  {"kind": "crypt", "id": "aw:architecture9:3:below", "name": "Ash ossuary", "anchor": [1309, -41, 523], "rotation": 1, "bounds": {"L": 1290, "R": 1308, "F": 516, "B": 530, "minY": -42, "maxY": -37}, "changes": 1710},
  {"kind": "family10", "id": "aw:architecture10:3:below", "name": "Mourning crypt", "anchor": [1373, -51, 459], "rotation": 1, "bounds": {"L": 1354, "R": 1372, "F": 451, "B": 467, "minY": -52, "maxY": -46}, "changes": 2261},
  {"kind": "family11", "id": "aw:architecture11:3:1", "name": "Dreadmire Underground Hall", "anchor": [1245, -42, 651], "rotation": 1, "bounds": {"L": 1230, "R": 1244, "F": 642, "B": 660, "minY": -43, "maxY": -38}, "changes": 1710},
  {"kind": "family12", "id": "aw:architecture12:3:1", "name": "Veil ossuary", "anchor": [1117, -57, 571], "rotation": 3, "bounds": {"L": 1118, "R": 1142, "F": 560, "B": 582, "minY": -58, "maxY": -52}, "changes": 3673},
  {"kind": "family13a", "id": "aw:architecture13:3:2", "name": "Warden crypt", "anchor": [8, -38, 1440], "rotation": 1, "bounds": {"L": -15, "R": 7, "F": 1427, "B": 1453, "minY": -39, "maxY": -33}, "changes": 4346},
  {"kind": "crypt", "id": "aw:architecture9:4:below", "name": "Facet reliquary", "anchor": [-1208, -34, -1952], "rotation": 1, "bounds": {"L": -1221, "R": -1209, "F": -1963, "B": -1941, "minY": -35, "maxY": -30}, "changes": 1793},
  {"kind": "family10", "id": "aw:architecture10:4:below", "name": "Crystal echo chamber", "anchor": [-1080, -35, -2208], "rotation": 1, "bounds": {"L": -1103, "R": -1081, "F": -2219, "B": -2197, "minY": -36, "maxY": -30}, "changes": 3702},
  {"kind": "family11", "id": "aw:architecture11:4:1", "name": "Prismatic-Valley Underground Hall", "anchor": [-1096, -56, -2208], "rotation": 3, "bounds": {"L": -1095, "R": -1077, "F": -2221, "B": -2195, "minY": -57, "maxY": -52}, "changes": 3077},
  {"kind": "family12", "id": "aw:architecture12:4:1", "name": "Crystal cistern", "anchor": [-1032, -35, -2208], "rotation": 3, "bounds": {"L": -1031, "R": -1011, "F": -2222, "B": -2194, "minY": -36, "maxY": -30}, "changes": 4262},
  {"kind": "family13a", "id": "aw:architecture13:4:2", "name": "Prism vault", "anchor": [-1144, -36, -1824], "rotation": 1, "bounds": {"L": -1165, "R": -1145, "F": -1838, "B": -1810, "minY": -37, "maxY": -31}, "changes": 4262},
  {"kind": "family13b", "id": "aw:architecture13:4:3", "name": "Crystal archive", "anchor": [-968, -35, -2144], "rotation": 3, "bounds": {"L": -967, "R": -943, "F": -2160, "B": -2128, "minY": -36, "maxY": -29}, "changes": 6599},
  {"kind": "family14", "id": "aw:architecture14:4:3", "name": "Crystal reliquary", "anchor": [-968, -39, -2016], "rotation": 3, "bounds": {"L": -967, "R": -939, "F": -2030, "B": -2002, "minY": -40, "maxY": -34}, "changes": 5886},
  {"kind": "family15", "id": "aw:architecture15:4:5", "name": "Crystal reliquary cellar", "anchor": [-888, -60, -2272], "rotation": 1, "bounds": {"L": -919, "R": -889, "F": -2289, "B": -2255, "minY": -61, "maxY": -55}, "changes": 7595},
  {"kind": "crypt", "id": "aw:architecture9:5:below", "name": "Sandstone refuge", "anchor": [-477, -36, -2560], "rotation": 3, "bounds": {"L": -476, "R": -460, "F": -2570, "B": -2550, "minY": -37, "maxY": -32}, "changes": 2142},
  {"kind": "family10", "id": "aw:architecture10:5:below", "name": "Giants memorial vault", "anchor": [-477, -45, -2496], "rotation": 3, "bounds": {"L": -476, "R": -460, "F": -2509, "B": -2483, "minY": -46, "maxY": -40}, "changes": 3213},
  {"kind": "family11", "id": "aw:architecture11:5:1", "name": "Golden-Savannah Underground Hall", "anchor": [-413, -50, -2560], "rotation": 3, "bounds": {"L": -412, "R": -392, "F": -2572, "B": -2548, "minY": -51, "maxY": -46}, "changes": 3150},
  {"kind": "family12", "id": "aw:architecture12:5:1", "name": "Giant bone reliquary", "anchor": [-413, -54, -2496], "rotation": 3, "bounds": {"L": -412, "R": -390, "F": -2509, "B": -2483, "minY": -55, "maxY": -49}, "changes": 4347},
  {"kind": "family13a", "id": "aw:architecture13:5:2", "name": "Titan catacomb", "anchor": [-541, -57, -2624], "rotation": 3, "bounds": {"L": -540, "R": -522, "F": -2639, "B": -2609, "minY": -58, "maxY": -52}, "changes": 4123},
  {"kind": "family13b", "id": "aw:architecture13:5:3", "name": "Dune water vault", "anchor": [-541, -59, -2576], "rotation": 0, "bounds": {"L": -558, "R": -524, "F": -2575, "B": -2553, "minY": -60, "maxY": -53}, "changes": 5780},
  {"kind": "family14", "id": "aw:architecture14:5:3", "name": "Bone sanctuary", "anchor": [-477, -45, -2624], "rotation": 3, "bounds": {"L": -476, "R": -446, "F": -2639, "B": -2609, "minY": -46, "maxY": -40}, "changes": 6727},
  {"kind": "family15", "id": "aw:architecture15:5:5", "name": "Buried titan sanctuary", "anchor": [-413, -51, -2624], "rotation": 3, "bounds": {"L": -412, "R": -380, "F": -2642, "B": -2606, "minY": -52, "maxY": -46}, "changes": 8547},
  {"kind": "family13b", "id": "aw:architecture13:3:3", "name": "Drowned archive", "anchor": [1384, -70, 536], "rotation": 3, "bounds": {"L": 1389, "R": 1425, "F": 522, "B": 550, "minY": -71, "maxY": -65}, "changes": 5135, "approach": 16},
  {"kind": "family14", "id": "aw:architecture14:3:3", "name": "Shadow ossuary", "anchor": [1384, -63, 472], "rotation": 3, "bounds": {"L": 1389, "R": 1425, "F": 460, "B": 484, "minY": -64, "maxY": -59}, "changes": 3810, "approach": 16},
  {"kind": "family15", "id": "aw:architecture15:3:5", "name": "Buried veil sanctuary", "anchor": [1328, -56, 464], "rotation": 2, "bounds": {"L": 1313, "R": 1343, "F": 425, "B": 459, "minY": -57, "maxY": -52}, "changes": 5062, "approach": 12},
];
const voxel = (x, y, z) => x + ',' + y + ',' + z;
const chunk = (x, z) => x + ',' + z;
const atChunk = (x, z) => chunk(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));

function admittedOverlay(original, site) {
  if (site.approach !== undefined) {
    const plan = planAetherwildsUndergroundFootprint(original, site.anchor, site.kind, site.rotation, site.approach);
    return plan?.room.id === site.id ? plan : null;
  }
  const [diagnose, overlay] = originalPlacers.get(site.kind);
  const { plan } = diagnose(original, ...site.anchor, { experimental: true, kind: site.kind, rotation: site.rotation });
  if (plan?.roomIds.length !== 1 || plan.roomIds[0] !== site.id) return null;
  return { bounds: plan.bounds, changes: overlay(original, plan, { experimental: true }).changes };
}

export function createAetherwildsUndergroundCatalog(original, readPrevious) {
  const byChunk = new Map(), residents = new Map();
  for (const site of sites) {
    const { L, R, F, B } = site.bounds;
    for (let z = Math.floor(F / CHUNK_SIZE); z <= Math.floor(B / CHUNK_SIZE); z++) {
      for (let x = Math.floor(L / CHUNK_SIZE); x <= Math.floor(R / CHUNK_SIZE); x++) {
        const key = chunk(x, z), group = byChunk.get(key) ?? [];
        group.push(site);
        byChunk.set(key, group);
      }
    }
  }

  function getOverlay(site) {
    let cells = residents.get(site.id);
    if (cells) {
      residents.delete(site.id);
    } else {
      const plan = admittedOverlay(original, site);
      if (!plan || plan.changes.length !== site.changes ||
          !Object.keys(site.bounds).every(key => plan.bounds[key] === site.bounds[key])) return null;
      const { changes } = plan;
      cells = new Map();
      for (const { x, y, z, old, material } of changes) {
        if (readPrevious(x, y, z) !== old) return null;
        cells.set(voxel(x, y, z), material);
      }
    }
    residents.set(site.id, cells);
    if (residents.size > UNDERGROUND_RESIDENT_LIMIT) residents.delete(residents.keys().next().value);
    return cells;
  }

  function contains({ L, R, F, B, minY, maxY }, x, y, z) {
    return x >= L && x <= R && y >= minY && y <= maxY && z >= F && z <= B;
  }
  return Object.freeze({
    residentCount: () => residents.size,
    cell(x, y, z) {
      for (const site of byChunk.get(atChunk(x, z)) ?? []) {
        if (!contains(site.bounds, x, y, z)) continue;
        const material = getOverlay(site)?.get(voxel(x, y, z));
        if (material !== undefined) return material;
      }
    },
    nameAt({ x, feet, z, onGround }) {
      if (!onGround) return null;
      for (const site of byChunk.get(atChunk(x, z)) ?? []) {
        if (contains(site.bounds, x, feet, z) && getOverlay(site)) return site.name;
      }
      return null;
    },
  });
}
