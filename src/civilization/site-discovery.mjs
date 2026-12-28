import { WORLD_MAX_Y } from '../depth.mjs';
import { ENVIRONMENT_GROUND, isConnectedUnderworldGenerator, isWorldAscensionGenerator, WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR, WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR,
  WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, CHUNK_SIZE, collides, worldKey } from '../voxel.mjs';
import { isVerifiedOrdinaryHillOreBearing } from './terrain-preparation-protection.mjs';

export const civilizationBiomes = Object.freeze(['temperate', 'desert', 'snow', 'enchanted-forest', 'mountain']);

const spacing = 768;
const jitter = 96;
const mountainCenterOffsets = [[0, -120], [0, 120], [-120, 0], [120, 0],
  [-120, -120], [-120, 120], [120, -120], [120, 120], [0, 0]];
const forestClearingOffsets = [[0, -48], [-48, 0], [48, 0], [0, 48], [-48, -48], [48, -48], [-48, 48], [48, 48],
  [0, -96], [-96, 0], [96, 0], [0, 96]];
const nearbyForestClearingOffsets = [[0, -24], [-24, 0], [24, 0], [0, 24],
  [-24, -24], [24, -24], [-24, 24], [24, 24]];
const regionalDistrictOffsets = [[0, -120], [-120, 0], [120, 0], [0, 120], [-120, -120], [120, -120], [-120, 120], [120, 120]];
const siteLimits = {
  village: { radius: 16, relief: 6 },
  town: { radius: 30, relief: 7 },
  city: { radius: 48, relief: 8 }
};
const latestTerraces = new Set([WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR, WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR,
  WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR]);
const usesLatestTerraces = generator => latestTerraces.has(generator) || isConnectedUnderworldGenerator(generator);
const bearingMaterial = id => id !== BLOCK.AIR &&
  (isCandidateGeologyMaterial(id) || [262,263,264].includes(id) || mountainV8Material(id)?.terrain === true);

export function settlementRegionAt(x, z) {
  if (![x, z].every(Number.isFinite)) return null;
  const regionX = Math.floor(x / spacing), regionZ = Math.floor(z / spacing);
  if (Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000) return null;
  return { regionX, regionZ };
}

export function settlementRegionContains(regionX, regionZ, x, z) {
  return x >= regionX * spacing && x < (regionX + 1) * spacing &&
    z >= regionZ * spacing && z < (regionZ + 1) * spacing;
}

