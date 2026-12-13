import {archipelagoForWorldGenerator} from './veilreach-expansion/frontier-archipelago-catalog.mjs';
import {frontierDungeonForGenerator} from './veilreach-expansion/frontier-dungeon-catalog.mjs';
import {frontierCavernForGenerator} from './veilreach-expansion/frontier-cavern-catalog.mjs';
import {landformForWorldGenerator} from './veilreach-expansion/frontier-landform-catalog.mjs';
import {structureForWorldGenerator} from './veilreach-expansion/frontier-structure-catalog.mjs';
import {archipelagoBotanyForGenerator} from './veilreach-expansion/frontier-botany-catalog.mjs';
import {archipelagoForestForGenerator} from './veilreach-expansion/frontier-forest-catalog.mjs';

// Full solid terrain for the explicit environmental world profile.
// The 130 authored Builder families retain their existing IDs and shapes.
export const M7_ENVIRONMENT_GENERATOR='mythwrought-five-surface-regions-v7';
// Explicitly versioned forest baseline; never a historical M7 alias.
export const ENCHANTED_P2_GENERATOR='mythwrought-five-surface-regions-v7-enchanted-p2';
// Fresh-only successor; historical identities never alias it.
export const SNOW_P1_GENERATOR='mythwrought-five-surface-regions-v7-snow-p1';
export const M8_MOUNTAIN_GENERATOR='mythwrought-five-surface-regions-mountain-v8';
export const VEILREACH_V1_GENERATOR='mythwrought-upper-veilreach-v1';
export const VEILREACH_GENERATOR='mythwrought-upper-veilreach-v2';
export const WORLD_ASCENSION_GENERATOR='mythwrought-world-ascension-v1';
export const WORLD_ASCENSION_PEAKS_GENERATOR='mythwrought-world-ascension-v2';
export const WORLD_ASCENSION_SANDS_GENERATOR='mythwrought-world-ascension-v3';
export const WORLD_ASCENSION_WILDS_GENERATOR='mythwrought-world-ascension-v4';
export const WORLD_ASCENSION_FROSTBOUND_GENERATOR='mythwrought-world-ascension-v5';
export const WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR='mythwrought-world-ascension-v6';
export const WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR='mythwrought-world-ascension-v7';
export const WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR='mythwrought-world-ascension-v8';
export const WORLD_ASCENSION_OASIS_GENERATOR='mythwrought-world-ascension-v9';
export const WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR='mythwrought-world-ascension-v10';
export const WORLD_ASCENSION_LOST_TEMPLE_GENERATOR='mythwrought-world-ascension-v11';
export const WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR='mythwrought-world-ascension-v12';
export const WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR='mythwrought-world-ascension-v13';
export const WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR='mythwrought-world-ascension-v14';
export const WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR='mythwrought-world-ascension-v15';
export const WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR='mythwrought-world-ascension-v16';
export const WORLD_ASCENSION_WILDS_STARFALL_GENERATOR='mythwrought-world-ascension-v17';
export const WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR='mythwrought-world-ascension-v18';
export const WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR='mythwrought-world-ascension-v19';
export const WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR='mythwrought-world-ascension-v20';
export const WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR='mythwrought-world-ascension-v21';
export const WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR='mythwrought-world-ascension-v22';
export const WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR='mythwrought-world-ascension-v23';
export const WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR='mythwrought-world-ascension-v24';
export const WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR='mythwrought-world-ascension-v25';
export const WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR='mythwrought-world-ascension-v26';
export const WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR='mythwrought-world-ascension-v27';
export const WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR='mythwrought-world-ascension-v28';
export const WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR='mythwrought-world-ascension-v29';
export const WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR='mythwrought-world-ascension-v30';
export const WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR='mythwrought-world-ascension-v31';
export const WORLD_ASCENSION_ECHOING_HALL_GENERATOR='mythwrought-world-ascension-v32';
export const WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR='mythwrought-world-ascension-v33';
export const WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR='mythwrought-world-ascension-v34';
export const WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR='mythwrought-world-ascension-v35';
export const WORLD_ASCENSION_WORLDSCAR_GENERATOR='mythwrought-world-ascension-v36';
export const WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR='mythwrought-world-ascension-v37';
export const WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR='mythwrought-world-ascension-v38';
export const WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR='mythwrought-world-ascension-v39';
export const WORLD_ASCENSION_DEEP_STAIR_GENERATOR='mythwrought-world-ascension-v40';
export const WORLD_ASCENSION_LOWEST_STAIR_GENERATOR='mythwrought-world-ascension-v41';
export const WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR='mythwrought-world-ascension-v42';
export const WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR='mythwrought-world-ascension-v43';
export const WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR='mythwrought-world-ascension-v44';
export const WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR='mythwrought-world-ascension-v45';
export const WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR='mythwrought-world-ascension-v46';
export const WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR='mythwrought-world-ascension-v47';
export const WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR='mythwrought-world-ascension-v48';
export const WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR='mythwrought-world-ascension-v120';
export const WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR='mythwrought-world-ascension-v49';
export const WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR='mythwrought-world-ascension-v50';
export const WORLD_ASCENSION_GENERATED_SPORE_GENERATOR='mythwrought-world-ascension-v51';
export const WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR='mythwrought-world-ascension-v52';
export const WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR='mythwrought-world-ascension-v53';
export const WORLD_ASCENSION_GLEAMSTEP_GENERATOR='mythwrought-world-ascension-v54';
export const WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR='mythwrought-world-ascension-v55';
export const WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR='mythwrought-world-ascension-v56';
export const WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR='mythwrought-world-ascension-v57';
export const WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR='mythwrought-world-ascension-v58';
export const WORLD_ASCENSION_NEEDLEWALK_GENERATOR='mythwrought-world-ascension-v59';
export const WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR='mythwrought-world-ascension-v60';
export const WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR='mythwrought-world-ascension-v84';
export const WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR='mythwrought-world-ascension-v61';
export const WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR='mythwrought-world-ascension-v62';
export const WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR='mythwrought-world-ascension-v63';
export const WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR='mythwrought-world-ascension-v64';
export const WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR='mythwrought-world-ascension-v65';
export const WORLD_ASCENSION_LATTICE_SOUND_GENERATOR='mythwrought-world-ascension-v66';
export const WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR='mythwrought-world-ascension-v67';
export const WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR='mythwrought-world-ascension-v68';
export const WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR='mythwrought-world-ascension-v69';
export const WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR='mythwrought-world-ascension-v70';
export const WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR='mythwrought-world-ascension-v71';
export const WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR='mythwrought-world-ascension-v72';
export const WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR='mythwrought-world-ascension-v73';
export const WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR='mythwrought-world-ascension-v75';
export const WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR='mythwrought-world-ascension-v74';
export const WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR='mythwrought-world-ascension-v97-breakwater-wash';
export const WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR='mythwrought-world-ascension-v97-outwash-twin-bank';
export const WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR='mythwrought-world-ascension-v97-eyewall-drain';
const spillwayProfiles = new Map([
  ['cloudwell-rim-fall', { generator: WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR, layout: 'cloudwell-ring', course: 'cloudwell-rim' }],
  ['breakwater-wash', { generator: WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR, layout: 'lattice-sound', course: 'breakwater-wash' }],
  ['outwash-twin-bank', { generator: WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR, layout: 'cradle-run', course: 'outwash-twin-bank' }],
  ['eyewall-drain', { generator: WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR, layout: 'storm-outworks', course: 'eyewall-drain' }],
]);
const spillwaysByGenerator = new Map([...spillwayProfiles.values()].map(profile => [profile.generator, Object.freeze(profile)]));
export const frontierSpillwayGenerators = Object.freeze([...spillwaysByGenerator.keys()]);
export const frontierSpillwayForGenerator = generator => spillwaysByGenerator.get(generator) ?? null;
export const worldGeneratorForFrontierSpillway = qualification => spillwayProfiles.get(qualification)?.generator ?? null;
export const WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR='mythwrought-world-ascension-v76';
export const WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR='mythwrought-world-ascension-v79';
export const WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR='mythwrought-world-ascension-v80';
export const WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR='mythwrought-world-ascension-v81';
export const WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR='mythwrought-world-ascension-v82';
export const WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR='mythwrought-world-ascension-v83';
export const WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR='mythwrought-world-ascension-v89';
export const WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR='mythwrought-world-ascension-v94';
export const WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR='mythwrought-world-ascension-v95';
export const WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR='mythwrought-world-ascension-v96';
export const WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR='mythwrought-world-ascension-v121';
export const WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR='mythwrought-world-ascension-v122';
export const WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR='mythwrought-world-ascension-v123';
export const WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR='mythwrought-world-ascension-v124';
export const isNaturalGatewayFrontierGenerator=generator=>generator===WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR||
  generator===WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR;
