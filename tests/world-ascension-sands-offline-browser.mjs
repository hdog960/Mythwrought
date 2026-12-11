import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { GAME_RELEASE } from '../src/app-update.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { NAVIGATION_LANDMARK_STORAGE_PREFIX } from '../src/navigation00/navigation-observation-catalog.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { expandTerrainStorage } from '../src/terrain-save-runs.mjs';
import { ENVIRONMENT_GROUND, WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR,
  WORLD_ASCENSION_WILDS_GENERATOR, WORLD_ASCENSION_FROSTBOUND_GENERATOR, WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR,
  WORLD_ASCENSION_OASIS_GENERATOR, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR,
  WORLD_ASCENSION_LOST_TEMPLE_GENERATOR, WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR,
  WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR, WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR,
  WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR, WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR,
  WORLD_ASCENSION_WILDS_STARFALL_GENERATOR, WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR, WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR, WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR, WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR, WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR, WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR, WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR,
  WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR, WORLD_ASCENSION_ECHOING_HALL_GENERATOR,
  WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR, WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR, WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR,
  WORLD_ASCENSION_WORLDSCAR_GENERATOR, WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR,
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR,
  WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../src/environment-ground.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { BIOME_PROFILE_SUFFIX } from '../src/manual-biomes/profile-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { buttonMushroomGeneration, buttonMushroomItem } from '../src/age-of-harvest/button-mushroom-sites.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..');
const scope = '/Mythwrought/';
const fixture = '/prepare-test-profiles';
const frostAtlas = process.argv.includes('--frost-atlas');
const sandstoneArch = process.argv.includes('--sandstone-arch');
const lostOasis = process.argv.includes('--lost-oasis');
const desertDiscoveries = process.argv.includes('--desert-discoveries');
const frostfire = process.argv.includes('--frostfire-shrine');
const lostTemple = process.argv.includes('--lost-temple');
const hollowSun = process.argv.includes('--hollow-sun');
const twinMaw = process.argv.includes('--twin-maw');
const wildsCanopy = process.argv.includes('--wilds-canopy');
const wildsUncommon = process.argv.includes('--wilds-uncommon');
const wildsObservatory = process.argv.includes('--wilds-observatory');
const wildsStarfall = process.argv.includes('--wilds-starfall');
const brokenCrown = process.argv.includes('--broken-crown');
const frostboundPasses = process.argv.includes('--frostbound-passes');
const mammothGraveyard = process.argv.includes('--mammoth-graveyard');
const frostboundLabyrinth = process.argv.includes('--frostbound-labyrinth');
const frostboundTomb = process.argv.includes('--frostbound-tomb');
const frostboundCathedral = process.argv.includes('--frostbound-cathedral');
const frostboundTempleGlacier = process.argv.includes('--frostbound-temple-glacier');
const frostboundGrove = process.argv.includes('--frostbound-grove');
const frostboundScenery = process.argv.includes('--frostbound-scenery');
const frostboundDebris = process.argv.includes('--frostbound-debris');
const frostboundRoster = process.argv.includes('--frostbound-roster');
const frostboundForest = process.argv.includes('--frostbound-forest');
const frostboundTallForest = process.argv.includes('--frostbound-tall-forest');
const glassCathedral = process.argv.includes('--glass-cathedral');
const echoingHall = process.argv.includes('--echoing-hall');
const crystalSanctuary = process.argv.includes('--crystal-sanctuary');
const vaultOfStone = process.argv.includes('--vault-of-stone');
const sleepingColossus = process.argv.includes('--sleeping-colossus');
const worldscar = process.argv.includes('--worldscar');
const middleStair = process.argv.includes('--middle-stair');
const deepStair = process.argv.includes('--deep-stair');
const alphaPreviewJournal = process.argv.includes('--alpha-preview-journal');
const alphaPreviewRepeat = process.argv.includes('--alpha-preview-passages-repeat');
const alphaPreviewCompletion = process.argv.includes('--alpha-preview-passages-complete') || alphaPreviewRepeat;
const alphaPreviewCanonicalTrap = process.argv.includes('--alpha-preview-canonical-trap');
const alphaPreviewLanding = process.argv.includes('--alpha-preview-underworld-landing');
const alphaConclaveCrossing = process.argv.includes('--alpha-conclave-crossing');
const alphaExpeditionCrossing = process.argv.includes('--alpha-expedition-crossing');
const startupTimeout = Number(process.env.MYTHWROUGHT_STARTUP_PROBE_MS || 120000);
assert.ok(Number.isSafeInteger(startupTimeout) && startupTimeout > 0, 'Invalid startup probe timeout');
const oreTimeout = Number(process.env.MYTHWROUGHT_ORE_PROBE_MS || 30000);
assert.ok(Number.isSafeInteger(oreTimeout) && oreTimeout > 0, 'Invalid ore probe timeout');
const signedAlphaPreview = alphaPreviewJournal || alphaPreviewCompletion || alphaPreviewCanonicalTrap ||
  alphaPreviewLanding || alphaConclaveCrossing || alphaExpeditionCrossing;
const forgottenDepthsSharedJournal = process.argv.includes('--forgotten-depths-shared-journal') || alphaPreviewJournal;
const caveSurveyorUnlock = process.argv.includes('--cave-surveyor-unlock');
const caveSurveyorRepeat = process.argv.includes('--cave-surveyor-repeat');
const caveSurveyorWalk = process.argv.includes('--cave-surveyor-walk') || caveSurveyorRepeat;
const firstDescentQuest = process.argv.includes('--first-descent-quest') || forgottenDepthsSharedJournal || caveSurveyorUnlock || caveSurveyorWalk;
const forgottenPassages = process.argv.includes('--forgotten-passages') || alphaPreviewCompletion;
const forgottenDepthsLoot = process.argv.includes('--forgotten-depths-loot');
const forgottenDepthsReward = process.argv.includes('--forgotten-depths-reward') || forgottenDepthsLoot;
const forgottenDepthsGate = process.argv.includes('--forgotten-depths-gate') || forgottenDepthsReward;
const forgottenDepthsWeighted = process.argv.includes('--forgotten-depths-weighted');
const forgottenDepthsStair = process.argv.includes('--forgotten-depths-stair') || forgottenDepthsWeighted;
const forgottenDepthsWalkway = process.argv.includes('--forgotten-depths-walkway');
const forgottenDepthsPuzzle = process.argv.includes('--forgotten-depths-puzzle');
const forgottenDepthsMap = process.argv.includes('--forgotten-depths-map');
const forgottenDepthsRoute = process.argv.includes('--forgotten-depths-route');
const forgottenDepthsFrostDamage = process.argv.includes('--forgotten-depths-frost-damage');
const forgottenDepthsArcDamage = process.argv.includes('--forgotten-depths-arc-damage');
const forgottenDepthsTrap = process.argv.includes('--forgotten-depths-trap') || forgottenDepthsFrostDamage;
const forgottenDepthsBuild = process.argv.includes('--forgotten-depths-build');
const forgottenDepthsCamp = process.argv.includes('--forgotten-depths-camp');
const forgottenDepthsRetraction = process.argv.includes('--forgotten-depths-retraction');
const forgottenDepthsPlatform = process.argv.includes('--forgotten-depths-platform');
const forgottenDepthsGravity = process.argv.includes('--forgotten-depths-gravity');
const forgottenDepthsAlarm = process.argv.includes('--forgotten-depths-alarm');
const forgottenDepthsAmbush = process.argv.includes('--forgotten-depths-ambush');
const forgottenDepthsDefeat = process.argv.includes('--forgotten-depths-defeat');
const forgottenDepthsRender = process.argv.includes('--forgotten-depths-render');
const forgottenDepthsLiveCombat = process.argv.includes('--forgotten-depths-live-combat');
const forgottenDepthsDirk = process.argv.includes('--forgotten-depths-dirk');
const forgottenDepthsKeeperLoot = process.argv.includes('--forgotten-depths-keeper-loot') || forgottenDepthsDirk;
const forgottenDepthsKeeper = process.argv.includes('--forgotten-depths-keeper') || forgottenDepthsKeeperLoot;
const forgottenDepthsKeeperHall = process.argv.includes('--forgotten-depths-keeper-hall');
const forgottenDepthsWorkshop = process.argv.includes('--forgotten-depths-workshop');
const forgottenDepthsHover = process.argv.includes('--forgotten-depths-hover');
const forgottenDepthsArchivistLoot = process.argv.includes('--forgotten-depths-archivist-loot');
const forgottenDepthsArchivist = process.argv.includes('--forgotten-depths-archivist') || forgottenDepthsArchivistLoot;
const forgottenDepthsBoss = process.argv.includes('--forgotten-depths-boss') || forgottenDepthsArchivist;
const forgottenDepthsWeapon = process.argv.includes('--forgotten-depths-weapon');
const forgottenDepthsBossEquip = process.argv.includes('--forgotten-depths-boss-equip') || forgottenDepthsWeapon;
const forgottenDepthsBossLoot = process.argv.includes('--forgotten-depths-boss-loot') || forgottenDepthsBossEquip || forgottenDepthsArchivistLoot;
const forgottenDepthsFlood = process.argv.includes('--forgotten-depths-flood') || forgottenDepthsPlatform;
const forgottenDepthsSecondEntrance = process.argv.includes('--forgotten-depths-second-entrance');
const forgottenDepthsConclaveSecret = process.argv.includes('--forgotten-depths-conclave-secret');
const forgottenDepthsSecondWorld = forgottenDepthsSecondEntrance || forgottenDepthsArchivist || forgottenDepthsConclaveSecret || alphaPreviewCanonicalTrap;
const forgottenDepthsDiscovery = process.argv.includes('--forgotten-depths-discovery') || forgottenPassages ||
  forgottenDepthsGate || forgottenDepthsStair || forgottenDepthsWalkway || forgottenDepthsPuzzle || forgottenDepthsMap ||
  forgottenDepthsRoute || forgottenDepthsTrap || forgottenDepthsArcDamage || forgottenDepthsBuild || forgottenDepthsCamp || forgottenDepthsRetraction ||
  forgottenDepthsFlood || forgottenDepthsGravity || forgottenDepthsAlarm || forgottenDepthsAmbush || forgottenDepthsDefeat ||
  forgottenDepthsRender || forgottenDepthsLiveCombat || forgottenDepthsKeeper || forgottenDepthsKeeperHall || forgottenDepthsWorkshop || forgottenDepthsHover ||
  forgottenDepthsBoss || forgottenDepthsBossLoot || forgottenDepthsSecondEntrance || forgottenDepthsConclaveSecret || forgottenDepthsSharedJournal || alphaPreviewCanonicalTrap;
const forgottenDepthsEntrance = process.argv.includes('--forgotten-depths-entrance') || forgottenDepthsDiscovery;
const lowestStair = process.argv.includes('--lowest-stair') || firstDescentQuest || forgottenDepthsEntrance || alphaPreviewLanding;
const lowestGallery = process.argv.includes('--lowest-gallery');
const aetherwildsGateway = process.argv.includes('--aetherwilds-gateway');
const aetherwildsArrival = process.argv.includes('--aetherwilds-arrival');
const aetherwildsCave = process.argv.includes('--aetherwilds-cave');
const aetherwildsReliquary = process.argv.includes('--aetherwilds-reliquary');
const aetherwildsWindTrial = process.argv.includes('--aetherwilds-wind-trial');
const aetherwildsCloudGallery = process.argv.includes('--aetherwilds-cloud-gallery');
const aetherwildsGaleSanctum = process.argv.includes('--aetherwilds-gale-sanctum');
const aetherwildsWhisperBridge = process.argv.includes('--aetherwilds-whisper-bridge');
const aetherwildsWindArchive = process.argv.includes('--aetherwilds-wind-archive');
const aetherwildsWindReturn = process.argv.includes('--aetherwilds-wind-return');
const aetherwildsWindCouncil = process.argv.includes('--aetherwilds-wind-council');
const aetherwildsWindObservatory = process.argv.includes('--aetherwilds-wind-observatory');
const aetherwildsWindVault = process.argv.includes('--aetherwilds-wind-vault');
const aetherwildsRootMaze = process.argv.includes('--aetherwilds-root-maze');
const aetherwildsCanopyGallery = process.argv.includes('--aetherwilds-canopy-gallery');
const aetherwildsHeartwoodSanctum = process.argv.includes('--aetherwilds-heartwood-sanctum');
const aetherwildsSporeTrial = process.argv.includes('--aetherwilds-spore-trial');
const aetherwildsFungalRooms = process.argv.includes('--aetherwilds-fungal-rooms');
const aetherwildsRegionalTrials = process.argv.includes('--aetherwilds-regional-trials');
const aetherwildsRegionalRooms = process.argv.includes('--aetherwilds-regional-rooms');
const aetherwildsRegionalCrossings = process.argv.includes('--aetherwilds-regional-crossings');
const aetherwildsRegionalArchives = process.argv.includes('--aetherwilds-regional-archives');
const aetherwildsRegionalReservoirs = process.argv.includes('--aetherwilds-regional-reservoirs');
const aetherwildsRegionalCouncils = process.argv.includes('--aetherwilds-regional-councils');
const aetherwildsRegionalWorkshops = process.argv.includes('--aetherwilds-regional-workshops');
const aetherwildsVerdantDuo = process.argv.includes('--aetherwilds-verdant-duo');
const skyRegionalSample = process.argv.includes('--aetherwilds-all-sky-routes');
const skyCatalogSample = process.argv.includes('--aetherwilds-complete-aerial-catalog');
const aetherwildsSkyTravel = skyCatalogSample || skyRegionalSample || process.argv.includes('--aetherwilds-sky-travel');
const aetherwildsSavannahLandmarks = process.argv.includes('--aetherwilds-savannah-landmarks');
const civicBuildingCases = [
  {
    flag: '--aetherwilds-civic-buildings', fixture: 'aetherwilds-savannah-special-browser.json',
    sites: [
      { name: 'Mycelial drill hall', start: [-1772, 39, -1557], z: -1544.8 },
      { name: 'Facet record house', start: [-1769, 33, -2493], z: -2483.8 },
    ],
  },
  {
    flag: '--aetherwilds-later-civic-buildings', fixture: 'aetherwilds-civic-buildings-browser.json',
    sites: [
      { name: 'Wind forge court', start: [-1840, 30, -2135], z: -2128.8 },
      { name: 'Titan memorial', start: [-2502, 27, -2715], z: -2701.8 },
    ],
  },
  {
    flag: '--aetherwilds-early-civic-buildings', fixture: 'aetherwilds-later-civic-buildings-browser.json',
    sites: [
      { name: 'Cloud signal station', start: [-1960, 33, -1897], z: -1886.8 },
      { name: 'Dune apothecary', start: [-2598, 37, -2893], z: -2886.8 },
    ],
  },
  {
    flag: '--aetherwilds-complete-surface-catalog', fixture: 'aetherwilds-early-civic-buildings-browser.json',
    sites: [
      { name: 'Windward shelter', start: [-2104, 24, -1966], z: -1956.9 },
      { name: 'Spore library', start: [-2108, 28, -1048], z: -1040.8 },
    ],
  },
  {
    flag: '--aetherwilds-underground-catalog', fixture: 'aetherwilds-aerial-catalog-browser.json',
    sites: [
      { name: 'Wind crypt', start: [-1397, -50, -2264], walk: [0, 'z', 1, -2258.1] },
      { name: 'Root cistern', start: [-949, -64, -484], walk: [-Math.PI / 2, 'x', -1, -955.9] },
    ],
  },
  {
    flag: '--aetherwilds-complete-underground-catalog', fixture: 'aetherwilds-underground-catalog-browser.json',
    sites: [
      { name: 'Drowned archive', start: [1384, -70, 536], walk: [Math.PI / 2, 'x', 1, 1407.2] },
    ],
  },
];
const civicBuildingCase = civicBuildingCases.find(scenario => process.argv.includes(scenario.flag));
const wildlifeHabitatCases = [
  {
    flag: '--aetherwilds-batch-two-live', previous: 'aetherwilds-verdant-duo-browser.json', capacity: 22,
    sites: [
      { species: 'aw:root-tortoise', point: [-2130, 42, -1748], motion: 'walk', vertices: 180,
        defense: { point: [-2146, 41, -1748], intent: 'withdraw-shell' } },
      { species: 'aw:veil-moth', point: [-848, 37, -653], motion: 'fly', vertices: 144 },
      { species: 'aw:suncrest-hunter', point: [-2210, 36, -2418], motion: 'walk', vertices: 216 },
    ],
  },
  {
    flag: '--aetherwilds-batch-three-live', previous: 'aetherwilds-batch-two-live-browser.json', capacity: 34,
    sites: [
      { species: 'aw:dewback', point: [-1994, 31, -2005], motion: 'walk', vertices: 180,
        defense: { point: [-2010, 32, -2005], intent: 'curl-defend' } },
      { species: 'aw:bramble-kite', point: [-1953, 33, -2093], motion: 'fly', vertices: 144 },
      { species: 'aw:lament-owl', point: [-735, 18, -619], motion: 'fly', vertices: 144 },
    ],
  },
  {
    flag: '--aetherwilds-batches-four-five', previous: 'aetherwilds-batch-three-browser.json', capacity: 58,
    sites: [
      { species: 'aw:mirror-finch', point: [-2011, 35, -2544], motion: 'fly', vertices: 144 },
      { species: 'aw:amber-gecko', point: [-2231, 33, -2454], motion: 'walk', vertices: 180 },
      { species: 'aw:dune-hammer', point: [-2180, 38, -2454], motion: 'walk', vertices: 180 },
    ],
  },
  {
    flag: '--aetherwilds-complete-wildlife', previous: 'aetherwilds-batches-four-five-browser.json', capacity: 124,
    sites: [
      { species: 'aw:sap-jaw', point: [-2199, 33, -1692], motion: 'walk', vertices: 216 },
      { species: 'aw:sun-vulture', point: [-2384, 28, -2343], motion: 'fly', vertices: 180 },
      { species: 'aw:aurora-wyrm', point: [-2113, 45, -2624], motion: 'fly', vertices: 216 },
    ],
  },
];
const wildlifeHabitatCase = wildlifeHabitatCases.find(scenario => process.argv.includes(scenario.flag));
const aetherwildsSkyStructures = process.argv.includes('--aetherwilds-sky-structures');
const aetherwildsElevatedSites = process.argv.includes('--aetherwilds-elevated-sites');
const aetherwildsCatchments = process.argv.includes('--aetherwilds-catchments');
const aetherwildsCanopyAid = process.argv.includes('--aetherwilds-canopy-aid');
const aetherwildsLeafWeaving = process.argv.includes('--aetherwilds-leaf-weaving');
const aetherwildsSeedExchange = process.argv.includes('--aetherwilds-seed-exchange');
const aetherwildsArchivist = process.argv.includes('--aetherwilds-archivist');
const aetherwildsElderwoodWorkers = process.argv.includes('--aetherwilds-elderwood-workers');
const aetherwildsElderwoodWorkplaces = process.argv.includes('--aetherwilds-elderwood-workplaces');
const aetherwildsRegionalFinalLoops = process.argv.includes('--aetherwilds-regional-final-loops');
const aetherwildsGpuRecovery = process.argv.includes('--aetherwilds-gpu-recovery');
const recorderContextLoss = process.argv.includes('--recorder-context-loss');
assert.ok(!recorderContextLoss || aetherwildsGpuRecovery, 'Use --recorder-context-loss with --aetherwilds-gpu-recovery');
const aetherwildsFirstPair = process.argv.includes('--aetherwilds-first-pair');
const aetherwildsGlider = process.argv.includes('--aetherwilds-glider');
const aetherwildsBarkLantern = process.argv.includes('--aetherwilds-bark-lantern');
const aetherwildsWildlifeSave = process.argv.includes('--aetherwilds-wildlife-save');
const aetherwildsPrismHopper = process.argv.includes('--aetherwilds-prism-hopper');
const aetherwildsCanonicalHealth = process.argv.includes('--aetherwilds-canonical-health');
const aetherwildsSporeSkitter = process.argv.includes('--aetherwilds-spore-skitter');
const aetherwildsHostileRoster = process.argv.includes('--aetherwilds-hostile-roster');
const aetherwildsCreatureStrike = process.argv.includes('--aetherwilds-creature-strike');
const aetherwildsPosition = process.argv.includes('--aetherwilds-position');
const aetherwildsHarvest = process.argv.includes('--aetherwilds-harvest');
const aetherwildsLilyHarvest = process.argv.includes('--aetherwilds-lantern-lily-harvest');
const aetherwildsNaturalMining = process.argv.includes('--aetherwilds-natural-mining');
const aetherwildsWillow = process.argv.includes('--aetherwilds-willow-cutting');
const aetherwildsRosebell = process.argv.includes('--aetherwilds-rosebell-regrowth');
const aetherwildsSeedPropagation = process.argv.includes('--aetherwilds-seed-propagation');
const aetherwildsSignedRosebell = process.argv.includes('--aetherwilds-signed-rosebell');
const aetherwildsStream = process.argv.includes('--aetherwilds-stream');
const aetherwildsField = aetherwildsCave || aetherwildsReliquary || aetherwildsWindTrial || aetherwildsCloudGallery ||
  aetherwildsGaleSanctum || aetherwildsWhisperBridge || aetherwildsWindArchive || aetherwildsWindReturn || aetherwildsWindCouncil ||
  aetherwildsWindObservatory || aetherwildsWindVault ||
  aetherwildsRootMaze || aetherwildsCanopyGallery || aetherwildsHeartwoodSanctum || aetherwildsSporeTrial ||
  aetherwildsFungalRooms || aetherwildsRegionalTrials || aetherwildsRegionalRooms || aetherwildsRegionalCrossings ||
  aetherwildsRegionalArchives || aetherwildsRegionalReservoirs || aetherwildsRegionalCouncils || aetherwildsRegionalWorkshops ||
  aetherwildsRegionalFinalLoops || aetherwildsElderwoodWorkplaces || aetherwildsElderwoodWorkers ||
  aetherwildsArchivist || aetherwildsSeedExchange || aetherwildsLeafWeaving || aetherwildsCanopyAid ||
  aetherwildsCatchments || aetherwildsElevatedSites || aetherwildsSkyStructures || aetherwildsVerdantDuo || aetherwildsSkyTravel || aetherwildsSavannahLandmarks ||
  Boolean(civicBuildingCase) || Boolean(wildlifeHabitatCase) ||
  aetherwildsGpuRecovery || aetherwildsGlider || aetherwildsBarkLantern ||
  aetherwildsWildlifeSave || aetherwildsPrismHopper || aetherwildsSporeSkitter || aetherwildsHostileRoster ||
  aetherwildsCreatureStrike || aetherwildsPosition || aetherwildsLilyHarvest ||
  aetherwildsNaturalMining || aetherwildsWillow || aetherwildsRosebell || aetherwildsSeedPropagation;
const aetherwildsCrossing = aetherwildsField || aetherwildsCanonicalHealth || aetherwildsFirstPair || aetherwildsSignedRosebell ||
  aetherwildsHarvest || aetherwildsStream || process.argv.includes('--aetherwilds-crossing');
const aetherwildsPair = process.argv.includes('--aetherwilds-pair');
const aetherwildsRod = aetherwildsPair || process.argv.includes('--aetherwilds-rod');
const aetherwildsOre = aetherwildsRod || process.argv.includes('--aetherwilds-ore');
const aetherwildsConclave = process.argv.includes('--aetherwilds-conclave') || alphaConclaveCrossing;
const trailRationHandcraft = process.argv.includes('--trail-ration-handcraft');
const trailRationConsumption = process.argv.includes('--trail-ration-consumption');
const trailRationRepeat = process.argv.includes('--trail-ration-repeat');
const buttonMushroomForage = process.argv.includes('--button-mushroom-forage') || trailRationHandcraft || trailRationConsumption || trailRationRepeat;
const aetherwildsSecondSigned = process.argv.includes('--aetherwilds-second-signed-gateway') || aetherwildsConclave;
const aetherwildsRelic = alphaExpeditionCrossing || aetherwildsSecondSigned || aetherwildsCrossing || aetherwildsArrival || aetherwildsOre ||
  process.argv.includes('--aetherwilds-relic');
const gatewayWitness = aetherwildsGateway ? JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-v42-gateway-native.json', import.meta.url), 'utf8')) : null;
const deepRoute = deepStair || lowestStair;
const deepEvidence = lowestStair ? 'underworld-mounted-lowest-stair-native.json' : 'underworld-mounted-deep-stair-native.json';
const deepWitness = deepRoute ? JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/' + deepEvidence, import.meta.url), 'utf8'))
  .results.find(row => row.seed === (forgottenDepthsSecondWorld ? -743 : 180)).mining : null;
const lowestLandingWitness = alphaPreviewLanding ? JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/v43-lowest-landing-native.json', import.meta.url), 'utf8'))
  .observed.find(row => row.seed === 180) : null;
const lowestGalleryWitness = lowestGallery ? JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/v44-lowest-gallery-native.json', import.meta.url), 'utf8'))
  .results.find(row => row.seed === 180 && row.galleryMounted) : null;
const nearbyUnderworld = process.argv.includes('--nearby-underworld');
const sceneryRemoval = frostboundScenery || frostboundDebris || frostboundRoster;
const wildsMonument = wildsObservatory || wildsStarfall;
const mineFromWalk = lostTemple || hollowSun || twinMaw || wildsCanopy || wildsUncommon || wildsMonument ||
  brokenCrown || frostboundPasses || mammothGraveyard || frostboundLabyrinth || frostboundTomb || frostboundCathedral || frostboundTempleGlacier || frostboundGrove || glassCathedral || echoingHall || crystalSanctuary || vaultOfStone || sleepingColossus || worldscar || nearbyUnderworld || middleStair || deepRoute || aetherwildsGateway;
const basinSeed = lowestGallery || buttonMushroomForage ? 180 : aetherwildsSecondSigned || aetherwildsSignedRosebell || forgottenDepthsSecondWorld ? -743 : aetherwildsRelic ? 19 : nearbyUnderworld || middleStair || deepRoute || aetherwildsGateway ? 180 : worldscar ? -743 : sleepingColossus ? 10301 : vaultOfStone ? -743 : crystalSanctuary || echoingHall ? 10301 : glassCathedral ? -743 : frostboundTallForest ? 5 : frostboundRoster ? -84 : sceneryRemoval || frostboundGrove || frostboundForest ? -28480 : frostboundTempleGlacier ? 5 : frostboundCathedral ? 24 : frostboundLabyrinth ? -77 : frostboundPasses || frostboundTomb ? -28480 :
  brokenCrown || mammothGraveyard ? -2026 : frostfire || wildsCanopy ? 19777 :
  wildsUncommon ? -88 : lostOasis ? 10301 : frostAtlas || desertDiscoveries || hollowSun || twinMaw || wildsMonument ? 42 : -743,
  historicSeed = brokenCrown || mammothGraveyard ? 2048 : 2026;
const floor = [619, 5, -108], refill = [619, 6, -108], approach = [620, 6, -108];
const historicEdit = [450, 256, 450, 3];
const wilds = process.argv.includes('--wilds');
const frostbound = process.argv.includes('--frostbound');
assert.ok([wilds, frostbound, frostAtlas, sandstoneArch, lostOasis, desertDiscoveries, frostfire, lostTemple, hollowSun, twinMaw,
  wildsCanopy, wildsUncommon, wildsObservatory, wildsStarfall, brokenCrown, frostboundPasses, mammothGraveyard,
  frostboundLabyrinth, frostboundTomb, frostboundCathedral, frostboundTempleGlacier, frostboundGrove, frostboundScenery,
  frostboundDebris, frostboundRoster, frostboundForest, frostboundTallForest, glassCathedral, echoingHall, crystalSanctuary,
  vaultOfStone, sleepingColossus, worldscar, nearbyUnderworld, middleStair, deepStair, lowestStair, aetherwildsGateway,
  aetherwildsRelic, buttonMushroomForage, lowestGallery].filter(Boolean).length <= 1);
const landmark = aetherwildsGateway ? { name: 'Aetherwilds gateway', cell: gatewayWitness.mounted.cell,
  material: gatewayWitness.mounted.original, walkFrom: [141, -30, 120], approach: [141, -30, 124],
  generator: WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR } :
  deepRoute ? { name: lowestStair ? 'Generated Underworld lowest stair' : 'Generated Underworld deep stair',
  cell: deepWitness.wall, material: deepWitness.material, walkFrom: deepWitness.walkFrom, approach: deepWitness.approach,
  generator: lowestStair ? WORLD_ASCENSION_LOWEST_STAIR_GENERATOR : WORLD_ASCENSION_DEEP_STAIR_GENERATOR } :
  middleStair ? { name: 'Generated Underworld middle stair', cell: [382, -63, 129], material: 8,
  walkFrom: [383, -64, 131], approach: [382, -64, 131], generator: WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR } :
  nearbyUnderworld ? { name: 'Nearby Underworld entrance', cell: [-64, -3, 169], material: 3,
  walkFrom: [-65, -5, 171], approach: [-64, -4, 171], generator: WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR } :
  worldscar ? { name: 'The Worldscar', cell: [-673, 25, -101], material: 505,
  walkFrom: [-670, 26, -103], approach: [-670, 24, -100], generator: WORLD_ASCENSION_WORLDSCAR_GENERATOR } :
  sleepingColossus ? { name: 'The Sleeping Colossus', cell: [630, 31, 668], material: 505,
  walkFrom: [635, 29, 670], approach: [630, 29, 670], generator: WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR } :
  vaultOfStone ? { name: 'The Vault of Stone', cell: [-395, 36, -144], material: 504,
  walkFrom: [-391, 35, -156], approach: [-391, 35, -144], generator: WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR } :
  crystalSanctuary ? { name: 'The Crystal Sanctuary', cell: [-390, 55, -25], material: 5,
  walkFrom: [-392, 56, -29], approach: [-392, 55, -25], generator: WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR } :
  echoingHall ? { name: 'The Echoing Hall', cell: [-388, 63, -57], material: 505,
  walkFrom: [-391, 64, -60], approach: [-391, 63, -57], generator: WORLD_ASCENSION_ECHOING_HALL_GENERATOR } :
  glassCathedral ? { name: 'The Glass Cathedral', cell: [-359, 34, 7], material: 5,
  walkFrom: [-362, 32, 3], approach: [-362, 32, 7], generator: WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR } :
  frostboundTallForest ? { name: 'Frostbound Glacier Fir', cell: [-392, 11, 488], material: 370,
  approach: [-394, 11, 488], generator: WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR } :
  frostboundForest ? { name: 'Frostbound silver birch', cell: [1464, 8, 1720], material: 369,
  approach: [1462, 8, 1720], generator: WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR } :
  frostboundGrove ? { name: 'Frostfather Grove', cell: [1480, 11, 1736], material: 4,
  walkFrom: [1473, 10, 1739], approach: [1479, 11, 1739], generator: WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR } :
  frostboundTempleGlacier ? { name: 'Hollow Glacier', cell: [-116, 12, 362], material: 276,
  walkFrom: [-118, 9, 363], approach: [-114, 10, 363], generator: WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR } :
  frostboundCathedral ? { name: 'Cathedral of Eternal Winter', cell: [65, 10, 620], material: 276,
  walkFrom: [68, 10, 616], approach: [65, 9, 616], generator: WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR } :
  frostboundTomb ? { name: 'Frozen Leviathan', cell: [332, 12, 1942], material: 276,
  walkFrom: [325, 9, 1946], approach: [329, 10, 1946], generator: WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR } :
  frostboundLabyrinth ? { name: 'Shattered Spire', cell: [2398, 10, 28], material: 276,
  walkFrom: [2392, 8, 30], approach: [2396, 9, 30], generator: WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR } :
  mammothGraveyard ? { name: 'Mammoth Graveyard', cell: [-1477, 11, 161], material: 276,
  walkFrom: [-1475, 11, 165], approach: [-1475, 10, 161], generator: WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR } :
  frostboundPasses ? { name: 'Frostbound Gateway', cell: [-2240, 11, 867], material: 276,
  walkFrom: [-2238, 10, 873], approach: [-2238, 10, 869], generator: WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR } :
  brokenCrown ? { name: 'Broken Crown', cell: [1613, 11, 1678], material: 276,
  walkFrom: [1608, 11, 1680], approach: [1613, 10, 1680], generator: WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR } :
  frostfire ? { name: 'Frostfire Shrine', cell: [575, 11, 1235], material: 275,
  walkFrom: [573, 8, 1237], approach: [576, 8, 1237], generator: WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR } :
  lostTemple ? { name: 'Lost Temple', cell: [1730, 6, 1185], material: 261,
  walkFrom: [1734, 9, 1175], approach: [1734, 5, 1185], generator: WORLD_ASCENSION_LOST_TEMPLE_GENERATOR } :
  hollowSun ? { name: 'Hollow Sun', cell: [428, 8, -154], material: 262,
  walkFrom: [424, 7, -150], approach: [429, 7, -150], generator: WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR } :
  twinMaw ? { name: 'Twin-Maw Sentinel', cell: [708, 10, 163], material: 261,
  walkFrom: [704, 9, 165], approach: [709, 9, 165], generator: WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR } :
  wildsCanopy ? { name: 'Titanveil', cell: [-45, 8, -587], material: 402,
  walkFrom: [-51, 6, -590], approach: [-47, 7, -590], generator: WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR } :
  wildsUncommon ? { name: 'Hollow Tree Sanctuary', cell: [-137, 7, -757], material: 408,
  walkFrom: [-144, 7, -759], approach: [-139, 7, -759], generator: WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR } :
  wildsObservatory ? { name: 'Amethyst Observatory', cell: [-195, 11, -583], material: 400,
  walkFrom: [-200, 10, -589], approach: [-200, 10, -582], generator: WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR } :
  wildsStarfall ? { name: 'Starfall Altar', cell: [1600, 9, -233], material: 400,
  walkFrom: [1595, 8, -239], approach: [1595, 8, -232], generator: WORLD_ASCENSION_WILDS_STARFALL_GENERATOR } :
  desertDiscoveries ? { name: 'Buried Fragment', cell: [685, 11, 60], material: 262,
  walkFrom: [687, 9, 59], approach: [687, 9, 62], generator: WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR } :
  lostOasis ? { name: 'Lost Oasis', cell: [559, 9, 30], material: 262,
  walkFrom: [560, 6, 31], approach: [560, 6, 34], generator: WORLD_ASCENSION_OASIS_GENERATOR } :
  sandstoneArch ? { name: 'Sandstone Arch', cell: [1729, 15, 1059], material: 262,
  walkFrom: [1732, 12, 1054], approach: [1732, 12, 1057], generator: WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR } :
  frostAtlas ? { name: 'Sleeping Titan', cell: [-359, 12, 674], material: 278,
  approach: [-358, 9, 677], generator: WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR } :
  frostbound ? { name: 'Frozen Worldwyrm', cell: [-187, 13, 543], material: 276,
  approach: [-186, 10, 545], generator: WORLD_ASCENSION_FROSTBOUND_GENERATOR } : wilds ? {
  name: 'Runestone Circle', cell: [-187, 7, -584], material: ENVIRONMENT_GROUND.slate,
  approach: [-190, 7, -586], generator: WORLD_ASCENSION_WILDS_GENERATOR } : null;
const historicV3Seed = 10301;
const templeSection = [[1734, 4, 1185, 261], [1734, 6, 1185, 0], [1734, 8, 1185, 261]];
const firstMaw = { walkFrom: [704, 9, 159], approach: [710, 10, 159] };
const activeGenerator = alphaConclaveCrossing || alphaExpeditionCrossing ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR :
  lowestGallery ? WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR :
  signedAlphaPreview || aetherwildsRelic || buttonMushroomForage ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR : frostboundRoster ? WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR :
  frostboundDebris ? WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR :
  frostboundScenery ? WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR :
  landmark?.generator ?? WORLD_ASCENSION_SANDS_GENERATOR;
const companion = frostboundTempleGlacier ? { name: 'Sunken Temple', seed: 86, cell: [107, 9, 407], material: 276,
  footing: [107, 7, 406, 272], walkFrom: [107, 8, 406], approach: [107, 8, 406],
  swimBanks: [[107, 8, 406], [117, 8, 406]], shelves: [[108, 6, 406, 272], [116, 6, 406, 272]],
  portable: 'frostbound-v24-device-inputs/sunken-temple.json' } :
  frostboundCathedral ? { name: 'Icebound Fortress', seed: 20, cell: [113, 14, 606], material: 276,
  footing: [113, 13, 606, 272], walkFrom: [115, 13, 604], approach: [112, 14, 604],
  portable: 'frostbound-v23-device-inputs/icebound-fortress.json' } :
  frostboundTomb ? { name: "Winter King's Tomb", seed: -142, cell: [82, 9, 657], material: 276,
  footing: [82, 7, 657, 276], walkFrom: [80, 8, 654], approach: [80, 8, 658],
  portable: 'frostbound-v22-device-inputs/winter-kings-tomb.json', casket: [78, 10, 661, 275] } :
  frostboundLabyrinth ? { name: 'Crystal Labyrinth', seed: 19777, cell: [-2229, 13, 24], material: 275,
  footing: [-2229, 11, 24, 272], walkFrom: [-2227, 12, 23], approach: [-2229, 12, 23],
  portable: 'frostbound-v21-device-inputs/crystal-labyrinth.json' } :
  frostboundPasses ? { name: 'Everfrozen Falls', seed: 195, cell: [-164, 7, 541], material: 275, footing: [-164, 8, 540, 272],
    walkFrom: [-167, 6, 544], approach: [-164, 6, 544], portable: 'frostbound-v19-device-inputs/everfrozen-falls.json' } : null;
const fossil = desertDiscoveries ? { name: 'Exposed Fossil', cell: [544, 5, -188], material: 264, approach: [544, 6, -186] } : null;
const historical = alphaExpeditionCrossing ? [
  [180, WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR, historicEdit],
  [-743, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, historicEdit],
] : alphaConclaveCrossing ? [[180, WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR, historicEdit]] :
  lowestGallery ? [[-743, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, historicEdit]] :
  forgottenDepthsSecondEntrance ? [[180, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, historicEdit]] :
  aetherwildsRelic || buttonMushroomForage ? [[historicSeed, WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR, historicEdit]] :
  aetherwildsGateway ? [[historicSeed, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, historicEdit]] :
  lowestStair ? [[historicSeed, WORLD_ASCENSION_DEEP_STAIR_GENERATOR, historicEdit]] :
  deepStair ? [[historicSeed, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, historicEdit]] :
  middleStair ? [[historicSeed, WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR, historicEdit]] :
  nearbyUnderworld ? [[historicSeed, WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR, historicEdit]] :
  worldscar ? [[historicSeed, WORLD_ASCENSION_SLEEPING_COLOSSUS_GENERATOR, historicEdit]] :
  sleepingColossus ? [[historicSeed, WORLD_ASCENSION_PEAKS_VAULT_RIDGE_GENERATOR, historicEdit]] :
  vaultOfStone ? [[historicSeed, WORLD_ASCENSION_PEAKS_SANCTUARIES_GENERATOR, historicEdit]] :
  crystalSanctuary ? [[historicSeed, WORLD_ASCENSION_ECHOING_HALL_GENERATOR, historicEdit]] :
  echoingHall ? [[historicSeed, WORLD_ASCENSION_GLASS_CATHEDRAL_GENERATOR, historicEdit]] :
  glassCathedral ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_TALL_FOREST_GENERATOR, historicEdit]] :
  frostboundTallForest ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_FOREST_GENERATOR, historicEdit]] :
  frostboundForest ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR, historicEdit]] :
  frostboundRoster ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR, historicEdit]] :
  frostboundDebris ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR, historicEdit]] :
  frostboundScenery ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR, historicEdit]] :
  frostboundGrove ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR, historicEdit]] :
  frostboundTempleGlacier ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR, historicEdit]] :
  frostboundCathedral ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR, historicEdit]] :
  frostboundTomb ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR, historicEdit]] :
  frostboundLabyrinth ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR, historicEdit]] :
  mammothGraveyard ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR, historicEdit]] :
  frostboundPasses ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR, historicEdit]] :
  brokenCrown ? [[historicSeed, WORLD_ASCENSION_WILDS_STARFALL_GENERATOR, historicEdit]] :
  frostfire ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR, historicEdit]] :
  wildsStarfall ? [[historicSeed, WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR, historicEdit]] :
  wildsObservatory ? [[historicSeed, WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR, historicEdit]] :
  wildsUncommon ? [[historicSeed, WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR, historicEdit]] :
  wildsCanopy ? [[historicSeed, WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR, historicEdit]] :
  twinMaw ? [[historicSeed, WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR, historicEdit]] :
  hollowSun ? [[historicSeed, WORLD_ASCENSION_LOST_TEMPLE_GENERATOR, historicEdit]] :
  lostTemple ? [[historicSeed, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR, historicEdit]] :
  desertDiscoveries ? [[historicSeed, WORLD_ASCENSION_OASIS_GENERATOR, historicEdit]] :
  lostOasis ? [[historicSeed, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR, historicEdit]] :
  sandstoneArch ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, historicEdit]] :
  frostAtlas ? [[historicSeed, WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR, historicEdit]] :
  frostbound ? [[10301, WORLD_ASCENSION_WILDS_GENERATOR, [152, 8, -730, 0]]] :
  [[historicSeed, WORLD_ASCENSION_PEAKS_GENERATOR, historicEdit]];
if (wilds) historical.unshift([historicV3Seed, WORLD_ASCENSION_SANDS_GENERATOR, historicEdit]);
const portableProfile = lowestGallery || forgottenDepthsSecondWorld || signedAlphaPreview ? null :
  aetherwildsSecondSigned || aetherwildsSignedRosebell ? 'aetherwilds-second-signed-gateway-portable.json' :
  aetherwildsRelic ? 'aetherwilds-v43-device-inputs/relic-site.json' :
  aetherwildsGateway ? 'aetherwilds-v42-device-inputs/gateway.json' :
  lowestStair ? 'underworld-v41-device-inputs/lowest-stair.json' :
  deepStair ? 'underworld-v40-device-inputs/deep-stair.json' :
  middleStair ? 'underworld-v39-device-inputs/middle-stair.json' :
  nearbyUnderworld ? 'underworld-v38-device-inputs/nearby-entrance.json' :
  worldscar ? 'shattered-peaks-v36-device-inputs/worldscar.json' :
  sleepingColossus ? 'shattered-peaks-v35-device-inputs/sleeping-colossus.json' :
  vaultOfStone ? 'shattered-peaks-v34-device-inputs/vault-of-stone.json' :
  crystalSanctuary ? 'shattered-peaks-v33-device-inputs/crystal-sanctuary.json' :
  echoingHall ? 'shattered-peaks-v32-device-inputs/echoing-hall.json' :
  glassCathedral ? 'shattered-peaks-v31-device-inputs/glass-cathedral.json' :
  frostboundTallForest ? 'frostbound-v30-device-inputs/frostbound-glacier-fir.json' :
  frostboundForest ? 'frostbound-v29-device-inputs/frostbound-silver-birch.json' :
  frostboundRoster ? 'frostbound-v28-device-inputs/frostbound-roster.json' :
  frostboundDebris ? 'frostbound-v27-device-inputs/frostbound-debris.json' :
  frostboundScenery ? 'frostbound-v26-device-inputs/frostbound-scenery.json' :
  frostboundGrove ? 'frostbound-v25-device-inputs/frostfather-grove.json' :
  frostboundTempleGlacier ? 'frostbound-v24-device-inputs/hollow-glacier.json' :
  frostboundCathedral ? 'frostbound-v23-device-inputs/cathedral-of-eternal-winter.json' :
  frostboundTomb ? 'frostbound-v22-device-inputs/frozen-leviathan.json' :
  frostboundLabyrinth ? 'frostbound-v21-device-inputs/shattered-spire.json' :
  mammothGraveyard ? 'frostbound-v20-device-inputs/mammoth-graveyard.json' :
  frostboundPasses ? 'frostbound-v19-device-inputs/frostbound-gateway.json' :
  brokenCrown ? 'frostbound-v18-device-inputs/broken-crown.json' :
  frostfire ? 'frostbound-v7-device-inputs/frostfire-shrine.json' : null;
const readPortable = path => readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04', path), 'utf8');
const imports = portableProfile ? { [basinSeed]: await readPortable(portableProfile) } : {};
const gatheredMushrooms = trailRationHandcraft ? JSON.parse(await readPortable('button-mushroom-forage-browser.json')) : null;
const craftedRation = trailRationConsumption || trailRationRepeat ? JSON.parse(await readPortable('trail-ration-handcraft-browser.json')) : null;
const consumedRation = trailRationRepeat ? JSON.parse(await readPortable('trail-ration-consumption-browser.json')) : null;
const verifiedFirstDescent = caveSurveyorUnlock ? JSON.parse(await readPortable('first-descent-v41-browser.json')) : null;
const verifiedCaveSurveyor = caveSurveyorWalk ? JSON.parse(await readPortable(caveSurveyorRepeat ?
  'cave-surveyor-walk-browser.json' : 'cave-surveyor-unlock-browser.json')) : null;
const surveyedCaves = caveSurveyorWalk ? JSON.parse(await readPortable(caveSurveyorRepeat ?
  'cave-surveyor-repeat-v41-native.json' : 'cave-surveyor-v41-native.json')) : null;
const firstDescentScope = JSON.stringify(['world:' + basinSeed, activeGenerator, 'alpha-first-descent']);
const firstDescentPredecessor = verifiedCaveSurveyor ? { version: 1, scope: firstDescentScope,
  revision: verifiedCaveSurveyor.receipts.length,
  state: JSON.stringify({ run: verifiedCaveSurveyor.firstRun, observation: JSON.parse(verifiedCaveSurveyor.receipts[1].outcome),
    completion: { claim: verifiedCaveSurveyor.receipts[2].claim, observationRevision: 2, receiptRevision: 3 },
    survey: verifiedCaveSurveyor.surveyRun,
    ...(caveSurveyorRepeat ? { surveyObservations: verifiedCaveSurveyor.receipts.slice(4, 7).map(row => JSON.parse(row.outcome)),
      surveyCompletion: { claim: verifiedCaveSurveyor.receipts[7].claim, receiptRevision: 8 } } : {}) }),
  receipts: verifiedCaveSurveyor.receipts } : verifiedFirstDescent ? { version: 1,
  scope: firstDescentScope, revision: verifiedFirstDescent.receiptRevision,
  state: JSON.stringify({ run: verifiedFirstDescent.coldJournal, observation: JSON.parse(verifiedFirstDescent.receipts[1].outcome) }),
  receipts: verifiedFirstDescent.receipts } : null;
const fieldScope = JSON.stringify(['world:' + basinSeed, activeGenerator, buttonMushroomGeneration]);
const fieldCraftPredecessor = craftedRation ? JSON.parse(craftedRation.raw) : gatheredMushrooms ? { version: 1, scope: fieldScope, revision: 2,
  state: JSON.stringify({ collected: gatheredMushrooms.receipts.map(row => row.claim), inventory: gatheredMushrooms.inventory }),
  receipts: gatheredMushrooms.receipts } : null;
const fieldMealPredecessor = consumedRation ? { ...fieldCraftPredecessor, revision: consumedRation.meal.revision,
  state: JSON.stringify({ ...JSON.parse(fieldCraftPredecessor.state), inventory: consumedRation.inventory,
    survival: consumedRation.survival, rationConsumed: true }),
  receipts: [...fieldCraftPredecessor.receipts, consumedRation.active, consumedRation.meal] } : null;
const signedRosebellFixture = aetherwildsSignedRosebell ?
  JSON.parse(await readPortable('aetherwilds-second-signed-gateway-browser.json')) : null;
const crossingFixture = signedRosebellFixture ? { ...signedRosebellFixture, worldBytes: signedRosebellFixture.surfaceBytes } :
  aetherwildsCrossing ? JSON.parse(await readPortable('aetherwilds-paired-rod-browser.json')) : null;
if (aetherwildsFirstPair) {
  const { canonical, preservedRecipe } = crossingFixture;
  const state = JSON.parse(canonical.state);
  assert.deepEqual(canonical.receipts[11], preservedRecipe);
  assert.equal(state.inventory['aetherwilds-lightning-rod'], 0);
  delete state.rodInstallation;
  state.inventory['aetherwilds-lightning-rod'] = 1;
  crossingFixture.canonical = { ...canonical, revision: 12, state: JSON.stringify(state),
    receipts: canonical.receipts.slice(0, 12) };
}
if (aetherwildsField) {
  const harvestFixture = JSON.parse(await readPortable('aetherwilds-rosebell-harvest-browser.json'));
  crossingFixture.canonical = harvestFixture.canonical;
}
const windWitness = aetherwildsCloudGallery ? JSON.parse(await readPortable('aetherwilds-wind-trial-browser.json')) : null;
if (windWitness) {
  const lastCompleted = windWitness.receipts.at(-2);
  const { site, gate, bells } = JSON.parse(lastCompleted.outcome);
  assert.equal(bells.progress, 2);
  const old = crossingFixture.canonical;
  crossingFixture.canonical = { ...old, revision: lastCompleted.revision,
    state: JSON.stringify({ ...JSON.parse(old.state), windReliquary: { site, gate, bells },
      aetherwildsPosition: JSON.parse(windWitness.saved.outcome) }),
    receipts: [...old.receipts, ...windWitness.receipts.slice(0, -1)] };
}
if (aetherwildsGaleSanctum) {
  const gallery = JSON.parse(await readPortable('aetherwilds-cloud-gallery-browser.json'));
  crossingFixture.canonical = gallery.canonical;
}
if (aetherwildsGpuRecovery || aetherwildsWhisperBridge) {
  const sanctum = JSON.parse(await readPortable('aetherwilds-gale-sanctum-browser.json'));
  crossingFixture.canonical = sanctum.canonical;
}
if (aetherwildsWindArchive) {
  const bridge = JSON.parse(await readPortable('aetherwilds-whisper-bridge-browser.json'));
  crossingFixture.canonical = bridge.canonical;
}
if (aetherwildsWindReturn) {
  const archive = JSON.parse(await readPortable('aetherwilds-wind-archive-browser.json'));
  crossingFixture.canonical = archive.canonical;
}
if (aetherwildsWindCouncil) {
  const rooms = JSON.parse(await readPortable('aetherwilds-regional-rooms-browser.json'));
  crossingFixture.canonical = rooms.canonical;
}
if (aetherwildsWindObservatory) {
  const council = JSON.parse(await readPortable('aetherwilds-wind-council-browser.json'));
  crossingFixture.canonical = council.canonical;
}
if (aetherwildsWindVault) {
  const observatory = JSON.parse(await readPortable('aetherwilds-wind-observatory-browser.json'));
  crossingFixture.canonical = observatory.canonical;
}
if (aetherwildsRootMaze) {
  const previous = JSON.parse(await readPortable('aetherwilds-wind-return-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsCanopyGallery) {
  const maze = JSON.parse(await readPortable('aetherwilds-root-maze-browser.json'));
  crossingFixture.canonical = maze.canonical;
}
if (aetherwildsHeartwoodSanctum) {
  const gallery = JSON.parse(await readPortable('aetherwilds-canopy-gallery-browser.json'));
  crossingFixture.canonical = gallery.canonical;
}
if (aetherwildsSporeTrial) {
  const sanctum = JSON.parse(await readPortable('aetherwilds-heartwood-browser.json'));
  crossingFixture.canonical = sanctum.canonical;
}
if (aetherwildsFungalRooms) {
  const trial = JSON.parse(await readPortable('aetherwilds-spore-trial-browser.json'));
  crossingFixture.canonical = trial.canonical;
}
if (aetherwildsRegionalTrials) {
  const fungal = JSON.parse(await readPortable('aetherwilds-fungal-rooms-browser.json'));
  crossingFixture.canonical = fungal.canonical;
}
if (aetherwildsRegionalRooms) {
  const trials = JSON.parse(await readPortable('aetherwilds-regional-trials-browser.json'));
  crossingFixture.canonical = trials.canonical;
}
if (aetherwildsRegionalCrossings) {
  const verdant = JSON.parse(await readPortable('aetherwilds-wind-vault-browser.json'));
  crossingFixture.canonical = verdant.canonical;
}
if (aetherwildsRegionalArchives) {
  const crossings = JSON.parse(await readPortable('aetherwilds-regional-crossings-browser.json'));
  crossingFixture.canonical = crossings.canonical;
}
if (aetherwildsRegionalReservoirs) {
  const archives = JSON.parse(await readPortable('aetherwilds-regional-archives-browser.json'));
  crossingFixture.canonical = archives.canonical;
}
if (aetherwildsRegionalCouncils) {
  const reservoirs = JSON.parse(await readPortable('aetherwilds-regional-reservoirs-browser.json'));
  crossingFixture.canonical = reservoirs.canonical;
}
if (aetherwildsRegionalWorkshops) {
  const councils = JSON.parse(await readPortable('aetherwilds-regional-councils-browser.json'));
  crossingFixture.canonical = councils.canonical;
}
if (aetherwildsRegionalFinalLoops) {
  const workshops = JSON.parse(await readPortable('aetherwilds-regional-workshops-browser.json'));
  crossingFixture.canonical = workshops.canonical;
}
if (aetherwildsElderwoodWorkplaces) {
  const loops = JSON.parse(await readPortable('aetherwilds-regional-final-loops-browser.json'));
  crossingFixture.canonical = loops.canonical;
}
if (aetherwildsElderwoodWorkers) {
  const workplaces = JSON.parse(await readPortable('aetherwilds-elderwood-workplaces-browser.json'));
  crossingFixture.canonical = workplaces.canonical;
}
if (aetherwildsArchivist) {
  const workers = JSON.parse(await readPortable('aetherwilds-elderwood-workers-browser.json'));
  crossingFixture.canonical = workers.canonical;
}
if (aetherwildsSeedExchange) {
  const archivist = JSON.parse(await readPortable('aetherwilds-archivist-browser.json'));
  crossingFixture.canonical = archivist.canonical;
}
if (aetherwildsLeafWeaving) {
  const seedTrade = JSON.parse(await readPortable('aetherwilds-seed-exchange-browser.json'));
  crossingFixture.canonical = seedTrade.canonical;
}
if (aetherwildsCanopyAid) {
  const injured = JSON.parse(await readPortable('aetherwilds-canonical-health-browser.json'));
  crossingFixture.canonical = injured.canonical;
}
if (aetherwildsCatchments) {
  const woven = JSON.parse(await readPortable('aetherwilds-leaf-weaving-browser.json'));
  crossingFixture.canonical = woven.canonical;
}
if (aetherwildsElevatedSites) {
  const catchments = JSON.parse(await readPortable('aetherwilds-catchments-browser.json'));
  crossingFixture.canonical = catchments.canonical;
}
if (aetherwildsSkyStructures) {
  const elevated = JSON.parse(await readPortable('aetherwilds-elevated-sites-browser.json'));
  crossingFixture.canonical = elevated.canonical;
}
if (aetherwildsVerdantDuo) {
  const sky = JSON.parse(await readPortable('aetherwilds-sky-structures-browser.json'));
  crossingFixture.canonical = sky.canonical;
}
if (aetherwildsSkyTravel) {
  const profile = skyCatalogSample ? 'aetherwilds-complete-surface-browser.json' :
    skyRegionalSample ? 'aetherwilds-sky-travel-browser.json' : 'aetherwilds-complete-roster-browser.json';
  const previous = JSON.parse(await readPortable(profile));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsSavannahLandmarks) {
  const previous = JSON.parse(await readPortable('aetherwilds-all-sky-routes-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (civicBuildingCase) {
  const previous = JSON.parse(await readPortable(civicBuildingCase.fixture));
  crossingFixture.canonical = previous.canonical;
}
if (wildlifeHabitatCase) {
  const previous = JSON.parse(await readPortable(wildlifeHabitatCase.previous));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsPrismHopper) {
  const field = JSON.parse(await readPortable('aetherwilds-wildlife-save-browser.json'));
  crossingFixture.canonical = field.canonical;
}
if (aetherwildsSporeSkitter) {
  const previous = JSON.parse(await readPortable('aetherwilds-prism-hopper-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsHostileRoster) {
  const previous = JSON.parse(await readPortable('aetherwilds-spore-skitter-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsCreatureStrike) {
  const previous = JSON.parse(await readPortable('aetherwilds-starter-roster-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsLilyHarvest) {
  const previous = JSON.parse(await readPortable('aetherwilds-complete-underground-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsNaturalMining) {
  const previous = JSON.parse(await readPortable('aetherwilds-lantern-lily-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsWillow) {
  const previous = JSON.parse(await readPortable('aetherwilds-natural-mining-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsRosebell) {
  const previous = JSON.parse(await readPortable('aetherwilds-willow-cutting-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (aetherwildsSeedPropagation) {
  const previous = JSON.parse(await readPortable('aetherwilds-rosebell-regrowth-browser.json'));
  crossingFixture.canonical = previous.canonical;
}
if (crossingFixture) {
  const prepared = JSON.parse(imports[basinSeed]);
  prepared.world = JSON.parse(crossingFixture.worldBytes[0]);
  imports[basinSeed] = JSON.stringify(prepared);
}
if (companion) imports[companion.seed] = await readPortable(companion.portable);
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png' };

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === fixture) return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html>');
    if (!pathname.startsWith(scope)) return response.writeHead(404).end();
    const file = resolve(root, pathname.slice(scope.length) || 'index.html');
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store' }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port;
const errors = [];
let browser, page;
let phase;
function startPhase(name) {
  phase = name;
  console.error(name);
}
startPhase('profile preparation');

try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: firstDescentQuest || forgottenDepthsEntrance || lowestGallery ? { width: 480, height: 272 } : { width: 956, height: 440 },
    isMobile: true, hasTouch: true });
  if (aetherwildsOre || aetherwildsCrossing) await context.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key);
      if (typeof value !== 'string' || this.name !== 'profiles' ||
          (!window.rejectGatewayOreCredit && !window.rejectGatewayRod && !window.rejectAetherwildsCrossing &&
            !window.rejectWindTrial && !window.rejectNativeCreatureStrike)) return request;
      const claim = JSON.parse(value).receipts?.at(-1)?.claim;
      if (window.rejectGatewayOreCredit && claim?.startsWith('aw:gateway:v2:19:122:-27:146:ore:') ||
          window.rejectGatewayRod && claim === 'aw:gateway:v2:19:122:-27:146:rod' ||
          window.rejectAetherwildsCrossing && claim?.startsWith('aw:crossed:') ||
          window.rejectWindTrial && claim?.startsWith('aw:underground25:entry-trial:') ||
          window.rejectNativeCreatureStrike && claim?.startsWith('aw:creature-strike:')) this.transaction.abort();
      return request;
    };
  });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url + fixture);
  const predecessor = crossingFixture?.canonical ?? fieldMealPredecessor ?? fieldCraftPredecessor ?? firstDescentPredecessor;
  if (predecessor) await page.evaluate(async ({ scope, prefix, canonical }) => {
    const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
    const { mount } = await new Promise((resolve, reject) => {
      const request = indexedDB.open(prefix + GAMEPLAY_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(GAMEPLAY_STORE);
      request.onsuccess = () => resolve({ mount: request.result });
      request.onerror = () => reject(request.error);
    });
    await new Promise((resolve, reject) => {
      const transaction = mount.transaction(GAMEPLAY_STORE, 'readwrite', { durability: 'strict' });
      transaction.objectStore(GAMEPLAY_STORE).add(JSON.stringify(canonical), canonical.scope);
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error);
    });
    mount.close();
  }, { scope, prefix: V8_STORAGE_PREFIX, canonical: predecessor });
  const campProof = forgottenDepthsCamp ? JSON.parse(await readFile(resolve(root,
    'docs/developer-checkpoints/evidence/2026-12-04/forgotten-depths-v41-expedition-camp-native.json'), 'utf8')) : null;
  if (campProof) assert.ok(campProof.exactRestore && campProof.seed === basinSeed &&
    campProof.generator === activeGenerator && campProof.actions.length === campProof.edits.length);
  const startupSeed = alphaExpeditionCrossing ? -743 : basinSeed;
  await page.evaluate(async ({ scope, profiles, startupSeed, basinSeed, imports, campEdits }) => {
    const { createMountainV8IsolatedWorld, importMountainV8IsolatedWorld } = await import(scope + 'src/manual-biomes/mountain-v8-new-world-admission.mjs');
    const { mountainV8Storage, setMountainV8Active } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { saveM2World } = await import(scope + 'src/manual-biomes/m2-runtime-bridge.mjs');
    const { SELECTED_SEED_KEY } = await import(scope + 'src/seeds.mjs');
    const storage = mountainV8Storage(localStorage);
    for (const [seed, generator, edit] of profiles) {
      const shelterRows = seed === basinSeed ? campEdits : [];
      const { world } = imports[seed]
        ? await importMountainV8IsolatedWorld(imports[seed], { confirmed: true })
        : await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      if (imports[seed]) {
        if (world.seed !== seed || world.base.generationProfile.generator !== generator) throw Error('Import changed profile identity');
        if (!shelterRows.length) continue;
      } else if (edit && !world.set(...edit)) throw Error('Could not record historical edit for ' + generator);
      if (shelterRows.some(row => !world.set(...row))) throw Error('Could not restore the native camp rows');
      const result = saveM2World(storage, world);
      if (!result.ok) throw Error(result.reason);
    }
    storage.setItem(SELECTED_SEED_KEY, String(startupSeed));
    setMountainV8Active(localStorage, true);
  }, { scope, startupSeed, basinSeed, campEdits: campProof?.edits ?? [], profiles: [...historical,
    ...(alphaExpeditionCrossing ? [] : [[basinSeed, activeGenerator]]),
    ...(companion ? [[companion.seed, activeGenerator]] : [])], imports });

  let preparedExpedition = null;
  if (forgottenDepthsRetraction || forgottenDepthsWalkway || forgottenDepthsAlarm || forgottenDepthsAmbush ||
      forgottenDepthsDefeat || forgottenDepthsRender || forgottenDepthsReward || forgottenDepthsLiveCombat ||
      forgottenDepthsBoss || forgottenDepthsBossLoot || forgottenDepthsArcDamage || forgottenDepthsKeeper || alphaPreviewCanonicalTrap ||
      forgottenDepthsKeeperHall || forgottenDepthsWorkshop || forgottenDepthsHover || forgottenDepthsConclaveSecret) {
    const roomId = alphaPreviewCanonicalTrap ? 'r1.6' : forgottenDepthsConclaveSecret ? 'r0.25' : forgottenDepthsArchivist ? 'r4.16' :
      forgottenDepthsBoss || forgottenDepthsBossLoot ? 'r4.2' : forgottenDepthsReward ? 'r0.8' :
      forgottenDepthsDefeat || forgottenDepthsRender || forgottenDepthsLiveCombat ? 'r0.2' : forgottenDepthsKeeper ? 'r0.7' :
      forgottenDepthsKeeperHall ? 'r0.12' : forgottenDepthsWorkshop ? 'r0.5' : forgottenDepthsHover ? 'r0.4' :
      forgottenDepthsAmbush ? 'r0.15' : forgottenDepthsAlarm ? 'r2.15' : forgottenDepthsArcDamage ? 'r2.5' :
      forgottenDepthsRetraction ? 'r2.8' : 'r4.16';
    startPhase('prepare original deep access using native physics and actual dungeon IndexedDB transactions');
    preparedExpedition = await page.evaluate(async ({ scope, seed, roomId, qualifyDefeat, qualifyDraw }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, roomId, { qualifyDefeat, qualifyDraw });
    }, { scope, seed: basinSeed, roomId, qualifyDefeat: forgottenDepthsDefeat || forgottenDepthsBossLoot || forgottenDepthsKeeperLoot,
      qualifyDraw: forgottenDepthsRender });
    if (alphaPreviewCanonicalTrap) assert.equal(preparedExpedition.openDoors.length, 1);
    else assert.deepEqual(preparedExpedition.openDoors, forgottenDepthsArchivist ? ['e100','e134','e169','e65'] :
      forgottenDepthsAmbush || forgottenDepthsDefeat || forgottenDepthsRender ||
      forgottenDepthsReward || forgottenDepthsLiveCombat || forgottenDepthsKeeper || forgottenDepthsKeeperHall ||
      forgottenDepthsWorkshop || forgottenDepthsHover || forgottenDepthsConclaveSecret ? [] :
      forgottenDepthsWalkway || forgottenDepthsBoss || forgottenDepthsBossLoot ? ['e110','e139','e55','e84'] : ['e55','e84']);
    assert.ok(preparedExpedition.rooms.includes(roomId));
  }

  const saved = seed => {
    const key = V8_STORAGE_PREFIX + worldSlotKey(seed);
    return page.evaluate(keys => keys.map(key => localStorage.getItem(key)), [key, key + BIOME_PROFILE_SUFFIX]);
  };
  const originals = new Map();
  for (const [seed] of historical) {
    const original = await saved(seed);
    assert.ok(original.every(Boolean));
    originals.set(seed, original);
  }
  const selectSeed = seed => page.evaluate(({ seed, key }) => localStorage.setItem(key, String(seed)), {
    seed, key: V8_STORAGE_PREFIX + SELECTED_SEED_KEY,
  });
  const settle = (seed, generator) => page.waitForFunction(({ seed, generator }) => {
    const profile = window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && document.querySelector('#notice')?.hidden &&
      Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18;
  }, { seed, generator }, { timeout: startupTimeout });
  const reload = async (seed, generator) => {
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(response.fromServiceWorker());
    await settle(seed, generator);
  };
  const readCell = cell => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);
  const aim = (target, field, expected, from = approach) => {
    return page.evaluate(({ from, target }) => {
      const game = window.__mythwroughtTest;
      if (from) game.teleportCave(...from);
      game.aimAt(...target);
    }, { from, target }).then(() => page.waitForFunction(({ field, expected }) => {
      const { dataset } = document.querySelector('#scene');
      return Number(dataset.loadedChunks) === 25 && dataset[field] === expected &&
        window.__mythwroughtTest.m5ObservedPose().onGround;
    }, { field, expected: expected.join(',') }, { timeout: 60000 }));
  };
  const saveWithMenu = async () => {
    await page.locator('#menu').click();
    const advanced = page.locator('#advancedMenu');
    if (!await advanced.getAttribute('open').then(value => value !== null)) await advanced.locator('summary').click();
    await page.locator('#save').click();
  };
  const rendererBudget = async () => {
    const renderer = await page.locator('#scene').evaluate(({ dataset }) => ({ owners: Number(dataset.loadedChunks),
      upperGpuOwners: Number(dataset.upperGpuOwners), upperGpuBytes: Number(dataset.upperGpuBytes) }));
    assert.ok(renderer.upperGpuOwners <= 8 && renderer.upperGpuBytes <= 7077888);
    return renderer;
  };
  const historicalReplay = async ([seed, generator, edit]) => {
    startPhase('historical offline reopening of ' + generator);
    await selectSeed(seed);
    await reload(seed, generator);
    assert.equal(await readCell(edit.slice(0, 3)), edit[3]);
    assert.deepEqual(await saved(seed), originals.get(seed));
  };
  const digest = bytes => createHash('sha256').update(JSON.stringify(bytes)).digest('hex');
  const verifyTempleSection = async () => {
    if (!lostTemple) return;
    for (const [x, y, z, material] of templeSection) assert.equal(await readCell([x, y, z]), material);
  };
  async function walkApproach({ walkFrom, approach, centered = false }) {
    await page.evaluate(({ walkFrom, approach: [x, y, z] }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...walkFrom);
      game.aimAtStagedPoint(x + .5 + Math.sign(x - walkFrom[0]), y + 1.55, z + .5 + Math.sign(z - walkFrom[2]));
    }, { walkFrom, approach });
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(({ approach: [x, y, z], mineFromWalk, centered }) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z &&
          (!mineFromWalk || Math.abs(pose.feet - y) < .1) &&
          (!centered || Math.abs(pose.z - z - .5) < .25);
      }, { approach, mineFromWalk, centered });
    } finally { await page.keyboard.up('w'); }
  }

  async function swimTemple(banks) {
    await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), banks[0]);
    await page.locator('#scene').focus();
    const legs = [];
    for (const [start, end] of [banks, banks.toReversed()]) {
      const direction = Math.sign(end[0] - start[0]);
      await page.evaluate(direction => {
        window.__mythwroughtTest.setOrientation(direction * Math.PI / 2, 0);
        window.__templeImmersion = 0;
      }, direction);
      await page.keyboard.down('w');
      try {
        const ready = await page.waitForFunction(({ direction, end }) => {
          const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
          const remaining = (end[0] + .5 - pose.x) * direction;
          const wet = game.observedWaterImmersion();
          window.__templeImmersion = Math.max(window.__templeImmersion, wet);
          const scene = document.querySelector('#scene');
          if (remaining < .19 && pose.onGround && !pose.creative && Math.abs(pose.feet - end[1]) < .12 && wet === 0)
            return { immersion: window.__templeImmersion, pose, waterSections: Number(scene.dataset.waterSections),
              glError: scene.getContext('webgl2').getError() };
          game.setOrientation(direction * Math.PI / 2, remaining < 2.5 ? -.45 : 0);
          return false;
        }, { direction, end }, { timeout: 120000 });
        const leg = await ready.jsonValue();
        await ready.dispose();
        assert.ok(leg.immersion > .5 && leg.waterSections >= 2 && leg.glError === 0);
        legs.push({ start, end, ...leg });
      } finally { await page.keyboard.up('w'); }
    }
    return legs;
  }

  startPhase(activeGenerator + ' shell installation');
  await page.goto(url + scope + (aetherwildsArrival ? '?local-arrival-audit=1' : signedAlphaPreview ? '?alpha-preview=1' : '?production-ui=1') +
    (firstDescentQuest && !signedAlphaPreview ? '&first-descent-fixture=1' : '') +
    (buttonMushroomForage ? '&button-mushroom-fixture=1' : '') +
    ((forgottenDepthsEntrance || aetherwildsConclave) && !signedAlphaPreview ? '&forgotten-depths-fixture=1' : ''), { waitUntil: 'domcontentloaded' });
  if (aetherwildsField) {
    await page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'aetherwilds_v1');
  } else await settle(startupSeed, activeGenerator);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 120000 });
  const manifest = JSON.parse(await readFile(resolve(root, 'nonblock-stage-assets.json'), 'utf8'));
  const assets = Object.entries(manifest.assets).filter(([name]) =>
    !['./src/nonblock/stage-offline.mjs', './sw-nonblock-stage.js'].includes(name));
  await page.evaluate(async ({ assets, release }) => {
    const cache = await caches.open('mythwrought-m5-shell-' + release);
    if ((await cache.keys()).length !== assets.length) throw Error('Cached asset inventory differs from manifest');
    const verify = async ([name, digest]) => {
      const hit = await cache.match(new URL(name, location.href));
      if (!hit) throw Error('Missing cached ' + name);
      const bytes = await crypto.subtle.digest('SHA-256', await hit.arrayBuffer());
      if (Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('') !== digest)
        throw Error('Cached asset mismatch ' + name);
    };
    const batchSize = 12;
    for (let offset = 0; offset < assets.length; offset += batchSize)
      await Promise.all(assets.slice(offset, offset + batchSize).map(verify));
  }, { assets, release: GAME_RELEASE });
  console.error('Verified the SHA-256 digest of all ' + assets.length + ' cached public assets');
  await context.setOffline(true);
  if (alphaExpeditionCrossing) {
    startPhase('create the expedition seed through the stock Alpha menu without a saved profile');
    assert.deepEqual(await saved(basinSeed), [null, null]);
    const dialogMessages = [];
    page.on('dialog', dialog => { dialogMessages.push(dialog.message()); return dialog.accept(); });
    await page.locator('#menu').tap();
    await page.locator('#newWorld').tap();
    await settle(basinSeed, activeGenerator);
    assert.deepEqual(dialogMessages, ['CREATE NEW ALPHA PREVIEW WORLD for unused seed 19? Existing worlds stay intact.']);
  }

  const readHarvest = () => page.evaluate(async ({ scope, prefix, key }) => {
    const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
    return new Promise((resolve, reject) => {
      const open = indexedDB.open(prefix + GAMEPLAY_DB);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
        const request = transaction.objectStore(GAMEPLAY_STORE).get(key);
        transaction.oncomplete = () => { db.close(); resolve(JSON.parse(request.result)); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
    });
  }, { scope, prefix: V8_STORAGE_PREFIX, key: crossingFixture?.canonical.scope ?? JSON.stringify(['world:' + basinSeed, 'private-aetherwilds', activeGenerator]) });

  const inspectAetherwilds = () => page.evaluate(() => {
      const scene = document.querySelector('#scene'), gl = scene.getContext('webgl2');
      return { pose: window.__mythwroughtTest.m5ObservedPose(),
        owners: JSON.parse(scene.dataset.aetherwildsOwners), vertices: Number(scene.dataset.aetherwildsRenderedVertices),
        fog: [...gl.getParameter(gl.COLOR_CLEAR_VALUE)], error: gl.getError(),
        compass: document.querySelector('#compass').textContent };
  });
  const aetherwildsSceneReady = () => page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'aetherwilds_v1' &&
    Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices) > 0);
  const walkAetherwilds = async (yaw, axis, direction, goal) => {
    await page.evaluate(angle => window.__mythwroughtTest.setOrientation(angle, -.12), yaw);
    await page.locator('#scene').focus();
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(({ axis, direction, goal }) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && direction * (pose[axis] - goal) >= 0;
      }, { axis, direction, goal }, { timeout: 60000 });
    } finally { await page.keyboard.up('w'); }
    return inspectAetherwilds();
  };

  const regionalFeedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
  const openRegionalGate = async (name, portal) => {
    await page.evaluate(([[sx, sy, sz], [x, y, z]]) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(sx, sy + 1, sz);
      game.aimAtStagedPoint(x + .5, y + 2.5, z + .5);
    }, portal);
    await page.getByRole('button', { name: 'Open ' + name, exact: true }).tap();
    await regionalFeedback(name + ' opened');
    return JSON.parse((await readHarvest()).receipts.at(-1).outcome);
  };

  async function walkTo([x, feet, z], radius = .24) {
    await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5), [x, feet, z]);
    await page.keyboard.down('w');
    try {
      return await page.waitForFunction(([x, feet, z, radius]) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        if (!pose.onGround || Math.abs(pose.feet - feet) > .035 ||
            Math.hypot(pose.x - x - .5, pose.z - z - .5) > radius) return null;
        return pose;
      }, [x, feet, z, radius], { timeout: 80000 }).then(handle => handle.jsonValue());
    } finally { await page.keyboard.up('w'); }
  }

  function readWorldGameplayBytes(generation = 'fd-v41-relocated-candidate-r2', profile = activeGenerator) {
    const key = JSON.stringify(['world:' + basinSeed, profile, generation]);
    return page.evaluate(async ({ scope, prefix, key }) => {
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      return new Promise((resolve, reject) => {
        const open = indexedDB.open(prefix + GAMEPLAY_DB);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
          const request = transaction.objectStore(GAMEPLAY_STORE).get(key);
          transaction.oncomplete = () => { db.close(); resolve(request.result); };
          transaction.onabort = () => { db.close(); reject(transaction.error); };
        };
      });
    }, { scope, prefix: V8_STORAGE_PREFIX, key });
  }

  if (forgottenDepthsEntrance) {
    startPhase('walk the original stair into the mounted Forgotten Depths entrance and hub');
    const evidence = forgottenDepthsSecondWorld ? 'forgotten-depths-v41-shattered-conclave-native.json' :
      'forgotten-depths-v41-entrance-native.json';
    const expected = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04', evidence), 'utf8'));
    const original = await saved(basinSeed);
    const source = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
    assert.deepEqual(source, { id: expected.candidate, graph: expected.graph, entrance: expected.stations.at(-2),
      hub: expected.stations.at(-1), socket: expected.socket, theme: expected.theme?.id ?? 'sunken-treasury',
      architecture: 6, closedGates: expected.gateAudit?.gates ?? 18 });
    let poses = [];
    const start = forgottenDepthsDiscovery && !forgottenDepthsSecondWorld ? [432, -121, 124] : expected.stations[0];
    if (!forgottenDepthsGate && !forgottenDepthsStair && !forgottenDepthsPuzzle && !preparedExpedition)
      await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), start);
    if (forgottenDepthsDiscovery) {
      const readBytes = readWorldGameplayBytes;
      const waitForRevision = revision => page.waitForFunction(revision =>
        window.__mythwroughtTest?.forgottenDepthsDiscovery()?.revision === revision, revision, { timeout: 25000 });
      await waitForRevision(preparedExpedition?.revision ?? 0);
      if (!preparedExpedition) assert.deepEqual(JSON.parse(JSON.parse(await readBytes()).state).discovered, []);
      if (forgottenDepthsRoute) {
        startPhase('prove an isolated hub presence cannot create the entrance or discover the hub');
        const before = await readBytes();
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), source.hub);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 35,
          frame, { timeout: 20000 });
        assert.equal(await readBytes(), before);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
      }
      if (!forgottenDepthsGate && !forgottenDepthsStair && !forgottenDepthsPuzzle && !preparedExpedition &&
          !forgottenDepthsSecondEntrance && !forgottenDepthsSharedJournal) {
        startPhase('verify the connector creates no room discovery and walk into the original entrance');
        poses.push(await walkTo(source.entrance));
        await waitForRevision(1);
        assert.deepEqual(JSON.parse(JSON.parse(await readBytes()).state).discovered, ['r0.0']);
      }
      if (forgottenDepthsSharedJournal) {
        startPhase('accept both original quests from the single Adventure Journal');
        const entry = page.getByRole('button', { name: 'Adventure Journal', exact: true });
        const dialog = page.getByRole('dialog', { name: 'Adventure Journal', exact: true });
        const journal = dialog.getByRole('region', { name: 'Adventure journal' });
        const card = name => journal.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
        const first = card('First Descent'), passages = card('Forgotten Passages');
        const readFirstBytes = () => readWorldGameplayBytes('alpha-first-descent');
        const close = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
        await entry.tap({ timeout: 25000 });
        await dialog.getByRole('button', { name: 'Begin First Descent', exact: true }).tap();
        await dialog.getByRole('button', { name: 'Begin Forgotten Passages', exact: true }).tap();
        await first.getByText(/0\/1/).waitFor();
        await passages.getByText(/0\/5/).waitFor();
        await close();
        assert.equal(await entry.count(), 1);
        await waitForRevision(1);

        startPhase('advance First Descent and Forgotten Passages through their original physical routes');
        await page.evaluate(() => window.__mythwroughtTest.teleportCave(-104,-29,154));
        poses.push(await walkTo([-106,-30,154], .4));
        await regionalFeedback('First Descent objective recorded');
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
        poses.push(await walkTo(source.entrance));
        await waitForRevision(2);
        poses.push(await walkTo(source.hub));
        await waitForRevision(3);
        const firstBytes = await readFirstBytes(), passageBytes = await readBytes();
        const firstRecord = JSON.parse(firstBytes), passageRecord = JSON.parse(passageBytes);
        const firstRun = JSON.parse(firstRecord.state).run, passageRun = JSON.parse(passageRecord.state).quest;
        assert.equal(firstRecord.revision, 2);
        assert.equal(firstRun.status, 'ready');
        assert.equal(passageRun.status, 'active');
        assert.equal(passageRun.counts['discovery:objective:forgotten-passages'], 2);

        startPhase('cold reopen one journal and inspect both independent quest receipts');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(3);
        assert.equal(await readFirstBytes(), firstBytes);
        assert.equal(await readBytes(), passageBytes);
        await entry.tap({ timeout: 25000 });
        await first.getByText(/1\/1/).waitFor();
        await passages.getByText(/2\/5/).waitFor();
        await journal.getByRole('button', { name: 'Ready', exact: true }).tap();
        assert.equal(await first.isVisible(), true);
        assert.equal(await passages.count(), 0);
        await first.getByRole('button', { name: 'Track quest', exact: true }).tap();
        await dialog.getByText('Follow a natural passage beneath the surface.', { exact: true }).waitFor();
        await journal.getByRole('button', { name: 'Active', exact: true }).tap();
        assert.equal(await passages.isVisible(), true);
        assert.equal(await first.count(), 0);
        await passages.getByRole('button', { name: 'Track quest', exact: true }).tap();
        await dialog.getByText('Explore rooms you have not already recorded.', { exact: true }).waitFor();
        await close();
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, firstRun, passageRun,
          firstReceipts: firstRecord.receipts, passageReceipts: passageRecord.receipts,
          oneJournal: true, exactColdRecovery: true, unchangedWorld: true, glError }, null, 2));
      } else if (forgottenDepthsSecondEntrance) {
        startPhase('walk the reviewed second native stair and discover its original entrance and hub');
        const untouched = await readBytes();
        for (const point of expected.stations.slice(1,-2)) poses.push(await walkTo(point));
        assert.equal(await readBytes(), untouched);
        poses.push(await walkTo(source.entrance));
        await waitForRevision(1);
        poses.push(await walkTo(source.hub));
        await waitForRevision(2);
        poses.push(await walkTo(source.entrance));
        poses.push(await walkTo([-56,-149,345]));
        await waitForRevision(3);
        const memberPrefix = room => source.id + '/' + source.graph + '/encounter:' + room + ':member:';
        const readMembers = (room, count) => page.waitForFunction(({ prefix, count }) => {
          const actors = window.__mythwroughtTest.mobRoster().filter(actor => actor.id.startsWith(prefix));
          return actors.length === count ? actors.sort((a,b) => a.id.localeCompare(b.id)) : null;
        }, { prefix: memberPrefix(room), count }, { timeout: 40000 }).then(handle => handle.jsonValue());
        const guards = await readMembers('r0.3', 3);
        assert.deepEqual(guards.map(actor => [actor.id, actor.species]),
          ['vault-keeper','hollow-sentinel','vault-keeper'].map((species,index) => [memberPrefix('r0.3') + index, 'fd-species:' + species]));
        startPhase('claim the original first key and walk into the neighboring Conclave gallery');
        await page.getByRole('button', { name: 'Take dungeon key', exact: true }).tap({ timeout: 25000 });
        await waitForRevision(4);
        poses.push(await walkTo([-26,-149,345]));
        await waitForRevision(5);
        const gallery = await readMembers('r0.2', 2);
        assert.deepEqual(gallery.map(actor => [actor.id, actor.species]),
          ['drowned-revenant','hollow-beast'].map((species,index) => [memberPrefix('r0.2') + index, 'fd-species:' + species]));
        const committed = await readBytes(), record = JSON.parse(committed);
        const progress = JSON.parse(record.state);
        assert.deepEqual(progress.dungeon.discovered, ['r0.0','r0.1','r0.2','r0.3']);
        assert.deepEqual(progress.dungeon.openDoors, []);
        const key = record.receipts.find(receipt => receipt.request.source === 'dungeon:key:claim');
        const keyReceipt = JSON.parse(key.outcome).receipt;
        assert.equal(keyReceipt.keyId, 'k0');
        assert.equal(keyReceipt.gateId, 'e65');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(5);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);

        startPhase('switch offline to the original seed and check its independent signed world');
        await selectSeed(180);
        await reload(180, activeGenerator);
        const firstSource = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
        assert.equal(firstSource.graph, 'fd1:ea34827bc9b99ae0');
        assert.equal(firstSource.theme, 'sunken-treasury');
        const firstWorld = await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsDiscovery())
          .then(handle => handle.jsonValue());
        assert.equal(firstWorld.revision, 0);
        assert.deepEqual(await saved(180), originals.get(180));
        assert.equal(await readBytes(), committed);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, guards, gallery, keyReceipt, revision: record.revision,
          firstSource, firstRevision: firstWorld.revision, glError, twoIsolatedWorlds: true, exactColdRecovery: true }, null, 2));
      } else if (forgottenDepthsConclaveSecret) {
        startPhase('reveal the authored Shattered Conclave door from its physical inspection stance');
        const parent = [73,-149,435], approach = [77,-149,435], gateTarget = [79,-148,435];
        const chamber = [94,-149,435], rewardCell = [96,-149,437];
        const gateCells = Array.from({ length: 12 }, (_, index) => [79,-149 + Math.floor(index / 3),434 + index % 3]);
        const readGateCells = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), gateCells);
        const readReward = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsReward());
        const reveal = page.getByRole('button', { name: 'Open concealed stone door', exact: true });
        const take = page.getByRole('button', { name: 'Take dungeon reward', exact: true });
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), parent);
        const arrivalFrame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 18,
          arrivalFrame, { timeout: 25000 });
        assert.equal(await readReward(), null);
        poses.push(await walkTo(approach, .16));
        const gateBefore = await readGateCells();
        assert.ok(gateBefore.every(value => Number.isInteger(value) && value > 0));
        await page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), gateTarget);
        await reveal.tap({ timeout: 25000 });
        const doorRevision = preparedExpedition.revision + 1;
        await waitForRevision(doorRevision);
        assert.deepEqual(await readGateCells(), Array(12).fill(0));
        poses.push(await walkTo(chamber));
        await waitForRevision(doorRevision + 1);
        startPhase('take the original Shattered Conclave reward in the reached secret chamber');
        poses.push(await walkTo(rewardCell, .48));
        const offer = await readReward();
        assert.equal(offer?.site.id, 'reward:r0.29');
        assert.equal(offer?.request.sourceRef, 'fd:secret:shattered-conclave');
        await take.tap({ timeout: 25000 });
        await waitForRevision(doorRevision + 2);
        const committed = await readBytes(), ledger = JSON.parse(committed), state = JSON.parse(ledger.state);
        const door = JSON.parse(ledger.receipts[doorRevision - 1].outcome);
        const award = JSON.parse(ledger.receipts.at(-1).outcome);
        assert.equal(door.kind, 'dungeon-concealed-door-revealed');
        assert.equal(door.receipt.edgeId, 'e32');
        assert.deepEqual(new Set(door.receipt.remove.map(String)), new Set(gateCells.map(String)));
        assert.deepEqual(state.dungeon.openDoors, ['e32']);
        assert.deepEqual(state.dungeon.claimedRewards, [offer.site.id]);
        assert.deepEqual(state.inventory.stock, { 'artifice:equipment:flint-knife': 1 });
        assert.equal(award.tableId, 'artifice:loot:shattered-conclave-secret');
        assert.equal(award.receipt.claimId, offer.site.claimId);
        await saveWithMenu();
        assert.equal(await page.getByRole('region', { name: 'Dungeon inventory' }).locator('.dungeon-inventory-item').textContent(),
          '1 × Knapped Flint Knife');
        assert.deepEqual(await saved(basinSeed), original);

        startPhase('revisit the opened Shattered Conclave passage offline and refuse another claim');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(doorRevision + 2);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), rewardCell);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 12,
          frame, { timeout: 25000 });
        assert.deepEqual(await readGateCells(), Array(12).fill(0));
        assert.equal(await take.count(), 0);
        assert.equal(await readReward(), null);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, poses, gateBefore, door, award,
          stock: state.inventory.stock, glError, duplicateDenied: true, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsBossLoot || forgottenDepthsKeeperLoot) {
        startPhase('take the original reward after its native defeat receipt');
        const { reward, lockedBeforeDefeat, encounterId } = preparedExpedition.defeat;
        assert.equal(lockedBeforeDefeat, true);
        assert.equal(reward.defeat, encounterId);
        const expectedLoot = forgottenDepthsKeeperLoot ? {
          sourceRef: 'fd:miniboss:vault-keeper', tableId: 'artifice:loot:vault-keeper',
          itemId: 'artifice:equipment:flint-dirk', name: 'Flint Dirk', approach: [507,-121,99],
        } : forgottenDepthsArchivistLoot ? {
          sourceRef: 'fd:boss:forbidden-archivist', tableId: 'artifice:loot:forbidden-archivist',
          itemId: 'artifice:equipment:splitwood-sword', name: 'Splitwood Sword', approach: [101,-197,317],
        } : {
          sourceRef: 'fd:boss:bone-architect', tableId: 'artifice:loot:bone-architect',
          itemId: 'artifice:equipment:stoneback-seax', name: 'Stoneback Seax', approach: [512,-169,184],
        };
        const { sourceRef, tableId, itemId, name, approach } = expectedLoot;
        assert.equal(reward.sourceRef, sourceRef);
        const readReward = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsReward());
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        assert.equal(await readReward(), null);
        poses.push(await walkTo(reward.cell));
        const offer = await readReward();
        assert.equal(offer?.request.claimId, reward.claimId);
        const take = page.getByRole('button', { name: 'Take dungeon reward', exact: true });
        await take.tap();
        const revision = preparedExpedition.revision + 1;
        await waitForRevision(revision);
        const committed = await readBytes(), ledger = JSON.parse(committed), progress = JSON.parse(ledger.state);
        const [defeat, claim] = ledger.receipts.slice(-2).map(entry => JSON.parse(entry.outcome));
        assert.equal(defeat.kind, 'dungeon-defeat');
        assert.equal(defeat.receipt.encounterId, reward.defeat);
        assert.equal(claim.kind, 'dungeon-reward-taken');
        assert.equal(claim.receipt.claimId, reward.claimId);
        assert.equal(claim.tableId, tableId);
        assert.deepEqual(claim.awards, [{ itemId, quantity: 1 }]);
        assert.deepEqual(progress.dungeon.claimedRewards, [reward.id]);
        assert.deepEqual(progress.inventory.stock, { [itemId]: 1 });
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        const inventory = page.getByRole('region', { name: 'Dungeon inventory' });
        assert.equal(await inventory.locator('.dungeon-inventory-item').textContent(), '1 × ' + name);
        let equippedBytes = committed, equippedRevision = revision, equipment, weapon;
        if (forgottenDepthsBossEquip || forgottenDepthsDirk || forgottenDepthsArchivistLoot) {
          startPhase('equip the earned ' + name + ' through its main-hand control');
          await inventory.getByRole('button', { name: 'Equip ' + name, exact: true }).tap();
          equippedRevision++;
          await waitForRevision(equippedRevision);
          assert.equal(await inventory.getByRole('button', { name: 'Unequip ' + name, exact: true }).getAttribute('aria-pressed'), 'true');
          const iconLoaded = await inventory.locator('img').evaluate(img => img.complete && img.naturalWidth === 32);
          assert.equal(iconLoaded, true);
          equippedBytes = await readBytes();
          const equipped = JSON.parse(equippedBytes);
          equipment = JSON.parse(equipped.receipts.at(-1).outcome);
          assert.equal(equipment.kind, 'dungeon-equipment-change');
          assert.equal(equipment.slot, 'main-hand');
          assert.equal(equipment.itemId, itemId);
          const state = JSON.parse(equipped.state);
          assert.equal(state.equipment, equipment.itemId);
          assert.deepEqual(state.inventory, progress.inventory);
          if (forgottenDepthsWeapon || forgottenDepthsDirk) {
            startPhase('use the equipped ' + name + ' against the living first-floor Spectral Archer');
            await page.locator('#closeHelp').click();
            await page.evaluate(() => window.__mythwroughtTest.teleportCave(475,-121,124));
            poses.push(await walkTo([475,-121,94]));
            equippedRevision++;
            await waitForRevision(equippedRevision);
            const actor = await page.waitForFunction(() => {
              const contact = window.__mythwroughtTest.forgottenDepthsLiveEncounter();
              return contact?.visible && contact.actor?.health === 24 ? contact : null;
            }, undefined, { timeout: 35000 }).then(handle => handle.jsonValue());
            poses.push(await walkTo([472,-121,93]));
            const swing = async () => {
              await page.evaluate(() => {
                const game = window.__mythwroughtTest;
                const { position, height } = game.forgottenDepthsLiveEncounter().actor;
                game.aimAtStagedPoint(position[0], position[1] + height * .58, position[2]);
              });
              await page.locator('#dig').tap();
            };
            await swing();
            const healthAfterFirst = forgottenDepthsDirk ? 12 : 10;
            await page.getByText(name + ' hit Spectral Archer · ' + healthAfterFirst + ' health', { exact: true }).waitFor({ timeout: 25000 });
            // Let the original weapon's recovery elapse in game frames before queuing another swing.
            const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
            await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 35,
              frame, { timeout: 25000 });
            await swing();
            equippedRevision++;
            await waitForRevision(equippedRevision);
            equippedBytes = await readBytes();
            const terminal = JSON.parse(JSON.parse(equippedBytes).receipts.at(-1).outcome);
            assert.equal(terminal.kind, 'dungeon-defeat');
            assert.deepEqual(terminal.receipt.actorIds, [actor.id]);
            assert.equal(JSON.parse(JSON.parse(equippedBytes).state).equipment, equipment.itemId);
            weapon = { actor: actor.id, healthBefore: 24, healthAfterFirst, terminal };
          }
        }
        startPhase('recover the award offline and deny another claim');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(equippedRevision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        poses.push(await walkTo(reward.cell));
        assert.equal(await take.count(), 0);
        assert.equal(await readReward(), null);
        assert.equal(await readBytes(), equippedBytes);
        assert.deepEqual(await saved(basinSeed), original);
        if (equipment) {
          await saveWithMenu();
          const unequip = inventory.getByRole('button', { name: 'Unequip ' + name, exact: true });
          assert.equal(await unequip.getAttribute('aria-pressed'), 'true');
          await unequip.tap();
          await waitForRevision(equippedRevision + 1);
          const updated = JSON.parse(JSON.parse(await readBytes()).state);
          assert.equal(updated.equipment, undefined);
          assert.deepEqual(updated.inventory, progress.inventory);
        }
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, poses, defeat, claim,
          stock: progress.inventory.stock, exactColdRecovery: true, duplicateDenied: true, glError, unchangedWorld: true,
          ...(equipment ? { equipment, equippedCold: true, unequipped: true } : {}), ...(weapon ? { weapon } : {}) }, null, 2));
      } else if (forgottenDepthsBoss) {
        const arena = forgottenDepthsArchivist ? {
          name: 'Forbidden Archivist', entry: [101,-197,315], fightingCell: [96,-197,315],
          phases: ['sealed-page','glyph-lattice','forbidden-index'],
        } : {
          name: 'Bone Architect', entry: [512,-169,184], fightingCell: [506,-169,185],
          phases: ['bone-rows','ossuary-collapse','rib-cage'],
        };
        const { name, entry, fightingCell, phases } = arena;
        startPhase('enter the original ' + name + ' arena after all four native hatches');
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const admission = await page.waitForFunction(() => {
          const frame = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
          return frame?.visible && frame.actor?.health === 74 ? frame : null;
        }, undefined, { timeout: 45000 }).then(handle => handle.jsonValue());
        const warningOf = ability => page.waitForFunction(ability => {
          const frame = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
          const vertices = Number(document.querySelector('#scene').dataset.dungeonBossVertices);
          return frame?.battle?.ability === ability && frame.battle.mode === 'warning' && vertices > 0 ?
            { ...frame.battle, vertices } : null;
        }, ability, { timeout: 35000 }).then(handle => handle.jsonValue());
        const warnings = [await warningOf(phases[0])];
        const safe = await page.waitForFunction(() => {
          const battle = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true)?.battle;
          return battle?.lastPulse?.hit === false ? battle.lastPulse : null;
        }, undefined, { timeout: 30000 }).then(handle => handle.jsonValue());
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus()?.health), 100);
        poses.push(await walkTo(fightingCell, .12));
        const exposed = await page.waitForFunction(() => {
          const game = window.__mythwroughtTest, battle = game.forgottenDepthsLiveEncounter(true)?.battle;
          return battle?.lastPulse?.hit === true ? { ...battle.lastPulse, health: game.mobStatus()?.health } : null;
        }, undefined, { timeout: 35000 }).then(handle => handle.jsonValue());
        assert.equal(exposed.health, 87);
        startPhase('use normal touch control through all three authored arena phases');
        const hits = [];
        for (const remaining of [66,58,50,42,34,26,18,10,2,0]) {
          await page.evaluate(() => {
            const game = window.__mythwroughtTest;
            const { position, height } = game.forgottenDepthsLiveEncounter(true).actor;
            game.aimAtStagedPoint(position[0], position[1] + height * .58, position[2]);
          });
          await page.locator('#dig').tap();
          await page.getByText('Hit ' + name + (remaining ? ' · ' + remaining + ' health' : ' · downed'),
            { exact: true }).waitFor({ timeout: 20000 });
          hits.push(remaining);
          if (remaining === 42) warnings.push(await warningOf(phases[1]));
          if (remaining === 18) warnings.push(await warningOf(phases[2]));
        }
        const revision = preparedExpedition.revision + 1;
        await waitForRevision(revision);
        const committed = await readBytes(), ledger = JSON.parse(committed), defeat = JSON.parse(ledger.receipts.at(-1).outcome);
        assert.deepEqual(JSON.parse(ledger.state).dungeon.defeatedBosses, [admission.encounterId]);
        assert.equal(defeat.kind, 'dungeon-defeat');
        assert.deepEqual(defeat.receipt.actorIds, [admission.id]);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('re-enter the original arena offline and recover the exact boss defeat');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsLiveEncounter(true)?.actor === null);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 55,
          frame, { timeout: 25000 });
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsLiveEncounter(true)?.actor), null);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, admission, safe, exposed,
          warnings, hits, defeat, glError, terminalColdNoRespawn: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsHover) {
        startPhase('admit the original Rune Wraith over air with the two Cursed Scholars');
        const entry = [475,-121,64], origin = [475.5,-120,70.5];
        const prefix = source.id + '/' + source.graph + '/encounter:r0.4:member:';
        const readArchive = () => page.waitForFunction(prefix => {
          const members = window.__mythwroughtTest.mobRoster().filter(actor => actor.id.startsWith(prefix));
          return members.length === 3 ? members.sort((a,b) => a.id.localeCompare(b.id)) : null;
        }, prefix, { timeout: 40000 }).then(handle => handle.jsonValue());
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const occupants = await readArchive();
        assert.deepEqual(occupants.map(actor => actor.species), ['fd-species:cursed-scholar',
          'fd-species:rune-wraith', 'fd-species:cursed-scholar']);
        const before = await readBytes();
        const hover = await page.waitForFunction(({ id, origin }) => {
          const contact = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
          const actor = contact?.actor;
          if (!contact?.visible || actor?.motionMode !== 'fly' || actor.grounded) return null;
          const [x,y,z] = actor.position;
          const travel = Math.hypot(x - origin[0], z - origin[2]);
          const underfoot = window.__mythwroughtTest.block(Math.floor(x), Math.floor(y) - 1, Math.floor(z));
          return Math.abs(y - origin[1]) < .01 && travel > .45 && underfoot === 0 ? { ...actor, travel, underfoot } : null;
        }, { id: occupants[1].id, origin }, { timeout: 30000 }).then(handle => handle.jsonValue());
        const warningVertices = await page.waitForFunction(() => {
          const vertices = Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return vertices > 0 ? vertices : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        assert.equal(await readBytes(), before);
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        assert.deepEqual((await readArchive()).map(actor => actor.id), occupants.map(actor => actor.id));
        assert.equal(await readBytes(), before);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, occupants, origin,
          hover, warningVertices, glError, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsWorkshop) {
        startPhase('admit the three distinct original ground creatures in the workshop');
        const entry = [475,-121,154], exposed = [472,-121,153];
        const prefix = source.id + '/' + source.graph + '/encounter:r0.5:member:';
        const readWorkshop = () => page.waitForFunction(prefix => {
          const members = window.__mythwroughtTest.mobRoster().filter(actor => actor.id.startsWith(prefix));
          return members.length === 3 ? members.sort((a,b) => a.id.localeCompare(b.id)) : null;
        }, prefix, { timeout: 40000 }).then(handle => handle.jsonValue());
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const occupants = await readWorkshop();
        assert.deepEqual(occupants.map(actor => actor.species), ['fd-species:ironbound-construct',
          'fd-species:crystal-corruptor', 'fd-species:bone-construct']);
        const before = await readBytes();
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus()?.health), 100);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), exposed);
        const warningVertices = await page.waitForFunction(() => {
          const vertices = Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return vertices > 0 ? vertices : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        const hitHealth = await page.waitForFunction(() => {
          const health = window.__mythwroughtTest.mobStatus()?.health;
          return health < 100 ? health : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        assert.equal(hitHealth, 95);
        assert.equal(await readBytes(), before);
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        assert.deepEqual((await readWorkshop()).map(actor => actor.id), occupants.map(actor => actor.id));
        assert.equal(await readBytes(), before);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, occupants, exposed,
          warningVertices, hitHealth, glError, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsKeeperHall) {
        startPhase('admit the three authored Vault Keepers in their original gallery');
        const entry = [505,-121,124], safe = [503,-121,128];
        const encounterId = 'encounter:r0.12';
        const prefix = source.id + '/' + source.graph + '/' + encounterId + ':member:';
        const memberIds = [0,1,2].map(index => prefix + index);
        const readHall = expected => page.waitForFunction(({ prefix, expected }) => {
          const members = window.__mythwroughtTest.mobRoster().filter(actor => actor.id.startsWith(prefix));
          const ids = members.map(actor => actor.id).sort();
          return ids.length === expected.length && ids.every((id, index) => id === expected[index]) ? members : null;
        }, { prefix, expected }, { timeout: 40000 }).then(handle => handle.jsonValue());
        const readTerminals = () => page.evaluate(({ memberIds, encounterId }) => memberIds.map(id =>
          window.__mythwroughtTest.forgottenDepthsEncounterTerminal(id, encounterId)), { memberIds, encounterId });
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const appeared = await readHall(memberIds);
        assert.ok(appeared.every(actor => actor.species === 'fd-species:vault-keeper'));
        assert.equal(new Set(appeared.map(actor => String(actor.position))).size, 3);
        assert.deepEqual(await readTerminals(), [false,false,false]);
        const warnings = await page.waitForFunction(() => {
          const vertices = Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return vertices > 504 ? vertices : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());

        startPhase('defeat one Vault Keeper and preserve its two companions');
        poses.push(await walkTo(safe, .13));
        const target = memberIds[0];
        assert.deepEqual(appeared.find(actor => actor.id === target).position, [502.5,-121,127.5]);
        for (const remaining of [66,58,50,42,34,26,18,10,2,0]) {
          await page.evaluate(id => {
            const game = window.__mythwroughtTest;
            const { position, height } = game.forgottenDepthsLiveEncounter(id).actor;
            game.aimAtStagedPoint(position[0], position[1] + height * .58, position[2]);
          }, target);
          await page.locator('#dig').tap();
          await page.getByText(remaining ? 'Hit Vault Keeper · ' + remaining + ' health' : 'Hit Vault Keeper · downed',
            { exact: true }).waitFor({ timeout: 20000 });
        }
        const revision = preparedExpedition.revision + 1;
        await waitForRevision(revision);
        const committed = await readBytes(), aggregate = JSON.parse(committed);
        const defeat = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(defeat.kind, 'dungeon-defeat');
        assert.equal(defeat.receipt.encounterId, encounterId);
        assert.deepEqual(defeat.receipt.actorIds, [target]);
        assert.deepEqual(await readTerminals(), [true,false,false]);
        assert.ok(!JSON.parse(aggregate.state).dungeon.defeatedBosses.includes(encounterId));
        await reload(basinSeed, activeGenerator);
        await waitForRevision(revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const survivors = await readHall(memberIds.slice(1));
        assert.deepEqual(await readTerminals(), [true,false,false]);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, appeared, warnings, poses,
          defeat, survivors, glError, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsKeeper) {
        startPhase('admit the original Vault Keeper and step inside its Vault Stomp ring');
        const entry = [504,-121,94], safe = [507,-121,92], ring = [505,-121,91];
        const readKeeper = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsLiveEncounter('keeper'));
        const readHealth = () => page.evaluate(() => window.__mythwroughtTest.mobStatus()?.health);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const admission = await page.waitForFunction(() => {
          const frame = window.__mythwroughtTest.forgottenDepthsLiveEncounter('keeper');
          return frame?.visible && frame.actor?.health === 74 ? frame : null;
        }, undefined, { timeout: 40000 }).then(handle => handle.jsonValue());
        assert.deepEqual(admission.actor.position, [508.5,-121,91.5]);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), safe);
        const warningVertices = await page.waitForFunction(() => {
          const vertices = Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return vertices > 0 ? vertices : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        await page.waitForFunction(() => document.querySelector('#scene').dataset.dungeonEncounterVertices === '0');
        const safeHealth = await readHealth();
        assert.equal(safeHealth, 100);
        poses.push(await walkTo(ring, .13));
        const hitHealth = await page.waitForFunction(() => {
          const health = window.__mythwroughtTest.mobStatus()?.health;
          return health < 100 ? health : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        assert.equal(hitHealth, 87);
        assert.deepEqual((await readKeeper()).actor.position, admission.actor.position);

        startPhase('defeat the authentic Vault Keeper using the stock Mine control');
        poses.push(await walkTo(safe, .13));
        const hits = [];
        for (const remaining of [66,58,50,42,34,26,18,10,2,0]) {
          await page.evaluate(() => {
            const game = window.__mythwroughtTest;
            const { position, height } = game.forgottenDepthsLiveEncounter('keeper').actor;
            game.aimAtStagedPoint(position[0], position[1] + height * .58, position[2]);
          });
          await page.locator('#dig').tap();
          await page.getByText(remaining ? 'Hit Vault Keeper · ' + remaining + ' health' : 'Hit Vault Keeper · downed',
            { exact: true }).waitFor({ timeout: 20000 });
          hits.push(remaining);
        }
        const revision = preparedExpedition.revision + 1;
        await waitForRevision(revision);
        const committed = await readBytes(), aggregate = JSON.parse(committed);
        const defeat = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(defeat.kind, 'dungeon-defeat');
        assert.deepEqual(defeat.receipt.actorIds, [admission.id]);
        assert.ok(JSON.parse(aggregate.state).dungeon.defeatedBosses.includes(admission.encounterId));
        const terminal = () => page.evaluate(({ id, encounterId }) =>
          window.__mythwroughtTest.forgottenDepthsEncounterTerminal(id, encounterId), admission);
        assert.equal(await terminal(), true);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        await reload(basinSeed, activeGenerator);
        await waitForRevision(revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 45,
          frame, { timeout: 25000 });
        assert.equal((await readKeeper()).actor, null);
        assert.equal(await terminal(), true);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, admission, poses,
          warningVertices, safeHealth, hitHealth, hits, defeat, glError, terminalColdNoRespawn: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsLiveCombat) {
        startPhase('fight the original Spectral Archer admitted by the normal signed game session');
        const entry = [472,-121,95];
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        const admission = await page.waitForFunction(() => {
          const frame = window.__mythwroughtTest.forgottenDepthsLiveEncounter();
          return frame?.visible && frame.actor?.health === 24 ? frame : null;
        }, undefined, { timeout: 45000 }).then(handle => handle.jsonValue());
        const healthAfterVolley = await page.waitForFunction(() => {
          const health = window.__mythwroughtTest.mobStatus()?.health;
          return health < 100 ? health : null;
        }, undefined, { timeout: 35000 }).then(handle => handle.jsonValue());
        assert.equal(healthAfterVolley, 95);
        poses.push(await walkTo([472,-121,93]));
        const hits = [];
        for (const remaining of [16,8,0]) {
          await page.evaluate(() => {
            const game = window.__mythwroughtTest;
            const { position, height } = game.forgottenDepthsLiveEncounter().actor;
            game.aimAtStagedPoint(position[0], position[1] + height * .58, position[2]);
          });
          await page.locator('#dig').tap();
          await page.getByText(remaining ? 'Hit Spectral Archer · ' + remaining + ' health' : 'Hit Spectral Archer · downed',
            { exact: true }).waitFor({ timeout: 20000 });
          hits.push(remaining);
        }
        const revision = preparedExpedition.revision + 1;
        await waitForRevision(revision);
        const committed = await readBytes(), aggregate = JSON.parse(committed), defeat = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(defeat.kind, 'dungeon-defeat');
        assert.deepEqual(defeat.receipt.actorIds, [admission.id]);
        const terminal = () => page.evaluate(({ id, encounterId }) =>
          window.__mythwroughtTest.forgottenDepthsEncounterTerminal(id, encounterId), admission);
        assert.equal(await terminal(), true);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        const legacyRows = await page.evaluate(async ({ scope, seed, prefix }) => {
          const { mobSaveKey } = await import(scope + 'src/mobs/live-game.mjs');
          const raw = localStorage.getItem(prefix + mobSaveKey(seed));
          return raw ? JSON.parse(JSON.parse(raw).payload).engine.entities : null;
        }, { scope, seed: basinSeed, prefix: V8_STORAGE_PREFIX });
        assert.ok(Array.isArray(legacyRows) && legacyRows.every(row => row.encounter === undefined));
        startPhase('revisit the real room offline and confirm that the defeated actor never reappears');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entry);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsLiveEncounter()?.actor === null);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 45,
          frame, { timeout: 25000 });
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsLiveEncounter()?.actor), null);
        assert.equal(await terminal(), true);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, admission, poses,
          healthAfterVolley, hits, defeat, ordinaryRosterPreserved: true, glError, terminalColdNoRespawn: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsRender) {
        startPhase('verify the full authored model catalog in the installed renderer');
        const { draw } = preparedExpedition;
        assert.equal(draw.drawn.actors, 1);
        assert.equal(draw.drawn.models, 1);
        assert.equal(draw.retired.actors, 0);
        assert.ok(draw.painted > 0);
        const modelCount = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsModelCount());
        assert.equal(await modelCount(), 26);
        assert.equal(draw.catalog, 26);
        const committed = await readBytes();
        assert.equal(JSON.parse(committed).receipts.some(entry => entry.request.source === 'fd:defeat'), false);
        startPhase('cold offline restore the original model catalog and unmodified save');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        assert.equal(await modelCount(), 26);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, glError,
          coldModelCatalog: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsDefeat) {
        startPhase('verify the native defeat receipt in the installed ordinary game shell');
        const { proposal, encounterId, priorRevision } = preparedExpedition.defeat;
        const terminal = () => page.evaluate(({ id, encounterId }) =>
          window.__mythwroughtTest.forgottenDepthsEncounterTerminal(id, encounterId), { id: proposal.id, encounterId });
        assert.equal(await terminal(), true);
        const committed = await readBytes(), aggregate = JSON.parse(committed);
        const outcome = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(outcome.kind, 'dungeon-defeat');
        assert.equal(outcome.receipt.receiptId, 'gi2:' + (priorRevision + 1));
        assert.deepEqual(outcome.receipt.actorIds, [proposal.id]);
        assert.equal(outcome.receipt.encounterId, encounterId);
        assert.equal(JSON.parse(aggregate.state).encounterDefeats, 1);
        assert.equal(aggregate.receipts.filter(entry => entry.request.source === 'fd:defeat').length, 1);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold offline restore the exact terminal identity and original save');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        assert.equal(await terminal(), true);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, outcome,
          glError, exactTerminalRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsArcDamage) {
        startPhase('walk into the authored Electric Arc after establishing a safe stance');
        const approach = [535,-145,150], target = [535.5,-145,154.5];
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsTrap()?.phase === 'ready',
          undefined, { timeout: 25000 });
        const before = await readBytes();
        const readHealth = () => page.evaluate(() => window.__mythwroughtTest.mobStatus()?.health);
        const safeHealth = await readHealth();
        assert.equal(safeHealth, 100);
        const [standing, warning] = await Promise.all([walkTo(target, .11), page.waitForFunction(() => {
          const trap = window.__mythwroughtTest.forgottenDepthsTrap();
          const vertices = Number(document.querySelector('#scene').dataset.dungeonTrapVertices);
          return trap?.id === 'trap:r2.5' && trap.phase === 'warning' && vertices > 0 ? { ...trap, vertices } : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue())]);
        assert.equal(warning.family, 'electric-arc');
        await page.getByText('The electric arc hit you', { exact: true }).waitFor({ timeout: 25000 });
        const hitHealth = await readHealth();
        assert.equal(hitHealth, 94);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsTrap()?.phase === 'cooldown',
          undefined, { timeout: 25000 });
        const cooldownHealth = await readHealth();
        assert.equal(cooldownHealth, hitHealth);
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsTrap()), null);
        assert.equal(await readBytes(), before);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, approach, standing, warning,
          safeHealth, hitHealth, cooldownHealth, glError, unchangedWorld: true, noColdReplay: true }, null, 2));
      } else if (forgottenDepthsAlarm) {
        startPhase('walk onto the authentic third-floor alarm plate in the installed game');
        const approach = [505,-145,185], plate = [505,-145,187];
        const readAlarm = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsAlarm());
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        const ready = await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsAlarm()?.phase === 'ready',
          undefined, { timeout: 25000 });
        await ready.dispose();
        const before = await readBytes();
        const watchWarning = page.waitForFunction(() => {
          const alarm = window.__mythwroughtTest.forgottenDepthsAlarm();
          const vertices = Number(document.querySelector('#scene').dataset.dungeonAlarmVertices);
          return alarm?.phase === 'warning' && vertices > 0 ? { ...alarm, vertices } : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        const [standing, warning] = await Promise.all([walkTo(plate), watchWarning]);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsAlarm()?.phase === 'cooldown',
          undefined, { timeout: 25000 });
        const settled = await readAlarm();
        assert.deepEqual(settled, { id: 'alarm:r2.15', phase: 'cooldown', requests: 1, accepted: 1 });
        assert.equal(await readBytes(), before);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('verify the original alarm is quiet after cold offline recovery');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsAlarm()?.phase === 'ready',
          undefined, { timeout: 25000 });
        assert.deepEqual(await readAlarm(), { id: 'alarm:r2.15', phase: 'ready', requests: 0, accepted: 0 });
        assert.equal(await readBytes(), before);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, approach, plate, standing,
          warning, settled, glError, noColdReplay: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsRetraction) {
        startPhase('walk onto the exact authored retracting staircase on the third floor');
        const start = [565,-145,189], top = [567,-143,189];
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
        const warning = page.getByText('The stone steps are retracting', { exact: true }).waitFor({ timeout: 25000 });
        const [standing] = await Promise.all([walkTo(top), warning]);
        poses.push(standing);
        await waitForRevision(preparedExpedition.revision + 1);
        const landed = await page.waitForFunction(() => {
          const player = window.__mythwroughtTest.m5ObservedPose();
          return player.onGround && Math.abs(player.feet + 145) < .035 && player.x > 567 && player.x < 568 ? player : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        poses.push(landed);
        const exact = await readBytes(), aggregate = JSON.parse(exact), state = JSON.parse(aggregate.state);
        const outcome = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(outcome.kind, 'dungeon-stairs-retracted');
        assert.equal(outcome.record.id, 'retract:r2.8');
        assert.deepEqual(state.retractedStairs, [outcome.record]);
        assert.equal(outcome.record.receipt.cells.length, 6);
        for (const cell of outcome.record.receipt.cells) assert.equal(await readCell(cell), 0);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold recover the six removed steps through their exact original receipt');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision + 1);
        for (const cell of outcome.record.receipt.cells) assert.equal(await readCell(cell), 0);
        assert.equal(await readBytes(), exact);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, poses, outcome,
          revision: aggregate.revision, glError, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsCamp) {
        startPhase('walk to the native expedition shelter and inspect it in the existing Map');
        poses.push(await walkTo(source.hub));
        await waitForRevision(2);
        const center = campProof.site.center, roof = [center[0],center[1] + 3,center[2]];
        const initialRows = new Set(JSON.parse(original[0]).edits.map(String));
        assert.ok(campProof.edits.every(row => initialRows.has(String(row))));
        for (const point of [[475,-121,127], center]) poses.push(await walkTo(point));
        await page.getByText('Sheltered expedition camp', { exact: true }).waitFor({ timeout: 25000 });
        const reportCamp = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsCamp());
        const sheltered = await reportCamp();
        assert.deepEqual(sheltered, { id: 'camp:r0.1', status: 'sheltered', sheltered: true });
        await page.getByRole('button', { name: 'Open explored world map', exact: true }).tap();
        await page.getByText('Dungeon floor 1 · 2 discovered rooms · Sheltered camp', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Close exploration map', exact: true }).tap();
        const committed = await readBytes();
        startPhase('mine one roof cell through the normal editor and observe the resulting unfinished camp');
        poses.push(await walkTo([478,-121,128]));
        await page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), roof);
        await page.waitForFunction(cell => document.querySelector('#scene').dataset.targetBlock === cell,
          roof.join(','), { timeout: 25000 });
        await page.locator('#dig').tap();
        assert.equal(await readCell(roof), 0);
        poses.push(await walkTo(center));
        await page.getByText('Expedition camp needs a roof and posts', { exact: true }).waitFor({ timeout: 25000 });
        const unfinished = await reportCamp();
        assert.deepEqual(unfinished, { id: 'camp:r0.1', status: 'unfinished', sheltered: false });
        await saveWithMenu();
        const before = JSON.parse(original[0]);
        const modified = await saved(basinSeed);
        assert.deepEqual(JSON.parse(modified[0]), { ...before,
          edits: before.edits.filter(row => row.slice(0,3).join(',') !== roof.join(',')) });
        assert.equal(modified[1], original[1]);
        startPhase('cold recover the changed native camp without stale shelter status');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(2);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), center);
        await page.getByText('Expedition camp needs a roof and posts', { exact: true }).waitFor({ timeout: 25000 });
        assert.deepEqual(await reportCamp(), unfinished);
        assert.deepEqual(await saved(basinSeed), modified);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, roof, nativeRows: campProof.edits.length,
          sheltered, unfinished, exactColdRecovery: true, unchangedDungeonReceipts: true }, null, 2));
      } else if (forgottenDepthsBuild) {
        startPhase('walk to the ordinary Treasury interior and protect the original masonry');
        poses.push(await walkTo(source.hub));
        await waitForRevision(2);
        const committed = await readBytes();
        const standing = [477,-121,128], cell = [477,-121,126], support = [477,-122,126];
        for (const point of [[475,-121,128], standing]) poses.push(await walkTo(point));
        const pointAt = target => page.evaluate(target => window.__mythwroughtTest.aimAt(...target), target);
        const targetIs = point => page.waitForFunction(cell =>
          document.querySelector('#scene').dataset.targetBlock === cell, point.join(','), { timeout: 25000 });
        await pointAt(support);
        await targetIs(support);
        await page.locator('#dig').tap();
        await page.getByText('Forgotten Depths source stone preserved', { exact: true }).waitFor({ timeout: 20000 });
        assert.equal(await readCell(support), 3);
        assert.equal(await readCell(cell), 0);
        startPhase('place ordinary stone through the normal editor and save its one native row');
        await page.getByRole('button', { name: 'Place selected block', exact: true }).tap({ timeout: 25000 });
        assert.equal(await readCell(cell), 3);
        await saveWithMenu();
        const modified = await saved(basinSeed), old = JSON.parse(original[0]);
        const edits = [...old.edits,[...cell, 3]].sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
        assert.deepEqual(JSON.parse(modified[0]), { ...old, edits });
        assert.equal(modified[1], original[1]);
        startPhase('cold offline recover the stone and mine it back to the original authored cavity');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(2);
        assert.equal(await readCell(cell), 3);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), standing);
        await pointAt(cell);
        await targetIs(cell);
        await page.locator('#dig').tap();
        assert.equal(await readCell(cell), 0);
        assert.equal(await readCell(support), 3);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, cell, support,
          ordinaryEdit: [...cell,3], restoredOriginalSave: true, unchangedDungeonReceipts: true }, null, 2));
      } else if (forgottenDepthsFlood) {
        startPhase('walk the original first-floor loop to the authored basin trigger');
        for (const [index, point] of [[445,-121,94], [445,-121,69]].entries()) {
          poses.push(await walkTo(point));
          await waitForRevision(index + 2);
        }
        const id = 'flood:r0.15:deep-v1';
        const startPlatform = page.getByRole('button', { name: 'Start moving platform' });
        if (forgottenDepthsPlatform) assert.equal(await startPlatform.count(), 0);
        const cells = await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsFloodCells(id), id);
        const readBasin = () => page.evaluate(cells =>
          cells.map(cell => window.__mythwroughtTest.block(...cell)), cells);
        assert.equal(cells.length, 39);
        assert.ok((await readBasin()).every(type => type === 0));
        poses.push(await walkTo([446,-121,66]));
        await waitForRevision(4);
        const filled = JSON.parse(await readBytes());
        const fill = JSON.parse(filled.receipts.at(-1).outcome);
        assert.equal(fill.kind, 'dungeon-basin-filled');
        assert.equal(fill.record.id, id);
        assert.ok((await readBasin()).every(type => type === 76));
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold restore the wet basin, swim with original controls and let the original timer drain it');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(4);
        assert.ok((await readBasin()).every(type => type === 76));
        await page.evaluate(() => window.__mythwroughtTest.teleportCave(450,-121,69));
        const wetPose = await page.waitForFunction(() => {
          const game = window.__mythwroughtTest;
          const pose = game.m5ObservedPose(), immersion = game.observedWaterImmersion();
          const waterSections = Number(document.querySelector('#scene').dataset.waterSections);
          return immersion >= .35 && waterSections > 0 ? { ...pose, immersion, waterSections } : null;
        }, undefined, { timeout: 25000 }).then(handle => handle.jsonValue());
        await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(450.5, -117.1, 71.5));
        await page.keyboard.down('w');
        let swimming;
        try {
          swimming = await page.waitForFunction(z => {
            const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
            return pose.z > z + .35 && !pose.onGround && game.observedWaterImmersion() >= .35 ? pose : null;
          }, wetPose.z, { timeout: 20000 }).then(handle => handle.jsonValue());
        } finally { await page.keyboard.up('w'); }
        await waitForRevision(5);
        const drained = JSON.parse(await readBytes()), checked = JSON.parse(drained.receipts.at(-1).outcome);
        assert.equal(checked.kind, 'dungeon-basin-drained');
        assert.equal(checked.record.fill.receiptId, fill.receipt.receiptId);
        assert.equal(checked.record.drain.receiptId, 'gi2:5');
        assert.ok((await readBasin()).every(type => type === 0));
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        const floodEvidence = { release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, cells, wetPose, swimming,
          fill, drain: checked, revision: drained.revision, glError, wetColdRestore: true, unchangedWorld: true };
        if (forgottenDepthsPlatform) {
          startPhase('initialize and shift the original platform on the dry track using installed touch controls');
          const stations = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsPlatformStations('platform:r0.15'));
          assert.equal(stations.length, 4);
          const readStations = () => page.evaluate(stations => stations.map(station =>
            station.map(cell => window.__mythwroughtTest.block(...cell))), stations);
          assert.deepEqual(await readStations(), [[0,0],[0,0],[0,0],[0,0]]);
          await page.evaluate(() => window.__mythwroughtTest.teleportCave(445,-121,69));
          await startPlatform.tap();
          await waitForRevision(6);
          assert.deepEqual(await readStations(), [[3,3],[0,0],[0,0],[0,0]]);
          await page.getByRole('button', { name: 'Move platform', exact: true }).tap();
          await waitForRevision(7);
          assert.deepEqual(await readStations(), [[0,0],[3,3],[0,0],[0,0]]);
          const committed = await readBytes(), aggregate = JSON.parse(committed);
          const moves = aggregate.receipts.slice(-2).map(entry => JSON.parse(entry.outcome));
          assert.deepEqual(moves.map(move => [move.kind, JSON.parse(move.record.checkpoint).state.index, move.record.receipt.receiptId]),
            [['dungeon-platform-station', 0, 'gi2:6'], ['dungeon-platform-station', 1, 'gi2:7']]);
          await saveWithMenu();
          assert.deepEqual(await saved(basinSeed), original);
          startPhase('cold offline restore only the proved platform station');
          await reload(basinSeed, activeGenerator);
          await waitForRevision(7);
          assert.deepEqual(await readStations(), [[0,0],[3,3],[0,0],[0,0]]);
          assert.equal(await readBytes(), committed);
          assert.deepEqual(await saved(basinSeed), original);
          assert.deepEqual(errors, []);
          const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
          assert.equal(glError, 0);
          console.log(JSON.stringify({ ...floodEvidence, stations, moves, revision: 7, glError, platformColdRestore: true }, null, 2));
        } else console.log(JSON.stringify(floodEvidence, null, 2));
      } else if (forgottenDepthsAmbush) {
        startPhase('inspect the protected original stone alcove after the connected native approach');
        await page.evaluate(() => window.__mythwroughtTest.teleportCave(445,-121,69));
        const id = 'ambush:r0.15';
        const cells = await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsAmbushDoor(id), id);
        const readDoor = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), cells);
        assert.equal(cells.length, 6);
        const sealed = await readDoor();
        assert.ok(sealed.every(type => [3,4,5,6,8].includes(type)));
        poses.push(await walkTo([441,-121,67]));
        await page.evaluate(() => window.__mythwroughtTest.aimAt(440,-120,67));
        const inspect = page.getByRole('button', { name: 'Inspect stone alcove', exact: true });
        await inspect.waitFor({ timeout: 25000 });
        await page.locator('#dig').tap();
        await page.getByText('Forgotten Depths source stone preserved', { exact: true }).waitFor({ timeout: 25000 });
        assert.deepEqual(await readDoor(), sealed);
        await inspect.tap();
        await page.getByText('Stone rattles inside the alcove', { exact: true }).waitFor({ timeout: 25000 });
        await waitForRevision(preparedExpedition.revision + 1);
        assert.deepEqual(await readDoor(), cells.map(() => 0));
        poses.push(await walkTo([439,-121,67]), await walkTo([441,-121,67]));
        const committed = await readBytes(), aggregate = JSON.parse(committed);
        const outcome = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(outcome.kind, 'dungeon-ambush-alcove-opened');
        assert.equal(outcome.record.id, id);
        assert.equal(JSON.parse(outcome.record.checkpoint).state.phase, 'ready-actor');
        assert.deepEqual(outcome.record.receipt.remove, cells);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold offline restore the original alcove opening without changing the save');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision + 1);
        assert.deepEqual(await readDoor(), cells.map(() => 0));
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, poses, sealed, cells, outcome,
          revision: aggregate.revision, glError, exactColdRecovery: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsGravity) {
        startPhase('enter the first-floor gravity room and walk onto the exact authored trigger');
        for (const [index, point] of [[445,-121,94], [445,-121,69]].entries()) {
          poses.push(await walkTo(point));
          await waitForRevision(index + 2);
        }
        const trigger = [445,-121,64];
        const watchWarning = page.waitForFunction(() => {
          const vertices = Number(document.querySelector('#scene').dataset.dungeonGravityVertices);
          return vertices > 0 ? vertices : null;
        }, undefined, { timeout: 35000 }).then(handle => handle.jsonValue());
        const [contact, warningVertices] = await Promise.all([walkTo(trigger, .115), watchWarning]);
        poses.push(contact);
        await waitForRevision(4);
        const crossing = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
        const committed = await readBytes(), aggregate = JSON.parse(committed);
        const outcome = JSON.parse(aggregate.receipts.at(-1).outcome);
        assert.equal(outcome.kind, 'dungeon-gravity-displacement');
        assert.equal(outcome.record.id, 'gravity:r0.15');
        assert.equal(outcome.record.receipt.receiptId, 'gi2:4');
        assert.deepEqual(JSON.parse(aggregate.state).gravityRecords, [outcome.record]);
        const { from, to } = outcome.displacement;
        const travelled = Math.hypot(...to.map((position, axis) => position - from[axis]));
        assert.ok(travelled > 2.8 && travelled <= 3.000001);
        assert.ok(crossing.onGround && Math.hypot(crossing.x - to[0], crossing.feet - to[1], crossing.z - to[2]) < .015);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('restore the exact gravity receipt cold and revisit without displacing the player twice');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(4);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), trigger);
        const frame = await page.locator('#scene').evaluate(scene => Number(scene.dataset.renderedFrames));
        await page.waitForFunction(frame => Number(document.querySelector('#scene').dataset.renderedFrames) > frame + 55,
          frame, { timeout: 25000 });
        const standing = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
        assert.ok(standing.onGround && Math.abs(standing.x - trigger[0] - .5) < .02);
        assert.equal(await page.locator('#scene').getAttribute('data-dungeon-gravity-vertices'), '0');
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, warningVertices, outcome,
          travelled, crossing, standing, revision: aggregate.revision, glError, noColdReplay: true, unchangedWorld: true }, null, 2));
      } else if (alphaPreviewCanonicalTrap) {
        startPhase('claim the original Aetherheart and attach its canonical health owner');
        const committed = await readBytes();
        const healthBytes = () => readWorldGameplayBytes(activeGenerator, 'private-aetherwilds');
        const healthAt = amount => page.waitForFunction(expected => {
          const player = window.__mythwroughtTest.mobStatus();
          return player?.healthAuthority === 'canonical' && player.health === expected;
        }, amount, { timeout: 30000 });
        await page.waitForFunction(() => document.querySelector('#scene').dataset.mobWriter === 'active');
        await page.evaluate(() => {
          const game = window.__mythwroughtTest;
          game.mobAcceptanceFixture('sheep');
          game.teleportCave(143, -26, 126);
          game.aimAt(143, -24, 128);
        });
        await page.getByRole('button', { name: 'Claim Aetherheart', exact: true }).tap({ timeout: 60000 });
        await healthAt(100);

        startPhase('activate the original Shattered Conclave projectile strip with canonical health attached');
        await page.evaluate(() => window.__mythwroughtTest.teleportCave(-26, -161, 370));
        const trapAt = target => page.waitForFunction(phase => {
          const trap = window.__mythwroughtTest.forgottenDepthsTrap();
          if (trap?.id !== 'trap:r1.6' || trap.phase !== phase || phase === 'active' && !trap.exposure.length) return null;
          return trap;
        }, target, { timeout: 30000 }).then(handle => handle.jsonValue());
        await trapAt('ready');
        const [position, warning] = await Promise.all([walkTo([-26, -161, 375], .11), trapAt('warning')]);
        assert.equal(warning.cycle, 1);
        assert.equal(warning.family, 'spectral-projectiles');
        const exposure = await trapAt('active');
        assert.equal(exposure.cycle, 1);
        await healthAt(93);
        await trapAt('cooldown');
        const raw = await healthBytes(), aggregate = JSON.parse(raw), state = JSON.parse(aggregate.state);
        assert.equal(state.claimedSite, 'aw:gateway:v2:-743:143:-27:128');
        assert.equal(state.inventory.aetherheart, 1);
        const damage = aggregate.receipts.filter(row => row.request.source === 'health:event');
        assert.equal(damage.length, 1);
        const [receipt] = damage;
        assert.equal(JSON.parse(receipt.request.evidence).source, 'dungeon-trap:trap:r1.6:1');
        const effect = JSON.parse(receipt.outcome);
        assert.equal(effect.healthBefore, 100);
        assert.equal(effect.healthAfter, 93);
        assert.equal(state.health.health, 93);
        assert.equal(state.healthPending, null);
        assert.deepEqual(aggregate.receipts.slice(-3).map(row => row.request.source), ['health:reserve', 'health:event', 'health:clear']);
        assert.equal(await readBytes(), committed);

        startPhase('recover the original canonical trap hit and dungeon receipts offline');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision);
        await healthAt(93);
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsTrap()), null);
        assert.equal(await healthBytes(), raw);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed, source,
          generator: activeGenerator, offlineAssets: assets.length, preparedExpedition, position, warning, exposure, receipt,
          healthBefore: 100, healthAfter: 93, exactColdHealth: true, originalDungeonAndWorldUnchanged: true,
          controlledCreatureFixture: 'passive-sheep' }, null, 2));
      } else if (forgottenDepthsTrap) {
        startPhase('walk the original loop and reach an untriggered freezing vent');
        for (const [index, point] of [[445,-121,94], [445,-121,69]].entries()) {
          poses.push(await walkTo(point));
          await waitForRevision(index + 2);
        }
        const ready = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsTrap());
        assert.deepEqual(ready, { id: 'trap:r0.15', family: 'freezing-vent', phase: 'ready', cycle: 0, exposure: [] });
        assert.equal(await page.locator('#scene').getAttribute('data-dungeon-trap-vertices'), '0');
        const readHealth = () => page.evaluate(() => window.__mythwroughtTest.mobStatus()?.health);
        if (forgottenDepthsFrostDamage) assert.equal(await readHealth(), 100);
        startPhase('step into the original trigger and observe warning and physical exposure');
        const findTrap = phase => page.waitForFunction(phase => {
          const trap = window.__mythwroughtTest.forgottenDepthsTrap();
          const vertices = Number(document.querySelector('#scene').dataset.dungeonTrapVertices);
          if (trap?.phase !== phase || vertices <= 0 || phase === 'active' && !trap.exposure.length) return null;
          return { ...trap, vertices };
        }, phase, { timeout: 24000 }).then(handle => handle.jsonValue());
        const [position, warning] = await Promise.all([walkTo([445,-121,64.3], .11), findTrap('warning')]);
        poses.push(position);
        assert.equal(warning.cycle, 1);
        assert.deepEqual(warning.exposure, []);
        const exposure = await findTrap('active');
        assert.equal(exposure.cycle, 1);
        assert.ok(exposure.exposure.some(cell => cell[0] === 445 && cell[2] === 64));
        let frost;
        if (forgottenDepthsFrostDamage) {
          await page.getByText('The freezing vent hit you', { exact: true }).waitFor({ timeout: 24000 });
          const hitHealth = await readHealth();
          assert.equal(hitHealth, 95);
          await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsTrap()?.phase === 'cooldown',
            undefined, { timeout: 30000 });
          const cooldownHealth = await readHealth();
          assert.equal(cooldownHealth, hitHealth);
          frost = { safeHealth: 100, hitHealth, cooldownHealth, originalCycle: exposure.cycle };
        }
        const committed = await readBytes(), record = JSON.parse(committed);
        const dungeon = JSON.parse(record.state);
        assert.deepEqual(dungeon.discovered, ['r0.0','r0.15','r0.3']);
        assert.deepEqual(dungeon.disarmedTraps, []);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold restart with no replayed trap warning and exact room receipts');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(3);
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsTrap()), null);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, ready, warning, exposure, frost,
          revision: record.revision, glError, unchangedAfterOfflineReentry: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsPuzzle) {
        startPhase('walk the original connected rooms to the Sunken Treasury rune puzzle');
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
        poses.push(await walkTo(source.entrance));
        await waitForRevision(1);
        for (const [index, point] of [source.hub, [475,-121,94], [475,-121,64]].entries()) {
          poses.push(await walkTo(point));
          await waitForRevision(index + 2);
        }
        const stationButton = page.getByRole('button', { name: 'Use dungeon station', exact: true });
        await stationButton.waitFor({ state: 'hidden', timeout: 20000 });
        const stations = [[475,-121,61], [478,-121,64], [475,-121,67], [472,-121,64]];
        const steps = [];
        startPhase('read the original clue at each rune and use the four native stations in order');
        for (const [index, station] of stations.entries()) {
          poses.push(await walkTo(station));
          await page.getByText('The tribute ledger · Rite position ' + (index + 1) + ' of four', { exact: true })
            .waitFor({ timeout: 25000 });
          await stationButton.tap({ timeout: 25000 });
          await waitForRevision(index + 5);
          const { puzzleProgress, dungeon } = JSON.parse(JSON.parse(await readBytes()).state);
          assert.equal(puzzleProgress[0].step, index + 1);
          assert.deepEqual(dungeon.solvedPuzzles, index === 3 ? ['puzzle:r0.4'] : []);
          steps.push(puzzleProgress[0]);
        }
        await page.getByText('Dungeon puzzle solved', { exact: true }).waitFor();
        const committed = await readBytes(), record = JSON.parse(committed), state = JSON.parse(record.state);
        const outcomes = record.receipts.slice(4).map(row => JSON.parse(row.outcome));
        assert.deepEqual(outcomes.map(value => value.station), ['s1', 's2', 's3', 's0']);
        assert.equal(outcomes[3].receipt.receiptId, 'gi2:8');
        assert.deepEqual(outcomes[3].receipt.progress, state.puzzleProgress[0]);
        assert.deepEqual(state.dungeon.claimedRewards, []);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold offline recover the original puzzle outcome and all four station receipts');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(8);
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, steps, outcomes,
          dungeon: state.dungeon, revision: record.revision, unchangedAfterOfflineReentry: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsWalkway) {
        const approach = [475, -169, 88], edge = [478, -167, 88], center = [480, -167, 88];
        const cells = [];
        for (let x = 479; x <= 481; x++)
          for (let z = 88; z <= 89; z++) cells.push([x, -168, z]);
        const readDeck = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), cells);
        startPhase('approach the original authored walkway through the real trap room');
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        const before = await readBytes(), originalDeck = await readDeck();
        assert.ok(preparedExpedition.rooms.includes('r4.16'));
        assert.ok(originalDeck.every(id => id > 0));
        poses.push(await walkTo(edge));
        assert.equal(await readBytes(), before);
        const warning = page.getByText('The stone walkway is cracking', { exact: true }).waitFor({ timeout: 25000 });
        const [standing] = await Promise.all([walkTo(center), warning]);
        poses.push(standing);
        startPhase('observe the collapse receipt and the actual two-block fall onto the room floor');
        await waitForRevision(preparedExpedition.revision + 1);
        assert.deepEqual(await readDeck(), cells.map(() => 0));
        const landed = await page.waitForFunction(() => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.abs(pose.feet + 169) < .035 && pose.x > 479 && pose.x < 482 ? pose : null;
        }, undefined, { timeout: 20000 }).then(handle => handle.jsonValue());
        poses.push(landed);
        const committed = await readBytes(), record = JSON.parse(committed);
        const { dungeon, collapsedWalkways } = JSON.parse(record.state);
        assert.deepEqual(collapsedWalkways, ['walkway:r4.16']);
        assert.deepEqual(dungeon.disarmedTraps, []);
        assert.deepEqual(dungeon.openDoors, preparedExpedition.openDoors);
        const collapse = JSON.parse(record.receipts.at(-1).outcome);
        assert.deepEqual(collapse, { kind: 'dungeon-walkway-collapsed', walkwayId: 'walkway:r4.16',
          proposalId: source.id + '/walkway:r4.16:1', cells, layoutDigest: source.graph });
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('recover the six collapsed cells on a cold offline restart');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(preparedExpedition.revision + 1);
        assert.deepEqual(await readDeck(), cells.map(() => 0));
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, preparedExpedition, poses, originalDeck, collapse,
          collapsedWalkways, revision: record.revision, unchangedAfterOfflineReentry: true, unchangedWorld: true }, null, 2));
      } else if (forgottenDepthsStair) {
        const approach = [571, -121, 99], keyStation = [505, -121, 124];
        const hatchCells = [];
        for (let x = 567; x <= 569; x++)
          for (let z = 98; z <= 100; z++) hatchCells.push([x, -122, z]);
        const readHatchCells = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), hatchCells);
        const position = point => page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), point);
        const useHatch = () => page.getByRole('button', { name: 'Open stair hatch', exact: true }).tap({ timeout: 25000 });
        startPhase('walk the connected original rooms without taking their dungeon key');
        await position(start);
        poses.push(await walkTo(source.entrance));
        await waitForRevision(1);
        for (const [index, point] of [source.hub, keyStation, [505,-121,94], [535,-121,94], [565,-121,94]].entries()) {
          poses.push(await walkTo(point));
          await waitForRevision(index + 2);
        }
        const routeRooms = ['r0.0', 'r0.1', 'r0.12', 'r0.7', 'r0.8', 'r0.9'];
        await position(approach);
        const locked = await readBytes();
        assert.deepEqual(JSON.parse(JSON.parse(locked).state).discovered, routeRooms);
        assert.deepEqual(new Set(await readHatchCells()), new Set([3]));
        await useHatch();
        await page.getByText('Take this floor’s dungeon key to unlock the stair hatch', { exact: true }).waitFor();
        assert.equal(await readBytes(), locked);
        assert.deepEqual(new Set(await readHatchCells()), new Set([3]));
        startPhase('take the key from its original station and commit its separate hatch receipt');
        await position(keyStation);
        await page.getByRole('button', { name: 'Take dungeon key', exact: true }).tap({ timeout: 25000 });
        await waitForRevision(7);
        const keyState = JSON.parse(JSON.parse(await readBytes()).state);
        assert.deepEqual(keyState.dungeon.openDoors, []);
        assert.equal(keyState.keyReceipts[0].receiptId, 'gi2:7');
        assert.equal(keyState.keyReceipts[0].kind, 'key');
        await position(approach);
        await useHatch();
        await waitForRevision(8);
        assert.deepEqual(new Set(await readHatchCells()), new Set([0]));
        assert.equal(await readCell([535, -120, 109]), 3);
        startPhase('descend the hatch using the original swept player controller');
        poses.push(await walkTo([570, -121, 99]));
        await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(556.5, -131.45, 99.5));
        await page.keyboard.down('w');
        try {
          await page.waitForFunction(() => {
            const pose = window.__mythwroughtTest.m5ObservedPose();
            return pose.x < 558.5 && pose.feet < -131;
          }, undefined, { timeout: 20000 });
        } finally { await page.keyboard.up('w'); }
        // Release forward before checking the settled landing. The real body
        // can drift west while gravity finishes the final step.
        poses.push(await page.waitForFunction(() => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.abs(pose.feet + 133) < .035 &&
            pose.x > 554.9 && pose.x < 559.5 && pose.z > 98 && pose.z < 101 ? pose : null;
        }, undefined, { timeout: 20000 }).then(handle => handle.jsonValue()));
        for (const point of [[557, -133, 94], [565, -133, 94]]) poses.push(await walkTo(point));
        await waitForRevision(9);
        const committed = await readBytes(), record = JSON.parse(committed);
        const { dungeon, keyReceipts } = JSON.parse(record.state);
        assert.deepEqual(dungeon.openDoors, ['e55']);
        assert.deepEqual(dungeon.discovered, [...routeRooms, 'r1.0']);
        const pickup = JSON.parse(record.receipts[6].outcome), hatch = JSON.parse(record.receipts[7].outcome);
        assert.equal(pickup.kind, 'dungeon-key-claimed');
        assert.equal(hatch.kind, 'dungeon-stair-hatch-opened');
        assert.deepEqual(keyReceipts, [pickup.receipt, hatch.receipt]);
        assert.equal(pickup.receipt.keyId, 'k0');
        assert.equal(hatch.receipt.gateId, 'e55');
        assert.equal(hatch.receipt.keyReceiptId, pickup.receipt.receiptId);
        assert.equal(hatch.receipt.settledRevision, source.graph);
        if (forgottenDepthsWeighted) {
          startPhase('walk the lower hall to the weighted pedestals and use real Place controls');
          for (const [index, point] of [[535,-133,94], [535,-133,64]].entries()) {
            poses.push(await walkTo(point));
            await waitForRevision(index + 10);
          }
          const cells = [[532,-133,64], [535,-133,61]], inputs = [[532,-133,66], [535,-133,59]];
          const place = page.getByRole('button', { name: 'Place selected block', exact: true });
          for (const [index, cell] of cells.entries()) {
            poses.push(await walkTo(inputs[index]));
            await page.evaluate(([x,y,z]) => window.__mythwroughtTest.aimAt(x,y-1,z), cell);
            await page.waitForFunction(cell => document.querySelector('#scene').dataset.targetPlace === cell,
              cell.join(','), { timeout: 25000 });
            await place.tap({ timeout: 25000 });
            await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 3,
              cell, { timeout: 25000 });
          }
          poses.push(await walkTo([535,-133,64]));
          await page.getByRole('button', { name: 'Use dungeon station', exact: true }).tap({ timeout: 25000 });
          await waitForRevision(12);
          const solution = await readBytes(), aggregate = JSON.parse(solution);
          const result = JSON.parse(aggregate.receipts.at(-1).outcome);
          const progress = JSON.parse(aggregate.state);
          assert.equal(result.kind, 'dungeon-puzzle-solved');
          assert.equal(result.receipt.puzzleId, 'puzzle:r1.12');
          assert.deepEqual(progress.dungeon.solvedPuzzles, ['puzzle:r1.12']);
          assert.deepEqual(progress.dungeon.claimedRewards, []);
          await saveWithMenu();
          const withWeights = await saved(basinSeed), raw = JSON.parse(original[0]);
          const edits = [...raw.edits, ...cells.map(cell => [...cell, 3])]
            .sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
          assert.deepEqual(JSON.parse(withWeights[0]), { ...raw, edits });
          assert.equal(withWeights[1], original[1]);
          startPhase('cold recover the original puzzle receipt and ordinary stone save rows');
          await reload(basinSeed, activeGenerator);
          await waitForRevision(12);
          for (const cell of cells) assert.equal(await readCell(cell), 3);
          assert.equal(await readBytes(), solution);
          assert.deepEqual(await saved(basinSeed), withWeights);
          assert.deepEqual(errors, []);
          console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
            generator: activeGenerator, offlineAssets: assets.length, source, poses, cells, result,
            revision: aggregate.revision, exactNativeEdits: true, exactColdRecovery: true }, null, 2));
        } else {
          await saveWithMenu();
          assert.deepEqual(await saved(basinSeed), original);
          startPhase('cold recover the keyed aperture and walk back up the original twelve-block stair');
          await reload(basinSeed, activeGenerator);
          await waitForRevision(9);
          assert.deepEqual(new Set(await readHatchCells()), new Set([0]));
          await position([557, -133, 99]);
          for (const point of [[570, -121, 99], [570, -121, 97]]) poses.push(await walkTo(point));
          assert.equal(await readBytes(), committed);
          assert.deepEqual(await saved(basinSeed), original);
          const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
          assert.equal(glError, 0);
          assert.deepEqual(errors, []);
          console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
            generator: activeGenerator, offlineAssets: assets.length, source, poses, pickup, hatch, hatchCells, dungeon,
            glError, revision: record.revision, lockedBeforeKey: true, unchangedAfterOfflineReentry: true,
            unchangedWorld: true }, null, 2));
        }
      } else if (forgottenDepthsGate) {
        startPhase('walk to the original concealed Sunken Treasury door');
        const approach = [535, -121, 107], target = [535, -120, 109], nextDoor = [535, -120, 139];
        const rewardCell = [537,-121,126];
        const readReward = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsReward());
        const takeReward = page.getByRole('button', { name: 'Take dungeon reward', exact: true });
        if (forgottenDepthsReward) {
          await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), rewardCell);
          assert.equal(await readReward(), null);
          await page.evaluate(() => window.__mythwroughtTest.teleportCave(535,-121,94));
        } else {
          await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
          for (const [index, point] of [source.entrance, source.hub, [505,-121,124], [505,-121,94], [535,-121,94]].entries()) {
            poses.push(await walkTo(point));
            await waitForRevision(index + 1);
          }
        }
        poses.push(await walkTo([535, -121, 106]));
        const gateCells = [];
        for (let x = 534; x <= 536; x++)
          for (let y = -121; y <= -118; y++) gateCells.push([x, y, 109]);
        const readGateCells = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), gateCells);
        assert.deepEqual(new Set(await readGateCells()), new Set([3]));
        assert.equal(await readCell(nextDoor), 3);
        await page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), target);
        await page.waitForFunction(cell =>
          document.querySelector('#scene').dataset.targetBlock === cell,
        target.join(','), { timeout: 25000 });
        const prior = await readBytes();
        const doorRevision = JSON.parse(prior).revision + 1, secretRevision = doorRevision + 1;
        const openDoor = page.getByRole('button', { name: 'Open concealed stone door', exact: true });
        await openDoor.waitFor({ state: 'hidden', timeout: 25000 });
        await page.getByRole('button', { name: 'Place selected block', exact: true }).tap();
        await page.getByText('Forgotten Depths source stone preserved', { exact: true }).waitFor();
        assert.equal(await readBytes(), prior);
        poses.push(await walkTo(approach));
        await page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), target);
        const meshBefore = await page.evaluate(() => window.__mythwroughtTest.snapshot().editMeshBatches);
        await openDoor.tap({ timeout: 25000 });
        await waitForRevision(doorRevision);
        assert.deepEqual(new Set(await readGateCells()), new Set([0]));
        assert.equal(await readCell(nextDoor), 3);
        const meshAfter = await page.evaluate(() => window.__mythwroughtTest.snapshot().editMeshBatches);
        assert.equal(meshAfter, meshBefore + 1);
        const secret = [535, -121, 124];
        poses.push(await walkTo(secret));
        await waitForRevision(secretRevision);
        let reward, loot;
        if (forgottenDepthsReward) {
          assert.equal(await readReward(), null);
          poses.push(await walkTo(rewardCell));
          reward = await readReward();
          assert.equal(reward?.site.id, 'reward:r0.21');
          assert.deepEqual(reward.site.cell, rewardCell);
          assert.equal(reward.request.sourceRef, 'fd:secret:sunken-treasury');
          assert.equal(reward.request.authority, 'dungeon-proposal');
          assert.equal(reward.request.claimId, reward.site.claimId);
          assert.match(reward.request.claimId, /^fd-claim:[a-f0-9]{32}$/);
          if (forgottenDepthsLoot) {
            await takeReward.tap();
            await waitForRevision(secretRevision + 1);
            await takeReward.waitFor({ state: 'hidden' });
            assert.equal(await readReward(), null);
            loot = JSON.parse(JSON.parse(await readBytes()).receipts.at(-1).outcome);
            assert.equal(loot.kind, 'dungeon-reward-taken');
            assert.equal(loot.tableId, 'artifice:loot:sunken-treasury-secret');
            assert.equal(loot.receipt.claimId, reward.site.claimId);
            assert.equal(loot.receipt.receiptId, 'gi2:' + (secretRevision + 1));
            assert.equal(loot.awards.length, 1);
          }
        }
        const committed = await readBytes(), record = JSON.parse(committed), state = JSON.parse(record.state), dungeon = state.dungeon;
        assert.deepEqual(dungeon.openDoors, ['e24']);
        assert.ok(dungeon.discovered.includes('r0.21'));
        assert.deepEqual(dungeon.claimedRewards, loot ? [reward.site.id] : []);
        if (loot) {
          const [{ itemId, quantity }] = loot.awards;
          assert.equal(state.inventory.revision, 1);
          assert.deepEqual(state.inventory.stock, { [itemId]: quantity });
          assert.equal(record.receipts.filter(entry => entry.request.source === 'artifice:loot:dungeon-site').length, 1);
        }
        const door = JSON.parse(record.receipts[doorRevision - 1].outcome);
        assert.equal(door.kind, 'dungeon-concealed-door-revealed');
        assert.equal(door.receipt.receiptId, 'gi2:' + doorRevision);
        assert.equal(door.receipt.edgeId, 'e24');
        assert.equal(door.receipt.scope.at(-1), source.graph);
        assert.equal(door.receipt.settledRevision, source.graph);
        assert.deepEqual(new Set(door.receipt.remove.map(String)), new Set(gateCells.map(String)));
        assert.deepEqual(JSON.parse(record.state).secretReceipts, [door.receipt]);
        assert.equal(record.receipts[doorRevision - 1].claim, source.id + '/' + source.graph + '/gate/e24');
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        if (loot) {
          const [{ itemId, quantity }] = loot.awards;
          const label = quantity + ' × ' + itemId.split(':').at(-1).replaceAll('-', ' ');
          assert.equal(await page.getByRole('region', { name: 'Dungeon inventory' }).locator('.dungeon-inventory-item').textContent(), label);
        }
        startPhase('cold offline recover the original aperture and walk through it again');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(secretRevision + Number(!!loot));
        assert.deepEqual(new Set(await readGateCells()), new Set([0]));
        assert.equal(await readCell(nextDoor), 3);
        await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
        poses.push(await walkTo(secret));
        if (reward) {
          poses.push(await walkTo(rewardCell));
          const cold = await readReward();
          if (loot) {
            assert.equal(cold, null);
            assert.equal(await takeReward.count(), 0);
          } else {
            assert.equal(cold?.request.claimId, reward.request.claimId);
            assert.equal(cold.request.fullKey, reward.request.fullKey);
            assert.equal(cold.request.seed, reward.request.seed);
          }
        }
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        const glError = await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError());
        assert.equal(glError, 0);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, door, gateCells, nextDoor,
          dungeon, outsideAnchorDenied: true, meshBefore, meshAfter, glError, revision: record.revision, unchangedAfterOfflineReentry: true,
          unchangedWorld: true, ...(reward ? { reward, preparedExpedition, exactRewardIdentityCold: true } : {}),
          ...(loot ? { loot, inventory: state.inventory, duplicateRewardDenied: true } : {}) }, null, 2));
      } else if (forgottenPassages) {
        startPhase('accept Forgotten Passages through the installed Adventure Journal');
        const begin = page.getByRole('button', { name: 'Begin Forgotten Passages', exact: true });
        const complete = page.getByRole('button', { name: 'Complete Forgotten Passages', exact: true });
        const journal = page.getByRole('region', { name: 'Adventure journal' });
        const open = () => page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap({ timeout: 25000 });
        const close = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
        const progress = count => journal.getByText('Discover previously unrecorded rooms — ' + count + '/5', { exact: true })
          .waitFor({ timeout: 25000 });
        await open();
        await begin.tap();
        await progress(0);
        assert.equal(await complete.count(), 0);
        await close();
        await waitForRevision(2);
        assert.equal(JSON.parse(await readBytes()).receipts[0].request.attemptId, 'r0.0');
        startPhase('walk through five distinct native rooms and revisit two already recorded rooms');
        const route = [source.hub, [505, -121, 124], [505, -121, 154], [505, -121, 124],
          source.hub, [475, -121, 94], [445, -121, 94]];
        for (const [index, point] of route.entries()) {
          poses.push(await walkTo(point));
          await waitForRevision([3, 4, 5, 5, 5, 6, 7][index]);
        }
        await open();
        await progress(5);
        await journal.getByText('ready', { exact: true }).waitFor();
        const ready = JSON.parse(await readBytes());
        assert.equal(ready.revision, 7);
        assert.equal(JSON.parse(ready.state).quest.status, 'ready');

        startPhase('complete the original five-room quest through its Adventure Journal action');
        await complete.tap();
        await progress(5);
        await journal.getByText('completed', { exact: true }).waitFor();
        assert.equal(await complete.count(), 0);
        await close();
        const committed = await readBytes(), record = JSON.parse(committed);
        const { dungeon, quest } = JSON.parse(record.state);
        assert.equal(record.revision, 8);
        assert.deepEqual(record.receipts.slice(0, 7), ready.receipts);
        assert.deepEqual(dungeon, JSON.parse(ready.state).dungeon);
        assert.deepEqual(dungeon.discovered, ['r0.0', 'r0.1', 'r0.12', 'r0.2', 'r0.20', 'r0.3']);
        assert.equal(quest.status, 'completed');
        assert.equal(quest.lastRevision, 7);
        const fresh = ['r0.1', 'r0.12', 'r0.20', 'r0.2', 'r0.3'];
        assert.deepEqual(quest.seen, fresh.map(id => source.id + '/' + source.graph + '/' + id));
        assert.deepEqual(record.receipts.slice(2, 7).map(receipt => JSON.parse(receipt.outcome).semanticId), quest.seen);
        const completion = record.receipts.at(-1);
        assert.equal(quest.completionClaim, completion.claim);
        assert.deepEqual(JSON.parse(completion.outcome), { kind: 'adventure-quest-complete', questId: quest.questId,
          attempt: 1, observedRooms: quest.seen, lastObjectiveRevision: 7 });
        assert.deepEqual(dungeon.claimedRewards, []);
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('cold offline reopen of the original five-room quest and prior discovery');
        await reload(basinSeed, activeGenerator);
        await open();
        await progress(5);
        await journal.getByRole('button', { name: 'Completed', exact: true }).tap();
        await journal.getByText('completed', { exact: true }).waitFor();
        await progress(5);
        assert.equal(await complete.count(), 0);
        await close();
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        let repeat;
        if (alphaPreviewRepeat) {
          startPhase('start the second Forgotten Passages attempt after exact first completion recovery');
          await open();
          await begin.tap();
          const second = journal.locator('article').filter({ has: page.getByText('Attempt 2', { exact: true }) });
          await second.getByText('active', { exact: true }).waitFor();
          await progress(0);
          await close();
          const restarted = JSON.parse(await readBytes());
          assert.equal(restarted.revision, 9);
          assert.deepEqual(restarted.receipts.slice(0, 8), record.receipts);
          assert.equal(restarted.receipts.at(-1).claim, quest.questId + ':2');
          assert.deepEqual(JSON.parse(restarted.state).priorQuests, [quest]);

          startPhase('discover five further original rooms and keep the first attempt immutable');
          await page.evaluate(() => window.__mythwroughtTest.teleportCave(475, -121, 94));
          const again = [
            [[475, -121, 64], 1], [[505, -121, 64], 2], [[475, -121, 64], 2], [[475, -121, 94], 2],
            [source.hub, 2], [[475, -121, 154], 3], [[475, -121, 184], 4], [[475, -121, 154], 4],
            [source.hub, 4], [source.entrance, 4], [[445, -121, 154], 5],
          ];
          for (const [point, count] of again) {
            await walkTo(point);
            await page.waitForFunction(expected => window.__mythwroughtTest.forgottenDepthsDiscovery()?.quest?.counts[
              'discovery:objective:forgotten-passages'] === expected, count, { timeout: 25000 });
          }
          await open();
          await second.getByText('ready', { exact: true }).waitFor();
          await complete.tap();
          await second.getByText('completed', { exact: true }).waitFor();
          assert.equal(await complete.count(), 0);
          await close();
          const repeatedBytes = await readBytes(), repeated = JSON.parse(repeatedBytes), final = JSON.parse(repeated.state);
          const added = ['r0.4', 'r0.6', 'r0.5', 'r0.18', 'r0.13'];
          assert.deepEqual(final.quest.seen, added.map(id => source.id + '/' + source.graph + '/' + id));
          assert.deepEqual(final.priorQuests, [quest]);
          assert.equal(final.quest.completionClaim, quest.questId + ':2:complete');
          assert.deepEqual(repeated.receipts.slice(0, 8), record.receipts);
          assert.deepEqual(final.dungeon.claimedRewards, []);

          startPhase('recover both completed Forgotten Passages attempts offline');
          await reload(basinSeed, activeGenerator);
          await open();
          await journal.getByRole('button', { name: 'Completed', exact: true }).tap();
          await second.getByText('completed', { exact: true }).waitFor();
          assert.equal(await journal.getByRole('heading', { name: 'Forgotten Passages', exact: true }).count(), 2);
          await close();
          assert.equal(await readBytes(), repeatedBytes);
          assert.deepEqual(await saved(basinSeed), original);
          repeat = { added, priorQuest: final.priorQuests[0], completedQuest: final.quest, revision: repeated.revision,
            receipts: repeated.receipts, exactColdRecovery: true };
        }
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, route, poses, dungeon, quest, completion,
          revision: record.revision, freshlyDiscovered: fresh, untouchedPriorDiscovery: 'r0.0',
          unchangedAfterOfflineReentry: true, unchangedWorld: true, ...(repeat ? { repeat } : {}) }, null, 2));
      } else {
        poses.push(await walkTo(source.hub));
        await waitForRevision(2);
        const committed = await readBytes(), record = JSON.parse(committed), dungeon = JSON.parse(record.state);
        assert.equal(dungeon.layoutDigest, source.graph);
        assert.equal(dungeon.dungeonId, source.id);
        assert.deepEqual(dungeon.discovered, ['r0.0', 'r0.1']);
        for (const field of ['openDoors', 'disarmedTraps', 'solvedPuzzles', 'defeatedBosses', 'claimedRewards'])
          assert.deepEqual(dungeon[field], []);
        const observations = record.receipts.map(receipt => JSON.parse(receipt.outcome));
        for (const [index, observation] of observations.entries()) {
          const semanticId = source.id + '/' + source.graph + '/' + dungeon.discovered[index];
          assert.equal(record.receipts[index].claim, semanticId);
          assert.deepEqual(observation, {
            scope: { worldId: 'world:' + basinSeed, profileId: activeGenerator, generation: 'fd-v41-relocated-candidate-r2',
              actorId: 'player:forgotten-depths' },
            sourceRevision: source.graph, semanticId, kind: 'dungeon-room-observed', sourceType: 'dungeon-room',
            fromRoom: index === 0 ? null : 'r0.0', edgeId: index === 0 ? null : 'e0',
          });
        }
        let mapBefore = null, mapAfter = null;
        async function inspectExplorationMap() {
          await page.getByRole('button', { name: 'Open explored world map', exact: true }).tap();
          const result = await page.locator('#expandedMap').evaluate(canvas => {
            const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
            let dungeonPixels = 0;
            for (let index = 0; index < pixels.length; index += 4)
              if (pixels[index] === 255 && pixels[index + 1] === 225 && pixels[index + 2] === 166) dungeonPixels++;
            return { rooms: canvas.dataset.dungeonRooms ?? '', links: canvas.dataset.dungeonLinks ?? '',
              summary: document.getElementById('explorationSummary').textContent, dungeonPixels };
          });
          await page.getByRole('button', { name: 'Close exploration map', exact: true }).tap();
          return result;
        }
        if (forgottenDepthsMap) {
          startPhase('open the normal Map inside the authored discovered rooms');
          mapBefore = await inspectExplorationMap();
          assert.equal(mapBefore.rooms, 'r0.0,r0.1');
          assert.equal(mapBefore.links, 'e0');
          assert.equal(mapBefore.summary, 'Dungeon floor 1 · 2 discovered rooms');
          assert.ok(mapBefore.dungeonPixels >= 55);
        }
        await saveWithMenu();
        assert.deepEqual(await saved(basinSeed), original);
        startPhase('recover both original observations offline and revisit without duplicate receipts');
        await reload(basinSeed, activeGenerator);
        await waitForRevision(2);
        assert.equal(await readBytes(), committed);
        if (forgottenDepthsMap) {
          const surfaceMap = await inspectExplorationMap();
          assert.equal(surfaceMap.rooms, '');
          assert.equal(surfaceMap.links, '');
        }
        await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), start);
        poses.push(await walkTo(source.entrance));
        await waitForRevision(2);
        if (forgottenDepthsMap) {
          mapAfter = await inspectExplorationMap();
          assert.equal(mapAfter.rooms, mapBefore.rooms);
          assert.equal(mapAfter.links, mapBefore.links);
          assert.equal(mapAfter.summary, mapBefore.summary);
          assert.ok(mapAfter.dungeonPixels >= 55);
        }
        assert.equal(await readBytes(), committed);
        assert.deepEqual(await saved(basinSeed), original);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
          generator: activeGenerator, offlineAssets: assets.length, source, poses, observations, dungeon,
          revision: record.revision, ...(forgottenDepthsMap ? { mapBefore, mapAfter } : {}),
          ...(forgottenDepthsRoute ? { isolatedHubDenied: true } : {}),
          unchangedAfterOfflineReentry: true, unchangedWorld: true }, null, 2));
      }
    } else {
      for (const point of [...expected.stations.slice(1, 3), [420, -121, 124]]) poses.push(await walkTo(point));
      const protectedWall = [420, -120, 123];
      await page.evaluate(point => window.__mythwroughtTest.aimAt(...point), protectedWall);
      await page.waitForFunction(expected => document.querySelector('#scene').dataset.targetBlock === expected,
        protectedWall.join(','), { timeout: 20000 });
      assert.equal(await readCell(protectedWall), 8);
      await page.locator('#dig').tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent ===
        'Forgotten Depths source stone preserved', undefined, { timeout: 20000 });
      assert.equal(await readCell(protectedWall), 8);
      for (const point of expected.stations.slice(3)) poses.push(await walkTo(point));
      const originalMaterials = [
        { cell: [470, -121, 132], value: 6 }, { cell: [480, -121, 116], value: 5 },
        { cell: [535, -120, 109], value: 3 }, { cell: [568, -122, 99], value: 3 },
      ];
      for (const { cell, value } of originalMaterials) assert.equal(await readCell(cell), value);
      const rendered = await page.evaluate(() => {
        const scene = document.querySelector('#scene'), gl = scene.getContext('webgl2');
        return { chunks: Number(scene.dataset.loadedChunks), vertices: Number(scene.dataset.renderedMeshVertices),
          contextLost: gl.isContextLost(), glError: gl.getError() };
      });
      assert.equal(rendered.contextLost, false);
      assert.equal(rendered.glError, 0);
      assert.ok(rendered.chunks >= 18 && rendered.vertices > 0);
      await saveWithMenu();
      assert.deepEqual(await saved(basinSeed), original);
      startPhase('cold offline mount and return to the original deep stair');
      await reload(basinSeed, activeGenerator);
      assert.deepEqual(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource()), source);
      assert.equal(await readCell(source.socket), 0);
      assert.equal(await readCell(protectedWall), 8);
      for (const { cell, value } of originalMaterials) assert.equal(await readCell(cell), value);
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), source.entrance);
      poses = [...poses, await walkTo(expected.stations[2])];
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed, generator: activeGenerator,
        offlineAssets: assets.length, source, poses, rendered, protectedWall, originalMaterials, unchangedWorld: true }, null, 2));
    }
  } else if (firstDescentQuest) {
    const original = await saved(basinSeed);
    const readQuestBytes = () => page.evaluate(async ({ scope, prefix, key }) => {
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      return new Promise((resolve, reject) => {
        const open = indexedDB.open(prefix + GAMEPLAY_DB);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
          const request = transaction.objectStore(GAMEPLAY_STORE).get(key);
          transaction.oncomplete = () => { db.close(); resolve(request.result); };
          transaction.onabort = () => { db.close(); reject(transaction.error); };
        };
      });
    }, { scope, prefix: V8_STORAGE_PREFIX, key: firstDescentScope });
    const readQuest = async () => JSON.parse(await readQuestBytes());
    const journal = page.getByRole('region', { name: 'Adventure journal' });
    const entry = page.getByRole('button', { name: 'Adventure Journal', exact: true });
    if (caveSurveyorWalk) {
      const { sites } = surveyedCaves;
      assert.ok(surveyedCaves.unchanged && sites.length === 3 && sites.every(site => site.closed && site.nativeFrames > 0));
      assert.equal(surveyedCaves.generator, activeGenerator);
      assert.equal(await readQuestBytes(), JSON.stringify(firstDescentPredecessor));
      const walkToCave = async ({ cell, route }) => {
        const from = route[0];
        await page.evaluate(({ from, cell }) => {
          const game = window.__mythwroughtTest;
          game.teleportCave(from.x, from.feet, from.z);
          game.aimAtStagedPoint(cell[0] + .5, from.feet + 1.55, cell[2] + .5);
        }, { from, cell });
        await page.waitForFunction(({ x, z, feet }) => {
          const pose = window.__mythwroughtTest.m5ObservedPose(), scene = document.querySelector('#scene').dataset;
          return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z &&
            Math.abs(pose.feet - feet) < .025 && Number(scene.pendingChunks) === 0 && Number(scene.loadedChunks) === 25;
        }, from, { timeout: 60000 });
        await page.keyboard.down('w');
        try {
          return await page.waitForFunction(([x, y, z]) => {
            const pose = window.__mythwroughtTest.m5ObservedPose();
            return pose.onGround && Math.abs(pose.feet - y) < .025 &&
              Math.hypot(pose.x - x - .5, pose.z - z - .5) < .36 ? pose : null;
          }, cell, { timeout: 30000 }).then(handle => handle.jsonValue());
        } finally { await page.keyboard.up('w'); }
      };
      const surveyTitle = caveSurveyorRepeat ? 'Cave Surveyor (attempt 2)' : 'Cave Surveyor';
      const survey = journal.locator('article').filter({ has: page.getByRole('heading', { name: surveyTitle, exact: true }) });
      const visited = count => survey.getByText('Discover three distinct previously undiscovered natural caves. — ' + count + '/3', { exact: true });
      if (caveSurveyorRepeat) {
        startPhase('begin repeat Cave Surveyor and revisit a cave from its completed attempt');
        await entry.tap();
        await page.getByRole('button', { name: 'Begin Cave Surveyor', exact: true }).tap();
        await visited(0).waitFor();
        await journal.getByRole('button', { name: 'Close', exact: true }).tap();
        const accepted = await readQuestBytes(), row = JSON.parse(accepted).receipts[8];
        assert.equal(row.request.sourceRevision, '8');
        assert.equal(JSON.parse(row.outcome).attempt, 2);
        await walkToCave(verifiedCaveSurveyor.sites[0]);
        await page.waitForTimeout(450);
        assert.equal(await readQuestBytes(), accepted);
      }
      startPhase('walk into three distinct native legacy cave volumes');
      const arrivals = [];
      for (const [index, site] of sites.entries()) {
        arrivals.push(await walkToCave(site));
        await regionalFeedback('Cave Surveyor objective recorded · ' + (index + 1) + '/3');
        if (index !== 0 || caveSurveyorRepeat) continue;
        const observed = await readQuestBytes();
        await walkToCave(site);
        await page.waitForTimeout(450);
        assert.equal(await readQuestBytes(), observed);
      }
      await entry.tap();
      await visited(3).waitFor();
      const complete = page.getByRole('button', { name: 'Complete Cave Surveyor', exact: true });
      startPhase('finish Cave Surveyor through the stock journal');
      await complete.tap();
      await survey.getByText('completed', { exact: true }).waitFor();
      assert.equal(await complete.count(), 0);
      const raw = await readQuestBytes(), aggregate = JSON.parse(raw), state = JSON.parse(aggregate.state);
      const claimed = sites.map(site => 'cave:legacy:v41:180:' + site.cell.join(':'));
      assert.equal(aggregate.revision, caveSurveyorRepeat ? 13 : 8);
      assert.deepEqual(aggregate.receipts.slice(0, firstDescentPredecessor.revision), firstDescentPredecessor.receipts);
      const finalRun = caveSurveyorRepeat ? state.moreSurveys[0].run : state.survey;
      const observations = caveSurveyorRepeat ? state.moreSurveys[0].observations : state.surveyObservations;
      assert.deepEqual(finalRun.seen, claimed);
      assert.deepEqual(observations.map(observation => observation.cell), sites.map(site => site.cell));
      assert.deepEqual(JSON.parse(aggregate.receipts.at(-1).outcome).verifiedCaves, claimed);
      await journal.getByRole('button', { name: 'Close', exact: true }).tap();
      startPhase('recover both completed original quests offline');
      await reload(basinSeed, activeGenerator);
      await entry.tap();
      await journal.getByRole('button', { name: 'Completed', exact: true }).tap();
      await survey.getByText('completed', { exact: true }).waitFor();
      await journal.getByRole('heading', { name: 'First Descent', exact: true }).waitFor();
      if (caveSurveyorRepeat) {
        await journal.getByRole('heading', { name: 'Cave Surveyor', exact: true }).waitFor();
        assert.equal(await page.getByRole('button', { name: 'Begin Cave Surveyor', exact: true }).count(), 0);
      }
      assert.equal(await readQuestBytes(), raw);
      await journal.getByRole('button', { name: 'Close', exact: true }).tap();
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed, generator: activeGenerator,
        offlineAssets: assets.length, sites, arrivals, firstRun: state.run, surveyRun: finalRun, receipts: aggregate.receipts,
        ...(caveSurveyorRepeat ? { originalSurveyRun: state.survey } : {}),
        repeatVisitUnchanged: true, exactColdRecovery: true, unchangedWorld: true }, null, 2));
    } else if (caveSurveyorUnlock) {
      startPhase('restore the exact original First Descent cave observation');
      assert.equal(await readQuestBytes(), JSON.stringify(firstDescentPredecessor));
      await entry.tap({ timeout: 25000 });
      const complete = page.getByRole('button', { name: 'Complete First Descent', exact: true });
      const beginSurvey = page.getByRole('button', { name: 'Begin Cave Surveyor', exact: true });
      const first = journal.locator('article').filter({ has: page.getByRole('heading', { name: 'First Descent', exact: true }) });
      const survey = journal.locator('article').filter({ has: page.getByRole('heading', { name: 'Cave Surveyor', exact: true }) });
      await first.getByText('Unlocks Cave Surveyor', { exact: true }).waitFor();
      assert.equal(await beginSurvey.count(), 0);
      startPhase('complete First Descent and start its original Cave Surveyor continuation');
      await complete.tap();
      await first.getByText('completed', { exact: true }).waitFor();
      const completed = await readQuest(), completion = completed.receipts[2];
      assert.equal(completed.revision, 3);
      assert.equal(completion.request.sourceRevision, '2');
      assert.deepEqual(JSON.parse(completion.outcome), { kind: 'adventure-quest-complete',
        questId: 'discovery:quest:first-descent', attempt: 1, observationRevision: 2, unlocks: 'discovery:quest:cave-surveyor' });
      assert.equal(await complete.count(), 0);
      await beginSurvey.tap();
      await survey.getByText(/Discover three distinct previously undiscovered natural caves\. — 0\/3/).waitFor();
      const raw = await readQuestBytes(), aggregate = JSON.parse(raw), state = JSON.parse(aggregate.state);
      assert.equal(aggregate.revision, 4);
      assert.deepEqual(aggregate.receipts.slice(0, 2), firstDescentPredecessor.receipts);
      assert.equal(aggregate.receipts[3].request.sourceRevision, '3');
      assert.equal(state.run.completionClaim, completion.claim);
      assert.equal(state.survey.questId, 'discovery:quest:cave-surveyor');
      assert.deepEqual(state.survey.seen, []);
      assert.equal(await beginSurvey.count(), 0);
      await journal.getByRole('button', { name: 'Close' }).tap();
      startPhase('cold reopen the completed quest and active continuation together');
      await reload(basinSeed, activeGenerator);
      await entry.tap({ timeout: 25000 });
      await journal.getByRole('button', { name: 'Completed', exact: true }).tap();
      await first.getByText('Unlocked Cave Surveyor', { exact: true }).waitFor();
      assert.equal(await survey.count(), 0);
      await journal.getByRole('button', { name: 'Active', exact: true }).tap();
      await survey.getByRole('button', { name: 'Track quest' }).tap();
      await page.getByText('Find three distinct natural caves.', { exact: true }).waitFor();
      assert.equal(await first.count(), 0);
      assert.equal(await readQuestBytes(), raw);
      await journal.getByRole('button', { name: 'Close' }).tap();
      assert.equal(await entry.count(), 1);
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed, generator: activeGenerator,
        offlineAssets: assets.length, firstRun: state.run, surveyRun: state.survey, receipts: aggregate.receipts,
        priorObservationUnchanged: true, lockedBeforeCompletion: true, exactColdRecovery: true, unchangedWorld: true }, null, 2));
    } else {
      startPhase('accept the original quest through the touch journal');
      await entry.tap({ timeout: 25000 });
      await page.getByRole('button', { name: 'Begin First Descent' }).tap();
      const objective = journal.locator('article').getByText(/Reach a previously undiscovered natural cave/);
      await objective.filter({ hasText: '0/1' }).waitFor({ timeout: 20000 });
      await journal.getByRole('button', { name: 'Close' }).tap();
      const accepted = await readQuest();
      assert.equal(accepted.revision, 1);
      assert.equal(JSON.parse(accepted.state).observation, null);
      startPhase('walk into the genuine seeded corridor');
      const nearby = [-104, -29, 154], cave = [-105, -30, 154];
      await page.evaluate(({ nearby, cave }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...nearby);
        game.aimAtStagedPoint(cave[0] + .5, nearby[1] + 1.55, cave[2] + .5);
      }, { nearby, cave });
      await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
      await page.keyboard.down('w');
      let arrived;
      try {
        arrived = await page.waitForFunction(() => {
          const pose = window.__mythwroughtTest.m5ObservedPose(), x = Math.floor(pose.x);
          return pose.onGround && x >= -118 && x <= -105 && Math.abs(pose.feet + 30) <= .025 &&
            Math.floor(pose.z) === 154 ? pose : null;
        }, undefined, { timeout: 20000 }).then(handle => handle.jsonValue());
      } finally { await page.keyboard.up('w'); }
      await page.waitForFunction(() => document.querySelector('#status').textContent ===
        'First Descent objective recorded', undefined, { timeout: 20000 });
      const progressed = await readQuest(), state = JSON.parse(progressed.state);
      assert.equal(progressed.revision, 2);
      assert.deepEqual(progressed.receipts.map(receipt => receipt.claim), [
        'discovery:quest:first-descent', 'cave:underworld:v41:180:nearby',
      ]);
      assert.deepEqual(state.observation.cell.slice(1), [-30, 154]);
      assert.ok(state.observation.cell[0] >= -118 && state.observation.cell[0] <= -105);
      assert.equal(state.run.status, 'ready');
      startPhase('cold reopen the original journal and quest receipts');
      await reload(basinSeed, activeGenerator);
      assert.deepEqual(await readQuest(), progressed);
      await entry.tap({ timeout: 25000 });
      await objective.filter({ hasText: '1/1' }).waitFor({ timeout: 20000 });
      await journal.getByRole('button', { name: 'Ready', exact: true }).tap();
      assert.equal(await objective.isVisible(), true);
      await journal.getByRole('button', { name: 'Close' }).tap();
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed, generator: activeGenerator,
        offlineAssets: assets.length, nativeWalk: { from: nearby, to: state.observation.cell, arrived }, receiptRevision: progressed.revision,
        receipts: progressed.receipts, coldJournal: state.run, unchangedWorld: true }, null, 2));
    }
  } else if (aetherwildsSkyTravel) {
    const route = skyCatalogSample ? {
      id: 'aw:architecture16:1:4', island: 'Canopy sky refuge', surface: 'Elderwood',
      approach: [-3365, 48, -1076], surfaceMark: [-3366.5, 48.72, -1071.5],
      walk: [0, 'z', 1, -1071.9], ascendFeet: 189, descendFeet: 48,
      insideZ: -1062.8, backZ: -1066.25, islandMark: [-3361.5, 189.72, -1066.5],
    } : skyRegionalSample ? {
      id: 'sporewatch-lantern', island: 'Sporewatch lantern', surface: 'Fungal Expanse',
      approach: [-1827, 39, -1447], surfaceMark: [-1828.5, 39.72, -1450.5],
      walk: [Math.PI, 'z', -1, -1450.2], ascendFeet: 181, descendFeet: 39,
      insideZ: -1443.4, backZ: -1447.28, islandMark: [-1825.5, 181.72, -1447.5],
    } : {
      id: 'sky-grain-locker', island: 'Sky grain locker', surface: 'Verdant Highlands',
      approach: [-1821, 38, -1648], surfaceMark: [-1822.5, 38.72, -1643.5],
      walk: [0, 'z', 1, -1643.9], ascendFeet: 184, descendFeet: 38,
      insideZ: -1635.4, backZ: -1638.25, islandMark: [-1825.5, 184.72, -1638.5],
    };
    const ascend = page.getByRole('button', { name: 'Ascend to ' + route.island, exact: true });
    const descend = page.getByRole('button', { name: 'Return to ' + route.surface, exact: true });
    const aim = point => page.evaluate(mark => window.__mythwroughtTest.aimAtStagedPoint(...mark), point);
    const assertBudget = ({ owners, error }) => {
      assert.ok(owners.owners <= 12);
      assert.equal(error, 0);
    };
    await regionalFeedback('Restored your Aetherwilds position');
    const baseline = await readHarvest();
    assert.deepEqual(baseline, crossingFixture.canonical);
    startPhase('walk to the surface marker and use the installed sky route');
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), route.approach);
    await aim(route.surfaceMark);
    assert.equal(await ascend.isVisible(), false);
    const approach = await walkAetherwilds(...route.walk);
    assertBudget(approach);
    await aim(route.surfaceMark);
    await ascend.tap();
    await regionalFeedback('Arrived at ' + route.island);
    const landing = await inspectAetherwilds();
    assertBudget(landing);
    assert.equal(landing.pose.onGround, true);
    assert.ok(Math.abs(landing.pose.feet - route.ascendFeet) < .03);
    const ascent = await readHarvest();
    assert.equal(ascent.revision, baseline.revision + 1);
    assert.deepEqual(ascent.receipts.slice(0, -1), baseline.receipts);
    assert.equal(ascent.receipts.at(-1).request.source, 'aetherwilds:sky-transfer');
    assert.equal(ascent.receipts.at(-1).request.evidence, route.id + ':ascend');

    startPhase('cold reopen on the original island, enter the locker, and descend offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    const cold = await inspectAetherwilds();
    assert.equal(cold.pose.onGround, true);
    assert.ok(Math.abs(cold.pose.feet - landing.pose.feet) < .03);
    assert.deepEqual(await readHarvest(), ascent);
    const inside = await walkAetherwilds(0, 'z', 1, route.insideZ);
    assertBudget(inside);
    await page.waitForFunction(name => document.querySelector('#targetInfo').textContent === name, route.island);
    await walkAetherwilds(Math.PI, 'z', -1, route.backZ);
    await aim(route.islandMark);
    await descend.tap();
    await regionalFeedback('Returned to ' + route.surface);
    const returned = await inspectAetherwilds();
    assertBudget(returned);
    assert.equal(returned.pose.onGround, true);
    assert.ok(Math.abs(returned.pose.feet - route.descendFeet) < .03);
    const canonical = await readHarvest();
    assert.equal(canonical.revision, ascent.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, -1), ascent.receipts);
    assert.equal(canonical.receipts.at(-1).request.evidence, route.id + ':descend');
    const prior = JSON.parse(baseline.state), state = JSON.parse(canonical.state);
    assert.deepEqual(state.crossing, prior.crossing);
    assert.deepEqual(state.inventory, prior.inventory);
    assert.deepEqual(state.health, prior.health);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      approach, landing, cold, inside, returned, canonical, mainSavePreserved: true }, null, 2));
  } else if (wildlifeHabitatCase) {
    const fauna = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const position = at => page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), at);
    const { sites, capacity } = wildlifeHabitatCase;
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const prior = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const observed = [];
    for (const site of sites) {
      startPhase('observe original ' + site.species + ' at its surveyed habitat');
      await position(site.point);
      await page.waitForFunction(({ species, motion, vertices }) => {
        const report = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
        return report.draws > 0 && report.surveyedAnimals.some(actor => actor.species === species &&
          actor.motion === motion && actor.clearance === 'clear' && actor.modelVertices === vertices);
      }, site, { timeout: 45000 });
      const report = await fauna();
      assert.ok(report.actors <= 8 && report.models <= 12);
      assert.ok((await inspectAetherwilds()).owners.owners <= 12);
      observed.push(report.surveyedAnimals.find(actor => actor.species === site.species));
      if (site.defense) {
        await position(site.defense.point);
        await page.waitForFunction(({ species, defense }) => {
          const report = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
          return report.surveyedAnimals.some(actor =>
            actor.species === species && actor.intent === defense.intent && actor.state === 'idle');
        }, site);
      }
    }
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state).aetherwildsPosition;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, -1), crossingFixture.canonical.receipts);
    assert.equal(state.wildlife.maxEntities, capacity);
    assert.equal(state.wildlife.maxActive, 8);
    assert.deepEqual(state.wildlife.entities.slice(0, prior.entities.length).map(actor => [actor.id, actor.species]),
      prior.entities.map(actor => [actor.id, actor.species]));
    startPhase('cold reopen the expanded wildlife and preserve original identities');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(sites => {
      const report = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return sites.every(site => report.surveyedAnimals.some(actor => actor.id === site.id && actor.species === site.species));
    }, observed);
    const restored = await fauna();
    assert.equal(restored.error, null);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      observed, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsVerdantDuo) {
    const fauna = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const position = at => page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), at);
    const admit = async (actor, point) => {
      await position(point);
      await page.waitForFunction(actor => {
        const scene = document.querySelector('#scene'), report = JSON.parse(scene.dataset.aetherwildsWildlife);
        return report.draws > 0 && report[actor]?.clearance === 'clear' && report[actor]?.modelVertices === 180;
      }, actor, { timeout: 45000 });
      return (await fauna())[actor];
    };
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const prior = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    startPhase('admit and observe the original Petal Runner at its natural Verdant habitat');
    await position([-1973, 28, -1976]);
    assert.equal((await fauna()).petalRunner, null);
    const petal = await admit('petalRunner', [-1973, 31, -1962]);
    await position([-1973, 28, -1976]);
    await page.waitForFunction(() => {
      const report = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return report.petalRunner?.intent === 'flee-cover' && report.petalRunner.position[0] > -1971.6;
    });
    const shelter = (await fauna()).petalRunner;
    assert.equal(shelter.id, petal.id);
    assert.equal(shelter.clearance, 'clear');

    startPhase('settle an actual original Thorn Maw ambush through canonical player health');
    const thorn = await admit('thornMaw', [-2040, 32, -2090]);
    await position([-2024, 32, -2090]);
    await page.waitForFunction(() => {
      const value = Number(document.querySelector('#scene').dataset.mobHealth);
      return value > 0 && value < 100;
    }, undefined, { timeout: 45000 });
    await position([-2040, 32, -2090]);
    const injured = await readHarvest();
    const receipt = injured.receipts.find(row => row.request.source === 'health:event' &&
      JSON.parse(row.request.evidence).source === thorn.id);
    const damage = JSON.parse(receipt.outcome);
    assert.equal(damage.healthBefore - damage.healthAfter, 8);
    assert.equal(damage.kind, 'damage');
    assert.deepEqual(injured.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state).aetherwildsPosition;
    assert.equal(state.wildlife.maxEntities, 12);
    assert.deepEqual(state.wildlife.entities.slice(0, prior.entities.length).map(actor => [actor.id, actor.species]),
      prior.entities.map(actor => [actor.id, actor.species]));
    assert.equal(state.wildlife.entities.find(actor => actor.species === petal.species).id, petal.id);
    assert.equal(state.wildlife.entities.find(actor => actor.species === thorn.species).id, thorn.id);
    startPhase('cold reopen both original Verdant wildlife identities');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(() => {
      const wildlife = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return wildlife?.petalRunner && wildlife?.thornMaw;
    });
    const restored = await fauna();
    assert.equal(restored.petalRunner.id, petal.id);
    assert.equal(restored.thornMaw.id, thorn.id);
    assert.equal(restored.error, null);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      petal, shelter, thorn, damage, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSkyStructures || aetherwildsSavannahLandmarks || civicBuildingCase) {
    const sites = civicBuildingCase?.sites ?? (aetherwildsSavannahLandmarks ? [
      { name: 'Skull ruin', start: [-2330, 32, -2548], z: -2541.8 },
      { name: 'Raider camp', start: [-2162, 39, -2615], z: -2607.8 },
    ] : [
      { name: 'Sky grain locker', start: [-1824, 184, -1639], z: -1635.4 },
      { name: 'Sporewatch lantern', start: [-1824, 181, -1448], z: -1443.4 },
      { name: 'Aurorawatch lantern', start: [-3168, 176, -2025], z: -2020.4 },
    ]);
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const buildings = [];
    for (const { name, start, z, walk } of sites) {
      startPhase('walk from the supported approach into ' + name);
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
      const arrived = await walkAetherwilds(...(walk ?? [0, 'z', 1, z]));
      await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, name);
      assert.ok(arrived.pose.onGround && arrived.error === 0 && arrived.vertices > 0 && arrived.owners.owners <= 12);
      buildings.push({ name, ...arrived });
    }
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    const destination = sites.at(-1).name;
    startPhase('cold reopen in ' + destination);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, destination);
    const restored = await inspectAetherwilds();
    assert.deepEqual([restored.pose.x, restored.pose.feet, restored.pose.z], [pose.x, pose.feet, pose.z]);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      buildings, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsElevatedSites) {
    const sites = [
      { name: 'Gale wayside refuge', entrance: [-1914, 44, -2079], z: -2076.4 },
      { name: 'Lumen cookhouse', entrance: [-1913, 39, -2577], z: -2572.4 },
      { name: 'Dune dye court', entrance: [-2346, 35, -2426], z: -2421.4 },
      { name: 'Root forge court', entrance: [-2245, 37, -1753], z: -1748.4 },
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const buildings = [];
    for (const { name, entrance, z } of sites) {
      startPhase('walk the original elevated ' + name);
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entrance);
      const arrived = await walkAetherwilds(0, 'z', 1, z);
      await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, name);
      assert.ok(arrived.pose.onGround && arrived.error === 0 && arrived.vertices > 0 && arrived.owners.owners <= 12);
      buildings.push({ name, ...arrived });
    }
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold reopen the original Root forge court');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Root forge court');
    const restored = await inspectAetherwilds();
    assert.deepEqual([restored.pose.x, restored.pose.feet, restored.pose.z], [pose.x, pose.feet, pose.z]);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      buildings, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsCatchments) {
    const sites = [
      { name: 'Raincatch pump court', entrance: [-1919, 37, -2004], axis: 'x', goal: -1922.6, direction: -1 },
      { name: 'Bough catchment house', entrance: [-2234, 46, -1902], axis: 'z', goal: -1898.4, direction: 1 },
      { name: 'Spore catchment house', entrance: [-2005, 47, -1616], axis: 'z', goal: -1613.4, direction: 1 },
      { name: 'Fen catchment house', entrance: [-755, 28, -673], axis: 'x', goal: -758.6, direction: -1 },
      { name: 'Prism catchment house', entrance: [-1909, 41, -2476], axis: 'x', goal: -1912.6, direction: -1 },
      { name: 'Dune catchment house', entrance: [-2330, 29, -2350], axis: 'x', goal: -2333.6, direction: -1 },
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const buildings = [];
    for (const { name, entrance, axis, goal, direction } of sites) {
      startPhase('walk into the original ' + name);
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entrance);
      const arrived = await walkAetherwilds(axis === 'x' ? -Math.PI / 2 : 0, axis, direction, goal);
      await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, name);
      assert.ok(arrived.pose.onGround && arrived.error === 0 && arrived.vertices > 0);
      buildings.push({ name, ...arrived });
    }
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold reopen the original Dune catchment house with prior inventory intact');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Dune catchment house');
    const restored = await inspectAetherwilds();
    assert.deepEqual([restored.pose.x, restored.pose.feet, restored.pose.z], [pose.x, pose.feet, pose.z]);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      buildings, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsCanopyAid) {
    const aid = page.getByRole('button', { name: 'Ask Canopy Healer for aid', exact: true });
    const cot = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2300, 51, -1927);
      game.teleportCave(-2302, 51, -1932);
      game.aimAtStagedPoint(-2302.5, 51.98, -1932.5);
    });
    const showHealth = amount => page.waitForFunction(expected =>
      document.querySelector('#scene').dataset.mobHealth === String(expected), amount);
    await aetherwildsSceneReady();
    await showHealth(93);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const initial = JSON.parse(crossingFixture.canonical.state);
    assert.equal(initial.health.health, 93);
    startPhase('treat the authenticated existing injury at the original Rootward cot');
    await cot();
    await aid.tap();
    await regionalFeedback('Canopy Healer restored 7 health.');
    await showHealth(100);
    const treatment = await readHarvest(), healed = JSON.parse(treatment.state);
    assert.equal(treatment.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(healed.health, { ...initial.health, health: 100, healthRevision: 'health:' + treatment.revision });
    assert.deepEqual(healed.healthPending, initial.healthPending);
    assert.deepEqual(healed.inventory, initial.inventory);
    assert.deepEqual(treatment.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    await aid.tap();
    await regionalFeedback('Your health is already full.');
    assert.deepEqual(await readHarvest(), treatment);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    assert.equal(canonical.revision, treatment.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, treatment.revision), treatment.receipts);
    startPhase('cold reopen the exact canonical healing with the original cooldown');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await showHealth(100);
    await cot();
    await aid.tap();
    await regionalFeedback('Your health is already full.');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    const restored = await inspectAetherwilds();
    assert.equal(restored.error, 0);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      treatment: JSON.parse(treatment.receipts.at(-1).outcome), restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsLeafWeaving) {
    const weave = page.getByRole('button', { name: 'Weave 2 Hush Fibers', exact: true });
    const weaver = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2264, 46, -1897);
      game.aimAtStagedPoint(-2264.5, 46.98, -1897.5);
    });
    const specimens = [
      { stance: [-728, 24, -637], aim: [-728.5, 25.5, -636.5], cell: [-729, 25, -637] },
      { stance: [-728, 11, -610], aim: [-728.5, 10.5, -609.5], cell: [-729, 10, -610] },
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    startPhase('harvest two original Dreadmire Hush Thistles with the stock Mine control');
    for (const { stance, aim, cell } of specimens) {
      await page.evaluate(({ stance, aim }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(...aim);
      }, { stance, aim });
      await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Hush Thistle · Gather with Mine');
      await page.locator('#dig').tap();
      await regionalFeedback('Gathered Hush Fiber');
      assert.deepEqual(JSON.parse((await readHarvest()).state).harvestedFlora.at(-1),
        { cell, plant: 'aw:hush-thistle', item: 'hush-fiber' });
    }
    const gathered = await readHarvest(), baseline = JSON.parse(gathered.state);
    assert.equal(gathered.revision, crossingFixture.canonical.revision + 2);
    assert.equal(baseline.inventory['hush-fiber'], 2);
    assert.deepEqual(gathered.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('weave the two natural fibers at the original Elderwood loom');
    await weaver();
    await weave.tap();
    await regionalFeedback('Wove Hush Fiber into Woven Fiber.');
    const payment = await readHarvest(), crafted = JSON.parse(payment.state);
    assert.equal(payment.revision, gathered.revision + 1);
    assert.equal(crafted.elderwoodWeavings, 1);
    assert.equal(crafted.elderwoodTrades, baseline.elderwoodTrades);
    assert.equal(crafted.elderwoodLore, baseline.elderwoodLore);
    assert.deepEqual(crafted.inventory, { ...baseline.inventory, 'hush-fiber': 0, 'woven-fiber': 1 });
    assert.deepEqual(payment.receipts.slice(0, gathered.revision), gathered.receipts);
    await weave.tap();
    await regionalFeedback('Bring 2 Hush Fibers to weave.');
    assert.deepEqual(await readHarvest(), payment);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    assert.equal(canonical.revision, payment.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, payment.revision), payment.receipts);
    startPhase('cold reopen the exact weaving and old seed exchange receipts');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await weaver();
    await weave.tap();
    await regionalFeedback('Bring 2 Hush Fibers to weave.');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      specimens, weaving: JSON.parse(payment.receipts.at(-1).outcome), canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSeedExchange) {
    const exchange = page.getByRole('button', { name: 'Trade Rootbell Nectar for Moon Burr Seed', exact: true });
    const comparePrior = (actual, expected) => assert.deepEqual(actual.receipts.slice(0, expected.revision), expected.receipts);
    const trader = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2179, 55, -1785);
      game.aimAtStagedPoint(-2179.5, 55.98, -1785.5);
    });
    const fromPlant = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2224, 42, -1836);
      game.aimAtStagedPoint(-2222.5, 42.5, -1835.5);
    });
    const missing = 'Bring Rootbell Nectar to trade for a Moon Burr Seed.';
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    startPhase('refuse the Seed Trader exchange without nectar');
    await trader();
    await exchange.tap();
    await regionalFeedback(missing);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    startPhase('harvest a naturally generated Rootbell with the stock Mine control');
    await fromPlant();
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Rootbell · Gather with Mine');
    await page.locator('#dig').tap();
    await regionalFeedback('Gathered Rootbell Nectar');
    const gathered = await readHarvest(), baseline = JSON.parse(gathered.state);
    assert.equal(gathered.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(baseline.harvestedFlora.at(-1), {
      cell: [-2223, 42, -1836], plant: 'aw:rootbell', item: 'rootbell-nectar',
    });
    assert.equal(baseline.inventory['rootbell-nectar'], 1);
    comparePrior(gathered, crossingFixture.canonical);

    startPhase('exchange the original Rootbell Nectar for a Moon Burr Seed');
    await trader();
    await exchange.tap();
    await regionalFeedback('Traded Rootbell Nectar for a Moon Burr Seed.');
    const traded = await readHarvest(), after = JSON.parse(traded.state);
    assert.equal(traded.revision, gathered.revision + 1);
    assert.equal(after.elderwoodTrades, 1);
    assert.equal(after.elderwoodLore, baseline.elderwoodLore);
    assert.deepEqual(after.inventory, { ...baseline.inventory, 'rootbell-nectar': 0, 'moon-burr-seed': 1 });
    comparePrior(traded, gathered);
    await exchange.tap();
    await regionalFeedback(missing);
    assert.deepEqual(await readHarvest(), traded);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    assert.equal(canonical.revision, traded.revision + 1);
    comparePrior(canonical, traded);
    startPhase('cold reopen the Seed Trader exchange with the exact inventory');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await trader();
    await exchange.tap();
    await regionalFeedback(missing);
    assert.deepEqual(await readHarvest(), canonical);
    await fromPlant();
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent !== 'Rootbell · Gather with Mine');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      harvested: baseline.harvestedFlora.at(-1), exchange: JSON.parse(traded.receipts.at(-1).outcome),
      canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsArchivist) {
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const speech = 'Root Archivist · Read the Root Memory in the trial chamber, then recall its order to open the Canopy Gallery.';
    const talk = page.getByRole('button', { name: 'Talk to Root Archivist', exact: true });
    const aim = () => page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(-2262.5, 34.98, -1797.5));
    startPhase('refuse a conversation while looking away from the Root Archivist');
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2262, 34, -1797);
      game.setOrientation(Math.PI / 2, 0);
    });
    assert.equal(await talk.isVisible(), false);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    startPhase('speak to the resident Root Archivist using the stock action control');
    await aim();
    await talk.tap();
    await regionalFeedback(speech);
    const canonical = await readHarvest(), state = JSON.parse(canonical.state);
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.equal(state.elderwoodLore, 'root-memory-trial');
    assert.deepEqual(state.inventory, JSON.parse(crossingFixture.canonical.state).inventory);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    await talk.tap();
    await regionalFeedback(speech);
    assert.deepEqual(await readHarvest(), canonical);
    startPhase('cold reopen the archivist story in the installed offline game');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await aim();
    await talk.tap();
    await regionalFeedback(speech);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    const restored = await inspectAetherwilds();
    assert.equal(restored.error, 0);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      speech, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsElderwoodWorkers) {
    const roles = [
      { id: 'aw:leaf-weaver', intent: 'weave-fiber', entrance: [-2260, 46, -1892], watch: [-2264, 46, -1897],
        station: [-2264.5, 46, -1897.5] },
      { id: 'aw:seed-trader', intent: 'offer-trade', entrance: [-2177, 55, -1777], watch: [-2179, 55, -1785],
        station: [-2179.5, 55, -1785.5] },
      { id: 'aw:canopy-healer', intent: 'offer-aid', entrance: [-2300, 51, -1927], watch: [-2302, 51, -1932],
        station: [-2302.5, 51, -1932.5] },
      { id: 'aw:root-archivist', intent: 'share-lore', entrance: [-2260, 34, -1791], watch: [-2262, 34, -1797],
        station: [-2262.5, 34, -1797.5] },
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const prior = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const observation = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const observed = [];
    for (const { id, intent, entrance, watch, station } of roles) {
      startPhase('watch ' + id.slice(3) + ' reach the original workstation');
      await page.evaluate(({ entrance, watch, station }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...entrance);
        game.teleportCave(...watch);
        game.aimAtStagedPoint(station[0], station[1] + .9, station[2]);
      }, { entrance, watch, station });
      await page.waitForFunction(({ id, intent }) => {
        const scene = document.querySelector('#scene');
        const wildlife = JSON.parse(scene.dataset.aetherwildsWildlife);
        if (wildlife.error) throw Error(wildlife.error);
        return wildlife.draws > 0 && wildlife.workplaceActors.some(actor => actor.species === id && actor.intent === intent);
      }, { id, intent }, { timeout: 45000 });
      const snapshot = await observation();
      const actor = snapshot.workplaceActors.find(row => row.species === id);
      assert.ok(Math.hypot(...actor.position.map((coordinate, axis) => coordinate - station[axis])) < .1);
      assert.equal(actor.clearance, 'clear');
      assert.equal(actor.modelVertices, 252);
      observed.push(actor);
    }
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    const savedState = JSON.parse(canonical.state).aetherwildsPosition;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(savedState.wildlife.entities.slice(0, prior.entities.length).map(entity => [entity.id, entity.species]),
      prior.entities.map(entity => [entity.id, entity.species]));
    for (const actor of observed)
      assert.equal(savedState.wildlife.entities.find(entity => entity.species === actor.species).id, actor.id);
    startPhase('cold reopen the original Elderwood role identities');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(() => {
      const frame = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return frame.workplaceActors?.some(actor => actor.species === 'aw:root-archivist' && actor.intent === 'share-lore');
    });
    const restored = await observation();
    assert.deepEqual(restored.workplaceActors.map(entity => [entity.id, entity.species]),
      observed.map(entity => [entity.id, entity.species]).sort((a, b) =>
        ['aw:root-archivist', 'aw:leaf-weaver', 'aw:seed-trader', 'aw:canopy-healer'].indexOf(a[1]) -
        ['aw:root-archivist', 'aw:leaf-weaver', 'aw:seed-trader', 'aw:canopy-healer'].indexOf(b[1])));
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      observed, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsElderwoodWorkplaces) {
    const sites = [
      { name: 'Rootloom atelier', entrance: [-2260, 46, -1892], x: -2268.6 },
      { name: 'Sapwood barter arcade', entrance: [-2177, 55, -1777], x: -2180.6 },
      { name: 'Rootward infirmary', entrance: [-2300, 51, -1927], x: -2303.6 },
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const buildings = [];
    for (const { name, entrance, x } of sites) {
      startPhase('walk into the original ' + name);
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entrance);
      const arrived = await walkAetherwilds(-Math.PI / 2, 'x', -1, x);
      await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, name);
      assert.ok(arrived.pose.onGround && arrived.error === 0 && arrived.vertices > 0);
      buildings.push({ name, ...arrived });
    }
    startPhase('climb from natural terrain into the original Sap record house');
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-2258, 32, -1791));
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(-Math.PI / 2, 0));
    await page.locator('#scene').focus();
    const steps = [];
    for (const [x, feet] of [[-2258.52, 33], [-2259.52, 34]]) {
      await page.keyboard.down('w');
      try {
        await page.keyboard.press('Space');
        const landing = await page.waitForFunction(({ x, feet }) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.x <= x && Math.abs(pose.feet - feet) < .07 ? pose : false;
        }, { x, feet }, { timeout: 18000 });
        steps.push(await landing.jsonValue());
        await landing.dispose();
      } finally { await page.keyboard.up('w'); }
    }
    // The path beyond the other doorway remains open. Park inside the original floor plan for the Save check.
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-2261, 34, -1791));
    const arrived = await walkAetherwilds(Math.PI, 'z', -1, -1794.55);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Sap record house');
    assert.ok(arrived.pose.onGround && arrived.error === 0 && arrived.vertices > 0);
    buildings.push({ name: 'Sap record house', steps, ...arrived });
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold reopen the original Sap record house with the previous dungeon receipts intact');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Sap record house');
    const restored = await inspectAetherwilds();
    assert.deepEqual([restored.pose.x, restored.pose.feet, restored.pose.z], [pose.x, pose.feet, pose.z]);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      buildings, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalFinalLoops) {
    const rooms = [
      [1, ['Root observatory', [[-1734, -59, -614], [-1734, -59, -615]]],
        ['Heartwood vault', [[-1866, -57, -692], [-1866, -57, -691]]], ['Canopy retreat', [[-1866, -57, -660], [-1866, -57, -659]]],
        ['Canopy retreat', [[-1878, -57, -658], [-1878, -57, -659]]]],
      [2, ['Cap observatory', [[-1831, -51, -3330], [-1830, -51, -3330]]],
        ['Mycelium vault', [[-1783, -44, -3384], [-1782, -44, -3384]]], ['Gill retreat', [[-1723, -42, -3386], [-1722, -42, -3386]]],
        ['Gill retreat', [[-1690, -40, -3385], [-1691, -40, -3385]]]],
      [4, ['Aurora observatory', [[-1180, -53, -1965], [-1181, -53, -1965]]],
        ['Lumen vault', [[-1265, -55, -2103], [-1264, -55, -2103]]], ['Prism retreat', [[-1232, -58, -2106], [-1231, -58, -2106]]],
        ['Prism retreat', [[-1230, -58, -2091], [-1231, -58, -2091]]]],
      [5, ['Titan observatory', [[-417, -66, -2584], [-418, -66, -2584]]],
        ['Sun vault', [[-491, -66, -2596], [-491, -66, -2597]]], ['Dune retreat', [[-491, -66, -2630], [-491, -66, -2631]]],
        ['Dune retreat', [[-505, -66, -2632], [-505, -66, -2631]]]],
      [3, ['Eclipse observatory', [[1304, -66, 463], [1305, -66, 463]]],
        ['Veil vault', [[1297, -66, 498], [1296, -66, 498]]], ['Shadow retreat', [[1267, -66, 498], [1266, -66, 498]]],
        ['Shadow retreat', [[1265, -66, 484], [1266, -66, 484]]]],
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const prior = JSON.parse(crossingFixture.canonical.state), permissions = [];
    for (const [biome, [observatory, observatoryDoor], [vault, vaultDoor], [retreat, retreatDoor], [, returnDoor]] of rooms) {
      startPhase('close the ' + observatory + ' loop and open ' + vault + ' and ' + retreat);
      const archiveLoop = await openRegionalGate(observatory + ' return', observatoryDoor);
      assert.deepEqual(archiveLoop, { biome, ...prior.regionalBranches[biome], observatoryReturn: 'return-verified' });
      const vaultReceipt = await openRegionalGate(vault, vaultDoor);
      assert.deepEqual(vaultReceipt, { biome, ...prior.regionalCouncils[biome], vault: 'vault-admission' });
      const retreatReceipt = await openRegionalGate(retreat, retreatDoor);
      assert.deepEqual(retreatReceipt, { ...vaultReceipt, retreat: 'retreat-admission' });
      const councilLoop = await openRegionalGate(retreat + ' return', returnDoor);
      assert.deepEqual(councilLoop, { ...retreatReceipt, retreatReturn: 'return-verified' });
      permissions.push({ archiveLoop, councilLoop });
    }
    startPhase('walk all four legs of the Shadow retreat return to the Eclipse council');
    await walkAetherwilds(Math.PI / 2, 'x', 1, 1267.42);
    await walkAetherwilds(Math.PI, 'z', -1, 483.57);
    await walkAetherwilds(Math.PI / 2, 'x', 1, 1300.42);
    const arrival = await walkAetherwilds(0, 'z', 1, 490.62);
    assert.ok(arrival.pose.onGround && arrival.error === 0 && Math.abs(arrival.pose.feet + 65) < .06);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Eclipse council');
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 21);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold reopen Eclipse council with all original regional loops authorized');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.deepEqual([restored.pose.x, restored.pose.feet, restored.pose.z], [pose.x, pose.feet, pose.z]);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      permissions, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalWorkshops) {
    const fixtures = [
      [1, 'Sap workshop', [[-1741, -59, -643], [-1741, -59, -642]],
        'Root observatory', [[-1741, -59, -619], [-1741, -59, -618]]],
      [2, 'Spore workshop', [[-1740, -45, -3327], [-1741, -45, -3327]],
        'Cap observatory', [[-1767, -44, -3328], [-1768, -44, -3328]]],
      [3, 'Mist workshop', [[1329, -66, 467], [1328, -66, 467]],
        'Eclipse observatory', [[1307, -66, 467], [1306, -66, 467]]],
      [4, 'Facet workshop', [[-1211, -51, -1970], [-1210, -51, -1970]],
        'Aurora observatory', [[-1186, -53, -1968], [-1185, -53, -1968]]],
      [5, 'Bone workshop', [[-447, -66, -2576], [-446, -66, -2576]],
        'Titan observatory', [[-421, -66, -2576], [-420, -66, -2576]]],
    ];
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const permissions = [];
    for (const [biome, workshop, workshopDoor, observatory, observatoryDoor] of fixtures) {
      startPhase('open the original ' + workshop + ' and ' + observatory);
      const work = await openRegionalGate(workshop, workshopDoor);
      assert.equal(work.biome, biome);
      assert.equal(work.workshop, 'workshop-admission');
      assert.equal(work.returnGate, 'return-verified');
      const sky = await openRegionalGate(observatory, observatoryDoor);
      assert.deepEqual(sky, { ...work, observatory: 'observatory-admission' });
      permissions.push(sky);
    }
    startPhase('walk into the original Titan observatory and save the standing position');
    const arrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -405.65);
    assert.ok(arrival.pose.onGround && arrival.error === 0);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Titan observatory');
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), pose = state.aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 11);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(state.regionalCouncils, JSON.parse(crossingFixture.canonical.state).regionalCouncils);

    startPhase('cold reopen Titan observatory with all ten original rooms authorized');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      permissions, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalCouncils) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const sites = [
      { biome: 1, name: 'Root council', door: [[-1856, -57, -704], [-1857, -57, -704]],
        returnGate: [[-1861, -57, -695], [-1860, -57, -695]] },
      { biome: 2, name: 'Cap council', door: [[-1793, -44, -3335], [-1793, -44, -3336]],
        returnGate: [[-1791, -44, -3369], [-1791, -44, -3368]] },
      { biome: 4, name: 'Lumen council', door: [[-1279, -55, -2088], [-1279, -55, -2089]],
        returnGate: [[-1268, -55, -2093], [-1268, -55, -2092]] },
      { biome: 5, name: 'Sun council', door: [[-493, -66, -2571], [-493, -66, -2572]],
        returnGate: [[-491, -66, -2574], [-491, -66, -2573]] },
      { biome: 3, name: 'Eclipse council', door: [[1314, -64, 508], [1314, -64, 507]],
        returnGate: [[1300, -66, 502], [1300, -66, 503]] },
    ];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const activate = async (name, door) => {
      await page.evaluate(([[sx, sy, sz], [x, y, z]]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(sx, sy + 1, sz);
        game.aimAtStagedPoint(x + .5, y + 2.5, z + .5);
      }, door);
      await page.getByRole('button', { name: 'Open ' + name, exact: true }).tap();
      await feedback(name + ' opened');
      return JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    };
    const permissions = [];
    for (const { biome, name, door, returnGate } of sites) {
      startPhase('open the original ' + name + ' and its independent trial return');
      const council = await activate(name, door);
      assert.deepEqual(council, { biome, reservoir: 'reservoir-admission', council: 'council-admission' });
      const returned = await activate(name + ' return', returnGate);
      assert.deepEqual(returned, { ...council, returnGate: 'return-verified' });
      permissions.push(returned);
    }
    startPhase('walk the original Eclipse council return on verified supported terrain');
    const passage = await walkAetherwilds(0, 'z', 1, 529.65);
    assert.ok(passage.pose.onGround && passage.error === 0 && Math.abs(passage.pose.feet + 65) < .06);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Eclipse council return passage');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), pose = state.aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 11);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(state.regionalBranches, JSON.parse(crossingFixture.canonical.state).regionalBranches);

    startPhase('cold reopen the Eclipse return and all five regional council permissions');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      permissions, passage, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalReservoirs) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const sites = [
      { biome: 1, name: 'Sap reservoir', stance: [-1804, -56, -704], wall: [-1805, -56, -704], axis: 'x', goal: -1805.35 },
      { biome: 2, name: 'Spore reservoir', stance: [-1788, -45, -3280], wall: [-1788, -45, -3281], axis: 'z', goal: -3282.35 },
      { biome: 3, name: 'Mist cistern', stance: [1314, -63, 535], wall: [1314, -63, 534], axis: 'z', goal: 520.65 },
      { biome: 4, name: 'Prism reservoir', stance: [-1273, -48, -2058], wall: [-1273, -48, -2059], axis: 'z', goal: -2060.35 },
      { biome: 5, name: 'Titan cistern', stance: [-493, -65, -2540], wall: [-493, -65, -2541], axis: 'z', goal: -2556.35 },
    ];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const passages = [];
    for (const { biome, name, stance, wall, axis, goal } of sites) {
      startPhase('open the original ' + name + ' from its verified trial');
      await page.evaluate(([stance, [x, y, z]]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(x + .5, y + 1.5, z + .5);
      }, [stance, wall]);
      await page.getByRole('button', { name: 'Open ' + name, exact: true }).tap();
      await feedback(name + ' opened');
      const receipt = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
      assert.deepEqual(receipt, { biome, reservoir: 'reservoir-admission' });
      const passage = await walkAetherwilds(axis === 'x' ? -Math.PI / 2 : Math.PI, axis, -1, goal);
      assert.ok(passage.pose.onGround && passage.error === 0);
      passages.push({ name, receipt, passage });
    }
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Titan cistern');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), pose = state.aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 6);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(state.regionalBranches, JSON.parse(crossingFixture.canonical.state).regionalBranches);

    startPhase('cold reopen the exact Titan cistern save and all five authorized reservoirs');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      passages, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalArchives) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const sites = [
      { biome: 1, archive: 'Elder archive', chamber: [[-1732,-58,-663],[-1732,-58,-662]],
        returnGate: [[-1742,-58,-660],[-1742,-58,-661]] },
      { biome: 2, archive: 'Spore archive', chamber: [[-1729,-44,-3314],[-1729,-44,-3315]],
        returnGate: [[-1739,-44,-3316],[-1740,-44,-3316]] },
      { biome: 3, archive: 'Mourning archive', chamber: [[1341,-63,482],[1341,-63,481]],
        returnGate: [[1329,-65,476],[1329,-65,477]] },
      { biome: 4, archive: 'Aurora archive', chamber: [[-1224,-50,-1984],[-1224,-50,-1983]],
        returnGate: [[-1237,-50,-1981],[-1237,-50,-1982]] },
      { biome: 5, archive: 'Titan archive', chamber: [[-461,-65,-2573],[-461,-65,-2574]],
        returnGate: [[-474,-65,-2575],[-475,-65,-2575]] },
    ];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const activate = async (name, door) => {
      await page.evaluate(([stance, [x, y, z]]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(x + .5, y + 1.5, z + .5);
      }, door);
      await page.getByRole('button', { name: 'Open ' + name, exact: true }).tap();
      await feedback(name + ' opened');
      return JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    };
    const permissions = [];
    for (const { biome, archive, chamber, returnGate } of sites) {
      startPhase('open the original ' + archive + ' and its independent gallery return');
      const opened = await activate(archive, chamber);
      assert.deepEqual(opened, { biome, crossing: 'crossing-admission', archive: 'archive-admission' });
      const loop = await activate(archive + ' return', returnGate);
      assert.deepEqual(loop, { ...opened, returnGate: 'return-verified' });
      permissions.push(loop);
    }
    startPhase('walk the full Titan archive return into the original Bone gallery');
    const bends = [];
    for (const [yaw, axis, direction, target] of [
      [-Math.PI / 2, 'x', -1, -476.37], [0, 'z', 1, -2543.66],
      [Math.PI / 2, 'x', 1, -473.64], [0, 'z', 1, -2542.64],
      [Math.PI / 2, 'x', 1, -472.64],
    ]) bends.push(await walkAetherwilds(yaw, axis, direction, target));
    assert.ok(bends.every(result => result.pose.onGround && result.error === 0));
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Bone gallery');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), pose = state.aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 11);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold reopen Bone gallery with all five archives and returns preserved');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      permissions, bends, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalCrossings) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const sites = [
      { biome: 1, name: 'Sap bridge hall', wall: [-1733, -56, -692], direction: 1, goal: -691.65 },
      { biome: 2, name: 'Cap crossing', wall: [-1735, -45, -3284], direction: -1, goal: -3284.34 },
      { biome: 3, name: 'Spectral crossing', wall: [1341, -63, 507], direction: -1, goal: 494.64 },
      { biome: 4, name: 'Facet crossing', wall: [-1224, -48, -2032], direction: 1, goal: -2031.65 },
      { biome: 5, name: 'Bone crossing', wall: [-461, -65, -2544], direction: -1, goal: -2558.35 },
    ];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const passages = [];
    for (const { biome, name, wall, direction, goal } of sites) {
      startPhase('open the original ' + name + ' from its qualifying gallery');
      await page.evaluate(({ wall: [x, y, z], direction }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(x, y, z - direction);
        game.aimAtStagedPoint(x + .5, y + 1.5, z + .5);
      }, { wall, direction });
      await page.getByRole('button', { name: 'Open ' + name, exact: true }).tap();
      await feedback(name + ' opened');
      const receipt = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
      assert.deepEqual(receipt, { biome, crossing: 'crossing-admission' });
      const passage = await walkAetherwilds(direction > 0 ? 0 : Math.PI, 'z', direction, goal);
      assert.ok(passage.pose.onGround && passage.error === 0);
      passages.push({ name, receipt, passage });
    }
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Bone crossing');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), pose = state.aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 6);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.equal(Object.keys(state.regionalBranches).length, 5);

    startPhase('cold reopen Bone crossing and all five verified regional branches');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      passages, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWindVault) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const aim = (x, y, z) => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), [x, y, z]);
    startPhase('open Petal vault from the original Gale Council');
    await feedback('Restored your Aetherwilds position');
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-1791, -50, -2190));
    await aim(-1790.5, -48.5, -2188.5);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.getByRole('button', { name: 'Open Petal vault', exact: true }).tap();
    await feedback('Petal vault opened');
    const vault = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(vault.vault, 'vault-admission');

    startPhase('walk through the original vault and down into Gale retreat');
    const vaultExit = await walkAetherwilds(0, 'z', 1, -2160.67);
    await aim(-1790.5, -48.5, -2159.5);
    await page.getByRole('button', { name: 'Open Gale retreat', exact: true }).tap();
    await feedback('Gale retreat opened');
    const retreat = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(retreat.retreat, 'retreat-admission');
    const south = await walkAetherwilds(0, 'z', 1, -2156.66);
    const east = await walkAetherwilds(Math.PI / 2, 'x', 1, -1785.65);
    assert.ok(Math.abs(east.pose.feet + 58) < .06);
    const entry = await walkAetherwilds(0, 'z', 1, -2154.66);

    startPhase('open the original retreat return at its lower portal and walk the lower passage');
    const returnDoor = await walkAetherwilds(Math.PI / 2, 'x', 1, -1781.66);
    await aim(-1781.5, -56.5, -2155.5);
    await page.getByRole('button', { name: 'Open Gale retreat return', exact: true }).tap();
    await feedback('Gale retreat return opened');
    const returnReceipt = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(returnReceipt.retreatReturn, 'return-verified');
    assert.equal(returnReceipt.observatoryReturn, 'return-verified');
    assert.equal(returnReceipt.councilReturn, 'return-verified');
    assert.equal(returnReceipt.returnGate, 'return-verified');
    const passage = await walkAetherwilds(Math.PI, 'z', -1, -2180.37);
    assert.ok([vaultExit, south, east, entry, returnDoor, passage].every(result => result.pose.onGround && result.error === 0));
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Gale retreat return passage');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 4);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold reopen in the original retreat return with all Verdant permissions');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      vaultExit, south, east, entry, returnDoor, passage, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWindObservatory) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const aim = (x, y, z) => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), [x, y, z]);
    startPhase('open the original Wind instrument workshop from the Wind Archive');
    await feedback('Restored your Aetherwilds position');
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-1664, -50, -2240));
    await aim(-1663.5, -48.5, -2238.5);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.getByRole('button', { name: 'Open Wind instrument workshop', exact: true }).tap();
    await feedback('Wind instrument workshop opened');
    const workshop = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(workshop.workshop, 'workshop-admission');

    startPhase('walk to the workshop exit and open the original Cloud observatory');
    const workshopExit = await walkAetherwilds(0, 'z', 1, -2217.67);
    await aim(-1663.5, -48.5, -2216.5);
    await page.getByRole('button', { name: 'Open Cloud observatory', exact: true }).tap();
    await feedback('Cloud observatory opened');
    const observatory = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(observatory.observatory, 'observatory-admission');

    startPhase('open the separate observatory return and walk back to the Wind Archive');
    const approach = await walkAetherwilds(0, 'z', 1, -2199.67);
    const returnDoor = await walkAetherwilds(Math.PI / 2, 'x', 1, -1657.67);
    await aim(-1656.5, -48.5, -2199.5);
    await page.getByRole('button', { name: 'Open Cloud observatory return', exact: true }).tap();
    await feedback('Cloud observatory return opened');
    const returnReceipt = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(returnReceipt.observatoryReturn, 'return-verified');
    assert.equal(returnReceipt.councilReturn, 'return-verified');
    assert.equal(returnReceipt.returnGate, 'return-verified');
    const exit = await walkAetherwilds(Math.PI / 2, 'x', 1, -1655.66);
    const bend1 = await walkAetherwilds(Math.PI, 'z', -1, -2218.36);
    const bend2 = await walkAetherwilds(Math.PI / 2, 'x', 1, -1653.65);
    const arrival = await walkAetherwilds(Math.PI, 'z', -1, -2239.34);
    assert.ok([workshopExit, approach, returnDoor, exit, bend1, bend2, arrival].every(result =>
      result.pose.onGround && result.error === 0));
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Wind archive');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 4);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold reopen in the Wind Archive after the complete observatory loop');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      workshopExit, approach, returnDoor, exit, bend1, bend2, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWindCouncil) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const aim = (x, y, z) => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), [x, y, z]);
    startPhase('open the original Wind Cistern from the supported Wind Reliquary trial');
    await feedback('Restored your Aetherwilds position');
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-1791, -50, -2240));
    await aim(-1790.5, -48.5, -2238.5);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.getByRole('button', { name: 'Open Wind Cistern', exact: true }).tap();
    await feedback('Wind Cistern opened');
    const cistern = await readHarvest(), cisternReceipt = JSON.parse(cistern.receipts.at(-1).outcome);
    assert.equal(cisternReceipt.cistern, 'reservoir-admission');

    startPhase('walk through the original Cistern and open the Gale Council gate');
    const cisternExit = await walkAetherwilds(0, 'z', 1, -2210.66);
    await aim(-1790.5, -48.5, -2209.5);
    await page.getByRole('button', { name: 'Open Gale Council', exact: true }).tap();
    await feedback('Gale Council opened');
    const council = await readHarvest(), councilReceipt = JSON.parse(council.receipts.at(-1).outcome);
    assert.equal(councilReceipt.council, 'council-admission');

    startPhase('open the separate Council return and walk into its protected steps');
    const axis = await walkAetherwilds(0, 'z', 1, -2195.66);
    const nearReturn = await walkAetherwilds(Math.PI / 2, 'x', 1, -1780.67);
    await aim(-1779.5, -48.5, -2195.5);
    await page.getByRole('button', { name: 'Open Gale Council return', exact: true }).tap();
    await feedback('Gale Council return opened');
    const returnReceipt = JSON.parse((await readHarvest()).receipts.at(-1).outcome);
    assert.equal(returnReceipt.councilReturn, 'return-verified');
    assert.equal(returnReceipt.returnGate, 'return-verified');
    const exit = await walkAetherwilds(Math.PI / 2, 'x', 1, -1778.65);
    const firstStep = await walkAetherwilds(Math.PI, 'z', -1, -2196.37);
    const secondStep = await walkAetherwilds(Math.PI / 2, 'x', 1, -1777.65);
    assert.ok([cisternExit, axis, nearReturn, exit, firstStep, secondStep].every(result =>
      result.pose.onGround && result.error === 0));
    assert.ok(Math.abs(secondStep.pose.feet + 52) < .06);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Gale Council return passage');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 4);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold reopen inside the original Council return after all three commits');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      cisternReceipt, councilReceipt, returnReceipt, secondStep, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalRooms) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const sites = [
      { region: 'shadow', gallery: 'Mourning Gallery', sanctum: 'Eclipse Sanctum',
        wall: [1327, -63, 545], center: [1343, -63, 521] },
      { region: 'facet', gallery: 'Spectrum Gallery', sanctum: 'Prism Sanctum',
        wall: [-1257, -48, -2047], center: [-1231, -48, -2047] },
      { region: 'counterweight', gallery: 'Bone Gallery', sanctum: 'Sun Sanctum',
        wall: [-474, -65, -2528], center: [-461, -65, -2528] },
    ];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    const permissions = [];
    let directArrival;
    for (const { region, gallery, sanctum, wall, center } of sites) {
      startPhase('open the original ' + gallery + ' and ' + sanctum + ' through both owner gates');
      await page.evaluate(([x, y, z]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(x - 1, y, z);
        game.aimAtStagedPoint(x + .5, y + 1.5, z + .5);
      }, wall);
      await page.getByRole('button', { name: 'Open ' + gallery }).tap();
      await feedback(gallery + ' opened');
      const admitted = await readHarvest(), galleryReceipt = JSON.parse(admitted.receipts.at(-1).outcome);
      assert.equal(galleryReceipt.region, region);
      assert.equal(galleryReceipt.gallery, 'trial-verified');

      if (region === 'counterweight') {
        const reached = await walkAetherwilds(Math.PI / 2, 'x', 1, center[0] + .35);
        assert.ok(reached.pose.onGround && reached.error === 0);
      } else await page.evaluate(pos => window.__mythwroughtTest.teleportCave(...pos), center);
      await page.getByRole('button', { name: 'Inspect ' + gallery }).tap();
      await feedback(sanctum + ' opened');
      const verified = await readHarvest(), sanctumReceipt = JSON.parse(verified.receipts.at(-1).outcome);
      assert.equal(sanctumReceipt.sanctum, 'gallery-verified');
      assert.deepEqual(sanctumReceipt.puzzle, galleryReceipt.puzzle);
      permissions.push({ region, gallery: galleryReceipt.gallery, sanctum: sanctumReceipt.sanctum });
      if (region === 'counterweight') {
        startPhase('walk the original sandstone passage into Sun Sanctum and save');
        const bend = await walkAetherwilds(Math.PI / 2, 'x', 1, -447.64);
        const slope = await walkAetherwilds(Math.PI, 'z', -1, -2532.38);
        directArrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -432.65);
        assert.ok([bend, slope, directArrival].every(result => result.error === 0 && result.pose.onGround));
        assert.ok(Math.abs(directArrival.pose.feet + 70) < .06);
        await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Sun sanctum');
      }
    }
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state);
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 7);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('reopen the original Sun Sanctum and all six regional room permissions offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds(), pose = state.aetherwildsPosition.pose;
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      permissions, directArrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRegionalTrials) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    const fixture = [
      { region: 'shadow', trial: 'Shadow trial', action: ordinal => 'Pulse ' + ordinal + ' shadow rune',
        status: 'Shadow timing', gate: [1298, -63, 545], devices: [1308, 1314, 1320], times: [1, 1, 1] },
      { region: 'facet', trial: 'Facet trial', action: ordinal => 'Rotate ' + ordinal + ' facet mirror',
        status: 'Facet alignment', gate: [-1284, -48, -2047], devices: [-1275, -1269, -1264], times: [2, 1, 2] },
      { region: 'counterweight', trial: 'Sandstone trial', action: ordinal => 'Set ' + ordinal + ' counterweight',
        status: 'Sun counterweights', gate: [-499, -65, -2528], devices: [-490, -485, -480], times: [2, 2, 2] },
    ];
    const stages = [];
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    for (const { region, trial, action, status, gate, devices, times } of fixture) {
      startPhase('open and solve the original ' + trial + ' using resident native devices');
      const [x, y, z] = gate;
      await page.evaluate(([X, Y, Z]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(X - 2, Y, Z);
        game.aimAtStagedPoint(X + .5, Y + 1.5, Z + .5);
      }, gate);
      await page.getByRole('button', { name: 'Open ' + trial + ' gate' }).tap();
      await feedback(trial + ' gate opened');
      const values = [0, 0, 0], activations = [];
      for (const [index, device] of devices.entries()) {
        const pose = await walkAetherwilds(Math.PI / 2, 'x', 1, device + .35);
        assert.ok(pose.error === 0 && pose.pose.onGround);
        await page.evaluate(([X, Y, Z]) => window.__mythwroughtTest.aimAtStagedPoint(X + .5, Y + 1.5, Z - .5),
          [device, y, z]);
        for (let count = 0; count < times[index]; count++) {
          await page.getByRole('button', { name: action(['first', 'second', 'third'][index]) }).tap();
          values[index]++;
          const complete = index === 2 && values[index] === times[index];
          const progress = region === 'shadow' ? (index + 1) + '/3' : values.join(' ');
          await feedback(status + (complete ? ' verified' : ' · ' + progress));
          const saved = await readHarvest(), receipt = saved.receipts.at(-1);
          activations.push({ revision: receipt.revision, witness: JSON.parse(receipt.request.evidence),
            puzzle: JSON.parse(receipt.outcome).puzzle });
          assert.equal(activations.at(-1).puzzle.complete, complete);
        }
      }
      if (region === 'shadow') {
        const ticks = activations.map(entry => entry.puzzle.lastTick);
        assert.ok(ticks.slice(1).every((tick, index) => tick > ticks[index] && tick - ticks[index] <= 4));
      }
      if (region === 'counterweight') {
        assert.equal(new Set(activations.map(({ witness }) => witness.target.weight.join(','))).size, 6);
        const { owners } = await inspectAetherwilds();
        assert.ok(owners.keys.includes('-31,-159,-4') && owners.owners <= 12);
      }
      stages.push({ region, activations });
    }
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state);
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 18);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(state.regionalTrials.facet.puzzle.values, [2, 1, 2]);
    assert.deepEqual(state.regionalTrials.counterweight.puzzle.values, [2, 2, 2]);
    assert.ok(Object.values(state.regionalTrials).every(trial => trial.puzzle.complete));

    startPhase('cold reopen the same three authorized regional trials and native position offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), canonical);
    const restored = await inspectAetherwilds(), pose = state.aetherwildsPosition.pose;
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      stages, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsFungalRooms) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('walk to the protected trial wall and open the original Mycelial Gallery');
    await feedback('Restored your Aetherwilds position');
    const gatePose = await walkAetherwilds(Math.PI / 2, 'x', 1, -1763.77);
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(-1762.5, -43.5, -3270.5));
    const gate = page.getByRole('button', { name: 'Open Mycelial Gallery' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await gate.tap();
    await feedback('Mycelial Gallery opened');
    const opened = await readHarvest();
    assert.equal(JSON.parse(opened.receipts.at(-1).outcome).gallery, 'trial-verified');

    startPhase('inspect the actual Mycelial Gallery and walk the original Bloom Sanctum approach');
    const gallery = await walkAetherwilds(Math.PI / 2, 'x', 1, -1746.67);
    await page.getByRole('button', { name: 'Inspect Mycelial Gallery' }).tap();
    await feedback('Bloom Sanctum opened');
    const admitted = await readHarvest();
    assert.equal(JSON.parse(admitted.receipts.at(-1).outcome).sanctum, 'gallery-verified');
    const turns = [];
    for (const [yaw, axis, direction, target] of [
      [Math.PI / 2, 'x', 1, -1698.64], [Math.PI, 'z', -1, -3272.37],
      [Math.PI / 2, 'x', 1, -1697.64], [Math.PI, 'z', -1, -3274.37],
      [Math.PI / 2, 'x', 1, -1692.64], [0, 'z', 1, -3270.64],
    ]) turns.push(await walkAetherwilds(yaw, axis, direction, target));
    const arrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -1674.66);
    assert.ok([gatePose, gallery, ...turns, arrival].every(result => result.error === 0 && result.pose.onGround));
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Bloom sanctum');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state);
    assert.deepEqual(state.sporeTrial.relays, JSON.parse(crossingFixture.canonical.state).sporeTrial.relays);
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 3);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('reopen both Fungal room permissions and the exact Bloom save offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds(), pose = state.aetherwildsPosition.pose;
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      gatePose, gallery, turns, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSporeTrial) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('open the original Fungal Spore Lantern gate on supported native terrain');
    await feedback('Restored your Aetherwilds position');
    const entrance = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const pose = game.teleportCave(-1796, -45, -3271);
      game.aimAtStagedPoint(-1793.5, -43.5, -3270.5);
      return pose;
    });
    const gate = page.getByRole('button', { name: 'Open Spore Lantern gate' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await gate.tap();
    await feedback('Spore Lantern gate opened');

    startPhase('use the first original relay and save the coupled circuit state');
    const toggle = async (name, x, message) => {
      const pose = await walkAetherwilds(Math.PI / 2, 'x', 1, x - .12);
      assert.equal(pose.error, 0);
      await page.evaluate(X => window.__mythwroughtTest.aimAtStagedPoint(X, -43.5, -3271.5), x);
      await page.getByRole('button', { name: 'Toggle ' + name + ' spore relay' }).tap();
      await feedback(message);
      return pose;
    };
    const first = await toggle('first', -1783.5, 'Spore relays · 1 1 0');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const partial = await readHarvest();
    assert.deepEqual(JSON.parse(partial.state).sporeTrial.relays.values, [1, 1, 0]);

    startPhase('reopen the circuit offline and solve it using the second original relay');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), partial);
    const second = await toggle('second', -1776.5, 'Spore relays aligned');
    const canonical = await readHarvest(), relays = JSON.parse(canonical.state).sporeTrial.relays;
    assert.deepEqual(relays.values, [1, 0, 1]);
    assert.ok(relays.complete);
    assert.equal(relays.result, 'request-owner-puzzle-verification');
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 4);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      entrance, first, second, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsHeartwoodSanctum) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('read the original Canopy Gallery from the saved ground position and open Heartwood Sanctum');
    await feedback('Restored your Aetherwilds position');
    const gate = page.getByRole('button', { name: 'Inspect Canopy Gallery' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await gate.tap();
    await feedback('Heartwood Sanctum opened');
    const opened = await readHarvest(), receipt = opened.receipts.at(-1);
    assert.equal(JSON.parse(receipt.outcome).sanctum, 'gallery-verified');
    assert.equal(opened.revision, crossingFixture.canonical.revision + 1);

    startPhase('walk all three physical bends and enter the original Heartwood Sanctum');
    const turns = [];
    turns.push(await walkAetherwilds(Math.PI / 2, 'x', 1, -1725.63));
    turns.push(await walkAetherwilds(Math.PI, 'z', -1, -718.41));
    turns.push(await walkAetherwilds(Math.PI / 2, 'x', 1, -1715.62));
    const arrival = await walkAetherwilds(0, 'z', 1, -703.67);
    assert.ok([...turns, arrival].every(result => result.error === 0 && result.pose.onGround));
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Heartwood sanctum');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, opened.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('reopen the Heartwood Sanctum and exact saved standing position offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      receipt, turns, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsCanopyGallery) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('open the original Canopy Gallery after reopening a verified Root Memory save');
    await feedback('Restored your Aetherwilds position');
    const door = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const pose = game.teleportCave(-1780, -56, -704);
      game.aimAtStagedPoint(-1778.5, -54.5, -703.5);
      return pose;
    });
    const gate = page.getByRole('button', { name: 'Open Canopy Gallery' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await gate.tap();
    await feedback('Canopy Gallery opened');
    const opened = await readHarvest(), receipt = opened.receipts.at(-1);
    assert.equal(JSON.parse(receipt.outcome).gallery, 'trial-verified');
    assert.equal(opened.revision, crossingFixture.canonical.revision + 1);

    startPhase('use the stock controller to pass under the protected strata and jump up all five corridor steps');
    const below = await walkAetherwilds(Math.PI / 2, 'x', 1, -1756.68);
    assert.equal(below.error, 0);
    assert.ok(Math.abs(below.pose.feet + 61) < .06);
    const landings = [];
    for (let index = 0; index < 5; index++) {
      await page.locator('#scene').focus();
      await page.keyboard.down('w');
      try {
        await page.keyboard.press('Space');
        await page.waitForFunction(({ x, feet }) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.x >= x && pose.feet >= feet - .07;
        }, { x: -1755.55 + index, feet: -60 + index }, { timeout: 18000 });
      } finally { await page.keyboard.up('w'); }
      const landing = await inspectAetherwilds();
      assert.equal(landing.error, 0);
      landings.push(landing.pose);
    }
    const arrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -1738.72);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Canopy gallery');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), position = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, opened.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('restore the admitted Canopy Gallery and its supported player position offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, position.x);
    assert.equal(restored.pose.z, position.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      door, receipt, below, landings, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsRootMaze) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('bring the original Elderwood Root Maze gate into view on its real supported interior floor');
    await feedback('Restored your Aetherwilds position');
    const entrance = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const pose = game.teleportCave(-1792, -56, -712);
      game.aimAtStagedPoint(-1791.5, -54.5, -710.5);
      return pose;
    });
    const gate = page.getByRole('button', { name: 'Open Root Maze gate' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await gate.tap();
    await feedback('Root Maze gate opened');

    startPhase('read the original Root Memory cue in the entry room, then use the real first two devices');
    await walkAetherwilds(Math.PI, 'z', -1, -722.55);
    await page.getByRole('button', { name: 'Read Root Memory' }).tap();
    await feedback('Middle root · Far root · Near root');
    const recall = async (name, heading, direction, z, interactionZ, message) => {
      const pose = await walkAetherwilds(heading, 'z', direction, z);
      assert.equal(pose.error, 0);
      await page.evaluate(Z => window.__mythwroughtTest.aimAtStagedPoint(-1790.5, -54.5, Z), interactionZ);
      await page.getByRole('button', { name: 'Recall ' + name }).tap();
      await feedback(message);
      return pose;
    };
    const middle = await recall('middle root', 0, 1, -696.55, -696.5, 'Root Memory · 1/3');
    const far = await recall('far root', 0, 1, -691.55, -691.5, 'Root Memory · 2/3');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const partial = await readHarvest();
    assert.equal(JSON.parse(partial.state).rootMaze.memory.progress, 2);

    startPhase('reopen the actual cue and progress offline, then finish the original third root action');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), partial);
    const near = await recall('near root', Math.PI, -1, -701.42, -701.5, 'Root Memory complete');
    const canonical = await readHarvest(), root = JSON.parse(canonical.state).rootMaze;
    assert.equal(root.cueObserved, true);
    assert.ok(root.memory.complete);
    assert.equal(root.memory.result, 'request-owner-puzzle-verification');
    assert.equal(canonical.revision, crossingFixture.canonical.revision + 6);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      entrance, middle, far, near, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWindReturn) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('reach the sealed east Archive portal from the saved chamber with ordinary movement');
    await feedback('Restored your Aetherwilds position');
    await walkAetherwilds(Math.PI / 2, 'x', 1, -1648.66);
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(-1647.5, -48.6, -2248.5));
    const gate = page.getByRole('button', { name: 'Open Cloud Gallery return' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('open the source return-verified passage and walk through the real Archive portal');
    await gate.tap();
    await feedback('Cloud Gallery return opened');
    const opened = await readHarvest(), receipt = opened.receipts.at(-1);
    assert.equal(opened.revision, crossingFixture.canonical.revision + 1);
    assert.equal(JSON.parse(receipt.outcome).returnGate, 'return-verified');
    const entered = await walkAetherwilds(Math.PI / 2, 'x', 1, -1647.7);
    assert.equal(entered.error, 0);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Cloud Gallery return passage');

    startPhase('walk through both original wall layers from the verified far return into Cloud Gallery');
    const farSide = await page.evaluate(() => window.__mythwroughtTest.teleportCave(-1740, -50, -2262));
    const gallery = await walkAetherwilds(0, 'z', 1, -2258.7);
    assert.equal(gallery.error, 0);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Cloud gallery');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), pose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, opened.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('reopen Cloud Gallery and its recorded return passage offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, pose.x);
    assert.equal(restored.pose.z, pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      receipt, entered, farSide, gallery, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWindArchive) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('continue on foot from the original saved Whisper Bridge to its closed east exit');
    await feedback('Restored your Aetherwilds position');
    const approach = await walkAetherwilds(Math.PI / 2, 'x', 1, -1667.72);
    assert.equal(approach.error, 0);
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(-1666.5, -48.6, -2248.5));
    const gate = page.getByRole('button', { name: 'Open Wind Archive' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('open the original Wind Archive through the resident bridge exit and walk into the chamber');
    await gate.tap();
    await feedback('Wind Archive opened');
    const opened = await readHarvest(), receipt = opened.receipts.at(-1);
    assert.equal(opened.revision, crossingFixture.canonical.revision + 1);
    assert.equal(JSON.parse(receipt.outcome).archive, 'archive-admission');
    const arrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -1657.75);
    assert.equal(arrival.error, 0);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Wind archive');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), position = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, opened.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('reopen the authorized archive and its supported saved pose offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, position.x);
    assert.equal(restored.pose.z, position.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      approach, receipt, arrival, restored, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWhisperBridge) {
    const feedback = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('reopen the older Gale Sanctum save and reach the closed eastern Cloud Gallery gate');
    await feedback('Restored your Aetherwilds position');
    const gateStart = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const pose = game.teleportCave(-1727, -50, -2249);
      game.aimAtStagedPoint(-1725.5, -48.6, -2248.5);
      return pose;
    });
    const gate = page.getByRole('button', { name: 'Open Whisper Bridge' });
    await gate.waitFor({ state: 'visible' });
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('abort the gallery gate write, then open the original Whisper Bridge with the same physical action');
    await page.evaluate(() => { window.rejectWindTrial = true; });
    await gate.tap();
    await feedback('The Wind Reliquary action could not be recorded. Try again.');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    assert.ok(await gate.isVisible());
    await page.evaluate(() => { window.rejectWindTrial = false; });
    await gate.tap();
    await feedback('Whisper Bridge opened');
    const opened = await readHarvest(), receipt = opened.receipts.at(-1);
    assert.equal(opened.revision, crossingFixture.canonical.revision + 1);
    assert.equal(JSON.parse(receipt.outcome).bridge, 'crossing-admission');
    assert.equal(JSON.parse(receipt.outcome).action, 'bridge');

    startPhase('walk 46 blocks through the new corridor to the original Whisper Bridge chamber');
    const arrival = await walkAetherwilds(Math.PI / 2, 'x', 1, -1680.5);
    assert.equal(arrival.error, 0);
    assert.ok(Math.abs(arrival.pose.z + 2248.5) < .05);
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Whisper bridge chamber');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    const savedPosition = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, opened.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold offline reopen restores the authorized original branch and supported saved pose');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await feedback('Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.equal(restored.pose.x, savedPosition.x);
    assert.equal(restored.pose.z, savedPosition.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      gateStart, receipt, arrival, restored, canonical, abortedGatePreserved: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsCreatureStrike) {
    const original = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const hornback = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife).duneHornback);
    const aim = async () => {
      const hit = await hornback();
      await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, y + .87, z), hit.position);
      await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Dune Hornback · Attack with Mine');
      return hit;
    };
    const status = text => page.waitForFunction(expected => document.querySelector('#status').textContent === expected, text);
    startPhase('use stock movement and aim at the original Dune Hornback with the existing Mine action');
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.healthAuthority === 'canonical');
    await walkAetherwilds(-Math.PI / 2, 'x', -1, -2284.85);
    const target = await aim();
    assert.equal(target.health, 37);
    assert.equal(target.id, original.entities.at(-1).id);

    startPhase('abort a real IndexedDB strike and verify the actor and canonical roster retain their earlier health');
    await page.evaluate(() => { window.rejectNativeCreatureStrike = true; });
    await page.locator('#dig').tap();
    await status('Creature attack could not be saved.');
    assert.equal((await hornback()).health, 37);
    const refused = await readHarvest();
    assert.deepEqual(JSON.parse(refused.state).aetherwildsPosition.wildlife, original);
    assert.ok(!refused.receipts.some(receipt => receipt.request.source === 'aetherwilds:strike-creature'));
    await page.evaluate(() => { window.rejectNativeCreatureStrike = false; });

    startPhase('commit the original 8-point Mine strikes until the native body is downed');
    const healthSteps = [29, 21, 13, 5, 0];
    for (const health of healthSteps) {
      await aim();
      await page.locator('#dig').tap();
      try {
        await page.waitForFunction(value => JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife)
          .duneHornback?.health === value, health, { timeout: 5000 });
      } catch (error) {
        const aggregate = await readHarvest();
        throw new Error(JSON.stringify({ expected: health, observed: await hornback(),
          recentReceipts: aggregate.receipts.slice(-5).map(row => row.request.source),
          feedback: await page.locator('#status').textContent() }), { cause: error });
      }
    }
    const downed = await hornback(), afterStrikes = await readHarvest();
    const attackReceipts = afterStrikes.receipts.filter(receipt => receipt.request.source === 'aetherwilds:strike-creature');
    const actors = JSON.parse(afterStrikes.state).aetherwildsPosition.wildlife.entities;
    assert.equal(downed.state, 'downed');
    assert.deepEqual(attackReceipts.map(receipt => JSON.parse(receipt.outcome).healthAfter), healthSteps);
    assert.ok(attackReceipts.every(receipt => Buffer.byteLength(receipt.outcome) < 80));
    assert.deepEqual(actors.map(actor => actor.id), original.entities.map(actor => actor.id));

    startPhase('save an updated pose with the complete current wildlife roster and compact receipt');
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(Math.PI / 2, -.12));
    await saveWithMenu();
    await status('Aetherwilds position saved');
    const canonical = await readHarvest(), latest = canonical.receipts.at(-1);
    const savedPosition = JSON.parse(canonical.state).aetherwildsPosition;
    assert.equal(canonical.revision, afterStrikes.revision + 1);
    assert.match(latest.request.evidence, /^sha256:[0-9a-f]{64}$/);
    assert.deepEqual(JSON.parse(latest.outcome), { crossingId: savedPosition.crossingId, pose: savedPosition.pose });
    assert.deepEqual(savedPosition.wildlife.entities.map(actor => actor.id), actors.map(actor => actor.id));
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold offline reopen keeps the same downed actor, player position and original world save');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await status('Restored your Aetherwilds position');
    const restored = await hornback();
    assert.equal(restored.id, target.id);
    assert.equal(restored.state, 'downed');
    assert.equal(restored.health, 0);
    assert.equal((await inspectAetherwilds()).error, 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      target, refusedStrikePreservedRoster: true, restored, attackCount: attackReceipts.length,
      receiptBytes: { saveEvidence: Buffer.byteLength(latest.request.evidence), saveOutcome: Buffer.byteLength(latest.outcome),
        maxStrikeOutcome: Math.max(...attackReceipts.map(receipt => Buffer.byteLength(receipt.outcome))) }, canonical }, null, 2));
  } else if (aetherwildsHostileRoster) {
    const roster = ['meadowGlider', 'barkLantern', 'prismHopper', 'sporeSkitter', 'mireWraithling', 'duneHornback'];
    const prior = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const wildlife = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const encounters = [
      { actor: 'mireWraithling', species: 'aw:mire-wraithling', intent: 'shadow-stalk', damage: 7, modelVertices: 180,
        home: [-810.5, 39, -688.5], viewer: [-814, 39, -689, { offsetX: 0, offsetZ: .9 }], yaw: Math.PI / 2, goal: -813.07 },
      { actor: 'duneHornback', species: 'aw:dune-hornback', intent: 'charge-warning', damage: 8, modelVertices: 252,
        home: [-2286.5, 26, -2351.5], viewer: [-2284, 26, -2352, { offsetX: .75, offsetZ: 0 }], yaw: -Math.PI / 2, goal: -2285.25 },
    ];
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.healthAuthority === 'canonical');
    const results = [];
    for (const { actor, species, intent, damage, modelVertices, home, viewer, yaw, goal } of encounters) {
      startPhase('observe ' + species + ' and approach through original supported terrain');
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), viewer);
      await page.waitForFunction(({ actor, intent }) => JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife)
        [actor]?.intent === intent, { actor, intent }, { timeout: 15000 });
      const warning = (await wildlife())[actor], before = await readHarvest();
      assert.equal(warning.species, species);
      assert.deepEqual(warning.originalHome, home);
      assert.equal(warning.modelVertices, modelVertices);
      assert.equal(warning.clearance, 'clear');
      const health = JSON.parse(before.state).health.health;
      const approached = await walkAetherwilds(yaw, 'x', Math.sign(yaw), goal);
      assert.equal(approached.error, 0);
      await page.waitForFunction(health => window.__mythwroughtTest.mobStatus().health < health, health, { timeout: 20000 });
      const settled = await readHarvest();
      const receipt = settled.receipts.slice(before.revision).find(row => row.request.source === 'health:event');
      assert.ok(receipt);
      assert.equal(JSON.parse(receipt.request.evidence).source, warning.id);
      assert.equal(JSON.parse(receipt.outcome).healthAfter, health - damage);
      results.push({ warning, approached, receipt });
    }
    startPhase('retreat to solid ground, save six actors and cold reopen the same candidate offline');
    await walkAetherwilds(Math.PI / 2, 'x', 1, -2282);
    await saveWithMenu();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherwilds position saved');
    const canonical = await readHarvest(), state = JSON.parse(canonical.state), savedPosition = state.aetherwildsPosition;
    assert.equal(savedPosition.wildlife.maxEntities, 6);
    assert.deepEqual(savedPosition.wildlife.entities.map(actor => actor.id),
      [...prior.entities.map(actor => actor.id), ...results.map(result => result.warning.id)]);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Restored your Aetherwilds position');
    const restored = await inspectAetherwilds(), retained = await wildlife();
    assert.equal(restored.pose.x, savedPosition.pose.x);
    assert.equal(restored.pose.z, savedPosition.pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual(roster.map(actor => retained[actor].id), savedPosition.wildlife.entities.map(actor => actor.id));
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus().health), state.health.health);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      results, restored, retained, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSporeSkitter) {
    const prior = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const home = [-1964.5, 48, -1584.5];
    const wildlife = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    startPhase('admit the original Fungal Expanse hostile model and observe its warning outside melee range');
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.healthAuthority === 'canonical');
    await page.evaluate(() => window.__mythwroughtTest.teleportCave(-1968, 48, -1585, { offsetZ: .9 }));
    await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife)
      .sporeSkitter?.intent === 'spore-warning');
    const warning = await wildlife();
    assert.equal(warning.error, null);
    assert.equal(warning.sporeSkitter.species, 'aw:spore-skitter');
    assert.deepEqual(warning.sporeSkitter.originalHome, home);
    assert.equal(warning.sporeSkitter.modelVertices, 216);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('walk into the original creature attack and recover at the resident return rod');
    const approach = await walkAetherwilds(Math.PI / 2, 'x', 1, -1965.75);
    assert.equal(approach.error, 0);
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus().health < 100, undefined, { timeout: 20000 });
    await page.waitForFunction(() => document.querySelector('#status').textContent ===
      'CREATURE ENCOUNTER · returned safely to the lightning rod', undefined, { timeout: 120000 });
    const recovered = await inspectAetherwilds(), canonical = await readHarvest();
    const state = JSON.parse(canonical.state), savedPosition = state.aetherwildsPosition;
    const events = canonical.receipts.filter(receipt => receipt.request.source === 'health:event');
    assert.deepEqual(JSON.parse(events[0].outcome).healthAfter, 94);
    assert.ok(events.filter(row => JSON.parse(row.outcome).kind === 'damage')
      .every(row => JSON.parse(row.request.evidence).source === warning.sporeSkitter.id));
    assert.equal(JSON.parse(events.at(-2).outcome).down, true);
    assert.equal(JSON.parse(events.at(-1).outcome).kind, 'revive');
    assert.equal(state.health.health, 100);
    assert.equal(state.healthPending, null);
    assert.equal(savedPosition.pose.x, -1964.5);
    assert.equal(savedPosition.pose.z, -2029.5);
    assert.equal(recovered.pose.x, savedPosition.pose.x);
    assert.equal(recovered.pose.z, savedPosition.pose.z);
    assert.deepEqual(savedPosition.wildlife.entities.map(actor => actor.id),
      [...prior.entities.map(actor => actor.id), warning.sporeSkitter.id]);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);

    startPhase('cold offline reopen retains the safe rod position, full health, and all four original actor identities');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.health === 100);
    const restored = await inspectAetherwilds(), retained = await wildlife();
    assert.equal(restored.pose.x, savedPosition.pose.x);
    assert.equal(restored.pose.z, savedPosition.pose.z);
    assert.equal(restored.error, 0);
    assert.deepEqual([retained.meadowGlider.id, retained.barkLantern.id, retained.prismHopper.id, retained.sporeSkitter.id],
      savedPosition.wildlife.entities.map(actor => actor.id));
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      warning, recovered, restored, retained, weatheredHits: events.length - 1, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsCanonicalHealth) {
    startPhase('attach the original health authority to a legacy Aetherwilds save without adding a receipt');
    await reload(basinSeed, activeGenerator);
    await page.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.healthAuthority === 'canonical');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus().health), 100);

    startPhase('an actual live creature attack settles health in the current Aetherwilds gameplay aggregate');
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(4, 5, 4);
      game.setOrientation(0, 0);
    });
    const hostile = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('goblin', { freeze: false }));
    try {
      await page.waitForFunction(() => window.__mythwroughtTest.mobStatus().health < 100, undefined, { timeout: 15000 });
    } catch (error) {
      const live = await page.evaluate(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id), hostile.entityId);
      const aggregate = await readHarvest();
      throw new Error(JSON.stringify({ hostile, live, revision: aggregate.revision,
        tail: aggregate.receipts.slice(crossingFixture.canonical.revision) }), { cause: error });
    }
    const harmed = await readHarvest();
    const firstDamage = harmed.receipts.find(row => row.request.source === 'health:event');
    assert.ok(firstDamage);
    assert.equal(JSON.parse(firstDamage.request.evidence).source, hostile.entityId);
    assert.equal(JSON.parse(firstDamage.outcome).healthAfter, 93);
    assert.equal(JSON.parse(harmed.state).healthPending, null);

    startPhase('carry the same authoritative health through the existing rod crossing and cold offline boot');
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(122, -26, 144);
      game.aimAtStagedPoint(123.5, -25.3, 145.5);
    });
    await page.getByRole('button', { name: 'Enter Aetherwilds' }).tap();
    await aetherwildsSceneReady();
    const entered = await readHarvest(), health = JSON.parse(entered.state).health;
    assert.ok(health.health < 100 && health.health > 0);
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus().health), health.health);
    assert.deepEqual(entered.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await page.waitForFunction(expected => window.__mythwroughtTest.mobStatus()?.health === expected, health.health);
    assert.deepEqual(await readHarvest(), entered);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      hostile, firstDamage, health, canonical: entered, mainSavePreserved: true, coldHealthPreserved: true }, null, 2));
  } else if (aetherwildsPrismHopper) {
    const previous = JSON.parse(crossingFixture.canonical.state).aetherwildsPosition.wildlife;
    const wildlife = async () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const feedback = message => page.waitForFunction(text => document.querySelector('#status').textContent === text, message);
    const cold = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await feedback('Restored your Aetherwilds position');
    };
    startPhase('reopen the authentic legacy two-actor save in the new native wildlife runtime');
    await cold();
    const former = await wildlife();
    assert.equal(former.meadowGlider.id, previous.entities[0].id);
    assert.equal(former.barkLantern.id, previous.entities[1].id);
    assert.equal(former.prismHopper, null);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('the original Prismatic creature really hops on native supported terrain');
    const home = [-1961.5, 33, -2477.5];
    const fixtureStart = await page.evaluate(home => {
      const game = window.__mythwroughtTest, pose = game.teleportCave(-1965, 33, -2478);
      game.aimAtStagedPoint(home[0], home[1] + .7, home[2]);
      return pose;
    }, home);
    const hoppedHandle = await page.waitForFunction(home => {
      const frame = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      const actor = frame.prismHopper;
      return frame.error || frame.actors === 1 && actor?.intent === 'hop-away' && actor.clearance === 'clear' &&
        actor.position[1] > home[1] + .18 && actor.position[0] > home[0] + .1 ? frame : null;
    }, home, { timeout: 30000 });
    const hopped = await hoppedHandle.jsonValue();
    await hoppedHandle.dispose();
    assert.equal(hopped.error, null);
    assert.equal(hopped.prismHopper.species, 'aw:prism-hopper');
    assert.deepEqual(hopped.prismHopper.originalHome, home);
    assert.equal(hopped.prismHopper.modelVertices, 144);

    startPhase('save the expanded native roster once and restore the three exact actor identities offline');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), checkpoint = JSON.parse(canonical.state).aetherwildsPosition.wildlife;
    assert.equal(canonical.revision, 18);
    assert.equal(checkpoint.maxEntities, 3);
    assert.deepEqual(checkpoint.entities.map(actor => actor.id), [...previous.entities.map(actor => actor.id), hopped.prismHopper.id]);
    assert.deepEqual(canonical.receipts.slice(0, 17), crossingFixture.canonical.receipts);
    await cold();
    const restored = await wildlife();
    assert.equal(restored.error, null);
    assert.deepEqual([restored.meadowGlider.id, restored.barkLantern.id, restored.prismHopper.id],
      checkpoint.entities.map(actor => actor.id));
    assert.equal(restored.prismHopper.clearance, 'clear');
    assert.equal(await page.locator('#scene').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      fixtureStart, hopped, restored, canonical, legacyRosterPreserved: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWildlifeSave) {
    const original = JSON.parse(await readPortable('aetherwilds-bark-lantern-browser.json'));
    const home = original.elderwood.frame.barkLantern.originalHome;
    const wildlife = async () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsWildlife));
    const feedback = message => page.waitForFunction(text => document.querySelector('#status').textContent === text, message);
    const cold = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
    };
    startPhase('save both original actors at stable world positions through the stock Save action');
    await cold();
    const fixture = original.elderwood.fixtureStart;
    await page.evaluate(({ fixture, home }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(fixture.x), Math.floor(fixture.feet), Math.floor(fixture.z));
      game.aimAtStagedPoint(home[0], home[1] + 1.1, home[2]);
    }, { fixture, home });
    await page.waitForFunction(point => {
      const frame = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return frame.barkLantern?.clearance === 'clear' && frame.barkLantern.position[2] > point[2] + 1.55;
    }, home, { timeout: 30000 });
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const state = await readHarvest(), savedPosition = JSON.parse(state.state).aetherwildsPosition;
    const before = await wildlife();
    const [glider, lantern] = savedPosition.wildlife.entities;
    assert.equal(state.revision, 17);
    assert.deepEqual(state.receipts.slice(0, 16), crossingFixture.canonical.receipts);
    assert.equal(glider.id, before.meadowGlider.id);
    assert.equal(lantern.id, before.barkLantern.id);
    assert.deepEqual(lantern.position, before.barkLantern.position);
    assert.deepEqual(glider.position, before.meadowGlider.position);
    await page.locator('#save').click();
    await feedback('Aetherwilds position saved');
    assert.deepEqual(await readHarvest(), state);

    startPhase('reopen both original actor identities in the cold installed Elderwood scene');
    await cold();
    await feedback('Restored your Aetherwilds position');
    await page.waitForFunction(saved => {
      const frame = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      return frame.barkLantern?.id === saved.id && frame.barkLantern.clearance === 'clear' && frame.actors === 1;
    }, lantern);
    const restored = await wildlife();
    assert.equal(restored.error, null);
    assert.equal(restored.meadowGlider.id, glider.id);
    assert.ok(Math.hypot(...restored.meadowGlider.position.map((value, axis) => value - glider.position[axis])) < .6);
    assert.ok(Math.hypot(...restored.barkLantern.position.map((value, axis) => value - lantern.position[axis])) < .45);
    assert.equal(await page.locator('#scene').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
    assert.deepEqual(await readHarvest(), state);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      savedPosition, before, restored, canonical: state, duplicateSaveUnchanged: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsGpuRecovery) {
    startPhase(recorderContextLoss ? 'reopen the original sanctum and lose the real WebGL context while recording' :
      'reopen the original sanctum and lose the real WebGL context with the menu open');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Restored your Aetherwilds position');
    const recorder = page.getByRole('button', { name: /^Record \d+ seconds of gameplay$/ });
    if (recorderContextLoss) {
      assert.equal(await recorder.count(), 1);
      await recorder.tap();
      const stop = page.getByRole('button', { name: /^Stop gameplay recording/ });
      await stop.waitFor();
      await page.evaluate(() => new Promise(resolve => {
        let frames = 4;
        function duringCapture() {
          if (--frames === 0) resolve();
          else requestAnimationFrame(duringCapture);
        }
        requestAnimationFrame(duringCapture);
      }));
      assert.ok(await stop.isVisible());
    } else await page.locator('#menu').click();
    const readGraphics = () => page.evaluate(() => {
      const { graphics, frameDriver } = window.__mythwroughtTest.snapshot();
      return { graphics, driver: frameDriver };
    });
    const before = await inspectAetherwilds(), active = await readGraphics();
    const bodyKey = physicalRegionAt(before.pose.x, before.pose.feet, before.pose.z).key;
    assert.ok(before.owners.keys.includes(bodyKey));
    await page.evaluate(() => {
      const gl = document.querySelector('#scene').getContext('webgl2');
      const extension = gl.getExtension('WEBGL_lose_context');
      if (!extension) throw Error('WebGL context-loss extension unavailable');
      window.__mythwroughtContextTest = extension;
      extension.loseContext();
    });
    await page.waitForFunction(() => window.__mythwroughtTest.snapshot().graphics.lost);
    const lost = await readGraphics();
    assert.equal(lost.graphics.lossCount, 1);
    assert.equal(lost.driver.running, false);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    if (recorderContextLoss) {
      await page.waitForFunction(() => document.querySelector('#captureInfo')?.textContent.startsWith('Graphics context was lost.'));
      assert.equal(await page.locator('#captureSave').getAttribute('href'), null);
      assert.equal(await page.locator('#capturePreview').getAttribute('src'), null);
    }

    startPhase('rebuild the active native section before any movement can load it');
    await page.evaluate(() => {
      delete document.querySelector('#scene').dataset.aetherwildsOwners;
      window.__mythwroughtContextTest.restoreContext();
    });
    await page.waitForFunction(key => {
      const scene = document.querySelector('#scene'), stats = window.__mythwroughtTest.snapshot();
      const owners = JSON.parse(scene.dataset.aetherwildsOwners ?? '{}');
      return stats.graphics.restoredCount === 1 && !stats.graphics.lost && owners.keys?.includes(key) &&
        Number(scene.dataset.aetherwildsRenderedVertices) > 0;
    }, bodyKey, { timeout: 30000 });
    const rebuilt = await inspectAetherwilds(), recovered = await readGraphics();
    assert.deepEqual(rebuilt.pose, before.pose);
    assert.equal(rebuilt.error, 0);
    assert.ok(rebuilt.owners.keys.includes('sky:-123,-127,0') && rebuilt.owners.loaded >= 1 && recovered.graphics.shaderReady);
    assert.equal(recovered.driver.wakeCount, active.driver.wakeCount + 1);
    if (recorderContextLoss) {
      await page.locator('#captureClose').click();
      assert.ok(await recorder.isEnabled());
    } else {
      assert.ok(await page.locator('#closeHelp').isVisible());
      await page.locator('#closeHelp').click();
    }
    const advanced = await walkAetherwilds(0, 'z', 1, rebuilt.pose.z + 2);
    assert.ok(advanced.pose.onGround && advanced.vertices > 0 && advanced.error === 0);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Gale sanctum');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      bodyKey, before, lost, rebuilt, recovered, advanced, originalSavePreserved: true,
      ...(recorderContextLoss ? { recordingInterruptedAndDiscarded: true } : {}) }, null, 2));
  } else if (aetherwildsGaleSanctum) {
    const original = JSON.parse(await readPortable('aetherwilds-gale-sanctum-native.json'));
    const feedback = message => page.waitForFunction(text => document.querySelector('#status').textContent === text, message);
    const cold = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await feedback('Restored your Aetherwilds position');
    };
    startPhase('inspect the authentic grounded Cloud Gallery anchor to verify the original sanctum edge');
    await cold();
    const started = await inspectAetherwilds();
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.getByRole('button', { name: 'Inspect Cloud Gallery' }).tap();
    await feedback('Gale sanctum opened');
    const verified = await readHarvest();
    assert.equal(verified.revision, 23);
    assert.equal(JSON.parse(verified.state).windReliquary.sanctum, 'gallery-verified');
    assert.deepEqual(verified.receipts.slice(0, 22), crossingFixture.canonical.receipts);

    startPhase('follow the protected dogleg with stock movement around the original gallery pillars');
    const step = (a, b) => [Math.sign(b.x - a.x), Math.sign(b.z - a.z)].join(',');
    const turns = original.route.filter((position, index, route) => index > 0 &&
      (index === route.length - 1 || step(route[index - 1], position) !== step(position, route[index + 1])));
    const traversed = [];
    for (const point of turns) {
      await page.locator('#scene').focus();
      await page.keyboard.down('w');
      try {
        await page.waitForFunction(({ x, z, feet }) => {
          const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
          const dx = x + .5 - pose.x, dz = z + .5 - pose.z;
          if (pose.onGround && Math.hypot(dx, dz) <= .15 && Math.abs(feet - pose.feet) < .02) return true;
          game.setOrientation(Math.atan2(dx, dz), -.1);
          return false;
        }, point, { timeout: 45000 });
      } finally { await page.keyboard.up('w'); }
      const stop = await inspectAetherwilds();
      assert.ok(stop.error === 0 && stop.owners.owners <= 12 && stop.vertices > 0);
      traversed.push(stop.pose);
    }
    assert.equal(await page.locator('#targetInfo').textContent(), 'Gale sanctum');

    startPhase('reopen the same native Gale Sanctum position and retain the gallery verification offline');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), savedPose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, 24);
    assert.deepEqual(canonical.receipts.slice(0, 23), verified.receipts);
    await cold();
    const restored = await inspectAetherwilds();
    assert.ok(Math.hypot(restored.pose.x - savedPose.x, restored.pose.z - savedPose.z) < .01 &&
      Math.abs(restored.pose.feet - savedPose.feet) < .01 && restored.error === 0);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Gale sanctum');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      started, traversed, restored, savedPose, canonical, originalSavePreserved: true }, null, 2));
  } else if (aetherwildsCloudGallery) {
    const original = JSON.parse(await readPortable('aetherwilds-wind-reliquary-native.json'));
    const gallery = JSON.parse(await readPortable('aetherwilds-cloud-gallery-native.json'));
    const feedback = message => page.waitForFunction(text => document.querySelector('#status').textContent === text, message);
    const cold = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await feedback('Restored your Aetherwilds position');
    };

    startPhase('the original trial exit stays closed with two of three bells recorded');
    await cold();
    const cap = gallery.expectedDoors[0][0];
    await walkAetherwilds(Math.PI / 2, 'x', 1, cap - .4);
    await page.keyboard.down('w');
    try {
      await page.evaluate(async () => {
        for (let frame = 0; frame < 16; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
      });
    } finally { await page.keyboard.up('w'); }
    const blocked = await inspectAetherwilds();
    assert.ok(blocked.pose.onGround && blocked.pose.x >= cap - .41 && blocked.pose.x <= cap - .27);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);

    startPhase('finish the original melody and enter the Cloud Gallery through its earned passage');
    const device = original.devices[1];
    await walkAetherwilds(-Math.PI / 2, 'x', -1, device.approach.x + .5);
    await page.evaluate(point => window.__mythwroughtTest.aimAt(...point),
      [device.interaction.x, device.interaction.y, device.interaction.z]);
    await page.getByRole('button', { name: 'Ring middle bell' }).tap();
    await feedback('Wind-bell trial complete');
    const completed = await readHarvest();
    assert.equal(completed.revision, 21);
    assert.deepEqual(completed.receipts.at(-1), windWitness.receipts.at(-1));
    const entered = await walkAetherwilds(Math.PI / 2, 'x', 1, gallery.found.anchor[0] + .5);
    assert.ok(entered.pose.onGround && entered.vertices > 0 && entered.error === 0 && entered.owners.owners <= 12);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Cloud gallery');

    startPhase('save inside the earned gallery and restore its floor offline');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const canonical = await readHarvest(), savedPose = JSON.parse(canonical.state).aetherwildsPosition.pose;
    assert.equal(canonical.revision, 22);
    assert.deepEqual(canonical.receipts.slice(0, 21), completed.receipts);
    await cold();
    const restored = await inspectAetherwilds();
    assert.ok(Math.hypot(restored.pose.x - savedPose.x, restored.pose.z - savedPose.z) < .01 &&
      Math.abs(restored.pose.feet - savedPose.feet) < .01 && restored.error === 0);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Cloud gallery');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      blocked, entered, restored, savedPose, canonical, originalSavePreserved: true }, null, 2));
  } else if (aetherwildsWindTrial) {
    const original = JSON.parse(await readPortable('aetherwilds-wind-reliquary-native.json'));
    const { x, z } = original.gate[0], y = original.plan.anchors[0].y;
    const feedback = message => page.waitForFunction(text => document.querySelector('#status').textContent === text, message);
    const aim = ({ x, y, z }) => page.evaluate(point => window.__mythwroughtTest.aimAt(...point), [x, y, z]);
    const cold = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
    };

    startPhase('refuse an interrupted gate commit and preserve the closed original entry');
    await cold();
    const fixtureStart = await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), [x - 4, y, z]);
    await walkAetherwilds(Math.PI / 2, 'x', 1, x - 1.3);
    await aim(original.gate[1]);
    const gate = page.getByRole('button', { name: 'Open trial gate' });
    await page.evaluate(() => { window.rejectWindTrial = true; });
    await gate.tap();
    await feedback('The Wind Reliquary action could not be recorded. Try again.');
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.evaluate(() => { window.rejectWindTrial = false; });

    startPhase('open the original gate and ring the high bell at its supported mark');
    await gate.tap();
    await feedback('Trial open · High bell · Low bell · Middle bell');
    const opened = await readHarvest();
    assert.equal(opened.revision, 17);
    assert.equal(JSON.parse(opened.state).windReliquary.gate, 'entry-verified');
    assert.deepEqual(opened.receipts.slice(0, 16), crossingFixture.canonical.receipts);
    await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners).refreshed >= 1);
    async function ring(ordinal, name, direction, expected) {
      const { approach, interaction } = original.devices[ordinal];
      const reached = await walkAetherwilds(direction * Math.PI / 2, 'x', direction, approach.x + .5);
      assert.ok(reached.pose.onGround && reached.error === 0 && Math.floor(reached.pose.x) === approach.x);
      await aim(interaction);
      await page.getByRole('button', { name }).tap();
      await feedback(expected);
    }
    await ring(2, 'Ring high bell', 1, 'Wind bells · 1/3');
    await saveWithMenu();
    await feedback('Aetherwilds position saved');
    const savedTrial = await readHarvest();
    assert.equal(savedTrial.revision, 19);

    startPhase('restore the gate and first bell offline, then finish the original melody');
    await cold();
    await feedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), savedTrial);
    await ring(0, 'Ring low bell', -1, 'Wind bells · 2/3');
    await ring(1, 'Ring middle bell', 1, 'Wind-bell trial complete');
    const complete = await readHarvest();
    const result = JSON.parse(complete.state).windReliquary;
    assert.equal(complete.revision, 21);
    assert.equal(result.bells.complete, true);
    assert.equal(result.bells.progress, 3);
    assert.deepEqual(complete.receipts.slice(0, 19), savedTrial.receipts);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      fixtureStart, opened: opened.receipts.at(-1), saved: savedTrial.receipts.at(-1), result,
      receipts: complete.receipts.slice(16), abortedGatePreserved: true, originalTerrainPreserved: true }, null, 2));
  } else if (aetherwildsReliquary) {
    startPhase('walk from the authenticated natural cave onto the original Wind Reliquary floor');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    const original = JSON.parse(await readPortable('aetherwilds-wind-reliquary-native.json'));
    const { x, y, z } = original.plan.route[0];
    const fixtureStart = await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), [x, y, z]);
    const entered = await walkAetherwilds(Math.PI / 2, 'x', 1, x + 3);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Wind Reliquary');
    assert.ok(entered.vertices > 0 && entered.error === 0);

    startPhase('the original closed gate blocks real movement before the trial room');
    const gateX = original.gate[0].x;
    await walkAetherwilds(Math.PI / 2, 'x', 1, gateX - .4);
    await page.keyboard.down('w');
    try {
      // Give physical movement several additional frames after reaching the gate.
      await page.evaluate(async () => {
        for (let frame = 0; frame < 16; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
      });
    } finally { await page.keyboard.up('w'); }
    const blocked = await inspectAetherwilds();
    assert.ok(blocked.pose.x >= gateX - .41 && blocked.pose.x <= gateX - .27 && blocked.pose.onGround);
    assert.ok(blocked.owners.keys.includes('-113,-141,-3') && blocked.owners.owners <= 12 && blocked.error === 0);
    assert.ok(blocked.owners.peakStagedBytes <= 2097152);

    startPhase('return through the same naturally connected entrance');
    const returned = await walkAetherwilds(-Math.PI / 2, 'x', -1, x + .65);
    assert.ok(returned.pose.onGround && Math.abs(returned.pose.feet - y) < .02 && returned.error === 0);
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      fixtureStart, entered, gate: original.gate, blocked, returned, savedGameplayPreserved: true }, null, 2));
  } else if (aetherwildsCave) {

    startPhase('find the original Verdant cave mouth from the final surface approach');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    const route = JSON.parse(await readPortable('aetherwilds-verdant-surface-route.json'));
    const { feet, z } = route.at(-1);
    const approach = route.at(-5);
    const mouthStart = await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point),
      [approach.x, approach.feet, approach.z]);
    const mouth = await walkAetherwilds(Math.PI, 'z', -1, z + 1.5);
    assert.equal(Math.round(mouth.pose.feet), feet);
    assert.equal(mouth.compass, 'N · 000°');
    assert.equal(mouth.error, 0);
    assert.equal(await page.locator('#targetInfo').textContent(), 'Natural cave entrance');

    startPhase('walk the original cave ramp across the surface and depth mesh seam');
    const rampStart = await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), [-1962, 1, z]);
    const down = await walkAetherwilds(Math.PI / 2, 'x', 1, -1940.5);
    assert.ok(down.pose.feet < -6 && !down.pose.creative && down.vertices > 0);
    assert.ok(down.owners.keys.some(key => key.endsWith(',-1')));
    assert.ok(down.owners.owners <= 12 && down.owners.peakStagedBytes <= 2097152);
    assert.equal(down.compass, 'E · 090°');
    assert.ok(down.fog[0] < mouth.fog[0] && down.error === 0);
    await saveWithMenu();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherwilds position saved');
    const savedState = await readHarvest(), savedPose = JSON.parse(savedState.state).aetherwildsPosition.pose;
    assert.equal(savedState.revision, 17);
    assert.deepEqual(savedState.receipts.slice(0, 16), crossingFixture.canonical.receipts);

    startPhase('restore the original underground position offline and walk back up the seam');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Restored your Aetherwilds position');
    const restored = await inspectAetherwilds();
    assert.ok(Math.hypot(restored.pose.x - savedPose.x, restored.pose.z - savedPose.z) < .01 &&
      Math.abs(restored.pose.feet - savedPose.feet) < .01);
    const up = await walkAetherwilds(-Math.PI / 2, 'x', -1, -1961.5);
    assert.ok(up.pose.feet >= .99 && up.vertices > 0 && up.error === 0);
    assert.equal(up.compass, 'W · 270°');
    assert.deepEqual(await readHarvest(), savedState);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      fixtureStarts: { mouthStart, rampStart }, mouth, down, savedPose, restored, up,
      exactColdReplay: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsFirstPair) {
    startPhase('install an unpaired rod from the recorded recipe before requesting the original first pair');
    const approach = async () => {
      await walkApproach({ walkFrom: [122, -26, 138], approach: [122, -26, 144], centered: true });
      await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(123.5, -25.3, 145.5));
    };
    const enter = page.getByRole('button', { name: 'Enter Aetherwilds' });
    await reload(basinSeed, activeGenerator);
    const prior = await readHarvest();
    assert.equal(prior.revision, 12);
    await approach();
    await page.getByRole('button', { name: 'Place Lightning Rod' }).tap();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Placed Lightning Rod');
    await page.waitForFunction(() => Number(document.querySelector('#scene').dataset.aetherwildsRodVertices) === 228);
    const placed = await readHarvest();
    assert.equal(placed.revision, 13);
    assert.equal(JSON.parse(placed.state).firstPair, null);
    assert.equal(await enter.isVisible(), false);

    startPhase('qualify both native rod endpoints and commit the exact original first-pair command');
    await page.getByRole('button', { name: 'Pair Lightning Rod' }).tap();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Paired Lightning Rod');
    const paired = await readHarvest();
    const command = JSON.parse(paired.state).firstPair;
    assert.equal(paired.revision, 14);
    assert.deepEqual(command, { type: 'reserve-first-dimensional-pair', expectedRevision: 13,
      id: 'aw:pair:19:122:-27:146:first-pair', source: crossingFixture.pair.a, counterpart: crossingFixture.pair.b,
      arrival: { dimension: 'aetherwilds_v1', x: -1965, y: 34, z: -2030 } });
    assert.deepEqual(JSON.parse(paired.receipts.at(-1).outcome), command);
    assert.deepEqual(paired.receipts.slice(0, 13), placed.receipts);

    startPhase('cold reopen the original pair and cross through the normal game');
    await reload(basinSeed, activeGenerator);
    await approach();
    assert.deepEqual(await readHarvest(), paired);
    await enter.tap();
    await page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'aetherwilds_v1');
    const entered = await readHarvest();
    assert.equal(entered.revision, 16);
    assert.deepEqual(entered.receipts.slice(0, 14), paired.receipts);
    assert.deepEqual(JSON.parse(entered.state).crossing.player, command.arrival);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      unpairedRevision: placed.revision, pairRevision: paired.revision, originalFirstPair: command,
      crossing: entered.receipts.at(-1), canonical: entered, originalSavePreserved: true,
      exactColdReplay: true }, null, 2));
  } else if (aetherwildsGlider || aetherwildsBarkLantern) {
    startPhase('the authored Meadow Glider moves and renders in the offline native world');
    const cold = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(cold.fromServiceWorker());
    const firstHandle = await page.waitForFunction(() => {
      const raw = document.querySelector('#scene').dataset.aetherwildsWildlife;
      const report = raw && JSON.parse(raw);
      return report && (report.error || report.actors === 1) ? report : null;
    });
    const first = await firstHandle.jsonValue();
    await firstHandle.dispose();
    assert.equal(first.error, null);
    assert.equal(first.draws, 1);
    assert.equal(first.meadowGlider.species, 'aw:meadow-glider');
    assert.deepEqual(first.meadowGlider.originalHome, [-1960.5, 34, -2026.5]);
    assert.equal(first.meadowGlider.clearance, 'clear');
    assert.ok(first.meadowGlider.modelVertices > 0 && first.meadowGlider.modelVertices < 200);
    await page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(point[0], point[1] + .45, point[2]),
      first.meadowGlider.position);
    const flownHandle = await page.waitForFunction(previous => {
      const report = JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife);
      const actor = report.meadowGlider;
      return actor?.motion === 'fly' && report.actors === 1 && actor.clearance === 'clear' &&
        Math.hypot(...actor.position.map((coordinate, axis) => coordinate - previous[axis])) >= .4 ? report : null;
    }, first.meadowGlider.position);
    const flown = await flownHandle.jsonValue();
    await flownHandle.dispose();
    assert.equal(flown.meadowGlider.id, first.meadowGlider.id);
    assert.ok(['forage', 'glide-away'].includes(first.meadowGlider.intent) ||
      ['forage', 'glide-away'].includes(flown.meadowGlider.intent));
    await page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(point[0], point[1] + .45, point[2]),
      flown.meadowGlider.position);
    assert.equal(await page.locator('#scene').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
    let elderwood;
    if (aetherwildsBarkLantern) {
      startPhase('the authentic Bark Lantern moves toward natural Elderwood cover in the same native actor runtime');
      assert.equal(flown.barkLantern, null);
      const home = [-2221.5, 42, -1837.5];
      const fixtureStart = await page.evaluate(home => {
        const game = window.__mythwroughtTest, pose = game.teleportCave(-2219, 42, -1837);
        game.aimAtStagedPoint(home[0], home[1] + 1.1, home[2]);
        return pose;
      }, home);
      const observed = await page.waitForFunction(home => {
        const raw = document.querySelector('#scene').dataset.aetherwildsWildlife;
        const frame = raw && JSON.parse(raw), actor = frame?.barkLantern;
        return frame?.error || frame?.actors === 1 && actor?.intent === 'seek-shelter' &&
          actor.clearance === 'clear' && actor.position[2] >= home[2] + .35 ? frame : null;
      }, home, { timeout: 30000 });
      const frame = await observed.jsonValue();
      await observed.dispose();
      assert.equal(frame.error, null);
      assert.equal(frame.barkLantern.species, 'aw:bark-lantern');
      assert.deepEqual(frame.barkLantern.originalHome, home);
      assert.equal(frame.barkLantern.motion, 'walk');
      assert.equal(frame.barkLantern.modelVertices, 144);
      assert.equal(frame.meadowGlider.id, flown.meadowGlider.id);
      assert.equal(await page.locator('#scene').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
      elderwood = { fixtureStart, frame };
    }
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      first, flown, elderwood, originalGameplayStatePreserved: true }, null, 2));
  } else if (aetherwildsPosition) {
    startPhase('save the actual Aetherwilds position past a streamed boundary');
    const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const sceneReady = () => page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'aetherwilds_v1' &&
      Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices) > 0);
    await sceneReady();
    assert.deepEqual(await readHarvest(), crossingFixture.canonical);
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.08));
    await page.locator('#scene').focus();
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => {
        const moved = window.__mythwroughtTest.m5ObservedPose();
        return moved.onGround && moved.z >= -2011;
      }, undefined, { timeout: 90000 });
    } finally { await page.keyboard.up('w'); }
    await saveWithMenu();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherwilds position saved');
    const state = await readHarvest(), record = JSON.parse(state.state).aetherwildsPosition;
    assert.equal(state.revision, 17);
    assert.ok(record.pose.z >= -2011);
    assert.equal(record.crossingId, JSON.parse(state.state).crossing.lastCrossingId);
    assert.deepEqual(state.receipts.slice(0, 16), crossingFixture.canonical.receipts);
    const savePos = await pose();
    assert.equal(savePos.z, record.pose.z);
    await page.locator('#save').click();
    assert.deepEqual(await readHarvest(), state);

    startPhase('rebuild remote native owners and restore the exact field position offline');
    const cold = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(cold.fromServiceWorker());
    await sceneReady();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Restored your Aetherwilds position');
    const resumed = await pose();
    assert.ok(Math.hypot(resumed.x - savePos.x, resumed.z - savePos.z) < .01 && Math.abs(resumed.feet - savePos.feet) < .01);
    assert.equal(resumed.yaw, savePos.yaw);
    const resident = await page.locator('#scene').evaluate(node => JSON.parse(node.dataset.aetherwildsOwners));
    assert.ok(resident.keys.includes('sky:-123,-126,0') && resident.keys.includes('sky:-123,-127,0'));
    assert.deepEqual(await readHarvest(), state);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      savePos, resumed, record, receipt: state.receipts.at(-1), canonical: state, resident,
      exactColdReplay: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSignedRosebell) {
    const plants = [
      { cell: [205, 39, -1002], pose: [205, 39, -1004], aim: [205.5, 39.38, -1001.5] },
      { cell: [201, 39, -1003], pose: [201, 39, -1005], aim: [201.5, 39.38, -1002.5] },
    ];
    const prior = crossingFixture.canonical, label = 'Rosebell · Gather with Mine';
    const item = 'rosebell-petal', source = 'aetherwilds:renewable-harvest';
    const expectLabel = () => page.waitForFunction(label => document.querySelector('#targetInfo').textContent === label, label);
    const expectAbsent = () => page.waitForFunction(label => document.querySelector('#targetInfo').textContent !== label, label);
    const gather = async ({ pose, aim }) => {
      await page.evaluate(({ pose, aim }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...pose);
        game.aimAtStagedPoint(...aim);
      }, { pose, aim });
      await expectLabel();
      await page.locator('#dig').tap();
      await regionalFeedback('Gathered Rosebell Petal');
      await expectAbsent();
    };
    const reopen = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await regionalFeedback('Restored your Aetherwilds position');
    };
    await page.waitForFunction(() => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.x === 143.5 && pose.z === 126.5 && Math.abs(pose.feet + 26) < .03 && pose.onGround;
    });
    assert.deepEqual(await readHarvest(), prior);
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(144.5, -25.3, 127.5));
    await page.getByRole('button', { name: 'Enter Aetherwilds', exact: true }).tap();
    await aetherwildsSceneReady();
    startPhase('harvest two independent original Rosebells on the second signed seed');
    for (const plant of plants) await gather(plant);
    const harvested = await readHarvest(), records = JSON.parse(harvested.state).rosebellHarvests;
    assert.deepEqual(records.map(({ cell, count }) => ({ cell, count })), plants.map(({ cell }) => ({ cell, count: 1 })));
    assert.equal(JSON.parse(harvested.state).inventory[item], 2);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const savedPosition = await readHarvest();
    startPhase('cold reopen the signed world before either flower has regrown');
    await reopen();
    await expectAbsent();
    assert.deepEqual(await readHarvest(), savedPosition);
    startPhase('reopen after both growth periods and harvest each original flower again');
    await page.clock.setFixedTime(new Date(Math.max(...records.map(row => row.readyAt)) + 1000));
    await reopen();
    for (const plant of plants) await gather(plant);
    const canonical = await readHarvest(), state = JSON.parse(canonical.state);
    assert.equal(canonical.revision, savedPosition.revision + plants.length);
    assert.deepEqual(canonical.receipts.slice(0, prior.revision), prior.receipts);
    assert.deepEqual(state.rosebellHarvests.map(({ cell, count }) => ({ cell, count })),
      plants.map(({ cell }) => ({ cell, count: 2 })));
    assert.equal(state.inventory[item], 4);
    const claims = canonical.receipts.filter(receipt => receipt.request.source === source).map(receipt => receipt.claim);
    assert.equal(new Set(claims).size, 4);
    assert.equal((await inspectAetherwilds()).error, 0);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      plants, records: state.rosebellHarvests, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsSeedPropagation) {
    const { results: sites } = JSON.parse(await readPortable('aetherwilds-seed-propagation-survey.json'));
    const crops = [
      { name: 'Sun Grass', item: 'sun-grass-grain', itemName: 'Sun Grass Grain' },
      { name: 'Cloud Clover', item: 'clover-seed', itemName: 'Clover Seed' },
    ].map((crop, index) => ({ ...sites[index], ...crop }));
    const prior = crossingFixture.canonical;
    const waitLabel = label => page.waitForFunction(text => document.querySelector('#targetInfo').textContent === text, label);
    const target = ({ pose, aim }) => page.evaluate(({ pose, aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...pose);
      game.aimAtStagedPoint(...aim);
    }, { pose, aim });
    const reopen = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await regionalFeedback('Restored your Aetherwilds position');
    };
    await regionalFeedback('Restored your Aetherwilds position');
    startPhase('reject sowing before a natural seed is acquired');
    await target(crops[0].plot);
    await waitLabel(crops[0].name + ' · Needs ' + crops[0].itemName);
    await page.locator('#place').tap();
    await regionalFeedback('Needs ' + crops[0].itemName);
    assert.deepEqual(await readHarvest(), prior);

    for (const crop of crops) {
      startPhase('gather and sow the original ' + crop.name + ' seed');
      await target(crop.original);
      await waitLabel(crop.name + ' · Gather with Mine');
      await page.locator('#dig').tap();
      await regionalFeedback('Gathered ' + crop.itemName);
      await target(crop.plot);
      await waitLabel(crop.name + ' · Sow with Place');
      await page.locator('#place').tap();
      await regionalFeedback('Sowed ' + crop.name);
      await waitLabel(crop.name + ' · Growing');
    }
    const planted = await readHarvest(), state = JSON.parse(planted.state), newest = state.seedPropagation;
    assert.equal(planted.revision, prior.revision + 4);
    assert.equal(newest.length, 2);
    for (const crop of crops) assert.equal(state.inventory[crop.item], 0);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const savedPlanting = await readHarvest();
    startPhase('cold reopen before maturity with both canonical seed debits intact');
    await reopen();
    await waitLabel(crops.at(-1).name + ' · Growing');
    assert.deepEqual(await readHarvest(), savedPlanting);

    startPhase('offline reopen after one game day with both crops ready');
    await page.clock.setFixedTime(new Date(Math.max(...newest.map(crop => crop.readyAt)) + 1000));
    await reopen();
    for (const crop of crops) {
      const aim = crop.original.aim.map((coordinate, index) => coordinate + crop.plot.cell[index] - crop.original.cell[index]);
      await target({ ...crop.plot, aim });
      await waitLabel(crop.name + ' · Reap with Mine');
      await page.locator('#dig').tap();
      await regionalFeedback('Reaped ' + crop.itemName);
    }
    const canonical = await readHarvest(), finalState = JSON.parse(canonical.state);
    assert.equal(canonical.revision, savedPlanting.revision + 2);
    assert.deepEqual(canonical.receipts.slice(0, prior.revision), prior.receipts);
    assert.deepEqual(finalState.seedPropagation, crops.map(crop => ({
      cell: crop.plot.cell, plant: crop.plant, item: crop.item, cycles: 1, readyAt: null,
    })));
    for (const crop of crops) assert.equal(finalState.inventory[crop.item], 1);
    const actions = canonical.receipts.filter(row => row.request.source === 'aetherwilds:seed-propagation')
      .map(row => JSON.parse(row.outcome).action);
    assert.deepEqual(actions, ['plant', 'plant', 'harvest', 'harvest']);
    assert.equal((await inspectAetherwilds()).error, 0);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      crops, planted: newest, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsWillow || aetherwildsRosebell) {
    const scenario = aetherwildsWillow ? {
      label: 'Silver Willow Leaves · Cut with Mine', item: 'silver-willow-cutting', feedback: 'Cut Silver Willow Cutting',
      cell: [-1932, 43, -1914], plant: 'aw:silver-willow-leaves', pose: [-1933, 39, -1917],
      aim: [-1931.5, 43.5, -1913.5], field: 'willowCuttings', source: 'aetherwilds:renewable-cutting',
    } : {
      label: 'Rosebell · Gather with Mine', item: 'rosebell-petal', feedback: 'Gathered Rosebell Petal',
      cell: [-1966, 34, -2026], plant: 'aw:rosebell', pose: [-1965, 34, -2030],
      aim: [-1965.5, 34.67, -2025.5], field: 'rosebellHarvests', source: 'aetherwilds:renewable-harvest',
    };
    const { label, item, cell, plant, field, source } = scenario;
    const prior = crossingFixture.canonical, priorState = JSON.parse(prior.state);
    const priorCount = priorState.inventory[item] ?? 0;
    if (aetherwildsRosebell) assert.deepEqual(priorState.harvestedFlora.find(row => row.plant === plant), { cell, plant, item });
    const hint = page.locator('#targetInfo');
    const waitForLeaf = () => page.waitForFunction(text => document.querySelector('#targetInfo').textContent === text, label);
    const waitForRemoval = () => page.waitForFunction(text => document.querySelector('#targetInfo').textContent !== text, label);
    const harvest = async () => {
      await waitForLeaf();
      await page.locator('#dig').tap();
      await regionalFeedback(scenario.feedback);
      await waitForRemoval();
      return readHarvest();
    };
    const reopen = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await aetherwildsSceneReady();
      await regionalFeedback('Restored your Aetherwilds position');
    };
    await regionalFeedback('Restored your Aetherwilds position');
    startPhase('harvest the original ' + (aetherwildsWillow ? 'Silver Willow' : 'Rosebell') + ' through stock Mine');
    await page.evaluate(({ pose, aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...pose);
      game.aimAtStagedPoint(...aim);
    }, scenario);
    const first = await harvest();
    const stateAfterFirst = JSON.parse(first.state), record = aetherwildsRosebell ? stateAfterFirst[field][0] : stateAfterFirst[field];
    assert.deepEqual(record, { cell, plant, item, count: 1, readyAt: record.readyAt });
    assert.equal(stateAfterFirst.inventory[item], priorCount + 1);
    assert.equal(first.revision, prior.revision + 1);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const savedFirst = await readHarvest();

    startPhase('reopen before regrowth and preserve the harvest and absent source');
    await reopen();
    await waitForRemoval();
    assert.deepEqual(await readHarvest(), savedFirst);
    assert.notEqual(await hint.textContent(), label);

    startPhase('reopen after one world day and harvest the regrown source');
    await page.clock.setFixedTime(new Date(record.readyAt + 1000));
    await reopen();
    const canonical = await harvest();
    assert.equal(canonical.revision, savedFirst.revision + 1);
    const regrown = JSON.parse(canonical.state), latest = aetherwildsRosebell ? regrown[field][0] : regrown[field];
    assert.deepEqual(latest, { cell, plant, item, count: 2, readyAt: latest.readyAt });
    assert.ok(latest.readyAt > record.readyAt);
    assert.equal(regrown.inventory[item], priorCount + 2);
    assert.deepEqual(regrown.harvestedFlora, priorState.harvestedFlora);
    if (aetherwildsRosebell) assert.deepEqual(regrown.willowCuttings, priorState.willowCuttings);
    assert.deepEqual(canonical.receipts.slice(0, savedFirst.revision), savedFirst.receipts);
    const receipts = canonical.receipts.filter(receipt => receipt.request.source === source);
    assert.equal(receipts.length, 2);
    assert.notEqual(receipts[0].claim, receipts[1].claim);
    assert.equal((await inspectAetherwilds()).error, 0);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      firstHarvest: record, secondHarvest: latest, originalInventory: priorCount, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsNaturalMining) {
    const { sites } = JSON.parse(await readPortable('aetherwilds-natural-mining-survey.json'));
    const items = ['dreamwood-log', 'verdant-stone', 'elder-bark', 'fungal-stone', 'mire-mineral', 'prism-mineral', 'sun-stone'];
    const expected = sites.map(({ cell, material, family }, index) => ({ cell, material, resource: family, item: items[index] }));
    const title = name => name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join(' ');
    const collected = [];
    await regionalFeedback('Restored your Aetherwilds position');
    for (const [index, record] of expected.entries()) {
      const label = title(record.item);
      startPhase('mine the original natural ' + label);
      await page.evaluate(({ pose, cell }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...pose);
        game.aimAtStagedPoint(...cell.map(coordinate => coordinate + .5));
      }, sites[index]);
      await page.waitForFunction(text => document.querySelector('#targetInfo').textContent === text, label + ' · Mine');
      const before = await inspectAetherwilds();
      await page.locator('#dig').tap();
      await regionalFeedback('Mined ' + label);
      await page.waitForFunction(count => JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners).refreshed > count,
        before.owners.refreshed);
      const after = await inspectAetherwilds();
      assert.ok(after.pose.onGround && after.owners.owners <= 12);
      assert.equal(after.error, 0);
      assert.notEqual(await page.locator('#targetInfo').textContent(), label + ' · Mine');
      collected.push({ label, owners: after.owners.owners, refreshes: after.owners.refreshed - before.owners.refreshed });
    }
    const mined = await readHarvest(), prior = crossingFixture.canonical;
    const state = JSON.parse(mined.state);
    assert.deepEqual(state.minedResources, expected);
    assert.deepEqual(state.harvestedFlora, JSON.parse(prior.state).harvestedFlora);
    assert.equal(mined.revision, prior.revision + expected.length);
    assert.deepEqual(mined.receipts.slice(0, prior.revision), prior.receipts);
    assert.deepEqual(mined.receipts.slice(prior.revision).map(receipt => {
      assert.equal(receipt.request.source, 'aetherwilds:natural-mining');
      return JSON.parse(receipt.outcome);
    }), expected.map(row => ({ ...row, quantity: 1 })));
    for (const { item } of expected) assert.equal(state.inventory[item], 1);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    assert.equal(canonical.revision, mined.revision + 1);
    startPhase('cold reopen offline with all seven items and physical removals');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    assert.notEqual(await page.locator('#targetInfo').textContent(), 'Sun Stone · Mine');
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      collected, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsLilyHarvest) {
    const hint = page.locator('#targetInfo');
    const expected = { cell: [-1865, 41, -2041], plant: 'aw:lantern-lily-bloom', item: 'lantern-lily-pollen' };
    const label = 'Lantern Lily Bloom · Gather with Mine';
    await regionalFeedback('Restored your Aetherwilds position');
    startPhase('collect pollen from an original solid Lantern Lily bloom through stock Mine');
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-1867, 38, -2043);
      game.aimAtStagedPoint(-1864.5, 41.5, -2040.5);
    });
    await page.waitForFunction(text => document.querySelector('#targetInfo').textContent === text, label);
    const before = await inspectAetherwilds();
    await page.locator('#dig').tap();
    await regionalFeedback('Gathered Lantern Lily Pollen');
    await page.waitForFunction(count => JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners).refreshed > count,
      before.owners.refreshed);
    const after = await inspectAetherwilds();
    const harvested = await readHarvest();
    assert.equal(harvested.revision, crossingFixture.canonical.revision + 1);
    assert.deepEqual(JSON.parse(harvested.state).harvestedFlora.at(-1), expected);
    assert.equal(JSON.parse(harvested.state).inventory[expected.item], 1);
    assert.deepEqual(JSON.parse(harvested.receipts.at(-1).outcome), { ...expected, quantity: 1 });
    assert.ok(after.pose.onGround && after.owners.owners <= 12);
    assert.equal(after.error, 0);
    assert.notEqual(await hint.textContent(), label);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const canonical = await readHarvest();
    assert.equal(canonical.revision, harvested.revision + 1);
    assert.deepEqual(canonical.receipts.slice(0, crossingFixture.canonical.revision), crossingFixture.canonical.receipts);
    startPhase('cold reopen offline with the pollen and the harvested bloom absent');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    assert.notEqual(await hint.textContent(), label);
    assert.deepEqual(await readHarvest(), canonical);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      expected, before, after, canonical, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsHarvest) {
    startPhase('gather a naturally generated original Rosebell through stock Mine');
    const hint = page.locator('#targetInfo');
    const aimRosebell = () => page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(-1965.5, 34.67, -2025.5));
    const waitAetherwilds = () => page.waitForFunction(() =>
      document.querySelector('#scene').dataset.activeDimension === 'aetherwilds_v1' &&
      Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices) > 0);
    const readStream = () => page.locator('#scene').evaluate(scene => ({ count: Number(scene.dataset.aetherwildsRenderedVertices),
      ...JSON.parse(scene.dataset.aetherwildsOwners) }));
    await reload(basinSeed, activeGenerator);
    await walkApproach({ walkFrom: [122, -26, 138], approach: [122, -26, 144], centered: true });
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(123.5, -25.3, 145.5));
    await page.getByRole('button', { name: 'Enter Aetherwilds' }).tap();
    await waitAetherwilds();
    await aimRosebell();
    await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Rosebell · Gather with Mine');
    const before = await readStream();
    await page.locator('#dig').tap();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Gathered Rosebell Petal');
    await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners).refreshed === 1);
    const after = await readStream();
    assert.equal(after.owners, before.owners);
    assert.ok(after.count < before.count);
    const state = await readHarvest();
    const expected = { cell: [-1966, 34, -2026], plant: 'aw:rosebell', item: 'rosebell-petal' };
    const [rosebell] = JSON.parse(state.state).rosebellHarvests;
    assert.deepEqual(rosebell, { ...expected, count: 1, readyAt: rosebell.readyAt });
    assert.equal(JSON.parse(state.state).inventory['rosebell-petal'], 1);
    assert.deepEqual(JSON.parse(state.receipts.at(-1).outcome), { ...expected, quantity: 1, readyAt: rosebell.readyAt });
    assert.equal(state.revision, 16);
    await aimRosebell();
    assert.doesNotMatch(await hint.textContent(), /Rosebell/);
    await page.locator('#dig').tap();
    assert.deepEqual(await readHarvest(), state);

    startPhase('cold offline restore retains the harvested cell, the petal and the original owners');
    const cold = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(cold.fromServiceWorker());
    await waitAetherwilds();
    await aimRosebell();
    assert.doesNotMatch(await hint.textContent(), /Rosebell/);
    const reopened = await readStream();
    assert.equal(reopened.count, after.count);
    assert.equal(reopened.refreshed, 0);
    assert.deepEqual(await readHarvest(), state);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      receipt: state.receipts.at(-1), canonical: state, before, after, reopened,
      exactColdReplay: true, mainSavePreserved: true }, null, 2));
  } else if (aetherwildsStream) {
    startPhase('walk past the original Aetherwilds arrival meshes with native streaming');
    const getPose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const getStream = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsOwners));
    const waitDimension = name => page.waitForFunction(dimension =>
      document.querySelector('#scene').dataset.activeDimension === dimension, name);
    const turn = yaw => page.evaluate(angle => window.__mythwroughtTest.setOrientation(angle, -.08), yaw);
    const glide = async target => {
      await page.locator('#scene').focus();
      await page.keyboard.down('w');
      try {
        await page.waitForFunction(({ direction, z }) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && direction * (pose.z - z) >= 0;
        }, target, { timeout: 90000 });
      } finally { await page.keyboard.up('w'); }
      return getPose();
    };
    await reload(basinSeed, activeGenerator);
    await walkApproach({ walkFrom: [122, -26, 138], approach: [122, -26, 144], centered: true });
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(123.5, -25.3, 145.5));
    await page.getByRole('button', { name: 'Enter Aetherwilds' }).tap();
    await waitDimension('aetherwilds_v1');
    await page.waitForFunction(() => Boolean(document.querySelector('#scene').dataset.aetherwildsOwners));
    const initial = await getStream();
    assert.equal(initial.owners, 4);
    await turn(0);
    const outward = await glide({ direction: 1, z: -1996 });
    const expanded = await getStream();
    assert.ok(outward.z >= -1996 && expanded.loaded >= 2);
    assert.ok(expanded.keys.includes('sky:-123,-125,0') && expanded.keys.includes('sky:-123,-127,0'));
    assert.ok(expanded.nonempty <= 8 && expanded.bytes <= 7077888 && expanded.peakStagedBytes <= 2097152);

    startPhase('walk back to the pinned return rod through the streamed terrain');
    await turn(Math.PI);
    const home = await glide({ direction: -1, z: -2028.5 });
    const revisited = await getStream();
    assert.ok(home.onGround && home.z <= -2028.5);
    assert.ok(revisited.keys.includes('sky:-123,-127,0'));
    await page.getByRole('button', { name: 'Return through the rod' }).tap();
    await waitDimension('main');
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      initial, outward, expanded, home, revisited, mainSavePreserved: true, returnedThroughRod: true }, null, 2));
  } else if (aetherwildsCrossing) {
    const startPose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const readCrossing = () => page.evaluate(async ({ scope, prefix, key }) => {
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(prefix + GAMEPLAY_DB);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result, transaction = database.transaction(GAMEPLAY_STORE);
          const raw = transaction.objectStore(GAMEPLAY_STORE).get(key);
          transaction.oncomplete = () => { database.close(); resolve(JSON.parse(raw.result)); };
          transaction.onabort = () => { database.close(); reject(transaction.error); };
        };
      });
    }, { scope, prefix: V8_STORAGE_PREFIX, key: crossingFixture.canonical.scope });
    const waitDimension = dimension => page.waitForFunction(dimension =>
      document.querySelector('#scene').dataset.activeDimension === dimension, dimension);
    const expectStatus = text => page.waitForFunction(text => document.querySelector('#status').textContent === text, text);
    const aimAnchor = () => page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(123.5, -25.3, 145.5));
    const enter = page.getByRole('button', { name: 'Enter Aetherwilds' });
    const returns = page.getByRole('button', { name: 'Return through the rod' });

    startPhase('interrupt the crossing commit after its durable main-world reservation');
    await reload(basinSeed, activeGenerator);
    assert.equal(await enter.isVisible(), false);
    await walkApproach({ walkFrom: [122, -26, 138], approach: [122, -26, 144], centered: true });
    await aimAnchor();
    await page.evaluate(() => { window.rejectAetherwildsCrossing = true; });
    await enter.tap();
    await expectStatus('Crossing interrupted. The last verified landing is preserved.');
    const pending = await readCrossing();
    assert.equal(pending.revision, 14);
    assert.equal(JSON.parse(pending.state).crossing.pending.source.dimension, 'main');
    assert.equal(Math.floor((await startPose()).z), 144);

    startPhase('recover the original main ward and enter the actual authored landing');
    await reload(basinSeed, activeGenerator);
    await waitDimension('main');
    const cancelled = await readCrossing();
    assert.equal(cancelled.revision, 15);
    assert.equal(JSON.parse(cancelled.state).crossing.pending, null);
    await aimAnchor();
    await enter.tap();
    await waitDimension('aetherwilds_v1');
    await page.waitForFunction(() => Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices) === 48960);
    let arrived = await startPose();
    assert.ok(Math.abs(arrived.x + 1964.5) < .01 && Math.abs(arrived.z + 2029.5) < .01 && arrived.onGround);
    await page.locator('#miniMapButton').tap();
    assert.equal(await page.locator('#explorationOverlay').isVisible(), false);
    const entered = await readCrossing();
    assert.equal(entered.revision, 17);
    assert.deepEqual(JSON.parse(entered.state).crossing.player, { dimension: 'aetherwilds_v1', x: -1965, y: 34, z: -2030 });

    startPhase('walk with normal controls, cold boot in Aetherwilds, and return through the authored rod');
    await page.locator('#scene').focus();
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(from => {
        const now = window.__mythwroughtTest.m5ObservedPose();
        return now.onGround && Math.hypot(now.x - from.x, now.z - from.z) > 1.25;
      }, arrived);
    } finally { await page.keyboard.up('w'); }
    const walked = await startPose();
    const cold = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(cold.fromServiceWorker());
    await waitDimension('aetherwilds_v1');
    await page.waitForFunction(() => Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices) === 48960);
    assert.deepEqual(await readCrossing(), entered);
    await returns.tap();
    await waitDimension('main');
    const returned = await readCrossing();
    assert.equal(returned.revision, 19);
    assert.deepEqual(JSON.parse(returned.state).crossing.player, { dimension: 'main', x: 122, y: -26, z: 144 });
    assert.deepEqual(returned.receipts.slice(0, 13), crossingFixture.canonical.receipts);
    const back = await startPose();
    assert.ok(Math.abs(back.x - 122.5) < .01 && Math.abs(back.z - 144.5) < .01);
    assert.deepEqual(await saved(basinSeed), crossingFixture.worldBytes);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      pending: pending.receipts.at(-1), aborted: cancelled.receipts.at(-1),
      arrived, walked, back, returned: returned.receipts.at(-1), canonical: returned, exactColdReplay: true }, null, 2));
  } else if (aetherwildsSecondSigned || alphaExpeditionCrossing) {
    const [gatewayX, gatewayY, gatewayZ] = alphaExpeditionCrossing ? [122, -27, 146] : [143, -27, 128];
    const offset = ([x, y, z]) => [gatewayX + x, gatewayY + y, gatewayZ + z];
    const site = ['aw:gateway:v2', basinSeed, gatewayX, gatewayY, gatewayZ].join(':');
    const pedestal = offset([0, 3, 0]);
    const walkFrom = [122, -26, 138];
    const landing = alphaExpeditionCrossing ? [-1964.5, 34, -2029.5] : [204.5, 39, -992.5];
    const [arrivalX, arrivalFeet, arrivalZ] = landing;
    const aimPoint = point => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), point);
    const aimPedestal = () => page.evaluate(point => window.__mythwroughtTest.aimAt(...point), pedestal);
    const tap = name => page.getByRole('button', { name, exact: true }).tap();
    async function approachPedestal() {
      if (alphaExpeditionCrossing) {
        await walkApproach({ walkFrom, approach: [122, -26, 142], centered: true });
        await aimPedestal();
        return;
      }
      const witness = JSON.parse(await readPortable('aetherwilds-second-signed-gateway-route.json'));
      const [x, feet, z] = witness.last;
      // Stock speed walks beyond the route witness's controlled-speed stop.
      await walkApproach({ walkFrom: witness.route.at(-4), approach: [x, feet, z + 1] });
      await page.evaluate(() => window.__mythwroughtTest.setOrientation(Math.PI, 0));
      await page.keyboard.down('w');
      try {
        await page.waitForFunction(() => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.z <= 126.9;
        });
      } finally { await page.keyboard.up('w'); }
      await aimPedestal();
    }
    const before = await saved(basinSeed);
    const beforePayload = JSON.parse(expandTerrainStorage(before[0]));
    const readConstruction = () => page.evaluate(async ({ scope, seed }) => {
      const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
        import(scope + 'src/civilization/placement-save-repair.mjs'),
        import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      ]);
      const { manual14, pack3, pack5, pack2 } = readVillagePlacementSave(mountainV8Storage(localStorage), seed,
        { includePack3: true });
      return { manual14, pack3, pack5, pack2 };
    }, { scope, seed: basinSeed });
    const priorConstruction = alphaExpeditionCrossing ? await readConstruction() : null;
    let dungeon = null, dungeonBytes = null;
    if (aetherwildsConclave) {
      startPhase('walk into Shattered Conclave on the Aetherwilds world profile');
      const entrance = JSON.parse(await readPortable('forgotten-depths-v43-shattered-conclave-native.json'));
      const source = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
      assert.equal(entrance.generator, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR);
      assert.equal(source.graph, entrance.graph);
      assert.deepEqual(source.socket, entrance.socket);
      await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision === 0,
        undefined, { timeout: 25000 });
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), entrance.stations[0]);
      const poses = [];
      for (const station of entrance.stations.slice(1,-1)) poses.push(await walkTo(station));
      await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision === 1,
        undefined, { timeout: 25000 });
      dungeonBytes = await readWorldGameplayBytes();
      const record = JSON.parse(dungeonBytes);
      assert.deepEqual(JSON.parse(record.state).discovered, ['r0.0']);
      assert.deepEqual(await saved(basinSeed), before);
      dungeon = { source, poses, receipt: record.receipts[0] };
    }
    startPhase('walk to the signed doorway and claim its original Aetherheart');
    await approachPedestal();
    await tap('Claim Aetherheart');
    await regionalFeedback('Collected Aetherheart');
    const claimed = await readHarvest();
    assert.equal(claimed.revision, 1);
    assert.equal(claimed.receipts[0].claim, site);
    assert.deepEqual(JSON.parse(claimed.state).inventory, { aetherheart: 1 });
    assert.deepEqual(await saved(basinSeed), before);

    startPhase('mine the five original recipe blocks on the signed seed');
    const ore = [
      { material: 'Veil Metal', cell: [-2, 7, -3], from: [-2, 1, -3] },
      { material: 'Veil Metal', cell: [2, 7, -3], from: [2, 1, -3] },
      { material: 'Luminal Stone', cell: [-4, 1, -1], from: [-3, 1, 0] },
      { material: 'Luminal Stone', cell: [-4, 1, 0], from: [-2, 1, 0] },
      { material: 'Veil Metal', cell: [-2, 7, 3], from: [-2, 1, 3] },
    ].map(({ material, cell, from }) => ({ material, cell: offset(cell), from: offset(from) }));
    const oreTimings = [];
    for (const { material, cell, from } of ore) {
      await aim(cell, 'targetBlock', cell, from);
      const started = performance.now();
      await page.locator('#dig').tap();
      await page.waitForFunction(({ label, cell }) => document.querySelector('#status').textContent === label &&
        window.__mythwroughtTest.block(...cell) === 0, { label: 'Collected ' + material, cell }, { timeout: oreTimeout });
      oreTimings.push({ cell, elapsedMs: Math.round(performance.now() - started) });
    }
    const mined = await readHarvest();
    assert.deepEqual(JSON.parse(mined.state).inventory, { aetherheart: 1, 'veil-metal': 3, 'luminal-stone': 2 });
    const surfaceBytes = await saved(basinSeed);
    const minedEdits = ore.map(({ cell }) => [...cell, 0]);
    const expectedEdits = [...beforePayload.edits, ...minedEdits]
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    assert.deepEqual(JSON.parse(expandTerrainStorage(surfaceBytes[0])), { ...beforePayload, edits: expectedEdits });
    assert.equal(surfaceBytes[1], before[1]);

    startPhase('craft and pair the original Lightning Rod');
    await approachPedestal();
    await tap('Craft Lightning Rod');
    await regionalFeedback('Crafted Lightning Rod');
    if (alphaExpeditionCrossing) await walkApproach({ walkFrom, approach: [122, -26, 144], centered: true });
    await aimPoint(offset([1.5, 1.7, -.5]));
    await tap('Place Lightning Rod');
    await regionalFeedback('Placed Lightning Rod');
    await tap('Pair Lightning Rod');
    await regionalFeedback('Paired Lightning Rod');
    await tap('Enter Aetherwilds');
    await aetherwildsSceneReady();
    const arrived = await inspectAetherwilds();
    assert.deepEqual([arrived.pose.x, arrived.pose.z], [arrivalX, arrivalZ]);
    assert.ok(Math.abs(arrived.pose.feet - arrivalFeet) < .03 && arrived.pose.onGround);
    assert.equal(arrived.owners.owners, 4);
    assert.equal(arrived.error, 0);
    await saveWithMenu();
    await regionalFeedback('Aetherwilds position saved');
    const savedPosition = await readHarvest();

    startPhase('cold reopen the signed landing and return through the original rod');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await aetherwildsSceneReady();
    await regionalFeedback('Restored your Aetherwilds position');
    assert.deepEqual(await readHarvest(), savedPosition);
    await aimPoint([arrivalX + 1, arrivalFeet + .72, arrivalZ]);
    await tap('Return through the rod');
    await page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'main');
    const canonical = await readHarvest();
    if (dungeon) {
      await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision === 1,
        undefined, { timeout: 25000 });
      assert.equal(await readWorldGameplayBytes(), dungeonBytes);
      assert.deepEqual(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource()), dungeon.source);
    }
    assert.deepEqual(JSON.parse(canonical.state).crossing.player,
      { dimension: 'main', x: gatewayX, y: gatewayY + 1, z: gatewayZ - 2 });
    assert.deepEqual(canonical.receipts.slice(0, savedPosition.revision), savedPosition.receipts);
    assert.deepEqual(await saved(basinSeed), surfaceBytes);
    if (alphaExpeditionCrossing) assert.deepEqual(await readConstruction(), priorConstruction);
    if (alphaConclaveCrossing) {
      const gallery = [-116, -175, 360];
      assert.equal(await readCell(gallery), 0);
      assert.equal(await readCell([gallery[0], gallery[1] - 1, gallery[2]]), 8);
      assert.equal(JSON.parse(canonical.scope)[2], activeGenerator);
      assert.equal(JSON.parse(JSON.parse(dungeonBytes).scope)[1], activeGenerator);
    }
    for (const [seed, old] of originals) assert.deepEqual(await saved(seed), old);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      site, arrived, canonical, returnedThroughRod: true,
      ...(alphaExpeditionCrossing ? { generator: activeGenerator, freshStockPreviewSeed: basinSeed,
        historicalProfilesRetained: true, originalConstructionPreserved: true, minedEdits, oreTimings,
        mainSaveSha256: createHash('sha256').update(JSON.stringify(surfaceBytes)).digest('hex'),
        priorTerrainEdits: beforePayload.edits.length } : { surfaceBytes }),
      ...(alphaConclaveCrossing ? { generator: activeGenerator, nativeGalleryRetained: true, independentProfileScopes: true } : {}),
      ...(dungeon ? { dungeon, exactDungeonRecovery: true } : {}) }, null, 2));
  } else if (aetherwildsArrival) {
    startPhase('native Aetherwilds landing collision and installed offline WebGL render');
    const origin = await saved(basinSeed);
    const terrain = createAetherwildsArrival(19);
    const expected = { dimension: 'aetherwilds_v1', x: -1964.5, feet: 34, z: -2029.5,
      rod: { dimension: 'aetherwilds_v1', x: -1964, y: 34, z: -2030 } };
    assert.deepEqual(terrain.arrival, expected);
    const x = Math.floor(expected.x), z = Math.floor(expected.z), feet = expected.feet;
    const route = [[0, 0], [-1, 0], [-2, 0], [-2, -1], [-2, -2], [-1, -2], [0, -2], [1, -2],
      [2, -2], [2, -1], [2, 0], [2, 1], [1, 1], [0, 1], [0, 0]]
      .map(([dx, dz]) => ({ x: x + dx, z: z + dz, feet }));
    const outbound = traverseRetainedDescent(terrain.world, route);
    const inbound = traverseRetainedDescent(terrain.world, route.toReversed());
    assert.ok(outbound.ok && inbound.ok && outbound.reached === route.length && inbound.reached === route.length);
    const sample = [];
    for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) for (let dy = -2; dy <= 5; dy++) {
      const point = [x + dx, feet + dy, z + dz];
      const visual = terrain.material(terrain.getVisual(...point));
      if (visual?.solid === false && !sample.some(entry => entry.symbol === visual.id)) {
        assert.equal(terrain.world.get(...point), 0);
        sample.push({ symbol: visual.id, point, boxes: visual.boxes.length });
      }
    }
    assert.ok(sample.length >= 4);
    await reload(basinSeed, activeGenerator);
    const gpu = await page.evaluate(() => window.__mythwroughtTest.verifyAetherwildsArrival());
    assert.deepEqual(gpu.arrival, expected);
    assert.equal(gpu.frame.error, 0);
    assert.equal(gpu.budget.owners, 4);
    assert.ok(gpu.budget.staged <= 2097152 && gpu.budget.bytes <= 7077888);
    assert.equal(gpu.frame.vertices * 36, gpu.budget.bytes);
    assert.deepEqual(await saved(basinSeed), origin);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      gpu, route, outbound, inbound, originalPassableFlora: sample, originalSavePreserved: true }, null, 2));
  } else if (aetherwildsRelic) {
    const original = await saved(basinSeed);
    const walkFrom = [122, -26, 138], approach = [122, -26, 142], pedestal = [122, -24, 146];
    const site = 'aw:gateway:v2:19:122:-27:146';
    const button = page.locator('.world-context-actions button')
      .filter({ hasText: /^(Claim Aetherheart|Inspect pedestal)$/ });
    const position = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const aimPedestal = point => page.evaluate(point => window.__mythwroughtTest.aimAt(...point), point);
    const readAggregate = () => page.evaluate(async ({ scope, prefix, generator }) => {
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(prefix + GAMEPLAY_DB);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction(GAMEPLAY_STORE);
          const row = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:19', 'private-aetherwilds', generator]));
          transaction.oncomplete = () => { db.close(); resolve(JSON.parse(row.result)); };
          transaction.onabort = () => { db.close(); reject(transaction.error); };
        };
      });
    }, { scope, prefix: V8_STORAGE_PREFIX, generator: activeGenerator });
    if (aetherwildsOre) {
      startPhase('load the published v99 Aetherheart receipt with the new ore owner');
      const prior = JSON.parse(await readPortable('aetherwilds-v43-relic-claim-browser.json'));
      await page.evaluate(async ({ scope, prefix, generator, prior }) => {
        const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
        return new Promise((resolve, reject) => {
          const request = indexedDB.open(prefix + GAMEPLAY_DB, 1);
          request.onupgradeneeded = () => request.result.createObjectStore(GAMEPLAY_STORE);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const db = request.result, transaction = db.transaction(GAMEPLAY_STORE, 'readwrite', { durability: 'strict' });
            const key = JSON.stringify(['world:19', 'private-aetherwilds', generator]);
            transaction.objectStore(GAMEPLAY_STORE).add(JSON.stringify({ version: 1, scope: key,
              revision: 1, state: JSON.stringify({ claimedSite: prior.site, inventory: prior.inventory }),
              receipts: [prior.receipt] }), key);
            transaction.oncomplete = () => { db.close(); resolve(); };
            transaction.onabort = () => { db.close(); reject(transaction.error); };
          };
        });
      }, { scope, prefix: V8_STORAGE_PREFIX, generator: activeGenerator, prior });
      assert.deepEqual((await readAggregate()).receipts, [prior.receipt]);

      const cells = [
        { material: 'Veil Metal', cell: [120, -20, 143], from: [120, -26, 143] },
        { material: 'Veil Metal', cell: [124, -20, 143], from: [124, -26, 143] },
        { material: 'Luminal Stone', cell: [118, -26, 145], from: [119, -26, 146] },
        { material: 'Luminal Stone', cell: [118, -26, 146], from: [120, -26, 146] },
        { material: 'Veil Metal', cell: [120, -20, 149], from: [120, -26, 149] },
      ];
      if (aetherwildsRod) {
        await walkApproach({ walkFrom, approach, centered: true });
        await aimPedestal(pedestal);
        await page.getByRole('button', { name: 'Inspect pedestal' }).waitFor();
        assert.equal(await page.getByRole('button', { name: 'Craft Lightning Rod' }).isVisible(), false);
        assert.equal((await readAggregate()).revision, 1);
      }
      startPhase('interrupt the first ore credit after the stock Mine save');
      await reload(basinSeed, activeGenerator);
      await page.evaluate(() => { window.rejectGatewayOreCredit = true; });
      const first = cells[0];
      await aim(first.cell, 'targetBlock', first.cell, first.from);
      await page.locator('#dig').tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Gateway ore was not collected. Try again.');
      assert.equal(await readCell(first.cell), 0);
      const interrupted = await readAggregate();
      assert.equal(interrupted.revision, 2);
      assert.deepEqual(JSON.parse(interrupted.state).ore.pending.cell, first.cell);
      assert.deepEqual(JSON.parse(interrupted.state).inventory, prior.inventory);
      assert.deepEqual(JSON.parse((await saved(basinSeed))[0]).edits, [[...first.cell, 0]]);

      startPhase('recover the exact ore credit on a cold boot away from the gateway');
      await reload(basinSeed, activeGenerator);
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Recovered gateway ore');
      const recovered = await readAggregate();
      assert.equal(recovered.revision, 3);
      assert.deepEqual(JSON.parse(recovered.state).inventory, { aetherheart: 1, 'veil-metal': 1 });
      assert.equal(JSON.parse(recovered.state).ore.pending, null);
      startPhase('mine the remaining four original recipe materials with the stock touch control');
      for (const { material, cell, from } of cells.slice(1)) {
        await aim(cell, 'targetBlock', cell, from);
        await page.locator('#dig').tap();
        await page.waitForFunction(({ text, cell }) => document.querySelector('#status').textContent === text &&
          window.__mythwroughtTest.block(...cell) === 0, { text: 'Collected ' + material, cell });
        assert.equal(await readCell(cell), 0);
      }
      const final = await readAggregate(), savedOre = await saved(basinSeed);
      assert.equal(final.revision, 11);
      assert.equal(JSON.parse(final.state).ore.pending, null);
      assert.deepEqual(JSON.parse(final.state).inventory, { aetherheart: 1, 'veil-metal': 3, 'luminal-stone': 2 });
      assert.deepEqual(final.receipts[0], prior.receipt);
      assert.deepEqual(JSON.parse(savedOre[0]).edits, cells.map(({ cell }) => [...cell, 0])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]));
      assert.equal(savedOre[1], original[1]);
      if (aetherwildsRod) {
        startPhase('craft the exact Lightning Rod recipe at the original pedestal');
        await walkApproach({ walkFrom, approach, centered: true });
        await aimPedestal(pedestal);
        const craft = page.getByRole('button', { name: 'Craft Lightning Rod' });
        await craft.waitFor();
        await page.evaluate(() => { window.rejectGatewayRod = true; });
        await craft.tap();
        await page.waitForFunction(() => document.querySelector('#status').textContent === 'The Lightning Rod could not be crafted. Try again.');
        assert.deepEqual(await readAggregate(), final);

        await page.evaluate(() => { window.rejectGatewayRod = false; });
        await craft.tap();
        await page.waitForFunction(() => document.querySelector('#status').textContent === 'Crafted Lightning Rod');
        const crafted = await readAggregate();
        assert.equal(crafted.revision, 12);
        assert.deepEqual(crafted.receipts.slice(0, -1), final.receipts);
        assert.deepEqual(JSON.parse(crafted.state).inventory, {
          aetherheart: 0, 'veil-metal': 0, 'luminal-stone': 0, 'aetherwilds-lightning-rod': 1,
        });
        assert.deepEqual(JSON.parse(crafted.receipts.at(-1).outcome), {
          inputs: [{ item: 'aetherheart', quantity: 1 }, { item: 'veil-metal', quantity: 3 }, { item: 'luminal-stone', quantity: 2 }],
          output: { item: 'aetherwilds-lightning-rod', quantity: 1 },
        });
        await reload(basinSeed, activeGenerator);
        await walkApproach({ walkFrom, approach, centered: true });
        await aimPedestal(pedestal);
        await page.getByRole('button', { name: 'Inspect Lightning Rod' }).tap();
        await page.waitForFunction(() => document.querySelector('#status').textContent === 'Lightning Rod already crafted');
        assert.deepEqual(await readAggregate(), crafted);
        assert.deepEqual(await saved(basinSeed), savedOre);
        assert.deepEqual(errors, []);
        if (aetherwildsPair) {
          startPhase('place and pair the crafted Lightning Rod at its native anchor');
          const pair = { id: 'aw:pair:19:122:-27:146', a: { dimension: 'main', x: 123, y: -26, z: 145 },
            b: { dimension: 'aetherwilds_v1', x: -1964, y: 34, z: -2030 } };
          const rodApproach = [122, -26, 144];
          const aimAnchor = () => page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(123.5, -25.3, 145.5));
          const visibleRod = () => page.waitForFunction(() => Number(document.querySelector('#scene').dataset.aetherwildsRodVertices) === 228);
          await walkApproach({ walkFrom, approach: rodApproach, centered: true });
          await aimAnchor();
          const place = page.getByRole('button', { name: 'Place Lightning Rod' });
          await place.waitFor();
          assert.ok((await place.boundingBox()).height >= 44);
          const stance = await position();
          await place.tap();
          await page.waitForFunction(() => document.querySelector('#status').textContent === 'Placed Lightning Rod');
          await visibleRod();
          const unpaired = await readAggregate();
          assert.equal(unpaired.revision, 13);
          assert.equal(JSON.parse(unpaired.state).firstPair, null);
          await page.getByRole('button', { name: 'Pair Lightning Rod' }).tap();
          await page.waitForFunction(() => document.querySelector('#status').textContent === 'Paired Lightning Rod');
          const installed = await readAggregate();
          assert.equal(installed.revision, 14);
          assert.deepEqual(installed.receipts.slice(0, 12), crafted.receipts);
          assert.deepEqual(JSON.parse(installed.state).rodInstallation, pair);
          assert.equal(JSON.parse(installed.state).inventory['aetherwilds-lightning-rod'], 0);
          assert.deepEqual(JSON.parse(installed.receipts[12].outcome), { installed: pair });

          startPhase('reopen the visible native rod and protect its original footing offline');
          await reload(basinSeed, activeGenerator);
          await walkApproach({ walkFrom, approach: rodApproach, centered: true });
          await aimAnchor();
          await visibleRod();
          await page.getByRole('button', { name: 'Inspect placed Lightning Rod' }).tap();
          await page.waitForFunction(() => document.querySelector('#status').textContent === 'Lightning Rod is paired');
          const foot = [123, -27, 145];
          await aim(foot, 'targetBlock', foot, null);
          await page.locator('#dig').tap();
          await page.waitForFunction(() => document.querySelector('#status').textContent === 'The paired Lightning Rod needs its footing and clear space.');
          assert.equal(await readCell(foot), 600);
          assert.deepEqual(await readAggregate(), installed);
          assert.deepEqual(await saved(basinSeed), savedOre);
          assert.deepEqual(errors, []);
          console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
            pair, stance, durableRevision: installed.revision, preservedRecipe: crafted.receipts.at(-1),
            canonical: installed, worldBytes: savedOre, rodVertices: 228, footing: [...foot, 600], exactColdReplay: true }, null, 2));
        } else {
          console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
            site, firstOreRecovery: recovered.revision, craftedRevision: crafted.revision, receipt: crafted.receipts.at(-1),
            inventory: JSON.parse(crafted.state).inventory, atomicAbort: true, insufficientInputsHidden: true,
            exactColdReplay: true }, null, 2));
        }
      } else {
        await reload(basinSeed, activeGenerator);
        assert.deepEqual(await readAggregate(), final);
        assert.deepEqual(await saved(basinSeed), savedOre);

        startPhase('switch live to the v42 world and back through the actual seed menu');
        const initialPage = await page.evaluate(() => performance.timeOrigin);
        async function switchTo(seed, generator) {
          await page.locator('#menu').click();
          await page.locator('#seedInput').fill(String(seed));
          await page.locator('#switchWorld').click();
          await settle(seed, generator);
          if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
        }
        const [oldSeed, oldGenerator, oldEdit] = historical[0];
        await switchTo(oldSeed, oldGenerator);
        assert.equal(await button.count(), 0);
        assert.equal(await readCell(oldEdit.slice(0, 3)), oldEdit[3]);
        assert.deepEqual(await saved(oldSeed), originals.get(oldSeed));
        await switchTo(basinSeed, activeGenerator);
        assert.equal(await page.evaluate(() => performance.timeOrigin), initialPage);
        await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), [122, -26, 143]);
        await aimPedestal(pedestal);
        await page.getByRole('button', { name: 'Inspect pedestal' }).waitFor({ state: 'visible' });
        assert.deepEqual(await readAggregate(), final);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
          site, cells, interruptedRevision: interrupted.revision, recoveredRevision: recovered.revision,
          finalRevision: final.revision, preservedAetherheartReceipt: final.receipts[0],
          inventory: JSON.parse(final.state).inventory, edits: JSON.parse(savedOre[0]).edits, exactColdReplay: true, stockWorldSwitch: true }, null, 2));
      }
    } else {
      startPhase('stale Aetherheart evidence cannot commit');
      const stale = await page.evaluate(async ({ scope, site }) => {
        const { openPrivateAetherwildsRelic } = await import(scope + 'src/world-ascension/aetherwilds-relic-claim.mjs');
        const { prefixedDatabaseFactory } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
        const gateway = { id: site, pedestal: { x: 122, y: -24, z: 146 }, artifactEligible: true };
        let observations = 0;
        const owner = await openPrivateAetherwildsRelic({
          indexedDB: prefixedDatabaseFactory(indexedDB, 'test-stale-relic:'),
          site: gateway, seed: 19, verifyWriter: () => true,
          readPedestal: () => ({ site: gateway, revision: observations++ < 4 ? 8 : 9 }),
        });
        try {
          const attempt = await owner.claim();
          return { attempt, stored: await owner.read(), observations };
        } finally {
          owner.close();
        }
      }, { scope, site });
      assert.deepEqual(stale, { attempt: { ok: false, reason: 'commit-guard-denied' },
        stored: { ok: true, revision: 0, state: '{"claimedSite":null,"inventory":{"aetherheart":0}}' }, observations: 5 });
      startPhase('offline Aetherheart claim from the native gateway');
      await reload(basinSeed, activeGenerator);
      assert.equal(await button.isVisible(), false);
      await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), walkFrom);
      await aimPedestal(pedestal);
      assert.equal(await button.isVisible(), false);
      await walkApproach({ walkFrom, approach, centered: true });
      await aimPedestal(pedestal);
      await button.waitFor({ state: 'visible' });
      const stance = await position();
      assert.ok(stance.onGround && !stance.creative && Math.floor(stance.z) === approach[2]);
      const bounds = await button.boundingBox();
      assert.ok(bounds.height >= 44);
      await button.tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Collected Aetherheart');
      const settled = await readAggregate();
      assert.equal(settled.revision, 1);
      assert.deepEqual(JSON.parse(settled.state), { claimedSite: site, inventory: { aetherheart: 1 } });
      assert.equal(settled.receipts[0].claim, site);
      await button.tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherheart already collected');
      assert.deepEqual(await readAggregate(), settled);

      startPhase('offline cold retry of the original Aetherheart receipt');
      await reload(basinSeed, activeGenerator);
      await walkApproach({ walkFrom, approach, centered: true });
      await aimPedestal(pedestal);
      await page.getByRole('button', { name: 'Inspect pedestal' }).tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherheart already collected');
      assert.deepEqual(await readAggregate(), settled);
      assert.deepEqual(await saved(basinSeed), original);

      startPhase('mined pedestal support disables the relic action');
      const support = [122, -26, 146];
      await aim(support, 'targetBlock', support, null);
      await page.locator('#dig').tap();
      assert.equal(await readCell(support), 0);
      await aimPedestal(pedestal);
      await button.waitFor({ state: 'hidden' });
      assert.deepEqual(await readAggregate(), settled);
      for (const profile of historical) await historicalReplay(profile);
      assert.equal(await button.count(), 0);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length, staleCommitRefused: true,
        generator: activeGenerator, site, pedestal, walkFrom, stance, touchHeight: bounds.height, receipt: settled.receipts[0],
        inventory: JSON.parse(settled.state).inventory, exactColdReplay: true, brokenPedestalDenied: true,
        historicalSaveDigest: digest(originals.get(historicSeed)) }, null, 2));
    }
  } else if (buttonMushroomForage) {
    const original = await saved(basinSeed);
    const sidecar = V8_STORAGE_PREFIX + 'mythwrought:nonblock-stage:v1:' + encodeURIComponent(activeGenerator) + ':' + basinSeed;
    const sceneryBytes = () => page.evaluate(key => [localStorage.getItem(key), localStorage.getItem(key + ':previous-good')], sidecar);
    const earlierScenery = await sceneryBytes();
    const readRaw = () => page.evaluate(async ({ scope, prefix, key }) => {
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      return new Promise((resolve, reject) => {
        const open = indexedDB.open(prefix + GAMEPLAY_DB);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
          const request = transaction.objectStore(GAMEPLAY_STORE).get(key);
          transaction.oncomplete = () => { db.close(); resolve(request.result ?? null); };
          transaction.onabort = () => { db.close(); reject(transaction.error); };
        };
      });
    }, { scope, prefix: V8_STORAGE_PREFIX, key: fieldScope });
    const specimens = [
      { stance: [-12, 8, -21], look: [-9.5, 8.2355, -20.5], key: 'nb1:scene48%3Abutton-mushroom:180:-10,8,-21:3' },
      { stance: [31, 7, -27], look: [29.5, 7.2355, -26.5], key: 'nb1:scene48%3Abutton-mushroom:180:29,7,-27:3' },
    ];
    const aimSpecimen = async (specimen, visible) => {
      await page.evaluate(({ stance, look }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(...look);
      }, specimen);
      await page.waitForFunction(({ specimen, visible }) => {
        const { dataset } = document.querySelector('#scene');
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Number(dataset.loadedChunks) === 25 && Number(dataset.pendingChunks) === 0 &&
          dataset.nonblockSaveState === 'ready' && (dataset.nonblockTarget === specimen.key) === visible;
      }, { specimen, visible }, { timeout: 60000 });
    };
    const rationId = 'artifice:consumable:trail-ration';
    const inventoryPanel = page.getByRole('region', { name: 'Foraging inventory' });
    const advanced = page.locator('#advancedMenu');
    const openInventory = async () => {
      await page.locator('#menu').tap();
      await advanced.locator(':scope > summary').tap();
      await inventoryPanel.waitFor();
    };
    if (trailRationRepeat) {
      const further = [
        { stance: [40, 8, 5], look: [38.5, 8.2045, 5.5], key: 'nb1:scene48%3Abutton-mushroom:180:38,8,5:1' },
        { stance: [21, 7, -38], look: [19.5, 7.2045, -37.5], key: 'nb1:scene48%3Abutton-mushroom:180:19,7,-38:1' },
      ];
      startPhase('recover the previous original meal and gather two more native mushrooms');
      await aimSpecimen(specimens[0], false);
      assert.equal(await readRaw(), JSON.stringify(fieldMealPredecessor));
      for (const [index, specimen] of further.entries()) {
        await aimSpecimen(specimen, true);
        await page.locator('#dig').tap();
        await regionalFeedback('Button Mushroom collected · ' + (index + 3));
        await aimSpecimen(specimen, false);
      }
      const gathered = JSON.parse(await readRaw());
      assert.equal(gathered.revision, 7);
      assert.deepEqual(JSON.parse(gathered.state).inventory.stock, { [buttonMushroomItem]: 2 });
      assert.deepEqual(gathered.receipts.slice(0, 5), fieldMealPredecessor.receipts);
      await openInventory();
      const craft = inventoryPanel.getByRole('button', { name: 'Craft Trail Ration' });
      await craft.tap();
      await inventoryPanel.getByText('Crafted Trail Ration.', { exact: true }).waitFor();
      await inventoryPanel.getByText('1 × Trail Ration', { exact: true }).waitFor();
      assert.equal(await craft.isEnabled(), false);
      const prepared = JSON.parse(await readRaw());
      assert.equal(prepared.revision, 8);
      assert.equal(prepared.receipts.at(-1).request.attemptId, 'field:trail-ration:inventory-6');

      startPhase('eat the second original ration and reopen all ten receipts offline');
      const eat = inventoryPanel.getByRole('button', { name: 'Eat Trail Ration' });
      await eat.tap();
      await inventoryPanel.getByText('Ate Trail Ration.', { exact: true }).waitFor();
      assert.equal(await eat.isVisible(), false);
      const raw = await readRaw(), aggregate = JSON.parse(raw), { inventory, survival } = JSON.parse(aggregate.state);
      assert.equal(aggregate.revision, 10);
      assert.equal(inventory.revision, 8);
      assert.deepEqual(inventory.stock, {});
      assert.deepEqual(aggregate.receipts.slice(0, 8), prepared.receipts);
      const [active, meal] = aggregate.receipts.slice(8);
      const expenditure = JSON.parse(active.outcome);
      assert.equal(meal.claim, 'field:eat-trail-ration:inventory-7');
      assert.deepEqual(JSON.parse(meal.outcome).delta, { food: 100000 - expenditure.food, water: 0 });
      assert.ok(expenditure.food < 100000 && expenditure.water < consumedRation.survival.water);
      assert.equal(survival.food, 100000);
      assert.equal(survival.water, expenditure.water);
      await page.locator('#closeHelp').tap();
      await reload(basinSeed, activeGenerator);
      for (const specimen of [...specimens, ...further]) await aimSpecimen(specimen, false);
      await openInventory();
      assert.equal(await readRaw(), raw);
      assert.equal(await craft.isEnabled(), false);
      assert.equal(await eat.isVisible(), false);
      assert.deepEqual(await sceneryBytes(), earlierScenery);
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
        generator: activeGenerator, seed: basinSeed, further, inventory, survival, receipts: aggregate.receipts,
        exactColdRecovery: true, originalReceiptsPreserved: true, allFourDepleted: true, unmodifiedWorldAndLegacyScenery: true }, null, 2));
    } else if (trailRationConsumption) {
      startPhase('walk on native terrain with the exact original crafted ration');
      await aimSpecimen(specimens[0], false);
      assert.equal(await readRaw(), craftedRation.raw);
      const walkStart = await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.setOrientation(Math.PI / 2, 0);
        return game.m5ObservedPose().x;
      });
      await page.locator('#scene').focus();
      await page.keyboard.down('w');
      try {
        await page.waitForFunction(start => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.x - start >= .68;
        }, walkStart, { timeout: 20000 });
      } finally { await page.keyboard.up('w'); }
      await openInventory();
      await inventoryPanel.getByText('1 × Trail Ration', { exact: true }).waitFor();
      const eat = inventoryPanel.getByRole('button', { name: 'Eat Trail Ration' });
      assert.equal(await eat.isEnabled(), true);
      assert.equal(await readRaw(), craftedRation.raw);
      startPhase('eat the original Trail Ration through the stock touch inventory');
      await eat.tap();
      await inventoryPanel.getByText('Ate Trail Ration.', { exact: true }).waitFor();
      await inventoryPanel.getByText(/Food 100\.00% · Water /).waitFor();
      assert.equal(await eat.isVisible(), false);
      const raw = await readRaw(), aggregate = JSON.parse(raw), { inventory, survival } = JSON.parse(aggregate.state);
      assert.deepEqual(aggregate.receipts.slice(0, 3), fieldCraftPredecessor.receipts);
      assert.equal(aggregate.revision, 5);
      assert.deepEqual(inventory.stock, {});
      const [active, meal] = aggregate.receipts.slice(3);
      const expenditure = JSON.parse(active.outcome), consumption = JSON.parse(meal.outcome);
      assert.equal(expenditure.kind, 'survival-active-metabolism');
      assert.ok(expenditure.walkMs > 0 && expenditure.food < 100000 && expenditure.water < 100000);
      assert.equal(consumption.kind, 'survival-item-consumption');
      assert.equal(consumption.itemId, rationId);
      assert.equal(consumption.units, 1);
      assert.deepEqual(consumption.delta, { food: 100000 - expenditure.food, water: 0 });
      assert.equal(survival.food, 100000);
      assert.equal(survival.water, expenditure.water);
      await page.locator('#closeHelp').tap();
      startPhase('recover the exact consumed ration and survival state offline');
      await reload(basinSeed, activeGenerator);
      for (const specimen of specimens) await aimSpecimen(specimen, false);
      await openInventory();
      assert.equal(await readRaw(), raw);
      assert.equal(await eat.isVisible(), false);
      assert.deepEqual(await sceneryBytes(), earlierScenery);
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
        generator: activeGenerator, seed: basinSeed, inventory, survival, active, meal, exactColdRecovery: true,
        originalReceiptsPreserved: true, duplicateUnavailable: true, unmodifiedWorldAndLegacyScenery: true }, null, 2));
    } else if (trailRationHandcraft) {
      const craft = inventoryPanel.getByRole('button', { name: 'Craft Trail Ration' });
      startPhase('restore the exact gathered mushroom receipts in the handcraft inventory');
      await aimSpecimen(specimens[0], false);
      const before = await readRaw();
      assert.equal(before, JSON.stringify(fieldCraftPredecessor));
      await openInventory();
      await inventoryPanel.getByText('2 × Button Mushroom', { exact: true }).waitFor();
      assert.equal(await craft.isEnabled(), true);
      await craft.evaluate(button => {
        button.click();
        document.querySelector('#advancedMenu').open = false;
      });
      await page.waitForFunction(() => document.querySelector('#fieldHarvestInventory').textContent.includes('Crafting could not complete.'));
      assert.equal(await readRaw(), before);
      await advanced.locator(':scope > summary').tap();

      startPhase('complete the original 24-tick Trail Ration handcraft with stock touch input');
      await craft.tap();
      await inventoryPanel.getByText('Crafted Trail Ration.', { exact: true }).waitFor();
      await inventoryPanel.getByText('1 × Trail Ration', { exact: true }).waitFor();
      assert.equal(await craft.isEnabled(), false);
      const raw = await readRaw(), aggregate = JSON.parse(raw), { inventory } = JSON.parse(aggregate.state);
      assert.equal(aggregate.revision, 3);
      assert.deepEqual(aggregate.receipts.slice(0, 2), fieldCraftPredecessor.receipts);
      assert.deepEqual(inventory.stock, { [rationId]: 1 });
      const receipt = aggregate.receipts[2];
      assert.equal(JSON.parse(receipt.request.evidence).elapsedTicks, 24);
      assert.deepEqual(JSON.parse(receipt.outcome), { kind: 'private-handcraft', recipeId: receipt.request.source,
        ingredients: [{ itemId: buttonMushroomItem, quantity: 2 }], outputs: [{ itemId: rationId, quantity: 1 }],
        inventoryRevision: 3 });
      await page.locator('#closeHelp').tap();
      startPhase('reopen the original ration and both depleted sources offline');
      await reload(basinSeed, activeGenerator);
      for (const specimen of specimens) await aimSpecimen(specimen, false);
      assert.equal(await readRaw(), raw);
      await openInventory();
      await inventoryPanel.getByText('1 × Trail Ration', { exact: true }).waitFor();
      assert.equal(await craft.isEnabled(), false);
      assert.deepEqual(await sceneryBytes(), earlierScenery);
      assert.deepEqual(await saved(basinSeed), original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
        generator: activeGenerator, seed: basinSeed, inventory, receipt, earlierReceipts: aggregate.receipts.slice(0, 2),
        cancelledCraftUnchanged: true, duplicateUnavailable: true, exactColdRecovery: true, raw }, null, 2));
    } else {
      startPhase('cancel native Button Mushroom work by turning away');
      await aimSpecimen(specimens[0], true);
      const before = await readRaw();
      assert.equal(JSON.parse(before).revision, 0);
      await page.locator('#dig').tap();
      await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, .5));
      await regionalFeedback('Gathering stopped');
      assert.equal(await readRaw(), before);
      startPhase('collect two naturally streamed Button Mushrooms with stock touch Mine');
      for (const [index, specimen] of specimens.entries()) {
        await aimSpecimen(specimen, true);
        await page.locator('#dig').tap();
        await regionalFeedback('Button Mushroom collected · ' + (index + 1));
        await aimSpecimen(specimen, false);
      }
      const raw = await readRaw(), aggregate = JSON.parse(raw);
      assert.equal(aggregate.revision, 2);
      const { inventory } = JSON.parse(aggregate.state);
      assert.deepEqual(inventory.stock, { [buttonMushroomItem]: 2 });
      assert.deepEqual(aggregate.receipts.map(row => JSON.parse(row.outcome)), specimens.map(({ key }) =>
        ({ kind: 'harvest-collected', sourceId: key, itemId: buttonMushroomItem, quantity: 1 })));
      startPhase('offline cold reopen preserves both receipts and depleted scenery');
      await reload(basinSeed, activeGenerator);
      for (const specimen of specimens) await aimSpecimen(specimen, false);
      assert.equal(await readRaw(), raw);
      assert.deepEqual(await sceneryBytes(), earlierScenery);
      assert.deepEqual(await saved(basinSeed), original);
      await historicalReplay(historical[0]);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
        generator: activeGenerator, seed: basinSeed, specimens, inventory, receipts: aggregate.receipts,
        interruptedGatherUnchanged: true, exactColdDepletion: true, legacySceneryAndWorldUnchanged: true }, null, 2));
    }
  } else if (sceneryRemoval) {
    const original = await saved(basinSeed);
    const targets = frostboundRoster ? [
      { name: 'Woodland shrub', stance: [-90, 11, 387], aim: [-87.4975548, 11.3600001, 387.4675903],
        key: 'nb1:scene48%3Awoodland-shrub:-84:-88,11,387:0' },
    ] : frostboundDebris ? [
      { name: 'Snow-covered log', stance: [1491, 8, 1605], aim: [1493.5, 9.265, 1605.5], collider: [1493, 9, 1605],
        key: 'nb1:frostbound%3As3%3Asnow-covered-log:-28480:1493,9,1605:1' },
    ] : [
      { name: 'Frost berry', stance: [1434, 8, 1702], aim: [1436.5, 8.1424999, 1702.5],
        key: 'nb1:frostbound%3As3%3Afrost-berry:-28480:1436,8,1702:0' },
      { name: 'Snow-laden bough', stance: [1393, 14, 1633], aim: [1395.5, 17.6199999, 1633.5],
        key: 'nb1:frostbound%3As3%3Asnow-laden-bough:-28480:1395,17,1633:3' },
    ];
    const sidecar = V8_STORAGE_PREFIX + 'mythwrought:nonblock-stage:v1:' + encodeURIComponent(activeGenerator) + ':' + basinSeed;
    const sceneryBytes = () => page.evaluate(key => [localStorage.getItem(key), localStorage.getItem(key + ':previous-good')], sidecar);
    const locate = async (specimen, present) => {
      await page.evaluate(({ stance, aim }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(...aim);
      }, specimen);
      await page.waitForFunction(({ specimen, present }) => {
        const { dataset } = document.querySelector('#scene');
        const pose = window.__mythwroughtTest.m5ObservedPose();
        const settled = Number(dataset.loadedChunks) === 25 && Number(dataset.pendingChunks) === 0 &&
          Number(dataset.nonblockInstances) > 0 && dataset.nonblockSaveState === 'ready' && pose.onGround;
        return settled && (dataset.nonblockTarget === specimen.key) === present;
      }, { specimen, present }, { timeout: 90000 });
    };
    await reload(basinSeed, activeGenerator);
    const removed = [], observations = [];
    for (const specimen of targets) {
      startPhase('offline ' + specimen.name + ' Mine');
      await locate(specimen, true);
      if (specimen.collider) {
        await assert.rejects(page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), specimen.collider),
          /Unsafe local-only underground camera position/);
      }
      const renderer = await rendererBudget();
      await page.locator('#dig').tap();
      removed.push(specimen.key);
      const [primary, backup] = await sceneryBytes();
      assert.ok(primary);
      assert.equal(primary, backup);
      assert.deepEqual(JSON.parse(primary).tombstones, removed.toSorted());
      observations.push({ ...specimen, renderer });
    }
    const persisted = await sceneryBytes();
    await reload(basinSeed, activeGenerator);
    startPhase('offline Frostbound scenery removal replay');
    for (const specimen of targets) {
      await locate(specimen, false);
      if (specimen.collider) await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), specimen.collider);
    }
    assert.deepEqual(await sceneryBytes(), persisted);
    assert.deepEqual(await saved(basinSeed), original);
    await historicalReplay(historical[0]);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      seed: basinSeed, generator: activeGenerator, removed: observations, tombstones: removed.toSorted(),
      historicalGenerator: historical[0][1], exactTerrainBytesPreserved: true, offlineReopened: true }, null, 2));
  } else if (lowestGallery) {
    startPhase('descend the original lower connector into the offline v44 gallery');
    const { landing, bridge, threshold, wall, material, support, floorMaterial, exactOfflineSavePayload } = lowestGalleryWitness;
    const original = await saved(basinSeed);
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), landing);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    const descended = [await walkTo(bridge.at(-1), .34)];
    startPhase('turn through the original gallery threshold and mine the natural wall');
    descended.push(await walkTo(threshold, .34));
    assert.equal(await readCell(wall), material);
    assert.equal(await readCell(support), floorMaterial);
    await aim(wall, 'targetBlock', wall, null);
    await page.locator('#dig').tap();
    assert.equal(await readCell(wall), 0);
    await saveWithMenu();
    const mined = await saved(basinSeed);
    assert.deepEqual(JSON.parse(mined[0]), exactOfflineSavePayload);
    assert.equal(mined[1], original[1]);
    startPhase('cold v44 gallery edit recovery and historical v43 reopen');
    await reload(basinSeed, activeGenerator);
    assert.equal(await readCell(threshold), 0);
    assert.equal(await readCell(support), floorMaterial);
    assert.equal(await readCell(wall), 0);
    assert.deepEqual(await saved(basinSeed), mined);
    await historicalReplay(historical[0]);
    const relicGenerations = await page.evaluate(async ({ scope, legacy, current }) => {
      const { openPrivateAetherwildsRelic } = await import(scope + 'src/world-ascension/aetherwilds-relic-claim.mjs');
      const { prefixedDatabaseFactory } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const site = { id: 'gallery-profile-isolation', artifactEligible: true, pedestal: { x: 1, y: -20, z: 1 } };
      const host = { indexedDB: prefixedDatabaseFactory(indexedDB, 'gallery-profile-isolation:'), site, seed: -743,
        verifyWriter: () => true, readPedestal: () => ({ site, revision: 0 }) };
      const take = async generation => {
        const owner = await openPrivateAetherwildsRelic({ ...host, generation });
        try {
          const result = await owner.claim();
          return { ok: result.ok, revision: result.receipt?.revision, replayed: result.replayed };
        } finally { owner.close(); }
      };
      return [await take(legacy), await take(current), await take(legacy)];
    }, { scope, legacy: historical[0][1], current: activeGenerator });
    assert.deepEqual(relicGenerations, [{ ok: true, revision: 1, replayed: false },
      { ok: true, revision: 1, replayed: false }, { ok: true, revision: 1, replayed: true }]);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
      generator: activeGenerator, offlineAssets: assets.length, descended, wall, support,
      nativeMine: true, exactOfflineReplay: true, historicalProfileExact: true, independentRelicReceipts: true }, null, 2));
  } else if (alphaPreviewLanding) {
    startPhase('walk onto the original lowest landing in the offline signed v43 world');
    const original = await saved(basinSeed);
    const markerId = 'underworld-lowest';
    const label = 'Lowest Underworld Landing';
    const key = V8_STORAGE_PREFIX + NAVIGATION_LANDMARK_STORAGE_PREFIX + basinSeed;
    const readMarker = ({ key, markerId }) => {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw).marks.find(mark => mark.id === markerId) ?? null : null;
    };
    const input = { key, markerId };
    assert.equal(await page.evaluate(readMarker, input), null);
    const { approach, landing } = lowestLandingWitness;
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), approach);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    assert.equal(await page.evaluate(readMarker, input), null);
    const [x, y, z] = landing;
    const arrived = await walkTo(landing);
    const observed = await page.waitForFunction(readMarker, input, { timeout: 15000 }).then(handle => handle.jsonValue());
    assert.deepEqual(observed, { id: markerId, kind: markerId, x: x + .5, y, z: z + .5 });
    async function showLanding() {
      await page.locator('#miniMapButton').tap();
      const list = page.locator('#navLandmarkList');
      await list.selectOption(markerId);
      await page.waitForFunction(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), label);
      await page.locator('#closeExploration').tap();
    }
    await showLanding();
    await saveWithMenu();
    assert.deepEqual(await saved(basinSeed), original);
    startPhase('reopen the exact lowest landing marker and original terrain offline');
    await reload(basinSeed, activeGenerator);
    assert.deepEqual(await page.evaluate(readMarker, input), observed);
    await showLanding();
    assert.deepEqual(await saved(basinSeed), original);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed: basinSeed,
      generator: activeGenerator, offlineAssets: assets.length, approach, arrived,
      marker: observed, observedOnNativeLanding: true, stockMapSelection: true, unchangedWorld: true,
      exactColdRecovery: true }, null, 2));
  } else if (landmark) {
    startPhase('offline ' + landmark.name + ' Mine and cold replay');
    const originalProfile = (await saved(basinSeed))[1];
    const coldStart = performance.now();
    await reload(basinSeed, activeGenerator);
    await verifyTempleSection();
    assert.equal(await readCell(landmark.cell), landmark.material);
    const preservedGround = aetherwildsGateway ? [141, -31, 120] :
      deepRoute ? deepWitness.floor : middleStair ? [382, -65, 131] : nearbyUnderworld ? [-64, -5, 171] : worldscar ? [-670, 23, -99] : sleepingColossus ? [630, 28, 670] : vaultOfStone ? [-391, 34, -144] : crystalSanctuary ? [-392, 54, -25] : echoingHall ? [-391, 62, -57] : glassCathedral ? [-362, 31, 7] : frostboundTallForest ? [-392, 10, 488] : frostboundForest ? [1464, 7, 1720] : frostboundGrove ? [1480, 10, 1736] : frostboundTempleGlacier ? [-114, 9, 363] : frostboundCathedral ? [65, 11, 606] : frostboundTomb ? [-2240, 11, 867] :
      frostboundLabyrinth ? [2402, 7, 20] : mammothGraveyard ? [-1472, 9, 147] :
      frostboundPasses ? [-2240, 8, 867] : brokenCrown ? [1609, 10, 1678] :
      frostfire ? [575, 12, 1235] : hollowSun ? [427, 19, -150] : twinMaw ? [706, 14, 159] :
      wildsCanopy ? [-44, 42, -587] :
      wildsUncommon ? [-136, 13, -760] :
      wildsObservatory ? [-200, 21, -579] :
      wildsStarfall ? [1595, 15, -224] :
      desertDiscoveries ? [-359, 12, 674] : lostOasis ? [566, 4, 34] : frostAtlas ? [-365, 12, 675] : refill;
    const crest = worldscar ? [-667, 35, -98, 503] : sleepingColossus ? [626, 41, 666, 504] : crystalSanctuary ? [-396, 63, -21, 5] : echoingHall ? [-391, 70, -54, 504] : glassCathedral ? [-362, 41, 9, 5] : frostboundTallForest ? [-392, 39, 488, 370] : frostboundGrove ? [1480, 65, 1736, 4] : frostboundTempleGlacier ? [-108, 21, 363, 275] : frostboundCathedral ? [59, 24, 616, 275] : null;
    const preservedMaterial = aetherwildsGateway ? 3 :
      deepRoute ? deepWitness.floorMaterial : middleStair ? 8 : nearbyUnderworld ? 3 : worldscar ? 500 : sleepingColossus ? 501 : vaultOfStone ? 500 : crystalSanctuary ? 505 : echoingHall ? 504 : glassCathedral ? 505 : frostboundTallForest || frostboundForest || frostboundGrove ? 272 : frostboundTempleGlacier ? 272 : frostboundPasses || mammothGraveyard || frostboundLabyrinth || frostboundTomb || frostboundCathedral ? 276 : brokenCrown ? 272 :
      desertDiscoveries ? 278 : lostOasis ? 76 : frostAtlas ? 273 : hollowSun ? 261 : twinMaw ? 262 :
      wildsCanopy ? 410 : wildsUncommon || wildsMonument ? 5 : 0;
    assert.equal(await readCell(preservedGround), preservedMaterial);
    if (twinMaw) await walkApproach(firstMaw);
    if (landmark.walkFrom) await walkApproach(landmark);
    await aim(landmark.cell, 'targetBlock', landmark.cell, mineFromWalk ? null : landmark.approach);
    if (aetherwildsGateway) {
      assert.match(await page.locator('#targetInfo').textContent(), /AETHERSTONE/);
      for (const { target, id } of gatewayWitness.materials) assert.equal(await readCell(target), id);
    }
    if (crest) assert.equal(await readCell(crest.slice(0, 3)), crest[3]);
    if (worldscar) assert.equal(await readCell([-670, 24, -99]), 0);
    if (nearbyUnderworld) {
      assert.equal(await readCell([-105, -30, 154]), 0);
      assert.equal(await readCell([150, -31, 128]), 0);
    }
    if (crystalSanctuary) assert.equal(await readCell([-391, 70, -54]), 504);
    if (vaultOfStone) {
      assert.equal(await readCell([-391, 36, -144]), 0);
      assert.equal(await readCell([-402, 37, -162]), 504);
    }
    if (frostbound || frostAtlas || wildsCanopy || wildsObservatory || frostboundLabyrinth || frostboundCathedral || frostboundTempleGlacier)
      await page.waitForFunction(() => Number(document.querySelector('#scene').dataset.upperGpuOwners) > 0);
    if (frostboundGrove || frostboundTallForest) await page.waitForFunction(minimum =>
      Number(document.querySelector('#scene').dataset.upperGpuOwners) >= minimum, frostboundGrove ? 3 : 2);
    const water = lostOasis ? await (await page.waitForFunction(() =>
      Number(document.querySelector('#scene').dataset.waterSections) || false)).jsonValue() : null;
    if (frostfire) await page.waitForFunction(() => {
      const scene = document.querySelector('#scene').dataset;
      return Number(scene.frostfireEmitters) === 2 && Number(scene.frostfireVertices) === 96 &&
        Number(scene.nonblockEffects) <= 16 && window.__mythwroughtTest.mobAcceptanceSnapshot().glError === 0;
    });
    const coldReadyMs = Math.round(performance.now() - coldStart);
    const renderer = await rendererBudget();
    await page.locator('#dig').tap();
    assert.equal(await readCell(landmark.cell), 0);
    let depthEditOwners;
    if (nearbyUnderworld || middleStair || deepRoute || aetherwildsGateway) {
      const owners = await page.waitForFunction(deep => {
        const keys = document.querySelector('#scene').dataset.lastEditedChunks?.split(';') ?? [];
        if (deep) return keys.some(key => key.split(',').length === 3) && keys;
        return keys.some(key => key.split(',').length === 2) && keys.some(key => key.endsWith(',-1')) && keys;
      }, middleStair || deepRoute || aetherwildsGateway);
      depthEditOwners = await owners.jsonValue();
      await owners.dispose();
    }
    if (frostfire) await page.waitForFunction(() => document.querySelector('#scene').dataset.frostfireEmitters === '0');
    let fossilRenderer;
    if (fossil) {
      startPhase('offline Exposed Fossil Mine');
      assert.equal(await readCell(fossil.cell), fossil.material);
      await aim(fossil.cell, 'targetBlock', fossil.cell, fossil.approach);
      fossilRenderer = await rendererBudget();
      await page.locator('#dig').tap();
      assert.equal(await readCell(fossil.cell), 0);
    }
    await saveWithMenu();
    const mined = await saved(basinSeed);
    const edits = fossil ? [[...fossil.cell, 0], [...landmark.cell, 0]] : [[...landmark.cell, 0]];
    assert.deepEqual(JSON.parse(mined[0]).edits, edits);
    assert.equal(mined[1], originalProfile);
    startPhase('offline candidate save replay');
    await reload(basinSeed, activeGenerator);
    await verifyTempleSection();
    assert.equal(await readCell(landmark.cell), 0);
    if (fossil) assert.equal(await readCell(fossil.cell), 0);
    assert.equal(await readCell(preservedGround), preservedMaterial);
    if (crest) assert.equal(await readCell(crest.slice(0, 3)), crest[3]);
    if (crystalSanctuary) assert.equal(await readCell([-391, 70, -54]), 504);
    if (vaultOfStone) {
      assert.equal(await readCell([-391, 36, -144]), 0);
      assert.equal(await readCell([-402, 37, -162]), 504);
    }
    assert.deepEqual(await saved(basinSeed), mined);
    if (frostfire) {
      await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), landmark.approach);
      await page.waitForFunction(([x, , z]) => {
        const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
        const pose = game.m5ObservedPose();
        return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z &&
          Number(scene.loadedChunks) === 25 && scene.frostfireEmitters === '0' && scene.frostfireVertices === '0';
      }, landmark.approach);
    }

    let companionResult;
    if (companion) {
      startPhase('offline ' + companion.name + ' Mine and cold replay');
      await selectSeed(companion.seed);
      await reload(companion.seed, activeGenerator);
      const initialProfile = (await saved(companion.seed))[1];
      assert.equal(await readCell(companion.cell), companion.material);
      const swims = companion.swimBanks ? await swimTemple(companion.swimBanks) : null;
      if (!swims) await walkApproach(companion);
      for (const [x, y, z, id] of companion.shelves ?? []) assert.equal(await readCell([x, y, z]), id);
      await aim(companion.cell, 'targetBlock', companion.cell, null);
      const renderer = await rendererBudget();
      await page.locator('#dig').tap();
      assert.equal(await readCell(companion.cell), 0);
      await saveWithMenu();
      const savedCompanion = await saved(companion.seed), edit = [...companion.cell, 0];
      assert.deepEqual(JSON.parse(savedCompanion[0]).edits, [edit]);
      assert.equal(savedCompanion[1], initialProfile);
      await reload(companion.seed, activeGenerator);
      assert.equal(await readCell(companion.cell), 0);
      assert.equal(await readCell(companion.footing.slice(0, 3)), companion.footing[3]);
      if (companion.casket) assert.equal(await readCell(companion.casket.slice(0, 3)), companion.casket[3]);
      assert.deepEqual(await saved(companion.seed), savedCompanion);
      companionResult = { seed: companion.seed, naturalBlock: [...companion.cell, companion.material], edit,
        approach: companion.approach, walkFrom: companion.walkFrom, footing: companion.footing, renderer, offlineMineReplayed: true,
        ...(companion.casket ? { casket: companion.casket } : {}),
        ...(swims ? { swims, dryShelves: companion.shelves } : {}) };
    }
    for (const profile of historical) await historicalReplay(profile);
    if (wilds) {
      startPhase('return to the v4 save after opening historical profiles');
      await selectSeed(basinSeed);
      await reload(basinSeed, activeGenerator);
      assert.equal(await readCell(landmark.cell), 0);
    }
    assert.deepEqual(await saved(basinSeed), mined);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      seed: basinSeed, generator: activeGenerator, landmark: landmark.name, approach: landmark.approach,
      naturalBlock: [...landmark.cell, landmark.material], minedEdit: [...landmark.cell, 0], coldReadyMs,
      renderer, offlineMineReplayed: true,
      ...(aetherwildsGateway ? { retainedTread: [...preservedGround, preservedMaterial],
        testedGatewayMaterials: gatewayWitness.materials.map(({ symbol, id }) => ({ symbol, id })), depthEditOwners } :
        (middleStair || deepRoute) ? { retainedStairFloor: [...preservedGround, preservedMaterial], depthEditOwners } :
        nearbyUnderworld ? { retainedEntranceFloor: [...preservedGround, preservedMaterial],
        nearbyChamber: [-105, -30, 154, 0], startingChamber: [150, -31, 128, 0], depthEditOwners } :
        worldscar ? { retainedMountainFloor: [...preservedGround, preservedMaterial], crest, openRift: [-670, 24, -99, 0] } :
        sleepingColossus || vaultOfStone || crystalSanctuary || echoingHall || glassCathedral ? { retainedMountainFloor: [...preservedGround, preservedMaterial], crest } :
        frostboundTallForest || frostboundForest ? { retainedTreeFooting: [...preservedGround, preservedMaterial], crest } :
        frostboundGrove ? { retainedRootSupport: [...preservedGround, preservedMaterial], crest } :
        frostboundTempleGlacier ? { naturalGlacierFloor: [...preservedGround, preservedMaterial], crest, sunkenTemple: companionResult } :
        frostboundCathedral ? { earlierIcePreserved: [...preservedGround, preservedMaterial], crest, iceboundFortress: companionResult } :
        frostboundTomb ? { gatewayPreserved: [...preservedGround, preservedMaterial], winterKingsTomb: companionResult } :
        frostboundLabyrinth ? { earlierIcePreserved: [...preservedGround, preservedMaterial], crystalLabyrinth: companionResult } :
        mammothGraveyard ? { shrineIcePreserved: [...preservedGround, preservedMaterial] } :
        frostboundPasses ? { footingPreserved: [...preservedGround, preservedMaterial], everfrozenFalls: companionResult } :
        brokenCrown ? { footingPreserved: [...preservedGround, preservedMaterial] } :
        frostfire ? { frostfire: { emitters: 2, vertices: 96, originalSupportRequired: true, disappearedAfterMineAndReopen: true } } :
        fossil ? { titanPreserved: [...preservedGround, preservedMaterial], fossil: { name: fossil.name, approach: fossil.approach,
        naturalBlock: [...fossil.cell, fossil.material], minedEdit: [...fossil.cell, 0], renderer: fossilRenderer } } :
        lostOasis ? { oasisSourcePreserved: [...preservedGround, preservedMaterial], renderedWaterSections: water } :
        lostTemple ? { naturalFloorChamberAndRoof: templeSection } :
        hollowSun ? { ringCrownPreserved: [...preservedGround, preservedMaterial] } :
        twinMaw ? { firstMaw: { from: firstMaw.walkFrom, to: firstMaw.approach }, firstCrestPreserved: [...preservedGround, preservedMaterial] } :
        wildsCanopy ? { titanveilCapPreserved: [...preservedGround, preservedMaterial] } :
        wildsUncommon ? { sanctuaryCrownPreserved: [...preservedGround, preservedMaterial] } :
        wildsObservatory ? { observatoryRoofPreserved: [...preservedGround, preservedMaterial] } :
        wildsStarfall ? { starfallCrestPreserved: [...preservedGround, preservedMaterial] } :
        frostAtlas ? { snowdriftPreserved: [...preservedGround, preservedMaterial] } : { dryBasinBaselinePreserved: true }),
      ...(landmark.walkFrom ? { nativeWalk: { from: landmark.walkFrom, to: landmark.approach } } : {}),
      historicalSaves: historical.map(([seed, generator, edit]) => ({
        seed, generator, edit, exactBytesPreserved: true, saveAndProfileDigest: digest(originals.get(seed)),
      })), exactCandidateBytesPreserved: true }, null, 2));
  } else {
    startPhase('offline Place and cold replay');
    await reload(basinSeed, activeGenerator);
    assert.equal(await readCell(refill), 0);
    assert.equal(await readCell(floor), 261);
    const basinStart = performance.now();
    await aim(floor, 'targetPlace', refill);
    const basinReadyMs = Math.round(performance.now() - basinStart);
    const renderer = await rendererBudget();
    await page.locator('#place').tap();
    assert.equal(await readCell(refill), 3);
    await saveWithMenu();
    const placed = await saved(basinSeed);
    assert.deepEqual(JSON.parse(placed[0]).edits, [[...refill, 3]]);
    await reload(basinSeed, activeGenerator);
    assert.equal(await readCell(refill), 3);
    assert.deepEqual(await saved(basinSeed), placed);

    startPhase('offline Mine and cold replay');
    await aim(refill, 'targetBlock', refill);
    await page.locator('#dig').tap();
    assert.equal(await readCell(refill), 0);
    await saveWithMenu();
    const mined = await saved(basinSeed);
    assert.deepEqual(JSON.parse(mined[0]).edits, []);
    assert.equal(mined[1], placed[1]);
    await reload(basinSeed, activeGenerator);
    assert.equal(await readCell(refill), 0);
    assert.deepEqual(await saved(basinSeed), mined);

    await historicalReplay(historical[0]);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      basinSeed, approach, refill, basinReadyMs, renderer, offlinePlaceAndMineReplay: true,
      historicSeed, historicEdit, historicalV2BytesPreserved: true,
      historicSaveAndProfileDigest: digest(originals.get(historicSeed)) }, null, 2));
  }
} catch (error) {
  const state = await page?.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    feedback: document.querySelector('#status')?.textContent,
    pose: window.__mythwroughtTest?.m5ObservedPose(), profile: window.__mythwroughtTest?.fourBiomeProfile(),
    scene: { ...document.querySelector('#scene')?.dataset } })).catch(() => undefined);
  console.error(JSON.stringify({ phase, state, errors }));
  throw error;
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