function siteRoll(seed, x, z, salt) {
  let n = (seed ^ Math.imul(x, 0x7feb352d) ^ Math.imul(z, 0x846ca68b) ^ salt) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

export function settlementClassAtRegion(seed, regionX, regionZ) {
  const roll = siteRoll(seed, regionX, regionZ, 71571) % 100;
  return roll < 7 ? 'city' : roll < 28 ? 'town' : 'village';
}

function primarySettlementCenter(seed, regionX, regionZ) {
  const offset = salt => siteRoll(seed, regionX, regionZ, salt) % (2 * jitter + 1) - jitter;
  return [regionX * spacing + spacing / 2 + offset(9553), regionZ * spacing + spacing / 2 + offset(21991)];
}

function mountainSettlementCenters(regionX, regionZ) {
  const centerX = regionX * spacing + spacing / 2, centerZ = regionZ * spacing + spacing / 2;
  return mountainCenterOffsets.map(([dx, dz]) => [centerX + dx, centerZ + dz]);
}

/** A biome-only prefilter for a survey that still runs the native terrain and precedence checks. */
export function mayHaveSettlementBiome(seed, regionX, regionZ, biome, includeMountainAlternates) {
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  return settlementBiomeAt(x, z, seed) === biome || biome === 'mountain' && includeMountainAlternates &&
    settlementClassAtRegion(seed, regionX, regionZ) !== 'village' &&
    mountainSettlementCenters(regionX, regionZ).some(([x, z]) => settlementBiomeAt(x, z, seed) === biome);
}

export function settlementBiomeAt(x, z, seed) {
  const name = v6BiomeAt(x, z, seed)?.name;
  return name === 'enchanted' ? 'enchanted-forest' : name ?? 'temperate';
}

export function settlementCellProtected(world, x, y, z, preparedTreeAir, preparedFootingCells) {
  const base = world.base ?? world;
  const at = [x, y, z];
  // Only the actual erased cells of a freshly verified detached whole-tree
  // operation may ignore their own zero-valued edit. All independent owners
  // and protections are still checked. Default gameplay reads are unchanged.
  const key=worldKey(x,y,z);
  const verifiedAir=preparedTreeAir?.has(key)===true && world.get(x,y,z)===BLOCK.AIR && base.edits.get(key)===BLOCK.AIR;
  const verifiedFill=preparedFootingCells?.has(key)===true && world.get(x,y,z)===BLOCK.STONE && base.edits.get(key)===BLOCK.STONE && base.naturalAndLandmarkBlock(x,y,z)===BLOCK.AIR;
  return (base.edits.has(key) && !verifiedAir && !verifiedFill) || base.naturalUnderworldCutAt(x, y, z) ||
    base.environmentCaves.get(x, y, z) !== undefined ||
    base.surfaceLandmarkReserved?.(x, y, z) ||
    (usesLatestTerraces(base.generationProfile?.generator) &&
      base.shatteredPeaksDiscoveryReserves(x, y, z)) ||
    Boolean(world.manual14Layer?.get?.(at) || world.pack3Runtime?.get?.(at) ||
      world.pack5Layer?.cell?.(at));
}

export function readSettlementBearingColumn(world, x, z, { beneathCanopy = false, preparedTreeAir, preparedFootingCells } = {}) {
  const base = world.base ?? world;
  const terrace = usesLatestTerraces(base.generationProfile?.generator)
    ? base.shatteredPeaksTerraceTopY(x, z) : undefined;
  // Y=0 is a valid exposed surface when Y=-1 is solid, dry and unprotected.
  for (let y = Math.max(WORLD_MAX_Y, terrace ?? WORLD_MAX_Y); y >= 0; y--) {
    const id = world.get(x, y, z);
    if (id === BLOCK.AIR) continue;
    // Woodland canopy is overhead cover, not supporting ground. The exact
    // player and structure collision checks still include all existing leaves.
    if (beneathCanopy && (id === ENVIRONMENT_GROUND.aetherLeaves || id === ENVIRONMENT_GROUND.moonLeaves) &&
        !settlementCellProtected(world, x, y, z)) continue;
    if (id === 76 && world.getPack2State?.(x, y, z)?.source)
      return { water: true };
    if (!(bearingMaterial(id) || id === BLOCK.ORE &&
        isVerifiedOrdinaryHillOreBearing(world,[x,y,z],{reservedAt:()=>false})) ||
        !(bearingMaterial(world.get(x, y - 1, z)) || world.get(x, y - 1, z) === BLOCK.ORE)) return null;
    for (let py = y - 2; py <= y + 2; py++) {
      if (settlementCellProtected(world, x, py, z, preparedTreeAir, preparedFootingCells)) return null;
    }
    if (!collides(world, x + .5, y + .99, z + .5) ||
        collides(world, x + .5, y + 1, z + .5)) return null;
    return { topY: y, id };
  }
  return null;
}

export function readSettlementPlotBearing(world, x, z, biome, preparedTreeAir, preparedFootingCells) {
  return readSettlementBearingColumn(world, x, z, { beneathCanopy: biome === 'enchanted-forest', preparedTreeAir, preparedFootingCells });
}

/** Retain the exact bearing observations shared by nearby attempts in one region. */
export function createRegionalBearingReader(world, regionX, regionZ, biome, read = readSettlementPlotBearing) {
  const revision = createMobSourceRevision(world);
  const startX = regionX * spacing, startZ = regionZ * spacing;
  const chunksAcross = spacing / CHUNK_SIZE;
  let pages = [], observedRevision;
  return () => {
    const current = revision();
    if (current !== observedRevision) {
      pages = [];
      observedRevision = current;
    }
    const attempt = pages;
    // The enclosing survey checks this source's revision before using its results.
    return (source, x, z, targetBiome) => {
      const dx = x - startX, dz = z - startZ;
      if (source !== world || targetBiome !== biome || !Number.isInteger(dx) || !Number.isInteger(dz) ||
          dx < 0 || dz < 0 || dx >= spacing || dz >= spacing) return read(source, x, z, targetBiome);
      const chunk = Math.floor(dz / CHUNK_SIZE) * chunksAcross + Math.floor(dx / CHUNK_SIZE);
      const column = (dz % CHUNK_SIZE) * CHUNK_SIZE + dx % CHUNK_SIZE;
      const page = attempt[chunk] ??= new Uint32Array(CHUNK_SIZE ** 2);
      const value = page[column];
      if (value === 1) return null;
      if (value === 2) return { water: true };
      if (value) return { topY: value >>> 16, id: value & 65535 };
      const bearing = read(source, x, z, targetBiome);
      if (!bearing) page[column] = 1;
      else if (bearing.water) page[column] = 2;
      else if (Number.isInteger(bearing.topY) && bearing.topY >= 0 && bearing.topY <= 65535 &&
          Number.isInteger(bearing.id) && bearing.id >= 0 && bearing.id <= 65535) page[column] = (bearing.topY << 16) | bearing.id;
      return bearing;
    };
  };
}

/** Read-only surface shortlist. Exact plot, road and ownership admission follow this survey. */
export function discoverSettlementSite(world, regionX, regionZ, onVillagePrimaryRefusal) {
  const base = world.base ?? world, { seed } = base;
  if (!isWorldAscensionGenerator(base.generationProfile?.generator) ||
      !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000) return null;

  const classification = settlementClassAtRegion(seed, regionX, regionZ);
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  return readSettlementSite(world, seed, regionX, regionZ, classification, x, z,
    classification === 'village' ? onVillagePrimaryRefusal : undefined);
}

/**
 * Read the stock primary only, without alternates or owner writes. Use this
 * on a short list in the same opened world; a descriptor is not a lot.
 */
export function inspectPrimarySettlementSite(world, regionX, regionZ) {
  const base = world.base ?? world, { seed } = base;
  if (!isWorldAscensionGenerator(base.generationProfile?.generator) ||
      !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000)
    return Object.freeze({ site: null, refusal: Object.freeze({ reason: 'invalid-discovery-scope' }) });
  const classification = settlementClassAtRegion(seed, regionX, regionZ);
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  let refusal = null;
  const site = readSettlementSite(world, seed, regionX, regionZ, classification, x, z, event => {
    refusal = Object.freeze({ ...event, classification, centerXZ: Object.freeze([x, z]) });
  });
  return Object.freeze({ site, refusal });
}

/** Exact biome-only primary prefilter (no world). Alternates are not scored. */
export function matchesPrimarySettlementBiome(seed, regionX, regionZ, biome) {
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000 || !civilizationBiomes.includes(biome)) return false;
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  const { radius } = siteLimits[settlementClassAtRegion(seed, regionX, regionZ)];
  if (settlementBiomeAt(x, z, seed) !== biome) return false;
  for (const [sx, sz] of settlementSamplePositions(x, z, radius))
    if (settlementBiomeAt(sx, sz, seed) !== biome) return false;
  return true;
}