export const WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR='mythwrought-world-ascension-v98';
export const WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR='mythwrought-world-ascension-v104';
export const WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR='mythwrought-world-ascension-v119';
export const usesSurveyedAetherwildsPrismAndMire=generator=>generator===WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR||
  generator===WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR;
export const usesSurveyedAetherwildsRegionalWildlife=generator=>generator===WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR||
  usesSurveyedAetherwildsPrismAndMire(generator);
export const usesSurveyedAetherwildsSeedPropagation=generator=>generator===WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR||usesSurveyedAetherwildsRegionalWildlife(generator);
export const usesSurveyedAetherwildsFungalTrial=generator=>generator===WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR||generator===WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR||
  usesSurveyedAetherwildsSeedPropagation(generator);
export const WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR='mythwrought-world-ascension-v78';
export const WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR='mythwrought-world-ascension-v77';
export const usesSurveyedAetherwildsWillow=generator=>generator===WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR||usesSurveyedAetherwildsFungalTrial(generator);
export const usesSurveyedAetherwildsWildlife=generator=>generator===WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR||generator===WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR||
  usesSurveyedAetherwildsWillow(generator);
export const isSurveyedAetherwildsGenerator=generator=>generator===WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR||
  usesSurveyedAetherwildsWildlife(generator);
