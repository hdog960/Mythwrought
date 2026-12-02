// A read-only proof wrapper for the released generator. The region and cave
// source choices are explicit so they can be shared by Node and the loopback game.
export function openCompositionSurfaces(current, terrainHeight, {
  sands, frost, frostProfile, ponds, wilds, wildsProfile, peaks
}, { includeFixedPond = true } = {}) {
  const { seed } = current;
  function historicalSurface(module) {
    return new module.FourRegionWorld(seed, module.fourRegionProfile(seed, module.M8_MOUNTAIN_GENERATOR));
  }
  const Desert = sands.createRestoredDesertResearchWorld(current.constructor, terrainHeight);
  const snow = new frost.FrostboundSixRegionsCandidate(seed);
  const pond = includeFixedPond ? ponds.surveyMirrorfrostPond(snow, 142, 322) : null;
  if (includeFixedPond && pond?.ice.length !== 57) throw Error('Mirrorfrost composition witness changed');
  const frozen = pond ? ponds.openMirrorfrostPondWitness(snow, pond) : snow;
  const mountain = new peaks.ShatteredPeaksStrataWorld(seed);
  return { pond, frozen, surfaceSources: {
    desert: { candidate: new Desert(seed, current.generationProfile), original: current },
    snow: { candidate: frozen, original: historicalSurface(frostProfile) },
    enchanted: { candidate: new wilds.WildsFamilyResearchWorld(seed), original: historicalSurface(wildsProfile) },
    mountain: { candidate: mountain, original: { get: (...point) => mountain.originalNatural(...point) } }
  } };
}

export function openCompositionReader({
  current, surfaceSources, pond, frozen, cuts, v6BiomeAt, worldKey, legacyCeiling, air, features
}) {
  const conflicts = new Set();
  const featureCells = new Map(features?.cells ?? []), featureOwners = new Set(features?.upperOwners ?? []);
  const entranceOpenings = new Set(features?.entranceOpenings ?? []);
  // The owning biome depends only on this world's seed and column. Keep the
  // lookup bounded independently of world travel, and still read each voxel.
  const columns = new Map(), maxColumns = 4096;
  function surfaceAt(x, z) {
    const column = x + ',' + z;
    if (columns.has(column)) return columns.get(column);
    const source = surfaceSources[v6BiomeAt(x, z, current.seed)?.name];
    if (columns.size === maxColumns) columns.delete(columns.keys().next().value);
    columns.set(column, source);
    return source;
  }
  function read(x, y, z) {
    const value = current.get(x, y, z), key = worldKey(x, y, z);
    if (current.edits.has(key)) return value;
    if (featureCells.has(key)) return featureCells.get(key);
    if ((y < 0 || entranceOpenings.size && y <= legacyCeiling) && cuts.has(key)) return air;
    if (y < 0) return value;
    if (y > legacyCeiling && value !== air) return value;
    if (current.environmentCaves.get(x, y, z) !== undefined) return value;
    const source = surfaceAt(x, z);
    if (!source) return value;
    const candidate = source.candidate.get(x, y, z);
    if (candidate === value) return value;
    if (source.original.get(x, y, z) !== value) {
      conflicts.add(key);
      return value;
    }
    return candidate;
  }
  const pondCells = new Set(pond?.water.map(point => worldKey(...point)));
  const upperSources = Object.values(surfaceSources).map(source => source.candidate)
    .filter(source => typeof source.upperNaturalOccupied === 'function');
  const fixture = Object.create(current, {
    get: { value: read },
    naturalAndLandmarkBlock: { value: read },
    upperNaturalOccupied: { value: key => featureOwners.has(key) || current.upperNaturalOccupied(key) ||
      upperSources.some(source => source.upperNaturalOccupied(key)) },
    ...(features?.surfaceApproachVistas ? {
      surfaceApproachUpperOccupied: { value: key => featureOwners.has(key) }
    } : {}),
    ...(features?.strictCaveResidency ? { strictCaveResidency: { value: true } } : {}),
    ...(entranceOpenings.size ? { surfaceEntranceNearby: { value(x, z) {
      return hasEntranceOpening(entranceOpenings, x, z);
    } } } : {}),
    upperNaturalRevision: { value: current.upperNaturalRevision },
    upperSourceProfile: { value: current.upperSourceProfile },
    upperSupportedCells: { value: (...point) => current.upperSupportedCells(...point) },
    environmentWaterState: { value(x, y, z) {
      if (pondCells.has(worldKey(x, y, z)) && read(x, y, z) === 76) return frozen.environmentWaterState(x, y, z);
      return current.environmentWaterState(x, y, z);
    } },
    environmentOasisWaterEntries: { value(cx, cz) {
      const original = current.environmentOasisWaterEntries(cx, cz);
      if (!pond) return original;
      return [...original, ...frozen.environmentOasisWaterEntries(cx, cz)
        .filter(([key]) => pondCells.has(key) && read(...key.split(',').map(Number)) === 76)];
    } },
    set: { value() { throw Error('World Ascension source fixture is read-only'); } },
    save: { value() { throw Error('World Ascension source fixture has no durable world profile'); } }
  });
  return { fixture, conflicts };
}

function hasEntranceOpening(openings, x, z) {
  const floorX = Math.floor(x), floorZ = Math.floor(z);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (openings.has(`${floorX + dx},${floorZ + dz}`)) return true;
  }
  return false;
}