/** Keep the primary center when it meets the terrain contract. */
export function discoverProceduralSettlementSite(world, regionX, regionZ, candidate = 0, onVillagePrimaryRefusal) {
  if (!Number.isSafeInteger(candidate) || candidate < 0) return null;
  for (const site of proceduralSettlementSites(world, regionX, regionZ, onVillagePrimaryRefusal)) {
    if (candidate-- === 0) return site;
  }
  return null;
}

export function* proceduralSettlementSites(world, regionX, regionZ, onVillagePrimaryRefusal) {
  const primary = discoverSettlementSite(world, regionX, regionZ, onVillagePrimaryRefusal);
  if (primary) yield primary;
  yield* forestVillageAlternates(world, regionX, regionZ, !primary);
  if (!primary) {
    const snow = readSnowVillageAlternate(world, regionX, regionZ);
    if (snow) {
      yield snow;
      return;
    }
    const mountain = readMountainAlternate(world, regionX, regionZ);
    if (mountain) {
      yield mountain;
      return;
    }
  }
  if (!primary || primary.classification !== 'village')
    yield* regionalDistrictAlternates(world, regionX, regionZ);
}

function* regionalDistrictAlternates(world, regionX, regionZ) {
  const base = world.base ?? world, { seed } = base;
  if (!isConnectedUnderworldGenerator(base.generationProfile?.generator) ||
      !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000) return;
  const classification = settlementClassAtRegion(seed, regionX, regionZ);
  if (classification === 'village') return;
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  const biome = settlementBiomeAt(x, z, seed);
  if (biome !== 'desert' && biome !== 'enchanted-forest') return;
  for (const [dx, dz] of regionalDistrictOffsets) {
    if (settlementBiomeAt(x + dx, z + dz, seed) !== biome) continue;
    const alternate = readSettlementSite(world, seed, regionX, regionZ, classification, x + dx, z + dz);
    if (alternate) yield alternate;
  }
}