export const isSurveyedFrontierGenerator=generator=>generator===WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR||
  generator===WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR||generator===WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR||
  isNaturalGatewayFrontierGenerator(generator)||
  generator===WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR||generator===WORLD_ASCENSION_NEEDLEWALK_GENERATOR||
  generator===WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR||generator===WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR||
  generator===WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR||
  generator===WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR||generator===WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR||
  generator===WORLD_ASCENSION_LATTICE_SOUND_GENERATOR||generator===WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR||
  generator===WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR||generator===WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR||
  generator===WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR||spillwaysByGenerator.has(generator)||
  generator===WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR||generator===WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR||
  generator===WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR||archipelagoForWorldGenerator(generator)!==null||archipelagoForestForGenerator(generator)!==null||landformForWorldGenerator(generator)!==null||structureForWorldGenerator(generator)!==null||frontierCavernForGenerator(generator)!==null||frontierDungeonForGenerator(generator)!==null||archipelagoBotanyForGenerator(generator)!==null;
export const isGleamstepHarvestGenerator=generator=>generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR||
  isSurveyedFrontierGenerator(generator);
export const isGeneratedSporeGenerator=generator=>generator===WORLD_ASCENSION_GENERATED_SPORE_GENERATOR||
  generator===WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR;
export const isGeneratedReliquaryGenerator=generator=>generator===WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR||
  isGeneratedSporeGenerator(generator);
export const isGeneratedGatewayGenerator=generator=>generator===WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR||
  generator===WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR||isNaturalGatewayFrontierGenerator(generator)||
  generator===WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR||
  generator===WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR||
  isSurveyedAetherwildsGenerator(generator)||isGeneratedReliquaryGenerator(generator);
export const isExtendedDungeonGenerator=generator=>generator===WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR||
  generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||
  generator===WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR||generator===WORLD_ASCENSION_GLEAMSTEP_GENERATOR||
  generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR||isSurveyedFrontierGenerator(generator)||
  isGeneratedGatewayGenerator(generator);
export const isGeneratedDungeonGenerator=generator=>generator===WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR||
  isExtendedDungeonGenerator(generator);
