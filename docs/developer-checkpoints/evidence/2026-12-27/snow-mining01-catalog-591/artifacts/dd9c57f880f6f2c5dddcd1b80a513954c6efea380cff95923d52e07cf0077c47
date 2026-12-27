// MANUAL M1: canonical, editable four-region world baseline for explicitly NEW profiles.
// Not loaded by production src/main.mjs until the separately reviewed M2 integration.
// Legacy VoxelWorld remains unchanged. Schema-1 edit deltas keep their original shape.
import {VoxelWorld,BLOCK,baseBlock,chunkCoord,terrainHeight,worldKey,replayWithNaturalMemo} from '../voxel.mjs';
import {LEGACY_WORLD_MIN_Y,WORLD_MAX_Y,WORLD_MIN_Y} from '../depth.mjs';
import {PHYSICAL_MAX_Y,UPPER_SECTION_COUNT,runtimeMeshKey,runtimeSectionForY} from '../world-height.mjs';
import {isBiome130BlockId} from '../biome130-registry.mjs';
import {surfaceBiomeFreshColumn,surfaceBiomeAt} from '../surface-regions/regions.mjs';
import {m3DesertFreshColumn,M3_XERIC_IDS} from './desert-m3.mjs';
import {m4ThreeRegionFreshColumn,M4_REGION_NAMES} from './three-regions-m4.mjs';
import {m5V5MountainFreshColumn} from './mountain-pass-v5.mjs';
import {v6BiomeAt} from './v6-balanced-biomes.mjs';
import {environmentalTreesForChunk,keepLegacyGroveTree,naturalTreeTouchesDesert,planEnvironmentalColumn} from './environment-v7.mjs';
import {createSnowS17SitePlanner,snowS17ColumnPlan} from './snowy-s17-fresh-source.mjs';
import {EnchantedSiteBiomeCache} from './enchanted-tree-site-biome-cache.mjs';
import {OASIS_WATER,nearOasisSite,oasisSites,planOasis} from './environment-oasis.mjs';
import {M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR,VEILREACH_GENERATOR,
  VEILREACH_V1_GENERATOR,WORLD_ASCENSION_GENERATOR,WORLD_ASCENSION_PEAKS_GENERATOR,WORLD_ASCENSION_SANDS_GENERATOR,WORLD_ASCENSION_WILDS_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR,
  WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR,WORLD_ASCENSION_OASIS_GENERATOR,WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR,WORLD_ASCENSION_LOST_TEMPLE_GENERATOR,
  WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR,WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR,WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR,
  WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR,WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR,WORLD_ASCENSION_WILDS_STARFALL_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR,WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR,WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR,WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR,WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR,ENVIRONMENT_GROUND,
  WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR,WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR,WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR,
  WORLD_ASCENSION_ECHOING_HALL_GENERATOR,WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR,
  WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR,WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR,WORLD_ASCENSION_WORLDSCAR_GENERATOR,
  WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR,WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR,WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,WORLD_ASCENSION_DEEP_STAIR_GENERATOR,WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR,
  WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR,WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,
  WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR,WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR,WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR,
  WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  WORLD_ASCENSION_GENERATED_SPORE_GENERATOR,WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR,WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR,WORLD_ASCENSION_NEEDLEWALK_GENERATOR,
  WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR,
  WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR,WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR,
   WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR,WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR, WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR,
  WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR,
  WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR,WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR,WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR,
  WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR,WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR,WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR,
  WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,frontierSpillwayForGenerator,frontierSpillwayGenerators,
  isAetherwildsGatewayGenerator,isConnectedUnderworldGenerator,isExtendedDungeonGenerator,isFullUnderworldGenerator,isGeneratedDungeonGenerator,isGeneratedGatewayGenerator,
  isWorldAscensionGenerator,isVeilreachGenerator,isSurveyedFrontierGenerator,usesMountainV8Terrain,
  isEnvironmentGenerator as originalEnvironmentGenerator} from '../environment-ground.mjs';
import {createAscensionColumnReader} from '../world-ascension/surface-columns.mjs';
import {createAscensionAetherwildsGateway,NATURAL_FRONTIER_GATEWAY} from '../world-ascension/aetherwilds-gateway.mjs';
import {extendedDungeonRegions,hasRotatedDungeonRegion,initialAscensionEntrance,nearbyAscensionEntrance,middleAscensionEntrance}
  from '../world-ascension/underworld-entrance.mjs';
import {createInitialMirrorfrostPond} from '../world-ascension/mirrorfrost-pond.mjs';
import {createAscensionPeaksDiscoveries} from '../world-ascension/peaks-cathedral-source.mjs';
import {createAscensionPeaks,createPeaksBaselineReader} from '../world-ascension/shattered-peaks-source.mjs';
import {createAscensionDryBasins} from '../world-ascension/dry-basin.mjs';
import {createAscensionDesertDiscoveries} from '../world-ascension/desert-discoveries.mjs';
import {createAscensionLostOases} from '../world-ascension/lost-oasis.mjs';
import {createAscensionSandstoneArches} from '../world-ascension/sandstone-arch.mjs';
import {createAscensionWildsLandmarks} from '../world-ascension/wilds-landmarks.mjs';
import {createAscensionWildsCanopies} from '../world-ascension/wilds-canopies.mjs';
import {createAscensionWildsMonuments} from '../world-ascension/wilds-monument-source.mjs';
import {createFrostboundForest} from '../world-ascension/frostbound-surface-forest.mjs';
import {createAscensionFrostboundLandmarks} from '../world-ascension/frostbound-landmarks.mjs';
import {createAscensionFrostboundGroundDetails} from '../world-ascension/frostbound-ground-details.mjs';
import {M8_MOUNTAIN_GENERATOR,planMountainV8RegisteredTerrain} from './mountain-v8-runtime-terrain.mjs';
import {mountainV8ConifersForChunk,MOUNTAIN_V8_PINE} from './mountain-v8-runtime-conifers.mjs';
import {MOUNTAIN_V8_MATERIAL as M,isMountainV8Material,mountainV8Material} from './mountain-v8-materials.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {mountainV8TileRoot} from './mountain-v8-source-adapter.mjs';
import {MOUNTAIN_V8_PLANT_PATTERNS} from './mountain-v8-vegetation-cells.mjs';
import {LIVE_DISTRICT_SIZE} from '../live-voxel-world.mjs';
import {createVeilreachSource} from '../veilreach/source.mjs';
import {openCelestialFrontierSource} from '../veilreach-expansion/source.mjs';
import {openSurveyedCelestialFrontierSource} from '../veilreach-expansion/surveyed-source.mjs';
import {openMountedGleamstepLensSource,openMountedNeedlewalkVaultSource,openNeedlewatchRelaySource} from '../veilreach-expansion/needlewatch-source.mjs';
import {planFrontierSpillway} from '../veilreach-expansion/frontier-watercourses.mjs';
import {openFrontierArchipelago,openFrontierLandform} from '../veilreach-expansion/frontier-archipelago.mjs';
import {mountArchipelagoStructure} from '../veilreach-expansion/frontier-archipelago-structures.mjs';
import {structureForWorldGenerator,structureWorldGenerators,WINDFOLD_FRAME_GENERATOR} from '../veilreach-expansion/frontier-structure-catalog.mjs';
import {frontierScenarioForGenerator} from '../veilreach-expansion/frontier-scenario-profiles.mjs';
import {landformForWorldGenerator,landformWorldGenerators} from '../veilreach-expansion/frontier-landform-catalog.mjs';
import {archipelagoForWorldGenerator,archipelagoWorldGenerators} from '../veilreach-expansion/frontier-archipelago-catalog.mjs';
import {expeditionForGenerator,frontierDungeonForGenerator,frontierDungeonGenerators} from '../veilreach-expansion/frontier-dungeon-catalog.mjs';
import {mountArchipelagoDungeon} from '../veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {frontierCavernForGenerator,frontierCavernGenerators} from '../veilreach-expansion/frontier-cavern-catalog.mjs';
import {archipelagoBotanyForGenerator,archipelagoBotanyGenerators,WINDFOLD_NEEDLEWALK_GENERATOR} from '../veilreach-expansion/frontier-botany-catalog.mjs';
import {archipelagoForestForGenerator,archipelagoForestGenerators,WINDFOLD_FOREST_RENEWAL_GENERATOR} from '../veilreach-expansion/frontier-forest-catalog.mjs';
import {mountArchipelagoForest} from '../veilreach-expansion/frontier-archipelago-trees.mjs';
import {frontierTrees,planFrontierTreeRenewal} from '../veilreach-expansion/frontier-trees.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';
import {mountFrontierCavern} from '../veilreach-expansion/frontier-caverns.mjs';
import {mountArchipelagoBotany,mountArchipelagoGroundcover,mountWindcutLanterncaps} from '../veilreach-expansion/mounted-groundcover.mjs';
import {combinedEnvironmentCaves} from '../manual-caves/opt-in-runtime.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {planGeneratedDungeonSite} from '../forgotten-depths/generated-site-admission.mjs';

// NEVER change a legacy generation profile's physical natural baseline.
// M4 created worlds use v4; existing M3 (v3) Desert and M2 (v2) profiles
// are explicitly supported as-is, without automatic upgrades on open/save.
// Experimental v5 is opt-in via an EXPLICIT generated-world profile only.
// The default new-world action and all historical saves stay on accepted v4.
export {M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR,M8_MOUNTAIN_GENERATOR};
export const isEnvironmentGenerator=generator=>originalEnvironmentGenerator(generator)||usesMountainV8Terrain(generator);
// Reuse only the successful survey of the same immutable native entrance.
// A detached load reconstructs it normally. Authored terrain is surveyed independently.
const generatedDungeonSites = new WeakMap();
const admittedRandomWorlds = new WeakMap();
// World creation uses the native entrance planner. Unknown failures are not
// retryable and the admission check does not write to storage.
class IncompleteUnderworldRouteError extends Error {
  constructor(){super('No complete generated Underworld route is available for this seed');}
}
class MissingNativeDungeonSiteError extends Error {
  constructor(){super('No verified native Forgotten Depths site is available for this seed');}
}
class MissingNativeGatewayError extends Error {
  constructor(){super('No verified native Aetherwilds gateway is available for this seed');}
}
class MissingSurveyedFrontierError extends Error {
  constructor(){super('No complete surveyed Celestial Frontier approach is available for this seed');}
}
export function isGeneratedDungeonAdmissionRefusal(error){
  return error instanceof IncompleteUnderworldRouteError||error instanceof MissingNativeDungeonSiteError;
}
function mayUseRotatedDungeon(seedGenerator,{allowRotatedStairFallback=false,allowSurveyedFrontierFallback=false}={}){
  return allowRotatedStairFallback&&(seedGenerator===WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR||
    allowSurveyedFrontierFallback&&seedGenerator===WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR);
}
export function openAdmittedFourRegionWorld(seed,generator,{
  allowRotatedStairFallback=false,allowSurveyedFrontierFallback=false,
}={},admission){
  const prepared=admittedRandomWorlds.get(admission);
  if(prepared&&admission.seed===seed&&admission.generator===generator&&
     prepared.allowRotatedStairFallback===allowRotatedStairFallback&&
     prepared.allowSurveyedFrontierFallback===allowSurveyedFrontierFallback){
    admittedRandomWorlds.delete(admission);
    return prepared.world;
  }
  try{
    return new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  }catch(error){
    const surveyedFallback=allowSurveyedFrontierFallback&&generator===WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
    if(allowSurveyedFrontierFallback&&generator===WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR&&
       error instanceof MissingSurveyedFrontierError)
      return openAdmittedFourRegionWorld(seed,WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR);
    if(allowSurveyedFrontierFallback&&seed===NATURAL_FRONTIER_GATEWAY.seed&&
       generator===WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR&&
       (error instanceof MissingNativeGatewayError||error instanceof MissingSurveyedFrontierError||isGeneratedDungeonAdmissionRefusal(error)))
      return openAdmittedFourRegionWorld(seed,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,{
        allowSurveyedFrontierFallback,allowRotatedStairFallback,
      });
    if(surveyedFallback&&error instanceof MissingSurveyedFrontierError)
      return openAdmittedFourRegionWorld(seed,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,{allowRotatedStairFallback});
    if(!mayUseRotatedDungeon(generator,{allowRotatedStairFallback,allowSurveyedFrontierFallback})||
       !isGeneratedDungeonAdmissionRefusal(error))throw error;
    return new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR));
  }
}
function inspectCombinedRandomSeed(seed,generator,options){
  try{
    if(isExtendedDungeonGenerator(generator)&&!extendedDungeonRegions(seed).length){
      const canSearch=generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||mayUseRotatedDungeon(generator,options);
      if(!canSearch||!hasRotatedDungeonRegion(seed))return null;
    }
    combinedEnvironmentCaves(seed);
    return {world:isFullUnderworldGenerator(generator)?openAdmittedFourRegionWorld(seed,generator,options):null};
  }
  catch(error){
    if(isCombinedSeedAdmissionRefusal(error))return null;
    throw error;
  }
}