function* forestVillageAlternates(world, regionX, regionZ, allowNearbyClearing) {
  const base = world.base ?? world, { seed } = base;
  if (!isConnectedUnderworldGenerator(base.generationProfile?.generator) ||
      !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000 ||
      settlementClassAtRegion(seed, regionX, regionZ) !== 'village') return;
  const [x, z] = primarySettlementCenter(seed, regionX, regionZ);
  if (settlementBiomeAt(x, z, seed) !== 'enchanted-forest') return;
  // Keep every existing candidate when this region already has a site.
  // Both offset rings and the village footprint stay within the seeded region.
  for (const offsets of [forestClearingOffsets, nearbyForestClearingOffsets]) {
    let found = false;
    for (const [dx, dz] of offsets) {
      if (settlementBiomeAt(x + dx, z + dz, seed) !== 'enchanted-forest') continue;
      const candidate = readSettlementSite(world, seed, regionX, regionZ, 'village', x + dx, z + dz);
      if (!candidate) continue;
      found = true;
      yield candidate;
    }
    if (found || !allowNearbyClearing) return;
  }
}

/** Check nearby mountain terrain when the original regional center was refused. */
export function surveyMountainSettlementAlternate(world, regionX, regionZ) {
  if (discoverSettlementSite(world, regionX, regionZ)) return null;
  return readMountainAlternate(world, regionX, regionZ);
}

// A refused ordinary Snow Village may try nearby centers, but the successful
// stock primary and every other biome/profile stay exactly unchanged. No water
// or biome crossing is accepted; actual full footprint and brush still decide.
function readSnowVillageAlternate(world, regionX, regionZ) {
  const base=world.base??world,{seed}=base;
  if(base.generationProfile?.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
     !Number.isSafeInteger(regionX)||!Number.isSafeInteger(regionZ)||
     Math.abs(regionX)>1000000||Math.abs(regionZ)>1000000||
     settlementClassAtRegion(seed,regionX,regionZ)!=='village'||
     settlementBiomeAt(...primarySettlementCenter(seed,regionX,regionZ),seed)!=='snow')return null;
  let best=null;
  for(const [x,z] of mountainSettlementCenters(regionX,regionZ)){
    if(settlementBiomeAt(x,z,seed)!=='snow')continue;
    const candidate=readSettlementSite(world,seed,regionX,regionZ,'village',x,z);
    if(!candidate||candidate.waterSamples!==0)continue;
    if(candidate.bearingSamples===25)return candidate;
    if(!best||candidate.bearingSamples>best.bearingSamples)best=candidate;
  }
  return best;
}
function readMountainAlternate(world, regionX, regionZ) {
  const base = world.base ?? world, { seed } = base;
  if (!isConnectedUnderworldGenerator(base.generationProfile?.generator) ||
      !Number.isSafeInteger(regionX) || !Number.isSafeInteger(regionZ) ||
      Math.abs(regionX) > 1000000 || Math.abs(regionZ) > 1000000) return null;
  const classification = settlementClassAtRegion(seed, regionX, regionZ);
  const village = classification === 'village';
  if (village) {
    // Preserve old profiles and the region's seeded biome. Only the current
    // ordinary v120 Mountain Village with a refused primary may use the
    // existing bounded same-region district centers. Never relabel a region.
    if (base.generationProfile?.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
        settlementBiomeAt(...primarySettlementCenter(seed, regionX, regionZ), seed) !== 'mountain') return null;
  }

  // A Mountain Town with no strict original descriptor may use a fully dry
  // bounded broader descriptor, exactly as the stock Village brush fallback.
  // Never relabel the primary biome or change any previously valid descriptor.
  const townFallback = classification === 'town' && base.generationProfile?.generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR &&
    settlementBiomeAt(...primarySettlementCenter(seed, regionX, regionZ), seed) === 'mountain';
  let reliefFallback = null;
  for (const [x, z] of mountainSettlementCenters(regionX, regionZ)) {
    if (settlementBiomeAt(x, z, seed) !== 'mountain') continue;
    const candidate = readSettlementSite(world, seed, regionX, regionZ, classification, x, z, undefined, village || townFallback);
    // Keep every previously valid primary and strict alternate unchanged.
    // On a previously refused v120 Mountain Village only, a fully dry broader
    // descriptor may be tried by the normal lot brush. The region-wide relief
    // is not the relief of a single local building pad. Never weaken plot,
    // footing, cut/fill, road, ownership or biome checks in the actual planner.
    if (!candidate || village && (candidate.bearingSamples !== 25 || candidate.waterSamples !== 0)) continue;
    const measured=candidate.maxY-candidate.minY;
    if (village && measured <= siteLimits.village.relief+2 || !village && (!townFallback || measured <= siteLimits.town.relief+2)) return candidate;
    // Existing strict Town descriptors keep their original 19-bearing rule. Only
    // the newly authorized fallback must be 25/25 dry and within a 17-block
    // regional relief envelope. Exact lot/road/ownership checks remain unchanged.
    if(townFallback && (candidate.bearingSamples!==25 || candidate.waterSamples!==0 || measured>17))continue;
    if (!reliefFallback || candidate.maxY-candidate.minY < reliefFallback.maxY-reliefFallback.minY) reliefFallback=candidate;
  }
  return reliefFallback;
}