export const isFullUnderworldGenerator=generator=>
  generator===WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR||isGeneratedDungeonGenerator(generator);
export const isConnectedUnderworldGenerator=generator=>
  generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR||isFullUnderworldGenerator(generator);
export const isAetherwildsRelicGenerator=generator=>
  generator===WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR||generator===WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR||
  isConnectedUnderworldGenerator(generator);
export const isAetherwildsGatewayGenerator=generator=>generator===WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR||
  isAetherwildsRelicGenerator(generator);
export const isWorldAscensionGenerator=generator=>generator===WORLD_ASCENSION_GENERATOR||
  generator===WORLD_ASCENSION_PEAKS_GENERATOR||generator===WORLD_ASCENSION_SANDS_GENERATOR||
  generator===WORLD_ASCENSION_WILDS_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR||
  generator===WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR||generator===WORLD_ASCENSION_OASIS_GENERATOR||
  generator===WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR||generator===WORLD_ASCENSION_LOST_TEMPLE_GENERATOR||
  generator===WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR||generator===WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR||
  generator===WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR||generator===WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR||
  generator===WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR||generator===WORLD_ASCENSION_WILDS_STARFALL_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR||generator===WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR||
  generator===WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR||
  generator===WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR||
  generator===WORLD_ASCENSION_ECHOING_HALL_GENERATOR||
  generator===WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR||
  generator===WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR||
  generator===WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR||generator===WORLD_ASCENSION_WORLDSCAR_GENERATOR||
  generator===WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR||generator===WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR||
  generator===WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR||generator===WORLD_ASCENSION_DEEP_STAIR_GENERATOR||
  generator===WORLD_ASCENSION_LOWEST_STAIR_GENERATOR||isAetherwildsGatewayGenerator(generator);
export const isVeilreachGenerator=generator=>generator===VEILREACH_V1_GENERATOR||generator===VEILREACH_GENERATOR||
  isWorldAscensionGenerator(generator);
export const usesMountainV8Terrain=generator=>generator===M8_MOUNTAIN_GENERATOR||isVeilreachGenerator(generator);
export const SNOW_WIND_RENDER_TAG=44; // Render-only, never a block ID.
export const isEnvironmentGenerator=generator=>generator===M7_ENVIRONMENT_GENERATOR||generator===ENCHANTED_P2_GENERATOR||generator===SNOW_P1_GENERATOR;
export const ENVIRONMENT_GROUND=Object.freeze({
  slate:400,scree:401,gneiss:402,woodlandLoam:403,woodlandPeat:404,woodlandMoss:405,
  coldNeedles:406,snowyNeedles:407,aetherBark:408,aetherLeaves:409,moonLeaves:410
});
const materials=new Map([
  [ENVIRONMENT_GROUND.slate, ['Mountain slate',[.36,.40,.43]]],
  [ENVIRONMENT_GROUND.scree, ['Weathered scree',[.46,.43,.40]]],
  [ENVIRONMENT_GROUND.gneiss, ['Pale ridge gneiss',[.56,.54,.51]]],
  [ENVIRONMENT_GROUND.woodlandLoam, ['Aether woodland loam',[.29,.23,.34]]],
  [ENVIRONMENT_GROUND.woodlandPeat, ['Deep woodland peat',[.25,.19,.29]]],
  [ENVIRONMENT_GROUND.woodlandMoss, ['Moonlit woodland moss',[.28,.37,.32]]],
  [ENVIRONMENT_GROUND.coldNeedles, ['Winter conifer needles',[.23,.39,.37]]],
  [ENVIRONMENT_GROUND.snowyNeedles, ['Snow-laden conifer needles',[.74,.86,.89]]],
  [ENVIRONMENT_GROUND.aetherBark, ['Aether bark',[.35,.24,.33]]],
  [ENVIRONMENT_GROUND.aetherLeaves, ['Aether canopy',[.41,.38,.56]]],
  [ENVIRONMENT_GROUND.moonLeaves, ['Moonleaf canopy',[.44,.60,.55]]]
].map(([id,[name,color]])=>[id,Object.freeze({name,color:Object.freeze(color)})]));
export const environmentGround=id=>materials.get(id);