export function canAdmitCombinedRandomSeed(seed,generator,options){
  return Boolean(inspectCombinedRandomSeed(seed,generator,options));
}

/** Retain the exact generated candidate through the existing New World confirmation. */
export function surveyCombinedRandomSeed(seed,generator,options={}){
  const result=inspectCombinedRandomSeed(seed,generator,options);
  if(!result)return null;
  const admission=Object.freeze({seed,generator});
  if(result.world){
    const {allowRotatedStairFallback=false,allowSurveyedFrontierFallback=false}=options;
    admittedRandomWorlds.set(admission,{world:result.world,allowRotatedStairFallback,allowSurveyedFrontierFallback});
  }
  return admission;
}

export function isCombinedSeedAdmissionRefusal(error){
  if(isGeneratedDungeonAdmissionRefusal(error)||
    error instanceof MissingNativeGatewayError||error instanceof MissingSurveyedFrontierError)return true;
  if(error instanceof Error&&error.message.startsWith('New cave surface entrances not safe: ')){
    const failures=JSON.parse(error.message.slice('New cave surface entrances not safe: '.length));
    if(Array.isArray(failures)&&failures.length>0&&failures.every(f=>
      typeof f.name==='string'&&Array.isArray(f.attempts)&&f.attempts.length===4&&
      f.attempts.every(reason=>['HEIGHT_LIMIT','WORLD_BOUNDS','OTHER_ENTRANCE_COLLISION',
        'AUTHORED_SOURCE_COLLISION','PLAYER_EDIT_PROTECTION','PROTECTED_EXISTING_LANDMARK',
        'INTERNAL_PORTAL_CONFLICT','NO_SUPPORTED_SURFACE_MOUTH'].includes(reason))))return true;
  }
  // The existing spiral planner also refuses a seed when its verified
  // surface collar conflicts with an entrance support or authored source.
  // Recognize only that structured topology refusal; never ignore a
  // storage failure, malformed report or unexpected exception.
  const prefix='Historical deep spiral surface seam is unsafe: ';
  if(error instanceof Error&&error.message.startsWith(prefix)){
    const conflicts=JSON.parse(error.message.slice(prefix.length));
    if(Array.isArray(conflicts)&&conflicts.length>0&&conflicts.length<=3&&conflicts.every(c=>
      typeof c.k==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(c.k)&&
      ((c.reason==='SURFACE_PORTAL_SUPPORT_COLLISION'||c.reason==='OTHER_CAVE_SOURCE_OVERLAP')&&Number.isInteger(c.existing)||
       c.reason==='EXISTING_LIVE_CAVE_OR_LANDMARK'&&Number.isInteger(c.id))))return true;
  }
  // The original East Gallery can exhaust all candidate sites due to
  // seed-specific protected natural landmarks. Do not relax its planner.
  const eastPrefix='Historical East Gallery has no safe new-world site: ';
  if(error instanceof Error&&error.message.startsWith(eastPrefix)){
    const sites=JSON.parse(error.message.slice(eastPrefix.length));
    if(Array.isArray(sites)&&sites.length===3&&sites.every(s=>
      s&&s.origin&&['x','z','length','width'].every(k=>Number.isInteger(s.origin[k]))&&
      Array.isArray(s.errors)&&s.errors.length>0&&
      s.errors.every(e=>['EXISTING_SOURCE_LANDMARK_OR_PLAYER_EDIT_CONFLICT',
        'COMPOSED_EAST_PATH_PHYSICALLY_BLOCKED'].includes(e))&&
      Number.isInteger(s.conflictCount)&&s.conflictCount>=0&&
      Array.isArray(s.examples)&&s.examples.length<=3&&
      s.examples.every(c=>c&&c.reason==='PREEXISTING_LIVE_CAVE_OR_LANDMARK'&&
        typeof c.key==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(c.key)&&
        Number.isInteger(c.original)&&Number.isInteger(c.id))&&
      Array.isArray(s.badWalk)&&s.badWalk.length<=3&&
      s.badWalk.every(c=>c&&['x','z','feet'].every(k=>Number.isFinite(c[k]))&&
        ['supported','headroom','body'].every(k=>typeof c[k]==='boolean'))&&
      (s.examples.length>0||s.badWalk.length>0)))return true;
  }
  return false;
}
const environmentalProfile=isEnvironmentGenerator;
export const M6_BALANCED_GENERATOR='mythwrought-five-surface-regions-v6';
export const M5_EXPERIMENTAL_GENERATOR='mythwrought-four-surface-regions-v5';
export const FOUR_REGION_GENERATOR='mythwrought-four-surface-regions-v4';
export const M3_FOUR_REGION_GENERATOR='mythwrought-four-surface-regions-v3';
export const M2_FOUR_REGION_GENERATOR='mythwrought-four-surface-regions-v2';
const ACCEPTED_GENERATORS=new Set([
  ...archipelagoWorldGenerators,
  ...frontierDungeonGenerators,
  ...frontierCavernGenerators,
  ...landformWorldGenerators,
  ...structureWorldGenerators,
  ...archipelagoForestGenerators,
  ...archipelagoBotanyGenerators,
  WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR,
  WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR,WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,
  WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR,WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR,WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR,
  WORLD_ASCENSION_GENERATED_SPORE_GENERATOR,WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR,WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR,WORLD_ASCENSION_NEEDLEWALK_GENERATOR,
  WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR,
  WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR,WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR,
   WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR,WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR, WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR,
  WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR,
  WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR,WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR,WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR,
  WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR,WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR,WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR,
  ...frontierSpillwayGenerators,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,WORLD_ASCENSION_DEEP_STAIR_GENERATOR,WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR,
  WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR,
  WORLD_ASCENSION_WORLDSCAR_GENERATOR,
  WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR,
  WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR,
  WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR,
  WORLD_ASCENSION_ECHOING_HALL_GENERATOR,
  WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR,WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR,
  WORLD_ASCENSION_WILDS_STARFALL_GENERATOR,WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR,WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR,
  WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR,WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR,WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR,WORLD_ASCENSION_LOST_TEMPLE_GENERATOR,
  WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR,WORLD_ASCENSION_OASIS_GENERATOR,WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GENERATOR,WORLD_ASCENSION_WILDS_GENERATOR,WORLD_ASCENSION_SANDS_GENERATOR,WORLD_ASCENSION_PEAKS_GENERATOR,WORLD_ASCENSION_GENERATOR,VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR,M8_MOUNTAIN_GENERATOR,SNOW_P1_GENERATOR,ENCHANTED_P2_GENERATOR,M7_ENVIRONMENT_GENERATOR,M6_BALANCED_GENERATOR,M5_EXPERIMENTAL_GENERATOR,FOUR_REGION_GENERATOR,
  M3_FOUR_REGION_GENERATOR,M2_FOUR_REGION_GENERATOR
]);
const MAX_EDIT_ROWS=300000;
const MAX_COLUMNS=1024;
export function fourRegionProfile(seed,generator=FOUR_REGION_GENERATOR){
  if(!Number.isInteger(seed)||seed!==(seed|0))throw Error('Invalid biome profile seed');
  if(!ACCEPTED_GENERATORS.has(generator))throw Error('Unknown biome generator');
  return Object.freeze({kind:'mythwrought-generation-profile',version:1,
    generator,seed});
}
export function validateFourRegionProfile(input,seed){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.kind!=='mythwrought-generation-profile'||
     !ACCEPTED_GENERATORS.has(input.generator)||!Number.isInteger(input.seed)||
     input.seed!==(input.seed|0)||(seed!==undefined&&seed!==input.seed))
    throw Error('Unsupported or mismatched biome generation profile');
  const keys=Object.keys(input).sort().join(',');
  const base=fourRegionProfile(input.seed,input.generator);
  if(input.version===1&&keys==='generator,kind,seed,version')return base;
  const pin=input.settlementEarthworks;
  if(input.version!==2||keys!=='generator,kind,seed,settlementEarthworks,version'||
     input.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||pin?.version!==1||
     Object.keys(pin).sort().join(',')!=='sha256,site,version'||
     typeof pin.site!=='string'||!new RegExp('^civ:surface-v1:'+input.seed+':-?\\d+:-?\\d+$').test(pin.site)||
     typeof pin.sha256!=='string'||!/^[a-f0-9]{64}$/.test(pin.sha256))
    throw Error('Unsupported or mismatched biome generation profile');
  return Object.freeze({...base,version:2,settlementEarthworks:Object.freeze({version:1,site:pin.site,sha256:pin.sha256})});
}

/** A real VoxelWorld subclass: super.get/set/save use this canonical natural
 * baseline, NOT a read-only mesh view. Changing a generated shelf creates
 * a normal schema-1 edit. Rebuilding a column never hides that edit.
 * All four biomes are deterministic; only bounded column plans are cached.
 */