function notifyPrimaryRefusal(observe, seed, regionX, regionZ, biome, reason, evidence) {
  try {
    observe(Object.freeze({ site: 'civ:surface-v1:' + [seed, regionX, regionZ].join(':'),
      biome, reason, ...evidence }));
  } catch {
    // Diagnostics must not block normal return or alternate selection.
  }
}

function* settlementSamplePositions(x, z, radius) {
  const offsets = [-radius, -radius / 2, 0, radius / 2, radius];
  for (const dz of offsets) for (const dx of offsets) yield [x + dx, z + dz];
}

function readSettlementSite(world, seed, regionX, regionZ, classification, x, z, observe, allowReliefFallback=false) {
  const { radius, relief } = siteLimits[classification];
  const biome = settlementBiomeAt(x, z, seed);
  const positions = [];
  for (const [sx, sz] of settlementSamplePositions(x, z, radius)) {
    const sampledBiome = settlementBiomeAt(sx, sz, seed);
    if (sampledBiome !== biome) {
      if (observe) notifyPrimaryRefusal(observe, seed, regionX, regionZ, biome, 'biome-mismatch',
        { x: sx, z: sz, expectedBiome: biome, actualBiome: sampledBiome });
      return null;
    }
    positions.push([sx, sz]);
  }

  const center = readSettlementBearingColumn(world, x, z);
  if (!center || center.water) {
    if (observe) notifyPrimaryRefusal(observe, seed, regionX, regionZ, biome,
      center ? 'center-water' : 'center-bearing-missing', { x, z });
    return null;
  }
  const samples = [];
  for (const [sx, sz] of positions) {
    const column = sx === x && sz === z ? center : readSettlementBearingColumn(world, sx, sz);
    if (column) samples.push(column);
  }
  const bearing = samples.filter(column => !column.water);
  const minimumBearingSamples = 19;
  if (bearing.length < minimumBearingSamples) {
    if (observe) notifyPrimaryRefusal(observe, seed, regionX, regionZ, biome, 'insufficient-dry-bearing',
      { bearingSamples: bearing.length, minimumBearingSamples });
    return null;
  }
  const top = bearing.map(column => column.topY);
  const minY = Math.min(...top), maxY = Math.max(...top);
  const maximumRelief = relief + (biome === 'mountain' ? 2 : 0);
  if (maxY - minY > maximumRelief && !allowReliefFallback) {
    if (observe) notifyPrimaryRefusal(observe, seed, regionX, regionZ, biome, 'excess-relief',
      { minY, maxY, maximumRelief });
    return null;
  }

  return Object.freeze({
    id: 'civ:surface-v1:' + [seed, regionX, regionZ].join(':'),
    classification, biome, center: Object.freeze([x, center.topY + 1, z]),
    radius, minY, maxY, bearingSamples: bearing.length,
    surfaceMaterials: Object.freeze([...new Set(bearing.map(column => column.id))].sort((a, b) => a - b)),
    waterSamples: samples.length - bearing.length
  });
}