export class FourRegionWorld extends VoxelWorld{
  #authoredTerrain;
  #snowGeologyBounds;
  #frostboundStockRead=false;
  #stockSnowTreeChunks;
  #groveSourceProbe;
  #upperSource;
  #forestHarvests=new Map();
  #forestHarvestWitnesses=new WeakSet();
  #forestRenewals=new Map();
  #frontierSpillway;
  #frontierWaterSections;
  #ascensionEntrance;
  #ascensionNearbyEntrance;
  #ascensionMiddleEntrance;
  #generatedDungeonSite;
  #mirrorfrostPond;
  #ascensionPeaks;
  #peaksRaw;
  #dryBasins;
  #sandstoneArches;
  #lostOases;
  #desertDiscoveries;
  #wildsLandmarks;
  #wildsUncommonLandmarks;
  #wildsObservatories;
  #wildsStarfallAltars;
  #wildsCanopies;
  #frostboundLandmarks;
  #frostboundForest;
  #peaksDiscoveries;
  #frostboundDetails;
  #aetherwildsGateway;
  constructor(seed,profile=fourRegionProfile(seed),{maxCachedColumns=MAX_COLUMNS,experimentalEnchantedTrees=false,authoredTerrain}={}){
    super(seed);
    const identity=validateFourRegionProfile(profile,seed);
    if(authoredTerrain!==undefined&&(!authoredTerrain||!Object.isFrozen(authoredTerrain)||authoredTerrain.seed!==identity.seed||
       authoredTerrain.generator!==identity.generator||typeof authoredTerrain.get!=='function'))
      throw Error('Authored terrain does not match the world profile');
    const pin=identity.settlementEarthworks;
    if(pin&&(authoredTerrain?.kind!=='settlement-earthworks-preview'||typeof authoredTerrain.planBytes!=='string'||
       authoredTerrain.sites?.[0]?.site!==pin.site||authoredTerrain.sites[0].sha256!==pin.sha256))
      throw Error('World requires its saved settlement earthworks plan');
    this.#authoredTerrain=authoredTerrain;
    Object.defineProperty(this,'profile',{value:identity,enumerable:true});
    const ascension=isWorldAscensionGenerator(identity.generator);
    if(identity.generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR)this.#upperSource=openCelestialFrontierSource(seed,{rushes:true});
    else if(identity.generator===WORLD_ASCENSION_GLEAMSTEP_GENERATOR)this.#upperSource=openCelestialFrontierSource(seed,{gleamstep:true});
    else if(identity.generator===WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR)this.#upperSource=openCelestialFrontierSource(seed);
    else if(isVeilreachGenerator(identity.generator))this.#upperSource=createVeilreachSource(seed,ascension?VEILREACH_GENERATOR:identity.generator);
    if(!Number.isInteger(maxCachedColumns)||maxCachedColumns<1||
       maxCachedColumns>4096)throw Error('Invalid biome column budget');
    if(typeof experimentalEnchantedTrees!=='boolean'||
       experimentalEnchantedTrees&&this.profile.generator!==M7_ENVIRONMENT_GENERATOR)
      throw Error('Enchanted tree prototype requires explicit M7 opt-in');
    // Immutable per-world selection prevents a live cache/profile mismatch.
    Object.defineProperty(this,'experimentalEnchantedTrees',{value:experimentalEnchantedTrees,enumerable:true});
    Object.defineProperty(this,'enchantedTreesEnabled',{value:experimentalEnchantedTrees||this.profile.generator===ENCHANTED_P2_GENERATOR||usesMountainV8Terrain(this.profile.generator)||this.profile.generator===SNOW_P1_GENERATOR,enumerable:true});
    // Creator rule #492: unpublished Mountain V8 is the combined successor.
    // The shipped standalone Snow profile remains immutable for existing saves.
    if(this.profile.generator===SNOW_P1_GENERATOR||usesMountainV8Terrain(this.profile.generator)){
      const raw=(x,y,z)=>VoxelWorld.prototype.naturalAndLandmarkBlock.call(this,x,y,z);
      const cave=(x,y,z)=>this.environmentCaves.get(x,y,z);
      this._snowSource=Object.freeze({raw,cave,site:createSnowS17SitePlanner(seed,raw,cave)});
      this._snowNeedleChunks=new Map();
    }
    this.maxCachedColumns=maxCachedColumns;
    this._biomeColumns=new Map();
    if(usesMountainV8Terrain(this.profile.generator))this._mountainV8ConiferChunks=new Map();
    if(environmentalProfile(this.profile.generator)){
      this.environmentCaves=combinedEnvironmentCaves(seed);
      this._environmentGroveMasks=new Map();
      this._environmentTreeChunks=new Map();
      if(this.enchantedTreesEnabled)this._environmentCandidateSiteBiomes=new EnchantedSiteBiomeCache();
      this._environmentOases=new Map();
    }
    if(ascension){
      this._columnPlan=createAscensionColumnReader(this,terrainHeight);
      this.#ascensionEntrance=initialAscensionEntrance(this,this._snowSource.raw);
      this.#mirrorfrostPond=createInitialMirrorfrostPond(this,(x,y,z)=>this.#originalTerrain(x,y,z));
      // Sparse reads only during native entrance discovery, before any save edits.
      let entranceProbes=identity.generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR&&
        authoredTerrain===undefined&&new.target===FourRegionWorld?new Map():null;
      if(identity.generator!==WORLD_ASCENSION_GENERATOR){
        this.#peaksRaw=createPeaksBaselineReader((x,y,z)=>super.naturalAndLandmarkBlock(x,y,z));
        this.#ascensionPeaks=createAscensionPeaks(this,(x,y,z)=>
          this.#mirrorfrostPond.get(x,y,z)??this.#originalTerrain(x,y,z),
          this.#upperSource,this.#ascensionEntrance,this.#peaksRaw,()=>entranceProbes);
      }
      const aetherwildsGateway=isAetherwildsGatewayGenerator(identity.generator);
      const lowestUnderworld=aetherwildsGateway||identity.generator===WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
      const deepUnderworld=lowestUnderworld||identity.generator===WORLD_ASCENSION_DEEP_STAIR_GENERATOR;
      const middleUnderworld=deepUnderworld||identity.generator===WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR;
      const nearbyUnderworld=middleUnderworld||identity.generator===WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR;
      const finalPeaks=nearbyUnderworld||identity.generator===WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR;
      const worldscar=finalPeaks||identity.generator===WORLD_ASCENSION_WORLDSCAR_GENERATOR;
      const sleepingColossus=worldscar||identity.generator===WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR;
      const peaksVaultRidge=sleepingColossus||identity.generator===WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR;
      const peaksSanctuaries=peaksVaultRidge||identity.generator===WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR;
      const echoingHall=peaksSanctuaries||identity.generator===WORLD_ASCENSION_ECHOING_HALL_GENERATOR;
      const glassCathedral=echoingHall||identity.generator===WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR;
      const frostboundTallForest=glassCathedral||identity.generator===WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR;
      const frostboundForest=frostboundTallForest||identity.generator===WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR;
      const frostboundGrove=frostboundForest||identity.generator===WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR||
        identity.generator===WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR||
        identity.generator===WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR||
        identity.generator===WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR;
      const frostboundTempleGlacier=frostboundGrove||identity.generator===WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR;
      const frostboundCathedral=frostboundTempleGlacier||identity.generator===WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR;
      const frostboundTomb=frostboundCathedral||identity.generator===WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR;
      const frostboundLabyrinth=frostboundTomb||identity.generator===WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR;
      const frostboundRelics=frostboundLabyrinth||identity.generator===WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR;
      const frostboundPasses=frostboundRelics||identity.generator===WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR;
      const brokenCrown=frostboundPasses||identity.generator===WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR;
      const starfall=brokenCrown||identity.generator===WORLD_ASCENSION_WILDS_STARFALL_GENERATOR;
      const observatories=starfall||identity.generator===WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR;
      const uncommon=observatories||identity.generator===WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR;
      const canopies=uncommon||identity.generator===WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR;
      const monuments=canopies||identity.generator===WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR;
      const celestial=monuments||identity.generator===WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR;
      const lostTemple=celestial||identity.generator===WORLD_ASCENSION_LOST_TEMPLE_GENERATOR;
      const desertDiscoveries=lostTemple||identity.generator===WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR;
      const lostOases=desertDiscoveries||identity.generator===WORLD_ASCENSION_OASIS_GENERATOR;
      const sandstoneArches=lostOases||identity.generator===WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR;
      const frostboundAtlas=sandstoneArches||identity.generator===WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR;
      const frostboundDetails=frostboundAtlas||identity.generator===WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR;
      const frostbound=frostboundDetails||identity.generator===WORLD_ASCENSION_FROSTBOUND_GENERATOR;
      const wilds=frostbound||identity.generator===WORLD_ASCENSION_WILDS_GENERATOR;
      if(wilds||identity.generator===WORLD_ASCENSION_SANDS_GENERATOR){
        this.#dryBasins=createAscensionDryBasins(this,(x,y,z)=>this.#surfaceWithoutBasin(x,y,z),
          (x,y,z)=>this.naturalUnderworldCutAt(x,y,z));
      }
      if(sandstoneArches){
        this.#sandstoneArches=createAscensionSandstoneArches(this,(x,y,z)=>this.#surfaceWithoutBasin(x,y,z),
          (x,y,z)=>this.naturalUnderworldCutAt(x,y,z));
      }
      if(lostOases){
        this.#lostOases=createAscensionLostOases(this,(x,y,z)=>this.#withoutLostOases(x,y,z),
          (x,y,z)=>this.naturalUnderworldCutAt(x,y,z));
      }
      if(desertDiscoveries){
        this.#desertDiscoveries=createAscensionDesertDiscoveries(this,(x,y,z)=>this.#withoutDesertDiscoveries(x,y,z),
          (x,y,z)=>this.naturalUnderworldCutAt(x,y,z),
          {includeLostTemple:lostTemple,includeCelestial:celestial,includeMonuments:monuments});
      }
      if(wilds)
        this.#wildsLandmarks=createAscensionWildsLandmarks(this,(x,y,z)=>this.#withoutWildsLandmarks(x,y,z),{protectApproaches:canopies});
      if(frostbound){
        const earlier=(x,y,z)=>this.#wildsLandmarks.get(x,y,z)??this.#withoutWildsLandmarks(x,y,z);
        const withLandmarks=(x,y,z)=>this.#frostboundLandmarks.get(x,y,z)??earlier(x,y,z);
        if(frostboundDetails)this.#frostboundDetails=createAscensionFrostboundGroundDetails(this,withLandmarks);
        this.#frostboundLandmarks=createAscensionFrostboundLandmarks(this,earlier,{
          readExpansion:frostboundAtlas?(x,y,z)=>this.#frostboundDetails(x,y,z)??withLandmarks(x,y,z):null,
          readBrokenCrown:brokenCrown?(x,y,z)=>this.#withoutBrokenCrown(x,y,z):null,
          readPasses:frostboundPasses?(x,y,z)=>this.#withoutFrostboundPasses(x,y,z):null,
          readRelics:frostboundRelics?(x,y,z)=>this.#withoutFrostboundRelics(x,y,z):null,
          readLabyrinthAndSpire:frostboundLabyrinth?(x,y,z)=>this.#withoutLabyrinthAndSpire(x,y,z):null,
          readTombAndLeviathan:frostboundTomb?(x,y,z)=>this.#withoutTombAndLeviathan(x,y,z):null,
          readFortressAndCathedral:frostboundCathedral?(x,y,z)=>this.#withoutFortressAndCathedral(x,y,z):null,
          readTempleAndGlacier:frostboundTempleGlacier?(x,y,z)=>this.#withoutTempleAndGlacier(x,y,z):null,
          readGrove:frostboundGrove?(x,y,z)=>this.#withoutFrostfatherGrove(x,y,z):null,
        });
      }
      if(glassCathedral)this.#peaksDiscoveries=createAscensionPeaksDiscoveries(this,this.#ascensionPeaks,
        (x,y,z)=>this.#withoutPeaksDiscoveries(x,y,z),{includeEchoingHall:echoingHall,includeCrownAndSanctuary:peaksSanctuaries,
          includeVaultAndRidge:peaksVaultRidge,includeSleepingColossus:sleepingColossus,includeWorldscar:worldscar,includeFinalPeaks:finalPeaks});
      if(frostboundForest)this.#frostboundForest=createFrostboundForest(this,
        (x,y,z)=>this.#readFrostboundStockGround(x,y,z),{includeUpper:frostboundTallForest});
      if(canopies)this.#wildsCanopies=createAscensionWildsCanopies(this,(x,y,z)=>this.#withoutWildsCanopies(x,y,z),
        (x,y,z)=>this.naturalUnderworldCutAt(x,y,z)||this.environmentCaves.get(x,y,z)!==undefined||
          this.#wildsLandmarks.reserves(x,y,z));
      if(uncommon)this.#wildsUncommonLandmarks=createAscensionWildsLandmarks(this,(x,y,z)=>this.#withoutUncommonWilds(x,y,z),
        {uncommon:true,protectApproaches:observatories,reservedAt:(x,y,z)=>this.#wildsLandmarks.reserves(x,y,z)});
      if(observatories){
        const reserved=(x,y,z)=>this.#wildsLandmarks.reserves(x,y,z)||this.#wildsUncommonLandmarks.reserves(x,y,z);
        this.#wildsObservatories=createAscensionWildsMonuments(this,(x,y,z)=>this.#withoutObservatories(x,y,z),reserved,
          {id:12,sourceVersion:WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR});
        if(starfall)this.#wildsStarfallAltars=createAscensionWildsMonuments(this,(x,y,z)=>this.#withoutStarfallAltars(x,y,z),
          (x,y,z)=>reserved(x,y,z)||this.#wildsObservatories.reserves(x,y,z),
          {id:15,sourceVersion:WORLD_ASCENSION_WILDS_STARFALL_GENERATOR});
      }
      this.naturalDepthOpening=(x,z)=>this.#ascensionEntrance?.opensAt(x,z)||
        this.#ascensionNearbyEntrance?.opensAt(x,z)||
        this.#ascensionMiddleEntrance?.opensAt(x,z)||
        this.environmentCaves.get(x,LEGACY_WORLD_MIN_Y,z)===BLOCK.AIR&&
        this.environmentCaves.get(x,LEGACY_WORLD_MIN_Y-1,z)===BLOCK.AIR;
      if(nearbyUnderworld)this.#ascensionNearbyEntrance=nearbyAscensionEntrance(this,this._snowSource.raw);
      const requireGallery=isFullUnderworldGenerator(identity.generator);
      const northGallery=isConnectedUnderworldGenerator(identity.generator);
      const lowestGallery=northGallery||identity.generator===WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR;
      if(middleUnderworld)this.#ascensionMiddleEntrance=middleAscensionEntrance(
        this,this._snowSource.raw,[this.#ascensionEntrance,this.#ascensionNearbyEntrance].filter(Boolean),
        {includeDeep:deepUnderworld,includeLowest:lowestUnderworld,includeGallery:lowestGallery,
          includeNorthGallery:northGallery,requireGallery,memoizeSurvey:!!entranceProbes});
      entranceProbes=null;
      if(requireGallery&&!this.#ascensionMiddleEntrance)
        throw new IncompleteUnderworldRouteError();
      if(aetherwildsGateway)this.#aetherwildsGateway=createAscensionAetherwildsGateway(
        this,(x,y,z)=>this.naturalAndLandmarkBlock(x,y,z),
        {includeRelicSite:lowestGallery||identity.generator===WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR});
      if(isGeneratedGatewayGenerator(identity.generator)&&!this.#aetherwildsGateway)
        throw new MissingNativeGatewayError();
      if(isGeneratedDungeonGenerator(identity.generator)){
        const entrance=this.#ascensionMiddleEntrance;
        const reusable=authoredTerrain===undefined&&new.target===FourRegionWorld;
        this.#generatedDungeonSite=(reusable?generatedDungeonSites.get(entrance):null)??
          planGeneratedDungeonSite(new Pack2LiveWorld(this),{extended:isExtendedDungeonGenerator(identity.generator),
            reuseObstructions:identity.generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR});
        if(!this.#generatedDungeonSite)throw new MissingNativeDungeonSiteError();
        if(reusable)generatedDungeonSites.set(entrance,this.#generatedDungeonSite);
      }
      if(isSurveyedFrontierGenerator(identity.generator)){
        // Survey the original terrain before replacing the V2 upper source.
        const natural=Object.freeze({
          get:(x,y,z)=>this.naturalAndLandmarkBlock(x,y,z),
          getPack2State:(x,y,z)=>this.environmentWaterState(x,y,z)
        });
        const cavern=identity.generator===WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR;
        const windfold=cavern||identity.generator===WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR;
        const groundcover=identity.generator===WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR||
          identity.generator===WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR;
        const lattice=groundcover||identity.generator===WORLD_ASCENSION_LATTICE_SOUND_GENERATOR;
        const spillway=frontierSpillwayForGenerator(identity.generator);
        const tube=identity.generator===WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR||
          identity.generator===WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR;
        const cloudwell=tube||identity.generator===WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR;
        const obsidian=identity.generator===WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR;
        const harbors=identity.generator===WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR;
        const forest=archipelagoForestForGenerator(identity.generator);
        const structure=structureForWorldGenerator(identity.generator);
        const scenario=frontierScenarioForGenerator(identity.generator);
        const botany=identity.generator===WINDFOLD_FRAME_GENERATOR?structure.layout:
          expeditionForGenerator(identity.generator)?.layout??archipelagoBotanyForGenerator(identity.generator)??
          (scenario?.gathering?scenario.layout:null);
        const frontierCavern=frontierCavernForGenerator(identity.generator);
        const frontierDungeon=frontierDungeonForGenerator(identity.generator);
        const archipelago=frontierDungeon?.layout??frontierCavern?.layout??structure?.layout??botany??forest??archipelagoForWorldGenerator(identity.generator)??spillway?.layout??
          (harbors?'twin-harbors':obsidian?'obsidian-steps':windfold?'windfold-chain':lattice?'lattice-sound':cloudwell?'cloudwell-ring':null);
        const landform=landformForWorldGenerator(identity.generator);
        const lens=landform!==null||archipelago!==null||identity.generator===WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR;
        const vault=identity.generator===WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR;
        const botanicalVault=identity.generator===WINDFOLD_NEEDLEWALK_GENERATOR;
        const relay=vault||lens||identity.generator===WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR;
        const needlewalk=relay||identity.generator===WORLD_ASCENSION_NEEDLEWALK_GENERATOR;
        const lanterncaps=identity.generator===WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR;
        const windcutHollow=lanterncaps||needlewalk||identity.generator===WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR;
        const surveyed=openSurveyedCelestialFrontierSource(seed,natural,
          {allowSite:site=>this.#clearsPeakTiles(site,windcutHollow),windcutHollow,needlewalk});
        if(!surveyed.gate||!surveyed.ravine||needlewalk&&!surveyed.needlewalk)throw new MissingSurveyedFrontierError();
        this.#upperSource=relay?openNeedlewatchRelaySource(surveyed):lanterncaps?
          mountWindcutLanterncaps(surveyed,(x,y,z)=>this.get(x,y,z)):surveyed;
        if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        if(vault){
          this.#upperSource=openMountedNeedlewalkVaultSource(this.#upperSource);
          if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        }
        if(lens){
          this.#upperSource=openMountedGleamstepLensSource(this.#upperSource);
          if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        }
        if(landform){
          this.#upperSource=openFrontierLandform(this.#upperSource,natural,landform.id,site=>this.#clearsPeakTiles(site,true));
          if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        }
        if(archipelago){
          this.#upperSource=openFrontierArchipelago(this.#upperSource,natural,archipelago,site=>this.#clearsPeakTiles(site,true));
          if(this.#upperSource&&structure)this.#upperSource=mountArchipelagoStructure(this.#upperSource,structure.id);
          if(this.#upperSource&&(frontierCavern||cavern||tube||obsidian||harbors)){
            const cave=frontierCavern?.id??(harbors?'harbors-underquay':obsidian?'steps-fault':tube?'cloudwell-tube':'lee-root-gallery');
            this.#upperSource=mountFrontierCavern(this.#upperSource,cave);
          }
          if(this.#upperSource&&forest)this.#upperSource=mountArchipelagoForest(this.#upperSource);
          if(this.#upperSource&&botany)this.#upperSource=mountArchipelagoBotany(this.#upperSource,(x,y,z)=>this.get(x,y,z));
          if(this.#upperSource&&frontierDungeon)this.#upperSource=mountArchipelagoDungeon(this.#upperSource,frontierDungeon.id);
          if(this.#upperSource&&groundcover)this.#upperSource=mountArchipelagoGroundcover(this.#upperSource,(x,y,z)=>this.get(x,y,z));
          if(this.#upperSource&&spillway){
            this.#frontierSpillway=planFrontierSpillway(this.#upperSource,'veilreach:watercourse:'+spillway.course);
            if(!this.#frontierSpillway)throw new MissingSurveyedFrontierError();
            this.#frontierWaterSections=new Set([this.#frontierSpillway.feed,...this.#frontierSpillway.drop]
              .map(([x,y,z])=>runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y))));
          }
          if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        }
        if(botanicalVault){
          this.#upperSource=openMountedNeedlewalkVaultSource(this.#upperSource,{preserveTerrain:true});
          if(!this.#upperSource)throw new MissingSurveyedFrontierError();
        }
      }
    }
  }
  #clearsPeakTiles({x,z,radius},protectLandmarks){
    for(let cx=chunkCoord(x-radius);cx<=chunkCoord(x+radius);cx++){
      for(let cz=chunkCoord(z-radius);cz<=chunkCoord(z+radius);cz++){
        for(let section=1;section<=UPPER_SECTION_COUNT;section++){
          const key=runtimeMeshKey(cx,cz,section);
          if(protectLandmarks?this.surfaceApproachUpperOccupied(key):this.#ascensionPeaks.occupied(key))return false;
        }
      }
    }
    return true;
  }
  _columnPlan(x,z){
    const key=x+','+z;
    if(this._biomeColumns.has(key))return this._biomeColumns.get(key);
    let lookup;
    if(environmentalProfile(this.profile.generator)){
      const region=v6BiomeAt(x,z,this.seed);
      if(usesMountainV8Terrain(this.profile.generator)&&region?.name==='mountain'&&region.weight>=.82){
        const raw=this.#peaksRaw??((a,b,c)=>super.naturalAndLandmarkBlock(a,b,c));
        lookup=planMountainV8RegisteredTerrain(x,z,this.seed,raw,(a,b,c)=>
          this.environmentCaves.get(a,b,c)!==undefined||raw(a,b,c)!==baseBlock(a,b,c,this.seed),
          ()=>planEnvironmentalColumn(x,z,this.seed,(a,b,c)=>this._environmentBaseline(a,b,c),region,{experimentalEnchantedTrees:this.enchantedTreesEnabled}));
      }
      lookup=lookup??this._oasisNear(x,z,0,region)?.columns.get(key)??
        planEnvironmentalColumn(x,z,this.seed,(a,b,c)=>this._environmentBaseline(a,b,c),region,
          {experimentalEnchantedTrees:this.enchantedTreesEnabled});
    }else lookup=this._existingBiomeColumn(x,z);
    if(this._snowSource)lookup=snowS17ColumnPlan(lookup,x,z,this.seed,this._snowSource.raw,this._snowSource.cave);
    this._biomeColumns.set(key,lookup);
    if(this._biomeColumns.size>this.maxCachedColumns)
      this._biomeColumns.delete(this._biomeColumns.keys().next().value);
    return lookup;
  }
  _oasisNear(x,z,padding=0,region=v6BiomeAt(x,z,this.seed)){
    if(!this._environmentOases||region?.name!=='desert')return null;
    const sites=oasisSites(region.center,this.seed);
    if(!nearOasisSite(sites,x,z,padding))return null;
    const key=region.center.join(',');
    if(!this._environmentOases.has(key)){
      this._environmentOases.set(key,planOasis(sites,this.seed,(a,b,c)=>this._environmentBaseline(a,b,c)));
      if(this._environmentOases.size>32)this._environmentOases.delete(this._environmentOases.keys().next().value);
    }
    return this._environmentOases.get(key);
  }
  environmentOasisWaterEntries(cx,cz){
    if(!this._environmentOases)return [];
    const site=this._oasisNear(cx*16+8,cz*16+8,8);
    const desert=(site?.water??[]).filter(([x,,z,key])=>chunkCoord(x)===cx&&chunkCoord(z)===cz&&
      !this.edits.has(key)).map(([,,,key])=>[key,OASIS_WATER]);
    const temple=this.#frostboundLandmarks?.templeWaterEntries?.(cx,cz)??[];
    return [...desert,...(this.#mirrorfrostPond?.waterEntries(cx,cz)??[]),...temple.filter(([key])=>!this.edits.has(key))];
  }
  environmentWaterState(x,y,z){
    const pond=this.#mirrorfrostPond?.waterState(x,y,z);
    if(pond)return pond;
    const temple=this.#frostboundLandmarks?.templeWaterState?.(x,y,z);
    if(temple&&!this.edits.has(worldKey(x,y,z)))return temple;
    if(!this._environmentOases||y<2||y>13)return null;
    const cell=this._oasisNear(x,z)?.columns.get(x+','+z);
    return cell?.get(y)===OASIS_WATER.id&&!this.edits.has(worldKey(x,y,z))?OASIS_WATER:null;
  }
  environmentOasisShore(cx,cz){
    if(!this._environmentOases)return [];
    const site=this._oasisNear(cx*16+8,cz*16+8,8);
    return (site?.shore??[]).filter(([x,z])=>chunkCoord(x)===cx&&chunkCoord(z)===cz);
  }
  _existingBiomeColumn(x,z){
    // The authoritative non-profile baseline includes existing seeded
    // landmarks/districts and caves, so the proposal cannot bury their AIR,
    // replace their blocks or silently lift their geometry.
    const isV6=this.profile.generator===M6_BALANCED_GENERATOR;
    const biomeAt=isV6?v6BiomeAt:surfaceBiomeAt;
    const opts={
      enabled:true,profileIsFresh:true,
      readBaseline:(a,b,c)=>super.naturalAndLandmarkBlock(a,b,c),
      hasEdit:()=>false,isProtected:()=>false,biomeAt
    };
    const region=biomeAt(x,z,this.seed);
    const isV5=this.profile.generator===M5_EXPERIMENTAL_GENERATOR;
    const newOrM3=isV6||isV5||this.profile.generator===FOUR_REGION_GENERATOR||
      this.profile.generator===M3_FOUR_REGION_GENERATOR;
    const isM3Desert=newOrM3&&region?.name==='desert';
    const isM4Interior=(isV6||isV5||this.profile.generator===FOUR_REGION_GENERATOR)&&
      M4_REGION_NAMES.includes(region?.name);
    const plan=isM3Desert?m3DesertFreshColumn(x,z,this.seed,opts):
      isM4Interior?(isV5&&region.name==='mountain'?
        m5V5MountainFreshColumn(x,z,this.seed,opts):
        m4ThreeRegionFreshColumn(x,z,this.seed,opts)):
        surfaceBiomeFreshColumn(x,z,this.seed,opts);
    // M2 GPU and support correction: preserve every source-authored visible
    // Mountain top, while filling *concealed raised interiors* with real
    // full-cube stone instead of thousands of partial cliffstone surfaces.
    // This is canonical physical terrain (mineable, saved and collidable),
    // not hidden/painted shader geometry or a raised per-chunk GPU limit.
    // Scope only the new mountain shelf ABOVE the untouched legacy top;
    // leave top/one subsoil layer and all unraised existing cells source-exact.
    // The generator identity is deliberately v2 to prevent loading an older
    // v1-profile world with different natural baselines.
    return new Map(plan?.writes?.map(p=>[
      p.y,
      plan.name==='mountain'&&p.y>plan.oldTop&&p.y<plan.top-1?
        BLOCK.STONE:p.to
    ])??[]);
  }
  _environmentBaseline(x,y,z,block=super.naturalAndLandmarkBlock(x,y,z)){
    const cave=this.environmentCaves.get(x,y,z);
    return cave??this.#environmentTreeBaseline(x,y,z,block);
  }
  #environmentTreeBaseline(x,y,z,block){
    // Suppress only naturally seeded WOOD/LEAVES from grove trees and authored
    // tree-shaped landmarks that would cross Desert. Non-tree landmarks, caves
    // and player edits retain their independent readers and precedence.
    if(block!==BLOCK.WOOD&&block!==BLOCK.LEAVES)return block;
    const districtKey=Math.floor(x/LIVE_DISTRICT_SIZE)+','+Math.floor(z/LIVE_DISTRICT_SIZE);
    let hidden=this._environmentGroveMasks.get(districtKey);
    if(!hidden){
      hidden=new Set();
      const district=this.liveDistrictCache.get(districtKey);
      for(const tree of district?.trees??[]){
        if(keepLegacyGroveTree(this.seed,tree))continue;
        for(const [tx,ty,tz] of tree.cells)hidden.add(worldKey(tx,ty,tz));
      }
      // Rare seeded tree landmarks use the same no-Desert footprint policy.
      // Do not suppress courts, rotundas, caves, or player-authored structures.
      for(const tree of [district?.twinwood,district?.canopyGate,
        district?.archwood,district?.fallenGiant]){
        if(!tree?.cells||!naturalTreeTouchesDesert(this.seed,tree.cells,tree.origin))continue;
        for(const [tx,ty,tz] of tree.cells)hidden.add(worldKey(tx,ty,tz));
      }
      this._environmentGroveMasks.set(districtKey,hidden);
      if(this._environmentGroveMasks.size>48)
        this._environmentGroveMasks.delete(this._environmentGroveMasks.keys().next().value);
    }
    return hidden.has(worldKey(x,y,z))?BLOCK.AIR:block;
  }
  _environmentTreeAt(x,y,z){
    const cx=chunkCoord(x),cz=chunkCoord(z),key=cx+','+cz;
    let cells=this._environmentTreeChunks.get(key);
    if(!cells){
      const needles=this._snowSource?new Set():null;
      cells=this.#readEnvironmentTreeChunk(cx,cz,needles,this.#authoredTerrain?.acceptSnowS17Candidate??null);
      this._environmentTreeChunks.set(key,cells);
      if(needles)this._snowNeedleChunks.set(key,needles);
      if(this._environmentTreeChunks.size>64){
        const first=this._environmentTreeChunks.keys().next().value;
        this._environmentTreeChunks.delete(first);
        this._snowNeedleChunks?.delete(first);
      }
    }
    return cells.get(worldKey(x,y,z))??BLOCK.AIR;
  }
  #readEnvironmentTreeChunk(cx,cz,needles,acceptSnowS17Candidate,onMountainConifer){
    return environmentalTreesForChunk(cx,cz,this.seed,
      (a,c)=>this._columnPlan(a,c),
      (a,b,c)=>this._columnPlan(a,c).get(b)??this._environmentBaseline(a,b,c),
      {experimentalEnchantedTrees:this.enchantedTreesEnabled,
        candidateSiteBiomeCache:this._environmentCandidateSiteBiomes??null,
        ...(onMountainConifer&&{onMountainConifer}),
        ...(this._snowSource?{snowTreeAtSite:this._snowSource.site,snowNeedles:needles,acceptSnowS17Candidate}:{})});
  }
  #freshSnowSurvey(){
    if(this.profile.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||this.profile.version!==1||
       this.#authoredTerrain||this.#snowGeologyBounds||this.edits.size||this.rotations.size)
      throw Error('Snow source survey requires untouched native v120 terrain');
  }
  withSnowSettlementGeology(bounds,read){
    this.#freshSnowSurvey();
    const {minX,maxX,minZ,maxZ}=bounds;
    if(![minX,maxX,minZ,maxZ].every(Number.isSafeInteger)||maxX<=minX||maxZ<=minZ||
       maxX-minX>160||maxZ-minZ>160||typeof read!=='function')throw Error('Unbounded Snow geology survey');
    this.#snowGeologyBounds={minX,maxX,minZ,maxZ};
    try{
      const result=read();
      if(typeof result?.then==='function')throw Error('Snow geology survey must finish synchronously');
      return result;
    }finally{this.#snowGeologyBounds=undefined;}
  }
  #snowGeologyAt(x,z){
    const survey=this.#snowGeologyBounds;
    return !this.#frostboundStockRead&&survey&&x>=survey.minX&&x<survey.maxX&&z>=survey.minZ&&z<survey.maxZ;
  }
  #stockSnowTreeAt(x,y,z){
    const cx=chunkCoord(x),cz=chunkCoord(z),key=cx+','+cz;
    const chunks=this.#stockSnowTreeChunks??=new Map();
    let cells=chunks.get(key);
    if(!cells){
      cells=this.#readEnvironmentTreeChunk(cx,cz,new Set(),null);
      if(chunks.size===64)chunks.delete(chunks.keys().next().value);
      chunks.set(key,cells);
    }
    return cells.get(worldKey(x,y,z))??BLOCK.AIR;
  }
  inspectWholeSnowS17Candidates(cx,cz,visit){
    this.#freshSnowSurvey();
    if(![cx,cz].every(Number.isSafeInteger)||typeof visit!=='function')throw Error('Invalid Snow source inspection');
    this.#readEnvironmentTreeChunk(cx,cz,new Set(),candidate=>{visit(candidate);return true;});
  }
  inspectWholeMountainConifers(cx,cz,visit){
    if(this.profile.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||this.profile.version!==1||
       this.#authoredTerrain||this.#snowGeologyBounds||![cx,cz].every(Number.isSafeInteger)||typeof visit!=='function')
      throw Error('Mountain vegetation survey requires its native v120 source');
    this.#readEnvironmentTreeChunk(cx,cz,new Set(),null,visit);
  }
  // Native V8 vegetation uses a separate exact 8x8 tile source. Expose
  // only complete, source-proven plants for opt-in Prestige clearance.
  inspectWholeMountainV8Plants(cx,cz,visit){
    if(this.profile.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||this.profile.version!==1||
       this.#authoredTerrain||this.#snowGeologyBounds||![cx,cz].every(Number.isSafeInteger)||typeof visit!=='function')
      throw Error('Mountain V8 vegetation survey requires its native v120 source');
    this._mountainV8ConiferAt(cx*16,0,cz*16);
    const cache=this._mountainV8ConiferChunks.get(cx+','+cz);
    if(!cache)return;
    for(let tx=cx*2;tx<cx*2+2;tx++)for(let tz=cz*2;tz<cz*2+2;tz++){
      const source=mountainV8TileRoot(tx,tz,this.seed);
      if(!source)continue;
      const {rootX:x,rootZ:z}=source;
      for(const [kind,pattern] of Object.entries(MOUNTAIN_V8_PLANT_PATTERNS)){
        const stem=M[pattern[0][3]],bottoms=[];
        for(const [key,id] of cache){
          if(id!==stem)continue;
          const [a,b,c]=key.split(',').map(Number);
          if(a===x&&c===z&&cache.get(worldKey(x,b-1,z))!==id)bottoms.push(b);
        }
        if(bottoms.length!==1)continue;
        const y=bottoms[0]-1,root=[x,y,z];
        if(this.naturalAndLandmarkBlock(...root)!==M['alpine-grass'])continue;
        const cells=pattern.map(([dx,dy,dz,material])=>[x+dx,y+dy,z+dz,M[material]]);
        if(cells.some(([a,b,c,id])=>cache.get(worldKey(a,b,c))!==id))continue;
        visit({tx,tz,root,cells,kind});
      }
    }
  }
  // The independently generated V8 tree/flower must not be hidden by an identical
  // profile pass. Only the exact winning ordinary M7 conifer belongs to this proof.
  isUnlayeredMountainConiferCell(x,y,z,id){
    if(!this.enchantedTreesEnabled||this.profile.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||
       this.#authoredTerrain||this.get(x,y,z)!==id||this.naturalAndLandmarkBlock(x,y,z)!==id||
       this._environmentTreeAt(x,y,z)!==id||this._environmentBaseline(x,y,z)!==BLOCK.AIR)return false;
    const region=v6BiomeAt(x,z,this.seed);
    if(this.#groveSourceProbe||region?.name!=='mountain'||(region.weight>=.82&&this._mountainV8ConiferAt(x,y,z)!==BLOCK.AIR))
      return false;
    const probe={x,y,z,entered:false,ordinary:false};
    this.#groveSourceProbe=probe;
    try{return this.naturalAndLandmarkBlock(x,y,z)===id&&probe.ordinary;}
    finally{this.#groveSourceProbe=undefined;}
  }
  inspectFrostboundSurfaceCandidate(cx,cz){
    this.#freshSnowSurvey();
    if(![cx,cz].every(Number.isSafeInteger))throw Error('Invalid Frostbound source inspection');
    return this.#frostboundForest?.surfaceCandidate(cx,cz);
  }
  // Confirm the winning source, including any higher priority landmark with
  // the same material. Only the synchronous outer read omits the detail.
  // A below-neighbor may support a fill without clearing this winning ground.
  isWinningNaturalSnowColumnBearing(x,y,z,id){
    return this.profile.generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR&&!this.#authoredTerrain&&
      [x,y,z].every(Number.isSafeInteger)&&[272,276,279].includes(id)&&!this.surfaceLandmarkReserved(x,y,z)&&
      this._columnPlan(x,z).get(y)===id&&this.naturalAndLandmarkBlock(x,y,z)===id;
  }
  // The Snow hill caller needs exact cap and supporting subsoil provenance.
  // Actual live named/overlay sources and all saved owners remain separate.
  isWinningNaturalSnowHillCell(x,y,z,id){
    return this.profile.generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR&&!this.#authoredTerrain&&
      [x,y,z].every(Number.isSafeInteger)&&[272,276,278,279].includes(id)&&!this.surfaceLandmarkReserved(x,y,z)&&
      this._columnPlan(x,z).get(y)===id&&this.naturalAndLandmarkBlock(x,y,z)===id;
  }
  // Confirm the exact winning Mountain column, not merely the same numeric
  // material. A higher-priority landmark/peak/cave must not acquire ordinary
  // terrain authority when it happens to match a column's material ID.
  isWinningNaturalMountainHillCell(x,y,z,id){
    if(this.#groveSourceProbe||this.profile.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||
       this.#authoredTerrain||![x,y,z].every(Number.isSafeInteger)||
       v6BiomeAt(x,z,this.seed)?.name!=='mountain'||id===BLOCK.AIR||
       !(isCandidateGeologyMaterial(id)||mountainV8Material(id)?.terrain===true)||
       this.edits.has(worldKey(x,y,z))||this.surfaceLandmarkReserved(x,y,z)||
       this.shatteredPeaksDiscoveryReserves(x,y,z)||this.naturalUnderworldCutAt(x,y,z)||
       this.environmentCaves.get(x,y,z)!==undefined||this._columnPlan(x,z).get(y)!==id)return false;
    const probe={x,y,z,entered:false,ordinary:false};
    this.#groveSourceProbe=probe;
    try{return this.naturalAndLandmarkBlock(x,y,z)===id&&probe.ordinary;}
    finally{this.#groveSourceProbe=undefined;}
  }
  isNaturalSnowPowderAt(x,y,z){return this.isNaturalSnowDetailAt(x,y,z,271);}
  isNaturalSnowDetailAt(x,y,z,id){
    this.#freshSnowSurvey();
    if(this.#groveSourceProbe||![x,y,z].every(Number.isSafeInteger)||
       this.surfaceLandmarkReserved(x,y,z)||![271,273,274,281,283,306,370].includes(id)||this.#frostboundDetails?.(x,y,z)!==id||
       this.naturalAndLandmarkBlock(x,y,z)!==id)return false;
    const probe={x,y,z,entered:false,ordinary:false,omitPowder:true};
    this.#groveSourceProbe=probe;
    try{return this.naturalAndLandmarkBlock(x,y,z)===BLOCK.AIR&&probe.ordinary;}
    finally{this.#groveSourceProbe=undefined;}
  }
  frostboundCanopyNeedles(cx,cz){
    if(!this._environmentTreeChunks)return [];
    const key=cx+','+cz;
    this._environmentTreeAt(cx*16+8,14,cz*16+8);
    const needles=[];
    for(const [position,id] of this._environmentTreeChunks.get(key)){
      if(id===ENVIRONMENT_GROUND.coldNeedles||id===ENVIRONMENT_GROUND.snowyNeedles)
        needles.push(position.split(',').map(Number));
    }
    return needles;
  }
  snowS17NaturalNeedleAt(x,y,z){
    if(!this._snowSource||this.edits.has(worldKey(x,y,z))||
       this.environmentCaves.get(x,y,z)!==undefined||
       this.naturalAndLandmarkBlock(x,y,z)!==407)return undefined;
    return this._snowNeedleChunks.get(chunkCoord(x)+','+chunkCoord(z))?.has(worldKey(x,y,z))?407:undefined;
  }
  _mountainV8ConiferAt(x,y,z){
    const cx=chunkCoord(x),cz=chunkCoord(z),key=cx+','+cz;
    let cells=this._mountainV8ConiferChunks.get(key);
    if(!cells){
      const raw=this.#peaksRaw??((a,b,c)=>super.naturalAndLandmarkBlock(a,b,c));
      cells=mountainV8ConifersForChunk(cx,cz,this.seed,{
        readOriginal:raw,
        protectedAt:(a,b,c)=>this.environmentCaves.get(a,b,c)!==undefined||raw(a,b,c)!==baseBlock(a,b,c,this.seed),
        readColumn:(a,c)=>this._columnPlan(a,c),
        readGround:(a,b,c)=>this._columnPlan(a,c).get(b)??this._environmentBaseline(a,b,c),
        readExistingTree:(a,b,c)=>this._environmentTreeAt(a,b,c)
      });
      this._mountainV8ConiferChunks.set(key,cells);
      if(this._mountainV8ConiferChunks.size>64)this._mountainV8ConiferChunks.delete(this._mountainV8ConiferChunks.keys().next().value);
    }
    return cells.get(worldKey(x,y,z))??BLOCK.AIR;
  }
  shatteredPeaksTerraceTopY(x,z){
    return this.#ascensionPeaks?.terraceColumn(x,z)?.topY;
  }
  shatteredPeaksDiscoveryReserves(x,y,z){
    return this.#peaksDiscoveries?.reserves(x,y,z)===true;
  }
  /** Positive provenance for a legacy grove voxel filtered out by the live
   * Desert profile. A missing block or a matching material is not evidence. */
  suppressesOrdinaryGroveCell(x,y,z,district,generated){
    if(this.#groveSourceProbe||this.#authoredTerrain||this.edits.has(worldKey(x,y,z))||
       !environmentalProfile(this.profile.generator)||v6BiomeAt(x,z,this.seed)?.name!=='desert'||
       (generated!==BLOCK.WOOD&&generated!==BLOCK.LEAVES)||!Array.isArray(district?.trees)||
       this.liveDistrictAt(x,z)!==district)return false;
    const claimsAt=plan=>plan?.cells?.filter(([px,py,pz])=>px===x&&py===y&&pz===z)??[];
    const trees=district.trees.filter(tree=>claimsAt(tree).length);
    if(trees.length!==1||claimsAt(trees[0]).length!==1||claimsAt(trees[0])[0][3]!==generated||
       !naturalTreeTouchesDesert(this.seed,trees[0].cells,trees[0].origin))return false;
    for(const named of ['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant']){
      const plan=district[named];
      if(plan&&(!Array.isArray(plan.cells)||claimsAt(plan).length))return false;
    }
    if(this._oasisNear(x,z)||this.environmentCaves.get(x,y,z)!==undefined||this.naturalUnderworldCutAt(x,y,z)||
       y<terrainHeight(x,z,this.seed)-2||this._environmentTreeAt(x,y,z)!==BLOCK.AIR)return false;
    const probe={x,y,z,entered:false,ordinary:false};
    this.#groveSourceProbe=probe;
    try{
      this.naturalAndLandmarkBlock(x,y,z);
      return probe.ordinary;
    }finally{
      this.#groveSourceProbe=undefined;
    }
  }
  naturalAndLandmarkBlock(x,y,z){
    const probe=this.#groveSourceProbe;
    if(!probe)return this.#resolvedNaturalBlock(x,y,z);
    // A nested lookup cannot attest the outer coordinate's resolved source.
    if(probe.entered){
      this.#groveSourceProbe=undefined;
      try{return this.#resolvedNaturalBlock(x,y,z);}
      finally{this.#groveSourceProbe=probe;}
    }
    probe.entered=true;
    return this.#resolvedNaturalBlock(x,y,z);
  }
  #resolvedNaturalBlock(x,y,z){
    const authored=this.#authoredTerrain;
    const legacyAuthored=authored?.kind==='settlement-earthworks-preview'?undefined:authored;
    return legacyAuthored?.get(x,y,z)??this.#aetherwildsGateway?.get(x,y,z)??
      this.#peaksDiscoveries?.get(x,y,z)??this.#withoutPeaksDiscoveries(x,y,z);
  }
  get authoredTerrain(){return this.#authoredTerrain;}
  get aetherwildsGatewayMaterial(){
    return this.#aetherwildsGateway?.material;
  }
  get aetherwildsGatewaySite(){
    return this.#aetherwildsGateway?.site;
  }
  aetherwildsGatewayMaterialName(id){
    return this.#aetherwildsGateway?.name(id);
  }
  #withoutPeaksDiscoveries(x,y,z){
    const id=this.#frostboundForest?.get(x,y,z);
    if(id!==undefined){
      const survey=this.#snowGeologyAt(x,z);
      const accepts=this.#authoredTerrain?.acceptFrostboundSurfaceCandidate;
      if(!survey&&(!accepts||this.#frostboundStockRead))return id;
      const candidate=this.#frostboundForest.surfaceCandidate(chunkCoord(x),chunkCoord(z));
      if(!candidate||!survey&&accepts(candidate))return id;
    }
    return this.#withoutFrostboundForest(x,y,z);
  }
  #readFrostboundStockGround(x,y,z){
    // Frostbound roots and crowns are admitted against stock input even when
    // the caller is surveying geology or has a reviewed surface exclusion.
    if(!this.#snowGeologyBounds&&!this.#authoredTerrain?.acceptFrostboundSurfaceCandidate)
      return this.#withoutFrostboundForest(x,y,z);
    const previous=this.#frostboundStockRead;
    this.#frostboundStockRead=true;
    try{return this.#withoutFrostboundForest(x,y,z);}
    finally{this.#frostboundStockRead=previous;}
  }
  #withoutFrostboundForest(x,y,z){
    return this.#frostboundLandmarks?.getGrove?.(x,y,z)??this.#withoutFrostfatherGrove(x,y,z);
  }
  #withoutFrostfatherGrove(x,y,z){
    return this.#frostboundLandmarks?.getTempleAndGlacier?.(x,y,z)??this.#withoutTempleAndGlacier(x,y,z);
  }
  #withoutTempleAndGlacier(x,y,z){
    return this.#frostboundLandmarks?.getFortressAndCathedral?.(x,y,z)??this.#withoutFortressAndCathedral(x,y,z);
  }
  #withoutFortressAndCathedral(x,y,z){
    return this.#frostboundLandmarks?.getTombAndLeviathan?.(x,y,z)??this.#withoutTombAndLeviathan(x,y,z);
  }
  #withoutTombAndLeviathan(x,y,z){
    return this.#frostboundLandmarks?.getLabyrinthAndSpire?.(x,y,z)??this.#withoutLabyrinthAndSpire(x,y,z);
  }
  #withoutLabyrinthAndSpire(x,y,z){
    return this.#frostboundLandmarks?.getRelics?.(x,y,z)??this.#withoutFrostboundRelics(x,y,z);
  }
  #withoutFrostboundRelics(x,y,z){
    return this.#frostboundLandmarks?.getPasses?.(x,y,z)??this.#withoutFrostboundPasses(x,y,z);
  }
  #withoutFrostboundPasses(x,y,z){
    return this.#frostboundLandmarks?.getBrokenCrown?.(x,y,z)??this.#withoutBrokenCrown(x,y,z);
  }
  #withoutBrokenCrown(x,y,z){
    return this.#wildsStarfallAltars?.get(x,y,z)??this.#withoutStarfallAltars(x,y,z);
  }
  #withoutStarfallAltars(x,y,z){
    return this.#wildsObservatories?.get(x,y,z)??this.#withoutObservatories(x,y,z);
  }
  #withoutObservatories(x,y,z){
    return this.#wildsUncommonLandmarks?.get(x,y,z)??this.#withoutUncommonWilds(x,y,z);
  }
  #withoutUncommonWilds(x,y,z){
    return this.#wildsCanopies?.get(x,y,z)??this.#withoutWildsCanopies(x,y,z);
  }
  #withoutWildsCanopies(x,y,z){
    return this.#frostboundLandmarks?.get(x,y,z)??
      (this.#groveSourceProbe?.omitPowder?undefined:this.#frostboundDetails?.(x,y,z))??
      this.#frostboundLandmarks?.getExpansion?.(x,y,z)??
      this.#wildsLandmarks?.get(x,y,z)??this.#withoutWildsLandmarks(x,y,z);
  }
  #withoutWildsLandmarks(x,y,z){
    if(y>WORLD_MAX_Y){
      const sky=this.#upperSource?.get(x,y,z)??BLOCK.AIR;
      return sky!==BLOCK.AIR?sky:this.#ascensionPeaks?.get(x,y,z)??BLOCK.AIR;
    }
    return this.#desertDiscoveries?.get(x,y,z)??this.#withoutDesertDiscoveries(x,y,z);
  }
  #withoutDesertDiscoveries(x,y,z){
    return this.#lostOases?.get(x,y,z)??this.#withoutLostOases(x,y,z);
  }
  #withoutLostOases(x,y,z){
    return this.#sandstoneArches?.get(x,y,z)??this.#dryBasins?.get(x,y,z)??this.#surfaceWithoutBasin(x,y,z);
  }
  #surfaceWithoutBasin(x,y,z){
    const pond=this.#mirrorfrostPond?.get(x,y,z);
    if(pond!==undefined)return pond;
    const peak=this.#ascensionPeaks?.get(x,y,z)??BLOCK.AIR;
    if(peak!==BLOCK.AIR)return peak;
    const block=this.#originalTerrain(x,y,z);
    const probe=this.#groveSourceProbe;
    if(probe&&probe.x===x&&probe.y===y&&probe.z===z)probe.ordinary=true;
    return block;
  }
  #originalTerrain(x,y,z){
    if(this.naturalUnderworldCutAt(x,y,z))return BLOCK.AIR;
    const cave=this.environmentCaves?.get(x,y,z);
    if(cave!==undefined)return cave;
    const base=this.#peaksRaw?.(x,y,z)??super.naturalAndLandmarkBlock(x,y,z);
    // Critical collision/mesh fast path: deep sections never scan a surface
    // column. Only natural topsoil and potentially raised shelves are sampled.
    if(![x,y,z].every(Number.isInteger)||y<LEGACY_WORLD_MIN_Y||y>WORLD_MAX_Y)return base;
    const legacyHeight=terrainHeight(x,z,this.seed);
    if(y<legacyHeight-2)return base;
    const authored=this.#authoredTerrain;
    if(!this.#frostboundStockRead&&authored?.kind==='settlement-earthworks-preview'){
      const prepared=authored.get(x,y,z);
      if(prepared!==undefined)return prepared;
    }
    const overlay=this._columnPlan(x,z).get(y);
    if(!environmentalProfile(this.profile.generator))return overlay??base;
    const ground=overlay??this.#environmentTreeBaseline(x,y,z,base);
    // Some Desert shoulder columns deliberately fail the full terrain plan
    // because protected underlying cave air or authored geometry would be
    // overwritten. Preserve that entire protected envelope; recolor ONLY
    // the untouched natural surface grass at its original, unchanged height.
    // Explicit edits remain authoritative in VoxelWorld.get, and all older
    // generation profiles already returned above.
    if(overlay===undefined&&ground===BLOCK.GRASS&&
       y===legacyHeight&&
       v6BiomeAt(x,z,this.seed)?.name==='desert')return 256;
    if(ground!==BLOCK.AIR||y<=legacyHeight)return ground;
    if(this.#snowGeologyAt(x,z))return ground;
    const existing=this.#frostboundStockRead&&authored?.acceptSnowS17Candidate?
      this.#stockSnowTreeAt(x,y,z):this._environmentTreeAt(x,y,z);
    if(existing!==BLOCK.AIR)return existing;
    if(usesMountainV8Terrain(this.profile.generator)){
      const region=v6BiomeAt(x,z,this.seed);
      if(region?.name==='mountain'&&region.weight>=.82)return this._mountainV8ConiferAt(x,y,z);
    }
    return BLOCK.AIR;
  }
  hasHistoricalXericCascade(){
    return [M6_BALANCED_GENERATOR,M5_EXPERIMENTAL_GENERATOR,FOUR_REGION_GENERATOR,M3_FOUR_REGION_GENERATOR].includes(this.profile.generator);
  }
  historicalXericSupportedCells(x,y,z){
    if(!this.hasHistoricalXericCascade()||![x,y,z].every(Number.isSafeInteger))return [];
    const cells=[];
    // The exact original setter predicate, evaluated before any mutation.
    for(let above=y+1;above<=WORLD_MAX_Y;above++){
      const k=worldKey(x,above,z);
      if(this.edits.has(k))break;
      const natural=this.naturalAndLandmarkBlock(x,above,z);
      if(!M3_XERIC_IDS.includes(natural)||this.get(x,above,z)!==natural)break;
      cells.push([x,above,z]);
    }
    return cells;
  }
  set(x,y,z,id,rotation=0){
    // Original setter knows the original block registry, validation,
    // schema-1 delta format and rotation restrictions. The profile baseline
    // is virtual, so original setter's biomeCellCount can overcount on a
    // no-op that places the same biome ID as the natural surface.
    if(isMountainV8Material(id)&&!usesMountainV8Terrain(this.profile.generator))return false;
    const key=worldKey(x,y,z),previous=this.edits.get(key);
    const count=this.biomeCellCount;
    const ok=super.set(x,y,z,id,rotation);
    if(!ok)return false;
    const next=this.edits.get(key);
    this.biomeCellCount=count-Number(isBiome130BlockId(previous))+
      Number(isBiome130BlockId(next));
    if(!this.edits.has(key))this.rotations.delete(key);
    if(this.hasHistoricalXericCascade()&&id===BLOCK.AIR){
      // When the player mines the support of a naturally authored xeric
      // formation, persist AIR edits for its supported stack, too. No fake
      // floating cactus after mining or after a cold world reload.
      for(let above=y+1;above<=WORLD_MAX_Y;above++){
        const k=worldKey(x,above,z);
        if(this.edits.has(k))break; // never remove a player-made structure
        const natural=this.naturalAndLandmarkBlock(x,above,z);
        if(!M3_XERIC_IDS.includes(natural)||this.get(x,above,z)!==natural)
          break;
        if(!this.set(x,above,z,BLOCK.AIR))
          throw Error('Could not persist removed xeric support');
      }
    }
    return true;
  }
  // No durable identity exists for this opt-in yet. Do not save or migrate it.
  save(){
    if(this.experimentalEnchantedTrees)
      throw Error('Experimental enchanted tree candidate cannot be saved as historical M7');
    const payload=super.save();
    const harvests=[];
    for(const [key,receipt] of this.#forestHarvests){
      if(this.#cutFrontierTree(receipt))harvests.push(receipt);
      else this.#forestHarvests.delete(key);
    }
    if(harvests.length)payload.frontierTreeHarvests=harvests.sort((a,b)=>
      a.root[0]-b.root[0]||a.root[1]-b.root[1]||a.root[2]-b.root[2]);
    if(this.#forestRenewals.size)payload.frontierTreeRenewals=frontierTrees
      .map(({id})=>this.#forestRenewals.get(id)).filter(Boolean);
    return payload;
  }

  #renewableFrontierTrees(){
    return (this.profile.generator===WINDFOLD_FOREST_RENEWAL_GENERATOR?
      this.#upperSource?.trees:this.#upperSource?.archipelagoTrees)??[];
  }

  #originalFrontierTree(receipt){
    if(!Array.isArray(receipt?.root)||receipt.root.length!==3||
       !Number.isSafeInteger(receipt.harvestedAt)||receipt.harvestedAt<0)return null;
    const tree=this.#renewableFrontierTrees().find(tree=>tree.id===receipt.id&&
      tree.root.every((coordinate,axis)=>coordinate===receipt.root[axis]));
    if(!tree||receipt.sourceVersion!==this.upperSourceProfile.sourceVersion||
       !Number.isSafeInteger(receipt.harvestedAt+tree.renewDays*SKY_DAY_MS))return null;
    return tree;
  }

  #cutFrontierTree(receipt){
    const tree=this.#originalFrontierTree(receipt);
    if(!tree||this.edits.has(worldKey(...tree.root)))return null;
    return tree.cells.every(([x,y,z])=>this.edits.get(worldKey(x,y,z))===BLOCK.AIR)?tree:null;
  }

  observeFrontierTreeHarvest(world,cell,harvestedAt){
    if(!cell||!Number.isSafeInteger(harvestedAt)||harvestedAt<0)return null;
    const [x,y,z]=cell;
    const tree=this.#renewableFrontierTrees().find(({root})=>root[0]===x&&root[1]+1===y&&root[2]===z);
    if(!tree||this.edits.has(worldKey(...tree.root)))return null;
    for(const [px,py,pz,id] of tree.cells){
      const point=[px,py,pz];
      if(this.edits.has(worldKey(...point))||world.get(...point)!==id||
         world.getPack2State?.(...point)||world.pack3Runtime?.get?.(point)||
         world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
    }
    const witness=Object.freeze({id:tree.id,root:tree.root,sourceVersion:this.upperSourceProfile.sourceVersion,harvestedAt});
    this.#forestHarvestWitnesses.add(witness);
    return witness;
  }

  recordFrontierTreeHarvest(receipt){
    if(!this.#forestHarvestWitnesses.delete(receipt)||!this.#cutFrontierTree(receipt))return false;
    const key=worldKey(...receipt.root);
    if(this.#forestHarvests.has(key))return false;
    this.#forestHarvests.set(key,receipt);
    return true;
  }

  restoreFrontierTreeHarvests(rows){
    const capacity=this.#renewableFrontierTrees().length;
    if(!Array.isArray(rows)||!rows.length||rows.length>capacity||this.#forestHarvests.size)
      throw Error('Invalid Frontier tree harvest record');
    for(const row of rows){
      if(!row||Object.keys(row).sort().join(',')!=='harvestedAt,id,root,sourceVersion'||
         !Array.isArray(row.root)||row.root.length!==3||!row.root.every(Number.isSafeInteger)||
         !Number.isSafeInteger(row.harvestedAt)||row.harvestedAt<0||!this.#cutFrontierTree(row))
        throw Error('Invalid Frontier tree harvest');
      const key=worldKey(...row.root);
      if(this.#forestHarvests.has(key))throw Error('Duplicate Frontier tree harvest');
      const {id,sourceVersion,harvestedAt}=row;
      this.#forestHarvests.set(key,Object.freeze({id,root:Object.freeze([...row.root]),sourceVersion,harvestedAt}));
    }
  }

  validFrontierTreeRenewal(row){
    if(this.profile.generator!==WINDFOLD_FOREST_RENEWAL_GENERATOR||
       !row||Object.keys(row).sort().join(',')!=='harvestedAt,id,renewedAt,root,sourceVersion'||
       !frontierTrees.some(({id})=>id===row.id))return false;
    const tree=this.#originalFrontierTree(row);
    return Boolean(tree&&Number.isSafeInteger(row.renewedAt)&&row.renewedAt>=row.harvestedAt+tree.renewDays*SKY_DAY_MS);
  }

  restoreFrontierTreeRenewals(rows){
    if(!Array.isArray(rows)||!rows.length||rows.length>frontierTrees.length||this.#forestRenewals.size)
      throw Error('Invalid Frontier tree renewal record');
    for(const row of rows){
      if(!this.validFrontierTreeRenewal(row)||this.#forestRenewals.has(row.id))
        throw Error('Invalid Frontier tree renewal');
      const {id,root,sourceVersion,harvestedAt,renewedAt}=row;
      this.#forestRenewals.set(id,Object.freeze({id,root:Object.freeze([...root]),sourceVersion,harvestedAt,renewedAt}));
    }
  }

  frontierTreeRenewalEvidence(){
    return this.#forestRenewals.size?{sourceVersion:this.upperSourceProfile.sourceVersion,renewals:[...this.#forestRenewals.values()]}:null;
  }

  renewFrontierTree(world,now,canPlace,rebuild=()=>{}){
    if(!this.#forestHarvests.size)return null;
    const source={profile:this.upperSourceProfile,trees:this.#renewableFrontierTrees(),
      get:(...cell)=>this.naturalAndLandmarkBlock(...cell)};
    for(const [key,receipt] of this.#forestHarvests){
      const plan=planFrontierTreeRenewal({source,world,now,canPlace,
        receipt:{...receipt,profile:source.profile},verifyHarvest:()=>Boolean(this.#cutFrontierTree(receipt))});
      if(!plan)continue;
      const written=[];
      try{
        for(const [x,y,z,id] of plan.cells){
          if(!world.set(x,y,z,id))throw Error('Frontier tree renewal was refused');
          written.push([x,y,z]);
        }
        rebuild(written);
      }catch(error){
        for(const cell of written)
          if(!world.set(...cell,BLOCK.AIR))throw Error('Frontier tree renewal rollback failed',{cause:error});
        throw error;
      }
      this.#forestHarvests.delete(key);
      const renewal=Object.freeze({...receipt,renewedAt:now});
      if(!this.#forestRenewals.has(receipt.id)&&this.validFrontierTreeRenewal(renewal))this.#forestRenewals.set(receipt.id,renewal);
      return written;
    }
    return null;
  }
  // Gameplay-only support query. Keep set()/restore() single-cell so saved
  // schema-1 AIR rows remain canonical and do not trigger a second tree fall.
  mountainV8SupportedTreeCells(x,y,z){
    if(!usesMountainV8Terrain(this.profile.generator)||
       ![x,y,z].every(Number.isSafeInteger))return [];
    const root=mountainV8TileRoot(Math.floor(x/8),Math.floor(z/8),this.seed);
    if(!root||root.rootX!==x||root.rootZ!==z)return [];
    if(this.edits.has(worldKey(x,y,z)))return [];
    this._mountainV8ConiferAt(x,y,z);
    const cache=this._mountainV8ConiferChunks.get(chunkCoord(x)+','+chunkCoord(z));
    const {trunk,needles}=MOUNTAIN_V8_PINE;
    if(!cache)return [];
    let bottom=null;
    for(let b=y-2;b<=y+1;b++){
      if(cache.get(worldKey(x,b,z))===trunk&&
         cache.get(worldKey(x,b-1,z))!==trunk){bottom=b;break;}
    }
    // Flower and heather use the same real root/support transaction as pine.
    if(bottom===null){
      for(const kind of ['alpine-flower','low-heather']){
        const pattern=MOUNTAIN_V8_PLANT_PATTERNS[kind],stem=M[pattern[0][3]];
        for(const b of [y,y+1]){
          if(cache.get(worldKey(x,b,z))!==stem)continue;
          if(y===b-1?this.get(x,y,z)!==M['alpine-grass']:this.get(x,y,z)!==stem)continue;
          const cells=pattern.map(([dx,dy,dz,material])=>({cell:[x+dx,b-1+dy,z+dz],id:M[material]}));
          if(cells.some(({cell,id})=>cache.get(worldKey(...cell))!==id))continue;
          return cells.filter(({cell,id})=>!this.edits.has(worldKey(...cell))&&this.get(...cell)===id).map(({cell})=>cell);
        }
      }
      return [];
    }
    if(y<bottom-1||y>bottom+2)return [];
    if(y===bottom-1?this.get(x,y,z)!==M['alpine-grass']:
       this.get(x,y,z)!==trunk)return [];
    const pattern=MOUNTAIN_V8_PLANT_PATTERNS['dwarf-conifer'];
    const cells=pattern.map(([dx,dy,dz,material])=>({
      cell:[x+dx,bottom-1+dy,z+dz],
      id:material==='conifer-trunk'?trunk:needles
    }));
    if(cells.some(({cell,id})=>cache.get(worldKey(...cell))!==id))return [];
    return cells.filter(({cell,id})=>!this.edits.has(worldKey(...cell))&&
      this.get(...cell)===id).map(({cell})=>cell);
  }
  upperSupportedCells(x,y,z){
    if(y<=WORLD_MAX_Y||!this.#upperSource||this.edits.has(worldKey(x,y,z)))return [];
    return this.#upperSource.supportedCells(x,y,z).filter(cell=>!this.edits.has(worldKey(...cell)));
  }
  naturalUnderworldCutAt(x,y,z){
    return this.#ascensionEntrance?.cutsAt(x,y,z)||this.#ascensionNearbyEntrance?.cutsAt(x,y,z)||
      this.#ascensionMiddleEntrance?.cutsAt(x,y,z)||false;
  }
  get lowestUnderworldLanding(){return this.#ascensionMiddleEntrance?.lowestLanding??null;}
  get generatedUnderworldDescentCells(){return this.#ascensionMiddleEntrance?.descentCells??null;}
  generatedUnderworldCutKeys(){return this.#ascensionMiddleEntrance?.cutKeys()??[];}
  generatedUnderworldPassageIntersects(collider){return this.#ascensionMiddleEntrance?.passageIntersects?.(collider)??false;}
  get generatedDungeonSite(){return this.#generatedDungeonSite??null;}
  get upperSourceProfile(){return this.#upperSource?.profile;}
  get celestialFrontierGate(){return this.#upperSource?.gate;}
  get celestialFrontierRavine(){return this.#upperSource?.ravine;}
  get celestialFrontierNeedlewalk(){return this.#upperSource?.needlewalk;}
  get celestialFrontierNeedlewatchRelay(){return this.#upperSource?.relay;}
  get celestialFrontierNeedlewalkVault(){return this.#upperSource?.vault;}
  get celestialFrontierLens(){return this.#upperSource?.lens;}
  get celestialFrontierArchipelago(){return this.#upperSource?.archipelago;}
  get celestialFrontierDungeon(){return this.#upperSource?.dungeon??null;}
  get celestialFrontierStructure(){return this.#upperSource?.structure;}
  /** Read-only exclusion for scouting. Surface approach reservations remain independent. */
  wildsLandmarkCellsInChunk(cx,cz){
    return [...(this.#wildsLandmarks?.cellsInChunk(cx,cz)??[]),
      ...(this.#wildsUncommonLandmarks?.cellsInChunk(cx,cz)??[])];
  }
  /** Read-only: admitted Wilds canopy sites whose envelope reaches this column (generated-tree provenance). */
  wildsCanopySitesNear(x,z){return this.#wildsCanopies?.sitesNear(x,z)??null;}
  /** Read-only: the Wilds canopy row at this cell, before any higher-precedence landmark. */
  wildsCanopyCellAt(x,y,z){return this.#wildsCanopies?.get(x,y,z);}
  /** An independently empty background, not a reservation or placement grant. */
  wildsCanopyHasEmptyBackground(x,y,z){
    return this.#wildsCanopies?.get(x,y,z)!==undefined &&
      this.#wildsStarfallAltars?.get(x,y,z)===undefined &&
      this.#wildsObservatories?.get(x,y,z)===undefined &&
      this.#wildsUncommonLandmarks?.get(x,y,z)===undefined &&
      this.#withoutWildsCanopies(x,y,z)===BLOCK.AIR;
  }
  get celestialFrontierTrees(){return this.#upperSource?.trees??null;}
  get celestialFrontierCavern(){return this.#upperSource?.cavern;}
  get celestialFrontierBotany(){return this.#upperSource?.botany??null;}
  get celestialFrontierGroundcover(){return this.#upperSource?.groundcover;}
  get celestialFrontierLanterncaps(){return this.#upperSource?.lanterncaps;}
  get celestialFrontierSpillway(){return this.#frontierSpillway;}
  skyIslandSectionMask(cx,cz,cachedOnly){return this.#upperSource?.sectionMask(cx,cz,cachedOnly);}
  get upperNaturalRevision(){return this.#upperSource?.revision()??0;}
  upperNaturalOccupied(key){return this.#frontierWaterSections?.has(key)||this.#upperSource?.occupied(key)||this.surfaceApproachUpperOccupied(key);}
  surfaceApproachUpperOccupied(key){return this.#peaksDiscoveries?.occupied(key)||this.#frostboundForest?.occupied(key)||this.#ascensionPeaks?.occupied(key)||this.#wildsLandmarks?.occupied(key)||
    this.#frostboundLandmarks?.occupied(key)||this.#wildsCanopies?.occupied(key)||this.#wildsUncommonLandmarks?.occupied(key)||
    this.#wildsObservatories?.occupied(key)||this.#wildsStarfallAltars?.occupied(key)||false;}
  surfaceFrostboundCrownOccupied(key){return this.#frostboundForest?.occupied(key)||
    this.#frostboundLandmarks?.groveCrownOccupied?.(key)||false;}
  surfaceLandmarkReserved(x,y,z){
    if(!this.#wildsLandmarks&&!this.#dryBasins)return false;
    const biome=v6BiomeAt(x,z,this.seed)?.name;
    if(biome==='snow')return this.frostboundLandmarkReserved(x,y,z);
    if(biome==='desert'&&y>=2&&y<=WORLD_MAX_Y+2)
      return this.#desertDiscoveries?.reserves(x,y,z)||this.#lostOases?.reserves(x,y,z)||
        this.#sandstoneArches?.reserves(x,y,z)||this.#dryBasins?.reserves(x,y,z)||false;
    return biome==='enchanted'&&(this.#wildsLandmarks?.reserves(x,y,z)||this.#wildsUncommonLandmarks?.reserves(x,y,z)||
      this.#wildsObservatories?.reserves(x,y,z)||this.#wildsStarfallAltars?.reserves(x,y,z)||false);
  }
  frostboundLandmarkReserved(x,y,z){return this.#frostboundLandmarks?.reserves?.(x,y,z)??false;}
  get hasFrostfireShrines(){return this.#frostboundLandmarks?.frostfireNear!==undefined;}
  frostfireNear(x,z){return this.#frostboundLandmarks?.frostfireNear?.(x,z)??null;}
  get hasNaturalNonCubeShapes(){return usesMountainV8Terrain(this.profile.generator);}
  get cachedBiomeColumns(){return this._biomeColumns.size;}
  get generationProfile(){return this.profile;}
}

/** Restore exact saved schema-1 rows against the PROFILED natural baseline.
 * Never restore first through VoxelWorld.restore: it would discard an edit
 * equal to old legacy terrain, even when that differs from the new biome.
 */
export function restoreFourRegionWorld(payload,profile,{authoredTerrain}={}){
  const canonical=validateFourRegionProfile(profile);
  if(!payload||payload.schema!==1||payload.seed!==canonical.seed||
     !Array.isArray(payload.edits)||payload.edits.length>MAX_EDIT_ROWS)
    throw Error('Invalid saved four-region world');
  const world=new FourRegionWorld(canonical.seed,canonical,{authoredTerrain}),seen=new Set();
  replayWithNaturalMemo(world,'profile',()=>{
    for(const row of payload.edits){
      if(!Array.isArray(row)||row.length!==4||
         !row.every(Number.isInteger))throw Error('Malformed biome edit');
      const [x,y,z,id]=row,key=worldKey(x,y,z);
      if(seen.has(key)||y<WORLD_MIN_Y||y>PHYSICAL_MAX_Y||
         !world.set(x,y,z,id)||!world.edits.has(key))
        throw Error('Duplicate, out-of-range or noncanonical biome edit');
      seen.add(key);
    }
  });
  if(payload.rotations!==undefined){
    if(!Array.isArray(payload.rotations)||payload.rotations.length>MAX_EDIT_ROWS)
      throw Error('Malformed biome rotations');
    const rotated=new Set();
    for(const row of payload.rotations){
      if(!Array.isArray(row)||row.length!==4||
         !row.every(Number.isInteger)||row[3]<1||row[3]>3)
        throw Error('Malformed biome rotation');
      const key=worldKey(row[0],row[1],row[2]);
      if(rotated.has(key)||!world.edits.has(key)||
         !isBiome130BlockId(world.edits.get(key)))
        throw Error('Stale or duplicate biome rotation');
      rotated.add(key);
      world.rotations.set(key,row[3]);
    }
  }
  if(payload.frontierTreeHarvests!==undefined)world.restoreFrontierTreeHarvests(payload.frontierTreeHarvests);
  if(payload.frontierTreeRenewals!==undefined)world.restoreFrontierTreeRenewals(payload.frontierTreeRenewals);
  if(Object.keys(payload).some(k=>!['schema','seed','edits','rotations','frontierTreeHarvests','frontierTreeRenewals'].includes(k)))
    throw Error('Unexpected biome world save fields');
  return world;
}
