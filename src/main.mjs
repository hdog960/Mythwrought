import{readPrivateOfflinePreviewManifest}from'./civilization/prestige-preview-offline-manifest.mjs';
import {openWholeSourcePreview,previewSelection,previewResidentBudget,previewSourceStatus,revokeWholeSourcePreview} from './civilization/prestige-whole-source-preview.mjs';
import {qualificationEcologyStatus,prestigeQualificationMarker} from './civilization/prestige-qualification-ecology.mjs';
import { createOrdinaryCitizenFrameClock } from './civilization/ordinary-citizen-frame-clock.mjs';
import {privateV123Release,privateV123ReleasePublicKey,openPrivateV123Release,matchesPrivateV123World,privateV123NewWorld} from './manual-biomes/private-v123-release.mjs';
import {markReviewedUpperDraw,openReviewedSettlementUpperAllowance,readReviewedUpperOwnerAssets} from './civilization/reviewed-settlement-upper-allowance.mjs';
import {isAetherwildsGatewayGenerator,isAetherwildsRelicGenerator,isConnectedUnderworldGenerator,isFullUnderworldGenerator,
  isGeneratedDungeonGenerator,isSurveyedFrontierGenerator,isVeilreachGenerator,isWorldAscensionGenerator,usesMountainV8Terrain,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,WORLD_ASCENSION_DEEP_STAIR_GENERATOR,WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR,
  WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR,WORLD_ASCENSION_NEEDLEWALK_GENERATOR,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR,
  WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR,WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR,
  WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR,WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR,WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR,WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR,
  WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR,WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR,WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR,
  worldGeneratorForFrontierSpillway,
  WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR,WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR,WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR,WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR,WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR,WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR,
  isGleamstepHarvestGenerator} from './environment-ground.mjs';
import {GENERATED_AETHERWILDS_GATEWAY_SEED,SURVEYED_AETHERWILDS_GATEWAY_SEED,
  NATURAL_FRONTIER_GATEWAY,regionalAetherwildsGateway} from './world-ascension/aetherwilds-gateway.mjs';
import {settledCrossingDestination} from './aetherwilds/crossing.mjs';
import {reviewedBrassfanCatalog} from './civilization/brassfan-sites.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum,veilreachUploadedBounds} from './veilreach/native-volume-frustum.mjs';
import {veilreachProductionVP} from './veilreach/native-volume-appearance.mjs';
import {extendedIslandView,planVeilreachFlightStream,planVeilreachRetirement,veilreachFlightLookahead} from './veilreach/flight-stream.mjs';
import {createVeilreachNearbyTerrain} from './veilreach/nearby-terrain.mjs';
import {createMiningTrace} from './mining-trace.mjs';
import {createSurfaceApertureDemand} from './surface-aperture-demand.mjs';
import {createNearNaturalDemand} from './near-natural-ground-demand.mjs';
import {createMobSourceRevision,createShelterSourceRevision,markMobSourceMutation,publishMobSceneryCollision,retireMobSceneryCollision} from './mobs/source-edit-epoch.mjs';
import {openStockCoppermarketShelter} from './civilization/ordinary-coppermarket-shelter.mjs';
import {buttonMushroomInstancePrefix,buttonMushroomScene,hasButtonMushroomForaging} from './age-of-harvest/button-mushroom-sites.mjs';
import {buildCreativeCatalog} from './creative-integration/creative-catalog.mjs';
import {installCreativeInventory} from './creative-integration/creative-inventory.mjs';
import {createCreativeHistory} from './creative-integration/creative-history.mjs';
import {replayCreativeVoxelBatch} from './creative-integration/creative-voxel-batch.mjs';
import {DUPLICATIVE_RPG_MODE,GAME_MODES,persistWorldGameMode,readWorldGameMode,resolveGameMode} from './duplicative-rpg/game-mode.mjs';
import {activeDuplicativeSeed,createStockDuplicativeSlot,duplicativeLifePorts,openSelectedDuplicativeSlot,selectDuplicativeSeed} from './duplicative-rpg/stock-world-slots.mjs';
import {TemporalMinimap} from './duplicative-rpg/minimap.mjs';
import {frontierAchievementLedger} from './duplicative-rpg/receipts.mjs';
import {frontierFaunaCombatLedger,openFrontierFaunaCombat} from './duplicative-rpg/frontier-fauna-combat.mjs';
import {LIVE_CREATURE_DRAW_DISTANCE,LIVE_CREATURE_DRAW_LIMIT} from './mobs/live-projectile-budget.mjs';
import {VoxelWorld,BLOCK,BODY_RADIUS,BODY_HEIGHT,CHUNK_SIZE,chunkCoord,chunkWindow,terrainHeight,meshChunk,prepareChunkMesh,raycast,outlineVertices,collides,worldKey} from './voxel.mjs';
import {MIMIC_COFFER_MODEL} from './forgotten-depths/deceptions.mjs';
import {WORLD_MIN_Y,WORLD_MAX_Y,sectionForY,sectionWindow,surfaceOpeningNearby,sectionChunkRadius,verticalEditSections,depthMeshKey} from './depth.mjs';
import {createSharedMeshBlockReader,meshDepthSection} from './depth-mesh.mjs';
import {GALLERY_CONSTRUCTION_LIMITS} from './living-underworld/entrance-mesh-costs.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './civilization/village-road.mjs';
import {isRegisteredSchoolVisit} from './civilization/ordinary-registered-school.mjs';
import {settlementClassForSite,settlementLandmarkId} from './civilization/settlement-identity.mjs';
import {enableOrdinarySettlementSlot, readOrdinarySettlementIndex, describeOrdinarySettlementLocation,
  storeOrdinarySettlementLocation, verifyOrdinarySettlementLocation, recoverOrdinarySettlementPlacement} from './civilization/ordinary-settlement-index.mjs';
import {PHYSICAL_MAX_Y,runtimeSectionForY,runtimeSectionBounds,runtimeMeshKey,runtimeEditSections,physicalBodyRegions,upperOccupancyRevision,upperOccupancy} from './world-height.mjs';
import {openAdmittedInstitutionStream,admittedGroundOverlayContext} from './civilization/admitted-institution-stream-priority.mjs';
import {createAtomicSourceOverlayRenderer} from './civilization/atomic-source-overlay-renderer.mjs';
import {planHeightStream,needsNormalStockSelectionWitnessRefresh,surfaceTurnExchange,surfaceGroundTurnExchange,surfaceAperturePairExchange,surfaceNaturalGroundTurnExchange,surfaceGroundPrioritySignature,surfaceVisiblePrioritySignature,pickVisibleAuthoredUpperQueue} from './world-height-stream.mjs';
import {UPPER_GPU_OWNERS,SURFACE_CONSTRUCTION_GPU_OWNERS,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,admitUpperGpuBatch,upperGpuStats,validateUpperSectionGeometry,createUpperBatchBuilder,terrainGpuChunkBytes,hasSharedGroundStyleIndex} from './world-height-budget.mjs';
import {DEFAULT_WORLD_SEED,SELECTED_SEED_KEY,LEGACY_WORLD_KEY,worldSeedFromText,worldSlotKey} from './seeds.mjs';
import {SKY_VERTEX_SHADER,SKY_FRAGMENT_SHADER,refineTwilightShader} from './sky.mjs';
import {sampleSkyAtmosphere,projectSunToScreen} from './sky-atmosphere.mjs';
import {loadLunarEpoch,sampleLunarAge,sampleThreeMoons,S3_LUNAR_CONTRACT} from './sky-moons.mjs';
import {sampleS4Sky,SKY_S4_CONTRACT} from './sky-stars.mjs';
import {sampleS5Events,S5_EVENT_CONTRACT} from './sky-events.mjs';
import {hasValidatedFourBiomeProfile,resolveS6Biome,sampleS6BiomeSky,
  S6_SKY_CONTRACT} from './sky-biome-adapter.mjs';
import {hasValidatedV6SkyProfile,resolveV6SkyBiome} from './sky-v6-adapter.mjs';
import {SKY_DAY_MS,SKY_DAY_TARGET_MS,SKY_NIGHT_TARGET_MS,
  loadSkyClock,normalizeSkyPhase,sampleSkyClock,selectSkyClockTime,formatSkyTime} from './world-clock.mjs';
import {STORYBOOK_MATERIAL_FRAGMENT_SHADER} from './storybook-materials.mjs';
import {VEILREACH_DEEPSTONE_ART} from './veilreach/native-volume-material-art.mjs';
import {clampLook,forwardVector,compassDegrees,MAX_PITCH} from './camera.mjs';
import {normalizedStick,safePointerDelta,stickLookDelta,selectedLookMode,isWorldControlTarget,touchMovementX,touchCameraX} from './input.mjs';
import {chunkKey,editAffectedChunks} from './chunks.mjs';
import {desertSeamEditAffectedChunks} from './manual-biomes/desert-seam-invalidation.mjs';
import {calculateGripWidth,normalizeControlSize} from './layout.mjs';
import {newPlayer,stepPlayer,findSafeSpawn,waterImmersion} from './physics.mjs';
import {applyBlockAction,inspectBlockTarget,intersectsPlayerBlock,BLOCK_NAMES} from './blocks.mjs';
import {BIOME130_REGISTERED_IDS,biome130Block} from './biome130-registry.mjs';
import {Pack2LiveWorld,loadPack2LiveWorld,savePack2LiveWorld,pack2ExportBundle,pack2ImportBundle} from './pack2-world.mjs';
import {PACK2_LIVE_IDS,PACK2_LIVE_NAMES,isPack2LiveId,pack2IsHinged,
  pack2NormalizeState,pack2CycleState,pack2WaterSectionVertices,
  pack2BodyIntersects,pack2FoldingDoorPair} from './pack2-integration.mjs';
import {recordWorldEditFeedback,sampleWorldEditFeedback} from './edit-feedback.mjs';
import {naturalCaveCorridor,updateCaveDiscovery} from './exploration-cues.mjs';
import {assertMountainV8WriteIdentity,authoredTerrainSlotKey,authoredTerrainSlotRecord,loadWorldSafe,saveWorldSafe,importWorldData,saveFingerprint,settlementEarthworksPlanKey,MAX_IMPORT_BYTES} from './persistence.mjs';
import {FourRegionWorld,M2_FOUR_REGION_GENERATOR,M5_EXPERIMENTAL_GENERATOR,M6_BALANCED_GENERATOR,M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR,M8_MOUNTAIN_GENERATOR,isEnvironmentGenerator,canAdmitCombinedRandomSeed,surveyCombinedRandomSeed} from './manual-biomes/profile-world.mjs';
import {ensureM5OfflineCache} from './manual-biomes/m5-offline-registration.mjs';
import {isUnclaimedWorldSeed,loadFourRegionWorld,readFourRegionProfile} from './manual-biomes/profile-storage.mjs';
import {M2_WORLD_MODE,planM2WorldChoice,openM2World,saveM2World,
  exportM2World,inspectM2WorldExport,inspectSnapshotWorld} from './manual-biomes/m2-runtime-bridge.mjs';
import {FrameHistory,createRendererFlightCapture,gripClearance,probeTemporaryStorage,formatPreflightReport} from './preflight.mjs';
import {installGameplayRecorder} from './gameplay-recorder.mjs';
import {mountWorldEditSound} from './polish/sound/live-edits.mjs';
import {mountWorldEditParticles} from './polish/particle/live-edits.mjs';
import {createCameraEffects} from './polish/camera/effects.mjs';
import {permitsRenderPitch} from './polish/camera/view-guard.mjs';
import {mountFixedPhoto} from './polish/photo/live.mjs';
import {GAME_RELEASE,installGameUpdater} from './app-update.mjs';
import {openCombinedVillagePlayLease,reviewedSettlementReservationKey,villagePlacementWitnessKey,withReviewedSettlementStartup}
  from './civilization/placement-owner.mjs';
import {readManual14ConstructionFence} from './builder-assets/manual14-expanded-documents.mjs';
import {hasManual14ExpandedImage} from './builder-assets/manual14-expanded-store.mjs';
import {createLiveMobSession} from './mobs/live-game.mjs';
import {createNeedlewatchLiveEncounter} from './age-of-integration/needlewatch-live-encounter.mjs';
import {buildNeedlewatchWardenModel} from './veilreach-expansion/needlewatch-warden.mjs';
import {createFrontierLiveArena} from './age-of-integration/frontier-live-arena.mjs';
import {openLeasedLiveMobSession} from './mobs/leased-live-game.mjs';
import {adoptOrdinaryCreatureRoster,readOrdinaryCreatureRoster} from './age-of-integration/ordinary-roster-adoption.mjs';
import {createLiveMobRenderer} from './mobs/live-render.mjs';
import {getSpecies} from './mobs/species.mjs';
import {ForegroundFrameDriver,MeshFrameCadence} from './foreground.mjs';
import {GpuUploadRetry,uploadChunkBuffer,uploadChunkIndexBuffer,uploadPackedOpaqueTerrain,drawPackedOpaqueTerrain} from './gpu-recovery.mjs';
import {combineTerrainVertices,composeTerrainMesh,prepareOwnedUpperSource} from './terrain-mesh-composition.mjs';
import {composeIndexedTransparentStream,isIndexedTransparentStream,transparentStreamBytes,transparentStreamVertices} from './indexed-transparent-stream.mjs';
import {buildEconomyTerrain,buildGpuPipeline,linkedProgram,createTerrainPaletteCache} from './gpu-pipeline.mjs';
import {deleteIndexedTerrainStyle,drawIndexedTerrainStyle,indexedTerrainStyleVertex,uploadIndexedTerrainStyle} from './indexed-terrain-style-gpu.mjs';
import {refineLunarShader} from './polish/sky/lunar-shader.mjs';
import {composeTwilightStars} from './polish/sky/twilight-stars.mjs';
import {createVaultBackup,listVaultBackups,inspectVaultBackup,deleteVaultBackup} from './vault.mjs';
import {mountainV8Storage,mountainV8DatabaseFactory,V8_ACTIVE_KEY,setMountainV8Active} from './manual-biomes/mountain-v8-isolated-storage.mjs';
import {MIRROR_PREF,MirrorWriteQueue,inspectMirror,getMirrorCopy,writeMirror} from './mirror.mjs';
import {normalizeRenderPreset,bufferDimensions,RENDER_PREF} from './render-budget.mjs';
import {installExplorationMap} from './exploration-map.mjs';
import {observeFrontierWindReading,readFrontierLift} from './veilreach-expansion/windcut-lift.mjs';
import {openFrontierBotanicalWildlife,openLatticeWildlife} from './veilreach-expansion/mounted-wildlife.mjs';
import {needlebeakMoltPerch,surveyedFrontierFauna,surveyedFrontierObservationLayout,wallrunnerEncounterPerch,WALLRUNNER_SPECIES} from './veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {openWindcutKite} from './veilreach-expansion/mounted-windcut-kite.mjs';
import {GLEAMSTEP_RUSH_ID,veilreachPlant} from './veilreach/flora.mjs';
import {boundWedgeTool,frontierNativeMaterial} from './veilreach-expansion/frontier-material-sources.mjs';
import {frontierFieldVial,lightDustMarker,meadowDewResource,observeFrontierAtmosphere,
  observeLightDustSurveyPoint} from './veilreach-expansion/frontier-field-vial.mjs';
import {createG2FlightState,armG2Flight,selectG2FlightProfile,planG2FlightStep,
  holdG2Flight} from './creative-integration/g2-flight.mjs';
import {createG2ControlState,enterG2ControlOwnership,dispatchG2Control,
  clearG2Controls,resumeG2Controls,readG2ControlIntent,
  releaseG2ControlOwnership} from './creative-integration/g2-control-state.mjs';
import {inspectG2Landing,commitG2Landing} from './creative-integration/g2-landing.mjs';
import {MANUAL_FIVE_PACK_CATALOG,resolveManualFivePackAsset} from './builder-assets/manual-five-pack.mjs';
import {createManual14SavedBridge,prepareManual14MasonryRecovery} from './builder-assets/manual14-layer.mjs';
import {meshManual14Chunk} from './builder-assets/manual14-mesh.mjs';
import {describeTransparentOnlyUpload,transparentOnlyDrawReceipt} from './prestige-transparent-owner-witness.mjs';
import {uploadCompactPack1Atlas,withCompactPack1Sampling} from './builder-assets/manual-pack1-compact.mjs';
import {createManualFivePackLiveBuilder,savedPack5EditBlocker} from './builder-assets/manual-five-pack-live.mjs';
import {createPack3LiveBridge,isPack3BlockId,supportsStockPack3RoofInstancing} from './builder-assets/pack3-live.mjs';
import {createExactBrickRoofGpu,deleteExactBrickRoof,drawExactBrickRoof,uploadExactBrickRoof} from './pack5-integration/exact-brick-roof-gpu.mjs';
import {createPack3RoofInstanceGpu,deletePack3RoofInstances,drawPack3RoofInstances,pack3RoofInstanceShaders,uploadPack3RoofInstances} from './builder-assets/pack3-roof-instance-gpu.mjs';
import {withCompactPack3RoofSampling,withCompactPack3RoofVertex} from './builder-assets/pack3-roof-compaction.mjs';
import {installPack3Palette} from './builder-assets/pack3-palette.mjs';
import {exportPack3Portable,inspectPack3Portable,restorePack3Portable} from './builder-assets/pack3-portable.mjs';
import {createCaveFarWallGpu} from './manual-caves/c6-far-wall-gpu.mjs';
import * as nonblockGeometry from './nonblock/candidate-scene.mjs';
import {environmentalWaterEffects,MAX_EFFECTS,prepareCandidateEffects,prepareEnvironmentalEffects,readCandidateEffectLayout} from './nonblock/candidate-effects.mjs';
import {prepareFrostfireShrineEffects} from './frostbound/frostfire-effects.mjs';
import {planEnvironmentalScenery} from './nonblock/staged-habitats.mjs';
import {LEAF_WEAVING,SEED_EXCHANGE} from './world-ascension/aetherwilds-workplace-inventory.mjs';
import {ELDERWOOD_WORKERS} from './world-ascension/aetherwilds-workplace-actors.mjs';
import {FRONTIER_FAUNA_SEED,worldGeneratorForArchipelago,worldGeneratorForFrontierFauna} from './veilreach-expansion/frontier-archipelago-catalog.mjs';
import {FRONTIER_SCENARIO_SEED,frontierScenarioForGenerator,worldGeneratorForFrontierScenario} from './veilreach-expansion/frontier-scenario-profiles.mjs';
import {FRONTIER_ENCOUNTER_SEED,frontierEncounterForGenerator,worldGeneratorForFrontierEncounter} from './veilreach-expansion/frontier-encounter-profiles.mjs';
import {isFrontierExpeditionGenerator,FRONTIER_EXPEDITION_SEED,worldGeneratorForFrontierDungeon,
  worldGeneratorForFrontierExpedition} from './veilreach-expansion/frontier-dungeon-catalog.mjs';
import {worldGeneratorForFrontierCavern} from './veilreach-expansion/frontier-cavern-catalog.mjs';
import {hasCloudwellRimCircuit,hasHalflightCommission,hasWindfoldCommission} from './veilreach-expansion/frontier-commissions.mjs';
import {worldGeneratorForLandform} from './veilreach-expansion/frontier-landform-catalog.mjs';
import {WINDFOLD_FRAME_GENERATOR,worldGeneratorForStructure} from './veilreach-expansion/frontier-structure-catalog.mjs';
import {readMountedArchipelagoInscription} from './veilreach-expansion/frontier-archipelago-structures.mjs';
import {worldGeneratorForArchipelagoBotany} from './veilreach-expansion/frontier-botany-catalog.mjs';
import {worldGeneratorForArchipelagoForest} from './veilreach-expansion/frontier-forest-catalog.mjs';
import {ROOT_ARCHIVIST_LORE} from './world-ascension/aetherwilds-archivist-lore.mjs';
import {observeAetherwildsPedestal,openPrivateAetherwildsRelic,privateAetherwildsRodStatus} from './world-ascension/aetherwilds-relic-claim.mjs';
import {isAetherwildsRecipeOre} from './world-ascension/aetherwilds-ore.mjs';
import {aetherwildsRodFootprint,aetherwildsRodPair,aetherwildsRodVertices,observeAetherwildsRodAnchor} from './world-ascension/aetherwilds-rod.mjs';
import {observeAetherwildsSkyRoute,supportedAetherwildsLanding} from './world-ascension/aetherwilds-sky-access.mjs';
import {stageAetherwildsCrossingView} from './world-ascension/aetherwilds-crossing-view.mjs';
import {aetherwildsItemName,observeAetherwildsHarvest} from './world-ascension/aetherwilds-local-harvest.mjs';
import {aetherwildsRenewalRecords} from './world-ascension/aetherwilds-flora-renewal.mjs';
import {observeAetherwildsSeedPlot} from './world-ascension/aetherwilds-seed-propagation.mjs';
import {WIND_BELL_NAMES,WIND_BELL_SEQUENCE} from './world-ascension/aetherwilds-wind-reliquary.mjs';
import {ROOT_MAZE_CUE,ROOT_MAZE_MARKERS} from './world-ascension/aetherwilds-root-maze.mjs';

// Separate historical Cave World slots keep their original storage identity.
const CAVE_PROFILE_PREFIX='mythwrought-caves-v1-seed-';
function caveProfileStorageKey(seed){
 if(!Number.isSafeInteger(seed)||seed!==(seed|0))throw Error('Invalid cave seed');
 return CAVE_PROFILE_PREFIX+seed;
}
function rejectLegacyWorldWhereCaveExists(storage,seed){
 if(!storage||typeof storage.getItem!=='function')
  throw Error('Storage preflight required for switching worlds');
 const k=caveProfileStorageKey(seed);
 if([k,k+'.journal',k+'.backup'].some(key=>storage.getItem(key)!==null))
  throw Error('Seed '+seed+' belongs to a protected Cave World. Choose LOAD CAVE PROFILE or another seed.');
 return true;
}

const canvas=document.getElementById('scene');
const notice=document.getElementById('notice');
const status=document.getElementById('status');
const compass=document.getElementById('compass');
const seedLabel=document.getElementById('seed');
const help=document.getElementById('help');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance'});
function message(s){status.textContent=s;}
function fatal(s){notice.hidden=false;notice.textContent=s;message('3D renderer unavailable');}
// Rule #492: alternate generators exist only in loopback developer fixtures.
const loopback=['localhost','127.0.0.1'].includes(location.hostname);
const launchOptions=new URLSearchParams(location.search);
const hostedGateway=privateV123Release?await openPrivateV123Release({
  config:privateV123Release,publicKey:privateV123ReleasePublicKey,
  origin:location.origin,search:location.search,secure:globalThis.isSecureContext,
  documentRelease:document.querySelector('meta[name="mythwrought-release"]')?.content,moduleUrl:import.meta.url,
}):null;
let hostedGatewayController=null;
async function hostedGatewayWorkerRelease(){
  if(!hostedGateway)return null;
  const worker=navigator.serviceWorker?.controller;
  if(!worker||worker.state!=='activated'||worker.scriptURL!==new URL('../sw-m5.js',import.meta.url).href)return null;
  const registration=await navigator.serviceWorker.getRegistration(new URL('../',import.meta.url).href).catch(()=>null);
  if(registration?.scope!==new URL('../',import.meta.url).href||registration.active!==worker)return null;
  const result=await new Promise(resolve=>{
    const channel=new MessageChannel();
    const finish=release=>{clearTimeout(timer);channel.port1.close();resolve(release);};
    const timer=setTimeout(()=>finish(null),1000);
    channel.port1.onmessage=event=>finish(event.data);
    try{worker.postMessage('mythwrought-worker-release',[channel.port2]);}
    catch{channel.port2.close();finish(null);}
  });
  if(result!==hostedGateway.release||navigator.serviceWorker.controller!==worker)return null;
  hostedGatewayController=worker;
  return result;
}
if(hostedGateway)await hostedGatewayWorkerRelease();
const hostedGatewayCurrent=()=>hostedGatewayController!==null&&
  navigator.serviceWorker.controller===hostedGatewayController;
const civGameFixture=loopback&&launchOptions.has('civ-host-fixture');
const alphaPreview=loopback&&!civGameFixture&&!launchOptions.has('nonblock-stage')&&launchOptions.has('alpha-preview');
const stagedSnowEarthworks=alphaPreview&&launchOptions.get('snow-earthworks')==='v1';
const ordinaryAlphaAdmission={allowRotatedStairFallback:alphaPreview,
  allowSurveyedFrontierFallback:alphaPreview&&launchOptions.size===1};
const developerWorldFixtures=loopback&&!civGameFixture&&!alphaPreview&&!launchOptions.has('production-ui');
const alphaSignedSeeds=[180,-743,19,-88];
const alphaReviewedVillageSeed=27051;
const alphaReviewedExtendedVillageSeed=27070;
const alphaReviewedGleamstepVillageSeed=27206;
const alphaReviewedGleamstepSnowSeed=27193;
const alphaReviewedAlternateSnowSeed=38612;
const alphaReviewedGleamstepCitySeed=32231;
const alphaReviewedWesternTownSeed=-1247;
const alphaReviewedGleamstepVillage=alphaPreview&&launchOptions.get('civ-qualification')==='reviewed-v55';
const alphaReviewedTemperateTown=alphaPreview&&launchOptions.get('civ-qualification')==='reviewed-temperate-town';
const alphaReviewedEasternTown=alphaPreview&&launchOptions.get('civ-qualification')==='reviewed-eastern-desert-town';
const alphaReviewedProceduralSnow=alphaPreview&&launchOptions.get('civ-qualification')==='reviewed-procedural-snow';
const alphaReviewedAlternateSnow=alphaPreview&&launchOptions.get('civ-qualification')==='reviewed-procedural-snow-38612';
const reviewedStonebridleProfiles=new Map([
  ['reviewed-stonebridle-housing',{seed:28473,choice:'stonebridle-housing'}],
  ['reviewed-stonebridle-west-housing',{seed:-757,choice:'stonebridle-west-housing'}],
]);
const alphaReviewedStonebridle=alphaPreview?reviewedStonebridleProfiles.get(launchOptions.get('civ-qualification')):null;
function requestedSettlementReview(seed){
  if(alphaReviewedTemperateTown&&seed===alphaReviewedGleamstepSnowSeed)return 'temperate-town';
  if(alphaReviewedEasternTown&&seed===alphaReviewedWesternTownSeed)return 'eastern-desert-town';
  if(alphaReviewedProceduralSnow&&seed===alphaReviewedGleamstepSnowSeed)return 'procedural-snow';
  if(alphaReviewedAlternateSnow&&seed===alphaReviewedAlternateSnowSeed)return 'procedural-snow-38612';
  if(alphaReviewedStonebridle&&seed===alphaReviewedStonebridle.seed)return alphaReviewedStonebridle.choice;
}
const alphaReviewedDesertSchool=alphaReviewedGleamstepVillage&&launchOptions.get('civ-extension')==='desert-schoolhouse';
const newWorldGenerator=alphaPreview?WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR:WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
const newWorldLabel=alphaPreview?'CREATE NEW ALPHA PREVIEW WORLD':'CREATE NEW WORLD with all current released systems';
const alphaVerdantGateway=alphaPreview?regionalAetherwildsGateway(launchOptions.get('aetherwilds-qualification')):null;
const alphaFrontierExpedition=alphaPreview?worldGeneratorForFrontierExpedition(launchOptions.get('frontier-expedition')):null;
const alphaFrontierFauna=alphaPreview?worldGeneratorForFrontierFauna(launchOptions.get('frontier-fauna')):null;
const alphaFrontierScenario=alphaPreview?worldGeneratorForFrontierScenario(launchOptions.get('frontier-scenario')):null;
const alphaFrontierEncounter=alphaPreview?worldGeneratorForFrontierEncounter(launchOptions.get('frontier-encounter')):null;
async function unusedCombinedSeed(storage,currentSeed){
  const isolated=mountainV8Storage(storage);
  const available=seed=>seed!==DEFAULT_WORLD_SEED&&seed!==currentSeed&&
    isUnclaimedWorldSeed(storage,seed)&&isUnclaimedWorldSeed(isolated,seed);
  if(alphaPreview){
    if(alphaFrontierExpedition&&available(FRONTIER_EXPEDITION_SEED)&&
       canAdmitCombinedRandomSeed(FRONTIER_EXPEDITION_SEED,alphaFrontierExpedition))
      return {seed:FRONTIER_EXPEDITION_SEED};
    if(alphaFrontierFauna&&available(FRONTIER_FAUNA_SEED)&&canAdmitCombinedRandomSeed(FRONTIER_FAUNA_SEED,alphaFrontierFauna))
      return {seed:FRONTIER_FAUNA_SEED};
    if(alphaFrontierScenario&&available(FRONTIER_SCENARIO_SEED)&&
       canAdmitCombinedRandomSeed(FRONTIER_SCENARIO_SEED,alphaFrontierScenario))
      return {seed:FRONTIER_SCENARIO_SEED};
    if(alphaFrontierEncounter&&available(FRONTIER_ENCOUNTER_SEED)&&
       canAdmitCombinedRandomSeed(FRONTIER_ENCOUNTER_SEED,alphaFrontierEncounter))
      return {seed:FRONTIER_ENCOUNTER_SEED};
    if(alphaVerdantGateway&&available(alphaVerdantGateway.seed)&&
       canAdmitCombinedRandomSeed(alphaVerdantGateway.seed,alphaVerdantGateway.generator))
      return {seed:alphaVerdantGateway.seed};
    if(alphaReviewedEasternTown&&available(alphaReviewedWesternTownSeed)&&
       canAdmitCombinedRandomSeed(alphaReviewedWesternTownSeed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR))
      return {seed:alphaReviewedWesternTownSeed};
    if((alphaReviewedTemperateTown||alphaReviewedProceduralSnow)&&available(alphaReviewedGleamstepSnowSeed)&&
       canAdmitCombinedRandomSeed(alphaReviewedGleamstepSnowSeed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR))
      return {seed:alphaReviewedGleamstepSnowSeed};
    if(alphaReviewedAlternateSnow&&available(alphaReviewedAlternateSnowSeed)&&
       canAdmitCombinedRandomSeed(alphaReviewedAlternateSnowSeed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR))
      return {seed:alphaReviewedAlternateSnowSeed};
    if(alphaReviewedStonebridle&&available(alphaReviewedStonebridle.seed)&&
       canAdmitCombinedRandomSeed(alphaReviewedStonebridle.seed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR))
      return {seed:alphaReviewedStonebridle.seed};
    if(alphaReviewedGleamstepVillage&&available(alphaReviewedGleamstepVillageSeed)&&
       canAdmitCombinedRandomSeed(alphaReviewedGleamstepVillageSeed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR))
      return {seed:alphaReviewedGleamstepVillageSeed};
    const signedSeed=alphaSignedSeeds.find(seed=>available(seed)&&canAdmitCombinedRandomSeed(seed));
    if(signedSeed!==undefined)return {seed:signedSeed};
    if(available(alphaReviewedVillageSeed)&&canAdmitCombinedRandomSeed(alphaReviewedVillageSeed,
      newWorldGeneratorFor(alphaReviewedVillageSeed)))return {seed:alphaReviewedVillageSeed};
    if(available(GENERATED_AETHERWILDS_GATEWAY_SEED)&&canAdmitCombinedRandomSeed(GENERATED_AETHERWILDS_GATEWAY_SEED,
      newWorldGeneratorFor(GENERATED_AETHERWILDS_GATEWAY_SEED)))return {seed:GENERATED_AETHERWILDS_GATEWAY_SEED};
  }
  const sampled=new Set();
  for(let attempt=0;attempt<32;attempt++){
    const seed=crypto.getRandomValues(new Int32Array(1))[0];
    if(sampled.has(seed)||!available(seed))continue;
    sampled.add(seed);
    const generator=newWorldGeneratorFor(seed);
    if(isGeneratedDungeonGenerator(generator))
      await new Promise(resolve=>setTimeout(resolve,0));
    const admission=surveyCombinedRandomSeed(seed,generator,ordinaryAlphaAdmission);
    if(admission)return {seed,admission};
  }
  return null;
}
function newWorldGeneratorFor(seed){
  if(!alphaPreview||alphaSignedSeeds.includes(seed))return newWorldGenerator;
  if(alphaFrontierExpedition&&seed===FRONTIER_EXPEDITION_SEED)return alphaFrontierExpedition;
  if(alphaFrontierFauna&&seed===FRONTIER_FAUNA_SEED)return alphaFrontierFauna;
  if(alphaFrontierScenario&&seed===FRONTIER_SCENARIO_SEED)return alphaFrontierScenario;
  if(alphaFrontierEncounter&&seed===FRONTIER_ENCOUNTER_SEED)return alphaFrontierEncounter;
  if(alphaVerdantGateway?.seed===seed)return alphaVerdantGateway.generator;
  if(seed===SURVEYED_AETHERWILDS_GATEWAY_SEED){
    const aetherwilds=launchOptions.get('aetherwilds-qualification');
    if(aetherwilds==='surveyed')return WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR;
    if(aetherwilds==='wildlife')return WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR;
    if(aetherwilds==='dreamwood')return WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR;
    if(aetherwilds==='fungal-trial')return WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR;
    if(aetherwilds==='verdant-wildlife')return WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR;
    if(aetherwilds==='fungal-wildlife')return WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR;
    if(aetherwilds==='seed-propagation')return WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR;
    if(aetherwilds==='golden-counterweight')return WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR;
    if(aetherwilds==='dreadmire-shadow')return WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR;
    if(aetherwilds==='regional-wildlife')return WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR;
    if(aetherwilds==='prismatic-wildlife')return WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR;
    if(aetherwilds==='elderwood-wildlife')return WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR;
    if(aetherwilds==='prism-and-mire')return WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR;
    if(aetherwilds==='wind-reliquary')return WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR;
    if(aetherwilds==='silver-willow')return WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR;
    if(aetherwilds==='verdant-stone')return WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR;
  }
  if(requestedSettlementReview(seed))return WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  if(launchOptions.get('frontier-material')==='windfold-frame')return WINDFOLD_FRAME_GENERATOR;
  if(alphaReviewedGleamstepVillage&&(seed===alphaReviewedGleamstepVillageSeed||
      seed===alphaReviewedGleamstepSnowSeed||seed===alphaReviewedGleamstepCitySeed||seed===alphaReviewedWesternTownSeed))
    return WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  const botanyGenerator=worldGeneratorForArchipelagoBotany(launchOptions.get('frontier-botany'));
  if(botanyGenerator)return botanyGenerator;
  const forestGenerator=worldGeneratorForArchipelagoForest(launchOptions.get('frontier-forest'));
  if(forestGenerator)return forestGenerator;
  const cavernGenerator=worldGeneratorForFrontierCavern(launchOptions.get('frontier-cavern'));
  if(cavernGenerator)return cavernGenerator;
  const frontierDungeonGenerator=worldGeneratorForFrontierDungeon(launchOptions.get('frontier-dungeon'));
  if(frontierDungeonGenerator)return frontierDungeonGenerator;
  const archipelagoGenerator=worldGeneratorForArchipelago(launchOptions.get('frontier-archipelago'));
  if(archipelagoGenerator)return archipelagoGenerator;
  const landformGenerator=worldGeneratorForLandform(launchOptions.get('frontier-landform'));
  if(landformGenerator)return landformGenerator;
  const structureGenerator=worldGeneratorForStructure(launchOptions.get('frontier-structure'));
  if(structureGenerator)return structureGenerator;
  const frontier=launchOptions.get('frontier-qualification');
  const spillwayGenerator=worldGeneratorForFrontierSpillway(frontier);
  if(spillwayGenerator)return spillwayGenerator;
  if(frontier==='surveyed')return WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
  if(frontier==='hollow')return WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR;
  if(frontier==='hollow-lanterncap')return WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR;
  if(frontier==='needlewalk')return WORLD_ASCENSION_NEEDLEWALK_GENERATOR;
  if(frontier==='needlewatch-relay')return WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR;
  if(frontier==='needlewalk-vault')return WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR;
  if(frontier==='gleamstep-lens')return WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR;
  if(frontier==='windfold-archipelago')return WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR;
  if(frontier==='windfold-cavern')return WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR;
  if(frontier==='lattice-sound')return WORLD_ASCENSION_LATTICE_SOUND_GENERATOR;
  if(frontier==='lattice-groundcover')return WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR;
  if(frontier==='harbors-underquay')return WORLD_ASCENSION_HARBORS_UNDERQUAY_GENERATOR;
  if(frontier==='obsidian-steps')return WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR;
  if(frontier==='cloudwell-tube')return WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR;
  if(frontier==='cloudwell-ring')return WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR;
  if(frontier==='lattice-wildlife')return WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR;
  const outerVerdant=regionalAetherwildsGateway('outer-verdant-gateway');
  if(frontier===null&&outerVerdant.seed===seed)return outerVerdant.generator;
  const primaryVerdant=regionalAetherwildsGateway('verdant-gateway');
  if(frontier===null&&primaryVerdant.seed===seed&&!launchOptions.has('aetherwilds-qualification'))
    return primaryVerdant.generator;
  const alternateVerdant=regionalAetherwildsGateway('alternate-verdant-gateway');
  if(frontier===null&&alternateVerdant.seed===seed&&!launchOptions.has('aetherwilds-qualification'))
    return alternateVerdant.generator;
  if(frontier===null&&seed===SURVEYED_AETHERWILDS_GATEWAY_SEED&&
     !launchOptions.has('aetherwilds-qualification'))return ordinaryAlphaAdmission.allowSurveyedFrontierFallback?
    WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR:WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR;
  if(frontier===null&&seed===NATURAL_FRONTIER_GATEWAY.seed&&ordinaryAlphaAdmission.allowSurveyedFrontierFallback&&
     !launchOptions.has('aetherwilds-qualification'))return NATURAL_FRONTIER_GATEWAY.generator;
  if(frontier===null&&reviewedBrassfanCatalog(seed))return WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  if(seed===GENERATED_AETHERWILDS_GATEWAY_SEED)return WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR;
  if(seed===alphaReviewedVillageSeed)return WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  if(seed===alphaReviewedExtendedVillageSeed)return WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  if(frontier===null)return ordinaryAlphaAdmission.allowSurveyedFrontierFallback?
    WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR:WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  if(frontier==='gleamstep-ecology')return WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  return frontier==='gleamstep'?
    WORLD_ASCENSION_GLEAMSTEP_GENERATOR:WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR;
}
if(!gl)fatal('This browser does not provide WebGL2. A compatible iPhone or desktop browser is required.');
else if(civGameFixture)void startCivGameFixture();
else if(hostedGateway||loopback&&(alphaPreview||launchOptions.has('forgotten-depths-fixture')))
  void Promise.all([import('./forgotten-depths/closed-v41-entrance.mjs'),import('./forgotten-depths/render-models.mjs')])
    .then(([{mountClosedV41Entrance},{createDungeonRenderModels,createMimicCofferModel}])=>{
      const models=new Map(Object.entries(createDungeonRenderModels()));
      models.set(MIMIC_COFFER_MODEL,createMimicCofferModel());
      if(hostedGateway)return startLatestProductionWorld((world,storage)=>hostedGatewayCurrent()&&matchesPrivateV123World(hostedGateway,world)?mountClosedV41Entrance(world,storage):world,models);
      if(!alphaPreview)return start(null,null,mountClosedV41Entrance,models);
      return startLatestProductionWorld((world,storage)=>isAetherwildsRelicGenerator(world.base.generationProfile.generator)?
        mountClosedV41Entrance(world,storage):world,models);
    })
    .catch(error=>fatal('Forgotten Depths candidate unavailable. '+error.message));
else if(loopback&&
    new URLSearchParams(location.search).has('nonblock-stage')){
  const url=new URL(location.href);
  let layout;
  try{layout=nonblockGeometry.readCandidateLayout(url);}
  catch(error){console.warn('Nonblock staging layout disabled',error);}
  const offline=url.searchParams.get('nonblock-offline')==='1';
  let effects=null;
  if(layout&&url.searchParams.has('nonblock-fx')){
    try{effects=prepareCandidateEffects(readCandidateEffectLayout(url));}
    catch(error){console.warn('Nonblock staging effects disabled',error);}
  }
  start(layout?{layout,offline,effects}:null);
}else void startLatestProductionWorld();

async function startCivGameFixture(){
  function paused(reason){
    canvas.dataset.civHost=reason;
    notice.hidden=false;
    notice.textContent='Civilization fixture paused · '+reason;
    message('Civilization save remains protected');
  }
  try{
    const {mountCivGameFixture}=await import('./civilization/game-host-fixture.mjs');
    const result=await mountCivGameFixture({storage:window.localStorage,indexedDB:globalThis.indexedDB,
      locks:navigator.locks,hostname:location.hostname,requestedSeed:new URL(location.href).searchParams.get('civ-seed')},async host=>{
      start(null,host);
      canvas.dataset.civHost='active';
      window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
      await new Promise(resolve=>window.addEventListener('pagehide',()=>resolve(),{once:true}));
      return {ok:true,state:'closed'};
    });
    if(!result.ok)paused(result.state);
  }catch(error){paused(String(error.message||error));}
}

async function openSavedSnowEarthworks(storage,seed,profile){
  if(!profile?.settlementEarthworks){
    if(storage.getItem(settlementEarthworksPlanKey(seed))!==null)
      throw Error('Saved Snow earthworks has no verified native profile');
    return;
  }
  const {readSavedSettlementEarthworks}=await import('./civilization/settlement-earthworks-preview.mjs');
  const terrain=await readSavedSettlementEarthworks(storage,profile);
  if(loadWorldSafe(storage,seed).source==='new')throw Error('Snow earthworks world has no verified initial save');
  return terrain;
}

async function verifySnowEarthworksDestination(storage,seed,profile){
  const authoredTerrain=await openSavedSnowEarthworks(storage,seed,profile);
  if(authoredTerrain)openM2World(storage,planM2WorldChoice(String(seed)),{authoredTerrain});
}

async function openStockCombinedPlayLease(raw,seed,verifyCurrent){
  const storage=mountainV8Storage(raw);
  const witness=villagePlacementWitnessKey(seed),reservation=reviewedSettlementReservationKey(seed);
  let preparedTerrain;
  if(storage.getItem(reservation)!==null||storage.getItem(witness)!==null){
    notice.setAttribute('role','status');
    notice.textContent='Checking the settlement save…';
    notice.hidden=false;
    try{
      const pending=storage.getItem(reservation);
      const generator=readFourRegionProfile(storage,seed)?.profile.generator;
      const authored=pending!==null&&(await import('./civilization/reviewed-authored-source.mjs')).reviewedAuthoredReservationVersion(seed,generator,pending);
      if(authored){
        notice.textContent='Preparing reviewed settlements…';
        const {finishReviewedAuthoredStartup}=await import('./civilization/reviewed-authored-startup.mjs');
        const result=await finishReviewedAuthoredStartup({storage:raw,indexedDB:globalThis.indexedDB,seed,generator,
          reservation:pending,verifyCurrent});
        if(!result.ok&&!(result.state==='startup-changed'&&storage.getItem(reservation)===null))
          throw Error('Settlement preparation paused ('+result.state+'). Reload to retry');
        preparedTerrain=result.authoredTerrain;
      }else await withReviewedSettlementStartup(seed,()=>{
        if(!verifyCurrent())throw Error('Selected world changed. Reload to reopen it.');
        return recoverStockCombinedSettlement({raw,storage,seed,verifyCurrent,witness,reservation});
      });
    }finally{
      notice.hidden=true;
      notice.textContent='';
      notice.setAttribute('role','alert');
    }
  }
  if(alphaReviewedDesertSchool&&seed===alphaReviewedGleamstepCitySeed&&
     readFourRegionProfile(storage,seed)?.profile.generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR){
    const {openReviewedDesertSchool}=await import('./civilization/reviewed-desert-school.mjs');
    const extended=await withReviewedSettlementStartup(seed,()=>openReviewedDesertSchool({
      storage:raw,indexedDB:globalThis.indexedDB,verifyWriteAuthority:()=>verifyCurrent(),
    }));
    if(!extended.ok)throw Error('Original schoolhouse preparation paused ('+extended.state+'). The reviewed city is still available');
  }
  if(!verifyCurrent())throw Error('Selected world changed. Reload to reopen it.');
  const descriptorKey=authoredTerrainSlotKey(seed),storedDescriptor=storage.getItem(descriptorKey);
  const profile=readFourRegionProfile(storage,seed)?.profile;
  const generator=profile?.generator;
  const expansion=readManual14ConstructionFence(storedDescriptor,{seed,generator});
  const descriptor=expansion?expansion.legacyAuthoredTerrain:storedDescriptor;
  const groupedGates=descriptor!==null&&seed===-88&&generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR&&
    (await import('./civilization/reviewed-authored-source.mjs')).reviewedAuthoredDescriptorVersion(seed,generator,descriptor)===2;
  const lease=await openCombinedVillagePlayLease({storage:raw,seed,exclusive:groupedGates||Boolean(expansion)});
  try{
    if(storage.getItem(descriptorKey)!==storedDescriptor||!verifyCurrent())throw Error('World changed before the save lock opened.');
    if(profile?.settlementEarthworks||storage.getItem(settlementEarthworksPlanKey(seed))!==null){
      const authoredTerrain=await openSavedSnowEarthworks(storage,seed,profile);
      if(!lease.isCurrent()||!verifyCurrent()||storage.getItem(descriptorKey)!==storedDescriptor)
        throw Error('Selected Snow earthworks world changed during verification');
      return Object.freeze({...lease,authoredTerrain});
    }
    if(!expansion&&hasManual14ExpandedImage(storage,seed))
      throw Error('World requires its verified expanded construction fence');
    let active=lease;
    if(expansion){
      const {openExpandedManual14World}=await import('./civilization/manual14-expanded-world.mjs');
      const expandedManual14=await openExpandedManual14World(storage,{seed,generator,constructionFence:storedDescriptor,
        hasWriteAuthority:()=>lease.isCurrent()&&(verifyCurrent()||raw.getItem(V8_ACTIVE_KEY)==='1'&&
          storage.getItem(SELECTED_SEED_KEY)===String(seed))});
      active=Object.freeze({...lease,expandedManual14});
    }
    if(descriptor===null){
      if(isWorldAscensionGenerator(generator)){
        const {hasReviewedAuthoredReceiptPairs}=await import('./civilization/reviewed-authored-startup.mjs');
        if(await hasReviewedAuthoredReceiptPairs({indexedDB:globalThis.indexedDB,seed,
          generator,isCurrent:()=>lease.isCurrent()&&verifyCurrent()}))
          throw Error('World requires its saved authored terrain reference');
      }
      if(generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR){
        const {hasBarracksBrickBindingSeed,readBarracksBrickBinding}=await import('./civilization/barracks-brick-binding.mjs');
        if(hasBarracksBrickBindingSeed(seed,generator)){
          const barracksBrickBinding=await readBarracksBrickBinding({indexedDB:globalThis.indexedDB,seed,generator,
            isCurrent:()=>lease.isCurrent(),verifySelection:verifyCurrent});
          if(barracksBrickBinding)return Object.freeze({...active,barracksBrickBinding});
        }
      }
      if(seed===2131249359&&generator===WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR){
        const {readMiragePartitionBinding}=await import('./civilization/sunford-mirage-partitions.mjs');
        const miragePartitionBinding=await readMiragePartitionBinding({indexedDB:globalThis.indexedDB,seed,generator,
          isCurrent:()=>lease.isCurrent(),verifySelection:verifyCurrent});
        if(miragePartitionBinding)return Object.freeze({...active,miragePartitionBinding});
      }
      return active;
    }
    if(!groupedGates&&preparedTerrain&&verifyCurrent()&&descriptor===authoredTerrainSlotRecord(preparedTerrain))
      return Object.freeze({...active,authoredTerrain:preparedTerrain});
    const {openReadyReviewedAuthoredSlot}=await import('./civilization/reviewed-authored-startup.mjs');
    const ready=await openReadyReviewedAuthoredSlot({storage:raw,indexedDB:globalThis.indexedDB,seed,
      generator,isCurrent:()=>lease.isCurrent()&&verifyCurrent(),worldStorage:active.expandedManual14?.storage});
    if(!ready)throw Error('World requires its verified settlement source and receipts');
    if(!groupedGates)return Object.freeze({...active,authoredTerrain:ready.authoredTerrain});
    const {openReviewedWallGates}=await import('./civilization/reviewed-wall-gates.mjs');
    const wallGates=openReviewedWallGates(ready);
    if(!wallGates)throw Error('World requires its verified original city gates');
    return Object.freeze({...active,authoredTerrain:ready.authoredTerrain,wallGates});
  }catch(error){lease.close();throw error;}
}

async function recoverStockCombinedSettlement({raw,storage,seed,verifyCurrent,witness,reservation}){
  const pending=storage.getItem(reservation);
  let generator;
  if(pending!==null||storage.getItem(witness)!==null){
    generator=readFourRegionProfile(storage,seed)?.profile.generator;
    if(!isWorldAscensionGenerator(generator))throw Error('Settlement recovery could not verify the world profile');
  }
  const reviewed=pending!==null?await import('./civilization/reviewed-settlement-startup.mjs'):null;
  if(reviewed&&!reviewed.matchesReviewedSettlementReservation(seed,generator,pending))
    throw Error('New settlement reservation does not match the world profile');
  if(storage.getItem(witness)!==null){
    const {recoverCombinedVillagePlacement}=await import('./civilization/service-placement.mjs');
    const host={storage:raw,indexedDB:globalThis.indexedDB,seed,generator,
      verifyWriteAuthority:identity=>identity.seed===seed&&identity.generator===generator&&verifyCurrent()};
    let result=await recoverCombinedVillagePlacement(host);
    const ordinary=result.ok?null:readOrdinarySettlementIndex(storage,seed,generator);
    if(ordinary?.sites.length){
      const {openOrdinaryDesertProduction}=await import('./civilization/ordinary-desert-production.mjs');
      const {catalog}=await openOrdinaryDesertProduction();
      const resumed=await recoverOrdinarySettlementPlacement(host,ordinary.sites,catalog);
      if(resumed.ok)result=resumed;
    }
    if(!result.ok&&seed===alphaReviewedGleamstepCitySeed&&generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR){
      const {openReviewedDesertSchool}=await import('./civilization/reviewed-desert-school.mjs');
      const recovered=await openReviewedDesertSchool({...host,recoverOnly:true});
      if(recovered.ok)result=recovered;
    }
    if(!result.ok&&(generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR||isGeneratedDungeonGenerator(generator))){
      const {recoverNewReviewedSettlement}=reviewed??await import('./civilization/reviewed-settlement-startup.mjs');
      const resumed=await recoverNewReviewedSettlement(host);
      if(resumed?.ok)result=resumed;
    }
    if(!result.ok)throw Error(result.state==='receipt-unverified'?
      'World settlement recovery needs its exact saved receipt':'World settlement recovery paused ('+result.state+')');
  }
  if(pending!==null){
    const result=await reviewed.placeNewReviewedSettlement({
      storage:raw,seed,generator,reservation:pending,indexedDB:globalThis.indexedDB,verifyCurrent,
      onProgress({completed,total}){
        notice.textContent='Preparing settlement '+(completed+1)+' of '+total+'…';
      },
    });
    if(!result?.ok)throw Error('New settlement preparation paused ('+(result?.state??'world-unavailable')+'). Reload to retry');
    const latest=storage.getItem(reservation);
    if(!verifyCurrent()||latest!==null&&latest!==pending)
      throw Error('New settlement reservation changed while verifying the save');
    if(latest===pending)storage.removeItem(reservation);
    if(storage.getItem(reservation)!==null)throw Error('New settlement reservation could not be retired');
  }
}

async function startLatestProductionWorld(mountForgottenDepths=null,dungeonModels=null){
  // A completely new installation gets the same combined generator as
  // NEW WORLD. Existing selections and historical saves are never migrated.
  if(developerWorldFixtures){start();return;}
  let villagePlayLease,temporal;
  try{
    const raw=window.localStorage,scope=mountainV8Storage(raw);
    if(alphaPreview&&activeDuplicativeSeed(raw)!==null){
      const invalidated=new Set();
      const dirty=(x,z)=>{
        for(const dx of [-1,0,1])for(const dz of [-1,0,1])invalidated.add(chunkKey(chunkCoord(x+dx),chunkCoord(z+dz)));
      };
      temporal=await openSelectedDuplicativeSlot({rawStorage:raw,indexedDB:globalThis.indexedDB,ports:{
        changed:(dimension,[x,,z])=>{if(dimension==='overworld')dirty(x,z);},
        columns:({dimension,columns})=>{if(dimension==='overworld')columns.forEach(([x,z])=>dirty(x,z));},
      }});
      if(temporal.slot.session.player.dimension!=='overworld')
        throw Error('The saved realm requires its stock renderer');
      start(null,null,mountForgottenDepths,dungeonModels,null,{...temporal,invalidated});
      return;
    }
    if(raw.getItem(SELECTED_SEED_KEY)===null&&raw.getItem(V8_ACTIVE_KEY)!=='1'&&
       scope.getItem(SELECTED_SEED_KEY)===null&&isUnclaimedWorldSeed(raw,DEFAULT_WORLD_SEED)){
      const [{initializeFirstMountainV8World},settlements]=await Promise.all([
        import('./manual-biomes/mountain-v8-new-world-admission.mjs'),
        alphaPreview?import('./civilization/reviewed-settlement-startup.mjs'):null
      ]);
      const initialized=await initializeFirstMountainV8World({generator:newWorldGeneratorFor,chooseSeed:unusedCombinedSeed,
        ...ordinaryAlphaAdmission,
        beforeSelection(storage,seed,generator){
          enableOrdinarySettlementSlot(storage,seed,generator);
          settlements?.reserveNewReviewedSettlement(storage,seed,generator,undefined,requestedSettlementReview(seed));
        },storage:raw});
      if(initialized.reason==='no-seed')throw Error('No safe unused world seed available');
    }
    const awaitingActivation=()=>raw.getItem(V8_ACTIVE_KEY)!=='1'&&
      raw.getItem(SELECTED_SEED_KEY)===null&&scope.getItem(SELECTED_SEED_KEY)!==null;
    if(awaitingActivation()&&isUnclaimedWorldSeed(raw,DEFAULT_WORLD_SEED)){
      // Another first launch may have published the verified slot while this
      // tab is still waiting for the separate activation marker to arrive.
      await new Promise(resolve=>{
        const deadline=setTimeout(finish,1000);
        function finish(){
          clearTimeout(deadline);
          window.removeEventListener('storage',changedSelection);
          resolve();
        }
        function changedSelection(){if(!awaitingActivation())finish();}
        window.addEventListener('storage',changedSelection);
        changedSelection();
      });
      if(awaitingActivation()&&isUnclaimedWorldSeed(raw,DEFAULT_WORLD_SEED))
        throw Error('Initial world activation is still pending. Reload after the selected world opens');
    }
    if(raw.getItem(V8_ACTIVE_KEY)==='1'){
      const selected=scope.getItem(SELECTED_SEED_KEY);
      if(selected===null)throw Error('No combined world selected');
      const current=()=>raw.getItem(V8_ACTIVE_KEY)==='1'&&scope.getItem(SELECTED_SEED_KEY)===selected;
      villagePlayLease=await openStockCombinedPlayLease(raw,worldSeedFromText(selected),current);
      if(!current())throw Error('Selected world changed in another tab. Reload to reopen it.');
    }
    start(null,null,mountForgottenDepths,dungeonModels,villagePlayLease);
  }catch(error){
    villagePlayLease?.close();
    temporal?.release();
    notice.hidden=false;notice.textContent='World creation refused: '+String(error.message||error)+'. Existing saves were not replaced.';
    message('World not created');
  }
}

function start(nonblockStage=null,developmentHost=null,mountForgottenDepths=null,dungeonModels=null,villagePlayLease=null,temporal=null){
  const rawStorage=developmentHost?.rawStorage??window.localStorage;
  const temporalSlot=temporal?.slot??null;
  const temporalView=temporalSlot?.session.view('overworld');
  const temporalPorts=temporalSlot&&duplicativeLifePorts(rawStorage,globalThis.indexedDB,
    temporalSlot.world.seed,temporalSlot.session.player.id);
  // Combined production profile uses internal storage isolation, not a player opt-in.
  const mountainEnabled=!nonblockStage;
  const isolatedMountain=!temporalSlot&&mountainEnabled&&rawStorage.getItem(V8_ACTIVE_KEY)==='1';
  // Bind once for the lifetime of this game session; no closure can retain an
  // ordinary storage writer after entering the isolated candidate.
  let destinationPlayLease=null;
  const ordinaryStorage=isolatedMountain?mountainV8Storage(rawStorage):rawStorage;
  const constructionLease=()=>destinationPlayLease??villagePlayLease;
  const currentStorage=()=>constructionLease()?.expandedManual14?.storage??ordinaryStorage;
  const localStorage=temporalPorts?.storage??developmentHost?.storage??(isolatedMountain?Object.freeze({
    get length(){return currentStorage().length;},key:index=>currentStorage().key(index),
    getItem:key=>currentStorage().getItem(key),setItem:(key,raw)=>currentStorage().setItem(key,raw),
    removeItem:key=>currentStorage().removeItem(key),
  }):ordinaryStorage);
  const rawDatabase=developmentHost?.databaseFactory??globalThis.indexedDB;
  const databaseFactory=temporalPorts?.indexedDB??(isolatedMountain?mountainV8DatabaseFactory(rawDatabase):rawDatabase);
  const authoredSnapshots=new Map();
  if(villagePlayLease?.authoredTerrain)authoredSnapshots.set(villagePlayLease.seed,villagePlayLease.authoredTerrain);
  const snapshotOptions={resolveAuthoredTerrain:seed=>authoredSnapshots.get(seed)};
  let ordinarySettling=false;
  let temporalReset=false,temporalPendingDeath=null,temporalElapsed=0;
  function requireWorldTransfer(){
    if(developmentHost)throw Error('This Civilization fixture is bound to one world');
    if(nativeDimension)throw Error('Use the Aetherwilds return rod before switching worlds.');
    if(ordinarySettling)throw Error('Wait for the nearby settlement save to finish.');
  }
  let gameplayRecorder=null;
  let photoMode=null;
  let worldEditSound=null;
  let worldEditParticles=null;
  let cameraEffects=null,cameraMotion=null;
  const cameraControl=document.getElementById('worldCameraMotion');
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let world,stockGameMode='rpg',storageReadOnly=false,recoveryNote='',caveSession=null,caveOps=null,nativeDimension=null,crossingBusy=false;
  const buttonForageEnabled=loopback&&!civGameFixture&&!nonblockStage&&
    (alphaPreview||launchOptions.has('button-mushroom-fixture'));
  let buttonForage=null,buttonForageWorld=null,buttonForageView=null;
  const combinedWorld=()=>isEnvironmentGenerator(world.base?.generationProfile?.generator);
  const hasLiveScenery=()=>!temporalSlot&&Boolean(nonblockStage||combinedWorld());
  async function enterCombinedVillageSlot(seed, enter){
    const previous=villagePlayLease;
    if(!previous)return enter();
    if(!previous.isCurrent())throw Error('World save lock closed. Reload before changing worlds.');
    if(seed===previous.seed)return enter(previous.authoredTerrain);
    const active=world;
    const current=()=>previous.isCurrent()&&villagePlayLease===previous&&world===active&&!changed;
    const lease=await openStockCombinedPlayLease(rawStorage,seed,current);
    try{
      if(!current())
        throw Error('Active world changed before the destination opened');
      if(lease.authoredTerrain)authoredSnapshots.set(seed,lease.authoredTerrain);
      destinationPlayLease=lease;
      enter(lease.authoredTerrain);
    }finally{
      destinationPlayLease=null;
      if(villagePlayLease===previous&&world!==active&&world.seed===seed){villagePlayLease=lease;previous.close();}
      else lease.close();
    }
  }
  function loadWorld(seed,authoredTerrain){
    // Legacy startup must NEVER silently reuse a seed reserved for the
    // creator's explicitly chosen new cave profile sidecar.
    rejectLegacyWorldWhereCaveExists(localStorage,seed);
    // Profiled worlds must never be restored using the old bare VoxelWorld
    // baseline, which can silently discard legacy-equivalent player edits.
    // The old loader below remains EXACT for every ordinary legacy seed.
    const storedProfile=readFourRegionProfile(localStorage,seed)?.profile;
    if(storedProfile){
      if(usesMountainV8Terrain(storedProfile.generator)!==isolatedMountain)
        throw Error('Mountain V8 profile requires its isolated storage session');
      const result=openM2World(localStorage,planM2WorldChoice(String(seed)),{authoredTerrain});
      if(result.recovered)recoveryNote=result.warning||
        'Recovered a verified four-biome profile; export a backup';
      return mountForgottenDepths?.(result.world,localStorage)??result.world;
    }
    if(isolatedMountain)throw Error('No isolated Mountain V8 world for this seed');
    const result=loadWorldSafe(localStorage,seed);
    if(!nonblockStage&&isUnclaimedWorldSeed(localStorage,seed,result)){
      if(!developerWorldFixtures)throw Error('Use NEW WORLD to create the current combined generator');
      const choice=planM2WorldChoice(String(seed),M2_WORLD_MODE.CREATE_ENVIRONMENT_V7,{confirmed:true});
      return openM2World(localStorage,choice).world;
    }
    if(result.recovered)recoveryNote=result.warning;
    const p2=loadPack2LiveWorld(localStorage,result.world);
    if(p2.recovered||p2.warning)recoveryNote=p2.warning||recoveryNote;
    return p2.world;
  }
  try{
    if(temporalSlot){
      stockGameMode=DUPLICATIVE_RPG_MODE;
      world=temporalSlot.world;
    }else{
      const choice=localStorage.getItem(SELECTED_SEED_KEY);
      const selectedSeed=choice===null?DEFAULT_WORLD_SEED:worldSeedFromText(choice);
      stockGameMode=readWorldGameMode(localStorage,selectedSeed);
      world=loadWorld(selectedSeed,villagePlayLease?.authoredTerrain);
    }
  }catch(err){
    // A damaged seed is NEVER replaced by auto-saving a fresh starter world.
    storageReadOnly=true;world=new Pack2LiveWorld(new VoxelWorld(DEFAULT_WORLD_SEED));
    recoveryNote='SAVE PROTECTION: '+err.message+' Choose a different seed or import backup.';
  }
  const allowRoofInstancing=developerWorldFixtures&&launchOptions.has('pack3-roof-instancing');
  const mountPack3=owner=>createPack3LiveBridge(owner,localStorage,{allowRoofInstancing:allowRoofInstancing||
    supportsStockPack3RoofInstancing(owner)});
  let pack3=mountPack3(world);
  let nonblockWorld,nonblockChunk,nonblockScene,nonblockBuffer,nonblockDrawKey='',nonblockVertexCount=0;
  let nonblockParents=new Set();
  let effectBuffer,effectBytes=0,effectVertexCount=0,lastEffectUpload=-Infinity,worldEffects=null;
  let frostfireAnchor=null,frostfireEffects=null;
  function retireLiveScenery(){
    retireMobSceneryCollision(nonblockWorld);
    if(nonblockBuffer)gl.deleteBuffer(nonblockBuffer);
    nonblockWorld=null;nonblockScene=null;nonblockBuffer=null;nonblockVertexCount=0;nonblockDrawKey='';
    nonblockParents.clear();effectVertexCount=0;lastEffectUpload=-Infinity;worldEffects=null;
    frostfireAnchor=null;frostfireEffects=null;
    for(const key of ['nonblockVertices','nonblockInstances','nonblockFarInstances',
      'nonblockGpuBytes','nonblockDrawCalls','nonblockEffects','nonblockEffectVertices','nonblockWaterEffects'])
      canvas.dataset[key]='0';
    canvas.dataset.nonblockTarget='';
    canvas.dataset.nonblockSaveState='unavailable';
  }

  function stagedScene(){
    if(storageReadOnly)return null;
    const streamed=combinedWorld()&&!nonblockStage?.layout.length;
    const cx=streamed?chunkCoord(player.x):0,cz=streamed?chunkCoord(player.z):0;
    const roof=streamed?terrainHeight(Math.floor(player.x),Math.floor(player.z),world.seed)-2:null;
    const caveSection=streamed&&player.feet<roof?Math.floor(player.feet/8):null;
    const ownedLadders=streamed?lighthouseSignals.flatMap(({signal})=>{
      const owner=signal.sourceLadders;
      return owner?.current()&&owner.layout.some(({anchor:[x,,z]})=>Math.abs(chunkCoord(x)-cx)<=1&&Math.abs(chunkCoord(z)-cz)<=1)?[owner]:[];
    }):[];
    const ladderLayout=ownedLadders.flatMap(owner=>owner.layout);
    const ladderKey=ladderLayout.map(p=>p.anchor.join(',')).join(';');
    const center=streamed?cx+','+cz+(caveSection===null?'':':'+caveSection)+(ladderKey?':ladders:'+ladderKey:''):null;
    if(nonblockWorld!==world||nonblockChunk!==center){
      nonblockWorld=world;
      nonblockChunk=center;
      nonblockScene=null;
      try{
        const worldId=caveSession?.profile??world.base?.generationProfile?.generator??'legacy';
        const placed=(x,y,z)=>Boolean(manual14.layer.get([x,y,z])||pack3.getAt(x,y,z)||
          pack5Builder?.layer.cell([x,y,z])||world.getPack2State?.(x,y,z));
        const environmentLayout=streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;
        const ladderAnchors=new Set(ladderLayout.map(p=>p.anchor.join(',')));
        const layout=ladderLayout.length?[
          ...ladderLayout,...environmentLayout.filter(p=>!ladderAnchors.has(p.anchor.join(','))).slice(0,Math.max(0,32-ladderLayout.length))
        ]:environmentLayout;
        nonblockScene=nonblockGeometry.createCandidateScene(world.seed,worldId,layout,{
          storage:localStorage,
          residentAt:(x,y,z)=>{if(!streamed)return true;const s=runtimeSectionForY(y);return s!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),s));},
          blockAt:(x,y,z)=>{
            if(manual14.layer.get([x,y,z])||pack3.getAt(x,y,z)||
                pack5Builder?.layer.cell([x,y,z]))return true;
            const block=world.get(x,y,z);
            return block!==BLOCK.AIR&&block!==76;
          },
          editedAt:(x,y,z)=>world.edits.has([x,y,z].join(','))||Boolean(streamed&&placed(x,y,z)),
          ...(ownedLadders.length&&{ownedAttachment:(object,cell,kind)=>ownedLadders.some(owner=>owner.allowsEditedAttachment(object,cell,kind))}),
          ...(buttonForageEnabled&&streamed&&hasButtonMushroomForaging(world)?{ownedRemoval:key=>{
            if(!key.startsWith(buttonMushroomInstancePrefix))return false;
            return buttonForageWorld!==world||!buttonForage||buttonForage.isDepleted(key);
          }}:{}),
          voxelPick:(origin,direction,maxDistance)=>{
            const voxel=raycast(world,origin,direction,maxDistance);
            const furniture=pack5Builder?.layer.raycast(origin,direction,maxDistance);
            return furniture&&(!voxel||furniture.distance<voxel.distance)?furniture:voxel;
          }
        });
        const scene=nonblockScene, loadedWorld=world;
        publishMobSceneryCollision(world,body=>!storageReadOnly&&world===loadedWorld&&
          Boolean(nonblockBuffer)&&scene.bodyIntersects(body),{streamed});
        world.stagedNonblockClimb=current=>!storageReadOnly&&world===loadedWorld&&
          Boolean(nonblockBuffer)&&scene.climbableAt(current);
      }catch(error){
        retireMobSceneryCollision(world);
        console.warn('Nonblock staging scene disabled',error);
      }
    }
    return nonblockScene;
  }

  function drawStagedScene(){
    const origin=eye();
    const direction=help.hidden?facing():null;
    const scene=stagedScene();
    const saveState=scene?(scene.recovered?'recovered':'ready'):'unavailable';
    if(canvas.dataset.nonblockSaveState!==saveState)canvas.dataset.nonblockSaveState=saveState;
    const {objects,hit}=scene?.frame(origin,direction)??{objects:[],hit:null};
    const key=objects.map(o=>o.instanceKey+(o.detail==='far'?'#far':'')).join('|');
    if(key!==nonblockDrawKey){
      const vertices=nonblockGeometry.candidateVertices(objects);
      try{
        const next=vertices.length?uploadChunkBuffer(gl,vertices):null;
        if(nonblockBuffer)gl.deleteBuffer(nonblockBuffer);
        nonblockBuffer=next;
        nonblockVertexCount=vertices.length/9;
        nonblockDrawKey=key;
        nonblockParents=new Set(objects.map(o=>o.instanceKey));
        if(combinedWorld()&&!nonblockStage?.layout.length){
          worldEffects=prepareEnvironmentalEffects(objects);
          lastEffectUpload=-Infinity;
          effectVertexCount=0;
          if(!worldEffects){canvas.dataset.nonblockEffects='0';canvas.dataset.nonblockEffectVertices='0';}
        }
      }catch(error){
        // An upload failure must not expose selectable invisible scenery.
        if(nonblockBuffer)gl.deleteBuffer(nonblockBuffer);
        nonblockBuffer=null;
        nonblockDrawKey='';
        nonblockVertexCount=0;
        worldEffects=null;effectVertexCount=0;
        canvas.dataset.nonblockDrawCalls='0';
        canvas.dataset.nonblockGpuBytes='0';
        canvas.dataset.nonblockTarget='';
        canvas.dataset.nonblockVertices='0';
        canvas.dataset.nonblockInstances='0';
        canvas.dataset.nonblockFarInstances='0';
        console.warn('Nonblock staging geometry upload failed',error);
        return null;
      }
    }
    if(nonblockBuffer){
      gl.bindBuffer(gl.ARRAY_BUFFER,nonblockBuffer);
      gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
      gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
      gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
      gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
      gl.drawArrays(gl.TRIANGLES,0,nonblockVertexCount);
      if(scene&&direction&&!exploration.isOpen())
        worldEditParticles?.canopy(world,objects,origin,direction,scene.pick,polishTerrainResident);
    }
    canvas.dataset.nonblockVertices=String(nonblockVertexCount);
    canvas.dataset.nonblockInstances=String(objects.length);
    canvas.dataset.nonblockFarInstances=String(objects.filter(o=>o.detail==='far').length);
    canvas.dataset.nonblockGpuBytes=String(nonblockVertexCount*36);
    canvas.dataset.nonblockDrawCalls=String(Number(Boolean(nonblockBuffer)));
    if(scene)stockCoppermarketShelter?.start();
    canvas.dataset.nonblockTarget=hit?.instanceKey??'';
    return hit;
  }
  function polishTerrainResident(x,y,z){
    const section=runtimeSectionForY(y);
    return section!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),section));
  }
  const emptyEffects={instances:0,vertices:new Float32Array()};
  function combineEffects(first,second){
    if(!second.instances)return first;
    if(!first.instances)return second;
    const vertices=new Float32Array(first.vertices.length+second.vertices.length);
    vertices.set(first.vertices);vertices.set(second.vertices,first.vertices.length);
    return {instances:first.instances+second.instances,vertices};
  }
  function drawStagedEffects(now,sampleEffects,waterChunks,allowFrostfire){
    if(now-lastEffectUpload>=65){
      lastEffectUpload=now;
      const parents=nonblockBuffer?nonblockParents:new Set();
      const state={seconds:now/1000,seed:world.seed,viewer:eye(),parents};
      let effects=sampleEffects?.(state)??emptyEffects;
      const nearby=allowFrostfire?world.base.frostfireNear(player.x,player.z):null;
      const anchor=nearby&&chunks.has(runtimeMeshKey(chunkCoord(nearby[0]),chunkCoord(nearby[2]),0))?nearby:null;
      if(anchor!==frostfireAnchor){
        frostfireAnchor=anchor;
        frostfireEffects=anchor?prepareFrostfireShrineEffects(world,{anchor}):null;
      }
      const fire=effects.instances<=MAX_EFFECTS-2?frostfireEffects?.(state)??emptyEffects:emptyEffects;
      effects=combineEffects(effects,fire);
      canvas.dataset.frostfireEmitters=String(fire.instances);
      canvas.dataset.frostfireVertices=String(fire.vertices.length/9);
      const water=waterChunks?.length?environmentalWaterEffects(world,waterChunks,state.viewer,MAX_EFFECTS-effects.instances):[];
      canvas.dataset.nonblockWaterEffects=String(water.length);
      if(water.length)effects=combineEffects(effects,prepareCandidateEffects(water)(state));
      const {vertices}=effects;
      effectVertexCount=vertices.length/9;
      canvas.dataset.nonblockEffects=String(effects.instances);
      canvas.dataset.nonblockEffectVertices=String(effectVertexCount);
      canvas.dataset.nonblockEffectFrame=String(now);
      if(effectVertexCount){
        effectBuffer??=gl.createBuffer();
        if(!effectBuffer){effectVertexCount=0;return;}
        gl.bindBuffer(gl.ARRAY_BUFFER,effectBuffer);
        if(vertices.byteLength>effectBytes){
          effectBytes=2**Math.ceil(Math.log2(vertices.byteLength));
          gl.bufferData(gl.ARRAY_BUFFER,effectBytes,gl.DYNAMIC_DRAW);
        }
        gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
      }
    }
    if(!effectVertexCount)return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER,effectBuffer);
    gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
    gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
    gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
    gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
    gl.drawArrays(gl.TRIANGLES,0,effectVertexCount);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  // Every supported offline profile uses the original installation scope.
  function ensureWorldOfflineCache(){
    if(developmentHost)return Promise.resolve({supported:false,reason:'Closed fixture uses its own online shell'});
    if(!nonblockStage?.offline)return ensureM5OfflineCache();
    return import('./nonblock/stage-offline.mjs').then(async ({ensureStagedOfflineCache})=>{
      const registration=await ensureStagedOfflineCache();
      return registration?{supported:true,registration}:{supported:false,reason:'Staged offline worker unavailable'};
    }).catch(error=>({supported:false,reason:String(error)}));
  }
  const shouldRegisterWorldOfflineCache=()=>{
    if(nonblockStage?.offline)return true;
    if(!(world.base instanceof FourRegionWorld))return false;
    const {generator}=world.base.generationProfile;
    return isVeilreachGenerator(generator)||
      [M5_EXPERIMENTAL_GENERATOR,M6_BALANCED_GENERATOR,M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR,M8_MOUNTAIN_GENERATOR].includes(generator);
  };
  if(shouldRegisterWorldOfflineCache())void ensureWorldOfflineCache();
  seedLabel.textContent='WORLD '+world.seed;
  canvas.dataset.gameMode=stockGameMode;
  // S1: separate per-seed clock sidecar; never modify original schema-1 saves.
  // The monotonic clock advances even while settings overlay is open.
  // S3 uses the unchanged S1 clock for sky time and a separate safe lunar epoch.
  let skyClock=loadSkyClock({seed:world.seed,storage:localStorage,
    wallNowMs:Date.now(),monoNowMs:performance.now(),allowWrites:!storageReadOnly&&!temporalSlot});
  const skyPhase=now=>temporalSlot?normalizeSkyPhase(temporalSlot.session.worldTime/1000):sampleSkyClock(skyClock,now);
  let lunarClock=loadLunarEpoch({seed:world.seed,storage:localStorage,
    wallNowMs:Date.now(),monoNowMs:performance.now(),allowWrites:!storageReadOnly});
  // Fail closed. The separately staged M5 source does not exist in this
  // branch, so default/legacy gameplay never requests it or changes color.
  let s6Source=null,s6SourceState='legacy-unchanged',s6Epoch=0;
  function refreshS6Source(){
    const ticket=++s6Epoch;
    s6Source=null;
    // Separate verified V6 authority; original V2–V5 bridge is untouched.
    if(hasValidatedV6SkyProfile(world)){
      s6SourceState='authoritative-v6-biome-source';return;
    }
    if(!hasValidatedFourBiomeProfile(world)){
      s6SourceState='legacy-unchanged';return;
    }
    s6SourceState='profile-source-unavailable';
    import('./surface-regions/regions.mjs').then(module=>{
      if(ticket!==s6Epoch)return;
      if(typeof module.surfaceBiomeAt!=='function')return;
      s6Source=module.surfaceBiomeAt;
      s6SourceState='authoritative-profile-source';
    }).catch(()=>{
      if(ticket===s6Epoch)s6SourceState='profile-source-unavailable';
    });
  }
  refreshS6Source();
  const skyClockStatus=document.getElementById('skyClockStatus');
  let lastSkyClockUiAt=-Infinity;
  function paintSkyClock(now,force=false){
    // Clock time itself is pure and continuous; S1 visual status only needs 4 Hz.
    // Avoid five unnecessary DOM mutations per rendered WebGL2 frame.
    if(!force&&now-lastSkyClockUiAt<250)return;
    lastSkyClockUiAt=now;
    const phase=skyPhase(now);
    const formatted=formatSkyTime(phase);
    canvas.dataset.skyClockPhaseMs=String(Math.floor(phase));
    canvas.dataset.skyClockCycleMs=String(SKY_DAY_MS);
    canvas.dataset.skyClockTime=formatted;
    canvas.dataset.skyClockSeed=String(skyClock.seed);
    canvas.dataset.skyClockPersistence=skyClock.persistence;
    skyClockStatus.textContent='WORLD '+skyClock.seed+' · '+formatted+
      ' · 24-MIN CYCLE RUNNING · '+(skyClock.persistence==='saved'?'SAVED':'SESSION-ONLY')+
      (skyClock.warning?' · '+skyClock.warning:'');
  }
  function reactivateSkyClock(){
    skyClock=loadSkyClock({seed:world.seed,storage:localStorage,
      wallNowMs:Date.now(),monoNowMs:performance.now(),allowWrites:!storageReadOnly});
    lunarClock=loadLunarEpoch({seed:world.seed,storage:localStorage,
      wallNowMs:Date.now(),monoNowMs:performance.now(),allowWrites:!storageReadOnly});
    refreshS6Source();
    paintSkyClock(performance.now(),true);
  }
  for(const [id,phase,description] of [
    ['skySetDay',SKY_DAY_TARGET_MS,'DAY · 12:00'],
    ['skySetNight',SKY_NIGHT_TARGET_MS,'NIGHT · 00:00']]){
    document.getElementById(id).onclick=()=>{
      if(help.hidden||temporalSlot)return;
      const now=performance.now();
      skyClock=selectSkyClockTime(skyClock,phase,{storage:localStorage,
        monoNowMs:now,wallNowMs:Date.now(),allowWrites:!storageReadOnly});
      paintSkyClock(now,true);
      message('Sky clock: '+description+' · 24-minute cycle continues'+
        (skyClock.persistence==='saved'?'':' · clock not saved'));
    };
  }
  paintSkyClock(performance.now(),true);
  const VS=withCompactPack3RoofVertex([
    '#version 300 es','precision highp float;',
    'in vec3 aPos; in vec3 aColor; in vec2 aUv; in float aMat;',
    'uniform vec3 uEye,uForward,uRight,uUp;',
    'uniform float uAspect,uTan,uVeilreachWorld;',
    'out vec3 vColor,vSkyWorld; out float vDistance; out vec2 vTextureUv; flat out int vMat,vVeilreachSky; out float vPack2Alpha;',
    'flat out vec3 vRoofAnchor,vRoofColor; flat out vec2 vRoofFaceSize; flat out int vRoofAxes;',
    'void main(){ vec3 d=aPos-uEye;',
    'float x=dot(d,uRight); float y=dot(d,uUp); float z=dot(d,uForward);',
    'vVeilreachSky=int(uVeilreachWorld>.5&&aPos.y>=35.0);',
    'gl_Position=vec4(x/(uAspect*uTan),y/uTan,1.0015*z-0.1501,z);',
    'vColor=aColor; vSkyWorld=aPos; vDistance=length(d); vTextureUv=aUv; vMat=int(floor(aMat+.001));'+
    'vPack2Alpha=fract(aMat); vRoofAnchor=aPos; vRoofColor=aColor; vRoofFaceSize=aUv; vRoofAxes=int(vPack2Alpha*32.0+.5); }'
  ].join('\n'));
  // Reserved transparent-water material 20; legacy materials stay unchanged.
  const terrainFragment=STORYBOOK_MATERIAL_FRAGMENT_SHADER
    .replace('uniform vec3 uFog;',
      'uniform vec3 uFog; uniform vec3 uSkyLight; uniform float uCaveHaze,uIslandView; in vec3 vSkyWorld;'+
      'flat in int vVeilreachSky;'+
      VEILREACH_DEEPSTONE_ART+
      'float veilreachArtFilter(vec2 uv){ vec2 footprint=fwidth(uv);'+
        'return 1.0-smoothstep(.035,.11,max(footprint.x,footprint.y)); }'+
      'float worldFog(float distanceToEye){ return smoothstep(mix(29.0,9.0,uCaveHaze),'+
        'mix(68.0+28.0*uIslandView*float(vVeilreachSky),27.0,uCaveHaze),distanceToEye); }')
    .replace('mix(vColor,uFog,distant)','mix(vColor*uSkyLight,uFog,distant)')
    .replace('mix(colored,uFog,fog)','mix(colored*uSkyLight,uFog,fog)')
    .replace('in vec2 vUv;','in vec2 vTextureUv;')
    .replace('1.0-smoothstep(10.0,38.0,vDistance)',
      'vVeilreachSky==1?(1.0-smoothstep(25.0,105.0,vDistance))*'+
        'veilreachArtFilter(vTextureUv):1.0-smoothstep(10.0,38.0,vDistance)')
    .replace('  float tile=hashCell',
      '  if(vVeilreachSky==1&&near==0.0){ outColor=vec4(mix(vColor*uSkyLight,uFog,worldFog(vDistance)),1.0); return; }\n'+
      '  float tile=hashCell')
    .replace('in float vDistance;','in float vDistance; in float vPack2Alpha;')
    .replace('void main(){',
      'void main(){ vec2 vUv=vTextureUv;'+
      'vec2 rockUv=veilreachRockUV(vSkyWorld); vec2 rockFootprint=fwidth(rockUv);'+
      'if(uArtQuality>=.5&&vVeilreachSky==1&&vMat==19){'+
      'vec3 rock=veilreachDeepstoneArt(vColor,rockUv,max(rockFootprint.x,rockFootprint.y),vDistance);'+
      'outColor=vec4(mix(rock*uSkyLight,uFog,worldFog(vDistance)),1.0); return; }'+
      'if(vMat==20){ float f=smoothstep(29.0,68.0,vDistance);'+
      'outColor=vec4(mix(vColor*uSkyLight,uFog,f),vPack2Alpha); return; }'+
      `if(vMat==${nonblockGeometry.NONBLOCK_SCENERY_MATERIAL}){ float f=smoothstep(29.0,68.0,vDistance);`+
      'outColor=vec4(mix(vColor,uFog,f),1.0); return; }'+
      'if(vMat==23){ float f=smoothstep(14.0,24.0,vDistance);'+
      'outColor=vec4(vColor,vPack2Alpha*(1.0-f)); return; }'
    ).replaceAll('smoothstep(29.0,68.0,vDistance)','worldFog(vDistance)');
  const FS=withCompactPack3RoofSampling(alphaPreview?withCompactPack1Sampling(terrainFragment):terrainFragment);
  let program,skyProgram,atPos,atColor,atUv,atMat,U,skyU,outlineBuffer,skyVao,roofInstanceGpu,styledTerrainGpu,brickRoofGpu;
  let economyTerrain,paintedTerrain;
  function economyTerrainForContext(){
    if(economyTerrain===undefined){
      try{
        economyTerrain=buildEconomyTerrain(gl,{vertex:VS,fragment:FS,uniformNames:Object.keys(U),
          attributeLocations:{aPos:atPos,aColor:atColor,aUv:atUv,aMat:atMat}});
      }catch(error){
        economyTerrain=null;
        console.warn('Economy terrain uses the original shader',error);
      }
    }
    return economyTerrain;
  }
  function roofGpuForUpload(){
    return roofInstanceGpu??=createPack3RoofInstanceGpu(gl,pack3RoofInstanceShaders(terrainFragment));
  }
  const brickRoofForUpload=()=>brickRoofGpu??=createExactBrickRoofGpu(gl,VS,FS,Object.keys(U));
  const uploadBrickRoof=packet=>uploadExactBrickRoof(gl,brickRoofForUpload(),packet,fn=>traceMeasure?traceMeasure('glExactBrickRoof',fn):fn());
  function styledTerrainForUpload(){
    if(styledTerrainGpu)return styledTerrainGpu;
    const styledProgram=linkedProgram(gl,indexedTerrainStyleVertex(VS),FS);
    const attributes={atPos:gl.getAttribLocation(styledProgram,'aPos'),atStyle:gl.getAttribLocation(styledProgram,'aStyle')};
    const uniforms=Object.fromEntries(Object.keys(U).map(name=>[name,gl.getUniformLocation(styledProgram,name)]));
    styledTerrainGpu={program:styledProgram,attributes,uniforms,sampler:gl.getUniformLocation(styledProgram,'uTerrainStyles'),
      compactSamples:gl.getUniformLocation(styledProgram,'uCompactPack1Samples')};
    return styledTerrainGpu;
  }
  function initializeGpuPipeline(){
    const lunarFragment=refineLunarShader(SKY_FRAGMENT_SHADER,{enabled:true});
    const resources=buildGpuPipeline(gl,{
      terrainVertex:VS,terrainFragment:FS,
      skyVertex:SKY_VERTEX_SHADER,skyFragment:SKY_FRAGMENT_SHADER,
      skyFragmentOverride:lunarFragment,
      skyFragmentAppearance:lunarFragment===SKY_FRAGMENT_SHADER?undefined:refineTwilightShader(lunarFragment)
    });
    program=resources.terrainProgram;skyProgram=resources.skyProgram;
    canvas.dataset.polishLunar=resources.skyRefined?'refined':'original';
    atPos=resources.atPos;atColor=resources.atColor;
    atUv=resources.atUv;atMat=resources.atMat;
    U=resources.uniforms;skyU=resources.skyUniforms;
    U.uVeilreachWorld=gl.getUniformLocation(program,'uVeilreachWorld');
    U.uIslandView=gl.getUniformLocation(program,'uIslandView');
    // Loopback Alpha only. Recreate every ephemeral mapping after context loss.
    if(alphaPreview)paintedTerrain=createTerrainPaletteCache(gl,{
      vertex:VS,fragment:terrainFragment,uniformNames:Object.keys(U),
      attributeLocations:{aPos:atPos,aColor:atColor,aUv:atUv,aMat:atMat},
      pack1:withCompactPack1Sampling,roof:withCompactPack3RoofSampling
    });
    if(alphaPreview){
      uploadCompactPack1Atlas(gl);
      gl.useProgram(program);
      gl.uniform1i(gl.getUniformLocation(program,'uCompactPack1Samples'),0);
    }
    outlineBuffer=resources.outlineBuffer;
    // The fullscreen sky uses gl_VertexID, never the terrain attribute state.
    skyVao=gl.createVertexArray();
    if(!skyVao)throw Error('WebGL sky VAO allocation failed');
    if(allowRoofInstancing)roofInstanceGpu=createPack3RoofInstanceGpu(gl,pack3RoofInstanceShaders(terrainFragment));
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  try{initializeGpuPipeline();}
  catch(error){villagePlayLease?.close();temporal?.release();fatal('Voxel/sky shader failed to initialize: '+error.message);return;}

  let caveDiscovery={inside:false,last:-Infinity,discoveries:0};
  let caveObservationWorld=null;
  let selected=BLOCK.STONE,selectedRotation=0,pack3Yaw=0;
  let pack2Selection=null;
  let outlineKey='',outlineCount=0,editFeedback=[];
  const targetInfo=document.getElementById('targetInfo');
  let lastTargetText='',dungeonGatePrompt='',puzzleCluePrompt='';
  const chunks=new Map(),pending=new Map();
  let upperOwnerCapacity=UPPER_GPU_OWNERS,wholePreview=null,wholePreviewStock=new Set(),wholePreviewFailure=null;
  const effectiveUpperOwnerCapacity=()=>wholePreview?upperOwnerCapacity:Math.max(upperOwnerCapacity,Math.min(SURFACE_CONSTRUCTION_GPU_OWNERS,upperGpuStats(chunks).owners));
  // Cave-only outer-ring opaque meshes, never scheduled in normal save profiles.
  // Keep accepted M5/legacy module graph free of cave-only imports.
  const caveFarGpu=createCaveFarWallGpu(gl);
  const name=chunkKey;
  const player=newPlayer(world);
  const copyTemporalPose=()=>{
    const {x,y:feet,z,yaw,pitch}=temporalSlot.session.player.pose;
    Object.assign(player,temporalSlot.movementState(),{x,feet,z,yaw,pitch});
  };
  if(temporalSlot)copyTemporalPose();
  let mobSession=null,mobRenderer=null,mobEnvironment=null,mobLastSave=0;
  const temporalEchoSpecies={id:'duplicative-rpg:echo'};
  function* visibleWorldActors([eyeX,eyeY,eyeZ]){
    yield* mobSession.drawEntities();
    yield* dungeonDiscovery?.mimicCofferDraw()??[];
    if(!temporalSlot)return;
    const {session}=temporalSlot;
    const range=LIVE_CREATURE_DRAW_DISTANCE,nearest=[];
    session.visitEchoes(session.player.dimension,player.x-range,player.z-range,player.x+range,player.z+range,(pose,id)=>{
      const dx=pose.x-eyeX,dy=pose.y-eyeY,dz=pose.z-eyeZ,distance=dx*dx+dy*dy+dz*dz;
      if(distance>range**2)return;
      if(nearest.length===LIVE_CREATURE_DRAW_LIMIT&&distance>=nearest.at(-1).distance)return;
      const farther=nearest.findIndex(item=>item.distance>distance);
      const index=farther<0?nearest.length:farther;
      if(index>=LIVE_CREATURE_DRAW_LIMIT)return;
      nearest.splice(index,0,{id,pose,distance});
      if(nearest.length>LIVE_CREATURE_DRAW_LIMIT)nearest.pop();
    });
    for(const {id,pose} of nearest){
      yield {id,species:temporalEchoSpecies,position:[pose.x,pose.y,pose.z],yaw:pose.yaw,
        velocity:[0,0,0],state:'active'};
    }
  }
  let dungeonEncounterRuntime=null;
  let needlewatchEncounter=null;
  let frontierLiveArena=null,frontierArenaOwner=null,frontierArenaOwnerWorld=null;
  let mobAcceptanceFrozen=false,mobAcceptanceHidden=false,mobRuntimeError=null;
  let mobWriter=null,mobWriterPending=null,mobWriterEpoch=0,mobAdoptionPending=false;
  // Rimecroft livestock feed is part of normal Alpha (no extra launch flag); canonical-roster worlds stay refused below.
  const rimecroftPreview=alphaPreview;
  let rimecroftFeedBinding=null,rimecroftFeedInFlight=false,rimecroftFeedRecovery=false,rimecroftFeedResult=null;
  const usesMobWriterLease=()=>!developmentHost&&isolatedMountain&&!caveSession&&
    (world.base?.generationProfile?.generator===WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR||
      world.base?.generationProfile?.generator===WORLD_ASCENSION_DEEP_STAIR_GENERATOR||
      world.base?.generationProfile?.generator===WORLD_ASCENSION_LOWEST_STAIR_GENERATOR||
      isAetherwildsGatewayGenerator(world.base?.generationProfile?.generator));
  let committedMobRoster=developmentHost?.canonicalRoster;
  const civCitizens=[...(developmentHost?.citizens??[])];
  let desertCityResidents=[],stockDesertCity=null,stockSettlement=null,nativeFauna=[];
  let stockCoppermarketShelter=null;
  let lighthouseSignals=[], signalPollAt=0;
  const beaconOutput=document.createElement('output');
  beaconOutput.id='lighthouseNavigationSignal';
  beaconOutput.hidden=true;
  beaconOutput.setAttribute('aria-live','polite');
  Object.assign(beaconOutput.style,{position:'fixed',top:'max(8px, env(safe-area-inset-top))',left:'50%',
    translate:'-50% 0',padding:'5px 10px',borderRadius:'5px',background:'#17252b',color:'#e8fbff',
    font:'600 12px system-ui',zIndex:'12',pointerEvents:'none'});
  document.body.append(beaconOutput);
  function tickLighthouseSignal(now){
    if(now<signalPollAt)return;
    signalPollAt=now+500;
    if(!lighthouseSignals.length||g2CreativeEnabled||!help.hidden){
      beaconOutput.hidden=true;return;
    }
    const pose={x:player.x,feet:player.feet,z:player.z,onGround:player.onGround,creative:g2CreativeEnabled};
    const [x,y,z]=eye();
    let closest;
    for(const {signal,name} of lighthouseSignals){
      if(signal.activate(pose)){
        beaconOutput.dataset.activated=name;
        message(name+' lighthouse navigation signal active');
      }
      const reading=signal.observe({x,y,z},now);
      if(reading&&(!closest||reading.distance<closest.distance))closest={...reading,name};
    }
    beaconOutput.hidden=!closest;
    if(closest){
      const text=closest.name+' lighthouse · '+String(closest.bearing).padStart(3,'0')+'° · '+closest.distance+' blocks';
      if(beaconOutput.textContent!==text)beaconOutput.textContent=text;
    }
  }
  let ordinaryStock=[],ordinaryShelters=[],ordinaryWallGates=[],ordinarySurvey=null,ordinaryDeferred=null,ordinaryCatalog=null,ordinaryProbe=0,ordinarySurveyStarts=0;
  const reviewedUpperOwnerGrants=new WeakMap();
  const institutionStreamGrants=new WeakMap();
  const institutionOverlay=createAtomicSourceOverlayRenderer(gl);
  let institutionOverlayContext=null,institutionOverlaySignature=null,institutionOverlayGrant=null,institutionOverlayStatus={reason:"inactive"},institutionOverlayDrawn=[],institutionOverlayFaults=[];
  function clearInstitutionOverlay(){institutionOverlay.clear();institutionOverlayContext=null;institutionOverlaySignature=null;institutionOverlayGrant=null;institutionOverlayStatus={reason:"inactive"};}
  function updateInstitutionOverlay(){
    institutionOverlayDrawn=[];institutionOverlayFaults=[];
    const options={wanted,chunks,extras:nearbyIslandTerrain.entries,pending,disabled:wholePreview||nativeDimension||g2Active()||graphicsLost||storageReadOnly};
    const possible=[...(institutionStreamGrants.get(world)?.values()??[])].map(grant=>admittedGroundOverlayContext(grant,world,player,options)).filter(Boolean);
    if(possible.length!==1){clearInstitutionOverlay();return;}
    const state=possible[0];institutionOverlayContext=state.ctx;
    const signature=[...wanted].sort().map(k=>k+":"+terrainGpuChunkBytes(chunks.get(k)??{count:0,waterCount:0})).join(";");
    if(!institutionOverlay.reconcile(state.ctx)||institutionOverlayGrant!==state.ctx.grant||institutionOverlaySignature!==signature){
      institutionOverlay.clear();institutionOverlayGrant=state.ctx.grant;institutionOverlaySignature=signature;
      try{const plan=state.materialize();institutionOverlayStatus=plan.plan?{...institutionOverlay.commit(plan.plan,state.ctx),stockMissingUpper:plan.missingUpper,capacityWitness:plan.capacityWitness}:plan;}catch(error){institutionOverlayStatus={reason:String(error.message??error)};}
    }
  }
  let ordinaryWorld=null,ordinaryEnabled=false,ordinaryLocations=new Map(),ordinaryRefusals=new Set(),ordinaryLastPlacement=null;
  function readOrdinaryProduction() {
    ordinaryCatalog??=import('./civilization/ordinary-desert-production.mjs')
      .then(module=>module.openOrdinaryDesertProduction()).catch(error=>{ordinaryCatalog=null;throw error;});
    return ordinaryCatalog;
  }
  let stockCommercePanel=null,stockCommerceDialog=null,stockCommerceControls=null,stockCityInventory=null,stockInventoryVenue=null;
  const redwashCitizen=civCitizens.find(citizen=>citizen.id.startsWith('citizen:redwash:'));
  const cinnabarWorker=civCitizens.find(citizen=>citizen.id.startsWith('citizen:cinnabar:'));
  const athenaeumLibrarian=civCitizens.find(citizen=>citizen.id.startsWith('citizen:twin-wing-athenaeum:'));
  const snowLibraryLibrarian=civCitizens.find(citizen=>citizen.id.startsWith('citizen:snow-library:'));
  const meltglassInnkeeper=civCitizens.find(citizen=>citizen.id.startsWith('citizen:meltglass:'));
  const saffroncupPublican=civCitizens.find(citizen=>citizen.id.startsWith('citizen:saffroncup:'));
  const avalancheHospitalHealer=civCitizens.find(citizen=>citizen.id.startsWith('citizen:avalanche-field-hospital:'));
  const connectAvalancheHospital=developmentHost?.connectAvalancheHospital;
  let avalancheHealth=null,mountAvalancheHealth=null;
  let gardenCourtHealth=null,ordinaryClinicHealth=null,ordinarySingleShopHealth=null;
  const sunshaleAttendant=civCitizens.find(citizen=>citizen.id.startsWith('citizen:sunshale:'));
  const dunefluteInnkeeper=civCitizens.find(citizen=>citizen.id.startsWith('citizen:duneflute:'));
  const frostmugInnkeeper=civCitizens.find(citizen=>citizen.id.startsWith('citizen:frostmug:'));
  const willowsettingCitizen=civCitizens.find(citizen=>citizen.id.startsWith('citizen:willowsetting:'));
  const willowchoirCitizen=civCitizens.find(citizen=>citizen.id.startsWith('citizen:willowchoir:'));
  const streetGuard=civCitizens.find(citizen=>citizen.watchHostiles);
  const townGuard=streetGuard?.id.startsWith('citizen:town-street:');
  let lastStreetGuardWarning=null;
  const hillwoodScholar=civCitizens.find(citizen=>citizen.id.startsWith('citizen:hillwood:'));
  function currentPrestigeQualification(){
    const marker=globalThis[prestigeQualificationMarker];
    if(!marker||!alphaPreview||!loopback)return {active:false,naturalBirthAllowed:true};
    const seed=world.seed,generator=(world.base?.generationProfile??world.generationProfile)?.generator;
    return qualificationEcologyStatus({hostname:location.hostname,alphaPreview,isolated:isolatedMountain,leaseCurrent:constructionLease()?.isCurrent()===true,seed,generator,index:readOrdinarySettlementIndex(ordinaryStorage,seed,generator),marker});
  }
  function resetLiveMobSession(){
    releaseLiveMobSession(false);
    mobEnvironment=null;mobRuntimeError=null;mobAcceptanceFrozen=false;mobAcceptanceHidden=false;
    const faunaClock=temporalSlot?{readTime:temporalSlot.readWorldTimeMs}:undefined;
    nativeFauna=[openLatticeWildlife(world)??openFrontierBotanicalWildlife(world),openWindcutKite(world,faunaClock),
      ...surveyedFrontierFauna(world,faunaClock)].filter(Boolean);
    const dungeonEncounter=dungeonEncounterRuntime?.world===world?dungeonEncounterRuntime:null;
    const ownerWorld=world;
    const sourceRevision=dungeonEncounter?.readRevision??createMobSourceRevision(world);
    const encounterPorts={
      world:ownerWorld,
      readPlayer:()=>world===ownerWorld&&!g2CreativeEnabled&&!nativeDimension?shrinePlayer():null,
      readEngine:()=>world===ownerWorld?mobSession?.engine:null,
      readRevision:sourceRevision,notify:message,
      resident:([x,y,z])=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y))),
    };
    needlewatchEncounter=alphaPreview?createNeedlewatchLiveEncounter({...encounterPorts,
      readRegister:()=>needlewalkRegisterWorld===ownerWorld?needlewalkRegister?.read():null}):null;
    frontierLiveArena=alphaPreview?createFrontierLiveArena({...encounterPorts,
      readCleared:()=>frontierArenaOwnerWorld===ownerWorld?frontierArenaOwner?.readCleared():null}):null;
    const frontierEncounter=needlewatchEncounter??frontierLiveArena;
    const combatSlot=temporalSlot&&wallrunnerEncounterPerch(ownerWorld)?temporalSlot:null;
    if(world.forgottenDepthsLayout&&!dungeonEncounter){
      canvas.dataset.mobWriter='pending';
      return;
    }
    const creatureGenerator=(world.base?.generationProfile??world.generationProfile)?.generator;
    const physicalSections=nativeFauna.length>0||Boolean(frontierEncounter)||!nativeDimension&&
      (isConnectedUnderworldGenerator(creatureGenerator)||creatureGenerator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR);
    const options={
      world,seed:world.seed,storage:localStorage,nativeFauna,physicalSections,
      initialHealth:temporalSlot?.health??100,
      allowNativeFauna:()=>!g2CreativeEnabled&&!nativeDimension,
      allowGatheringSettlementRead:request=>world===ownerWorld&&!storageReadOnly&&!temporalReset&&
        !document.hidden&&!graphicsLost&&help.hidden&&!exploration.isOpen()&&
        (!connectAvalancheHospital||avalancheHealth?.health.isCurrent()===true)&&
        temporalSlot?.authorizesOwnerRead('gi2:frontier-gathering',request)===true,
      ...(combatSlot&&{nativeFaunaCombat:{
        speciesId:WALLRUNNER_SPECIES,readTime:combatSlot.readWorldTimeMs,
        readLatest:()=>combatSlot.frontierFaunaStrike(),
        canReadPending:request=>world===ownerWorld&&temporalSlot===combatSlot&&
          !storageReadOnly&&!temporalReset&&!document.hidden&&!graphicsLost&&help.hidden&&!exploration.isOpen()&&
          combatSlot.authorizesOwnerRead(frontierFaunaCombatLedger,request),
      }}),
      ...(hasHalflightCommission(world.base??world)?{
        onNativeDefense:event=>{if(world===ownerWorld)frontierExpedition?.observeDefense?.(event);}
      }:{}),
      canonicalRoster:committedMobRoster,
      protectedCitizens:civCitizens,
      sourceRevision,frontierEncounter,persistEncounterActors:!dungeonEncounter&&!frontierEncounter,
      allowLivestockGrowth:()=>alphaPreview&&!g2CreativeEnabled&&!nativeDimension,
      onLivestockBirth:name=>message('New '+name+' offspring born'),
      consumeDungeonTrap:apply=>needlewalkTrap?.consumeDamage(apply)===true||
        (dungeonEncounterRuntime===dungeonEncounter&&dungeonDiscovery?.consumeTrapDamage(apply)===true),
      ...(dungeonEncounter?{
        encounterAuthority:dungeonEncounter.authority,
        readEquipment:()=>dungeonDiscovery?.read().equipment??null,
        onWeaponImpact:hit=>message(hit.weapon+' hit '+hit.name+' · '+(hit.downed?'downed':Math.ceil(hit.health)+' health')),
      }:{}),
      worldKind:caveSession?'cave':'normal',
      spawnOnFirstVisit:combinedWorld(),
      allowNaturalBirth:()=>currentPrestigeQualification().naturalBirthAllowed,
      resident:(cx,cz,section)=>chunks.has(physicalSections?runtimeMeshKey(cx,cz,section):depthMeshKey(cx,cz,section)),
      biomeAt:point=>{
        // Every genuine deep mined shaft is underground, not just the
        // separately saved opt-in Cave World profile.
        if(point[1]<-3.5)return 'cave';
        const region=hasValidatedV6SkyProfile(world)?
          resolveV6SkyBiome(world,point[0],point[2]):
          resolveS6Biome(world,point[0],point[2],s6Source);
        return region?.name??'plains';
      },
      caveAt:point=>({underground:point[1]<-3.5}),
      skyAt:point=>{
        const sunlight=mobEnvironment??sampleSkyAtmosphere(
          skyPhase(performance.now()));
        const under=point[1]<-3.5;
        return {light:under?.29:Math.max(.42,Math.min(1,sunlight.daylight)),
          dayPhase:sunlight.daylight>.8?'day':sunlight.daylight<.17?'night':
            sunlight.sunDirection[0]>0?'dawn':'dusk'};
      },
      playerAt:()=>[player.x,player.feet,player.z],
      playerGrounded:()=>player.onGround,
      allowWrites:()=>!storageReadOnly&&!temporalReset&&!temporalSlot?.inputBlocked&&
        (!connectAvalancheHospital||avalancheHealth?.health.isCurrent()===true),
      allowFeedObservation:()=>rimecroftPreview&&!storageReadOnly&&!nativeDimension&&!g2CreativeEnabled,
      onPlayerDamage:event=>{
        if(temporalSlot){
          if(event.down){temporalReset=true;cancelAllPointers();}
          void temporalSlot.recordDamage(event).then(down=>{
            if(down)location.reload();
          }).catch(error=>{
            storageReadOnly=true;
            message('Lifetime health recovery needed: '+String(error.message||error));
          });
          if(!event.down&&event.health<50)message('CREATURE ATTACK · health '+Math.ceil(event.health)+'/100');
          return;
        }
        if(event.down){
          respawnPrototype();
          void mobSession?.revive();
          message('CREATURE ENCOUNTER · returned safely to spawn');
        }else if(event.health<50){
          message('CREATURE ATTACK · health '+Math.ceil(event.health)+'/100');
        }
      }
    };
    function unavailable(error){
      mobRuntimeError='Creature writer unavailable';
      canvas.dataset.mobWriter='unavailable';
      console.error('MYTHWROUGHT CREATURE SYSTEM UNAVAILABLE',error);
    }
    if(!usesMobWriterLease()){
      delete canvas.dataset.mobWriter;
      try{mobSession=createLiveMobSession(options);mountAvalancheHealth?.(mobSession);}
      catch(error){unavailable(error);}
      return;
    }

    const epoch=mobWriterEpoch;
    canvas.dataset.mobWriter='pending';
    mobWriterPending=Promise.resolve(mobWriterPending).then(async()=>{
      if(epoch!==mobWriterEpoch)return;
      let population=null,settlement=null,ordinary=[],shelters=[],walls=[],coppermarket=null,enabled=false,signals=[],feedBinding=null;
      const writer=await openLeasedLiveMobSession({...options,allowWrites:()=>!rimecroftFeedInFlight&&options.allowWrites(),
        locks:navigator.locks,storage:rawStorage,isolated:true,
        async loadCanonicalRoster(storage,isHeld){
          const result=await readOrdinaryCreatureRoster({indexedDB:databaseFactory,world:ownerWorld,storage,
            isCurrent:()=>epoch===mobWriterEpoch&&isHeld()});
          if(!result.ok)throw Error('Ordinary creature roster needs recovery: '+result.state);
          return result.roster??undefined;
        },
        ...(rimecroftPreview?{async recoverSiteFeedBeforeOpen(lease){
          const generator=ownerWorld.base?.generationProfile?.generator;
          if(generator!=='mythwrought-world-ascension-v120')return true;
          const [{rimecroftPendingSites,openSiteLivestockFeed},{recoverRimecroftSiteFeeds,rimecroftVenueFor},
            {combinedVillagePlacementScope}]=await Promise.all([import('./civilization/rimecroft-feed-live.mjs'),
            import('./civilization/rimecroft-feed-receiving.mjs'),import('./civilization/service-placement.mjs')]);
          const pendingSites=rimecroftPendingSites(lease.storage,ownerWorld.seed);
          const current=()=>lease.isHeld()&&epoch===mobWriterEpoch&&world===ownerWorld&&!storageReadOnly;
          if(!current())return false;
          // A canonical projection has retired the legacy primary and its session is read-only. Feeding there needs
          // a livestock-feed plan in the canonical roster owner; never write the retired primary instead.
          if(lease.canonicalRoster!==undefined){
            rimecroftFeedRecovery=pendingSites.length>0;
            rimecroftFeedResult=pendingSites.length?'canonical-feed-owner-required':null;
            return !rimecroftFeedRecovery;
          }
          const venues=ordinary.map(({owner})=>owner.rimecroftFeed).filter(Boolean);
          const host={...lease,locks:navigator.locks,isCurrent:current,validateRoster(raw){
            try{
              const validation=createLiveMobSession({...options,storage:lease.storage,canonicalRoster:raw,
                protectedCitizens:lease.protectedCitizens,spawnOnFirstVisit:false,allowWrites:()=>false});
              const good=!validation.status().damaged;
              validation.dispose();
              return good;
            }catch{return false;}
          }};
          // Each pending site settles through its own site-scoped journal, loaded venue or not, one at a time.
          const openPending=site=>venues.find(venue=>venue.site===site)?.bind(host)??openSiteLivestockFeed({...host,
            indexedDB:mountainV8DatabaseFactory(rawDatabase),scope:combinedVillagePlacementScope({seed:ownerWorld.seed,generator,site}),
            seed:ownerWorld.seed,site,siteCurrent:current});
          const recovery=await recoverRimecroftSiteFeeds({sites:pendingSites,open:openPending,isCurrent:current});
          if(!recovery.ok){rimecroftFeedRecovery=true;rimecroftFeedResult=recovery.reason;return false;}
          rimecroftFeedRecovery=false;
          // A new feed binds only the loaded venue that owns the target animal's region.
          feedBinding=venues.length?position=>rimecroftVenueFor(venues,ownerWorld.seed,position)?.bind(host)??null:null;
          const last=recovery.results.at(-1)?.result;
          if(last&&last!=='none')rimecroftFeedResult=last;
          return current();
        }}:{}),
        async loadProtectedCitizens(storage,isHeld){
          const lease=villagePlayLease;
          if(!lease?.isCurrent())return civCitizens;
          const generator=ownerWorld.base?.generationProfile?.generator;
          const current=()=>epoch===mobWriterEpoch&&world===ownerWorld&&lease===villagePlayLease&&
            lease.isCurrent()&&isHeld()&&!storageReadOnly;
          const ports={indexedDB:rawDatabase,storage,getWorld:()=>world,readPlayer:shrinePlayer,readSchoolPlayer,
            readCitizen:id=>mobSession?.citizenStatus?.(id),enableTreatment:alphaPreview,enableSchool:alphaPreview,
            enableRimecroftFeed:rimecroftPreview,
            canTrade:()=>!nativeDimension&&!g2CreativeEnabled&&mobSession?.status().health>0,isCurrent:current};
          const index=readOrdinarySettlementIndex(storage,ownerWorld.seed,generator);
          enabled=Boolean(index);
          if(index?.sites.length&&!ownerWorld.pack5Layer&&current())
            await ensurePack5Loaded().catch(()=>false);
          let reviewedPopulation;
          function loadReviewedPopulation(){
            return reviewedPopulation??=import('./civilization/desert-city-resident.mjs').then(({openCombinedDesertCityPopulation})=>
              openCombinedDesertCityPopulation({indexedDB:rawDatabase,storage,locks:navigator.locks,
                ...publicanObservation,observeCraft:()=>nativeDimension||g2CreativeEnabled?null:observePrivateCraft(),isCurrent:current}))
              .catch(()=>null);
          }
          if(generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR&&ownerWorld.seed===-88&&
             index?.sites.some(location=>location.scope.site==='civ:surface-v1:-88:-3:-1'))
            population=await loadReviewedPopulation();
          if(index?.sites.length&&ownerWorld.pack5Layer&&current()){
            const {openOrdinarySettlement,openUnstaffedTownShelter,openOrdinaryCityWallGates}=await import('./civilization/ordinary-desert-village.mjs');
            const opened=(await Promise.all(index.sites.map(async location=>{
              let wallGates,catalog;
              if(settlementClassForSite(location.scope.site)==='city'){
                ({catalog}=await readOrdinaryProduction());
                wallGates=await openOrdinaryCityWallGates(ports,location,catalog,localStorage);
              }
              const verified=await verifyOrdinarySettlementLocation(rawDatabase,location,current,async()=>(await readOrdinaryProduction()).catalog);
              if(verified){
                try{const grant=await openAdmittedInstitutionStream({indexedDB:rawDatabase,world:ownerWorld,location,isCurrent:current,readCatalog:async()=>(await readOrdinaryProduction()).catalog});if(grant&&current()){const map=institutionStreamGrants.get(ownerWorld)??new Map();map.set(location.scope.site,grant);institutionStreamGrants.set(ownerWorld,map);}}catch{/* no normal admitted source grant */}
                try{
                  const assets=await readReviewedUpperOwnerAssets(location.scope);
                  const grant=assets&&await openReviewedSettlementUpperAllowance({...assets,world:ownerWorld,
                    location,indexedDB:rawDatabase,storage,isCurrent:()=>current()});
                  if(grant&&current()){
                    const owned=reviewedUpperOwnerGrants.get(ownerWorld)??new Map();
                    for(const key of grant.sectionKeys){owned.set(key,grant);gpuRetry.success(key);}
                    reviewedUpperOwnerGrants.set(ownerWorld,owned);
                  }
                }catch{/* missing or foreign review assets leave inherited budget unchanged */}
              }
              let owner=verified?await openOrdinarySettlement(ports,location.scope,{catalog,reviewedPopulation:population,roads:location.roads,
                readCatalog:async()=>(await readOrdinaryProduction()).catalog}):null;
              const shelter=verified&&!owner?await openUnstaffedTownShelter(ports,location):null;
              const coppermarketShelter=verified?await openStockCoppermarketShelter({
                world:ownerWorld,location,indexedDB:rawDatabase,storage,isCurrent:current,
                isReady:()=>nonblockWorld===ownerWorld&&Boolean(nonblockScene)&&
                  typeof ownerWorld.stagedNonblockCollision==='function',
              }):null;
              let signal;
              if(verified){
                const production=await readOrdinaryProduction();
                if(settlementClassForSite(location.scope.site)==='village'){
                  const {hasAnyApprovedOrdinaryGatehouse,openOrdinaryGatehouse,withOrdinaryGatehouseGuard}=await import('./civilization/ordinary-gatehouse.mjs');
                  if(hasAnyApprovedOrdinaryGatehouse(production.catalog)){
                    const gatehouse=await openOrdinaryGatehouse(ports,location,production.catalog,localStorage);
                    owner=withOrdinaryGatehouseGuard(owner,location.scope,gatehouse);
                    wallGates??=gatehouse?.gate;
                  }
                }
                const {openOrdinaryLighthouseSignal}=await import('./civilization/lighthouse-signal-binding.mjs');
                signal=await openOrdinaryLighthouseSignal({world:ownerWorld,location,indexedDB:rawDatabase,isCurrent:current,
                  readApprovedRole:plot=>production.lighthouseSignalRole(plot)});
              }
              return owner||shelter||wallGates||coppermarketShelter||signal?{location,owner,shelter,wallGates,coppermarketShelter,signal}:null;
            }))).filter(Boolean);
            ordinary=opened.filter(site=>site.owner);
            signals=opened.flatMap(row=>row.signal?[{signal:row.signal,name:row.location.name}]:[]);
            shelters=opened.flatMap(site=>site.shelter?[site.shelter]:[]);
            walls=opened.flatMap(site=>site.wallGates?[site.wallGates]:[]);
            coppermarket=opened.find(site=>site.coppermarketShelter)?.coppermarketShelter??null;
            if(coppermarket)shelters.push(coppermarket.read);
          }
          const citizens=[...civCitizens,...ordinary.flatMap(({owner})=>owner.citizens)];
          if(!ownerWorld.pack5Layer)return citizens;
          if(isGeneratedDungeonGenerator(generator)){
            const {openCombinedGeneratedVillageCitizens}=await import('./civilization/town-citizens.mjs');
            settlement=await openCombinedGeneratedVillageCitizens(ports).catch(()=>null);
            return settlement?[...citizens,...settlement.citizens]:citizens;
          }
          if(generator!==WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR)return citizens;
          let openSettlement;
          switch(ownerWorld.seed){
            case -88:
              openSettlement=(await import('./civilization/temperate-city-institutions.mjs')).openCombinedTemperateCityCitizens;
              break;
            case 19:
              openSettlement=(await import('./civilization/town-citizens.mjs')).openCombinedSeed19TownCitizens;
              break;
            case 42:
              openSettlement=(await import('./civilization/saffroncup-publican.mjs')).openCombinedSaffroncupPublican;
              break;
            case 180:
              openSettlement=(await import('./civilization/seed180-citizens.mjs')).openCombinedSeed180Citizens;
              break;
          }
          if(openSettlement){
            settlement=await openSettlement(ports).catch(()=>null);
            if(ownerWorld.seed!==-88||settlement&&!ownerWorld.base.authoredTerrain)
              return settlement?[...citizens,...settlement.citizens]:citizens;
          }
          if(ownerWorld.base.authoredTerrain?.version===2){
            const {openCombinedDuneclaspMarket}=await import('./civilization/town-citizens.mjs');
            const market=await openCombinedDuneclaspMarket(ports).catch(()=>null);
            if(market){
              const temperate=settlement;
              settlement={...temperate,citizens:[...(temperate?.citizens??[]),...market.citizens],
                observe:()=>temperate?.observe()??market.observe()};
            }
          }
          population??=await loadReviewedPopulation();
          const projected=new Set(citizens);
          return [...citizens,...(settlement?.citizens??[]),...(population?.citizens.filter(citizen=>!projected.has(citizen))??[])];
        }
      });
      if(epoch!==mobWriterEpoch){await writer?.close();return;}
      if(!writer){
        canvas.dataset.mobWriter='busy';
        mobRuntimeError='Another tab is using this creature roster';
        return;
      }
      // A signed single-shop qualification with no existing stock health
      // host must use actual durable player health, not the legacy fallback.
      // Keep the leased live session unpublished (no ticks or player actions)
      // until the measured owner has bound. Ordinary Alpha is unchanged.
      const q=currentPrestigeQualification(),ordinaryOwner=ordinary.length===1?ordinary[0].owner:null;
      const qualificationSites=q.active?readOrdinarySettlementIndex(ordinaryStorage,ownerWorld.seed,q.generator)?.sites:null;
      const location=ordinary.length===1?ordinary[0].location:ordinary.length===0&&qualificationSites?.length===1?qualificationSites[0]:null;
      if(q.active&&location&&!developmentHost&&!temporalSlot&&!nativeDimension&&!g2CreativeEnabled&&!settlement&&!population&&!connectAvalancheHospital&&!ordinaryOwner?.clinic&&!ownerWorld.base?.aetherwildsGatewaySite?.artifactEligible&&!ownerWorld.base?.authoredTerrain&&![-88,27193].includes(ownerWorld.seed)){
        const session=writer.session;
        const isCurrent=()=>{
          if(epoch!==mobWriterEpoch||world!==ownerWorld||!writer.isCurrent()||storageReadOnly||nativeDimension||g2CreativeEnabled||mobSession&&mobSession!==session)return false;
          const marker=currentPrestigeQualification(),index=readOrdinarySettlementIndex(ordinaryStorage,ownerWorld.seed,location.scope.generator);
          return marker.active&&marker.site===location.scope.site&&marker.placementSha256===location.placementSha256&&marker.pavedStageSha256===location.pavedStageSha256&&index?.sites.length===1&&JSON.stringify(index.sites[0])===JSON.stringify(location);
        };
        let mounted;
        try{
          const {registeredOrdinaryShopOwner,resolveOrdinaryQualificationHealthCandidate,openOrdinarySingleShopHealth}=await import('./civilization/ordinary-single-shop-health.mjs');
          const staffed=registeredOrdinaryShopOwner(location.scope,ordinaryOwner);
          if(staffed||ordinaryOwner==null||Array.isArray(ordinaryOwner.citizens)&&ordinaryOwner.citizens.length===0){
          const [{inspectCombinedVillagePlacement},{readVillageCohortPlacements}]=await Promise.all([import('./civilization/service-placement.mjs'),import('./civilization/placement-stage.mjs')]);
          const exact=await inspectCombinedVillagePlacement({indexedDB:rawDatabase,identity:location.scope,isCurrent,includePaving:true});
          const plots=exact.paving&&exact.placementSha256===location.placementSha256&&exact.pavedStageSha256===location.pavedStageSha256?readVillageCohortPlacements(exact.receipt.request.evidence,exact.receipt.outcome):null;
          const index=readOrdinarySettlementIndex(ordinaryStorage,ownerWorld.seed,location.scope.generator);
          const candidate={world:ownerWorld,scope:location.scope,plots,qualification:currentPrestigeQualification(),location,owner:ordinaryOwner,indexSites:index?.sites,competingHost:false};
          const verifiedPlacement=!staffed&&!!plots&&await verifyOrdinarySettlementLocation(rawDatabase,location,isCurrent,async()=>(await readOrdinaryProduction()).catalog);
          const binding=resolveOrdinaryQualificationHealthCandidate({...candidate,verifiedPlacement});
          if(binding){
            mounted=await openOrdinarySingleShopHealth({indexedDB:databaseFactory,binding,session,isCurrent,
              authorizeDamage(event){
                if(!isCurrent()||!shrinePlayer()||event?.type!=='damage'||event.target!=='player')return false;
                if(dungeonDiscovery?.authorizesTrapDamage(event))return true;
                const source=session.engine.get(event.source);
                return source?.species.classification==='hostile'&&source.species.combat.damage===event.amount&&session.query.residentAt(source.position);
              },candidateRespawn(){const spawn=newPlayer(ownerWorld);return isCurrent()&&Math.hypot(player.x-spawn.x,player.z-spawn.z)<.05&&Math.abs(player.feet-spawn.feet)<.2&&!collides(ownerWorld,player.x,player.feet,player.z);}});
            if(!mounted||!isCurrent())throw Error('Ordinary single-shop authoritative health unavailable');
          }
          }
          if(epoch!==mobWriterEpoch||!writer.isCurrent()||world!==ownerWorld){mounted?.close();await writer.close();return;}
        }catch(error){mounted?.close();await writer.close();if(epoch===mobWriterEpoch)unavailable(error);return;}
        ordinarySingleShopHealth=mounted??null;
      }
      mobWriter=writer;
      mobSession=writer.session;
      stockDesertCity=population;
      stockSettlement=settlement;
      ordinaryStock=ordinary.map(row=>row.owner);
      rimecroftFeedBinding=feedBinding;
      ordinaryShelters=shelters;
      stockCoppermarketShelter=coppermarket;
      lighthouseSignals=signals;
      ordinaryWallGates=walls;
      ordinaryWorld=ownerWorld;
      ordinaryDeferred=null;
      ordinaryEnabled=enabled;
      ordinaryRefusals=new Set();
      ordinaryLocations=new Map(ordinary.map(({location})=>[
        location.scope.site,{...location,roadCells:new Set(location.roads),discovered:false},
      ]));
      // One clinic owns player health per session: a stock clinic first, never beside the preview fixture.
      const ordinaryClinic=ordinary.find(row=>row.owner.clinic)?.owner.clinic;
      if(settlement?.createTemperateTreatment)void mountGardenCourtHealth(settlement,writer);
      else if(!connectAvalancheHospital&&ordinaryClinic)void mountOrdinaryClinicHealth(ordinaryClinic,writer);
      if(population||settlement||ordinary.length)restartMobRenderer();
      const merchant=stockTradeVenue();
      if(merchant?.commerce)void mountStockCityInventory(merchant);
      canvas.dataset.mobWriter='active';
    }).catch(error=>{if(epoch===mobWriterEpoch)unavailable(error);});
  }
  function releaseLiveMobSession(save){
    rimecroftFeedBinding=null;
    rimecroftFeedRecovery=false;
    closeStockCommerce();
    stockCityInventory?.dispose();
    stockCityInventory=null;
    stockInventoryVenue=null;
    stockDesertCity=null;
    stockSettlement=null;
    ordinaryStock=[];
    ordinaryShelters=[];
    stockCoppermarketShelter=null;
    lighthouseSignals=[];
    ordinaryWallGates=[];
    ordinaryEnabled=false;
    if(mobWriter){
      mobWriterPending=mobWriter.close({save}).catch(error=>console.error('MYTHWROUGHT CREATURE WRITER CLOSE FAILED',error));
      mobWriter=null;
    }else if(mobSession){
      if(save)mobSession.save();
      mobSession.dispose();
    }
    mobWriterEpoch++;
    avalancheHealth?.close();
    avalancheHealth=null;
    gardenCourtHealth?.close();
    gardenCourtHealth=null;
    ordinaryClinicHealth?.close();
    ordinaryClinicHealth=null;
    ordinarySingleShopHealth?.close();
    ordinarySingleShopHealth=null;
    mobSession=null;
  }
  function disposeLiveMobSession(){releaseLiveMobSession(true);}
  async function rehearseOrdinaryMobAdoption(){
    const writer=mobWriter,ownerWorld=world;
    if(!writer||!usesMobWriterLease()||storageReadOnly||writer.session.status().readonly||mobAdoptionPending)
      return {ok:false,state:'write-authority'};
    mobAdoptionPending=true;
    try{
      const result=await adoptOrdinaryCreatureRoster({indexedDB:databaseFactory,world:ownerWorld,storage:localStorage,
        writer,isCurrent:()=>mobWriter===writer&&world===ownerWorld&&!storageReadOnly});
      return result.ok?{ok:true,revision:result.revision,receipt:result.receipt}:result;
    }catch{
      return {ok:false,state:'adoption-interrupted'};
    }finally{
      mobAdoptionPending=false;
      if(mobWriter===writer&&!writer.session.status().enabled)resetLiveMobSession();
    }
  }
  function restartMobRenderer(){
    if(mobRenderer){mobRenderer.dispose();mobRenderer=null;}
    try{
      const scopedModels=new Map(dungeonModels);
      if(temporalSlot)scopedModels.set(temporalEchoSpecies.id,ELDERWOOD_WORKERS[0].mesh);
      if(needlewatchEncounter)scopedModels.set('frontier-needlewatch-warden',buildNeedlewatchWardenModel());
      for(const [id,mesh] of frontierLiveArena?.models??[])scopedModels.set(id,mesh);
      for(const fauna of nativeFauna)scopedModels.set(fauna.species.id,fauna.mesh);
      for(const citizen of civCitizens)scopedModels.set(citizen.species.id,citizen.mesh);
      for(const citizen of stockDesertCity?.citizens??[])scopedModels.set(citizen.species.id,citizen.mesh);
      for(const {species,mesh} of stockSettlement?.citizens??[])scopedModels.set(species.id,mesh);
      for(const owner of ordinaryStock)
        for(const {species,mesh} of owner.citizens)scopedModels.set(species.id,mesh);
      mobRenderer=createLiveMobRenderer(gl,scopedModels);
      mobRuntimeError=null;
    }
    catch(error){
      mobRuntimeError='WebGL2 creature renderer unavailable';
      console.error('MYTHWROUGHT MOB GPU UNAVAILABLE',error);
    }
  }
  resetLiveMobSession();
  restartMobRenderer();
  const mobActions=document.createElement('section');
  mobActions.className='looksetting';
  mobActions.setAttribute('aria-label','Wildlife and creatures');
  mobActions.innerHTML='<h2 class="audit-title">CREATURES · 20 PASSIVE + 20 HOSTILE</h2>'+
    '<p id="mobInfo" class="controlhint" role="status">MINE attacks a creature in reach. INTERACT befriends, tames or rescues. Look at a tamed animal before choosing Follow or Stay.</p>'+
    '<div class="helpbuttons"><button id="mobInteract" type="button">INTERACT WITH NEARBY CREATURE</button>'+
    '<button id="mobMount" type="button">MOUNT / DISMOUNT</button>'+
    '<button id="mobBreed" type="button">BREED NEARBY PAIR</button>'+
    '<button id="mobFollow" type="button">FOLLOW</button>'+
    '<button id="mobStay" type="button">STAY</button>'+
    '<button id="mobRelease" type="button">RELEASE TAMED ANIMAL</button>'+
    '<button id="mobStatus" type="button">CREATURE STATUS</button></div>';
  document.getElementById('advancedTools').append(mobActions);
  const mobInfo=mobActions.querySelector('#mobInfo');
  mobActions.querySelector('#mobInteract').onclick=()=>{
    const result=mobRuntimeError||(!mobRenderer?'Creature simulation paused for GPU safety':
      mobSession?.interact()??'Creature runtime not available');
    mobInfo.textContent=result;message(result);
  };
  for(const [id,action] of [
    ['mobMount',session=>g2Active()?'Exit Freeplay flight before mounting':session.toggleMount()],
    ['mobFollow',session=>session.companionOrder('follow',{allowTamed:!g2CreativeEnabled,aim:{eye:eye(),forward:facing()}})],
    ['mobStay',session=>session.companionOrder('stay',{allowTamed:!g2CreativeEnabled,aim:{eye:eye(),forward:facing()}})]
  ]){
    mobActions.querySelector('#'+id).onclick=()=>{
      const result=mobSession&&!mobRuntimeError&&mobRenderer?
        action(mobSession):'Creature interaction is unavailable';
      mobInfo.textContent=result;
      if(id==='mobMount'&&mobSession&&!mobSession.status().readonly)mobSession.save();
      message(result);
    };
  }
  mobActions.querySelector('#mobBreed').onclick=()=>{
    const alpha=isConnectedUnderworldGenerator(world.base?.generationProfile?.generator);
    const result=mobSession&&!mobRuntimeError&&mobRenderer?
      mobSession.breedNearby({requireOwnership:alpha||alphaPreview,gestation:alphaPreview,survival:!(alpha||alphaPreview)||!g2CreativeEnabled}):'Creature interaction is unavailable';
    if(!alpha&&mobSession&&!mobSession.status().readonly)mobSession.save();
    mobInfo.textContent=result;message(result);
  };
  mobActions.querySelector('#mobRelease').onclick=()=>{
    const session=mobSession;
    const target=!g2CreativeEnabled&&!mobRuntimeError&&mobRenderer?session?.releaseCandidate():null;
    if(!target){mobInfo.textContent='No nearby tamed animal can be released in RPG';return;}
    if(!window.confirm('Release the nearby '+target.name+' into the wild?'))return;
    const result=session===mobSession&&!g2CreativeEnabled?session.releaseTamedAnimal(target.id,true):'Creature release is unavailable';
    mobInfo.textContent=result;message(result);
  };
  if(alphaPreview)for(const [command,label] of [['graze','GRAZE OWNED ANIMAL'],['drink','WATER OWNED ANIMAL']]){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.onclick=()=>{
      const result=!g2CreativeEnabled&&!nativeDimension&&!mobRuntimeError&&mobRenderer?
        mobSession?.careForAnimal(eye(),facing(),command):null;
      mobInfo.textContent=result??'Livestock care is available in RPG';
      message(mobInfo.textContent);
    };
    mobActions.querySelector('.helpbuttons').append(button);
  }
  if(rimecroftPreview){
    const feed=document.createElement('button');
    feed.type='button';feed.textContent='FEED OWNED ANIMAL';
    feed.onclick=async()=>{
      const bind=rimecroftFeedBinding,writer=mobWriter,session=mobSession,ownerWorld=world;
      if(rimecroftFeedRecovery){message('Livestock feed recovery is needed before feeding');return;}
      if(!bind){message(rimecroftFeedResult==='canonical-feed-owner-required'?'Livestock feed is not available for this creature roster':
        'Livestock feed is sold at a loaded Rimecroft barn');return;}
      if(!writer?.isCurrent()||rimecroftFeedInFlight||g2CreativeEnabled||nativeDimension||
         !mobRenderer||!session.save())return;
      const observe=()=>session.readFeedTarget(eye(),facing());
      const target=observe();
      if(!target){message('Look at a nearby hungry owned cow or horse');return;}
      const bindSite=()=>bind(target.position);
      const current=()=>mobWriter===writer&&writer.isCurrent()&&world===ownerWorld&&!storageReadOnly;
      rimecroftFeedInFlight=true;
      let host,result='feed-recovery-needed';
      try{
        host=await bindSite();
        if(!host)result='no-site-venue';
        else if(current())result=await host.feed(target,observe);
        if(current()){
          rimecroftFeedResult=result;
          message(['applied','already-applied'].includes(result)?'Livestock fed':
            result==='buy-feed-first'||result==='not-debited'?'Buy livestock feed at Rimecroft first':
            result==='no-site-venue'||result==='foreign-target'?'Feed the animal inside the Rimecroft site that sold the feed':'Livestock feed could not be completed');
        }
      }catch{if(current())rimecroftFeedResult='feed-recovery-needed';}
      finally{
        host?.close();
        rimecroftFeedInFlight=false;
        if(current()&&['applied','already-applied','feed-recovery-needed','pending-roster','pending-journal','foreign-receipt'].includes(result))
          resetLiveMobSession();
      }
    };
    mobActions.querySelector('.helpbuttons').append(feed);
  }
  mobActions.querySelector('#mobStatus').onclick=()=>{
    const state=mobSession?.status();
    const shelter=!g2CreativeEnabled&&!nativeDimension&&!mobRuntimeError?
      mobSession?.ownedAnimalShelter(eye(),facing(),(mob,query)=>{
        for(const settlement of ordinaryStock){
          const observation=settlement.readAnimalShelter?.(mob,query);
          if(observation)return observation;
        }
        const stock=stockSettlement?.readAnimalShelter?.(mob,query);
        if(stock)return stock;
        for(const read of ordinaryShelters){
          const observation=read(mob,query);
          if(observation)return observation;
        }
        return null;
      }):null;
    const care=alphaPreview&&!g2CreativeEnabled&&!nativeDimension&&!mobRuntimeError?
      mobSession?.ownedAnimalCare(eye(),facing()):null;
    mobInfo.textContent=mobRuntimeError?'Creature system paused: '+mobRuntimeError:state?
      '40 authored species · '+state.counts.total+' present · '+state.counts.awake+
        ' active · '+state.companions+' companions · health '+Math.ceil(state.health)+
        '/100'+(state.mounted?' · RIDING':'')+
        (state.readonly?' · protected read-only save':'')+
        (shelter?' · '+shelter.animal+' sheltered at '+shelter.shelter:'')+
        (care?.graze?' · grazed recently':'')+(care?.drink?' · watered recently':''):
      'Creature runtime not available';
  };
  const manual14Ids=new Set(MANUAL_FIVE_PACK_CATALOG.filter(x=>x.pack===1||x.pack===4).map(x=>x.numericId));
  const manual14ById=new Map(MANUAL_FIVE_PACK_CATALOG.filter(x=>manual14Ids.has(x.numericId))
    .map(x=>[x.numericId,x]));
  const manual14MeshCache=new Map();
  let manual14=null,manual14Yaw=0,manual14Variant='lower';
  function resetManual14ForWorld(){
    // No mutation of legacy world ID storage: all authored manual 1/4 pieces
    // reside in their own checked, seed-scoped construction sidecar.
    manual14MeshCache.clear();
    const lease=constructionLease();
    const expanded=lease?.seed===world.seed&&lease.expandedManual14;
    manual14=expanded?expanded.mount(world,{pack3Bridge:pack3,rebuildManual14:refreshManual14Cells,allowCompactPack1:alphaPreview}):
      createManual14SavedBridge(world,localStorage,{rebuild:refreshManual14Cells,allowCompactPack1:alphaPreview});
    world.manual14Layer=manual14.layer;
    world.manual14Collision=box=>manual14.collision(box);
    const stat=document.getElementById('manual14Status');
    if(stat)stat.textContent=manual14.blocked??('Ready · '+manual14.layer.size()+
      ' saved shaped Pack 1/4 pieces for seed '+world.seed);
  }
  resetManual14ForWorld();
  // Real Pack 5 geometry is opt-in; the production cube palette is unchanged.
  let pack5Builder=null,pack5Gpu=null,pack5Mode=false,pack5LoadFailure=null;
  let pack5ToggleEpoch=0;
  // The future settlement-builder source imports exactly this contract.
  // All five owner-specific save sidecars remain authoritative and isolated.
  const fivePackBuilder=createManualFivePackLiveBuilder({
    getWorld:()=>world,getManual14:()=>manual14,getPack3:()=>pack3,
    getPack5:()=>pack5Builder,loadPack5:ensurePack5Loaded,
    getPlayer:()=>player,storage:localStorage,
    canEdit:()=>!storageReadOnly&&!graphicsLost&&!document.hidden,getEditBlocker:pendingConstructionEdit,
    rebuildPack2:refreshEditedMeshes,rebuildPack3:refreshPhysicalChunk,
    rebuildPack5:()=>{if(!pack5Gpu)throw Error('Pack 5 GPU layer not loaded');
      pack5Gpu.refresh(eye());}
  });
  function resetPack5ForWorld(){
    pack5ToggleEpoch++;
    if(pack5Gpu){pack5Gpu.dispose();pack5Gpu=null;}
    pack5Builder=null;pack5Mode=false;pack5LoadFailure=null;creativePack5Owned=false;
    const toggle=document.getElementById('pack5Enabled');
    if(toggle)toggle.checked=false;
    queueMicrotask(()=>{void restoreSavedPack5Scene();});
    const hint=document.getElementById('pack5Status');
    if(hint)hint.textContent='Off after world change. Enable again for this seed’s separate sidecar.';
  }
  // G2B only: explicit-session feature, no persistent settings, edits or new GPU queue.
  let g2Epoch=0,g2CreativeEnabled=false,g2Flight=null,g2Controls=createG2ControlState();
  const g2TouchVertical={up:false,down:false};
  let g2LastControlWarning=-Infinity;
  function g2ControlWarning(reason){
    const now=performance.now();
    if(now-g2LastControlWarning>1800){g2LastControlWarning=now;message('FLIGHT · '+reason);}
  }
  const g2Toggle=document.getElementById('g2bFlightEnable');
  const g2Status=document.getElementById('g2bFlightStatus');
  const inventoryHeader=document.getElementById('creativeInventoryToggle');
  let creativeInventory=null,creativeActivationEpoch=0,creativeSpawnSpecies=null;
  let creativePack5Owned=false;
  const creativeHistory=createCreativeHistory();
  const g2Active=()=>g2Flight?.mode==='flight';
  const g2Token=()=>world.seed+'#'+g2Epoch;
  // G2A uses cx,cz,section; the GPU uses cx,cz for surface, cx,cz,section deep.
  // Positive regions use distinct physical keys, including empty readiness.
  const G2_FLIGHT_MAX_FEET=PHYSICAL_MAX_Y+1-BODY_HEIGHT;
  const g2Section=runtimeSectionForY;
  function g2MeshKey(key){
    const parts=key.split(',').map(Number);
    if(parts.length!==3||!parts.every(Number.isSafeInteger)||parts[2]>15)return null;
    try{return runtimeMeshKey(...parts);}catch(_){return null;}
  }
  function g2Ready(p){
    if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k]))||
       p.y<WORLD_MIN_Y||p.y>G2_FLIGHT_MAX_FEET||graphicsLost)return false;
    const regions=physicalBodyRegions({x:p.x,feet:p.y,z:p.z,radius:BODY_RADIUS,height:BODY_HEIGHT});
    return !!regions&&regions.every(r=>{const c=chunks.get(r.key);return !!c&&(!!c.buffer||!!c.styledOpaque||c.section>0&&c.count===0);});
  }
  function g2Clear(p){
    try{return p&&['x','y','z'].every(k=>Number.isFinite(p[k]))&&
      !collides(world,p.x,p.y,p.z);}
    catch(_){return false;}
  }
  const g2Host=()=>({worldToken:g2Token(),isRegionReady:g2Ready,
    isBodyClear:g2Clear,sectionForY:g2Section});
  function g2Sync(){
    const on=g2Active();
    document.body.classList.toggle('g2b-flight-active',on);
    g2Toggle.checked=g2CreativeEnabled;
    inventoryHeader.hidden=!g2CreativeEnabled;
    creativeInventory?.setEnabled(g2CreativeEnabled);
    for(const [id,label,aria] of [
      ['dig',on?'DOWN':'MINE',on?'Hold to descend':'Mine targeted block'],
      ['place',on?'UP':'PLACE',on?'Hold to ascend':'Place selected block'],
      ['jump',on?'LAND ×2':'JUMP',on?'Double-tap for safe landing':'Jump; double-tap to toggle Freeplay flight']]){
      const el=document.getElementById(id);el.textContent=label;el.setAttribute('aria-label',aria);
    }
    g2Status.textContent=on?'FREEPLAY FLIGHT · '+g2Flight.profile+' · '+g2Flight.reason:
      (g2CreativeEnabled?'FREEPLAY ON · double-tap JUMP to fly · ground controls active':
      'FREEPLAY OFF · normal Explore controls');
    canvas.dataset.g2bFlight=String(on);
    canvas.dataset.g2bProfile=on?g2Flight.profile:'off';
  }
  function g2Pause(reason){
    if(!g2Active())return;
    g2Controls=clearG2Controls(g2Controls,reason);
    g2TouchVertical.up=g2TouchVertical.down=false;
    g2Flight=holdG2Flight(g2Flight,reason);
    // A planner can never clear shared production GPU queues.
  }
  function g2NewWorld(){
    // The original world-change code immediately installs a safe newPlayer.
    worldEditSound?.suspend();
    worldEditParticles?.pause();
    photoMode?.interrupt('Photo mode closed: world changed.');
    g2CreativeEnabled=false;g2Flight=null;g2Controls=createG2ControlState();
    creativeActivationEpoch++;creativeSpawnSpecies=null;creativeHistory.reset();
    g2TouchVertical.up=g2TouchVertical.down=false;g2Epoch++;g2Sync();
  }
  function g2Start(){
    if(!g2CreativeEnabled)return false;
    if(g2Active())return true;
    const at={x:player.x,y:player.feet,z:player.z};
    if(document.hidden||graphicsLost||exploration.isOpen()||
       !g2Ready(at)||!g2Clear(at)){
      g2Status.textContent='Flight unavailable: body/region not ready';
      message('Flight unavailable: stand in a loaded, clear area and double-tap JUMP again');return false;
    }
    try{
      const initial=createG2FlightState({position:at,worldToken:g2Token(),
        heightBounds:{minFeet:WORLD_MIN_Y,maxFeet:G2_FLIGHT_MAX_FEET}});
      const active=armG2Flight(initial,{enabled:true,isRegionReady:g2Ready,isBodyClear:g2Clear});
      if(active.mode!=='flight'){g2Status.textContent=active.reason;message(active.reason);return false;}
      g2Flight=selectG2FlightProfile(active,'travel');
      g2Controls=enterG2ControlOwnership(createG2ControlState(),
        {featureEnabled:true,flightReady:true});
      player.vX=player.vY=player.vZ=0;player.onGround=false;player.coyote=0;
      player.jumpBuffer=0;jumpQueued=false;g2Sync();
      message('FREEPLAY FLIGHT · MOVE/LOOK and hold UP or DOWN to fly');return true;
    }catch(e){g2Status.textContent='Flight refused: '+e.message;message(g2Status.textContent);return false;}
  }
  function g2LandingHost(){
    const host=g2Host();
    const physicalSupport=p=>{
      try{return g2Clear(p)&&collides(world,p.x,p.y-.065,p.z);}
      catch(_){return false;}
    };
    return {...host,hasGroundSupport:physicalSupport,
      isSafeDescent(from,to){
        const dist=Math.hypot(from.x-to.x,from.y-to.y,from.z-to.z);
        for(let i=1,n=Math.max(1,Math.ceil(dist/.25));i<=n;i++){
          const t=i/n,p={x:from.x+(to.x-from.x)*t,
            y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
          if(!g2Ready(p)||!g2Clear(p))return false;
        }return true;
      },
      findGroundCandidates(from){
        const results=[];
        for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],
          [1,1],[-1,1],[1,-1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]]){
          for(let y=Math.floor(from.y);y>=Math.max(WORLD_MIN_Y,from.y-32);y--){
            const p={x:from.x+dx,y,z:from.z+dz};
            if(g2Ready(p)&&g2Clear(p)&&physicalSupport(p)){results.push(p);break;}
          }
        }
        return results; // max 13, below source G2A bound 64.
      }};
  }
  function g2Land(){
    if(!g2Active())return true;
    try{
      const host=g2LandingHost(),check=inspectG2Landing(g2Flight,host);
      if(!check.canLand){g2Status.textContent=check.reason;message(check.reason);return false;}
      const result=commitG2Landing(g2Flight,check,host);
      if(!result.landed){g2Status.textContent=result.reason;return false;}
      g2Controls=releaseG2ControlOwnership(g2Controls,{landed:true});
      g2Flight=null;
      Object.assign(player,{x:result.restorePlayer.position.x,
        feet:result.restorePlayer.position.y,z:result.restorePlayer.position.z,
        vX:0,vY:0,vZ:0,onGround:true,coyote:0,jumpBuffer:0});
      g2Sync();message('Landed safely · Explore controls restored');return true;
    }catch(e){g2Status.textContent='Landing blocked: '+e.message;return false;}
  }
  function g2ResumeControls(){
    // A first key/touch can arrive before the next frame after closing settings.
    // Resume synchronously ONLY when body, GPU, overlay and foreground are safe.
    if(!g2Active()||!g2Controls.paused||document.hidden||graphicsLost||
       !help.hidden||exploration.isOpen())return false;
    const p={x:player.x,y:player.feet,z:player.z};
    if(!g2Ready(p)||!g2Clear(p))return false;
    g2Controls=resumeG2Controls(g2Controls,{flightStillSafe:true});
    return !g2Controls.paused;
  }
  function g2Move(dt){
    if(!g2Active())return;
    if(g2Controls.paused&&!g2ResumeControls()){
      if(g2TouchVertical.up||g2TouchVertical.down||
         Math.abs(joystick.x)+Math.abs(joystick.y)>.08)
        g2ControlWarning('Input suspended: waiting for a loaded, clear position');
      return;
    }
    const owned=readG2ControlIntent(g2Controls);
    // Safari may lose a synthetic PointerEvent during multi-touch while the
    // original Explore joystick remains valid. Read the real pad positions as
    // a SECOND source, never bypassing the same swept collision/GPU checks.
    const fallbackSide=Math.max(-1,Math.min(1,
      joystick.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA'))));
    const fallbackFront=Math.max(-1,Math.min(1,
      -joystick.y+Number(keys.has('KeyW'))-Number(keys.has('KeyS'))));
    const intent={...owned,
      strafe:Math.abs(owned.strafe)>.01?owned.strafe:fallbackSide,
      forward:Math.abs(owned.forward)>.01?owned.forward:fallbackFront,
      vertical:owned.vertical||(Number(g2TouchVertical.up)-Number(g2TouchVertical.down))};
    if(intent.landRequested){g2Land();return;}
    try{
      const result=planG2FlightStep(g2Flight,
        {dt,strafe:intent.strafe,forward:intent.forward,
          vertical:intent.vertical,yaw:player.yaw,pitch:player.pitch},g2Host());
      g2Flight=result.state;
      // Reuse ONLY the renderer-owned desired/pending chunk queue.
      // Never expand the 25/34/27 resident budgets for flight prefetch.
      for(const req of result.requests){
        const key=g2MeshKey(req.key);
        if(!key||!wanted.has(key)||chunks.has(key)||pending.has(key)||
           pending.size>=34)continue;
        const coords=req.key.split(',').map(Number);
        pending.set(key,coords);
      }
      if(g2Ready(g2Flight.position)&&g2Clear(g2Flight.position)){
        player.x=g2Flight.position.x;player.feet=g2Flight.position.y;
        player.z=g2Flight.position.z;
        player.vX=player.vY=player.vZ=0;player.onGround=false;
      }else g2Pause('Flight halted at unsafe/unloaded boundary');
      canvas.dataset.g2bBlocked=String(g2Flight.blocked);
      canvas.dataset.g2bPending=String(g2Flight.prefetch.pending.length);
      canvas.dataset.g2bInput=String([intent.strafe,intent.forward,intent.vertical]
        .map(v=>Math.round(v*100)/100).join(','));
      canvas.dataset.g2bControlPaused=String(g2Controls.paused);
      if(g2Flight.blocked&&Math.abs(intent.strafe)+Math.abs(intent.forward)+
          Math.abs(intent.vertical)>.05)g2ControlWarning(g2Flight.reason);
      g2Status.textContent=g2Flight.reason;
    }catch(e){g2Pause('Flight failed safely: '+e.message);}
  }
  g2CreativeEnabled=!storageReadOnly&&stockGameMode==='freeplay';g2Sync();
  // Creative enablement is separate from flying: enabling never lifts the player.
  // A failed physical landing cannot silently turn Creative off midair.
  g2Toggle.addEventListener('change',()=>{
    if(temporalSlot||nativeDimension||crossingBusy){g2Toggle.checked=g2CreativeEnabled;return;}
    if(g2Toggle.checked)g2CreativeEnabled=true;
    else if(g2Active()&&!g2Land()){
      g2CreativeEnabled=true;
      message('Freeplay remains enabled: land safely before switching off');
    }else {
      g2CreativeEnabled=false;creativeActivationEpoch++;creativeSpawnSpecies=null;creativeHistory.reset();
      if(creativePack5Owned){pack5ToggleEpoch++;pack5Mode=false;pack5Enabled.checked=false;creativePack5Owned=false;}
    }
    lastG2JumpReleaseAt=-Infinity;
    g2Sync();
  });
  // Manual UI-owned feature: distinct from the five autonomous world-content lanes.
  let discoveryWorld=null,dungeonDiscovery=null,dungeonJournal=null,dungeonPlatformButton=null,dungeonInventory=null;
  let needlewalkTrapWorld=null,needlewalkTrap=null;
  let needlewalkRegisterWorld=null,needlewalkRegister=null;
  const relayContextActions=document.createElement('div');
  relayContextActions.className='world-context-actions world-relay-context';
  canvas.parentElement.append(relayContextActions);
  const needlewalkRegisterControls=document.createElement('div');
  needlewalkRegisterControls.hidden=true;
  const needlewalkRegisterAction=document.createElement('button');
  needlewalkRegisterAction.type='button';
  needlewalkRegisterAction.className='action';
  const needlewalkLevelInspect=document.createElement('button');
  needlewalkLevelInspect.type='button';
  needlewalkLevelInspect.className='action';
  needlewalkLevelInspect.textContent='Inspect Surveyor’s Spirit Level';
  needlewalkRegisterControls.append(needlewalkRegisterAction,needlewalkLevelInspect);
  if(alphaPreview)relayContextActions.append(needlewalkRegisterControls);
  function handleNeedlewalkRegisterFailure(owner,text){
    if(owner!==needlewalkRegister)return;
    if(temporalSlot?.paused&&!temporalReset&&!storageReadOnly){
      owner.dispose();
      needlewalkRegister=null;
      needlewalkRegisterWorld=null;
    }
    message(text);
  }
  needlewalkRegisterAction.onclick=async event=>{
    const owner=needlewalkRegister;
    if(!owner)return;
    if(!owner.interaction()){
      if(!owner.level?.()||g2CreativeEnabled||nativeDimension||!shrinePlayer()?.onGround)return;
      const target=inspectBlockTarget(world,eye(),facing(),selected,player);
      if(!target.canPlace||!target.adjacent){message('Aim at an open step placement to read its level.');return;}
      const level=target.adjacent[1],footing=Math.floor(player.feet+.025)-1;
      const difference=level-footing;
      message('Placement level '+level+' · '+(difference===0?'even with your footing':
        Math.abs(difference)+(Math.abs(difference)===1?' block ':' blocks ')+(difference>0?'above':'below')+' your footing'));
      return;
    }
    needlewalkRegisterAction.disabled=true;
    try{
      const result=await owner.use();
      if(owner!==needlewalkRegister||!result)return;
      if(result.kind==='needlewatch-inscription-read')message(result.text);
      else if(result.kind==='needlewatch-warden-defeated')message('Warden Vane recovered');
      else if(result.kind==='dungeon-puzzle-inspected-verified')message('Wind Register inspected');
      else if(result.kind==='dungeon-concealed-door-revealed')message('Concealed stone panel opened');
      else if(result.kind==='dungeon-puzzle-solved')message(world.base?.celestialFrontierDungeon?'Dungeon puzzle solved':'Wind Register solved');
      else if(result.kind==='dungeon-reward-taken'){
        const name=result.awards[0].itemId.split(':').at(-1).split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
        message(world.base?.celestialFrontierDungeon?'Recovered '+name:'Surveyor’s Spirit Level recovered');
      }
      else message('Wind Register · '+result.progress.dials.join(' '));
    }catch{handleNeedlewalkRegisterFailure(owner,'The Wind Register record could not be saved.');}
    finally{needlewalkRegisterAction.disabled=false;if(event.detail>0)canvas.focus({preventScroll:true});}
  };
  needlewalkLevelInspect.onclick=async()=>{
    const owner=needlewalkRegister;
    if(!owner?.canInspectLevel?.())return;
    needlewalkLevelInspect.disabled=true;
    try{
      const result=await owner.use({inspectLevel:true});
      if(owner===needlewalkRegister&&result?.kind==='dungeon-reward-inspected-verified')
        message('Surveyor’s Spirit Level inspected');
    }catch{handleNeedlewalkRegisterFailure(owner,'The Spirit Level inspection could not be saved.');}
    finally{needlewalkLevelInspect.disabled=false;}
  };
  let lastDungeonAttempt=-Infinity,lastDungeonCamp=null;
  const exploration=installExplorationMap({storage:localStorage,getWorld:()=>world,getPlayer:()=>player,
    readDungeonMap:()=>dungeonDiscovery?.readMap(player)??null,
    canDiscoverFrontier:()=>!temporalSlot&&!g2CreativeEnabled&&!storageReadOnly,
    frontierFormationResidentAt:(x,y,z)=>{
      const section=runtimeSectionForY(y);
      if(section===null)return false;
      const key=runtimeMeshKey(chunkCoord(x),chunkCoord(z),section);
      return chunks.has(key)||nearbyIslandTerrain.entries.has(key);
    },
    onOpen:()=>{worldEditSound?.suspend();worldEditParticles?.pause();cancelAllPointers();},
    canOpen:()=>!temporalSlot&&!nativeDimension&&!crossingBusy&&help.hidden&&!document.hidden&&!graphicsLost,
    residentAt:(x,y,z)=>{const s=runtimeSectionForY(y);return s!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),s));},
    upperOccupiedAt:(x,z,s)=>upperOccupancy(world,runtimeMeshKey(chunkCoord(x),chunkCoord(z),s)),
    upperResidentAt:(x,z,s)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),s)),
    readUpper:(x,y,z)=>manual14.layer.get([x,y,z])?.numericId??pack3.getAt(x,y,z)?.id??(pack5Builder?.layer.cell([x,y,z])?1:world.get(x,y,z))});
  const temporalMinimap=temporalSlot?new TemporalMinimap(document.getElementById('miniMap')):null;
  if(temporalMinimap){
    const overlay=document.getElementById('explorationOverlay');
    const map=document.getElementById('expandedMap');
    map.width=256;map.height=256;
    const expanded=new TemporalMinimap(map);
    const summary=document.getElementById('explorationSummary');
    summary.textContent='Green shows this lifetime. Purple shows earlier discoveries.';
    const heading=overlay.querySelector('strong');
    heading.textContent='DISCOVERED COLUMNS';
    for(const child of overlay.querySelector('.exploration-panel').children)
      if(!['HEADER','CANVAS'].includes(child.tagName)&&child!==summary&&child.id!=='explorationCoordinates')child.hidden=true;
    document.getElementById('miniMapButton').addEventListener('click',event=>{
      if(!help.hidden||document.hidden||graphicsLost)return;
      event.stopImmediatePropagation();
      cancelAllPointers();
      const {x,z}=temporalSlot.session.player.pose;
      document.getElementById('explorationCoordinates').textContent=`X ${Math.floor(x)} · Z ${Math.floor(z)}`;
      expanded.paint(temporalSlot.session);
      overlay.hidden=false;
      document.getElementById('closeExploration').focus();
    },true);
    const closeTemporalMap=event=>{
      event.stopImmediatePropagation();
      event.preventDefault();
      overlay.hidden=true;canvas.focus({preventScroll:true});
    };
    overlay.addEventListener('click',event=>{
      if(event.target.id==='closeExploration')closeTemporalMap(event);
    },true);
    overlay.addEventListener('pointerdown',event=>{
      if(event.target===overlay)closeTemporalMap(event);
    },true);
    document.addEventListener('keydown',event=>{
      if(!overlay.hidden&&event.key==='Escape')closeTemporalMap(event);
    },true);
  }
  let jumpQueued=false;
  const keys=new Set(),joystick={x:0,y:0},lookStick={x:0,y:0};
  const heldPointers=new Map();
  let precisionHeld=false;
  let frame=0,lastFrame=performance.now(),changed=false;
  const frameHistory=new FrameHistory(360);
  let rendererFlightCapture=null;
  const meshCadence=new MeshFrameCadence({budgetMs:12,maxCooldown:2});
  const gpuRetry=new GpuUploadRetry({baseDelayMs:250,maxDelayMs:8000});
  const mirrorQueue=new MirrorWriteQueue(raw=>writeMirror(raw,databaseFactory,snapshotOptions));
  const mirrorStatus=document.getElementById('mirrorStatus');
  const mirrorSlot=document.getElementById('mirrorSlot');
  const mirrorDownload=document.getElementById('mirrorDownload');
  let mirrorEnabled=false,mirrorTimer=null,mirrorDownloadUrl=null;
  const pendingMirrors=new Map();
  try{mirrorEnabled=localStorage.getItem(MIRROR_PREF)==='enabled';}catch(_){}
  function clearMirrorDownload(){
    if(mirrorDownloadUrl){URL.revokeObjectURL(mirrorDownloadUrl);mirrorDownloadUrl=null;}
    mirrorDownload.hidden=true;mirrorDownload.removeAttribute('href');
  }
  function verifiedLiveBytes(){
    if(caveSession)throw Error('Cave profiles are isolated; legacy mirror cannot capture a cave world');
    if(storageReadOnly)throw Error('Protected read-only world: keep original damaged data');
    const raw=localStorage.getItem(worldSlotKey(world.seed));
    if(!raw||raw!==JSON.stringify(world.save()))
      throw Error('Live world does not match a verified primary save. Use SAVE first.');
    if(world.base instanceof FourRegionWorld){
      const verified=openM2World(localStorage,planM2WorldChoice(String(world.seed)),{authoredTerrain:world.base.authoredTerrain});
      const bundle=exportM2World(world);
      if(verified.warning||exportM2World(verified.world)!==bundle)
        throw Error('Live profile or Pack 2 state differs from the verified save. Use SAVE first.');
      return bundle;
    }
    return raw;
  }
  function queueMirror(seed,raw,{announceSuccess=true}={}){
    return mirrorQueue.enqueue(raw,snapshotOptions).then(
      result=>{
        if(announceSuccess)mirrorStatus.textContent='Verified device mirror for seed '+seed+
          ', '+result.edits+' edits. The prior verified copy is retained.';
        return result;
      },
      error=>{mirrorStatus.textContent='MIRROR NOT VERIFIED for seed '+seed+': '+String(error)+
        '. Local world save is unchanged; export JSON.';throw error;}
    );
  }
  function flushMirror(){
    if(mirrorTimer!==null){clearTimeout(mirrorTimer);mirrorTimer=null;}
    const tasks=[...pendingMirrors.entries()];pendingMirrors.clear();
    return Promise.allSettled(tasks.map(([seed,{raw,announceSuccess}])=>queueMirror(seed,raw,{announceSuccess})));
  }
  function scheduleMirrorForWorld({announceSuccess=true}={}){
    if(!mirrorEnabled)return;
    try{
      const raw=verifiedLiveBytes();
      pendingMirrors.set(world.seed,{raw,announceSuccess});
      if(mirrorTimer!==null)clearTimeout(mirrorTimer);
      mirrorTimer=setTimeout(()=>{flushMirror();},400);
      if(announceSuccess)mirrorStatus.textContent='Local save verified; device mirror queued (not yet verified).';
    }catch(error){mirrorStatus.textContent='Device mirror pending: '+String(error.message||error);}
  }
  async function settleMirrorWrites(){await flushMirror();await mirrorQueue.idle();}
  let renderPreset='balanced';
  try{renderPreset=normalizeRenderPreset(localStorage.getItem(RENDER_PREF));}catch(_){}
  const renderSelect=document.getElementById('renderPreset');
  renderSelect.value=renderPreset;
  renderSelect.addEventListener('change',()=>{
    renderPreset=normalizeRenderPreset(renderSelect.value);
    try{localStorage.setItem(RENDER_PREF,renderPreset);}catch(_){}
    message('3D pixel workload: '+renderSelect.selectedOptions[0].textContent);
  });
  const CONTROL_SIZE_KEY='mythwrought-v005-control-size';
  let controlSize='regular';
  try{controlSize=normalizeControlSize(localStorage.getItem(CONTROL_SIZE_KEY));}catch(_){}
  const CAMERA_PREF='mythwrought-v003-look-percent';
  const LOOK_MODE_KEY='mythwrought-v004-look-mode';
  let lookMode='swipe';
  try{lookMode=selectedLookMode(localStorage.getItem(LOOK_MODE_KEY));}catch(_){}
  let sensitivity=1;
  try{
    const stored=Number(localStorage.getItem(CAMERA_PREF));
    if(stored>=50&&stored<=180)sensitivity=stored/100;
  }catch(_){}
  const eye=()=>[player.x,player.feet+1.55,player.z];
  const facing=()=>forwardVector(player.yaw,player.pitch);
  function safePolishPitch(offset){
    if(!offset||!help.hidden||exploration.isOpen()||graphicsLost||nativeDimension||crossingBusy||
      g2Active()||pack5Mode||storageReadOnly||!player.onGround)return false;
    const origin=eye(),direction=pitch=>forwardVector(player.yaw,pitch);
    return permitsRenderPitch({pitch:player.pitch,offset,maxPitch:MAX_PITCH,
      clear:()=>polishTerrainResident(...origin.map(Math.floor))&&!collides(world,player.x,player.feet,player.z),
      creatureNear:()=>{
        if(!mobSession)return false;
        const actors=mobSession.engine?.all?.();
        return !Array.isArray(actors)||actors.some(actor=>['active','idle'].includes(actor.state)&&
          Math.hypot(actor.position[0]-origin[0],actor.position[1]-origin[1],actor.position[2]-origin[2])<6);
      },
      voxelPick:pitch=>raycast(world,origin,direction(pitch),6),
      sceneryPick:pitch=>{
        if(!hasLiveScenery())return null;
        const scene=stagedScene();
        return scene?scene.pick(origin,direction(pitch),6):{};
      },
      furniturePick:pitch=>pack5Builder?.layer.raycast(origin,direction(pitch),6)??null});
  }
  let privateInventory=developmentHost?.inventory, fishingEquipped=false, fishingReview=null;
  const privateFishing=developmentHost?.connectFishing?.({
    getWorld:()=>world, readPlayer:()=>starterInputActive()?player:null, readInventory:()=>privateInventory,
    isEquipped:()=>fishingEquipped,
    submitCatch:new URLSearchParams(location.search).has('oasis-fishing-settlement-fixture')?
      (request,current)=>starterCombat?.settleFishing(request,current):undefined,
    isResident:([x,y,z])=>{
      const section=runtimeSectionForY(y);
      return section!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),section));
    }
  });
  const renderPrivateInventory=developmentHost?.mountInventory?.(document.getElementById('advancedMenu'),
    privateInventory,craftPrivateItem,privateFishing?{equipped:()=>fishingEquipped,toggle:()=>{
      fishingEquipped=!fishingEquipped;
      clearPrivateCast();
      showFishingControl();
    }}:null);
  function updatePrivateInventory(inventory){
    privateInventory=inventory;
    renderPrivateInventory?.(inventory);
  }
  function showFishingControl(stage){
    const button=document.getElementById('dig');
    const label=fishingEquipped?(stage==='bite'?'Reel in':stage==='cast'?'Reel early':'Cast'): 'Mine targeted block';
    button.textContent=fishingEquipped?(stage==='cast'||stage==='bite'?'REEL':'CAST'):'MINE';
    button.setAttribute('aria-label',label);
  }
  function clearPrivateCast(){
    if(privateFishing?.cancel())showFishingControl();
  }
  function presentPrivateFishing(result){
    if(!result)return;
    showFishingControl(result.stage);
    if(result.stage==='cast')message('Cast · wait for a bite');
    else if(result.stage==='bite')message('Bite! Reel in');
    else if(result.stage==='submitted'){
      fishingReview=result.request;
      if(result.settlement){
        message('Verifying catch');
        void finishPrivateFishing(result.settlement);
      }else message('Successful reel · catch settlement pending');
    }else if(result.reason==='early-reel')message('Reeled too early');
    else if(result.reason==='missed-bite')message('Missed the bite');
    else if(result.reason==='await-owner-recovery')message('Verifying catch');
    else message('Fishing needs an equipped kit and a clear view of nearby natural water');
  }
  async function finishPrivateFishing(settlement){
    try{
      const result=await settlement;
      if(starterCombatClosed)return;
      if(result?.ok){
        const canonical=await developmentHost.readRoster();
        if(starterCombatClosed)return;
        if(canonical.ok){
          updatePrivateInventory(canonical.inventory);
          if(!privateInventory.stock['artifice:consumable:fiber-lure'])fishingEquipped=false;
          showFishingControl();
          message('Caught Oasis Perch');
          return;
        }
      }
    }catch{if(starterCombatClosed)return;}
    message('Oasis catch could not be verified');
  }
  function observePrivateCraft(){
    return help.hidden||!document.getElementById('advancedMenu').open||storageReadOnly||document.hidden||graphicsLost||g2Active()||
      !player.onGround||!(mobSession?.status().health>0)?null:[player.x,player.feet,player.z];
  }
  async function craftPrivateItem(recipeId){
    try{
      const result=await starterCombat?.craft(recipeId);
      if(!result?.ok||starterCombatClosed)return false;
      const canonical=await developmentHost.readRoster();
      if(!canonical.ok||starterCombatClosed)return false;
      updatePrivateInventory?.(canonical.inventory);
      return true;
    }catch{return false;}
  }
  let redwashCounter=null;
  function readRedwashAccess(){
    if(redwashCounter)return redwashCounter.read();
    const candidate=developmentHost?.connectRedwash?.(()=>world,()=>
      storageReadOnly||document.hidden||graphicsLost||g2Active()?null:player);
    const access=candidate?.read()??null;
    // Scenery collision mounts with the visible chunks. Capture the epoch on
    // the first supported arrival, after the native counter floor is resident.
    if(access)redwashCounter=candidate;
    return access;
  }
  const pauseAdventure=()=>{
    if(!help.hidden||exploration.isOpen()||document.hidden||graphicsLost)return false;
    cancelAllPointers();help.hidden=false;help.classList.add('mw-inventory-paused');return true;
  };
  const resumeAdventure=()=>{
    cancelAllPointers();help.classList.remove('mw-inventory-paused');help.hidden=true;
    canvas.focus({preventScroll:true});
  };
  function updateButtonForaging(){
    if(!buttonForageEnabled)return;
    const next=hasButtonMushroomForaging(world)&&!storageReadOnly&&mobWriter?.isCurrent()===true?world:null;
    if(buttonForageWorld!==next){
      buttonForage?.dispose();buttonForage=null;buttonForageWorld=next;
      buttonForageView?.dispose();buttonForageView=null;
      if(!next)return;
      const isCurrent=()=>world===next&&buttonForageWorld===next&&!storageReadOnly&&mobWriter?.isCurrent()===true;
      void Promise.all([import('./age-of-integration/private-button-mushroom-foraging.mjs'),
        import('./civilization/private-inventory-view.mjs')]).then(async ([forage,view])=>{
        if(!isCurrent())return;
        const owner=await forage.openButtonMushroomForaging({indexedDB:databaseFactory,world:next,isCurrent,
          readCraftPose:()=>isCurrent()&&!g2CreativeEnabled&&!nativeDimension?observePrivateCraft():null,
          readRevision:createMobSourceRevision(next),readHit:()=>
            isCurrent()&&!g2CreativeEnabled&&!nativeDimension&&!document.hidden&&!graphicsLost&&help.hidden&&
              !exploration.isOpen()&&player.onGround&&mobSession?.status().health>0&&nonblockBuffer?
              stagedScene()?.pick(eye(),facing()):null});
        if(!isCurrent()){owner.dispose();return;}
        buttonForage=owner;
        buttonForageView=view.mountPrivateInventory(document.getElementById('advancedMenu'),owner.inventory(),async recipe=>{
          const crafted=await owner.craft(recipe);
          if(buttonForage===owner)buttonForageView?.(owner.inventory());
          return crafted;
        },null,{...forage.buttonMushroomCrafts,id:'fieldHarvestInventory',titleText:'Foraging inventory',
          consumable:{...forage.trailRationSupply,read:owner.endurance,eat:async()=>{
            const eaten=await owner.eat();
            if(buttonForage===owner)buttonForageView?.(owner.inventory());
            return eaten;
          }}});
      }).catch(()=>{if(isCurrent())message('Foraging records unavailable');});
    }
    const owner=buttonForage;
    if(!owner?.working())return;
    void owner.advance(Math.floor(performance.now())).then(result=>{
      if(result&&buttonForage===owner){
        if(result.ok)buttonForageView?.(owner.inventory());
        message(result.ok?'Button Mushroom collected · '+result.count:'Gathering stopped');
      }
    }).catch(()=>{if(buttonForage===owner)message('Button Mushroom could not be collected');});
  }
  let frontierHarvestWorld=null,frontierHarvest=null,frontierFaunaCombat=null,frontierInventoryView=null,frontierRenewalCheck=0;
  let frontierEquippedTool=null,frontierFaunaYieldAction=null,frontierWindReaderAction=null,frontierAtmosphereAction=null;
  let frontierMarkerAction=null;
  const frontierToolButtons=new Map();
  function closeFrontierHarvest(){
    frontierHarvest?.dispose();frontierFaunaCombat?.dispose();frontierInventoryView?.dispose();
    frontierHarvest=null;frontierFaunaCombat=null;frontierHarvestWorld=null;frontierInventoryView=null;
    frontierEquippedTool=null;frontierToolButtons.clear();
    frontierFaunaYieldAction?.actions.remove();frontierFaunaYieldAction=null;
    frontierWindReaderAction?.remove();frontierWindReaderAction=null;
    frontierAtmosphereAction?.actions.remove();frontierAtmosphereAction=null;
    frontierMarkerAction?.actions.remove();frontierMarkerAction=null;
    frontierRenewalCheck=0;
  }
  function showFrontierInventory(owner){
    const inventory=owner.inventory();
    frontierInventoryView?.(inventory);
    if(!inventory.stock[frontierEquippedTool])frontierEquippedTool=null;
    for(const [id,{button,label}] of frontierToolButtons){
      const equipped=frontierEquippedTool===id;
      button.hidden=!inventory.stock[id];
      button.textContent=(equipped?'Unequip ':'Equip ')+label;
      button.setAttribute('aria-pressed',String(equipped));
    }
  }
  function readWindReader(owner){
    if(!owner?.hasWindReader()||!help.hidden||exploration.isOpen()||document.hidden||graphicsLost||
       nativeDimension||g2CreativeEnabled)return null;
    const resident=(x,y,z)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
    return observeFrontierWindReading(world,player,resident);
  }
  function readLightDustMarker(owner){
    if(frontierHarvest!==owner||frontierEquippedTool!==lightDustMarker.id||!owner?.inventory().stock[lightDustMarker.id]||
       !help.hidden||exploration.isOpen()||document.hidden||graphicsLost||nativeDimension||g2CreativeEnabled||
       storageReadOnly||g2Active())return null;
    const resident=(x,y,z)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
    const mark=observeLightDustSurveyPoint(world,player,resident);
    const action=mark&&exploration.readTrailMark(mark);
    return action?{mark,action}:null;
  }
  function updateFrontierHarvest(){
    const generator=world.base?.generationProfile?.generator;
    const botany=Boolean(world.base?.celestialFrontierBotany||world.base?.celestialFrontierLanterncaps);
    const label=botany?'Frontier':'Gleamstep';
    const next=alphaPreview&&!storageReadOnly&&(isGleamstepHarvestGenerator(generator)||botany)?world:null;
    if(next!==frontierHarvestWorld){
      closeFrontierHarvest();
      frontierHarvestWorld=next;
      if(!next)return;
      const current=()=>world===next&&frontierHarvestWorld===next&&!storageReadOnly&&!temporalReset;
      const readRevision=createMobSourceRevision(next);
      const growthTimeOrigin=Date.now()-performance.now();
      const readTime=temporalSlot?.readWorldTimeMs??
        (botany||needlebeakMoltPerch(next)?()=>Date.now():()=>Math.floor(growthTimeOrigin+performance.now()));
      const residentAt=(x,y,z)=>{
        const section=runtimeSectionForY(y);
        return section!==null&&(!temporalView||temporalView.hasColumn(x,z))&&
          chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),section));
      };
      const projectHarvest=changes=>{
        if(!current())return false;
        const affected=[];
        let complete=true;
        for(const [x,y,z,block] of changes){
          if(temporalSlot&&next.get(x,y,z)===block)continue;
          if(!next.set(x,y,z,block)){complete=false;break;}
          affected.push([x,y,z]);
        }
        if(!affected.length)return complete;
        if(!temporalSlot)changed=true;
        const [x,y,z]=affected[0];
        if(temporalSlot){
          for(const [ax,,az] of affected)for(const dx of [-1,0,1])for(const dz of [-1,0,1])
            temporal.invalidated.add(chunkKey(chunkCoord(ax+dx),chunkCoord(az+dz)));
          return complete;
        }
        refreshEditedMeshes(x,z,y,affected);
        return save()&&complete;
      };
      void Promise.all([import('./veilreach-expansion/gleamstep-harvest.mjs'),import('./civilization/private-inventory-view.mjs')])
        .then(async ([harvest,{mountPrivateInventory}])=>{
          if(!current())return;
          const canGather=()=>current()&&!g2CreativeEnabled&&!nativeDimension&&!document.hidden&&!graphicsLost&&
            help.hidden&&!exploration.isOpen();
          const combatSlot=temporalSlot&&wallrunnerEncounterPerch(next)?temporalSlot:null;
          if(combatSlot){
            const combat=await openFrontierFaunaCombat({indexedDB:databaseFactory,world:next,temporalCapture:combatSlot,
              isCurrent:()=>current()&&temporalSlot===combatSlot,
              readStrike:request=>canGather()?mobSession?.readNativeEncounterStrike?.(eye(),facing(),request):null,
              applyStrike:(outcome,request)=>canGather()?mobSession?.applyNativeEncounterStrike?.(outcome,request):null});
            if(!current()){combat?.dispose();return;}
            frontierFaunaCombat=combat;
          }
          const owner=await harvest.openGleamstepHarvest({indexedDB:databaseFactory,world:next,isCurrent:current,projectHarvest,readTime,
            temporalCapture:temporalSlot,
            readRevision,readCraftPose:()=>current()&&!g2CreativeEnabled&&!nativeDimension?observePrivateCraft():null,
            readEquipped:()=>frontierEquippedTool,
            readNearbyMolts:request=>canGather()&&player.onGround?mobSession?.nearbyFaunaMolt?.(request)??[]:[],
            readEncounterYield:request=>canGather()&&player.onGround?mobSession?.observeNativeFaunaYield?.(eye(),facing(),request):null,
            readAtmosphere:()=>canGather()?observeFrontierAtmosphere({world:next,player,tool:frontierEquippedTool,residentAt,
              phaseMs:skyPhase(performance.now())}):null,
            canRenewBotany:([x,y,z])=>current()&&!nativeDimension&&!g2CreativeEnabled&&residentAt(x,y,z)&&residentAt(x,y-1,z)&&
              !intersectsPlayerBlock(player,[x,y,z])&&!(hasLiveScenery()&&stagedScene()?.bodyIntersects([x,y,z,x+1,y+1,z+1])),
            readTarget:()=>canGather()?harvest.observeFrontierHarvest({world:next,player,eye:eye(),direction:facing(),
                residentAt,creative:false,revision:readRevision(),tool:frontierEquippedTool}):null});
          if(!current()){owner.dispose();return;}
          frontierHarvest=owner;
          if(temporalSlot){
            const {session}=temporalSlot;
            frontierEquippedTool=session.actorState(session.player.id)?.equipment.get('frontier-tool')?.itemId??null;
          }
          frontierInventoryView=mountPrivateInventory(document.getElementById('advancedMenu'),owner.inventory(),async recipe=>{
            try{
              const crafted=await owner.craft(recipe);
              if(frontierHarvest===owner)showFrontierInventory(owner);
              return crafted;
            }catch(error){
              if(!temporalSlot)throw error;
              storageReadOnly=true;
              message('Crafting needs recovery: '+String(error.message||error));
              return false;
            }
          },null,{id:'frontierInventory',...harvest.frontierInventoryCatalog(next)});
          const equipment=[];
          if(owner.supportsBoundWedge)equipment.push([boundWedgeTool,'Bound Wedge']);
          if(owner.supportsFieldVial)equipment.push([frontierFieldVial.id,frontierFieldVial.name]);
          if(owner.supportsLightDustMarker)equipment.push([lightDustMarker.id,lightDustMarker.name]);
          if(owner.supportsAshlarBrush)equipment.push([harvest.frontierAshlarBrush.id,harvest.frontierAshlarBrush.name]);
          for(const [id,label] of equipment){
            const button=document.createElement('button');
            button.type='button';
            button.onclick=async()=>{
              if(frontierHarvest!==owner||g2CreativeEnabled||nativeDimension||!owner.inventory().stock[id])return;
              const nextTool=frontierEquippedTool===id?null:id;
              if(temporalSlot?.inputBlocked)return;
              button.disabled=true;
              try{
                if(temporalSlot)await temporalSlot.recordFrontierTool(nextTool);
                if(frontierHarvest===owner){frontierEquippedTool=nextTool;showFrontierInventory(owner);}
              }catch(error){
                if(temporalSlot)storageReadOnly=true;
                message('Equipment change needs recovery: '+String(error.message||error));
              }finally{button.disabled=false;}
            };
            frontierToolButtons.set(id,{button,label});
            document.getElementById('frontierInventory').append(button);
          }
          const faunaYieldLabel=owner.encounterYieldLabel??owner.moltActionLabel;
          if(faunaYieldLabel){
            const encounter=Boolean(owner.encounterYieldLabel);
            const collectYield=encounter?owner.collectEncounterYield:owner.collectMolt;
            const available=encounter?owner.encounterYieldAvailable:owner.moltAvailable;
            const actions=document.createElement('div'),collect=document.createElement('button');
            actions.className='world-context-actions';
            actions.hidden=true;
            collect.type='button';
            collect.className='action';
            collect.textContent=faunaYieldLabel;
            collect.onclick=async()=>{
              if(frontierHarvest!==owner)return;
              collect.disabled=true;
              try{
                const result=await collectYield();
                if(frontierHarvest!==owner)return;
                showFrontierInventory(owner);
                if(result.ok)message('Collected '+result.item);
              }catch{if(frontierHarvest===owner)message(encounter?'The encounter yield could not be saved.':'The molt could not be saved.');}
              finally{collect.disabled=false;}
            };
            actions.append(collect);
            canvas.parentElement.append(actions);
            frontierFaunaYieldAction={actions,available};
          }
          if(owner.supportsWindReading){
            const reading=document.createElement('div'),read=document.createElement('button');
            reading.hidden=true;
            read.type='button';
            read.className='action';
            read.textContent='Read wind';
            read.onclick=()=>{
              if(frontierHarvest!==owner)return;
              const observation=readWindReader(owner);
              if(!observation)return;
              const lift='Updraft rises '+Math.round(observation.rise)+' blocks';
              message(observation.kind==='relay'?'Windcut Updraft '+observation.bearing+'° · '+lift:lift);
            };
            reading.append(read);
            relayContextActions.append(reading);
            frontierWindReaderAction=reading;
          }
          if(owner.supportsFieldVial){
            const actions=document.createElement('div'),collect=document.createElement('button');
            actions.className='world-context-actions';
            actions.hidden=true;
            collect.type='button';
            collect.className='action';
            collect.onclick=async()=>{
              if(frontierHarvest!==owner)return;
              collect.disabled=true;
              try{
                const item=await owner.collectAtmosphere();
                if(item&&frontierHarvest===owner){
                  showFrontierInventory(owner);
                  message('Collected '+item.name);
                }
              }catch{if(frontierHarvest===owner)message('The field sample could not be saved.');}
              finally{collect.disabled=false;}
            };
            actions.append(collect);
            canvas.parentElement.append(actions);
            frontierAtmosphereAction={actions,collect};
          }
          if(owner.supportsLightDustMarker){
            const actions=document.createElement('div'),use=document.createElement('button');
            actions.className='world-context-actions';
            actions.hidden=true;
            use.type='button';
            use.className='action';
            use.onclick=()=>{
              const observation=readLightDustMarker(owner);
              if(!observation)return;
              const {mark,action}=observation;
              if(exploration.changeTrailMark(mark,action))
                message(action==='remove'?'Light dust mark removed':'Light dust mark saved on the exploration map');
            };
            actions.append(use);
            canvas.parentElement.append(actions);
            frontierMarkerAction={actions,use};
          }
          showFrontierInventory(owner);
        }).catch(()=>{if(current())message(label+' gathering records unavailable');});
    }
    const owner=frontierHarvest;
    if(frontierFaunaYieldAction)frontierFaunaYieldAction.actions.hidden=!frontierFaunaYieldAction.available();
    if(frontierWindReaderAction)frontierWindReaderAction.hidden=!readWindReader(owner);
    if(frontierAtmosphereAction){
      const {actions,collect}=frontierAtmosphereAction;
      const sample=owner?.availableAtmosphere();
      actions.hidden=!sample;
      if(sample){
        const label=sample.resourceId===meadowDewResource?'Collect dawn dew':'Collect '+sample.item.name;
        if(collect.textContent!==label)collect.textContent=label;
      }
    }
    if(frontierMarkerAction){
      const {actions,use}=frontierMarkerAction;
      const mark=readLightDustMarker(owner);
      actions.hidden=!mark;
      if(mark){
        const label=mark.action==='remove'?'Remove survey mark':'Mark survey point';
        if(use.textContent!==label)use.textContent=label;
      }
    }
    const now=performance.now();
    if(owner&&now>=frontierRenewalCheck){
      frontierRenewalCheck=now+1000;
      const protectRegrowth=()=>{
        if(frontierHarvest!==owner)return;
        if(temporalSlot)storageReadOnly=true;
        message(label+' regrowth needs a verified save');
      };
      try{
        const renewed=owner.renew();
        if(temporalSlot&&renewed)void Promise.resolve(renewed).catch(protectRegrowth);
      }catch{protectRegrowth();}
    }
    if(!owner?.working())return;
    void owner.advance(Math.floor(now)).then(result=>{
      if(!result||frontierHarvest!==owner)return;
      showFrontierInventory(owner);
      message(result.ok?'Collected '+(result.item??'Plant Fiber'):label+' gathering stopped');
    }).catch(()=>{if(frontierHarvest===owner)message(label+' gathering could not be saved');});
  }
  let lastFrontierTreeCheck=-Infinity;
  function updateFrontierTrees(now){
    if(storageReadOnly||nativeDimension||g2CreativeEnabled||!help.hidden||exploration.isOpen()||
       now-lastFrontierTreeCheck<1000)return;
    const base=world.base;
    if(!base?.celestialFrontierTrees)return;
    lastFrontierTreeCheck=now;
    try{
      const cells=base.renewFrontierTree(world,Date.now(),cell=>{
        const [x,y,z]=cell,section=runtimeSectionForY(y);
        return section!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),section))&&
          !manual14.supportsLegacyCell(cell)&&!pack5Builder?.supportsLegacyCell(cell)&&
          !intersectsPlayerBlock(player,cell,base.naturalAndLandmarkBlock(...cell))&&
          !(hasLiveScenery()&&stagedScene()?.bodyIntersects([...cell,x+1,y+1,z+1]));
      },cells=>{
        const [[x,y,z]]=cells;
        refreshEditedMeshes(x,z,y,cells);
      });
      if(!cells)return;
      changed=true;
      if(!save())storageReadOnly=true;
    }catch{
      storageReadOnly=true;
      message('Tree regrowth needs a verified save');
    }
  }
  let redwashCommerceView=null;
  if(civGameFixture&&developmentHost?.connectRedwashCommerce&&
     new URLSearchParams(location.search).has('redwash-commerce-ui-fixture')){
    const marketWorld=world;
    void import('./civilization/private-redwash-commerce-view.mjs').then(({mountPrivateRedwashCommerce})=>{
      redwashCommerceView=mountPrivateRedwashCommerce({
        root:status.parentElement,readAccess:readRedwashAccess,
        openOwner:terms=>developmentHost.connectRedwashCommerce(terms,readRedwashAccess),
        onTrade:visit=>{
          if(world===marketWorld)exploration.observeInstitution({id:'redwash',label:'Redwash Provision House',point:visit.point});
        },
        pauseWorld:pauseAdventure,resumeWorld:resumeAdventure,
      });
    });
  }
  const firstDescentEnabled=loopback&&!civGameFixture&&(alphaPreview||launchOptions.has('first-descent-fixture'));
  const canWriteFirstDescent=()=>!alphaPreview||mobWriter?.isCurrent()===true;
  let firstDescent=null, questWorld=null, firstDescentLocation=null, lastDescentAttempt=-Infinity;
  function updateFirstDescent(now){
    if(!firstDescentEnabled)return;
    const generator=world.base?.generationProfile?.generator;
    const signed=world.seed===180&&(alphaPreview?isAetherwildsRelicGenerator(generator):generator===WORLD_ASCENSION_LOWEST_STAIR_GENERATOR);
    const generated=alphaPreview&&isFullUnderworldGenerator(generator)&&
      world.base.generatedUnderworldDescentCells?.length>0;
    const supported=signed||generated;
    const next=supported&&canWriteFirstDescent()?world:null;
    if(questWorld!==next){
      firstDescent?.dispose();firstDescent=null;
      questWorld=next;lastDescentAttempt=-Infinity;
      if(!next)return;
      const isCurrent=()=>world===next&&questWorld===next&&!storageReadOnly&&!nativeDimension&&!g2CreativeEnabled&&
        canWriteFirstDescent();
      void Promise.all([import('./age-of-integration/first-descent-fixture.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([quest,journal])=>{
        const owner=await quest.openFirstDescent({
          indexedDB:databaseFactory,world:next,readPlayer:()=>!document.hidden&&!graphicsLost&&help.hidden&&!exploration.isOpen()?player:null,
          readRevision:createMobSourceRevision(next),resident:([x,y,z])=>
            chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y))),
          isCurrent,
        });
        if(!isCurrent()){owner.dispose();return;}
        firstDescentLocation=owner.location;
        firstDescent=journal.mountFirstDescentJournal({root:status.parentElement,owner,
          pauseWorld:pauseAdventure,resumeWorld:resumeAdventure,notify:message});
      }).catch(()=>{
        if(isCurrent())message('Adventure Journal is unavailable');
      });
    }
    if(firstDescent&&now-lastDescentAttempt>=350&&help.hidden&&!exploration.isOpen()&&firstDescentLocation(player)){
      lastDescentAttempt=now;firstDescent.advance();
    }
  }
  function readDungeonAim(){
    if(!discoveryWorld||world!==discoveryWorld||storageReadOnly||nativeDimension||g2Active()||
       document.hidden||graphicsLost||!help.hidden||exploration.isOpen()||!player.onGround)return null;
    return {eye:eye(),forward:facing()};
  }
  function readDungeonFocus(){
    const aim=readDungeonAim();
    if(!aim)return null;
    const target=raycast(world,aim.eye,aim.forward,3);
    if(!target?.hit)return null;
    const [x,y,z]=target.hit;
    if(!chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y))))return null;
    return target.hit;
  }
  function readDungeonGate(){
    const gate=world.forgottenDepthsLayout?.gateAt(readDungeonFocus());
    return gate?.kind==='concealed-door'?gate:null;
  }
  function projectDungeonProgress(mounted,doors,walkways,retractions,floods,platforms,ambushes){
    const layout=mounted.forgottenDepthsLayout;
    const cells=[...layout.projectOpenDoors(doors),...layout.projectWalkways(walkways),...layout.projectRetractions(retractions),
      ...layout.projectFloods(floods),...layout.projectPlatforms(platforms),...layout.projectAmbushDoors(ambushes)];
    if(!cells.length)return;
    const [[x,y,z]]=cells;
    try{refreshEditedMeshes(x,z,y,cells);}
    catch{
      // The canonical terrain transition is already durable. Retire stale resident geometry
      // and let the original GPU queue rebuild from the same collision source.
      for(const chunk of chunks.values())deleteChunkBuffers(chunk);
      chunks.clear();pending.clear();lastStreamingCenter='';caveFarGpu.invalidate();
    }
  }
  function updateDungeonInventory(discovery){
    const {inventory,equipment}=discovery.read();
    if(!inventory)return;
    if(!dungeonInventory){
      dungeonInventory=document.createElement('section');
      dungeonInventory.className='looksetting';
      dungeonInventory.setAttribute('aria-label','Dungeon inventory');
      const title=document.createElement('h2');
      title.className='audit-title';title.textContent='Inventory';
      dungeonInventory.append(title,document.createElement('ul'));
      document.querySelector('#advancedMenu > summary').after(dungeonInventory);
    }
    const revision=inventory.revision+'/'+(equipment??'');
    if(dungeonInventory.dataset.revision===revision)return;
    const rows=discovery.readInventory().map(item=>{
      const row=document.createElement('li');
      if(item.icon){
        const icon=document.createElement('img');
        icon.src=item.icon;icon.alt='';icon.width=24;icon.height=24;
        row.append(icon);
      }
      const label=document.createElement('span');
      label.className='dungeon-inventory-item';label.textContent=item.count+' × '+item.name;
      row.append(label);
      if(item.canEquip){
        const equip=document.createElement('button');
        equip.type='button';equip.textContent=(item.equipped?'Unequip ':'Equip ')+item.name;
        equip.setAttribute('aria-pressed',String(item.equipped));
        equip.addEventListener('click',async()=>{
          equip.disabled=true;
          try{
            const changed=await discovery.equipMainHand(item.equipped?null:item.id);
            if(dungeonDiscovery===discovery){
              if(changed)updateDungeonInventory(discovery);
              message(changed?(item.equipped?'Weapon unequipped':'Weapon equipped'):'Equipment could not be changed');
            }
          }catch{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');}
          finally{equip.disabled=false;}
        });
        row.append(equip);
      }
      return row;
    });
    dungeonInventory.querySelector('ul').replaceChildren(...rows);
    dungeonInventory.dataset.revision=revision;
  }
  function updateDungeonDiscovery(now){
    const next=world.forgottenDepthsLayout?world:null;
    if(discoveryWorld!==next){
      dungeonPlatformButton?.remove();dungeonPlatformButton=null;
      dungeonInventory?.remove();dungeonInventory=null;
      dungeonJournal?.dispose();dungeonJournal=null;
      dungeonDiscovery?.dispose();dungeonDiscovery=null;
      dungeonEncounterRuntime=null;
      discoveryWorld=next;lastDungeonAttempt=-Infinity;lastDungeonCamp=null;
      if(!next)return;
      const isCurrent=()=>world===next&&discoveryWorld===next&&!storageReadOnly&&!nativeDimension&&!g2Active();
      const readPlayer=()=>!document.hidden&&!graphicsLost&&help.hidden&&!exploration.isOpen()?player:null;
      const resident=([x,y,z])=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
      void Promise.all([import('./age-of-integration/forgotten-depths-discovery.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs'),
        import('./age-of-integration/forgotten-depths-live-encounter.mjs')]).then(async ([dungeon,journal,encounters])=>{
        const discovery=await dungeon.openForgottenDepthsDiscovery({
          indexedDB:databaseFactory,world:next,isCurrent,readGate:readDungeonGate,
          onProgress:(...progress)=>projectDungeonProgress(next,...progress),notify:message,
          canAccept:()=>!document.hidden&&!graphicsLost&&help.classList.contains('mw-inventory-paused'),
          canEquip:()=>!document.hidden&&!graphicsLost&&!help.hidden&&document.getElementById('advancedMenu').open,
          readPlayer,
          readGravityPlayer:()=>mobSession?.riderPosition()?null:readPlayer(),
          readAmbush:()=>next.forgottenDepthsLayout.ambushAt(readDungeonFocus()),
          readEncounterEngine:()=>mobSession?.admitDungeonEncounter?mobSession.engine:null,
          deliverAlarm:(alert,point)=>isCurrent()&&mobSession?.hearDungeonAlarm(alert,point)===true,
          readBodies:()=>{
            const creatures=mobSession?.physicalBodies();
            if(!creatures)return null;
            const {x,feet,z}=player;
            return [[x-BODY_RADIUS,feet,z-BODY_RADIUS,x+BODY_RADIUS,feet+BODY_HEIGHT,z+BODY_RADIUS],...creatures];
          },
          resident,
        });
        if(!isCurrent()){discovery.dispose();return;}
        dungeonDiscovery=discovery;
        dungeonEncounterRuntime=encounters.createForgottenDepthsLiveEncounter({world:next,owner:discovery,
          readPlayer,readSession:()=>mobSession,resident,isCurrent});
        resetLiveMobSession();
        dungeonJournal=journal.mountCandidateAdventureJournal({root:status.parentElement,owner:discovery,
          pauseWorld:pauseAdventure,resumeWorld:resumeAdventure,questId:'discovery:quest:forgotten-passages',questName:'Forgotten Passages',
          trackingHint:'Explore rooms you have not already recorded.'});
        dungeonPlatformButton=document.createElement('button');
        dungeonPlatformButton.type='button';
        dungeonPlatformButton.className='adventure-fixture-entry';
        dungeonPlatformButton.hidden=true;
        dungeonPlatformButton.addEventListener('click',()=>discovery.usePlatform());
        status.parentElement.append(dungeonPlatformButton);

      }).catch(()=>{if(isCurrent())message('Forgotten Depths records are unavailable');});
    }
    dungeonDiscovery?.sampleRoute(now);
    dungeonDiscovery?.tickWalkway();
    dungeonDiscovery?.tickRetractions();
    dungeonDiscovery?.tickFloods();
    dungeonDiscovery?.tickPlatforms();
    dungeonDiscovery?.tickTraps();
    const clinicHealth=gardenCourtHealth?.health??avalancheHealth?.health??ordinaryClinicHealth?.health;
    if(mobSession&&clinicHealth?.isCurrent()&&dungeonDiscovery?.trapStatus()?.exposure.length)
      void dungeonDiscovery.settleTrapDamage(mobSession.settleDamage).catch(()=>{});
    dungeonDiscovery?.tickGravity();
    dungeonDiscovery?.tickAmbushes();
    if(dungeonPlatformButton){
      const action=dungeonDiscovery.platformInteraction();
      dungeonPlatformButton.hidden=!action;
      if(action){
        if(dungeonPlatformButton.textContent!==action.label)dungeonPlatformButton.textContent=action.label;
        dungeonPlatformButton.disabled=action.busy;
      }
    }
    if(dungeonDiscovery&&now-lastDungeonAttempt>=350){
      lastDungeonAttempt=now;
      const discovery=dungeonDiscovery;
      updateDungeonInventory(discovery);
      if(mobSession?.admitDungeonEncounter){
        const session=mobSession;
        dungeonEncounterRuntime?.admit();
        const defeat=discovery.recordEncounterDefeat();
        if(defeat){
          void defeat.then(committed=>{
            if(!committed||dungeonDiscovery!==discovery||mobSession!==session)return;
            session.reconcileDungeonEncounters();
            message('Dungeon creature defeated');
          }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
        }
      }
      const camp=discovery.readCamp(), campKey=camp?camp.id+'/'+camp.status:null;
      if(campKey!==lastDungeonCamp){
        lastDungeonCamp=campKey;
        if(camp)message(camp.sheltered?'Sheltered expedition camp':
          camp.status==='unfinished'?'Expedition camp needs a roof and posts':'Expedition camp is obstructed or unsupported');
      }
      void discovery.recordRoom().then(added=>{
        if(added&&dungeonDiscovery===discovery)message('Forgotten Depths room discovered');
      }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
    }
  }
  function updateNeedlewalkTrap(){
    const frontierDungeon=!temporalSlot&&world.base?.celestialFrontierDungeon;
    const next=world.base?.celestialFrontierNeedlewalkVault||frontierDungeon?world:null;
    if(next!==needlewalkTrapWorld){
      needlewalkTrapWorld=next;
      needlewalkTrap=null;
      if(!next)return;
      const current=()=>world===next&&needlewalkTrapWorld===next&&!storageReadOnly&&!nativeDimension&&!g2CreativeEnabled&&
        !temporalReset&&!temporalSlot?.inputBlocked;
      const loadTrap=frontierDungeon?
        import('./age-of-integration/frontier-dungeon-traps.mjs').then(module=>module.mountArchipelagoDungeonTrap):
        import('./age-of-integration/needlewalk-vault-traps.mjs').then(module=>module.mountNeedlewalkVaultTrap);
      void loadTrap.then(mountTrap=>{
        if(world!==next||needlewalkTrapWorld!==next)return;
        needlewalkTrap=mountTrap({world:next,readPlayer:shrinePlayer,isCurrent:current,notify:message,
          resident:([x,y,z])=>(!temporalView||temporalView.hasColumn(x,z))&&
            chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)))});
      }).catch(()=>{if(current())message('The dungeon trap mechanism is unavailable.');});
    }
    needlewalkTrap?.step();
  }
  function updateNeedlewalkRegister(){
    const frontierDungeon=!temporalSlot&&world.base?.celestialFrontierDungeon;
    const next=alphaPreview&&(world.base?.celestialFrontierNeedlewalkVault||frontierDungeon)?world:null;
    if(next!==needlewalkRegisterWorld){
      needlewalkRegister?.dispose();
      needlewalkRegister=null;
      needlewalkRegisterWorld=next;
      if(next){
        const current=()=>world===next&&needlewalkRegisterWorld===next&&!storageReadOnly&&!temporalReset;
        const readSettlingPlayer=()=>g2CreativeEnabled||nativeDimension?null:shrinePlayer();
        const readPlayer=()=>temporalSlot?.inputBlocked?null:readSettlingPlayer();
        const loadOwner=frontierDungeon?
          import('./age-of-integration/frontier-dungeon-owner.mjs').then(module=>module.openFrontierDungeon):
          import('./age-of-integration/needlewalk-register.mjs').then(module=>module.openNeedlewalkRegister);
        void loadOwner.then(async openOwner=>{
          const owner=await openOwner({indexedDB:databaseFactory,world:next,readPlayer,readSettlingPlayer,isCurrent:current,temporalCapture:temporalSlot,
            resident:([x,y,z])=>(!temporalView||temporalView.hasColumn(x,z))&&
              chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y))),
            readWardenDefeat:()=>world===next?needlewatchEncounter?.downed():null,
            readTrapWarning:()=>world===next&&needlewalkTrapWorld===next&&mobWriter?.isCurrent()===true?
              needlewalkTrap?.readWarning?.():null,
            onOpen(cells){
              if(!cells.length||!current())return;
              const [[x,y,z]]=cells;
              markMobSourceMutation(next);
              try{refreshEditedMeshes(x,z,y,cells);}
              catch{
                for(const chunk of chunks.values())deleteChunkBuffers(chunk);
                chunks.clear();pending.clear();lastStreamingCenter='';caveFarGpu.invalidate();
              }
            },
          });
          if(current())needlewalkRegister=owner;
          else owner?.dispose();
        }).catch(()=>{
          if(!current())return;
          if(temporalSlot?.paused)storageReadOnly=true;
          message('The Wind Register record is unavailable.');
        });
      }
    }
    const warning=needlewalkRegister?.recordTrapWarning?.();
    if(warning)void warning.catch(()=>{});
    const action=needlewalkRegister?.interaction();
    const level=action||g2CreativeEnabled||nativeDimension||!shrinePlayer()?.onGround?null:needlewalkRegister?.level?.();
    const inspectLevel=needlewalkRegister?.canInspectLevel?.()===true;
    needlewalkLevelInspect.hidden=!inspectLevel;
    needlewalkRegisterAction.hidden=!action&&!level;
    needlewalkRegisterControls.hidden=!action&&!level&&!inspectLevel;
    if(action){
      const frontier=world.base?.celestialFrontierDungeon;
      const kind=frontier?.puzzle.kind;
      const station=frontier&&frontier.puzzle.stations.findIndex(row=>row.id===action.station)+1;
      const item=action.item?.name??action.item?.split(':').at(-1).split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
      const control=kind==='rune-sequence'?'Activate rune '+station:kind==='paired-switches'?'Flip switch '+station:
        kind==='weighted-pedestals'?'Inspect weighted pedestals':'Turn '+(frontier?station:action.station)+' dial';
      const label=action.inscription?'Read Needlewatch inscription':item?'Take '+item:
        action.source==='dungeon:puzzle:inspect'?'Inspect Wind Register':action.clue?control+' · '+action.clue:'Open concealed stone panel';
      if(needlewalkRegisterAction.textContent!==label)needlewalkRegisterAction.textContent=label;
    }else if(level){
      const label='Read '+level.name;
      if(needlewalkRegisterAction.textContent!==label)needlewalkRegisterAction.textContent=label;
    }
  }
  let willowchoirAltar=null,willowchoirCourt=null;
  const shrinePlayer=()=>storageReadOnly||document.hidden||graphicsLost||g2Active()||!help.hidden||exploration.isOpen()?null:player;
  const readSchoolPlayer=()=>{
    if(storageReadOnly||document.hidden||graphicsLost||g2Active()||exploration.isOpen())return null;
    return help.hidden||help.classList.contains('mw-inventory-paused')&&
      document.querySelector('dialog.adventure-fixture-dialog[open]:not(.stock-commerce-dialog)')?player:null;
  };
  let frontierInscription=null;
  function updateFrontierInscription(){
    const relic=frontierLandmarkOwner?.collectible();
    if(!frontierInscription&&!world.base?.celestialFrontierStructure&&!relic)return;
    if(!frontierInscription){
      const controls=document.createElement('div');
      controls.className='world-context-actions';
      const button=document.createElement('button');
      button.type='button';
      button.className='action';
      button.textContent='Read inscription';
      const brush=document.createElement('button');
      brush.type='button';
      brush.className='action';
      brush.textContent='Brush inscription';
      brush.hidden=true;
      controls.append(button,brush);
      canvas.parentElement.append(controls);
      frontierInscription={controls,button,brush};
      brush.onclick=event=>{
        const owner=frontierLandmarkOwner;
        const stroke=owner?.brushInscription();
        if(!stroke)return;
        brush.disabled=true;
        void stroke.then(recorded=>{
          if(frontierLandmarkOwner===owner)message(recorded?'Inscription brushed':'Inscription brushing stopped');
        }).catch(()=>{
          if(frontierLandmarkOwner===owner)message('The Ashlar Brush record could not be saved');
        }).finally(()=>{brush.disabled=false;});
        if(event.detail>0)canvas.focus({preventScroll:true});
      };
      button.onclick=event=>{
        const owner=frontierLandmarkOwner;
        const artifact=owner?.collectible();
        if(artifact){
          const take=owner.takeRelic();
          if(!take)return;
          button.disabled=true;
          void take.then(saved=>{
            if(saved&&frontierLandmarkOwner===owner){
              frontierProgressJournal?.refresh();
              message('Recovered '+artifact.name);
            }
          }).catch(()=>{
            if(frontierLandmarkOwner===owner)message('The Frontier relic could not be saved');
          }).finally(()=>{button.disabled=false;});
          if(event.detail>0)canvas.focus({preventScroll:true});
          return;
        }
        const inscription=readFrontierInscription();
        if(inscription){
          message(inscription);
          const inspected=frontierLandmarkOwner?.inspect();
          if(inspected)void inspected.catch(()=>message('The Frontier inscription could not be saved'));
          const recorded=frontierScenarioOwner?.inspect();
          if(recorded)void recorded.then(reading=>{
            if(reading){message(reading);frontierProgressJournal?.refresh();}
          })
            .catch(()=>message('The Frontier watch record could not be saved'));
        }
        if(event.detail>0)canvas.focus({preventScroll:true});
      };
    }
    const label=relic?'Recover '+relic.name:'Read inscription';
    if(frontierInscription.button.textContent!==label)frontierInscription.button.textContent=label;
    frontierInscription.brush.hidden=frontierLandmarkOwner?.brushAvailable()!==true;
    frontierInscription.controls.hidden=!relic&&!readFrontierInscription()&&frontierInscription.brush.hidden;
  }
  function readFrontierInscription(){
    return !nativeDimension&&!g2CreativeEnabled?readMountedArchipelagoInscription(world,shrinePlayer(),
      (x,y,z)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)))):null;
  }
  const publicanObservation={
    getWorld:()=>world,
    readPlayer:()=>nativeDimension||g2CreativeEnabled||!(mobSession?.status().health>0)?null:shrinePlayer(),
    readCitizen:id=>mobSession?.citizenStatus?.(id)
  };
  function stockTradeVenue(){
    return ordinaryStock.find(owner=>owner.isTradeAvailable())??stockDesertCity??(stockSettlement?.openCommerce?stockSettlement:null);
  }
  function closeStockCommerce(){
    stockCommercePanel?.dispose();
    stockCommercePanel=null;
    if(stockCommerceDialog?.open)stockCommerceDialog.close();
    if(stockCommerceControls)stockCommerceControls.hidden=true;
    if(stockCityInventory)stockCityInventory(stockInventoryVenue?.commerce?.readInventory());
  }
  async function mountStockCityInventory(city){
    try{
      const {mountPrivateInventory}=await import('./civilization/private-inventory-view.mjs');
      if(stockTradeVenue()!==city||stockInventoryVenue===city)return;
      const host=city.commerce;
      if(!host)return;
      const paidUnits=receipt=>JSON.parse(receipt.outcome).units;
      const recovered=city.production?.funded??[];
      if(recovered.length)message('Paid '+recovered.reduce((total,receipt)=>total+paidUnits(receipt),0)+' '+host.currencyLabel+
        ' for earlier crafting.');
      stockCityInventory?.dispose();
      stockCityInventory=mountPrivateInventory(document.getElementById('advancedMenu'),host.readInventory(),async recipe=>{
        if(stockTradeVenue()!==city)return false;
        try{
          const crafted=await city.craft(recipe);
          await host.refresh();
          if(stockTradeVenue()===city)stockCityInventory?.(host.readInventory());
          if(!crafted)return false;
          const {payout}=crafted;
          if(payout.ok)return 'Paid '+paidUnits(payout.receipt)+' '+host.currencyLabel+'.';
          return payout.state==='treasury-exhausted'?'The production treasury is empty.':'Payment pending.';
        }catch{return false;}
      },null,{recipes:host.craftRecipe?[host.craftRecipe]:[],
        purse:{read:()=>city.commerce?.readWallet(),label:host.currencyLabel}});
      stockInventoryVenue=city;
    }catch{if(stockTradeVenue()===city)message('City inventory unavailable.');}
  }
  if(!developmentHost){
    stockCommerceControls=document.createElement('div');
    stockCommerceControls.className='world-context-actions';
    stockCommerceControls.hidden=true;
    const trade=document.createElement('button');
    trade.type='button';
    trade.className='action';
    trade.textContent='Trade';
    stockCommerceControls.append(trade);
    canvas.parentElement.append(stockCommerceControls);
    stockCommerceDialog=document.createElement('dialog');
    stockCommerceDialog.className='adventure-fixture-dialog stock-commerce-dialog';
    stockCommerceDialog.setAttribute('aria-label','Trade at Saffroncup');
    stockCommerceDialog.addEventListener('close',closeStockCommerce);
    document.body.append(stockCommerceDialog);
    trade.addEventListener('click',async()=>{
      const city=stockTradeVenue();
      if(!city?.isTradeAvailable()||stockCommerceDialog.open||trade.disabled)return;
      trade.disabled=true;
      try{
        const previous=city.commerce;
        const [{mountCommercePanel},host]=await Promise.all([
          import('./age-of-discovery/commerce-interface.mjs'),city.openCommerce()
        ]);
        if(!host||!(previous?await host.refresh():host.isAvailable())||stockTradeVenue()!==city)return;
        if(stockInventoryVenue!==city)void mountStockCityInventory(city);
        stockCommercePanel=mountCommercePanel(stockCommerceDialog,{...host,onClose:closeStockCommerce});
        stockCommerceDialog.setAttribute('aria-label','Trade at '+(city.commerceLabel??'Saffroncup'));
        stockCommerceDialog.showModal();
      }catch{message('Commerce unavailable.');}
      finally{trade.disabled=false;}
    });
  }
  const desertCityPublicanCounter=developmentHost?.connectDesertCityPublicanCounter?.(publicanObservation);
  const warmRoomControls=document.createElement('div');
  warmRoomControls.className='world-context-actions';
  warmRoomControls.hidden=true;
  const useWarmRoom=document.createElement('button');
  useWarmRoom.type='button';
  useWarmRoom.className='action';
  useWarmRoom.textContent='Use the warm room';
  warmRoomControls.append(useWarmRoom);
  if(isolatedMountain&&!developmentHost)canvas.parentElement.append(warmRoomControls);
  const ordinaryService=method=>{
    for(const owner of ordinaryStock){
      const visit=owner[method]?.();
      if(visit)return visit;
    }
    return stockSettlement?.[method]?.()??null;
  };
  const inspectionControls=document.createElement('div');
  inspectionControls.className='world-context-actions';
  inspectionControls.hidden=true;
  const acknowledgeInspection=document.createElement('button');
  acknowledgeInspection.type='button';
  acknowledgeInspection.className='action';
  inspectionControls.append(acknowledgeInspection);
  if(isolatedMountain&&!developmentHost)canvas.parentElement.append(inspectionControls);
  acknowledgeInspection.onclick=()=>{
    const visit=ordinaryService('acknowledgeInspection');
    if(!visit){message('The clerk is no longer presenting this record.');return;}
    inspectionControls.hidden=true;
    message('You acknowledge the '+visit.record.kind+' record with the clerk at '+visit.label+'.');
    canvas.focus({preventScroll:true});
  };
  const seedControls=document.createElement('div');
  seedControls.className='world-context-actions';
  seedControls.hidden=true;
  const confirmSorting=document.createElement('button');
  confirmSorting.type='button';
  confirmSorting.className='action';
  confirmSorting.textContent='Confirm seed sorting';
  seedControls.append(confirmSorting);
  if(isolatedMountain&&!developmentHost)canvas.parentElement.append(seedControls);
  confirmSorting.onclick=()=>{
    const visit=ordinaryService('confirmSeedSorting');
    if(!visit){message('The seed sorting could not be confirmed.');return;}
    seedControls.hidden=true;
    message('You confirm the seed sorting with the worker at '+visit.label+'.');
    canvas.focus({preventScroll:true});
  };
  const readWarmRoom=()=>ordinaryService('readWarmRoom');
  useWarmRoom.onclick=()=>{
    const visit=readWarmRoom();
    if(!visit)return;
    const facility=visit.service==='bathhouse'?'bathing court':'warm room';
    if(!exploration.observeInstitution(visit)){
      message('The '+facility+' visit could not be saved.');
      return;
    }
    message('You use the staffed '+facility+' at '+visit.label+'.');
    canvas.focus({preventScroll:true});
  };
  const lodgingControls=document.createElement('div');
  lodgingControls.className='world-context-actions';
  const bookRoom=document.createElement('button'),restInRoom=document.createElement('button');
  for(const [button,label] of [[bookRoom,'Rent a room'],[restInRoom,'Rest in rented room']]){
    button.type='button';button.className='action';button.textContent=label;button.hidden=true;
    lodgingControls.append(button);
  }
  const lodgingDialog=document.createElement('dialog');
  lodgingDialog.className='adventure-fixture-dialog stock-commerce-dialog';
  if(isolatedMountain&&!developmentHost){
    canvas.parentElement.append(lodgingControls);
    document.body.append(lodgingDialog);
  }
  bookRoom.onclick=()=>{
    const offer=ordinaryService('readLodgingOffer');
    if(!offer||lodgingDialog.open)return;
    lodgingDialog.setAttribute('aria-label',offer.label);
    const form=document.createElement('form'),label=document.createElement('label'),rooms=document.createElement('select');
    const confirm=document.createElement('button'),cancel=document.createElement('button');
    label.append('Guest room',rooms);
    for(const room of offer.rooms){
      const option=document.createElement('option');option.value=room.id;option.textContent=room.label;rooms.append(option);
    }
    confirm.textContent='Rent room for '+offer.tariff+' coins';
    cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>lodgingDialog.close();
    form.append(label,confirm,cancel);lodgingDialog.replaceChildren(form);
    form.onsubmit=async event=>{
      event.preventDefault();
      confirm.disabled=true;cancel.disabled=true;
      try{
        const result=await offer.book(rooms.value);
        lodgingDialog.close();
        let text='The room could not be rented.';
        if(result.ok)text='Room rented. Rest at your guest bed.';
        if(result.state==='lodging-placement-unavailable')text='This inn is not ready for a verified stay yet.';
        message(text);
      }catch{lodgingDialog.close();message('The room could not be rented.');}
      finally{canvas.focus({preventScroll:true});}
    };
    lodgingDialog.showModal();
  };
  restInRoom.onclick=async()=>{
    const rest=ordinaryService('readGuestRest');
    if(!rest||restInRoom.disabled)return;
    restInRoom.disabled=true;
    try{
      const result=await rest.use();
      message(result.ok?'You rest in the '+rest.label.toLowerCase()+'.':'The lodging stay could not be used.');
    }catch{message('The lodging stay could not be used.');}
    finally{restInRoom.disabled=false;canvas.focus({preventScroll:true});}
  };
  let hospitalControls=null;
  const gardenCourtControls=document.createElement('div');
  gardenCourtControls.className='world-context-actions';
  gardenCourtControls.hidden=true;
  const gardenCourtAid=document.createElement('button');
  gardenCourtAid.type='button';
  gardenCourtAid.className='action';
  gardenCourtAid.textContent='Ask Garden-Court Healer for aid';
  gardenCourtControls.append(gardenCourtAid);
  if(alphaPreview)canvas.parentElement.append(gardenCourtControls);
  async function mountGardenCourtHealth(settlement,writer){
    const healthWorld=world,session=writer.session;
    const isCurrent=()=>world===healthWorld&&mobSession===session&&mobWriter===writer&&writer.isCurrent()&&!storageReadOnly;
    const readPlayer=()=>!nativeDimension&&!g2CreativeEnabled?shrinePlayer():null;
    try{
      const {openGardenCourtHealth}=await import('./civilization/garden-court-health.mjs');
      if(!isCurrent())return;
      const owner=await openGardenCourtHealth({
        indexedDB:databaseFactory,site:settlement.temperateHealthSite,
        generator:healthWorld.base?.generationProfile?.generator,createTreatment:settlement.createTemperateTreatment,
        readTreatment:()=>readPlayer()?settlement.readTemperateTreatment():null,isPatientPresent:()=>Boolean(readPlayer()),
        isCurrent,legacyHealth:()=>session.status().health,now:()=>Math.floor(session.status().elapsed*1000),
        authorizeDamage(event){
          if(!readPlayer()||event?.type!=='damage'||event.target!=='player')return false;
          if(dungeonDiscovery?.authorizesTrapDamage(event))return true;
          const source=session.engine.get(event.source);
          return source?.species.classification==='hostile'&&source.species.combat.damage===event.amount&&
            session.query.residentAt(source.position);
        },
        candidateRespawn(){
          const spawn=newPlayer(healthWorld);
          return isCurrent()&&Math.hypot(player.x-spawn.x,player.z-spawn.z)<.05&&
            Math.abs(player.feet-spawn.feet)<.2&&!collides(healthWorld,player.x,player.feet,player.z);
        },
      });
      if(!owner||!isCurrent()||!session.useCanonicalHealth(owner.health)){owner?.close();return;}
      gardenCourtHealth=owner;
      if(owner.health.project()?.health===0){respawnPrototype();void session.revive();}
    }catch{if(isCurrent())message('The Garden-Court health record is unavailable.');}
  }
  const ordinaryClinicControls=document.createElement('div');
  ordinaryClinicControls.className='world-context-actions';
  ordinaryClinicControls.hidden=true;
  const ordinaryClinicAid=document.createElement('button');
  ordinaryClinicAid.type='button';
  ordinaryClinicAid.className='action';
  ordinaryClinicControls.append(ordinaryClinicAid);
  let ordinaryClinicLabel='';
  async function mountOrdinaryClinicHealth(clinic,writer){
    const healthWorld=world,session=writer.session,{namespace,name}=clinic.ward??{namespace:'snow-city',name:'field hospital'};
    const isCurrent=()=>world===healthWorld&&mobSession===session&&mobWriter===writer&&writer.isCurrent()&&!storageReadOnly;
    const readPlayer=()=>!nativeDimension&&!g2CreativeEnabled?shrinePlayer():null;
    try{
      const {openWardHealth,wardHealthScope}=await import('./civilization/garden-court-health.mjs');
      if(!isCurrent())return;
      const generator=healthWorld.base?.generationProfile?.generator;
      const owner=await openWardHealth({indexedDB:databaseFactory,site:clinic.healthSite,
        ward:{scope:wardHealthScope({seed:healthWorld.seed,generator},namespace),namespace},
        createTreatment:clinic.createTreatment,readTreatment:()=>readPlayer()?clinic.readTreatment():null,
        isPatientPresent:()=>Boolean(readPlayer()),isCurrent,
        legacyHealth:()=>session.status().health,now:()=>Math.floor(session.status().elapsed*1000),
        authorizeDamage(event){
          if(!readPlayer()||event?.type!=='damage'||event.target!=='player')return false;
          if(dungeonDiscovery?.authorizesTrapDamage(event))return true;
          const source=session.engine.get(event.source);
          return source?.species.classification==='hostile'&&source.species.combat.damage===event.amount&&
            session.query.residentAt(source.position);
        },
        candidateRespawn(){
          const spawn=newPlayer(healthWorld);
          return isCurrent()&&Math.hypot(player.x-spawn.x,player.z-spawn.z)<.05&&
            Math.abs(player.feet-spawn.feet)<.2&&!collides(healthWorld,player.x,player.feet,player.z);
        },
      });
      if(!owner||!isCurrent()||gardenCourtHealth||avalancheHealth||!session.useCanonicalHealth(owner.health)){owner?.close();return;}
      ordinaryClinicHealth=owner;
      ordinaryClinicLabel=clinic.label;
      ordinaryClinicAid.textContent='Ask '+clinic.label+' for aid';
      if(!ordinaryClinicControls.isConnected)canvas.parentElement.append(ordinaryClinicControls);
      if(owner.health.project()?.health===0){respawnPrototype();void session.revive();}
    }catch{if(isCurrent())message('The '+name+' health record is unavailable.');}
  }
  ordinaryClinicAid.onclick=async event=>{
    const owner=ordinaryClinicHealth;
    if(!owner?.observe()||nativeDimension||g2CreativeEnabled)return;
    ordinaryClinicAid.disabled=true;
    try{
      const result=await owner.treat();
      if(owner!==ordinaryClinicHealth)return;
      if(result.ok){
        const {healthBefore,healthAfter}=JSON.parse(result.receipt.outcome);
        message(ordinaryClinicLabel+' restored '+(healthAfter-healthBefore)+' health.');
      }else message(result.reason==='full-health'?'Your health is already full.':'Stand in the staffed treatment room for aid.');
    }catch{if(owner===ordinaryClinicHealth)message('The treatment could not be saved. Try again.');}
    finally{ordinaryClinicAid.disabled=false;if(event.detail>0)canvas.focus({preventScroll:true});}
  };
  gardenCourtAid.onclick=async event=>{
    const owner=gardenCourtHealth;
    if(!owner?.observe()||nativeDimension||g2CreativeEnabled)return;
    gardenCourtAid.disabled=true;
    try{
      const result=await owner.treat();
      if(owner!==gardenCourtHealth)return;
      if(result.ok){
        const {healthBefore,healthAfter}=JSON.parse(result.receipt.outcome);
        message('Garden-Court Healer restored '+(healthAfter-healthBefore)+' health.');
      }else message(result.reason==='full-health'?'Your health is already full.':'Stand in the staffed treatment room for aid.');
    }catch{if(owner===gardenCourtHealth)message('The treatment could not be saved. Try again.');}
    finally{gardenCourtAid.disabled=false;if(event.detail>0)canvas.focus({preventScroll:true});}
  };
  if(connectAvalancheHospital&&avalancheHospitalHealer){
    hospitalControls=document.createElement('div');
    hospitalControls.className='world-context-actions';
    hospitalControls.hidden=true;
    const treatment=document.createElement('button');
    treatment.type='button';
    treatment.className='action';
    treatment.textContent='Ask Avalanche Field Healer for aid';
    hospitalControls.append(treatment);
    canvas.parentElement.append(hospitalControls);
    const readPlayer=()=>g2CreativeEnabled?null:shrinePlayer();
    mountAvalancheHealth=session=>{
      if(!session)return;
      const hospitalWorld=world;
      const isCurrent=()=>mobSession===session&&world===hospitalWorld&&!storageReadOnly;
      void connectAvalancheHospital({ getWorld:()=>world,readPlayer,isCurrent,
        readHealer:()=>session.aimedCitizen?.(avalancheHospitalHealer.id,eye(),facing()),
        legacyHealth:()=>session.status().health,
        now:()=>Math.floor(session.status().elapsed*1000),
        authorizeDamage(event){
          if(!readPlayer()||event?.type!=='damage'||event.target!=='player')return false;
          if(dungeonDiscovery?.authorizesTrapDamage(event))return true;
          const source=session.engine.get(event.source);
          return source?.species.classification==='hostile'&&source.species.combat.damage===event.amount&&
            session.query.residentAt(source.position);
        },
        candidateRespawn(){
          if(!isCurrent())return false;
          const spawn=newPlayer(hospitalWorld);
          return Math.hypot(player.x-spawn.x,player.z-spawn.z)<.05&&Math.abs(player.feet-spawn.feet)<.2&&
            !collides(hospitalWorld,player.x,player.feet,player.z);
        },
      }).then(owner=>{
        if(!owner||!isCurrent()||!session.useCanonicalHealth(owner.health)){owner?.close();return;}
        avalancheHealth=owner;
        if(owner.health.project()?.health===0){
          respawnPrototype();
          void session.revive();
        }
      }).catch(()=>{if(isCurrent())message('The field hospital health record is unavailable.');});
    };
    mountAvalancheHealth(mobSession);
    treatment.onclick=async event=>{
      const owner=avalancheHealth;
      if(!owner?.observe())return;
      treatment.disabled=true;
      try{
        const result=await owner.treat();
        if(owner!==avalancheHealth)return;
        if(result.ok){
          const {healthBefore,healthAfter}=JSON.parse(result.receipt.outcome);
          message('Avalanche Field Healer restored '+(healthAfter-healthBefore)+' health.');
        }else message(result.reason==='full-health'?'Your health is already full.':'Face the field healer in the treatment room for aid.');
      }catch{if(owner===avalancheHealth)message('The treatment could not be saved. Try again.');}
      finally{treatment.disabled=false;if(event.detail>0)canvas.focus({preventScroll:true});}
    };
  }
  const observedInstitutions=new Set();
  let institutionPresent=null,updateCinnabarQuest=null,stockInstitutionWorld=null,readStockInstitution=null,closeStockCinnabar=null;
  let studySource=null,closeSchoolStudy=null,updateSchoolStudy=null;
  let stockTemple=null,stockTempleSource=null,reviewedStockTemple=null;
  let windcutAdventureWorld=null,windcutAdventure=null,windcutJournal=null,windcutMount=null;
  let hollowAdventure=null,hollowJournal=null,hollowMount=null,lanterncapAction=null;
  let returnAdventure=null,returnJournal=null,returnMount=null;
  let crewAdventure=null,crewJournal=null,crewMount=null;
  let returnMarkAdventure=null,returnMarkJournal=null,returnMarkMount=null;
  let readingNeedleAdventure=null,readingNeedleJournal=null,readingNeedleMount=null;
  let sealedRegisterAdventure=null,sealedRegisterJournal=null,sealedRegisterMount=null;
  let settlesNeedleAdventure=null,settlesNeedleJournal=null,settlesNeedleMount=null;
  let frontierExpedition=null,frontierExpeditionMount=null,frontierExpeditionJournals=[];
  let frontierRouteOwner=null,frontierRouteMount=null,frontierRouteResolved=false,frontierProgressJournal=null;
  let frontierLandmarkOwner=null,frontierLandmarkMount=null,frontierLandmarkResolved=false;
  let frontierFaunaOwner=null,frontierFaunaMount=null,frontierFaunaResolved=false;
  let frontierScenarioOwner=null,frontierScenarioMount=null,frontierScenarioResolved=false;
  let frontierArenaMount=null,frontierArenaResolved=false,frontierArenaAction=null;
  let frontierAchievementOwner=null,frontierAchievementMount=null;
  let visibleFrontierAchievements='';
  function disposeWindcutAdventure(){
    frontierProgressJournal?.dispose();frontierProgressJournal=null;
    frontierRouteOwner?.dispose();frontierRouteOwner=null;frontierRouteMount=null;frontierRouteResolved=false;
    frontierLandmarkOwner?.dispose();frontierLandmarkOwner=null;frontierLandmarkMount=null;frontierLandmarkResolved=false;
    frontierFaunaOwner?.dispose();frontierFaunaOwner=null;frontierFaunaMount=null;frontierFaunaResolved=false;
    frontierScenarioOwner?.dispose();frontierScenarioOwner=null;frontierScenarioMount=null;frontierScenarioResolved=false;
    frontierArenaOwner?.dispose();frontierArenaOwner=null;frontierArenaOwnerWorld=null;frontierArenaMount=null;frontierArenaResolved=false;
    frontierArenaAction?.remove();frontierArenaAction=null;
    frontierAchievementOwner?.dispose();frontierAchievementOwner=null;frontierAchievementMount=null;
    visibleFrontierAchievements='';
    for(const entry of frontierExpeditionJournals)entry.dispose();
    frontierExpeditionJournals=[];
    frontierExpedition?.dispose();frontierExpedition=null;frontierExpeditionMount=null;
    settlesNeedleJournal?.dispose();settlesNeedleJournal=null;
    settlesNeedleAdventure?.dispose();settlesNeedleAdventure=null;settlesNeedleMount=null;
    sealedRegisterJournal?.dispose();sealedRegisterJournal=null;
    sealedRegisterAdventure?.dispose();sealedRegisterAdventure=null;sealedRegisterMount=null;
    readingNeedleJournal?.dispose();readingNeedleJournal=null;
    readingNeedleAdventure?.dispose();readingNeedleAdventure=null;readingNeedleMount=null;
    returnMarkJournal?.dispose();returnMarkJournal=null;
    returnMarkAdventure?.dispose();returnMarkAdventure=null;returnMarkMount=null;
    crewJournal?.dispose();crewJournal=null;
    crewAdventure?.dispose();crewAdventure=null;crewMount=null;
    returnJournal?.dispose();returnJournal=null;
    returnAdventure?.dispose();returnAdventure=null;returnMount=null;
    hollowJournal?.dispose();hollowJournal=null;
    hollowAdventure?.dispose();hollowAdventure=null;hollowMount=null;
    lanterncapAction?.remove();lanterncapAction=null;
    windcutJournal?.dispose();windcutJournal=null;
    windcutAdventure?.dispose();windcutAdventure=null;windcutMount=null;
  }
  function mountWindcutFirstAscent(ports,bindJournal){
    const {world:currentWorld,isCurrent}=ports;
    if(windcutMount||windcutAdventure||!isCurrent()||
       !isSurveyedFrontierGenerator(currentWorld.base?.generationProfile?.generator)||
       !Number.isSafeInteger(currentWorld.base?.celestialFrontierGate?.launch))return;
    const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!isCurrent())return;
      const owner=await adventure.openFirstAscent(ports);
      if(!owner)return;
      if(windcutMount!==mount||!isCurrent()){owner.dispose();return;}
      windcutAdventure=owner;
      windcutJournal=bindJournal(adventure,journal,owner);
    }).catch(()=>{
      if(isCurrent()){
        message('Windcut survey records are unavailable');
        return false;
      }
    }).then(result=>{
      if(windcutMount===mount&&result!==false)windcutMount=null;
    });
    windcutMount=mount;
  }
  function mountWindcutFollowups(ports,journalFor){
    const {world:currentWorld,isCurrent}=ports;
    const ascent=windcutAdventure;
    if(!hollowMount&&!hollowAdventure&&isCurrent()&&ascent?.status()==='completed'&&
       currentWorld.base?.celestialFrontierLanterncaps?.length){
      const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
        const owner=await adventure.openUnderCrown(ports,()=>windcutAdventure===ascent&&ascent.status()==='completed');
        if(!owner)return;
        if(hollowMount!==mount||!isCurrent()){owner.dispose();return;}
        hollowAdventure=owner;
        hollowJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.underCrownQuest,
          'Follow either side passage into Windcut Hollow.');
        const action=document.createElement('button');
        action.type='button';action.className='adventure-fixture-entry';action.hidden=true;
        action.textContent='Examine Hollow Lanterncap';
        action.onclick=async()=>{
          action.disabled=true;
          try{if(await owner.inspect())message('Hollow Lanterncap recorded in the Adventure Journal.');}
          catch{if(isCurrent())message('The Lanterncap record could not be saved. Try again.');}
          finally{action.disabled=false;}
        };
        status.parentElement.append(action);lanterncapAction=action;
      }).catch(()=>{
        if(isCurrent()){
          message('Windcut Hollow records are unavailable');
          return false;
        }
      }).then(result=>{if(hollowMount===mount&&result!==false)hollowMount=null;});
      hollowMount=mount;
    }
    const hollow=hollowAdventure;
    if(!returnMount&&!returnAdventure&&isCurrent()&&hollow?.status()==='completed'){
      const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
        const owner=await adventure.openReturnRoute(ports,()=>hollowAdventure===hollow&&hollow.status()==='completed');
        if(!owner)return;
        if(returnMount!==mount||!isCurrent()){owner.dispose();return;}
        returnAdventure=owner;
        returnJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.returnRouteQuest,
          'Start at the original north Gleamstep landing.');
      }).catch(()=>{
        if(isCurrent()){
          message('Gleamstep survey records are unavailable');
          return false;
        }
      }).then(result=>{if(returnMount===mount&&result!==false)returnMount=null;});
      returnMount=mount;
    }
  }
  function mountCrewCordage(ports,journalFor,readHarvest){
    const route=returnAdventure;
    const current=()=>ports.isCurrent()&&returnAdventure===route&&route?.status()==='completed'&&Boolean(readHarvest());
    if(crewMount||crewAdventure||!current())return;
    const mount=Promise.all([import('./veilreach-expansion/gleamstep-crew-cordage-quest.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!current())return;
      const owner=await adventure.openCrewCordageQuest({...ports,isCurrent:current,readHarvest});
      if(crewMount!==mount||!current()){owner.dispose();return;}
      crewAdventure=owner;
      crewJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.crewCordageQuest,
        'Gather Plant Fiber from the rooted rush on the Gleamstep terraces.');
    }).catch(()=>{
      if(current()){
        message('Gleamstep crew records are unavailable');
        return false;
      }
    }).then(result=>{if(crewMount===mount&&result!==false)crewMount=null;});
    crewMount=mount;
  }
  function mountMissingReturnMark(ports,journalFor,readHarvest){
    const crew=crewAdventure;
    const current=()=>ports.isCurrent()&&crewAdventure===crew&&crew?.status()==='completed'&&Boolean(readHarvest());
    if(returnMarkMount||returnMarkAdventure||!ports.world.base?.celestialFrontierNeedlewatchRelay||!current())return;
    const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!current())return;
      const owner=await adventure.openMissingReturnMark(ports,current,readHarvest);
      if(!owner)return;
      if(returnMarkMount!==mount||!current()){owner.dispose();return;}
      returnMarkAdventure=owner;
      returnMarkJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.missingReturnMarkQuest,
        'Find the original Needlewatch sighting line and craft the Survey Marker Plates.');
    }).catch(()=>{
      if(current()){
        message('Needlewatch survey records are unavailable');
        return false;
      }
    }).then(result=>{if(returnMarkMount===mount&&result!==false)returnMarkMount=null;});
    returnMarkMount=mount;
  }
  function mountReadingNeedle(ports,journalFor,readHarvest){
    const mark=returnMarkAdventure;
    const current=()=>ports.isCurrent()&&returnMarkAdventure===mark&&mark?.status()==='completed'&&Boolean(readHarvest());
    const base=ports.world.base;
    if(readingNeedleMount||readingNeedleAdventure||!base?.celestialFrontierNeedlewalkVault||
       !base.celestialFrontierBotany||!current())return;
    const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!current())return;
      const owner=await adventure.openReadingNeedle(ports,current,readHarvest);
      if(!owner)return;
      if(readingNeedleMount!==mount||!current()){owner.dispose();return;}
      readingNeedleAdventure=owner;
      readingNeedleJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.readingNeedleQuest,
        'Assemble a Wind Reader, then descend the original stair to the Survey Vault.');
    }).catch(()=>{
      if(current()){
        message('Needlewalk survey records are unavailable');
        return false;
      }
    }).then(result=>{
      if(readingNeedleMount===mount&&result!==false)readingNeedleMount=null;
    });
    readingNeedleMount=mount;
  }
  function mountSealedRegister(ports,journalFor,readRegister,observeConcealed){
    const reading=readingNeedleAdventure;
    const current=()=>ports.isCurrent()&&readingNeedleAdventure===reading&&reading?.status()==='completed'&&Boolean(readRegister());
    if(sealedRegisterMount||sealedRegisterAdventure||!current())return;
    const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!current())return;
      const owner=await adventure.openSealedRegister(ports,current,readRegister,observeConcealed);
      if(!owner)return;
      if(sealedRegisterMount!==mount||!current()){owner.dispose();return;}
      sealedRegisterAdventure=owner;
      sealedRegisterJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.sealedRegisterQuest,
        'Inspect the solved Wind Register, then enter the concealed part of the Vault.');
    }).catch(()=>{
      if(current()){
        message('The sealed register record is unavailable');
        return false;
      }
    }).then(result=>{if(sealedRegisterMount===mount&&result!==false)sealedRegisterMount=null;});
    sealedRegisterMount=mount;
  }
  function mountNeedleSettles(ports,journalFor,readRegister,readHarvest){
    const sealed=sealedRegisterAdventure;
    const current=()=>ports.isCurrent()&&sealedRegisterAdventure===sealed&&sealed?.status()==='completed'&&
      Boolean(readRegister())&&Boolean(readHarvest());
    if(settlesNeedleMount||settlesNeedleAdventure||!current())return;
    const mount=Promise.all([import('./age-of-integration/windcut-survey-adventure.mjs'),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
      if(!current())return;
      const owner=await adventure.openNeedleSettles(ports,current,readRegister,readHarvest);
      if(!owner)return;
      if(settlesNeedleMount!==mount||!current()){owner.dispose();return;}
      settlesNeedleAdventure=owner;
      settlesNeedleJournal=journalFor(journal.mountCandidateAdventureJournal,owner,adventure.settlesNeedleQuest,
        'Inspect the recovered Spirit Level, craft its replacement bearing and return to the Needlewatch sighting line.');
    }).catch(()=>{
      if(current()){
        message('The Spirit Level journal record is unavailable');
        return false;
      }
    }).then(result=>{if(settlesNeedleMount===mount&&result!==false)settlesNeedleMount=null;});
    settlesNeedleMount=mount;
  }
  function mountFrontierAchievements(ports,evidence){
    if(frontierAchievementMount||frontierAchievementOwner||!ports.isCurrent())return;
    const mount=import('./age-of-integration/frontier-achievement-owner.mjs').then(async module=>{
      if(!ports.isCurrent())return;
      const owner=await module.openFrontierAchievementOwner({...ports,...evidence});
      if(frontierAchievementMount!==mount||!ports.isCurrent()){owner?.dispose();return;}
      frontierAchievementOwner=owner;
    }).catch(()=>{if(ports.isCurrent())message('Frontier achievements could not be recovered');})
      .finally(()=>{if(frontierAchievementMount===mount)frontierAchievementMount=null;});
    frontierAchievementMount=mount;
  }
  function updateFrontierAchievements(isCurrent,refreshJournal){
    const achievement=frontierAchievementOwner;
    if(achievement&&isCurrent()){
      const visible=achievement.read().map(definition=>definition.id).join(',');
      if(visible!==visibleFrontierAchievements){
        visibleFrontierAchievements=visible;
        refreshJournal();
      }
    }
    const award=achievement?.advance();
    if(award)void award.then(definition=>{
      if(!definition||frontierAchievementOwner!==achievement||!isCurrent())return;
      message('Achievement earned · '+definition.name);
    }).catch(()=>{if(frontierAchievementOwner===achievement&&isCurrent())message('The achievement could not be saved');});
  }
  function readFrontierQuestSettlement(id,chapters){
    for(const chapter of chapters){
      const evidence=chapter?.settlementEvidence();
      if(evidence?.questId===id)return evidence;
    }
    return null;
  }
  function updateTemporalWindcutAdventure(){
    const currentWorld=world;
    const isCurrent=()=>world===currentWorld&&!document.hidden&&!graphicsLost&&!storageReadOnly&&!temporalReset;
    const readPlayer=()=>isCurrent()&&help.hidden&&!exploration.isOpen()?player:null;
    const resident=(x,y,z)=>temporalView.hasColumn(x,z)&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
    const ports={indexedDB:databaseFactory,world:currentWorld,isCurrent,readPlayer,resident,
      readSight:()=>({eye:eye(),direction:facing()}),temporalCapture:temporalSlot};
    const journalFor=(mount,owner,{id,name},trackingHint,readLore)=>mount({
      root:status.parentElement,owner,readLore,
      readAchievements:()=>frontierAchievementOwner?.read()??[],
      pauseWorld:()=>isCurrent()&&!temporalSlot.inputBlocked&&pauseAdventure(),resumeWorld:resumeAdventure,
      questId:id,questName:name,trackingHint,
    });
    mountWindcutFirstAscent(ports,(adventure,journal,owner)=>
      journalFor(journal.mountCandidateAdventureJournal,owner,adventure.firstAscentQuest,
        'Follow the survey crew from the lower Windcut launch.',
        ()=>adventure.readWindcutSurveyorLore(windcutAdventure,hollowAdventure,returnAdventure)));
    mountWindcutFollowups(ports,journalFor);
    const readHarvest=()=>frontierHarvestWorld===currentWorld?frontierHarvest?.adventureEvidence():null;
    mountCrewCordage(ports,journalFor,readHarvest);
    mountMissingReturnMark(ports,journalFor,readHarvest);
    mountReadingNeedle(ports,journalFor,readHarvest);
    const readRegister=()=>needlewalkRegisterWorld===currentWorld?needlewalkRegister?.adventureEvidence?.()??null:null;
    const observeConcealed=request=>readPlayer()&&needlewalkRegisterWorld===currentWorld?
      needlewalkRegister?.observeConcealed?.(request)??null:null;
    mountSealedRegister(ports,journalFor,readRegister,observeConcealed);
    mountNeedleSettles(ports,journalFor,readRegister,readHarvest);
    const readResources=()=>frontierHarvestWorld===currentWorld?frontierHarvest?.resourceEvidence():null;
    if(!frontierAchievementMount&&!frontierAchievementOwner&&
       (returnAdventure?.status()==='completed'||settlesNeedleAdventure?.status()==='completed'||
        temporalSlot.hasOwnerCheckpoint(frontierAchievementLedger)||readResources()?.events.length))
      mountFrontierAchievements(ports,{
        readQuestSettlement:id=>readFrontierQuestSettlement(id,[returnAdventure,settlesNeedleAdventure]),
        readResources,
      });
    updateFrontierAchievements(isCurrent,()=>(settlesNeedleJournal??returnJournal??windcutJournal)?.refresh());
    if(!readPlayer()){
      returnAdventure?.resetMovement();
      if(lanterncapAction)lanterncapAction.hidden=true;
      return;
    }
    if(lanterncapAction)lanterncapAction.hidden=!hollowAdventure?.canInspect();
    for(const [owner,journal] of [[windcutAdventure,windcutJournal],[hollowAdventure,hollowJournal],
      [returnAdventure,returnJournal],[crewAdventure,crewJournal],[returnMarkAdventure,returnMarkJournal],
      [readingNeedleAdventure,readingNeedleJournal],[sealedRegisterAdventure,sealedRegisterJournal],
      [settlesNeedleAdventure,settlesNeedleJournal]]){
      const advanced=owner?.advance();
      if(!advanced)continue;
      void advanced.then(updated=>{if(updated&&isCurrent())journal?.refresh();})
        .catch(()=>{if(isCurrent())message('The Windcut survey could not be saved');});
    }
  }
  function updateWindcutAdventure(){
    const currentWorld=world;
    if(windcutAdventureWorld!==currentWorld){
      disposeWindcutAdventure();
      windcutAdventureWorld=currentWorld;
    }
    const isCurrent=()=>world===currentWorld&&!document.hidden&&!graphicsLost&&!storageReadOnly&&
      !g2CreativeEnabled&&!g2Active()&&!nativeDimension&&mobWriter?.isCurrent()===true;
    const readPlayer=()=>isCurrent()&&help.hidden&&!exploration.isOpen()?player:null;
    const resident=(x,y,z)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
    const ports={indexedDB:databaseFactory,world:currentWorld,readPlayer,resident,isCurrent,readSight:()=>({eye:eye(),direction:facing()})};
    const journalFor=(mount,owner,{id,name},trackingHint,readLore)=>mount({root:status.parentElement,owner,readLore,
      readAchievements:()=>frontierAchievementOwner?.read()??[],
      pauseWorld:()=>isCurrent()&&pauseAdventure(),resumeWorld:resumeAdventure,questId:id,questName:name,trackingHint,
      trackLandmark:close=>isCurrent()&&exploration.openLandmark(owner.nextLandmark(),close)});
    const profile=currentWorld.base?.generationProfile;
    const readResources=()=>frontierHarvestWorld===currentWorld?frontierHarvest?.resourceEvidence():null;
    const readRoutes=()=>frontierRouteOwner?.readEvidence();
    const readSightings=()=>readPlayer()?mobSession?.observeNativeFauna?.(eye(),facing())??[]:[];
    function openAchievementJournal(journal){
      frontierProgressJournal??=journal.mountFrontierAchievementJournal({root:status.parentElement,
        readAchievements:()=>frontierAchievementOwner?.read()??[],
        readLore:()=>[frontierArenaOwner?.readLore(),frontierScenarioOwner?.readLore(),frontierLandmarkOwner?.readLore()],
        pauseWorld:()=>isCurrent()&&pauseAdventure(),resumeWorld:resumeAdventure});
    }
    if(!frontierRouteResolved&&!frontierRouteMount&&isCurrent()&&currentWorld.base?.celestialFrontierArchipelago){
      const mount=Promise.all([import('./age-of-integration/frontier-route-owner.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([routes,journal])=>{
        const owner=await routes.openFrontierRouteOwner(ports);
        if(frontierRouteMount!==mount||!isCurrent()){owner?.dispose();return;}
        frontierRouteResolved=true;
        if(!owner)return;
        frontierRouteOwner=owner;
        openAchievementJournal(journal);
      }).catch(()=>{
        if(frontierRouteMount!==mount||!isCurrent())return;
        frontierRouteResolved=true;
        message('Frontier route records are unavailable');
      }).finally(()=>{if(frontierRouteMount===mount)frontierRouteMount=null;});
      frontierRouteMount=mount;
    }
    const routeAdvance=frontierRouteOwner?.advance();
    if(routeAdvance)void routeAdvance.catch(()=>{if(isCurrent())message('The Frontier route could not be saved');});
    if(!frontierLandmarkResolved&&!frontierLandmarkMount&&isCurrent()&&
       (currentWorld.base?.celestialFrontierStructure||currentWorld.base?.celestialFrontierCavern)){
      const mount=Promise.all([import('./age-of-integration/frontier-landmark-owner.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([landmarks,journal])=>{
        const owner=await landmarks.openFrontierLandmarkOwner({...ports,readRoutes,
          readAshlarBrush:()=>frontierHarvestWorld===currentWorld?frontierHarvest?.readAshlarBrush():null});
        if(frontierLandmarkMount!==mount||!isCurrent()){owner?.dispose();return;}
        frontierLandmarkResolved=true;
        if(!owner)return;
        frontierLandmarkOwner=owner;
        openAchievementJournal(journal);
        frontierProgressJournal.refresh();
      }).catch(()=>{
        if(frontierLandmarkMount!==mount||!isCurrent())return;
        frontierLandmarkResolved=true;
        message('Frontier landmark records are unavailable');
      }).finally(()=>{if(frontierLandmarkMount===mount)frontierLandmarkMount=null;});
      frontierLandmarkMount=mount;
    }
    const landmarkAdvance=frontierLandmarkOwner?.advance();
    if(landmarkAdvance)void landmarkAdvance.catch(()=>{if(isCurrent())message('The Frontier landmark could not be saved');});
    if(!frontierFaunaResolved&&!frontierFaunaMount&&isCurrent()&&surveyedFrontierObservationLayout(profile?.generator)){
      const mount=Promise.all([import('./age-of-integration/frontier-fauna-observation.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([fauna,journal])=>{
        const owner=await fauna.openFrontierFaunaObservation({...ports,fauna:nativeFauna,readSightings});
        if(frontierFaunaMount!==mount||!isCurrent()){owner?.dispose();return;}
        frontierFaunaResolved=true;
        if(!owner)return;
        frontierFaunaOwner=owner;
        openAchievementJournal(journal);
      }).catch(()=>{
        if(frontierFaunaMount!==mount||!isCurrent())return;
        frontierFaunaResolved=true;
        message('Frontier wildlife records are unavailable');
      }).finally(()=>{if(frontierFaunaMount===mount)frontierFaunaMount=null;});
      frontierFaunaMount=mount;
    }
    const faunaAdvance=frontierFaunaOwner?.advance();
    if(faunaAdvance)void faunaAdvance.then(id=>{
      if(id&&isCurrent())message('Wildlife recorded · '+nativeFauna.find(owner=>owner.species.id===id)?.species.displayName);
    }).catch(()=>{if(isCurrent())message('The Frontier wildlife sighting could not be saved');});
    if(!frontierScenarioResolved&&!frontierScenarioMount&&isCurrent()&&frontierScenarioForGenerator(profile?.generator)){
      const mount=Promise.all([import('./age-of-integration/frontier-timed-scenario.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([scenarios,journal])=>{
        const owner=await scenarios.openFrontierTimedScenario({...ports,fauna:nativeFauna,readSightings,
          readGathering:id=>frontierHarvestWorld===currentWorld?frontierHarvest?.readGatheringWitness(id):null,
          readDungeon:()=>needlewalkRegisterWorld===currentWorld?needlewalkRegister?.watchProgress?.():null,
          readPhase:()=>sampleSkyClock(skyClock,performance.now())});
        if(frontierScenarioMount!==mount||!isCurrent()){owner?.dispose();return;}
        frontierScenarioResolved=true;
        if(!owner)return;
        frontierScenarioOwner=owner;
        openAchievementJournal(journal);
        frontierProgressJournal.refresh();
      }).catch(()=>{
        if(frontierScenarioMount!==mount||!isCurrent())return;
        frontierScenarioResolved=true;
        message('Frontier watch records are unavailable');
      }).finally(()=>{if(frontierScenarioMount===mount)frontierScenarioMount=null;});
      frontierScenarioMount=mount;
    }
    const scenarioAdvance=frontierScenarioOwner?.advance();
    if(scenarioAdvance)void scenarioAdvance.then(reading=>{
      if(reading&&isCurrent()){message(reading);frontierProgressJournal?.refresh();}
    })
      .catch(()=>{if(isCurrent())message('The Frontier watch record could not be saved');});
    if(!frontierArenaResolved&&!frontierArenaMount&&isCurrent()&&frontierEncounterForGenerator(profile?.generator)){
      const mount=Promise.all([import('./age-of-integration/frontier-encounter-settlement.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([encounters,journal])=>{
        const owner=await encounters.openFrontierEncounterSettlement({...ports,
          readDowned:()=>readPlayer()?frontierLiveArena?.downed():null});
        if(frontierArenaMount!==mount||!isCurrent()){owner?.dispose();return;}
        frontierArenaResolved=true;
        if(!owner)return;
        frontierArenaOwner=owner;
        frontierArenaOwnerWorld=currentWorld;
        openAchievementJournal(journal);
        frontierProgressJournal.refresh();
        const actions=document.createElement('div'),collect=document.createElement('button');
        actions.className='world-context-actions';
        actions.hidden=true;
        collect.type='button';
        collect.className='action';
        collect.textContent='Recover Frontier relic';
        collect.onclick=async()=>{
          if(frontierArenaOwner!==owner)return;
          collect.disabled=true;
          try{
            const recovered=await owner.collect();
            if(recovered&&frontierArenaOwner===owner){
              frontierProgressJournal?.refresh();
              message('Recovered '+recovered);
            }
          }catch{if(frontierArenaOwner===owner)message('The Frontier relic could not be saved');}
          finally{collect.disabled=false;}
        };
        actions.append(collect);
        canvas.parentElement.append(actions);
        frontierArenaAction=actions;
      }).catch(()=>{
        if(frontierArenaMount!==mount||!isCurrent())return;
        frontierArenaResolved=true;
        message('Frontier encounter records are unavailable');
      }).finally(()=>{if(frontierArenaMount===mount)frontierArenaMount=null;});
      frontierArenaMount=mount;
    }
    if(frontierArenaAction)frontierArenaAction.hidden=!frontierArenaOwner?.collectible();
    if(!frontierExpeditionMount&&!frontierExpedition&&isCurrent()&&
       (isFrontierExpeditionGenerator(profile?.generator)||hasHalflightCommission(currentWorld.base??currentWorld)||
        hasWindfoldCommission(currentWorld.base??currentWorld)||hasCloudwellRimCircuit(currentWorld.base??currentWorld))){
      const mount=Promise.all([import('./age-of-integration/frontier-expedition-adventure.mjs'),
        import('./age-of-discovery/first-descent-journal.mjs')]).then(async ([adventure,journal])=>{
        const owner=await adventure.openFrontierExpedition({...ports,readResources,
          readDungeon:()=>needlewalkRegisterWorld===currentWorld?needlewalkRegister?.questEvidence?.():null});
        if(!owner)return;
        if(frontierExpeditionMount!==mount||!isCurrent()){owner.dispose();return;}
        frontierExpedition=owner;
        frontierExpeditionJournals=owner.chapters.map(({definition,owner:chapter})=>
          journalFor(journal.mountCandidateAdventureJournal,chapter,definition,definition.description,owner.readLore));
      }).catch(()=>{if(isCurrent())message('Frontier expedition records are unavailable');})
        .finally(()=>{if(frontierExpeditionMount===mount)frontierExpeditionMount=null;});
      frontierExpeditionMount=mount;
    }
    if(frontierExpedition&&isCurrent()){
      for(const {owner} of frontierExpedition.chapters){
        const progressed=owner.advance();
        if(!progressed)continue;
        void progressed.then(updated=>{if(updated)frontierExpeditionJournals[0]?.refresh();}).catch(()=>{});
        break;
      }
    }
    mountWindcutFirstAscent(ports,(adventure,journal,owner)=>
      journalFor(journal.mountCandidateAdventureJournal,owner,adventure.firstAscentQuest,
        'Follow the survey crew from the lower Windcut launch.',()=>isCurrent()&&
          adventure.readWindcutSurveyorLore(windcutAdventure,hollowAdventure,returnAdventure)));
    mountWindcutFollowups(ports,journalFor);
    const ascent=windcutAdventure;
    if(!isCurrent()){
      returnAdventure?.resetMovement();
      frontierExpedition?.resetMovement();
      frontierRouteOwner?.resetMovement();
      frontierScenarioOwner?.resetMovement();
    }
    const readHarvest=()=>frontierHarvestWorld===currentWorld?frontierHarvest?.adventureEvidence():null;
    mountCrewCordage(ports,journalFor,readHarvest);
    const crew=crewAdventure;
    if(crew&&isCurrent()){
      const advance=crew.advance();
      if(advance)void advance.then(updated=>{
        if(updated&&crewAdventure===crew)crewJournal?.refresh();
      }).catch(()=>{});
    }
    mountMissingReturnMark(ports,journalFor,readHarvest);
    if(returnMarkAdventure&&isCurrent()){
      const owner=returnMarkAdventure,advance=owner.advance();
      if(advance)void advance.then(updated=>{
        if(updated&&returnMarkAdventure===owner)returnMarkJournal?.refresh();
      }).catch(()=>{});
    }
    mountReadingNeedle(ports,journalFor,readHarvest);
    if(readingNeedleAdventure&&isCurrent()){
      const owner=readingNeedleAdventure,advance=owner.advance();
      if(advance)void advance.then(updated=>{
        if(updated&&readingNeedleAdventure===owner)readingNeedleJournal?.refresh();
      }).catch(()=>{});
    }
    const readRegister=()=>needlewalkRegisterWorld===currentWorld?needlewalkRegister?.adventureEvidence?.()??null:null;
    const observeConcealed=()=>readPlayer()&&needlewalkRegisterWorld===currentWorld?
      needlewalkRegister?.observeConcealed?.()??null:null;
    mountSealedRegister(ports,journalFor,readRegister,observeConcealed);
    if(sealedRegisterAdventure&&isCurrent()){
      const owner=sealedRegisterAdventure,advance=owner.advance();
      if(advance)void advance.then(updated=>{
        if(updated&&sealedRegisterAdventure===owner)sealedRegisterJournal?.refresh();
      }).catch(()=>{});
    }
    mountNeedleSettles(ports,journalFor,readRegister,readHarvest);
    if(settlesNeedleAdventure&&isCurrent()){
      const owner=settlesNeedleAdventure,advance=owner.advance();
      if(advance)void advance.then(updated=>{
        if(updated&&settlesNeedleAdventure===owner)settlesNeedleJournal?.refresh();
      }).catch(()=>{});
    }
    const readDungeonSettlement=()=>needlewalkRegisterWorld===currentWorld?needlewalkRegister?.settlementEvidence?.():null;
    const expeditionChapters=frontierExpedition?.chapters??[];
    if(!frontierAchievementMount&&!frontierAchievementOwner&&isCurrent()&&
       (returnAdventure?.status()==='completed'||readResources()?.events.length||readDungeonSettlement()||
        expeditionChapters.some(({owner})=>owner.status()==='completed')||
        frontierRouteOwner?.readEvidence()?.receipts.length||
        frontierLandmarkOwner?.readEvidence()?.receipts.length||
        frontierFaunaOwner?.readEvidence()?.receipts.length||
        frontierScenarioOwner?.readEvidence()||
        frontierArenaOwner?.readEvidence()?.receipts.length||
        currentWorld.base?.frontierTreeRenewalEvidence?.()?.renewals.length)){
      mountFrontierAchievements(ports,{
        readQuestSettlement:id=>readFrontierQuestSettlement(id,
          [returnAdventure,settlesNeedleAdventure,...(frontierExpedition?.chapters??[]).map(row=>row.owner)]),
        readResources,readDungeonSettlement,readRoutes,readLandmarks:()=>frontierLandmarkOwner?.readEvidence(),
        readFauna:()=>frontierFaunaOwner?.readEvidence(),readScenario:()=>frontierScenarioOwner?.readEvidence(),
        readEncounters:()=>frontierArenaOwner?.readEvidence(),
      });
    }
    updateFrontierAchievements(isCurrent,()=>(returnJournal??windcutJournal??frontierExpeditionJournals[0]??frontierProgressJournal)?.refresh());
    if(!readPlayer()){
      if(lanterncapAction)lanterncapAction.hidden=true;
      return;
    }
    if(ascent)void Promise.resolve(ascent.advance()).catch(()=>{});
    if(returnAdventure)void Promise.resolve(returnAdventure.advance()).catch(()=>{});
    if(hollowAdventure){
      void Promise.resolve(hollowAdventure.advance()).catch(()=>{});
      lanterncapAction.hidden=!hollowAdventure.canInspect();
    }
  }
  window.addEventListener('pagehide',disposeWindcutAdventure,{once:true});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return;
    returnAdventure?.resetMovement();
    frontierExpedition?.resetMovement();
    frontierRouteOwner?.resetMovement();
    frontierScenarioOwner?.resetMovement();
  });

  function advanceOrdinarySettlement(){
    if(!ordinaryEnabled||world!==ordinaryWorld||world.base.authoredTerrain||ordinarySurvey||ordinarySettling||storageReadOnly||
       nativeDimension||g2CreativeEnabled||caveSession||!player.onGround||!villagePlayLease?.isCurrent())return;
    const resident=(x,y,z)=>chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)));
    const x=Math.floor(player.x),y=Math.floor(player.feet-.02),z=Math.floor(player.z);
    if(ordinaryLocations.size&&resident(x,y,z)&&world.get(x,y,z)===VILLAGE_ROAD_PAVING_ID){
      const cell=[x,y,z].join(',');
      for(const location of ordinaryLocations.values()){
        if(location.discovered||!location.roadCells.has(cell))continue;
        const id=settlementLandmarkId(location.scope.site);
        if(exploration.observeInstitution({id,label:location.name,point:[x,y+1,z]})){
          location.discovered=true;
          if(loopback)canvas.dataset.ordinaryVillageDiscovered=id;
        }
        break;
      }
    }
    const now=performance.now();
    if(now<ordinaryProbe)return;
    ordinaryProbe=now+900;
    const active=world,lease=villagePlayLease,generator=active.base.generationProfile.generator;
    const current=()=>world===active&&villagePlayLease===lease&&(lease.isCurrent()||ordinarySettling);
    const run=(async()=>{
      const [generation,sites]=await Promise.all([
        import('./civilization/ordinary-settlement-generation.mjs'),import('./civilization/site-discovery.mjs'),
      ]);
      if(!current())return;
      const region=generation.observeOrdinarySettlementRegion(active,{...player,creative:false},resident);
      if(!region)return;
      const {regionX,regionZ}=region;
      const id='civ:surface-v1:'+[active.seed,regionX,regionZ].join(':');
      if(ordinaryLocations.has(id)||ordinaryRefusals.has(id))return;
      if(ordinaryDeferred&&(ordinaryDeferred.world!==active||ordinaryDeferred.lease!==lease||!ordinaryDeferred.ready.survey.isCurrent()))
        ordinaryDeferred=null;
      const deferred=ordinaryDeferred?.id===id?ordinaryDeferred:null;
      const classification=sites.settlementClassAtRegion(active.seed,regionX,regionZ);
      const biomes=generation.ordinaryDiscoveryBiomes(classification);
      if(!biomes.some(biome=>sites.mayHaveSettlementBiome(active.seed,regionX,regionZ,biome,false))){
        ordinaryRefusals.add(id);
        return;
      }
      const site=deferred?.site??sites.discoverProceduralSettlementSite(active,regionX,regionZ);
      if(!site){ordinaryRefusals.add(id);return;}
      if(Math.hypot(player.x-site.center[0],player.z-site.center[2])>185)return;
      const rules=await readOrdinaryProduction();
      if(!rules.acceptsSite(site)){if(current())ordinaryRefusals.add(id);return;}
      if(!current()||changed&&!save())return;
      const scope={seed:active.seed,site:id,generator};
      const matches=identity=>current()&&identity.seed===scope.seed&&identity.site===id&&identity.generator===generator;
      if(loopback&&!deferred){
        ordinarySurveyStarts++;
        canvas.dataset.ordinaryVillagePhase='surveying';
      }
      const ready=deferred?.ready??await generation.prepareExploredSettlement({...rules,...region,getWorld:()=>world,storage:rawStorage,
        indexedDB:rawDatabase,locks:navigator.locks,verifyWriteAuthority:matches,manual14Expansion:lease.expandedManual14,
        async resolveManual14Source(source){
          const {resolveOriginalManual14Construction}=await import('./civilization/manual14-expanded-world.mjs');
          return resolveOriginalManual14Construction(rules.catalog,source);
        }});
      if(!current())return;
      if(ready.state!=='ready'){
        if(loopback)canvas.dataset.ordinaryVillagePhase=ready.state;
        if(!['stale-world','stale-survey','placement-status-unavailable'].includes(ready.state))ordinaryRefusals.add(id);
        return;
      }
      const location=deferred?.location??await describeOrdinarySettlementLocation(ready,scope,(await readOrdinaryProduction()).catalog);
      if(!location||!current()||!ready.survey.isCurrent()||nativeDimension||g2CreativeEnabled||!player.onGround)return;
      if(ready.survey.plots.some(({candidate:{plan:{bounds:{min,max}},entranceCuts=[]}})=>
          player.x>=min[0]-1&&player.x<=max[0]+1&&player.z>=min[2]-1&&player.z<=max[2]+1||
          entranceCuts.some(({at:[x,,z]})=>Math.hypot(player.x-x-.5,player.z-z-.5)<2))||
        ready.survey.links.some(link=>link.some(([x,,z])=>Math.hypot(player.x-x-.5,player.z-z-.5)<2))){
        // Keep this immutable draft while the player steps clear of its original lots and roads.
        ordinaryDeferred={id,world:active,lease,site,ready,location};
        if(loopback)canvas.dataset.ordinaryVillagePhase='awaiting-clearance';
        return;
      }
      if(!save()||!current()||!ready.survey.isCurrent())return;
      if(ordinaryDeferred?.id===id)ordinaryDeferred=null;
      const pose={...player};
      ordinarySettling=true;
      storageReadOnly=true;
      if(loopback)canvas.dataset.ordinaryVillagePhase='building';
      keys.clear();cancelAllPointers();
      lease.close();
      try{
        let result,failure;
        try{
          result=await generation.commitExploredSettlement(ready,{locks:navigator.locks,verifyWriteAuthority:matches,
            async beforePlacement(){
              const {inspectCombinedVillagePlacement}=await import('./civilization/service-placement.mjs');
              const status=await inspectCombinedVillagePlacement({indexedDB:rawDatabase,identity:scope,isCurrent:matches});
              return status.ok&&status.state==='empty'&&matches(scope)&&storeOrdinarySettlementLocation(ordinaryStorage,location);
            },
          });
        }catch(error){failure=error;}
        if(!current())return;
        const nextLease=await openStockCombinedPlayLease(rawStorage,active.seed,current);
        villagePlayLease=nextLease;
        storageReadOnly=false;
        const previous=()=>world===active&&villagePlayLease===nextLease&&nextLease.isCurrent();
        if(!await verifyOrdinarySettlementLocation(rawDatabase,location,previous,async()=>(await readOrdinaryProduction()).catalog)){
          if(failure)throw failure;
          if(loopback)canvas.dataset.ordinaryVillagePhase=result?.state??'placement-not-verified';
          ordinaryProbe=performance.now()+3000;
          return;
        }
        const next=loadWorld(active.seed,nextLease.authoredTerrain);
        ordinaryLastPlacement=id;
        if(loopback)canvas.dataset.ordinaryVillagePhase='placed';
        ordinarySettling=false;
        enterPreparedM2World(next,location.name+' nearby');
        if(!collides(world,pose.x,pose.feet,pose.z)&&collides(world,pose.x,pose.feet-.04,pose.z))Object.assign(player,pose);
      }finally{ordinarySettling=false;}
    })().catch(error=>{
      if(storageReadOnly){message('The settlement save is paused. Reload to recover this world.');}
      if(loopback){
        canvas.dataset.ordinaryVillagePhase='refused';
        canvas.dataset.ordinaryVillageFailure=String(error.message??error);
      }
      console.error('MYTHWROUGHT ORDINARY SETTLEMENT',error);
    }).finally(()=>{if(ordinarySurvey===run)ordinarySurvey=null;});
    ordinarySurvey=run;
  }

  function updateInstitutionDiscovery(){
    if(g2CreativeEnabled||nativeDimension){updateCinnabarQuest?.(null);updateSchoolStudy?.(null);return;}
    advanceOrdinarySettlement();
    if(villagePlayLease?.isCurrent()&&stockInstitutionWorld!==world){
      const active=world,lease=villagePlayLease;
      stockInstitutionWorld=active;
      readStockInstitution=null;
      closeStockCinnabar?.();closeStockCinnabar=null;
      stockTemple?.close();stockTemple=null;stockTempleSource=null;reviewedStockTemple=null;
      institutionPresent=null;
      observedInstitutions.clear();
      const generator=active.base?.generationProfile?.generator;
      const reviewedDesertTown=generator===WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR&&active.seed===alphaReviewedWesternTownSeed;
      if(generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR||reviewedDesertTown){
        const current=()=>world===active&&villagePlayLease===lease&&lease.isCurrent();
        const openVisits=reviewedDesertTown?
          import('./civilization/town-citizens.mjs').then(module=>module.openReviewedDesertCinnabarTownVisits):
          active.seed===180?
          import('./civilization/seed180-village-visits.mjs').then(module=>module.openCombinedSeed180VillageVisits):
          active.seed===19?import('./civilization/town-citizens.mjs').then(module=>module.openCombinedCinnabarTownVisits):
          import('./civilization/desert-city-resident.mjs').then(module=>module.openCombinedDesertCityVisits);
        void openVisits.then(open=>open({indexedDB:rawDatabase,getWorld:()=>world,readPlayer:shrinePlayer,isCurrent:current}))
          .then(stock=>{
            if(!stock||!current())return;
            readStockInstitution=stock.observe;
            if(stock.connectCinnabarQuest)closeStockCinnabar=mountStockInstitutionQuest(stock.connectCinnabarQuest,stock.observe,current);
            reviewedStockTemple=stock.temple??null;
          }).catch(()=>{});
      }
    }
    const temple=reviewedStockTemple?.read()?reviewedStockTemple:
      ordinaryStock.find(owner=>owner.temple?.read())?.temple;
    if(temple&&temple!==stockTempleSource){
      stockTemple?.close();
      stockTempleSource=temple;
      const templeWorld=world,lease=villagePlayLease;
      const available=()=>world===templeWorld&&lease===villagePlayLease&&lease?.isCurrent()===true&&
        stockTempleSource===temple&&!storageReadOnly&&!nativeDimension&&!g2CreativeEnabled;
      let ownerPromise;
      const open=()=>ownerPromise??=temple.connect(available).catch(error=>{ownerPromise=null;throw error;});
      stockTemple=mountTempleControls({open,readVisit:()=>available()?temple.read():null,
        closeOwner:()=>void ownerPromise?.then(owner=>owner.close(),()=>{})});
    }
    const visit=developmentHost?.readInstitutionVisit?.(()=>world,shrinePlayer)??
      desertCityPublicanCounter?.readLandmark()??stockDesertCity?.counter?.readLandmark()??stockSettlement?.observe?.()??
      ordinaryService('observe')??readStockInstitution?.()??null;
    if(visit&&visit.id!==institutionPresent&&!observedInstitutions.has(visit.id)&&exploration.observeInstitution(visit))
      observedInstitutions.add(visit.id);
    institutionPresent=visit?.id??null;
    updateCinnabarQuest?.(visit);
    const ordinaryLessons=ordinaryStock.flatMap(owner=>[owner.schoolLesson,owner.libraryLesson,owner.civicLesson,...(owner.ledgerLessons??[])].filter(Boolean));
    const school=stockSettlement?.schoolLesson??ordinaryLessons.find(lesson=>lesson.observe())??
      (studySource&&ordinaryLessons.includes(studySource)?studySource:null);
    if(school!==studySource){
      closeSchoolStudy?.();
      studySource=school;
      closeSchoolStudy=school?mountStockInstitutionQuest(school.connect,school.observe,
        ()=>stockSettlement?.schoolLesson===school||ordinaryStock.some(owner=>
          owner.schoolLesson===school||owner.libraryLesson===school||owner.civicLesson===school||owner.ledgerLessons?.includes(school)),{
          setUpdate(update){updateSchoolStudy=update;},
          trackingHint:school.trackingHint??'Visit the astronomy library in the south wing, then return to the classroom.',
          recordedMessage:school.recordedMessage??'Astronomy study recorded in the Adventure Journal',
          title:school.title??'Saffrongate study',
          trackDestination:false,
        }):null;
    }
    updateSchoolStudy?.(school?.observe());
  }
  function mountStockInstitutionQuest(connect,observe,isHostCurrent,{
    setUpdate=update=>{updateCinnabarQuest=update;},trackingHint='Follow the arcade to the low red market court.',
    recordedMessage='Cinnabar market recorded in the Adventure Journal',title='Cinnabar quest',trackDestination=true,
  }={}){
    const questWorld=world,readRevision=createMobSourceRevision(questWorld);
    let closed=false,quest=null,questJournal=null;
    const isCurrent=()=>!closed&&world===questWorld&&isHostCurrent()&&!storageReadOnly&&!nativeDimension&&!g2CreativeEnabled&&!g2Active();
    const readVisit=()=>{
      if(!isCurrent())return null;
      const visit=observe();
      return visit?{...visit,sourceRevision:readRevision()}:null;
    };
    const controls=document.createElement('div');
    controls.className='world-context-actions';
    controls.hidden=true;
    const begin=document.createElement('button');
    begin.type='button';
    begin.className='action';
    controls.append(begin);
    canvas.parentElement.append(controls);
    const close=()=>{
      closed=true;
      setUpdate(null);
      questJournal?.dispose();
      quest?.dispose();
      controls.remove();
      window.removeEventListener('pagehide',close);
    };
    window.addEventListener('pagehide',close,{once:true});
    void Promise.all([
      connect(readVisit,isCurrent),
      import('./age-of-discovery/first-descent-journal.mjs')
    ]).then(([owner,journal])=>{
      if(!isCurrent()){owner.dispose();return;}
      quest=owner;
      begin.textContent=owner.questName;
      const destinationId=owner.destinationId??owner.marketId;
      const recordDestination=owner.recordDestination??owner.recordMarket;
      function showJournal(){
        if(questJournal||!isCurrent()||owner.status()==='available')return;
        questJournal=journal.mountCandidateAdventureJournal({root:status.parentElement,owner,pauseWorld:pauseAdventure,
          resumeWorld:resumeAdventure,questId:owner.questId,questName:owner.questName,
          trackingHint,
          trackLandmark:close=>isCurrent()&&exploration.openLandmark(
            owner.status()==='active'||!trackDestination?owner.arrivalId:destinationId,close)});
      }
      showJournal();
      begin.onclick=async()=>{
        begin.disabled=true;
        try{
          if(await owner.begin()){
            showJournal();
            message(owner.questName+' started');
          }
        }catch{if(isCurrent())message('The '+title+' could not be started');}
        finally{begin.disabled=false;canvas.focus({preventScroll:true});}
      };
      let lastDestinationAttempt=-Infinity;
      setUpdate(visit=>{
        const available=visit?.id===owner.arrivalId&&owner.canBegin();
        if(controls.hidden===available)controls.hidden=!available;
        if(visit?.id!==destinationId||owner.status()!=='active')return;
        const now=performance.now();
        if(now-lastDestinationAttempt<500)return;
        lastDestinationAttempt=now;
        void Promise.resolve(recordDestination()).then(recorded=>{
          if(recorded&&isCurrent())message(recordedMessage);
        }).catch(()=>{if(isCurrent())message('The '+title+' progress could not be recorded');});
      });
    }).catch(()=>{if(isCurrent())message('The Adventure Journal is unavailable for '+title);});
    return close;
  }
  if(civGameFixture&&launchOptions.has('civ-cinnabar-quest')&&developmentHost?.connectCinnabarQuest)
    mountStockInstitutionQuest(developmentHost.connectCinnabarQuest,()=>developmentHost.readInstitutionVisit(()=>world,shrinePlayer),()=>true);
  function readWillowchoirVisit(){
    if(willowchoirAltar)return willowchoirAltar.read();
    const candidate=developmentHost?.connectWillowchoir?.(()=>world,shrinePlayer);
    const visit=candidate?.read()??null;
    if(visit)willowchoirAltar=candidate;
    return visit;
  }
  function readWillowchoirCourt(){
    if(willowchoirCourt)return willowchoirCourt.read();
    const candidate=developmentHost?.connectWillowchoirCourt?.(()=>world,shrinePlayer);
    const visit=candidate?.read()??null;
    if(visit)willowchoirCourt=candidate;
    return visit;
  }
  let willowchoirQuest=null,willowchoirQuestControls=null,updateWillowchoirQuestControls=null;
  if(civGameFixture&&hillwoodScholar&&developmentHost?.connectWillowchoirQuest&&
     new URLSearchParams(location.search).has('civ-willowchoir-quest')){
    const readScholar=()=>!g2CreativeEnabled&&shrinePlayer()?.onGround?
      mobSession?.aimedCitizen?.(hillwoodScholar.id,eye(),facing())??null:null;
    willowchoirQuestControls=document.createElement('div');
    willowchoirQuestControls.className='world-context-actions';
    willowchoirQuestControls.hidden=true;
    const speak=document.createElement('button');
    speak.type='button';
    speak.className='action';
    willowchoirQuestControls.append(speak);
    canvas.parentElement.append(willowchoirQuestControls);
    void Promise.all([developmentHost.connectWillowchoirQuest(readScholar,()=>g2CreativeEnabled?null:readWillowchoirVisit()),
      import('./age-of-discovery/first-descent-journal.mjs')]).then(([owner,journal])=>{
      willowchoirQuest=owner;
      let questJournal=null;
      const studyLandmark='hillwood-study';
      const showJournal=()=>{
        if(questJournal||!hillwoodScholar.isCurrent()||owner.status()==='available')return;
        // Acceptance is recorded only after speaking to this registered scholar at the study.
        exploration.observeInstitution({id:studyLandmark,label:'Hillwood Study',point:hillwoodScholar.study.map(Math.floor)});
        questJournal=journal.mountCandidateAdventureJournal({root:status.parentElement,owner,pauseWorld:pauseAdventure,
          resumeWorld:resumeAdventure,questId:'discovery:quest:willowchoir-visit',questName:'A Visit to Willowchoir',
          trackingHint:'Read the altar inscription at Willowchoir, then report to the Hillwood Scholar.',
          trackLandmark:close=>hillwoodScholar.isCurrent()&&owner.status()==='ready'&&exploration.openLandmark(studyLandmark,close)});
      };
      showJournal();
      updateWillowchoirQuestControls=()=>{
        const hidden=!owner.canSpeak();
        if(willowchoirQuestControls.hidden!==hidden)willowchoirQuestControls.hidden=hidden;
        if(hidden)return;
        const label=owner.status()==='ready'?'Report to Hillwood Scholar':'Ask Hillwood Scholar about Willowchoir';
        if(speak.textContent!==label)speak.textContent=label;
      };
      speak.onclick=async()=>{
        speak.disabled=true;
        try{
          if(!await owner.speak()){message('The Hillwood Scholar is unavailable.');return;}
          showJournal();
          message(owner.status()==='completed'?'A Visit to Willowchoir completed':'A Visit to Willowchoir started');
        }catch{message('The quest could not be recorded.');}
        finally{speak.disabled=false;canvas.focus({preventScroll:true});}
      };
    }).catch(()=>message('The Hillwood Scholar quest is unavailable.'));
  }
  let templeOwnerPromise=null;
  function openTempleDiscovery(){
    return templeOwnerPromise??=(developmentHost.connectTempleDiscovery(readWillowchoirVisit,readWillowchoirCourt).catch(error=>{
      templeOwnerPromise=null;
      throw error;
    }));
  }
  let courtPresent=false;
  function updateCourtDiscovery(){
    const atCourt=Boolean(readWillowchoirCourt());
    if(atCourt&&!courtPresent)void openTempleDiscovery().then(owner=>owner.discoverCourt()).then(result=>{
      if(!result.ok)return;
      if(result.credited&&!result.replayed)message('Choir court discovered · '+result.credited+' devotion');
      else message('Choir court recorded');
    }).catch(()=>message('Choir court discovery could not be recorded. Return to try again.'));
    courtPresent=atCourt;
  }
  function mountTempleControls({open,readVisit,onDiscovery,closeOwner}){
    const templeControls=document.createElement('div');
    templeControls.className='world-context-actions';
    templeControls.hidden=true;
    const inscriptionButton=document.createElement('button');
    inscriptionButton.type='button';
    inscriptionButton.className='action';
    inscriptionButton.textContent='Read inscription';
    const affiliationButton=document.createElement('button');
    affiliationButton.type='button';
    affiliationButton.className='action';
    affiliationButton.hidden=true;
    templeControls.append(inscriptionButton,affiliationButton);
    canvas.parentElement.append(templeControls);
    const showAffiliation=async owner=>{
      const saved=await owner.read();
      if(!saved.ok)return;
      const state=JSON.parse(saved.state);
      const active=state.divinity.core.active;
      const kind=active===owner.covenant?'leave':'join';
      affiliationButton.dataset.action=kind;
      affiliationButton.textContent=(kind==='join'?'Join ':'Leave ')+owner.covenantName;
      affiliationButton.hidden=!state[owner.discoveryKey]?.known||Boolean(state.divinityPending)||
        Boolean(active&&active!==owner.covenant);
    };
    inscriptionButton.onclick=async event=>{
      const visit=readVisit(), templeWorld=world;
      if(!visit)return;
      inscriptionButton.disabled=true;
      try{
        const owner=await open();
        const result=await owner.discover();
        if(!result.ok){
          message('The inscription must be read at the altar.');
          return;
        }
        if(world!==templeWorld)return;
        const response=await onDiscovery?.(visit,result.receipt,owner);
        message(response??(
          result.replayed?'Inscription recorded · '+owner.covenantName:'Discovered '+owner.covenantName));
        await showAffiliation(owner);
      }catch{
        message('The inscription could not be recorded. Try again.');
      }finally{
        inscriptionButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    affiliationButton.onclick=async event=>{
      if(!readVisit())return;
      const kind=affiliationButton.dataset.action;
      affiliationButton.disabled=true;
      try{
        const owner=await open();
        const result=await owner.changeAffiliation(kind);
        if(result.ok)message((kind==='join'?'Joined ':'Left ')+owner.covenantName);
        else message('Affiliation could not be changed. Try again.');
        await showAffiliation(owner);
      }catch{
        message('Affiliation could not be changed. Try again.');
      }finally{
        affiliationButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    const close=()=>{
      window.removeEventListener('pagehide',close);
      templeControls.remove();
      closeOwner();
    };
    window.addEventListener('pagehide',close,{once:true});
    return {close,update(){
      const hidden=!readVisit();
      if(templeControls.hidden===hidden)return;
      templeControls.hidden=hidden;
      if(!hidden)void open().then(showAffiliation).catch(()=>{});
    }};
  }
  const willowchoirTemple=developmentHost?.connectTempleDiscovery?mountTempleControls({
    open:openTempleDiscovery,readVisit:readWillowchoirVisit,
    async onDiscovery(visit,receipt,owner){
      exploration.observeInstitution({id:'willowchoir',label:'Willowchoir',point:visit.point});
      if(willowchoirQuest?.status()==='active'&&await willowchoirQuest.recordVisit(receipt,owner.recover))
        return 'Inscription recorded · report to the Hillwood Scholar';
    },
    closeOwner:()=>void templeOwnerPromise?.then(owner=>owner.close(),()=>{}),
  }):null;
  let relicRuntime=null,relicRuntimeWorld=null;
  function syncRelicRuntime(){
    if(!loopback&&!(hostedGatewayCurrent()&&matchesPrivateV123World(hostedGateway,world))){
      relicRuntime?.close();relicRuntime=null;relicRuntimeWorld=null;return;
    }
    if(!isolatedMountain||relicRuntimeWorld===world)return;
    relicRuntime?.close();
    relicRuntimeWorld=world;
    // The relic host requires the ordinary creature writer. A closed civic
    // world uses its own save owner and cannot authorize relic transactions.
    const site=usesMobWriterLease()?world.base?.aetherwildsGatewaySite:null;
    relicRuntime=site?.artifactEligible?mountRelicRuntime(world,site):null;
  }
  function mountRelicRuntime(relicWorld,relicSite){
    let oreInFlight=false,oreNeedsRecovery=false,harvestInFlight=false,recovery,ownerPromise;
    let oreReadback=null,savingOre=false;
    let pair=null,installed=null,rodMesh=null,rodBuffer=null,craftedStatus='missing-materials',pairStatus='none';
    let arrivalTerrain=null,destination=null,restoredLocation=false;
    let windTrialBusy=false,windBells=null,rootMazeState=null,sporeTrialState=null;
    let regionalTrialState={},shadowElapsed=0,shadowTickBase=0;
    const shadowTick=()=>shadowTickBase+Math.floor(shadowElapsed/1.5);
    const regionalBranchActions={'regional-crossing':'actOnRegionalCrossing','regional-reservoir':'actOnRegionalReservoir'};
    const regionalTrialLabels={
      shadow:{name:'Shadow trial',action:'Pulse %s shadow rune',status:'Shadow timing',
        gallery:'Mourning Gallery',sanctum:'Eclipse Sanctum'},
      facet:{name:'Facet trial',action:'Rotate %s facet mirror',status:'Facet alignment',
        gallery:'Spectrum Gallery',sanctum:'Prism Sanctum'},
      counterweight:{name:'Sandstone trial',action:'Set %s counterweight',status:'Sun counterweights',
        gallery:'Bone Gallery',sanctum:'Sun Sanctum'},
    };
    let positionSaveBusy=false,creatureStrikeBusy=false,skyTransferBusy=false,savedNativeWildlife=null;
    let canonicalHealth=null,healthBinding=null,healthSession=null;
    let nativeInventory={};
    let healthRecovery=null,healthRealm=null,healthActiveTime=0,nativeDamagePending=null;
    const growthTimeOrigin=Date.now()-performance.now();
    const readGrowthTime=()=>Math.floor(growthTimeOrigin+performance.now());
    const rodRetry=new GpuUploadRetry();
    let pedestalReachable=false,anchorReachable=false;
    const readRevision=createMobSourceRevision(relicWorld);
    const verifyWriter=()=>world===relicWorld&&!storageReadOnly&&mobWriter?.isCurrent()===true;
    const healthHost={
      legacyHealth:()=>mobSession?.status().health,
      now:()=>Math.floor(healthActiveTime*1000),
      authorizeDamage(event){
        if(!shrinePlayer()||crossingBusy||creatureStrikeBusy||event?.type!=='damage'||event.target!=='player')return false;
        if(nativeDimension)return nativeDimension.authorizesDamage(event,player);
        if(dungeonDiscovery?.authorizesTrapDamage(event))return true;
        const source=mobSession?.engine.get(event.source);
        return source?.species.classification==='hostile'&&source.species.combat.damage===event.amount&&
          mobSession.query.residentAt(source.position);
      },
      candidateRespawn(){
        if(!shrinePlayer()||crossingBusy)return false;
        if(nativeDimension){
          const arrival=nativeDimension.arrival;
          return Math.hypot(player.x-arrival.x,player.z-arrival.z)<.05&&Math.abs(player.feet-arrival.feet)<.05&&
            Boolean(readPosition()&&nativeDimension.inspectRod(pair.b)?.safe);
        }
        if(healthRealm!=='main')return false;
        const spawn=newPlayer(relicWorld);
        return Math.hypot(player.x-spawn.x,player.z-spawn.z)<.05&&Math.abs(player.feet-spawn.feet)<.2&&
          !collides(relicWorld,player.x,player.feet,player.z);
      },
    };
    const resident=(x,y,z)=>{
      const section=runtimeSectionForY(y);
      return section!==null&&chunks.has(runtimeMeshKey(chunkCoord(x),chunkCoord(z),section));
    };
    const readPedestal=()=>verifyWriter()&&mobSession?.status().health>0?
      observeAetherwildsPedestal(relicWorld,shrinePlayer(),eye(),facing(),resident,readRevision):null;
    const oreBytesCurrent=reads=>[...reads].every(([key,bytes])=>rawStorage.getItem(key)===bytes);
    function observeOreStorage(writable=false){
      const reads=new Map();
      const view=mountainV8Storage({
        getItem(key){
          if(writable||!reads.has(key))reads.set(key,rawStorage.getItem(key));
          return reads.get(key);
        },
        key:index=>rawStorage.key(index),get length(){return rawStorage.length;},
        setItem(key,bytes){
          if(!writable)throw Error('Ore verification cannot write save storage');
          rawStorage.setItem(key,bytes);
          reads.set(key,bytes);
        },
        removeItem(key){
          if(!writable)throw Error('Ore verification cannot remove save storage');
          rawStorage.removeItem(key);
          reads.set(key,null);
        },
      });
      return {view,reads};
    }
    function rememberOreSave({world:saved,source},reads){
      if((source!=='primary'&&source!=='journal')||
        (saved.base??saved).generationProfile?.generator!==relicWorld.base.generationProfile.generator||!oreBytesCurrent(reads))return null;
      const data=saved.save();
      oreReadback={reads,data,canonical:JSON.stringify(data)};
      return oreReadback;
    }
    function readOreSave(){
      if(oreReadback&&oreBytesCurrent(oreReadback.reads))return oreReadback;
      const {view,reads}=observeOreStorage();
      return rememberOreSave(loadFourRegionWorld(view,relicWorld.seed),reads);
    }
    function saveOreWorld(candidate){
      if(!savingOre||candidate!==relicWorld)return null;
      const {view,reads}=observeOreStorage(true);
      const result=saveM2World(view,relicWorld,{includeReadback:true});
      // This is the result of the existing native save and profile readback.
      // The ore receipt can reuse it while the observed bytes still match.
      if(result.ok)rememberOreSave(result.reopened,reads);
      return result;
    }
    const oreHost={
      observeOre(cell){
        if(!verifyWriter()||!shrinePlayer()?.onGround||pack5Mode||fishingEquipped||
          !resident(...cell)||relicWorld.edits.has(cell.join(',')))return null;
        const target=inspectBlockTarget(relicWorld,eye(),facing(),selected,player,selectedRotation);
        if(!target.canMine||target.hit?.join(',')!==cell.join(','))return null;
        const symbol=relicWorld.base.aetherwildsGatewayMaterial(target.block)?.symbol;
        return isAetherwildsRecipeOre(relicSite,cell,symbol)?{symbol,revision:readRevision()}:null;
      },
      readDurableWorld(requireCurrent=false){
        const saved=readOreSave();
        return saved&&(!requireCurrent||saved.canonical===JSON.stringify(relicWorld.save()))?saved.data:null;
      },
      currentIsAir:cell=>relicWorld.get(...cell)===BLOCK.AIR,
    };
    const controls=document.createElement('div');
    controls.className='world-context-actions';
    controls.hidden=true;
    const button=document.createElement('button');
    button.type='button';
    button.className='action';
    button.textContent='Claim Aetherheart';
    const craftButton=document.createElement('button');
    craftButton.type='button';
    craftButton.className='action';
    craftButton.hidden=true;
    craftButton.textContent='Craft Lightning Rod';
    const installButton=document.createElement('button');
    installButton.type='button';
    installButton.className='action';
    installButton.hidden=true;
    installButton.textContent='Place Lightning Rod';
    const crossButton=document.createElement('button');
    crossButton.type='button';
    crossButton.className='action';
    crossButton.hidden=true;
    crossButton.textContent='Enter Aetherwilds';
    const trialButton=document.createElement('button');
    trialButton.type='button';
    trialButton.className='action';
    trialButton.hidden=true;
    controls.append(button,craftButton,installButton,crossButton,trialButton);
    canvas.parentElement.append(controls);
    const readAnchor=()=>verifyWriter()&&pair?
      observeAetherwildsRodAnchor(relicWorld,pair,shrinePlayer(),eye(),facing(),resident,readRevision):null;
    function readPosition(){
      if(!nativeDimension||!verifyWriter()||!player.onGround||document.hidden||graphicsLost||crossingBusy||
         !nativeDimension.ready()||!nativeDimension.contains(player)||
         !collides(nativeDimension.world,player.x,player.feet-.05,player.z))return null;
      const {x,feet,z,yaw,pitch}=player;
      return {x,feet,z,yaw,pitch};
    }
    function readPlant(admitObservation=false){
      if(!verifyWriter()||!nativeDimension||crossingBusy)return null;
      const view=nativeDimension,pose=shrinePlayer(),origin=eye(),direction=facing();
      if(!admitObservation)return observeAetherwildsHarvest(arrivalTerrain,pose,origin,direction,view.resident);
      let missingOwner=false;
      const observed=observeAetherwildsHarvest(arrivalTerrain,pose,origin,direction,(...cell)=>{
        const loaded=view.resident(...cell);
        if(!loaded)missingOwner=true;
        return loaded;
      });
      if(observed||!missingOwner)return observed;
      const witnesses=[];
      const potential=observeAetherwildsHarvest(arrivalTerrain,pose,origin,direction,(...cell)=>{
        witnesses.push(cell);
        return true;
      });
      if(potential)view.requestObservation(pose,witnesses,performance.now());
      return null;
    }
    function readSeedPlot(admitObservation=false){
      const pose=readPosition();
      if(!pose)return null;
      const view=nativeDimension, origin=eye(), direction=facing(), grounded={...pose,onGround:true};
      const target=observeAetherwildsSeedPlot(arrivalTerrain,grounded,origin,direction,view.resident);
      if(!target&&admitObservation){
        const visible=observeAetherwildsSeedPlot(arrivalTerrain,grounded,origin,direction,()=>true);
        if(visible){
          const [x,y,z]=visible.cell;
          view.requestObservation(grounded,[[x,y-1,z],[x,y,z]],performance.now());
        }
      }
      return target;
    }
    function readStrike(){
      return verifyWriter()&&shrinePlayer()?.onGround&&!crossingBusy&&canonicalHealth?.project()?.health>0?
        nativeDimension?.aimedHostile(eye(),facing())??null:null;
    }
    function readWorkplaceAction(kind){
      const target=readPosition()?nativeDimension.aimedWorkplaceActor(eye(),facing()):null;
      return target?.kind===kind?target:null;
    }
    function readSkyRoute(admitObservation=false){
      const pose=readPosition();
      if(!pose||healthRecovery||!(canonicalHealth?.project()?.health>0))return null;
      const view=nativeDimension,origin=eye(),direction=facing();
      const route=observeAetherwildsSkyRoute(view.world,{...pose,onGround:true},origin,direction,view.resident);
      if(!route&&admitObservation){
        const candidate=observeAetherwildsSkyRoute(view.world,{...pose,onGround:true},origin,direction,()=>true);
        if(candidate){
          const {x,y,z}=candidate.marker;
          view.requestObservation(player,[[x,y-1,z],[x,y,z],[x,y+1,z]],performance.now());
        }
      }
      return route;
    }
    function readPreparedSkyRoute(){
      const route=skyTransferBusy?readSkyRoute():null;
      return route&&nativeDimension.contains(route.destination)&&supportedAetherwildsLanding(nativeDimension.world,route.destination)?
        route:null;
    }
    function readTrialAction(admitObservation=false){
      const pose=shrinePlayer();
      if(!pose||!nativeDimension||!arrivalTerrain?.trial||crossingBusy||!readPosition())return null;
      const skyRoute=readSkyRoute(admitObservation);
      if(skyRoute)return {kind:'sky-route',route:skyRoute};
      const origin=eye(), direction=facing();
      const target=arrivalTerrain.observeTrial(pose,origin,direction,nativeDimension.resident,regionalTrialState)??nativeDimension.aimedWorkplaceActor(origin,direction);
      if(!target&&admitObservation){
        // Prefetch the source geometry. Owner actions still require a fresh resident hit.
        const candidate=arrivalTerrain.regionalReservoirs?.observe(pose,origin,direction,()=>true,arrivalTerrain)??
          arrivalTerrain.regionalCrossings?.observe(pose,origin,direction,()=>true,arrivalTerrain)??
          arrivalTerrain.regionalTrials?.observe(pose,origin,direction,()=>true,arrivalTerrain,regionalTrialState);
        if(candidate?.cell)nativeDimension.requestObservation(pose,
          candidate.weight?[candidate.cell,candidate.weight]:[candidate.cell],performance.now());
      }
      if(!target||target.kind==='bell'&&windBells?.complete||
         target.kind==='cistern'&&!windBells?.complete||
         target.kind==='root-gallery'&&!rootMazeState?.memory.complete||
         target.kind==='spore-toggle'&&sporeTrialState?.relays.complete||
         target.kind==='spore-gallery'&&!sporeTrialState?.relays.complete||
         target.kind==='regional-device'&&target.region==='shadow'&&shadowTick()<=regionalTrialState.shadow?.puzzle.lastTick||
         target.kind==='root-recall'&&(!rootMazeState?.cueObserved||rootMazeState.memory.complete))return null;
      return target;
    }
    function currentCrossingPose(){
      if(!verifyWriter()||!installed||!shrinePlayer()?.onGround||canonicalHealth?.project()?.health===0)return null;
      const active=nativeDimension;
      if(active){
        if(!active.ready()||!active.contains(player)||!collides(active.world,player.x,player.feet-.05,player.z))return null;
      }else if(!readAnchor())return null;
      return {dimension:active?pair.b.dimension:pair.a.dimension,
        x:Math.floor(player.x),y:Math.floor(player.feet),z:Math.floor(player.z)};
    }
    const mainLanding=()=>({dimension:'main',x:pair.a.x-1,y:pair.a.y,z:pair.a.z-1});
    function inspectCrossingRod(rod){
      if(!installed)return null;
      if(rod.dimension===pair.b.dimension)return destination?.inspectRod(rod)??null;
      const landing=mainLanding(),{x,y,z}=landing;
      if(!resident(rod.x,rod.y,rod.z)||!resident(x,y,z))return null;
      const safe=relicWorld.base.aetherwildsGatewayMaterial(relicWorld.get(rod.x,rod.y-1,rod.z))?.symbol==='aw:ancient-rune-masonry'&&
        relicWorld.get(rod.x,rod.y,rod.z)===BLOCK.AIR&&relicWorld.get(rod.x,rod.y+1,rod.z)===BLOCK.AIR&&
        !collides(relicWorld,x+.5,y,z+.5)&&collides(relicWorld,x+.5,y-.05,z+.5);
      return {loaded:true,rod:true,safe,landing};
    }
    function ensureDestination(){
      if(destination?.ready())return destination;
      destination?.close();
      if(graphicsLost||gl.isContextLost())throw Error('Aetherwilds renderer is unavailable');
      const view=stageAetherwildsCrossingView(gl,arrivalTerrain,chunks,{
        current:()=>nativeDimension===view?canonicalHealth?.project()?.health:null,
        async settle(event){
          if(nativeDimension!==view||!canonicalHealth?.isCurrent())return null;
          const damage=canonicalHealth.settleDamage(event);
          nativeDamagePending=damage;
          try{
            const result=await damage;
            if(nativeDimension===view&&result?.status==='committed'&&result.playEffect&&result.health.health<50)
              message('CREATURE ATTACK · health '+Math.ceil(result.health.health)+'/100');
            return result;
          }finally{if(nativeDamagePending===damage)nativeDamagePending=null;}
        },
      });
      destination=view;
      return destination;
    }
    function ensureMainLanding(){
      for(const {x,y,z} of [mainLanding(),pair.a]){
        const cx=chunkCoord(x),cz=chunkCoord(z);
        for(const section of new Set([y-1,y,y+1].map(runtimeSectionForY))){
          const key=runtimeMeshKey(cx,cz,section);
          if(chunks.has(key))continue;
          const mesh=meshPlayableChunk(cx,cz,section),water=meshPlayableWater(cx,cz,section,mesh);
          if(mesh.packedOpaque||mesh.indexedManual14||mesh.indexedUpperFittings||mesh.brickRoof){
            if(wholePreview)throw Error('Visual-only preview cannot mutate mesh through edit path');
            const admission=admitUpperGpuBatch(chunks,[{key,section,...mesh,water}],effectiveUpperOwnerCapacity(),{sourceAuthored:key=>upperOccupancy(world,key,{natural:false})});
            nearbyIslandTerrain.fit(admission.bytes);
          }
          const staged=uploadPack2Chunk(mesh,water,section,key);
          chunks.set(key,{x:cx,z:cz,section,...staged});
          pending.delete(key);
        }
      }
      if(!inspectCrossingRod(pair.a)?.safe)throw Error('The gateway return landing is unavailable');
    }
    function applyCrossingLocation(point,savedPose=null){
      const active=point.dimension===pair.b.dimension;
      let pose=null;
      if(active){
        nativeDimension=ensureDestination();
        nativeDimension.restoreWildlife(savedNativeWildlife);
        if(savedPose&&!collides(nativeDimension.world,savedPose.x,savedPose.feet,savedPose.z)&&
           collides(nativeDimension.world,savedPose.x,savedPose.feet-.05,savedPose.z)&&
           nativeDimension.preparePosition(savedPose,performance.now()))pose=savedPose;
      }else{
        ensureMainLanding();
        nativeDimension=null;
        destination?.close();destination=null;
      }
      mobSession?.dismount();
      cancelAllPointers();
      Object.assign(player,pose??{x:point.x+.5,feet:point.y+.001,z:point.z+.5,
        yaw:active?-Math.PI*.75:0,pitch:0},{vX:0,vY:0,vZ:0,onGround:true});
      seedLabel.textContent=active?'AETHERWILDS':'WORLD '+world.seed;
      canvas.dataset.activeDimension=point.dimension;
      healthRealm=point.dimension;
      // The destination's renderer owns its next target observation. Never carry a
      // source-realm block coordinate or cached label across a settled crossing.
      canvas.dataset.targetBlock='';
      canvas.dataset.targetPlace='';
      canvas.dataset.canPlace='false';
      targetInfo.textContent='';
      lastTargetText='';
      return Boolean(pose);
    }
    function observeFirstPair(rod){
      if(rod.dimension===pair.a.dimension){
        if(!readAnchor()||!installed||!rodBuffer||!gl.isBuffer(rodBuffer))return null;
        return {loaded:true,rod:true,pairId:null,firstPairEligible:pairStatus==='unpaired'};
      }
      const target=destination?.inspectRod(rod);
      if(!target?.loaded||!target.safe)return null;
      const unedited=arrivalTerrain.getVisual(rod.x,rod.y,rod.z)===BLOCK.AIR&&
        arrivalTerrain.getVisual(rod.x,rod.y+1,rod.z)===BLOCK.AIR;
      return {loaded:true,unedited,placementSafe:target.safe,pairId:null};
    }
    function nearReturn(){
      const point=currentCrossingPose();
      return point?.dimension===pair.b.dimension&&Math.abs(point.x-pair.b.x)+
        Math.abs(point.y-pair.b.y)+Math.abs(point.z-pair.b.z)<=4;
    }
    const openRelicOwner=()=>ownerPromise??=import('./world-ascension/aetherwilds-arrival.mjs')
      .then(({createAetherwildsArrival})=>{
        arrivalTerrain=createAetherwildsArrival(relicWorld.seed,{generator:relicWorld.base.generationProfile.generator});
        pair=aetherwildsRodPair(relicSite,arrivalTerrain.arrival);
        return openPrivateAetherwildsRelic({indexedDB:databaseFactory,site:relicSite,
          seed:relicWorld.seed,generation:relicWorld.base.generationProfile.generator,
          readPedestal,verifyWriter,oreHost,healthHost,rodHost:{pair,observeAnchor:readAnchor,
            readPlant,readSeedPlot,readPosition,readGrowthTime,
            readWildlife:()=>nativeDimension?.captureWildlife()??savedNativeWildlife,readStrike,readSkyRoute:readPreparedSkyRoute,
            readArchivist:()=>readWorkplaceAction('archivist-lore'),
            readSeedTrader:()=>readWorkplaceAction('seed-exchange'),readLeafWeaver:()=>readWorkplaceAction('leaf-weaving'),
            readCanopyHealer:()=>readWorkplaceAction('canopy-aid'),
            windTrial:arrivalTerrain.trial&&{observe:()=>{
              const target=readTrialAction();
              return target&&target.kind!=='sky-route'&&!target.region&&!regionalBranchActions[target.kind]&&
                !target.kind.startsWith('root-')&&!target.kind.startsWith('spore-')?target:null;
            },trial:arrivalTerrain.trial},
            rootMaze:arrivalTerrain.rootMaze&&{observe:()=>{
              const target=readTrialAction();
              return target?.kind.startsWith('root-')?target:null;
            },trial:arrivalTerrain.rootMaze},
            sporeTrial:arrivalTerrain.sporeTrial&&{observe:()=>{
              const target=readTrialAction();
              return target?.kind.startsWith('spore-')?target:null;
            },trial:arrivalTerrain.sporeTrial},
            regionalTrial:arrivalTerrain.regionalTrials&&{observe:()=>{
              const target=readTrialAction();
              return target?.region?target:null;
            },trials:arrivalTerrain.regionalTrials.trials,readTick:shadowTick},
            regionalCrossing:arrivalTerrain.regionalCrossings&&{observe:()=>{
              const target=readTrialAction();
              return target?.kind==='regional-crossing'?target:null;
            },crossings:arrivalTerrain.regionalCrossings},
            regionalReservoir:arrivalTerrain.regionalReservoirs&&{observe:()=>{
              const target=readTrialAction();
              return target?.kind==='regional-reservoir'?target:null;
            },reservoirs:arrivalTerrain.regionalReservoirs},
            crossing:{readPose:currentCrossingPose,observe:inspectCrossingRod},
            firstPair:{readPose:currentCrossingPose,readArrival:()=>arrivalTerrain.arrival,observe:observeFirstPair}}});
      }).catch(error=>{
        ownerPromise=null;
        throw error;
      });
    const recoverOre=()=>recovery??=openRelicOwner().then(async owner=>{
      // Reconcile any interrupted health reservation before recovering the
      // gateway journal, which shares the same transaction owner.
      await bindHealth(owner);
      return owner.recoverOre();
    }).catch(()=>{
      recovery=null;
      return {ok:false,reason:'ore-recovery-unavailable'};
    }).finally(()=>{oreReadback=null;});
    const updateControls=(trialTarget=null)=>{
      button.hidden=Boolean(nativeDimension)||!pedestalReachable;
      craftButton.hidden=Boolean(nativeDimension)||!pedestalReachable||craftedStatus==='missing-materials'||craftedStatus==='installed';
      craftButton.textContent=craftedStatus==='crafted'?'Inspect Lightning Rod':'Craft Lightning Rod';
      installButton.hidden=Boolean(nativeDimension)||!anchorReachable||craftedStatus!=='crafted'&&craftedStatus!=='installed';
      installButton.textContent=pairStatus==='unpaired'?'Pair Lightning Rod':installed?'Inspect placed Lightning Rod':'Place Lightning Rod';
      crossButton.hidden=pairStatus!=='paired'||!(nativeDimension?nearReturn():anchorReachable);
      crossButton.textContent=nativeDimension?'Return through the rod':'Enter Aetherwilds';
      trialButton.hidden=!trialTarget;
      if(trialTarget){
        const regional=regionalTrialLabels[trialTarget.region];
        const label=trialTarget.kind==='sky-route'?
          (trialTarget.route.direction==='ascend'?'Ascend to ':'Return to ')+trialTarget.route.name:
          trialTarget.kind==='archivist-lore'?'Talk to Root Archivist':
          trialTarget.kind==='seed-exchange'?'Trade Rootbell Nectar for Moon Burr Seed':
          trialTarget.kind==='leaf-weaving'?'Weave 2 Hush Fibers':
          trialTarget.kind==='canopy-aid'?'Ask Canopy Healer for aid':
          regionalBranchActions[trialTarget.kind]?'Open '+trialTarget.name:
          regional?(trialTarget.kind==='regional-entry'?'Open '+regional.name+' gate':
          trialTarget.kind==='regional-gallery'?'Open '+regional.gallery:
          trialTarget.kind==='regional-sanctum'?'Inspect '+regional.gallery:
          regional.action.replace('%s',['first','second','third'][trialTarget.ordinal])):
          trialTarget.kind==='spore-entry'?'Open Spore Lantern gate':
          trialTarget.kind==='spore-toggle'?'Toggle '+['first','second','third'][trialTarget.ordinal]+' spore relay':
          trialTarget.kind==='spore-gallery'?'Open Mycelial Gallery':trialTarget.kind==='spore-sanctum'?'Inspect Mycelial Gallery':
          trialTarget.kind==='root-entry'?'Open Root Maze gate':trialTarget.kind==='root-cue'?'Read Root Memory':
          trialTarget.kind==='root-gallery'?'Open Canopy Gallery':trialTarget.kind==='root-sanctum'?'Inspect Canopy Gallery':
          trialTarget.kind==='root-recall'?'Recall '+ROOT_MAZE_MARKERS[trialTarget.ordinal].toLowerCase():
          trialTarget.kind==='vault'?'Open Petal vault':trialTarget.kind==='retreat'?'Open Gale retreat':
          trialTarget.kind==='retreat-return'?'Open Gale retreat return':
          trialTarget.kind==='workshop'?'Open Wind instrument workshop':trialTarget.kind==='observatory'?'Open Cloud observatory':
          trialTarget.kind==='observatory-return'?'Open Cloud observatory return':
          trialTarget.kind==='cistern'?'Open Wind Cistern':trialTarget.kind==='council'?'Open Gale Council':
          trialTarget.kind==='council-return'?'Open Gale Council return':
          trialTarget.kind==='return'?'Open Cloud Gallery return':trialTarget.kind==='archive'?'Open Wind Archive':trialTarget.kind==='bridge'?'Open Whisper Bridge':
          trialTarget.kind==='gallery'?'Inspect Cloud Gallery':trialTarget.kind==='entry'?'Open trial gate':
          'Ring '+WIND_BELL_NAMES[trialTarget.ordinal].toLowerCase();
        if(trialButton.textContent!==label)trialButton.textContent=label;
      }
      controls.hidden=button.hidden&&craftButton.hidden&&installButton.hidden&&crossButton.hidden&&trialButton.hidden;
    };
    const bindHealth=owner=>healthBinding??=(async()=>{
      if(!canonicalHealth?.isCurrent())canonicalHealth=await owner.bindHealth();
      if(!canonicalHealth||!mobSession?.useCanonicalHealth(canonicalHealth))return;
      healthSession=mobSession;
    })().catch(()=>{}).finally(()=>{healthBinding=null;});
    const recoverPlayerHealth=()=>{
      if(healthRecovery||crossingBusy||positionSaveBusy||!shrinePlayer()||
         canonicalHealth?.project()?.health!==0)return;
      const view=nativeDimension;
      if(healthRealm!==(view?view.arrival.dimension:'main'))return;
      healthRecovery=(async()=>{
        if(view){
          const {x,feet,z}=view.arrival;
          const pose={x,feet:feet+.001,z,yaw:-Math.PI*.75,pitch:0};
          if(!view.preparePosition(pose,performance.now())||!view.inspectRod(pair.b)?.safe)return;
          cancelAllPointers();
          Object.assign(player,pose,{vX:0,vY:0,vZ:0,onGround:true});
          view.pauseWildlife(true);
          const saved=await (await openRelicOwner()).savePosition();
          if(!saved.ok||nativeDimension!==view)return;
          if(saved.position)savedNativeWildlife=saved.position.wildlife??null;
        }else respawnPrototype();
        const result=await canonicalHealth.revive();
        if(view&&result?.status==='committed')message('CREATURE ENCOUNTER · returned safely to the lightning rod');
      })().catch(()=>{}).finally(()=>{view?.pauseWildlife(false);healthRecovery=null;});
    };
    const syncControls=async()=>{
      const owner=await openRelicOwner();
      const saved=await owner.read();
      if(!saved.ok)return;
      const state=JSON.parse(saved.state);
      nativeInventory=state.inventory;
      healthRealm=state.crossing?.player.dimension??'main';
      await bindHealth(owner);
      savedNativeWildlife=state.aetherwildsPosition?.wildlife??null;
      if(state.claimedSite===relicSite.id)button.textContent='Inspect pedestal';
      craftedStatus=privateAetherwildsRodStatus(state);
      if(state.harvestedFlora?.length||state.minedResources?.length){
        const {foliage,solid}=arrivalTerrain.applyHarvest(state.harvestedFlora??[],state.minedResources);
        nativeDimension?.requestRefresh(foliage);
        nativeDimension?.requestRefresh(solid,{blockMotion:true,includeFaceNeighbors:false});
      }
      for(const growth of [...aetherwildsRenewalRecords(state.willowCuttings),...aetherwildsRenewalRecords(state.rosebellHarvests)]){
        const changed=arrivalTerrain.applyFloraRenewal(growth,readGrowthTime(),nativeDimension?player:state.aetherwildsPosition?.pose);
        nativeDimension?.requestRefresh(changed,{blockMotion:true,includeFaceNeighbors:false});
      }
      if(state.seedPropagation?.length){
        const changed=arrivalTerrain.applySeedPropagation(state.seedPropagation,readGrowthTime());
        nativeDimension?.requestRefresh(changed);
      }
      if(state.windReliquary&&(!windBells||state.windReliquary.bells.revision>=windBells.revision)){
        const changed=arrivalTerrain.trial.restoreProgress(state.windReliquary,saved.revision);
        nativeDimension?.requestRefresh(changed,{blockMotion:true});
        windBells=state.windReliquary.bells;
      }
      if(state.rootMaze){
        rootMazeState=state.rootMaze;
        const changed=arrivalTerrain.rootMaze.openTrial();
        const gallery=state.rootMaze.gallery?arrivalTerrain.rootMaze.openGallery(state.rootMaze.memory,saved.revision):[];
        const sanctum=state.rootMaze.sanctum?arrivalTerrain.rootMaze.openSanctum(saved.revision):[];
        nativeDimension?.requestRefresh([...changed,...gallery,...sanctum],{blockMotion:true});
      }
      if(state.sporeTrial){
        sporeTrialState=state.sporeTrial;
        const changed=arrivalTerrain.sporeTrial.openTrial();
        const gallery=state.sporeTrial.gallery?arrivalTerrain.sporeTrial.openGallery(state.sporeTrial.relays,saved.revision):[];
        const sanctum=state.sporeTrial.sanctum?arrivalTerrain.sporeTrial.openSanctum(saved.revision):[];
        nativeDimension?.requestRefresh([...changed,...gallery,...sanctum],{blockMotion:true});
      }
      if(state.regionalTrials){
        if(state.regionalTrials.shadow&&!regionalTrialState.shadow){
          const last=state.regionalTrials.shadow.puzzle.lastTick;
          // A prior timing window expires when the play session closes.
          shadowTickBase=last===null?0:last+5;
        }
        regionalTrialState=state.regionalTrials;
        const {trials}=arrivalTerrain.regionalTrials;
        const changed=Object.entries(regionalTrialState).flatMap(([region,record])=>{
          const trial=trials[region], gate=trial.openTrial();
          const gallery=record.gallery?trial.openGallery(record.puzzle,saved.revision):[];
          const sanctum=record.sanctum?trial.openSanctum(saved.revision):[];
          return [...gate,...gallery,...sanctum];
        });
        nativeDimension?.requestRefresh(changed,{blockMotion:true});
      }
      if(state.regionalBranches){
        const changed=arrivalTerrain.regionalCrossings.restore(state.regionalBranches,saved.revision);
        nativeDimension?.requestRefresh(changed,{blockMotion:true});
      }
      if(state.regionalCouncils){
        const changed=arrivalTerrain.regionalReservoirs.restore(state.regionalCouncils,saved.revision);
        nativeDimension?.requestRefresh(changed,{blockMotion:true});
      }
      if(!installed&&state.rodInstallation){
        installed=state.rodInstallation;
        rodMesh=aetherwildsRodVertices(installed.a);
      }
      pairStatus=installed?(state.firstPair===null?'unpaired':'paired'):'none';
      updateControls();
    };
    const recoverHarvest=async()=>{
      oreInFlight=true;
      try{
        recovery=null;
        const result=await recoverOre();
        oreNeedsRecovery=!result.ok;
        message(!result.ok?'Gateway ore needs save recovery.':
          result.receipt&&JSON.parse(result.receipt.outcome).quantity?'Recovered gateway ore':'Gateway ore is ready.');
      }finally{oreInFlight=false;}
    };
    const harvest=async(cell,apply)=>{
      oreInFlight=true;
      try{
        const ready=await recoverOre();
        if(!ready.ok){
          oreNeedsRecovery=true;
          message('Gateway ore needs save recovery.');
          return;
        }
        const result=await (await openRelicOwner()).harvest(cell,()=>{
          savingOre=true;
          try{apply();}finally{savingOre=false;}
        });
        if(result.ok&&result.receipt){
          const {item,quantity}=JSON.parse(result.receipt.outcome);
          if(quantity)message('Collected '+(item==='veil-metal'?'Veil Metal':'Luminal Stone'));
          else message('Ore left in place. Aim at the block and try again.');
        }else{
          oreNeedsRecovery=result.reason==='ore-save-needs-recovery';
          message(oreNeedsRecovery?'Gateway ore needs save recovery.':'Gateway ore was not collected.');
        }
        if(!controls.hidden)await syncControls();
      }catch{
        oreNeedsRecovery=true;
        message('Gateway ore was not collected. Try again.');
      }
      finally{oreReadback=null;oreInFlight=false;}
    };
    const refresh=dt=>{
      if(verifyWriter()){
        if(shrinePlayer()&&!crossingBusy)healthActiveTime+=dt;
        if(canonicalHealth&&healthSession!==mobSession)void openRelicOwner().then(bindHealth).catch(()=>{});
        recoverPlayerHealth();
        const health=canonicalHealth;
        if(health&&healthSession===mobSession&&!nativeDimension&&!crossingBusy&&dungeonDiscovery?.trapStatus()?.exposure.length)
          void dungeonDiscovery.settleTrapDamage(event=>health.settleDamage(event)).catch(()=>{});
      }
      if(verifyWriter()&&!recovery&&!oreInFlight)void recoverOre().then(result=>{
        if(!result.ok){
          oreNeedsRecovery=true;
          message('Gateway ore needs save recovery.');
        }else{
          if(result.receipt&&JSON.parse(result.receipt.outcome).quantity)message('Recovered gateway ore');
          return syncControls().then(async()=>{
            if(!installed||restoredLocation||crossingBusy)return;
            restoredLocation=true;
            const saved=await (await openRelicOwner()).recoverCrossing();
            if(!saved.ok){message('The crossing needs save recovery.');return;}
            const state=JSON.parse(saved.state),point=state.crossing?.player;
            if(point){
              const savedPose=state.aetherwildsPosition?.crossingId===state.crossing.lastCrossingId?
                state.aetherwildsPosition.pose:null;
              const restored=applyCrossingLocation(point,savedPose);
              message(point.dimension===pair.b.dimension?(restored?'Restored your Aetherwilds position':
                'Returned to your Aetherwilds landing'):'Recovered the gateway crossing');
            }
          });
        }
      }).catch(()=>message('The crossing could not be reopened safely.'));
      if(nativeDimension){
        const growthTime=readGrowthTime();
        nativeDimension.requestRefresh(arrivalTerrain.refreshFlora(growthTime,player),{blockMotion:true,includeFaceNeighbors:false});
        nativeDimension.requestRefresh(arrivalTerrain.refreshSeedPropagation(growthTime));
        if(regionalTrialState.shadow&&!regionalTrialState.shadow.puzzle.complete&&shrinePlayer()&&
           arrivalTerrain.regionalTrials.trials.shadow.contains(player))shadowElapsed+=dt;
        const target=readStrike(),plant=target?null:readPlant(true),seedPlot=target||plant?null:readSeedPlot(true);
        const label=target?target.species.displayName+' · Attack with Mine':
          plant?.resource?aetherwildsItemName(plant.item)+' · Mine':plant?.cutting?aetherwildsItemName(plant.plant)+' · Cut with Mine':
          plant?aetherwildsItemName(plant.plant)+' · Gather with Mine':seedPlot?seedPlotLabel(seedPlot):
          arrivalTerrain.nearbyLandmark(player)??(arrivalTerrain.nearCaveMouth(player)?'Natural cave entrance':'');
        if(targetInfo.textContent!==label)targetInfo.textContent=label;
        updateControls(readTrialAction(true));
        return;
      }
      const atPedestal=Boolean(readPedestal()),atRod=Boolean(readAnchor());
      if(pedestalReachable===atPedestal&&anchorReachable===atRod)return;
      pedestalReachable=atPedestal;
      anchorReachable=atRod;
      updateControls();
      if(atPedestal||atRod)void syncControls().catch(()=>{});
    };
    button.onclick=async event=>{
      if(!readPedestal())return;
      button.disabled=true;
      try{
        const result=await (await openRelicOwner()).claim();
        if(result.ok){
          message(result.replayed?'Aetherheart already collected':'Collected Aetherheart');
          await syncControls();
        }else message('The pedestal must be reached to claim its relic.');
      }catch{
        message('The Aetherheart could not be recorded. Try again.');
      }finally{
        button.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    craftButton.onclick=async event=>{
      if(!readPedestal()||oreInFlight||oreNeedsRecovery)return;
      craftButton.disabled=true;
      try{
        const result=await (await openRelicOwner()).craftRod();
        if(result.ok){
          message(result.replayed?'Lightning Rod already crafted':'Crafted Lightning Rod');
          await syncControls();
        }else message('The Lightning Rod needs an Aetherheart, three Veil Metal and two Luminal Stone.');
      }catch{message('The Lightning Rod could not be crafted. Try again.');}
      finally{
        craftButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    installButton.onclick=async event=>{
      if(!readAnchor()||crossingBusy||oreInFlight||oreNeedsRecovery)return;
      const pairing=pairStatus==='unpaired';
      installButton.disabled=true;
      crossingBusy=pairing;
      try{
        const owner=await openRelicOwner();
        if(pairing)ensureDestination();
        const result=await (pairing?owner.pairRod():owner.installRod());
        if(result.ok){
          await syncControls();
          if(pairing)message('Paired Lightning Rod');
          else if(result.replayed)message('Lightning Rod is paired');
          else message('Placed Lightning Rod');
        }else message(pairing?'Both original rod sites must be ready.':'The Lightning Rod needs its original gateway footing.');
      }catch{
        message(pairing?'The Lightning Rod could not be paired. Try again.':'The Lightning Rod could not be placed. Try again.');
      }finally{
        if(pairing){destination?.close();destination=null;}
        crossingBusy=false;
        installButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    const gather=async()=>{
      if(harvestInFlight||!readPlant())return;
      harvestInFlight=true;
      try{
        const result=await (await openRelicOwner()).gather();
        if(result.ok){
          const {item,resource}=JSON.parse(result.receipt.outcome);
          const cutting=result.receipt.request.source==='aetherwilds:renewable-cutting';
          await syncControls();
          message((resource?'Mined ':cutting?'Cut ':'Gathered ')+aetherwildsItemName(item));
        }else message('Aim at a reachable natural resource.');
      }catch{message('The harvest could not be recorded. Try again.');}
      finally{harvestInFlight=false;}
    };
    function seedPlotLabel(plot){
      const name=aetherwildsItemName(plot.plant);
      if(plot.action==='growing')return name+' · Growing';
      if(plot.action==='mature')return name+' · Mature';
      if(plot.action==='harvest')return name+' · Reap with Mine';
      return nativeInventory[plot.item]>0?name+' · Sow with Place':name+' · Needs '+aetherwildsItemName(plot.item);
    }
    async function propagateSeed(action){
      if(positionSaveBusy||creatureStrikeBusy||harvestInFlight||windTrialBusy||healthRecovery)return;
      const plot=readSeedPlot();
      if(plot?.action!==action)return;
      harvestInFlight=true;
      try{
        const result=await (await openRelicOwner()).propagate(action);
        if(!result.ok){
          message(result.reason==='seed-unavailable'?'Needs '+aetherwildsItemName(plot.item):'The crop action could not be recorded.');
          return;
        }
        await syncControls();
        message(action==='plant'?'Sowed '+aetherwildsItemName(plot.plant):'Reaped '+aetherwildsItemName(plot.item));
      }catch{message('The crop action could not be recorded.');}
      finally{harvestInFlight=false;}
    }
    const nativeMine=async()=>{
      if(!nativeDimension||positionSaveBusy||creatureStrikeBusy||harvestInFlight||windTrialBusy||healthRecovery)return;
      const target=readStrike();
      if(!target){
        if(readSeedPlot()?.action==='harvest')await propagateSeed('harvest');
        else await gather();
        return;
      }
      const view=nativeDimension;
      creatureStrikeBusy=true;
      positionSaveBusy=true;
      view.pauseWildlife(true);
      try{
        await nativeDamagePending?.catch(()=>{});
        const result=await (await openRelicOwner()).strikeCreature();
        if(!result.ok){message('Creature attack could not be saved.');return;}
        if(nativeDimension!==view)return;
        const {id,healthBefore,healthAfter}=JSON.parse(result.receipt.outcome);
        const applied=view.applyStrike(id,healthBefore,healthAfter);
        if(result.position){
          savedNativeWildlife=result.position.wildlife;
          if(!applied)view.recoverWildlife(savedNativeWildlife);
        }else if(applied)savedNativeWildlife=view.captureWildlife();
        message('Hit '+target.species.displayName+' · '+(healthAfter===0?'downed':healthAfter+' health'));
      }catch{message('Creature attack could not be saved.');}
      finally{view.pauseWildlife(false);positionSaveBusy=false;creatureStrikeBusy=false;}
    };
    async function travelSkyRoute(route){
      if(positionSaveBusy||harvestInFlight||healthRecovery||nativeDamagePending)return;
      const view=nativeDimension;
      skyTransferBusy=true;
      positionSaveBusy=true;
      view.pauseWildlife(true);
      try{
        if(!supportedAetherwildsLanding(view.world,route.destination)||
           !view.prepareTransfer(player,route.destination,route.marker,performance.now())){
          message('The landing is unavailable. Wait and try again.');
          return;
        }
        const result=await (await openRelicOwner()).transferSkyRoute();
        if(!result.ok){message('The sky route could not be saved. Try again.');return;}
        if(nativeDimension!==view||!verifyWriter())return;
        const {pose}=JSON.parse(result.receipt.outcome);
        cancelAllPointers();
        jumpQueued=false;
        Object.assign(player,pose,{vX:0,vY:0,vZ:0,onGround:true});
        message(route.direction==='ascend'?'Arrived at '+route.name:'Returned to '+route.name);
      }catch{message('The sky route could not be saved. Try again.');}
      finally{
        view.pauseWildlife(false);
        skyTransferBusy=false;
        positionSaveBusy=false;
      }
    }
    trialButton.onclick=async event=>{
      const target=windTrialBusy?null:readTrialAction();
      if(!target)return;
      if(target.kind==='root-cue'&&rootMazeState?.cueObserved){
        message(ROOT_MAZE_CUE.join(' · '));
        return;
      }
      windTrialBusy=true;
      trialButton.disabled=true;
      try{
        if(target.kind==='sky-route'){await travelSkyRoute(target.route);return;}
        const owner=await openRelicOwner();
        if(target.kind==='archivist-lore'){
          const result=await owner.readArchivistLore();
          message(result.ok?ROOT_ARCHIVIST_LORE:'Face the Root Archivist at his record shelf to speak.');
          return;
        }
        if(target.kind==='canopy-aid'){
          const result=await owner.receiveCanopyAid();
          if(result.ok){
            const {healthBefore,healthAfter}=JSON.parse(result.receipt.outcome);
            await canonicalHealth?.refresh();
            message('Canopy Healer restored '+(healthAfter-healthBefore)+' health.');
          }else message(result.reason==='full-health'?'Your health is already full.':'Face the Canopy Healer at the treatment cot for aid.');
          return;
        }
        if(target.kind==='seed-exchange'||target.kind==='leaf-weaving'){
          const weaving=target.kind==='leaf-weaving';
          const entry=weaving?LEAF_WEAVING:SEED_EXCHANGE;
          const result=await owner.performWorkplaceInventory(entry.source);
          if(result.ok)message(weaving?'Wove Hush Fiber into Woven Fiber.':'Traded Rootbell Nectar for a Moon Burr Seed.');
          else if(result.reason===entry.shortage)
            message(weaving?'Bring 2 Hush Fibers to weave.':'Bring Rootbell Nectar to trade for a Moon Burr Seed.');
          else message(weaving?'Face the Leaf Weaver at the loom.':'Face the Seed Trader at the exchange counter to trade.');
          return;
        }
        const root=target.kind.startsWith('root-'),spore=target.kind.startsWith('spore-');
        const regional=regionalTrialLabels[target.region];
        const regionalBranch=regionalBranchActions[target.kind];
        const result=await (regionalBranch?owner[regionalBranch]():regional?owner.actOnRegionalTrial():root?owner.actOnRootMaze():
          spore?owner.actOnSporeTrial():owner.actOnWindTrial());
        if(!result.ok){message(root?'The Root Maze action could not be recorded. Try again.':
          spore?'The Spore Lantern action could not be recorded. Try again.':
          regional?'The '+regional.name+' action could not be recorded. Try again.':
          regionalBranch?'The '+target.name+' action could not be recorded. Try again.':
          'The Wind Reliquary action could not be recorded. Try again.');return;}
        await syncControls();
        if(regionalBranch){
          message(target.name+' opened');
          return;
        }
        const {action,bells,memory,relays,puzzle}=JSON.parse(result.receipt.outcome);
        if(regional){
          const progress=target.region==='shadow'?puzzle.progress+'/3':puzzle.values.join(' ');
          message(action==='regional-entry'?regional.name+' gate opened':
            action==='regional-gallery'?regional.gallery+' opened':action==='regional-sanctum'?regional.sanctum+' opened':regional.status+
            (puzzle.complete?' verified':' · '+progress));
          return;
        }
        if(spore){
          message(action==='spore-entry'?'Spore Lantern gate opened':action==='spore-gallery'?'Mycelial Gallery opened':
            action==='spore-sanctum'?'Bloom Sanctum opened':relays.complete?'Spore relays aligned':
            'Spore relays · '+relays.values.join(' '));
          return;
        }
        if(root){
          message(action==='root-entry'?'Root Maze gate opened':action==='root-cue'?ROOT_MAZE_CUE.join(' · '):
            action==='root-gallery'?'Canopy Gallery opened':action==='root-sanctum'?'Heartwood Sanctum opened':
            memory.complete?'Root Memory complete':memory.progress?'Root Memory · '+memory.progress+'/3':'Root Memory reset');
          return;
        }
        message(action==='vault'?'Petal vault opened':action==='retreat'?'Gale retreat opened':
          action==='retreat-return'?'Gale retreat return opened':
          action==='workshop'?'Wind instrument workshop opened':action==='observatory'?'Cloud observatory opened':
          action==='observatory-return'?'Cloud observatory return opened':
          action==='cistern'?'Wind Cistern opened':action==='council'?'Gale Council opened':
          action==='council-return'?'Gale Council return opened':
          action==='return'?'Cloud Gallery return opened':action==='archive'?'Wind Archive opened':action==='bridge'?'Whisper Bridge opened':action==='gallery'?'Gale sanctum opened':
          action==='entry'?'Trial open · '+WIND_BELL_SEQUENCE.join(' · '):
          bells.complete?'Wind-bell trial complete':bells.progress?'Wind bells · '+bells.progress+'/3':'Wind bells reset');
      }catch{message(target.kind==='archivist-lore'?'The Root Archivist conversation could not be saved. Try again.':
        target.kind==='seed-exchange'?'The seed exchange could not be saved. Try again.':
        target.kind==='leaf-weaving'?'The weaving could not be saved. Try again.':
        target.kind==='canopy-aid'?'The treatment could not be saved. Try again.':
        'The Wind Reliquary action could not be recorded. Try again.');}
      finally{
        windTrialBusy=false;
        trialButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    crossButton.onclick=async event=>{
      if(crossingBusy||oreInFlight||harvestInFlight||windTrialBusy||positionSaveBusy||oreNeedsRecovery||!currentCrossingPose())return;
      crossingBusy=true;
      crossButton.disabled=true;
      try{
        if(nativeDimension)ensureMainLanding();
        else ensureDestination();
        const result=await (await openRelicOwner()).cross();
        if(result.ok){
          const landing=settledCrossingDestination(result.receipt,pair);
          if(!landing)throw Error('The gateway receipt does not match the settled crossing');
          applyCrossingLocation(landing);
          message(nativeDimension?'Entered Aetherwilds':'Returned through the gateway');
          updateControls();
        }else message('Both rods and their landings must be available.');
      }catch{
        message('Crossing interrupted. The last verified landing is preserved.');
      }finally{
        if(!nativeDimension){destination?.close();destination=null;}
        crossingBusy=false;
        crossButton.disabled=false;
        if(event.detail>0)canvas.focus({preventScroll:true});
      }
    };
    const savePosition=async()=>{
      if(positionSaveBusy||healthRecovery||!nativeDimension)return;
      const savedView=nativeDimension;
      positionSaveBusy=true;
      savedView.pauseWildlife(true);
      try{
        const result=await (await openRelicOwner()).savePosition();
        if(result.position)savedNativeWildlife=result.position.wildlife??null;
        const text=result.ok?'Aetherwilds position saved':'Stand on solid terrain to save your Aetherwilds position.';
        saveHealth.textContent=text;
        message(text);
      }catch{message('The Aetherwilds position could not be saved. Try again.');}
      finally{savedView.pauseWildlife(false);positionSaveBusy=false;}
    };
    return {site:relicSite,verifyWriter,harvest,refresh,recoverHarvest,saveOreWorld,nativeMine,nativePlant:()=>propagateSeed('plant'),savePosition,
      get playerDown(){return canonicalHealth?.project()?.health===0;},
      get creatureStrikeBusy(){return creatureStrikeBusy||skyTransferBusy;},
      get busy(){return oreInFlight;},get needsRecovery(){return oreNeedsRecovery;},
      restoreGraphics(){
        if(!nativeDimension)return;
        const wildlife=nativeDimension.captureWildlife();
        nativeDimension=ensureDestination();
        nativeDimension.restoreWildlife(wildlife);
        if(!nativeDimension.preparePosition(player,performance.now()))
          throw Error('The active Aetherwilds terrain could not be restored');
      },
      protects(cell){
        return Boolean(installed&&cell&&aetherwildsRodFootprint(installed).some(point=>point.join(',')===cell.join(',')));
      },
      drawRod(){
        if(!installed||!rodMesh||!resident(installed.a.x,installed.a.y,installed.a.z))return 0;
        if(!rodBuffer||!gl.isBuffer(rodBuffer)){
          const now=performance.now();
          if(!rodRetry.ready('rod',now))return 0;
          try{
            rodBuffer=uploadChunkBuffer(gl,rodMesh);
            rodRetry.success('rod');
          }catch(error){rodRetry.fail('rod',now,error.message);return 0;}
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,rodBuffer);
        gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
        gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
        gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
        gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
        gl.drawArrays(gl.TRIANGLES,0,rodMesh.length/9);
        return rodMesh.length/9;
      },
      close(){
        controls.remove();
        canonicalHealth?.retire();
        destination?.close();
        nativeDimension=null;
        if(rodBuffer&&!gl.isContextLost()&&gl.isBuffer(rodBuffer))gl.deleteBuffer(rodBuffer);
        void ownerPromise?.then(owner=>owner.close(),()=>{});
      },
    };
  }
  window.addEventListener('pagehide',()=>{
    relicRuntime?.close();
    relicRuntime=null;
    relicRuntimeWorld=null;
  });
  let starterCombat=null,starterCombatClosed=false;
  const starterInputActive=()=>!starterCombatClosed&&!storageReadOnly&&!document.hidden&&!graphicsLost&&
    help.hidden&&!exploration.isOpen()&&!g2Active()&&mobSession?.status().health>0;
  if(mobSession&&developmentHost?.connectStarter){
    window.addEventListener('pagehide',()=>{
      starterCombatClosed=true;
      void starterCombat?.close();
    },{once:true});
    void developmentHost.connectStarter(mobSession.query,starterInputActive,observePrivateCraft).then(combat=>{
      if(starterCombatClosed)return combat.close();
      starterCombat=combat;
      canvas.dataset.civCombat='ready';
    }).catch(()=>{canvas.dataset.civCombat='unavailable';});
  }
  async function commitStarterHit(target,origin,direction){
    if(!starterCombat){message('Creature attack is unavailable');return;}
    try{
      const result=await starterCombat.attack(origin,direction);
      if(starterCombatClosed)return;
      if(!result.ok){message('Creature attack is unavailable');return;}
      const canonical=await developmentHost.readRoster();
      if(starterCombatClosed)return;
      if(!canonical.ok||!canonical.roster){message('Creature roster needs to reopen');return;}
      committedMobRoster=canonical.roster;
      updatePrivateInventory?.(canonical.inventory);
      resetLiveMobSession();
      const {kind,healthAfter,awards}=JSON.parse(result.receipt.outcome);
      if(kind==='starter-mob-defeat'){
        const loot=awards.map(({itemId,quantity})=>quantity+' × '+itemId.split(':').at(-1).replaceAll('-',' '));
        message('Defeated '+target.species.displayName+(loot.length?' · '+loot.join(', '):''));
      }else message('Hit '+target.species.displayName+' · '+healthAfter+' health');
    }catch{if(!starterCombatClosed)message('Creature roster needs to reopen');}
  }
  function look(dx,dy,scale=.008){
    const precise=precisionHeld||keys.has('ShiftLeft')||keys.has('ShiftRight');
    const adjusted=clampLook(player.yaw,player.pitch,dx,dy,sensitivity,scale*(precise ? .4 : 1));
    player.yaw=adjusted.yaw;player.pitch=adjusted.pitch;
  }
  // Temporary opt-in, in-memory diagnostic. Off at every cold launch.
  let miningTrace=null,traceMeasure=null,traceStartedAt=null;
  const traceButton=document.getElementById('startMiningTrace');
  const traceStatus=document.getElementById('miningTraceStatus');
  traceButton.onclick=()=>{
    miningTrace=createMiningTrace();
    traceMeasure=miningTrace.measure;
    traceStartedAt=new Date().toISOString();
    traceStatus.textContent='Recording. RETURN to gameplay, then RUN DEVICE CHECK to finish and copy.';
    document.getElementById('auditReport').value='';
  };
  const traceContext=()=>({seed:world.seed,profile:world.base?.generationProfile?.generator??null,
    feet:player.feet,x:player.x,z:player.z,owners:chunks.size,framebuffer:[canvas.width,canvas.height],preset:renderPreset});
  const saveHealth=document.getElementById('saveHealth');
  function save(){return traceMeasure?traceMeasure('saveAndExistingReadback',saveOriginal):saveOriginal();}
  function saveOriginal(){
    if(temporalSlot)return false;
    if(nativeDimension){message('Gateway crossing saved');return true;}
    if(villagePlayLease&&(villagePlayLease.seed!==world.seed||!villagePlayLease.isCurrent())){
      saveHealth.textContent='World save lock closed. Reload before saving.';
      return false;
    }
    if(storageReadOnly){
      message('SAVE PROTECTION ACTIVE — damaged original world not overwritten');
      saveHealth.textContent='READ ONLY: original damaged save preserved. Import a verified backup or choose another seed.';
      return false;
    }
    if(caveSession){
      try{
        const caveSaved=caveOps.saveExplicitCaveWorld(localStorage,caveSession,{approved:true});
        changed=false;
        saveHealth.textContent='CAVE WORLD SAVED · separate checksummed profile with journal and backup. Original world save unchanged.';
        return caveSaved.ok===true;
      }catch(err){
        saveHealth.textContent='CAVE SAVE REFUSED: '+err.message+' · do not leave this unsaved world.';
        message('Cave save refused safely · '+err.message);
        return false;
      }
    }
    if(world.base instanceof FourRegionWorld){
      const result=relicRuntime?.saveOreWorld(world)??saveM2World(localStorage,world);
      if(!result.ok){
        message('Four-biome save blocked; export your world');
        saveHealth.textContent='SAVE PROTECTION '+result.stage+': '+result.reason+
          (result.partialCommit?' · Independent sidecar may have changed':'');
        return false;
      }
      changed=false;
      saveHealth.textContent='Verified biome-generation profile, schema-1 edits and Pack 2 sidecar; use profile-safe WORLD EXPORT for off-device backup.';
      scheduleMirrorForWorld();
      return true;
    }
    const overlay=savePack2LiveWorld(localStorage,world);
    if(!overlay.ok){
      message('Pack 2 blocks not saved; original world untouched');
      saveHealth.textContent='PACK 2 SAVE PROTECTION: '+overlay.reason;
      return false;
    }
    const result=saveWorldSafe(localStorage,world);
    if(!result.ok){
      message(result.reason+' — EXPORT your world');
      saveHealth.textContent='UNSAVED: '+result.detail+'. Export current world before leaving.';
      return false;
    }
    changed=false;
    scheduleMirrorForWorld();
    saveHealth.textContent=result.warning||
      'Verified legacy schema-1 world and independent checksummed Pack 2 sidecar.';
    if(result.warning)message(result.warning);
    return true;
  }
  function deleteChunkBuffers(chunk){
    if(!chunk)return;
    if(institutionOverlay.status().hosts.some(k=>chunks.get(k)===chunk))clearInstitutionOverlay();
    if(chunk.buffer){if(traceMeasure)traceMeasure('glDeleteRetiredBuffer',()=>gl.deleteBuffer(chunk.buffer));else gl.deleteBuffer(chunk.buffer);}
    if(chunk.waterBuffer){if(traceMeasure)traceMeasure('glDeleteRetiredBuffer',()=>gl.deleteBuffer(chunk.waterBuffer));else gl.deleteBuffer(chunk.waterBuffer);}
    if(chunk.indexBuffer){if(traceMeasure)traceMeasure('glDeleteRetiredBuffer',()=>gl.deleteBuffer(chunk.indexBuffer));else gl.deleteBuffer(chunk.indexBuffer);}
    if(chunk.waterIndexBuffer){if(traceMeasure)traceMeasure('glDeleteRetiredBuffer',()=>gl.deleteBuffer(chunk.waterIndexBuffer));else gl.deleteBuffer(chunk.waterIndexBuffer);}
    if(chunk.packedOpaque){
      gl.deleteBuffer(chunk.packedOpaque.buffer);
      gl.deleteBuffer(chunk.packedOpaque.index);
    }
    if(chunk.instancedRoof)deletePack3RoofInstances(gl,chunk.instancedRoof);
    if(chunk.brickRoof)deleteExactBrickRoof(gl,chunk.brickRoof);
    if(chunk.styledOpaque)deleteIndexedTerrainStyle(gl,chunk.styledOpaque);
  }
  // Both buffers stage before publishing; on failure neither can leak.
  function uploadPack2Chunk({vertices,indices,indexRanges,packedOpaque:packed,roofInstances,indexedRoofSelectors,styledOpaque:styled,brickRoof:brickPacket,manualVertices=0,manualInstances=0,transparentWitnessSource},water,section=0,key){
    let buffer=null,waterBuffer=null,waterIndexBuffer=null,indexBuffer=null,packedOpaque=null,instancedRoof=null,styledOpaque=null,brickRoof=null;
    // The indexed transparent stream keeps water first and every authored transparent triangle in order.
    const waterVertices=transparentStreamVertices(water),waterIndices=isIndexedTransparentStream(water)?water.indices:null;
    try{
      if(roofInstances||brickPacket)validateUpperSectionGeometry(vertices,water,indices,packed,roofInstances,indexedRoofSelectors,styled,undefined,key,brickPacket);
      if(styled)styledOpaque=uploadIndexedTerrainStyle(gl,styled,styledTerrainForUpload().attributes,traceMeasure);
      else if(section<=0||vertices.length)buffer=uploadChunkBuffer(gl,vertices,traceMeasure);
      if(waterVertices.length)waterBuffer=uploadChunkBuffer(gl,waterVertices,traceMeasure);
      if(waterIndices?.length)waterIndexBuffer=uploadChunkIndexBuffer(gl,waterIndices,traceMeasure);
      if(!styled&&indices?.length)indexBuffer=uploadChunkIndexBuffer(gl,indices,traceMeasure);
      if(packed){
        packedOpaque=uploadPackedOpaqueTerrain(gl,packed,traceMeasure);
        packedOpaque.bounds=veilreachUploadedBounds(packed.vertices,8);
      }
      if(roofInstances)instancedRoof=uploadPack3RoofInstances(gl,roofGpuForUpload(),roofInstances,hasSharedGroundStyleIndex(styled)?0:indices.byteLength,traceMeasure,indexedRoofSelectors);
      if(brickPacket)brickRoof=uploadBrickRoof(brickPacket);
      const result={buffer,count:vertices.length/9,indexBuffer,indexCount:indexBuffer?indices.length:0,indexRanges,waterBuffer,waterCount:waterVertices.length/9,
        waterIndexBuffer,waterIndexCount:waterIndices?.length??0,packedOpaque,instancedRoof,styledOpaque,brickRoof,manualVertices,manualInstances,
        visualBounds:section>0||world.base?.upperSourceProfile?veilreachUploadedBounds(styled?.positions??vertices,styled?3:9):null,
        waterVisualBounds:world.base?.upperSourceProfile?veilreachUploadedBounds(waterVertices):null};
      if(paintedTerrain&&buffer)paintedTerrain.record(buffer,vertices);
      // Local witness metadata is bound to the exact uploaded stream.
      // No hosted-game work, no change to streaming or material rendering.
      if(transparentWitnessSource&&section>0&&waterBuffer&&manualVertices>0&&waterVertices.length===manualVertices*9){
        result.transparentOnlyUpload=describeTransparentOnlyUpload({key,section,entries:transparentWitnessSource.entries,exactManualVertices:transparentWitnessSource.vertices,vertices:waterVertices,manualVertices,manualInstances,
          opaquePresent:Boolean(vertices.length||styled||packed||roofInstances||brickPacket),indexed:Boolean(waterIndices?.length)});
      }
      if(section>0)rendererFlightCapture?.uploadUpper(terrainGpuChunkBytes(result));
      return result;
    }catch(error){
      if(buffer)gl.deleteBuffer(buffer);
      if(waterBuffer)gl.deleteBuffer(waterBuffer);
      if(waterIndexBuffer)gl.deleteBuffer(waterIndexBuffer);
      if(indexBuffer)gl.deleteBuffer(indexBuffer);
      if(packedOpaque){
        gl.deleteBuffer(packedOpaque.buffer);
        gl.deleteBuffer(packedOpaque.index);
      }
      if(instancedRoof)deletePack3RoofInstances(gl,instancedRoof);
      if(styledOpaque)deleteIndexedTerrainStyle(gl,styledOpaque);
      if(brickRoof)deleteExactBrickRoof(gl,brickRoof);
      throw error;
    }
  }
  let editMeshBatches=0;
  let lastEditMeshKeys=[];
  function manual14AtChunk(cx,cz,section,beforeUpperOpaque){
    const key=runtimeMeshKey(cx,cz,section);
    if(section>0&&!manual14.layer.upperOccupied(key))return {opaque:new Float32Array(),transparent:new Float32Array(),vertices:0,instances:0};
    if(manual14MeshCache.has(key))return manual14MeshCache.get(key);
    const meshes=meshManual14Chunk(manual14.layer,cx,cz,section,{beforeUpperOpaque});
    if(section<=0){
      if(manual14MeshCache.size>=30)manual14MeshCache.delete(manual14MeshCache.keys().next().value);
      manual14MeshCache.set(key,meshes);
    }
    return meshes;
  }
  function finishPlayableMesh(original,cx,cz,section,upperPack5Override){
    const key=runtimeMeshKey(cx,cz,section);
    const fittings=manual14AtChunk(cx,cz,section,count=>{
      if(!pack3.runtime.chunkNeedsIndex(cx,cz,section))original=prepareOwnedUpperSource(original,count,{allowExpandedCpuScratch:section>0});
    });
    const upper=section>0?(upperPack5Override??world.pack5Layer?.upperSection?.(key)):null;
    return {...composeTerrainMesh(original,pack3.runtime,fittings.opaque,upper?.dense??null,cx,cz,section,fittings.packedOpaque,fittings.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:fittings.indexedTransparent??fittings.transparent}),
      brickRoof:upper?.brickRoof,packedOpaque:fittings.packedOpaque,indexedManual14:Boolean(fittings.indexedOpaque),
      manualVertices:fittings.vertices,manualInstances:fittings.instances,
      // Capture the authored identities and exact unindexed alpha stream at mesh construction, not from a later mutable layer.
      ...(loopback&&alphaPreview&&globalThis[prestigeQualificationMarker]&&section>0&&fittings.instances&&fittings.transparent.length&&!fittings.opaque.length&&!fittings.packedOpaque&&!fittings.indexedOpaque&&!fittings.indexedTransparent?{transparentWitnessSource:{entries:manual14.layer.entriesInSection(cx,cz,section).map(e=>({at:[...e.at],numericId:e.numericId,asset:e.asset,sourcePack:e.sourcePack,orientation:e.orientation,variant:e.variant})),vertices:fittings.transparent}}:{})};
  }
  function meshPlayableChunk(cx,cz,section,upperPack5Override=null,readBlock){
    const key=runtimeMeshKey(cx,cz,section);
    if(section>0&&!upperOccupancy(world,key)&&!upperPack5Override?.dense?.length&&!upperPack5Override?.brickRoof)return {vertices:new Float32Array()};
    const original=section>=0?meshChunk(world,cx,cz,section,readBlock):
      meshDepthSection(world,cx,cz,section,readBlock,world.base?.aetherwildsGatewayMaterial);
    return finishPlayableMesh(original,cx,cz,section,upperPack5Override);
  }
  function* prepareNearbyIslandMesh(cx,cz,section){
    const original=yield*prepareChunkMesh(world,cx,cz,section);
    const mesh=finishPlayableMesh(original,cx,cz,section);
    if(mesh.styledOpaque)throw Error('Nearby terrain requires an ordinary vertex stream');
    return {...mesh,water:meshPlayableWater(cx,cz,section,mesh,false)};
  }
  function meshPlayableWater(cx,cz,section,mesh,allowReviewedOwner=true){
    const natural=pack2WaterSectionVertices(world,cx,cz,section);
    const fittings=mesh?.packedOpaque||mesh?.indexedManual14?null:manual14AtChunk(cx,cz,section);
    const water=!fittings?natural:fittings.indexedTransparent?composeIndexedTransparentStream(natural,fittings.indexedTransparent):
      combineTerrainVertices(natural,fittings.transparent);
    const key=allowReviewedOwner&&section>0&&runtimeMeshKey(cx,cz,section);
    const grant=key&&reviewedUpperOwnerGrants.get(world)?.get(key);
    return grant
      ?markReviewedUpperDraw(grant,key,mesh.vertices,mesh.indices,water):water;
  }
  // Synchronous real renderer owner: retain all old loaded entries until
  // the complete upload batch is ready. No awaits, save writes or callbacks
  // between final validation and map publication. Context loss invalidates
  // the batch rather than publishing dead handles.
  function publishEditedChunkBatch(batch){return traceMeasure?traceMeasure('gpuBatchPublish',()=>publishEditedChunkBatchOriginal(batch)):publishEditedChunkBatchOriginal(batch);}
  function publishEditedChunkBatchOriginal(batch){
    if(gl.isContextLost())throw Error('Graphics context lost before edit mesh staging');
    if(wholePreview)throw Error('Visual-only preview cannot mutate mesh through replacement path');
    clearInstitutionOverlay();
    const admission=admitUpperGpuBatch(chunks,batch,effectiveUpperOwnerCapacity(),{sourceAuthored:key=>upperOccupancy(world,key,{natural:false})});
    nearbyIslandTerrain.fit(admission.bytes);
    const owner=world;
    const originals=batch.map(item=>chunks.get(item.key));
    if(originals.some(item=>!item))throw Error('Edited chunk no longer resident');
    const ready=[];
    try{
      for(const item of batch){
        if(gl.isContextLost())throw Error('Graphics context lost during edit mesh staging');
        ready.push({...item,...uploadPack2Chunk(item,item.water,item.section,item.key)});
      }
      if(gl.isContextLost()||world!==owner||
         batch.some((item,i)=>chunks.get(item.key)!==originals[i]))
        throw Error('Edited mesh owner changed before publication');
    }catch(error){
      if(!gl.isContextLost())for(const item of ready)deleteChunkBuffers(item);
      throw error;
    }
    for(const item of ready)chunks.set(item.key,{x:item.cx,z:item.cz,section:item.section,
      buffer:item.buffer,count:item.count,indexBuffer:item.indexBuffer,indexCount:item.indexCount,indexRanges:item.indexRanges,
      packedOpaque:item.packedOpaque,instancedRoof:item.instancedRoof,styledOpaque:item.styledOpaque,brickRoof:item.brickRoof,manualVertices:item.manualVertices,manualInstances:item.manualInstances,
      waterBuffer:item.waterBuffer,waterCount:item.waterCount,waterIndexBuffer:item.waterIndexBuffer,waterIndexCount:item.waterIndexCount,
      visualBounds:item.visualBounds,waterVisualBounds:item.waterVisualBounds,transparentOnlyUpload:item.transparentOnlyUpload});
    // All replacements are visible before any old handle is retired.
    if(!gl.isContextLost())for(const old of originals)deleteChunkBuffers(old);
    return ready;
  }
  function refreshEditedMeshes(x,z,y=0,affectedCells=null){return traceMeasure?traceMeasure('editMeshTransaction',()=>refreshEditedMeshesOriginal(x,z,y,affectedCells)):refreshEditedMeshesOriginal(x,z,y,affectedCells);}
  function refreshEditedMeshesOriginal(x,z,y=0,affectedCells=null){
    nearbyIslandTerrain.reserveStaging(UPPER_STAGE_BYTES);
    // Rebuild every LOADED neighboring horizontal chunk AND adjacent vertical
    // sections at Y-seams. All buffers stage before any published replacement.
    const staged=createUpperBatchBuilder(key=>chunks.has(key));
    // Original surface-mesh three-block RGB cue can cross an adjacent chunk
    // before the edited source reaches the one-voxel physics seam. Preserve
    // existing depth/geometry refresh for all legacy or non-surface edits.
    const seen=new Set();
    const cells=affectedCells??[[x,y,z]];
    const readBlock=cells.length===1&&cells[0][1]<0?
      createSharedMeshBlockReader(world,GALLERY_CONSTRUCTION_LIMITS.originalNaturalReads):undefined;
    for(const [px,py,pz] of cells)
      for(const section of runtimeEditSections(py))
      for(const {cx,cz} of desertSeamEditAffectedChunks(world,px,pz,py)){
        const key=runtimeMeshKey(cx,cz,section);
        if(seen.has(key)||section<=0&&!chunks.has(key))continue;
        seen.add(key);
        const mesh=traceMeasure?
          traceMeasure('cpuOpaqueMesh',()=>meshPlayableChunk(cx,cz,section,null,readBlock)):
          meshPlayableChunk(cx,cz,section,null,readBlock);
        const water=traceMeasure?traceMeasure('cpuWaterMesh',()=>meshPlayableWater(cx,cz,section,mesh)):
          meshPlayableWater(cx,cz,section,mesh);
        staged.add({key,cx,cz,section,...mesh,water});
      }
    const ready=publishEditedChunkBatch(staged.finish());
    nearbyIslandTerrain.invalidate(seen);
    editMeshBatches++;
    lastEditMeshKeys=ready.map(item=>item.key);
    if(caveSession||combinedWorld())caveFarGpu.invalidate();
    // Unloaded deep sections always use the current saved world.get on arrival.
  }
  function rebuildUpperPack5(next,affected){
    nearbyIslandTerrain.reserveStaging(UPPER_STAGE_BYTES);
    const staged=createUpperBatchBuilder(key=>chunks.has(key));
    for(const key of affected){
      const [cx,cz,s]=key.slice(4).split(',').map(Number),section=s+1;
      const mesh=meshPlayableChunk(cx,cz,section,next.section(key)??{});
      const water=meshPlayableWater(cx,cz,section,mesh);
      staged.add({key,cx,cz,section,...mesh,water});
    }
    publishEditedChunkBatch(staged.finish());
    nearbyIslandTerrain.invalidate(affected);
  }
  function refreshPhysicalChunk(x,z,y){
    nearbyIslandTerrain.reserveStaging(UPPER_STAGE_BYTES);
    const section=runtimeSectionForY(y);
    if(section===null)throw Error('Physical Pack 3 block is outside loaded depth');
    const cx=chunkCoord(x),cz=chunkCoord(z),key=runtimeMeshKey(cx,cz,section);
    if(!chunks.has(key)&&section<=0)return;
    const mesh=meshPlayableChunk(cx,cz,section);
    const water=meshPlayableWater(cx,cz,section,mesh);
    if(section>0||mesh.roofInstances)validateUpperSectionGeometry(mesh.vertices,water,mesh.indices,mesh.packedOpaque,mesh.roofInstances,mesh.indexedRoofSelectors,mesh.styledOpaque,undefined,key,mesh.brickRoof);
    if(!chunks.has(key)){nearbyIslandTerrain.invalidate([key]);return;}
    publishEditedChunkBatch([{key,cx,cz,section,...mesh,water}]);
    nearbyIslandTerrain.invalidate([key]);
    editMeshBatches++;
    lastEditMeshKeys=[key];
  }
  function refreshManual14Cells(cells){
    nearbyIslandTerrain.reserveStaging(UPPER_STAGE_BYTES);
    if(!Array.isArray(cells)||cells.some(c=>!Array.isArray(c)||c.length!==3))
      throw Error('Invalid mounted construction update batch');
    // Stage all affected loaded sections first; partial GPU uploads are
    // deleted before publication, and the saved layer rolls back if staging
    // fails. Unloaded sections reconstruct from their verified seed sidecar.
    manual14MeshCache.clear();
    const unique=new Map();
    for(const [x,y,z] of cells){
      const section=runtimeSectionForY(y);
      if(section===null)throw Error('Manual shaped piece outside playable depth');
      const cx=chunkCoord(x),cz=chunkCoord(z),key=runtimeMeshKey(cx,cz,section);
      if(section>0||chunks.has(key))unique.set(key,{key,cx,cz,section});
    }
    const staged=createUpperBatchBuilder(key=>chunks.has(key));
    for(const item of unique.values()){
      const mesh=meshPlayableChunk(item.cx,item.cz,item.section);
      staged.add({...item,...mesh,water:meshPlayableWater(item.cx,item.cz,item.section,mesh)});
    }
    const ready=publishEditedChunkBatch(staged.finish());
    nearbyIslandTerrain.invalidate(unique.keys());
    if(ready.length){
      editMeshBatches++;
      lastEditMeshKeys=ready.map(x=>x.key);
    }
  }
  // Session-only history uses the original checked sidecar transaction owners.
  // Never replay a raw save snapshot or a natural multi-cell terrain removal.
  function clearCreativeHistory(){
    creativeHistory.reset(g2Token());creativeInventory?.syncHistory();
  }
  function creativeOwnerState(owner,cell){
    const manual=manual14.layer.get(cell),roof=pack3.getAt(...cell);
    if(owner==='voxel'){
      if(manual||roof||pack5Builder?.layer.cell(cell))return {foreign:true};
      const id=world.get(...cell),overlay=world.pack2Cells?.get(cell.join(','))??null;
      if(world.getPack2State?.(...cell)&&!overlay)return {foreign:true}; // natural water
      return {id,rotation:world.rotationAt?.(...cell)??0,pack2:overlay?{...overlay}:null};
    }
    if(owner==='pack5'){
      const row=pack5Builder?.layer.cell(cell);
      if(!pack5Builder||manual||roof||world.get(...cell)!==BLOCK.AIR||row&&row.anchor.join(',')!==cell.join(','))return {foreign:true};
      return row?{symbolicId:row.symbolicId,anchor:[...row.anchor],rotation:row.rotation,variant:row.variant??null}:null;
    }
    if(world.get(...cell)!==BLOCK.AIR||pack5Builder?.layer.cell(cell)||
       (owner==='pack3'&&manual)||(owner==='manual14'&&roof))return {foreign:true};
    if(owner==='pack3')return roof?{id:roof.id,orientation:roof.yaw}:null;
    if(owner==='manual14')return manual?{asset:manual.asset,numericId:manual.numericId,at:[...manual.at],
      orientation:manual.orientation,...(manual.variant!==null?{variant:manual.variant}:{}),
      ...(manual.supportAt?{supportAt:[...manual.supportAt]}:{})}:null;
    throw Error('Unknown Creative history owner');
  }
  // Explicitly admitted original source owners only. The audited M2/M7/P2/
  // Snow setter is single-cell; historical xeric and V8 cascades have their
  // separate full-footprint admission. Never admit experimental profiles.
  const historicalXericWorld=()=>world.base?.constructor===FourRegionWorld&&world.base.hasHistoricalXericCascade()===true;
  // Historical explicit cave profiles have their own journaled save owner.
  // Admit only the original selected wrapper and inherited single-cell setter.
  // Combined normal worlds continue through their existing admission below.
  const safeCaveHistoryWorld=()=>!!caveSession&&caveSession.world===world&&
    caveSession.runtime?.world===world&&caveSession.profile==='mythwrought-new-caves-v1'&&
    caveSession.runtime.profile===caveSession.profile&&typeof caveOps?.saveExplicitCaveWorld==='function'&&
    world.constructor===Pack2LiveWorld&&world.base?.set===VoxelWorld.prototype.set&&
    world.pack2Cells?.size===0;
  const safeCaveHistoryState=s=>!!s&&!s.foreign&&!s.pack2&&s.rotation===0&&
    Number.isInteger(s.id)&&s.id>=0&&s.id<=8;
  const safeCreativeVoxelWorld=()=>caveSession?safeCaveHistoryWorld():(world.base?.constructor===VoxelWorld||
    world.base?.constructor===FourRegionWorld&&!world.base.experimentalEnchantedTrees&&
    (isVeilreachGenerator(world.base.generationProfile?.generator)||
      [M2_FOUR_REGION_GENERATOR,M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR,M8_MOUNTAIN_GENERATOR]
      .includes(world.base.generationProfile?.generator)||historicalXericWorld()));
  // The released Veilreach source owns natural upper support footprints.
  // Share the exact physical support query with the normal history checks.
  const creativeSupportCells=cell=>[
    ...((cell[1]>WORLD_MAX_Y?world.base?.upperSupportedCells?.(...cell):
      world.base?.mountainV8SupportedTreeCells?.(...cell))??[]),
    ...(world.base?.historicalXericSupportedCells?.(...cell)??[])];
  function recordCreativeOwner(owner,cell,before){
    if(!g2CreativeEnabled)return;
    try{
      const after=creativeOwnerState(owner,cell);
      if(caveSession&&(!safeCaveHistoryWorld()||owner!=='voxel'||
        !safeCaveHistoryState(before)||!safeCaveHistoryState(after)))throw Error('Unsupported historical cave owner');
      if(before?.foreign||after?.foreign)throw Error('Foreign owner');
      creativeHistory.record({worldToken:g2Token(),owner,target:cell,before,after});
    }catch(_){creativeHistory.reset(g2Token());}
    creativeInventory?.syncHistory();
  }
  function replayCreativeOwner(direction){
    if(!g2CreativeEnabled||g2Active()||!help.hidden||exploration.isOpen()||
       document.hidden||graphicsLost||storageReadOnly||caveSession&&!safeCaveHistoryWorld())return;
    const editBlocker=pendingConstructionEdit();
    if(editBlocker){message(editBlocker);return;}
    const adapter={worldToken:g2Token(),read:entry=>entry.owner==='voxel-batch'?
        entry.target.map(c=>creativeOwnerState('voxel',c)):creativeOwnerState(entry.owner,entry.target),
      apply:(entry,desired,expected)=>{
        if(caveSession&&(entry.owner!=='voxel'||!safeCaveHistoryWorld()||
           !safeCaveHistoryState(desired)||!safeCaveHistoryState(expected)))return false;
        if(entry.owner==='voxel-batch'){
          if(!safeCreativeVoxelWorld()||!historicalXericWorld()&&!usesMountainV8Terrain(world.base?.generationProfile?.generator))return false;
          const cells=entry.target,keys=new Set(cells.map(c=>c.join(',')));
          return replayCreativeVoxelBatch({cells,desired,expected,
            read:c=>creativeOwnerState('voxel',c),
            allowed:(c,d,e)=>{
              const section=runtimeSectionForY(c[1]);
              if(section===null||!chunks.has(runtimeMeshKey(chunkCoord(c[0]),chunkCoord(c[2]),section))||
                 !d||!e||d.foreign||e.foreign||d.pack2||e.pack2||
                 manual14.supportsLegacyCell(c)||pack5Builder?.supportsLegacyCell(c))return false;
              if(d.id!==BLOCK.AIR&&(intersectsPlayerBlock(player,c,d.id,d.rotation,null)||
                 hasLiveScenery()&&stagedScene()?.bodyIntersects([...c,...c.map(n=>n+1)])))return false;
              if(d.id===BLOCK.AIR&&creativeSupportCells(c).some(p=>!keys.has(p.join(','))))return false;
              return true;
            },
            write:(c,d)=>world.set(...c,d.id,d.rotation),
            rebuild:cs=>refreshEditedMeshes(cs[0][0],cs[0][2],cs[0][1],cs),
            save:()=>{changed=true;return save();},
            protect:()=>{storageReadOnly=true;}
          });
        }
        const cell=entry.target;
        const section=runtimeSectionForY(cell[1]);
        if(section===null||!chunks.has(runtimeMeshKey(chunkCoord(cell[0]),chunkCoord(cell[2]),section)))return false;
        if(desired===null&&(manual14.supportsLegacyCell(cell)||pack5Builder?.supportsLegacyCell(cell)))return false;
        if(desired!==null&&hasLiveScenery()&&stagedScene()?.bodyIntersects([...cell,...cell.map(n=>n+1)]))return false;
        if(entry.owner==='voxel'){
          if(!safeCreativeVoxelWorld()||desired?.foreign||expected?.foreign)return false;
          if(manual14.supportsLegacyCell(cell)||pack5Builder?.supportsLegacyCell(cell))return false;
          if(desired.id!==BLOCK.AIR&&intersectsPlayerBlock(player,cell,desired.id,desired.rotation,desired.pack2))return false;
          if(desired.id===BLOCK.AIR&&creativeSupportCells(cell).length)return false;
          const write=state=>{
            if(state.pack2){
              if(world.pack2Cells?.has(cell.join(',')))return world.updatePack2State(...cell,state.pack2);
              return world.placePack2(...cell,state.id,state.pack2);
            }
            return world.set(...cell,state.id,state.rotation);
          };
          if(!write(desired))return false;
          try{refreshEditedMeshes(cell[0],cell[2],cell[1]);}
          catch(error){if(!write(expected))storageReadOnly=true;return false;}
          changed=true;
          // save() verifies original base and Pack2 readers. A partial durable
          // failure is not a verified undo; protect the session, do not erase bytes.
          if(!save()){storageReadOnly=true;return false;}
          return true;
        }
        if(entry.owner==='pack5'){
          if(!pack5Builder||!pack5Gpu)return false;
          const result=pack5Builder.replayCreative(cell,desired,expected,player);
          if(result.ok)pack5Gpu.refresh(eye());
          return result.ok===true;
        }
        if(entry.owner==='pack3'){
          return pack3.mutate({mode:desired?'place':'mine',cell,id:desired?.id??null,
            orientation:desired?.orientation??0,player,rebuild:refreshPhysicalChunk}).ok===true;
        }
        if(entry.owner==='manual14'){
          return (desired?manual14.placeMany([desired],{playerBody:[player.x-.28,player.feet,player.z-.28,
            player.x+.28,player.feet+1.78,player.z+.28]}):manual14.remove(cell)).ok===true;
        }
        return false;
      }};
    const result=creativeHistory[direction](adapter);
    creativeInventory?.syncHistory();
    message(result.ok?(direction==='undo'?'Undid':'Redid')+' physical construction · verified save':result.reason);
  }
  function edit(mode){return miningTrace?miningTrace.action(mode,traceContext(),()=>editOriginal(mode)):editOriginal(mode);}
  function temporalEdit(mode){
    if(temporalReset||temporalSlot.inputBlocked)return;
    if(mode==='mine'&&mobRenderer&&!mobRuntimeError&&wallrunnerEncounterPerch(world)){
      const session=mobSession,owner=frontierFaunaCombat;
      if(session?.aimedMob(eye(),facing())?.species.id===WALLRUNNER_SPECIES){
        if(!owner){message('Original encounter records are unavailable');return;}
        void owner.strike().then(result=>{
          if(frontierFaunaCombat!==owner||mobSession!==session)return;
          if(!result.ok){message('Original encounter strike refused');return;}
          const hit=result.impact;
          if(!hit)throw Error('Accepted encounter strike requires reconciliation');
          message('Hit '+hit.name+' · '+(hit.downed?'downed':Math.ceil(hit.health)+' health'));
        }).catch(error=>{
          if(frontierFaunaCombat!==owner)return;
          storageReadOnly=true;
          message('Original encounter needs recovery: '+String(error.message||error));
        });
        return;
      }
    }
    if(mode==='mine'&&needlewatchEncounter&&mobRenderer&&!mobRuntimeError&&mobSession){
      const origin=eye(),direction=facing();
      if(mobSession.aimedMob(origin,direction)?.id===needlewatchEncounter.actorId){
        const hit=mobSession.attack(origin,direction);
        if(hit?.pending)message('Swinging '+hit.weapon);
        else if(hit){
          mobSession.save();
          message('Hit '+hit.name+' ? '+(hit.downed?'downed':Math.ceil(hit.health)+' health'));
        }
        return;
      }
    }
    if(mode==='mine'&&frontierHarvest?.start(Math.floor(performance.now()))){
      message('Gathering original resource…');
      return;
    }
    const target=inspectBlockTarget(world,eye(),facing(),selected,player,selectedRotation);
    if(mode==='mine'&&(target.block===GLEAMSTEP_RUSH_ID||veilreachPlant(target.block)?.harvest||
      target.hit&&frontierNativeMaterial(world,target.hit)?.block===target.block)){
      message('Original gathering source could not be reached');return;
    }
    void temporalSlot.editVoxel({eye:eye(),direction:facing(),mode,selected,player,rotation:selectedRotation}).then(result=>{
      if(!result.ok){message(result.reason);return;}
      worldEditSound?.playPersistedEdit(result,[player.x,player.feet,player.z]);
      worldEditParticles?.persistedEdit(world,result);
      message((mode==='place'?'Placed ':'Removed ')+(BLOCK_NAMES[result.block]||'block')+' · lifetime saved');
    }).catch(error=>{
      storageReadOnly=true;
      message('Lifetime edit recovery needed: '+String(error.message||error));
    });
  }
  function editOriginal(mode){
    // No world mutation behind settings, during app suspension, or on lost WebGL.
    if(!help.hidden||exploration.isOpen()||document.hidden||graphicsLost||g2Active())return;
    if(storageReadOnly){message('Protected world is read-only; edit refused');return;}
    if(temporalSlot){temporalEdit(mode);return;}
    if(crossingBusy)return;
    if(world.forgottenDepthsSource){
      const discovery=mode==='place'?dungeonDiscovery:null;
      const interaction=discovery?.keyInteraction();
      if(interaction){
        void discovery.useKeyInteraction(interaction).then(accepted=>{
          if(dungeonDiscovery!==discovery)return;
          if(interaction.kind==='key')message(accepted?'Dungeon key taken':'Dungeon key was not taken');
          else message(accepted?'Stair hatch opened':interaction.hasKey?
            'Stair hatch was not opened':'Take this floor’s dungeon key to unlock the stair hatch');
        }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
        return;
      }
      const puzzle=discovery?.puzzleInteraction();
      if(puzzle){
        void discovery.usePuzzleInteraction(puzzle).then(accepted=>{
          if(dungeonDiscovery!==discovery)return;
          message(accepted?(discovery.read().dungeon.solvedPuzzles.includes(puzzle.spec.id)?
            'Dungeon puzzle solved':'Dungeon station activated'):'Dungeon station did not change');
        }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
        return;
      }
      const secret=discovery?.secretInteraction();
      if(secret){
        void discovery.revealConcealedGate(secret).then(opened=>{
          if(dungeonDiscovery===discovery)message(opened?'Concealed stone door opened':secret.locked?
            'Solve the room’s puzzle to reveal this passage':'Concealed door was not opened');
        }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
        return;
      }
      if(discovery?.ambushInteraction()){
        discovery.inspectAmbush();
        return;
      }
      const cofferAim=readDungeonAim();
      if(discovery?.mimicCofferInteraction(cofferAim)){
        discovery.inspectMimicCoffer(cofferAim);
        return;
      }
      const reward=discovery?.rewardInteraction();
      if(reward){
        void discovery.takeReward(reward).then(taken=>{
          if(dungeonDiscovery!==discovery)return;
          if(taken)updateDungeonInventory(discovery);
          message(taken?'Dungeon reward taken':'Dungeon reward could not be taken');
        }).catch(()=>{if(dungeonDiscovery===discovery)message('Forgotten Depths records are unavailable');});
        return;
      }
      const cell=mode==='place'?raycast(world,eye(),facing(),6)?.adjacent:null;
      if(cell&&world.ownsForgottenDepthsCell(...cell)){
        message('Forgotten Depths source stone preserved');return;
      }
    }
    if(nativeDimension){
      if(mode==='mine')void relicRuntime?.nativeMine();
      if(mode==='place')void relicRuntime?.nativePlant();
      return;
    }
    syncRelicRuntime();
    if(relicRuntime&&(relicRuntime.busy||!relicRuntime.verifyWriter()))return;
    if(relicRuntime?.needsRecovery){
      void relicRuntime.recoverHarvest();
      return;
    }
    if(mode==='mine'&&fishingEquipped){
      fishingReview=null;
      presentPrivateFishing(privateFishing.action(Math.floor(performance.now())));
      return;
    }
    if(mode==='place'&&creativeSpawnSpecies){
      const species=getSpecies(creativeSpawnSpecies),target=raycast(world,eye(),facing(),6);
      if(!g2CreativeEnabled||!species||!target?.adjacent||!mobSession||!mobRenderer||mobRuntimeError){
        message('Creature egg requires a clear, loaded physical target');return;
      }
      const [x,y,z]=target.adjacent;
      const result=mobSession.spawnCreative(species.id,[x+.5,y,z+.5]);
      if(!result.ok){message('Cannot summon '+species.displayName+': '+result.reason);return;}
      clearCreativeHistory();message('Summoned '+species.displayName+' · verified creature roster saved');return;
    }
    if(mode==='mine'&&mobRenderer&&!mobRuntimeError){
      const origin=eye(),direction=facing();
      if(committedMobRoster!==undefined){
        const target=mobSession?.aimedMob(origin,direction);
        if(target){void commitStarterHit(target,origin,direction);return;}
      }
      const hit=mobSession?.attack(origin,direction);
      if(hit?.pending){message('Swinging '+hit.weapon);return;}
      if(hit){mobSession.save();message('Hit '+hit.name+' · '+
        (hit.downed?'downed':Math.ceil(hit.health)+' health'));return;}
    }
    if(mode==='mine'&&world.forgottenDepthsSource){
      const cell=raycast(world,eye(),facing(),6)?.hit;
      if(cell&&world.ownsForgottenDepthsCell(...cell)){
        message('Forgotten Depths source stone preserved');return;
      }
    }
    // The cave profile stores ordinary schema-1 cube edits ONLY. Reject any
    // shaped/Pack2 placement BEFORE it can write a separate construction
    // sidecar that the cave save would not persist. Normal worlds unchanged.
    if(caveSession&&(pack5Mode||(mode==='place'&&(
      manual14Ids.has(selected)||isPack3BlockId(selected)||isPack2LiveId(selected))))){
      message('CAVE WORLD: basic voxel blocks only. Shaped Pack 1–5 construction is disabled to protect separate saves.');
      return;
    }
    const editBlocker=pendingConstructionEdit();
    if(editBlocker){message(editBlocker);return;}
    if(pack5Mode&&pack5Builder){
      if(storageReadOnly){message('Protected world read-only; Pack 5 edit blocked');return;}
      const focus=g2CreativeEnabled?pack5Builder.inspect(eye(),facing()):null;
      const historyCell=mode==='place'?focus?.adjacent:focus?.shape?.anchor;
      const historyBefore=historyCell?creativeOwnerState('pack5',historyCell):null;
      const result=mode==='place'?
        pack5Builder.placeFacing(eye(),facing(),
          document.getElementById('pack5Family').value,
          Number(document.getElementById('pack5Rotation').value),
          document.getElementById('pack5Variant').value,player):
        pack5Builder.removeFacing(eye(),facing());
      if(result.ok){
        if(historyCell)recordCreativeOwner('pack5',historyCell,historyBefore);
        else clearCreativeHistory();
        pack5Gpu?.refresh(eye());
        message(mode==='place'?'Pack 5 furnishing placed · separate save verified':
          'Pack 5 furnishing removed · separate save verified');
      }else message(result.reason||'Pack 5 construction rejected');
      return;
    }
    if(mode==='mine'&&hasLiveScenery()&&nonblockWorld===world&&nonblockBuffer){
      const scene=stagedScene();
      const origin=eye(), direction=facing();
      const hit=scene?.pick(origin,direction);
      if(hit){
        if(buttonForageEnabled&&hasButtonMushroomForaging(world)&&hit.sceneId===buttonMushroomScene){
          if(buttonForageWorld===world&&buttonForage?.start(hit,Math.floor(performance.now())))message('Gathering Button Mushroom…');
          return;
        }
        const removed=scene.breakHit(hit,origin,direction);
        if(removed)markMobSourceMutation(world);
        if(removed)clearCreativeHistory();
        if(scene.recovered)message('Staged scenery recovered from backup · removals are read-only');
        else message(removed?'Scenery removed · staged save verified':'Scenery removal could not be saved');
        return;
      }
    }
    const physicalState=inspectBlockTarget(world,eye(),facing(),selected,player,
      isPack3BlockId(selected)?pack3Yaw:selectedRotation);
    const editedGateCell=mode==='mine'?physicalState.hit:physicalState.adjacent;
    const frontierDoors=world.base?.celestialFrontierDungeon?.secretRooms;
    if(editedGateCell&&frontierDoors?.some(room=>room.door.some(cell=>cell.every((value,axis)=>value===editedGateCell[axis])))){
      message('The concealed stone panel can only be opened by the dungeon mechanism.');
      return;
    }
    if(world.base?.celestialFrontierNeedlewalkVault?.protectsCell(editedGateCell)){
      message('The Survey Vault’s concealed stone panel is sealed.');
      return;
    }
    const plant=veilreachPlant(physicalState.block);
    const harvestablePlant=plant?.harvest&&(world.base?.celestialFrontierBotany||world.base?.celestialFrontierLanterncaps);
    const originalMaterial=mode==='mine'&&alphaPreview&&!g2CreativeEnabled&&physicalState.hit&&
      !world.edits?.has(worldKey(...physicalState.hit))?frontierNativeMaterial(world,physicalState.hit):null;
    const material=originalMaterial?.block===physicalState.block?originalMaterial:null;
    const gatherName=physicalState.block===GLEAMSTEP_RUSH_ID?'Gleamstep rush':harvestablePlant?plant.name:material?.item.name;
    if(mode==='mine'&&gatherName&&alphaPreview&&!g2CreativeEnabled){
      if(material?.tool&&frontierEquippedTool!==material.tool){
        message('Equip the Bound Wedge to extract '+gatherName);
        return;
      }
      const collecting=frontierHarvest?.start(Math.floor(performance.now()));
      message(collecting?'Gathering '+gatherName+'…':'Stand within reach of an uncut '+gatherName);
      return;
    }
    if(relicRuntime?.protects(mode==='mine'?physicalState.hit:physicalState.adjacent)){
      message('The paired Lightning Rod needs its footing and clear space.');
      return;
    }
    if(mode==='place'&&hasLiveScenery()&&physicalState.adjacent){
      const cell=physicalState.adjacent;
      if(stagedScene()?.bodyIntersects([...cell,...cell.map(n=>n+1)])){
        message('Building space occupied by scenery');
        return;
      }
    }
    const existingPack3=physicalState.hit?pack3.getAt(...physicalState.hit):null;
    const existingManual14=physicalState.hit?manual14.layer.get(physicalState.hit):null;
    if((mode==='place'&&manual14Ids.has(selected))||(mode==='mine'&&existingManual14)){
      const historyCell=mode==='place'?physicalState.adjacent:physicalState.hit;
      const historyBefore=g2CreativeEnabled&&historyCell?creativeOwnerState('manual14',historyCell):null;
      let result;
      if(storageReadOnly)result={ok:false,reason:'Protected world read-only'};
      else if(manual14.blocked)result={ok:false,reason:manual14.blocked};
      else if(!physicalState.hit)result={ok:false,reason:physicalState.reason};
      else if(mode==='place'&&!physicalState.canPlace)result={ok:false,reason:physicalState.reason};
      else if(mode==='mine'&&!physicalState.canMine)result={ok:false,reason:'Cannot remove here'};
      else if(mode==='mine'&&manual14.supportsLegacyCell(physicalState.hit))
        result={ok:false,reason:'Remove attached pieces before removing their support'};
      else if(mode==='mine')result=manual14.remove(physicalState.hit);
      else {
        const asset=manual14ById.get(selected);
        const state=resolveManualFivePackAsset(asset.symbol,{
          numericId:selected,orientation:manual14Yaw,
          variant:asset.pack===1?manual14Variant:null
        });
        const placement={asset:asset.symbol,numericId:selected,
          at:physicalState.adjacent,orientation:manual14Yaw,
          ...(asset.pack===1?{variant:manual14Variant}:{})};
        if(state.supportPolicy==='vertical-face')placement.supportAt=physicalState.hit;
        result=manual14.placeMany([placement],{
          playerBody:[player.x-.28,player.feet,player.z-.28,
            player.x+.28,player.feet+1.78,player.z+.28]});
      }
      if(!result.ok){message(result.reason);return;}
      recordCreativeOwner('manual14',historyCell,historyBefore);
      message((mode==='mine'?'Removed ':'Placed ')+
        (BLOCK_NAMES[existingManual14?.numericId??selected]||'shaped block')+
        ' · physical save readback verified');
      const stat=document.getElementById('manual14Status');
      if(stat)stat.textContent=manual14.layer.size()+' physical blocks · verified separate save';
      return;
    }
    if(mode==='mine'&&physicalState.hit&&manual14.supportsLegacyCell(physicalState.hit)){
      message('This cell supports mounted Pack 1/4 objects. Remove attachments first.');return;
    }
    if((mode==='place'&&isPack3BlockId(selected))||(mode==='mine'&&existingPack3)){
      const historyCell=mode==='place'?physicalState.adjacent:physicalState.hit;
      const historyBefore=g2CreativeEnabled&&historyCell?creativeOwnerState('pack3',historyCell):null;
      let result;
      if(storageReadOnly)result={ok:false,reason:'Protected world read-only'};
      else if(!physicalState.hit)result={ok:false,reason:physicalState.reason};
      else if(mode==='place'&&!physicalState.canPlace)result={ok:false,reason:physicalState.reason};
      else if(mode==='mine'&&!physicalState.canMine)result={ok:false,reason:'Cannot mine here'};
      else result=pack3.mutate({mode,
        cell:mode==='place'?physicalState.adjacent:physicalState.hit,
        id:selected,orientation:pack3Yaw,player,rebuild:refreshPhysicalChunk});
      editFeedback=recordWorldEditFeedback(editFeedback,result,performance.now(),
        mode==='place'?physicalState:null);
      if(!result.ok){message(result.reason);return;}
      recordCreativeOwner('pack3',historyCell,historyBefore);
      message((mode==='mine'?'Removed ':'Placed ')+
        (BLOCK_NAMES[result.block]||'Pack 3 shaped block')+' · separate save verified');
      return;
    }
    if(pack5Builder){
      const target=inspectBlockTarget(world,eye(),facing(),selected,player);
      const shape=pack5Builder.layer.raycast(eye(),facing(),6);
      if(shape&&(!target.hit||shape.distance<target.distance-1e-6)){
        message('Shaped furnishing ahead; use Pack 5 mode to edit it');return;
      }
      if(mode==='mine'&&target.hit&&pack5Builder.supportsLegacyCell(target.hit)){
        message('This block supports Pack 5 furniture. Remove furniture first.');return;
      }
      // Opening or closing a leaf that already stands here needs no free space beside it, so a brick jamb must not block the tap.
      const movesLeaf=mode==='place'&&target.hit&&pack2IsHinged(selected)&&world.getPack2State?.(...target.hit)?.id===selected;
      if(mode==='place'&&!movesLeaf&&target.adjacent&&pack5Builder.layer.cell(target.adjacent)){
        message('Building space occupied by Pack 5 furniture');return;
      }
    }
    // Contextual hinged interaction uses the existing PLACE thumb button.
    // Selecting a matching gate, door or hatch makes the action intuitive
    // without crowding the iPhone two-thumb control rails.
    if(mode==='place'&&pack2IsHinged(selected)){
      const targeted=raycast(world,eye(),facing(),6)?.hit;
      const existing=targeted?world.getPack2State?.(...targeted):null;
      const lease=villagePlayLease;
      const wallGates=lease?.wallGates?.owns(targeted)?lease.wallGates:ordinaryWallGates.find(owner=>owner.owns(targeted));
      if(wallGates){
        if(existing?.id!==selected||g2CreativeEnabled||nativeDimension){
          message('Aim at an original city gate with its matching panel selected in RPG');return;
        }
        const active=world;
        const occupants=[{x:player.x,z:player.z,feet:player.feet,radius:BODY_RADIUS,height:BODY_HEIGHT}];
        for(const mob of mobSession?.engine.all()??[]){
          if(mob.state!=='active'&&mob.state!=='idle')continue;
          const [x,feet,z]=mob.position,{radius,height}=mob.species.body;
          occupants.push({x,feet,z,radius,height});
        }
        const result=wallGates.toggle(targeted,{world:active,storage:localStorage,occupants,
          isCurrent:()=>world===active&&villagePlayLease===lease&&lease?.isCurrent()===true&&!storageReadOnly,
          rebuild:cells=>refreshEditedMeshes(targeted[0],targeted[2],targeted[1],cells)});
        if(result.requiresRecovery)storageReadOnly=true;
        if(!result.ok){message('City gate update refused · '+result.reason);return;}
        clearCreativeHistory();
        message((result.open?'Opened':'Closed')+' city gate · saved');
        return;
      }
      if(existing?.id===selected){
        const next=pack2CycleState(selected,existing,'toggle');
        const readState=(...cell)=>world.getPack2State(...cell);
        const folding=pack2FoldingDoorPair(targeted,existing,readState);
        if(folding&&!folding.ok){message(folding.reason);return;}
        const mate=folding?folding.cells[1]:developmentHost?.readDoorMate?.(targeted,existing,readState);
        const leaves=mate?[targeted,mate]:[targeted];
        const previous=leaves.map(cell=>readState(...cell));
        if(!next.open&&leaves.some(cell=>pack2BodyIntersects(selected,next,cell,
          {x:player.x,z:player.z,feet:player.feet,radius:.28,height:1.78}))){
          message('Cannot close a door or gate through the player');return;
        }
        if(folding&&!next.open){
          for(const mob of mobSession?.engine.all()??[]){
            if(mob.state!=='active'&&mob.state!=='idle')continue;
            const [x,feet,z]=mob.position,{radius,height}=mob.species.body;
            if(leaves.some(cell=>pack2BodyIntersects(selected,next,cell,{x,feet,z,radius,height}))){message('Cannot close a livestock door through an animal');return;}
          }
        }
        try{
          for(const cell of leaves)if(!world.updatePack2State(...cell,next))throw Error('Door leaf is missing');
          refreshEditedMeshes(targeted[0],targeted[2],targeted[1],leaves);
        }
        catch(error){
          leaves.forEach((cell,index)=>world.updatePack2State(...cell,previous[index]));
          message('Gate update failed; original shape retained: '+error.message);return;
        }
        changed=true;const persisted=save();
        if(persisted&&!mate&&g2CreativeEnabled&&safeCreativeVoxelWorld()&&world.pack2Cells?.has(targeted.join(',')))
          recordCreativeOwner('voxel',targeted,{id:existing.id,rotation:0,pack2:{...existing}});
        else clearCreativeHistory();
        message((next.open?'Opened ':'Closed ')+BLOCK_NAMES[selected]+
          (persisted?' · saved':' · save not verified'));
        return;
      }
    }
    const inspection=mode==='place'?inspectBlockTarget(world,eye(),facing(),selected,player,selectedRotation):null;
    const historyCell=mode==='place'?physicalState.adjacent:physicalState.hit;
    const historyBefore=g2CreativeEnabled&&historyCell&&safeCreativeVoxelWorld()?
      creativeOwnerState('voxel',historyCell):null;
    // Capture the actual natural support footprint before the original owner
    // changes it. Only the authoritative returned affectedCells are journaled.
    let batchBefore=null;
    if(historyBefore&&!historyBefore.foreign&&mode==='mine'){
      const support=creativeSupportCells(historyCell);
      if(support.length&&support.length<=511){
        batchBefore=new Map([historyCell,...support].map(c=>[c.join(','),creativeOwnerState('voxel',c)]));
      }
    }
    const apply=()=>applyBlockAction(world,eye(),facing(),mode,selected,player,refreshEditedMeshes,{
      rotation:selectedRotation,
      allowAffectedCell:c=>!manual14.supportsLegacyCell(c)&&!pack5Builder?.supportsLegacyCell(c)
    });
    function commitVoxel(){
      const forestBase=world.base;
      const treeWitness=mode==='mine'&&!g2CreativeEnabled?
        forestBase?.observeFrontierTreeHarvest?.(world,physicalState.hit,Date.now()):null;
      const result=traceMeasure?traceMeasure('applyBlockAction',apply):apply();
      miningTrace?.mark(result.ok?'voxelApplied':'voxelRejected',{block:result.block??null});
      if(result.requiresRecovery){storageReadOnly=true;clearCreativeHistory();}
      editFeedback=recordWorldEditFeedback(editFeedback,result,performance.now(),inspection);
      if(!result.ok){message(result.reason);return;}
      if(treeWitness)forestBase.recordFrontierTreeHarvest(treeWitness);
      changed=true;
      const persisted=save();
      if(persisted){
        worldEditSound?.playPersistedEdit(result,[player.x,player.feet,player.z]);
        worldEditParticles?.persistedEdit(world,result);
      }
      miningTrace?.mark(persisted?'voxelSaved':'voxelSaveFailed',{block:result.block??null,meshOwners:lastEditMeshKeys.slice()});
      // A failed cave write may have a recoverable pending journal. Never
      // append history or continue mutating it until the profile is reopened.
      if(caveSession&&!persisted){storageReadOnly=true;clearCreativeHistory();}
      if(persisted&&historyBefore&&!historyBefore.foreign&&historyCell.join(',')===result.cell.join(',')){
        if(!result.affectedCells?.length)recordCreativeOwner('voxel',historyCell,historyBefore);
        else try{
          const cells=result.affectedCells;
          if(!batchBefore||cells.length>512||new Set(cells.map(c=>c.join(','))).size!==cells.length)throw Error('Untracked batch');
          const before=cells.map(c=>batchBefore.get(c.join(','))),after=cells.map(c=>creativeOwnerState('voxel',c));
          if([...before,...after].some(d=>!d||d.foreign||d.pack2))throw Error('Mixed owner');
          creativeHistory.record({worldToken:g2Token(),owner:'voxel-batch',target:cells,before,after});
          creativeInventory?.syncHistory();
        }catch(_){clearCreativeHistory();}
      }else clearCreativeHistory();
      const label=BLOCK_NAMES[result.block]||'block';
      const action=mode==='mine'?'Removed':'Placed';
      message(action+' '+label+(persisted?' · saved':' · save failed, export backup'));
    }
    if(mode==='mine'&&relicRuntime&&physicalState.hit&&
       isAetherwildsRecipeOre(relicRuntime.site,physicalState.hit,world.base.aetherwildsGatewayMaterial(physicalState.block)?.symbol)){
      void relicRuntime.harvest(physicalState.hit,commitVoxel);
      return;
    }
    commitVoxel();
  }
  let lastStreamingCenter='';
  let wanted=new Set();
  // Local QA only; disabled unless a visual witness requests it.
  let civVisualWitnessEnabled=false,civVisualWitnessFrame=null,normalStockHeightSelection=null;
  let islandRangeProbes=[],islandRangeChanged=false;
  const nearbyIslandTerrain=createVeilreachNearbyTerrain(gl,{
    uploadBrickRoof,uploadInstancedRoof:(instances,indexBytes,indexedRoofSelectors)=>uploadPack3RoofInstances(gl,roofGpuForUpload(),instances,indexBytes,traceMeasure,indexedRoofSelectors)
  });
  let veilreachStreamStats=null;
  const surfaceCandidates=[],surfaceGroundCandidates=[];
  let apertureActive=null;
  const apertureDemand=createSurfaceApertureDemand({raycast:(w,e,d,r)=>raycast(w,e,d,r,{includeNaturalPack2Water:true}),
    regionAt:(x,y,z)=>{const section=runtimeSectionForY(y);if(section!==0&&section!==1)return null;const cx=chunkCoord(x),cz=chunkCoord(z);return {cx,cz,section,key:runtimeMeshKey(cx,cz,section)};},
    profile:w=>isWorldAscensionGenerator(w.base?.generationProfile?.generator),readRevision:createShelterSourceRevision});
  const nearNaturalDemand=createNearNaturalDemand({raycast:(w,e,d,r)=>raycast(w,e,d,r,{includeNaturalPack2Water:true}),
    regionAt:(x,y,z)=>{const section=runtimeSectionForY(y);if(section!==0)return null;const cx=chunkCoord(x),cz=chunkCoord(z);return {cx,cz,section,key:runtimeMeshKey(cx,cz,section)};},
    profile:w=>isWorldAscensionGenerator(w.base?.generationProfile?.generator),readRevision:createShelterSourceRevision,
    naturalAt:(w,at)=>{const key=at.join(','),base=w.base;if(typeof base?.get!=='function'||!w.edits?.has||!w.pack2Cells?.has||w.edits.has(key)||base.edits?.has?.(key)||w.pack2Cells.has(key)||w.pack3Runtime?.get?.(at)||w.manual14Layer?.get?.(at)||w.pack5Layer?.count?.()>0||base.authoredTerrain?.get?.(...at)!==undefined||base.surfaceLandmarkReserved?.(...at)!==false||base.shatteredPeaksDiscoveryReserves?.(...at)===true||base.naturalUnderworldCutAt?.(...at)===true)return null;return base.get(...at);}});
  let surfacePriorityCenter='',surfacePriorityAttempts=new Set();
  function stream(planes,camera){return traceMeasure?traceMeasure('stream',()=>streamOriginal(planes,camera)):streamOriginal(planes,camera);}
  function stopWholePreview(reason=null){
    if(!wholePreview)return;revokeWholeSourcePreview(wholePreview);wholePreview=null;wholePreviewFailure=reason;
    for(const [k,c] of chunks)if(!wholePreviewStock.has(k)){deleteChunkBuffers(c);chunks.delete(k);}
    for(const k of pending.keys())if(!wholePreviewStock.has(k))pending.delete(k);
    wanted=new Set(wholePreviewStock);gpuRetry.keepOnly(wanted);wholePreviewStock.clear();upperOwnerCapacity=UPPER_GPU_OWNERS;lastStreamingCenter='';normalStockHeightSelection=null;
  }
  const previewRows=()=>[...chunks].map(([key,c])=>({key,bytes:terrainGpuChunkBytes(c)}));
  function previewCpuBytes(value,seen=new Set()){if(!value||typeof value!=='object'||seen.has(value))return 0;seen.add(value);if(ArrayBuffer.isView(value))return value.byteLength;if(value instanceof ArrayBuffer)return value.byteLength;return Object.values(value).reduce((n,v)=>n+previewCpuBytes(v,seen),0);}
  function streamOriginal(planes,camera){
    if(wholePreview){try{previewSourceStatus(wholePreview,player,world);if(!player.onGround||graphicsLost||gl.isContextLost()||g2Active())throw Error('Preview observer/graphics invalid');}catch(e){stopWholePreview(e.message);}}
    if(temporal?.invalidated.size){
      for(const [key,chunk] of chunks){
        if(temporal.invalidated.has(name(chunk.x,chunk.z)))
          pending.set(key,[chunk.x,chunk.z,chunk.section]);
      }
      temporal.invalidated.clear();
    }
    const horizontalCenter=name(chunkCoord(player.x),chunkCoord(player.z));
    const nearShaft=player.feet<3&&surfaceOpeningNearby(world,player.x,player.z);
    const visibleSections=sectionWindow(player.feet,nearShaft);
    const baseCenter=visibleSections.length===1&&visibleSections[0]===0?
      horizontalCenter:horizontalCenter+'|'+visibleSections.join(',');
    const active=runtimeSectionForY(player.feet)??0;
    const occupancy=upperOccupancyRevision(world,{natural:player.feet>=16});
    const bodyKeys=new Set((physicalBodyRegions(player)??[]).map(r=>r.key));
    const skySource=world.base?.upperSourceProfile;
    if(veilreachStreamStats?.source!==skySource)
      veilreachStreamStats=skySource?{source:skySource,predicted:0,served:0,swapped:0,bodyWaiting:0,flightWaits:0,
        rangeProbes:0,slowestRangeProbeMs:0}:null;
    const bufferedSky=Boolean(skySource&&player.feet>=32);
    const lookahead=bufferedSky&&g2Active()?veilreachFlightLookahead(g2Flight.prefetch.pending,player):null;
    const caveFocus=visibleSections.length>1&&isWorldAscensionGenerator(world.base?.generationProfile?.generator)?
      '|cave:'+Math.floor(player.x/8)+','+Math.floor(player.z/8)+':'+[...bodyKeys].join(';'):'';
    const center=baseCenter+caveFocus+(player.feet>=16||player.feet>=3&&occupancy!=='0:0:0:0:0:0'?'|height:'+active+':'+Number(player.feet>=16)+':'+occupancy+':'+[...bodyKeys].join(';')+':'+[player.x,player.feet,player.z].map(v=>Math.floor(v/2)).join(','):'')+
      (lookahead?.size?'|flight:'+Array.from(lookahead.keys()).sort().join(';'):'');
    if(center!==surfacePriorityCenter){surfacePriorityCenter=center;surfacePriorityAttempts.clear();}
    const prioritySignature=[surfaceVisiblePrioritySignature(surfaceCandidates,planes,player,wanted,upperOwnerCapacity),surfaceGroundPrioritySignature(world,surfaceGroundCandidates,planes,player,wanted)].filter(Boolean).join(';');
    const priorityKeys=prioritySignature?prioritySignature.split(';'):[];
    const priorityRefresh=priorityKeys.some(key=>!surfacePriorityAttempts.has(key));
    if(priorityRefresh)for(const key of priorityKeys)surfacePriorityAttempts.add(key);
    const apertureRestore=apertureActive&&(!camera||!planes||apertureActive.world!==world||apertureActive.revision()!==apertureActive.rev||!player.onGround||g2Active()||graphicsLost||wholePreview||temporalSlot||Math.hypot(player.vX,player.vZ)>.001||Math.hypot(...camera.eye.map((v,i)=>v-apertureActive.eye[i]))>.35||camera.forward.reduce((sum,v,i)=>sum+v*apertureActive.forward[i],0)<.9968||camera.aspect!==apertureActive.aspect||apertureActive.retired.some(b=>!veilreachOutsideSideFrustum(planes,b)));
    if(center!==lastStreamingCenter||islandRangeChanged||priorityRefresh||apertureRestore){
      if(apertureActive){apertureActive=null;apertureDemand.reset();nearNaturalDemand.reset();}
      if(center!==lastStreamingCenter)meshCadence.resetCooldown();
      lastStreamingCenter=center;
      islandRangeChanged=false;
      islandRangeProbes=[];
      const legacy=visibleSections.flatMap(section=>
        chunkWindow(player.x,player.z,sectionChunkRadius(section,visibleSections[0]))
          .map(c=>({...c,section})));
      surfaceCandidates.length=0;
      surfaceGroundCandidates.length=0;
      const stockSelectionEvidence=civVisualWitnessEnabled&&!wholePreview?{}:undefined;
      const basePlan=planHeightStream(world,player,legacy,surfaceCandidates,planes,surfaceGroundCandidates,stockSelectionEvidence);
      normalStockHeightSelection=stockSelectionEvidence??null;
      let desired=bufferedSky?planVeilreachFlightStream(world,player,basePlan,bodyKeys,lookahead,chunks,islandRangeProbes):basePlan;
      if(wholePreview){try{if(bufferedSky)throw Error('Preview surface only');wholePreviewStock=new Set(desired.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));desired=previewSelection(wholePreview,desired,player,world);}catch(e){stopWholePreview(e.message);}}
      upperOwnerCapacity=wholePreview?Math.max(UPPER_GPU_OWNERS,desired.filter(c=>c.section>0).length):bufferedSky?UPPER_GPU_OWNERS:Math.max(UPPER_GPU_OWNERS,Math.min(SURFACE_CONSTRUCTION_GPU_OWNERS,desired.filter(c=>c.section>0&&c.occupied).length));
      wanted=new Set(desired.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
      gpuRetry.keepOnly(wanted);
      // Keep only the immediate bounded vertical section neighborhood.
      // At normal surface height this remains the original 25 GPU chunks.
      for(const [k,c] of chunks){
        if(!wanted.has(k)&&(!bufferedSky||c.section<=0||!terrainGpuChunkBytes(c))){
          deleteChunkBuffers(c);chunks.delete(k);
        }
      }
      for(const c of desired){
        const k=runtimeMeshKey(c.cx,c.cz,c.section);
        if(!chunks.has(k)&&!pending.has(k))
          pending.set(k,[c.cx,c.cz,c.section]);
      }
    }else if(!wholePreview&&!pending.size&&(surfaceCandidates.length||surfaceGroundCandidates.length||player.onGround)){
      const swap=surfaceTurnExchange(surfaceCandidates,planes,player,chunks)??
        surfaceGroundTurnExchange(world,surfaceGroundCandidates,planes,player,chunks,wanted);
      const localEnabled=!swap&&!g2Active()&&!graphicsLost&&!temporalSlot&&wanted.size===25&&surfaceGroundCandidates.length>0;
      const priorDonated=apertureActive?.retiredOwners??0;
      const pair=localEnabled&&priorDonated===0?apertureDemand.next(world,player,camera,wanted):null;
      const aperture=pair?surfaceAperturePairExchange(world,planes,player,chunks,wanted,pair,upperOwnerCapacity):null;
      if(pair&&!aperture)apertureDemand.rejected();
      const near=localEnabled&&!pair&&!aperture&&apertureDemand.status().complete&&priorDonated<3?surfaceNaturalGroundTurnExchange(world,planes,camera,player,chunks,wanted,nearNaturalDemand):null;
      const local=aperture??(near?[near]:null);
      if(local){const revision=createShelterSourceRevision(world),retired=local.flatMap(({retire})=>{const [x,z]=retire.split(',').map(Number),gpu=chunks.get(retire),{minY,maxY}=runtimeSectionBounds(0);return [[x*16-1,minY-1,z*16-1,x*16+17,maxY+2,z*16+17],gpu.visualBounds,gpu.packedOpaque?.bounds,gpu.instancedRoof?.bounds,gpu.brickRoof?.bounds].filter(Boolean);});
        apertureActive=apertureActive?{...apertureActive,retired:[...apertureActive.retired,...retired],retiredOwners:priorDonated+local.length}:{world,revision,rev:revision(),retired,retiredOwners:local.length,eye:[...camera.eye],forward:[...camera.forward],aspect:camera.aspect};
        for(const {retire,next} of local){deleteChunkBuffers(chunks.get(retire));chunks.delete(retire);wanted.delete(retire);wanted.add(next.key);pending.set(next.key,[next.cx,next.cz,next.section]);}gpuRetry.keepOnly(wanted);normalStockHeightSelection=null;if(aperture)apertureDemand.accepted();}
      if(swap){
        // Normal surface eviction before allocation. Keep the same mesh cadence,
        // retry, validation and upload paths; never exceed the admitted owner capacity.
        const {retire,next}=swap;
        deleteChunkBuffers(chunks.get(retire));chunks.delete(retire);
        wanted.delete(retire);wanted.add(next.key);normalStockHeightSelection=null;
        gpuRetry.keepOnly(wanted);
        pending.set(next.key,[next.cx,next.cz,next.section]);
      }
    }
    for(const k of pending.keys())if(!wanted.has(k))pending.delete(k);
    const cx=chunkCoord(player.x),cz=chunkCoord(player.z);
    const activeSection=runtimeSectionForY(player.feet)??0;
    const weight=([x,z,section])=>
      (x-cx)**2+(z-cz)**2+(section-activeSection)**2*12;
    const queue=[...pending.entries()].sort((a,b)=>
      Number(bodyKeys.has(b[0]))-Number(bodyKeys.has(a[0]))||
      Number(lookahead?.has(b[0])??false)-Number(lookahead?.has(a[0])??false)||
      weight(a[1])-weight(b[1])||
      a[1][2]-b[1][2]||a[1][1]-b[1][1]||a[1][0]-b[1][0]);
    if(bufferedSky){
      veilreachStreamStats.predicted=Math.max(veilreachStreamStats.predicted,lookahead?.size??0);
      if([...bodyKeys].some(key=>!chunks.has(key)))veilreachStreamStats.bodyWaiting++;
      if(g2Active()&&g2Flight.reason==='Unloaded region; holding position')veilreachStreamStats.flightWaits++;
    }
    const now=performance.now();
    const priorityPlanes=planes??(camera&&queue.some(([,at])=>at[2]>0)&&player.onGround===true&&activeSection===0
      ?veilreachSideFrustum(veilreachProductionVP(camera)):null);
    const next=bufferedSky?queue.find(([key])=>gpuRetry.ready(key,now)):
      pickVisibleAuthoredUpperQueue(world,queue,priorityPlanes,player,wanted,bodyKeys,key=>gpuRetry.ready(key,now),chunks,camera);
    if(next&&meshCadence.ready()){
      const [k,[x,z,section]]=next;
      if(institutionOverlay.groupBytes(k))clearInstitutionOverlay();
      const begin=performance.now();
      try{
        if(section>0)nearbyIslandTerrain.reserveStaging(2*UPPER_SECTION_BYTES);
        const data=meshPlayableChunk(x,z,section);
        const water=meshPlayableWater(x,z,section,data);
        // Swap physical owners only after their replacement has uploaded.
        const retiring=bufferedSky?planVeilreachRetirement(chunks,wanted,player,
          {key:k,section,bytes:section>0?validateUpperSectionGeometry(data.vertices,water,data.indices,data.packedOpaque,data.roofInstances,data.indexedRoofSelectors,data.styledOpaque,undefined,k,data.brickRoof):
            data.vertices.byteLength+transparentStreamBytes(water)+(data.indices?.byteLength??0)}):[];
        const finalResidents=retiring.length?new Map(chunks):chunks;
        for(const key of retiring)finalResidents.delete(key);
        const admission=admitUpperGpuBatch(finalResidents,[{key:k,section,...data,water}],effectiveUpperOwnerCapacity(),{sourceAuthored:key=>upperOccupancy(world,key,{natural:false}),previewGrant:wholePreview});
        if(wholePreview){const estimate=section>0?validateUpperSectionGeometry(data.vertices,water,data.indices,data.packedOpaque,data.roofInstances,data.indexedRoofSelectors,data.styledOpaque,undefined,k,data.brickRoof):previewCpuBytes([data,water]);previewResidentBudget(wholePreview,previewRows(),{stagedBytes:estimate});}
        const buffers=uploadPack2Chunk(data,water,section,k);
        if(wholePreview){try{previewResidentBudget(wholePreview,previewRows(),{stagedBytes:terrainGpuChunkBytes(buffers)});}catch(e){deleteChunkBuffers(buffers);throw e;}}
        if(gl.isContextLost())throw Error('Context lost before chunk publication');
        if(bufferedSky){
          nearbyIslandTerrain.remove(k);
          nearbyIslandTerrain.fit(admission.bytes);
        }
        for(const key of retiring){
          const old=chunks.get(key);
          if(old.reviewedUpper||old.styledOpaque||!nearbyIslandTerrain.retain(key,old))deleteChunkBuffers(old);
          chunks.delete(key);
        }
        if(bufferedSky){
          if(lookahead?.has(k))veilreachStreamStats.served++;
          veilreachStreamStats.swapped+=retiring.length;
        }
        pending.delete(k);gpuRetry.success(k);
        const old=chunks.get(k);
        chunks.set(k,{x,z,section,...buffers,reviewedUpper:section>0 && terrainGpuChunkBytes(buffers)>UPPER_SECTION_BYTES});
        deleteChunkBuffers(old);
      }catch(error){
        if(wholePreview){stopWholePreview(error.message);return;}
        const state=gpuRetry.fail(k,performance.now(),error.message,error.renderBudget?.phase==='aggregate-admission'?{...error.renderBudget,incomingKey:k,wanted:[...wanted],body:[...bodyKeys],authoredUpper:[...wanted].filter(key=>key.startsWith('sky:')&&upperOccupancy(world,key,{natural:false})),residents:error.renderBudget.residents.map(row=>({...row,authored:upperOccupancy(world,row.key,{natural:false}),wanted:wanted.has(row.key),body:bodyKeys.has(row.key)}))}:error.renderBudget);
        if(state.attempt===1)message('Chunk GPU upload deferred safely; retry scheduled');
      }finally{
        meshCadence.finished(performance.now()-begin);
      }
    }else if(!next&&!pending.size&&islandRangeProbes.length&&meshCadence.ready()){
      // The wider ring uses the regular mesh cadence. Cold natural masks can
      // be expensive, so resolve one only after the normal queue has settled.
      const begin=performance.now();
      islandRangeChanged=islandRangeProbes.shift().check();
      const duration=performance.now()-begin;
      veilreachStreamStats.rangeProbes++;
      veilreachStreamStats.slowestRangeProbeMs=Math.max(veilreachStreamStats.slowestRangeProbeMs,Math.round(duration*10)/10);
      meshCadence.finished(duration,{mesh:false});
    }
    if(frame%45===0&&(!bufferedSky||!pending.size))for(const [k,c] of chunks){
      if(!wanted.has(k)){
        if(c.reviewedUpper||c.styledOpaque||!nearbyIslandTerrain.retain(k,c))deleteChunkBuffers(c);
        chunks.delete(k);
      }
    }
  }
  function respawnPrototype(){
    mobSession?.dismount();
    Object.assign(player,newPlayer(world));
    jumpQueued=false;
    message('Returned to a safe surface near spawn (prototype void recovery)');
  }
  async function resetDuplicativeLife(){
    if(temporalReset||!temporalPendingDeath||!temporalSlot||temporalSlot.paused||storageReadOnly)return;
    temporalReset=true;
    try{
      cancelAllPointers();
      await temporalSlot.endLife(temporalPendingDeath);
      location.reload();
    }catch(error){
      storageReadOnly=true;
      message('Lifetime recovery needed: '+String(error.message||error));
    }
  }
  function jump(){if(!g2Active()&&help.hidden&&!exploration.isOpen()&&!document.hidden&&!graphicsLost)jumpQueued=true;}
  let windcutPrompt=null;
  function move(dt){
    if(rimecroftFeedRecovery||rimecroftFeedInFlight)return;
    const strafe=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+joystick.x;
    const forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-joystick.y;
    let ordinaryMotion=false;
    if(temporalSlot){
      if(!temporalReset&&!temporalPendingDeath&&!storageReadOnly){
        temporalElapsed=Math.min(.08,temporalElapsed+dt);
        const lift=world.base?.celestialFrontierGate||world.base?.celestialFrontierRavine?
          point=>readFrontierLift(world,point):undefined;
        try{
          // A busy replay tick may need several bounded batches. Use spare
          // frame time for those batches before presenting the same pose again.
          const replayDeadline=performance.now()+4;
          const crossing=returnAdventure;
          const motionOptions={readWind:lift,sampleMovement:crossing?.sampleMovement};
          while(temporalElapsed>=.01){
            if(temporalSlot.step({strafe,forward,jump:jumpQueued,yaw:player.yaw,pitch:player.pitch},motionOptions)){
              temporalElapsed-=.01;jumpQueued=false;
              copyTemporalPose();
            }else if(temporalSlot.paused)break;
            if(performance.now()>=replayDeadline)break;
          }
        }catch(error){storageReadOnly=true;message('Lifetime replay paused: '+String(error.message||error));}
        if(player.feet<WORLD_MIN_Y-12){temporalPendingDeath='void';void resetDuplicativeLife();}
      }
    }else if(crossingBusy||ordinarySettling||dungeonDiscovery?.holdsGravity())jumpQueued=false;
    else if(nativeDimension){
      const next={...player};
      stepPlayer(nativeDimension.world,next,{strafe,forward,jump:jumpQueued},dt);
      jumpQueued=false;
      if(nativeDimension.approach(player,next,performance.now()))Object.assign(player,next);
      else player.vX=player.vY=player.vZ=0;
    }
    else if(g2Active()){jumpQueued=false;g2Move(dt);}
    else if(mobSession?.steerMount(strafe,forward,player.yaw,keys.has('ShiftLeft'))){
      // Rider movement belongs to the source creature physics, not a second
      // independent stepPlayer call that would detach the camera on iPhone.
      jumpQueued=false;
    }else{
      ordinaryMotion=true;
      const beforeX=player.x,beforeZ=player.z,beforeFeet=player.feet,wasGrounded=player.onGround;
      const hasFrontier=world.base?.celestialFrontierGate||world.base?.celestialFrontierRavine;
      const lift=!g2CreativeEnabled&&hasFrontier?point=>readFrontierLift(world,point):null;
      const wind=lift?.(player);
      const name=wind?.name??'Windcut Updraft';
      const exit=wind?.name==='Archipelago Updraft'?'the island':wind?.name?'the ravine':'the arch';
      const prompt=wind&&(Math.abs(player.feet-wind.lower)<.04?name+' · Jump to ascend':
        Math.abs(player.feet-wind.upper)<.04?name+' · Move toward '+exit+', or Jump to descend':null);
      if(prompt&&prompt!==windcutPrompt)message(prompt);
      windcutPrompt=prompt;
      const prior=returnAdventure||frontierRouteOwner||frontierExpedition?.sampleMovement||frontierScenarioOwner?.sampleMovement?
        {x:beforeX,feet:beforeFeet,z:beforeZ,onGround:wasGrounded}:null;
      const result=stepPlayer(world,player,{strafe,forward,jump:jumpQueued},dt,lift);
      if(prior){
        returnAdventure?.sampleMovement(prior,player,result);
        frontierExpedition?.sampleMovement?.(prior,player,result,dt);
        frontierRouteOwner?.sampleMovement(prior,player,result,dt);
        frontierScenarioOwner?.sampleMovement?.(prior,player,result,dt);
      }
      jumpQueued=false;
      const landed=result.landed&&!result.stepped;
      if(landed)
        canvas.dataset.landings=String((Number(canvas.dataset.landings)||0)+1);
      const distance=Math.hypot(player.x-beforeX,player.z-beforeZ);
      const continuous=player.onGround&&dt>0&&dt<=.05&&distance<=dt*5.5+.03&&Math.abs(player.feet-beforeFeet)<=1.05;
      const footstep=continuous&&wasGrounded&&!result.jumped&&distance>=.002&&worldEditSound?.effectsActive();
      const landing=continuous&&!wasGrounded&&landed&&worldEditParticles;
      const cameraTracking=continuous&&cameraControl?.checked&&reducedMotion?.matches!==true;
      if(!continuous||!wasGrounded||result.jumped)worldEditSound?.resetWalking();
      if(footstep||landing||cameraTracking){
        const x=Math.floor(player.x),z=Math.floor(player.z),y=Math.floor(player.feet-.065);
        const block=polishTerrainResident(x,y,z)?world.get(x,y,z):BLOCK.AIR;
        if(block!==BLOCK.AIR&&world.stagedNonblockClimb?.(player)!==true&&waterImmersion(world,player)<.35){
          if(footstep)worldEditSound.walk(distance,player,block,eye());
          if(landing)worldEditParticles.landing(world,player,result,block);
          if(cameraTracking&&(wasGrounded&&!result.jumped||landed)){
            cameraMotion={epoch:world,active:true,dt,distance,grounded:true,
              landed:!wasGrounded&&landed,sprinting:false};
          }
        }else{
          worldEditSound?.resetWalking();
        }
      }
    }
    if(!ordinaryMotion)worldEditSound?.resetWalking();
    const arrowsX=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
    const arrowsY=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);
    if(arrowsX||arrowsY)look(arrowsX*dt*1.9,arrowsY*dt*1.6,1);
    if(lookMode==='stick'&&(lookStick.x||lookStick.y)){
      const d=stickLookDelta(lookStick,dt);
      look(d.x,d.y);
    }
    if(!temporalSlot&&player.feet<WORLD_MIN_Y-12)respawnPrototype();
  }
  function updateCompass(){
    const deg=compassDegrees(player.yaw);
    const heading=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+' · '+String(deg).padStart(3,'0')+'°';
    if(compass.textContent!==heading)compass.textContent=heading;
  }
  function draw(now){
    if(!miningTrace)return drawOriginal(now);
    const eligible=!document.hidden&&help.hidden&&!exploration.isOpen()&&!graphicsLost;
    return miningTrace.frame(now,eligible,{feet:player.feet,owners:chunks.size},()=>drawOriginal(now));
  }
  const ordinaryCitizenFrameClock=createOrdinaryCitizenFrameClock();
  document.addEventListener('visibilitychange',()=>ordinaryCitizenFrameClock.reset());
  function drawOriginal(now){
    const dt=Math.min(.035,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
    const ordinaryClockSession=mobSession;
    const ordinaryCitizenExtraSteps=ordinaryCitizenFrameClock.frame({now,baseSeconds:dt,epoch:ordinaryClockSession,
      active:Boolean(ordinaryClockSession?.advanceOrdinaryResidentCitizenSteps&&mobRenderer&&
        !document.hidden&&!graphicsLost&&!storageReadOnly&&!nativeDimension&&!temporalSlot&&
        help.hidden&&!exploration.isOpen()&&!mobAcceptanceFrozen&&!mobRuntimeError&&!g2Active())});
    if(temporalPendingDeath)void resetDuplicativeLife();
    if(privateFishing)presentPrivateFishing(privateFishing.advance(Math.floor(performance.now())));
    redwashCommerceView?.update(help.hidden&&!exploration.isOpen()&&!document.hidden&&!graphicsLost);
    if(!temporalSlot)syncRelicRuntime();
    relicRuntime?.refresh(dt);
    if(nativeDimension){
      stockTemple?.update();
      if(!document.hidden&&!graphicsLost){
        if(help.hidden&&!exploration.isOpen()&&!relicRuntime?.playerDown&&!relicRuntime?.creatureStrikeBusy)move(dt);
        updateCompass();
        const {width,height}=bufferDimensions(canvas.clientWidth,canvas.clientHeight,renderPreset,devicePixelRatio||1);
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
        canvas.dataset.aetherwildsRenderedVertices=String(nativeDimension.draw(player,width,height,program,
          {atPos,atColor,atUv,atMat},U,help.hidden&&!exploration.isOpen()?dt:0));
        canvas.dataset.aetherwildsWildlife=JSON.stringify(nativeDimension.wildlife());
        canvas.dataset.aetherwildsOwners=JSON.stringify(nativeDimension.stats());
        if(mobSession)canvas.dataset.mobHealth=String(mobSession.status().health??'');
        canvas.dataset.playerGrounded=String(player.onGround);
      }
      return;
    }
    delete canvas.dataset.aetherwildsRenderedVertices;
    delete canvas.dataset.aetherwildsWildlife;
    delete canvas.dataset.aetherwildsOwners;
    updateInstitutionDiscovery();
    seedControls.hidden=!ordinaryService('readSeedOffer');
    const inspection=ordinaryService('readInspectionOffer');
    inspectionControls.hidden=!inspection;
    if(inspection){
      const label='Acknowledge '+inspection.record.kind+' record';
      if(acknowledgeInspection.textContent!==label)acknowledgeInspection.textContent=label;
    }
    const publicBath=readWarmRoom();
    warmRoomControls.hidden=!publicBath;
    if(publicBath){
      const action=publicBath.service==='bathhouse'?'Use the bathing court':'Use the warm room';
      if(useWarmRoom.textContent!==action)useWarmRoom.textContent=action;
    }
    if(isolatedMountain&&!developmentHost){
      bookRoom.hidden=lodgingDialog.open||!ordinaryService('readLodgingOffer');
      restInRoom.hidden=!ordinaryService('readGuestRest');
    }
    if(stockCommerceControls)stockCommerceControls.hidden=stockCommerceDialog.open||!stockTradeVenue()?.isTradeAvailable();
    if(hospitalControls)hospitalControls.hidden=!avalancheHealth?.observe();
    gardenCourtControls.hidden=nativeDimension||g2CreativeEnabled||!gardenCourtHealth?.observe();
    ordinaryClinicControls.hidden=nativeDimension||g2CreativeEnabled||!ordinaryClinicHealth?.observe();
    updateWillowchoirQuestControls?.();
    stockTemple?.update();
    willowchoirTemple?.update();
    if(willowchoirTemple)updateCourtDiscovery();
    frameHistory.frame(now,!document.hidden&&help.hidden&&!exploration.isOpen()&&!graphicsLost);
    if(!document.hidden&&!graphicsLost){
      paintSkyClock(now);
      const wetCells=world.advanceNaturalWater?.(dt);
      if(wetCells?.length){
        const [x,y,z]=wetCells[0];
        refreshEditedMeshes(x,z,y,wetCells);
      }
      worldEditParticles?.begin(world,help.hidden&&!exploration.isOpen(),dt);
      cameraMotion=null;
      frame++;
      if(help.hidden&&!exploration.isOpen()){
        const x=player.x,z=player.z;
        move(dt);
        const forage=buttonForageWorld===world?buttonForage:null;
        if(forage&&!g2CreativeEnabled&&player.onGround&&mobSession?.status().health>0&&
           forage.recordActivity(Math.round(dt*1000),Math.hypot(player.x-x,player.z-z)>.0001))
          void forage.flushActivity().catch(()=>{});
      }
      if(!temporalSlot)updateButtonForaging();
      updateFrontierHarvest();
      if(!temporalSlot){
        updateFrontierTrees(now);
        updateFirstDescent(now);
        if(mountForgottenDepths)updateDungeonDiscovery(now);
      }
      if(!temporalSlot||world.base?.celestialFrontierNeedlewalkVault){
        updateNeedlewalkTrap();
        updateNeedlewalkRegister();
      }
      // Map owns its independent bounded paint, survey and save clocks.
      if(temporalMinimap){
        if(frame%12===0){
          temporalMinimap.paint(temporalSlot.session);
          updateTemporalWindcutAdventure();
        }
      }else exploration.tick(now);
      if(!temporalSlot&&frame%12===0){
        if(world.base?.celestialFrontierGate||world.base?.celestialFrontierRavine||world.base?.celestialFrontierArchipelago)
          exploration.observeFrontier();
        if(!nativeDimension&&world.base?.celestialFrontierBotany)exploration.observeFrontierBotany(eye(),facing());
        updateWindcutAdventure();
        updateFrontierInscription();
      }
      // Low-frequency real-cave check: no synthetic map markers or geometry.
      if(!temporalSlot&&help.hidden&&!exploration.isOpen()&&frame%24===0){
        if(!g2CreativeEnabled)exploration.observeUnderworldLanding();
        caveDiscovery=updateCaveDiscovery(caveDiscovery,naturalCaveCorridor(world,player),now);
        caveObservationWorld=world;
        if(caveDiscovery.entered){exploration.observeCavePassage();message('Natural cave passage discovered · explore carefully');}
      }
      tickLighthouseSignal(now);
      const buffer=bufferDimensions(canvas.clientWidth,canvas.clientHeight,renderPreset,devicePixelRatio||1);
      const w=buffer.width,h=buffer.height;
      canvas.dataset.renderPreset=renderPreset;
      canvas.dataset.storybookQuality=renderPreset==='economy'?'base-colors':'painted-materials';
      canvas.dataset.renderScale=String(buffer.scale);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
      // S2 uses one authoritative S1 timestamp for the sky, terrain fog and
      // ambient block lighting. Movement's clamped dt never drives solar time.
      let renderPitch=player.pitch;
      if(cameraMotion)renderPitch+=cameraEffects?.step(cameraMotion).pitch??0;
      else if(cameraControl?.checked)cameraEffects?.reset();
      const atmosphere=sampleSkyAtmosphere(skyPhase(now));
      const s6V6=hasValidatedV6SkyProfile(world);
      const s6Biome=s6V6?resolveV6SkyBiome(world,player.x,player.z):
        resolveS6Biome(world,player.x,player.z,s6Source);
      const s6Mood=sampleS6BiomeSky(atmosphere,s6Biome);
      const sunScreen=projectSunToScreen(atmosphere.sunDirection,
        player.yaw,renderPitch,w/h);
      const lunar=sampleThreeMoons(atmosphere.phaseMs,
        sampleLunarAge(lunarClock,now),atmosphere.daylight);
      const nightCanvas=sampleS4Sky(atmosphere.phaseMs,atmosphere.daylight);
      const moonScreens=lunar.moons.map(m=>projectSunToScreen(m.direction,
        player.yaw,renderPitch,w/h));
      const skyEvent=sampleS5Events(atmosphere.phaseMs,lunar,atmosphere.daylight);
      const skyEventCenter=skyEvent.kind===0?[-10,-10]:
        projectSunToScreen(skyEvent.direction,player.yaw,renderPitch,w/h);
      const skyLight=atmosphere.light.map((v,i)=>
        Math.min(1,v+lunar.moonlight*[.71,.84,1][i]));
      // Deep cave visibility falls into a dark atmosphere beyond the real
      // near and far rock meshes. Surface entrances keep their outdoor sky.
      const caveShade=combinedWorld()?Math.max(0,Math.min(1,(-player.feet-10)/10)):0;
      if(worldEditSound?.ambienceActive()){
        const section=runtimeSectionForY(player.feet);
        const resident=section!==null&&chunks.has(runtimeMeshKey(chunkCoord(player.x),chunkCoord(player.z),section));
        const caveKnown=caveObservationWorld===world,underground=caveKnown&&caveDiscovery.inside;
        const biome=s6Biome?.name??(s6V6||s6SourceState==='authoritative-profile-source'?'plains':null);
        worldEditSound.observeEnvironment({epoch:world,
          loaded:resident&&caveKnown&&(underground||caveShade===0&&biome!==null),
          underground,biome,daylight:atmosphere.daylight},dt);
      }
      const veilreachCamera={eye:eye(),forward:forwardVector(player.yaw,renderPitch),
        right:[-Math.cos(player.yaw),0,Math.sin(player.yaw)],
        up:[-Math.sin(renderPitch)*Math.sin(player.yaw),Math.cos(renderPitch),-Math.sin(renderPitch)*Math.cos(player.yaw)],
        aspect:w/h,tan:Math.tan(72*Math.PI/360)};
      const caveFog=[.053,.068,.088];
      const fadeCave=(color,target=caveFog)=>caveShade===0?color:
        color.map((value,i)=>value+(target[i]-value)*caveShade);
      const fog=fadeCave(s6Biome?s6Mood.fog:atmosphere.fog);
      if(caveShade>0)gl.clearColor(...fog,1);
      else{
        gl.clearColor(...atmosphere.fog,1);
        if(s6Biome)gl.clearColor(...s6Mood.fog,1);
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      // Cheap procedural WebGL sky; the depth buffer is reserved for editable voxels.
      if(caveShade<1){
        const stillStars=reducedMotion?.matches===true;
        const appearance=skyU.twinkleAmplitude&&composeTwilightStars({atmosphere:s6Mood,stars:nightCanvas},
          {enabled:true,reducedMotion:stillStars}).appearance;
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(skyProgram);
        gl.uniform2f(skyU.resolution,w,h);
        gl.uniform1f(skyU.yaw,player.yaw);
        gl.uniform1f(skyU.pitch,renderPitch);
        gl.uniform2f(skyU.sunScreen,...sunScreen);
        gl.uniform1f(skyU.sunVisibility,atmosphere.sunVisibility*(1-caveShade));
        gl.uniform3fv(skyU.horizon,fadeCave(appearance?.horizon??s6Mood.horizon));
        gl.uniform3fv(skyU.zenith,fadeCave(appearance?.zenith??s6Mood.zenith));
        gl.uniform3fv(skyU.cloud,fadeCave(s6Mood.cloud));
        gl.uniform3fv(skyU.ridge,fadeCave(s6Mood.ridge));
        gl.uniform3fv(skyU.fog,fadeCave(s6Mood.fog));
        gl.uniform3fv(skyU.sunColor,atmosphere.sunColor);
        gl.uniform2fv(skyU.lunarScreen,moonScreens.flat());
        gl.uniform2fv(skyU.lunarPhase,lunar.moons.flatMap(m=>m.terminator));
        gl.uniform3fv(skyU.lunarColor,lunar.moons.flatMap(m=>m.color));
        gl.uniform1fv(skyU.lunarRadius,lunar.moons.map(m=>m.radius));
        gl.uniform1fv(skyU.lunarVisibility,lunar.moons.map(m=>m.visibility*(1-caveShade)));
        gl.uniform1f(skyU.starVisibility,(appearance?.starVisibility??nightCanvas.starVisibility)*(1-caveShade));
        gl.uniform1f(skyU.twinkleAngle,stillStars?0:nightCanvas.twinkleAngle);
        if(skyU.twinkleAmplitude)gl.uniform1f(skyU.twinkleAmplitude,appearance?.twinkleAmplitude??-1);
        gl.uniform2fv(skyU.cloudShiftA,nightCanvas.cloudA);
        gl.uniform2fv(skyU.cloudShiftB,nightCanvas.cloudB);
        gl.uniform1i(skyU.s5Type,skyEvent.kind);
        gl.uniform1f(skyU.s5Strength,skyEvent.strength*(1-caveShade));
        gl.uniform1f(skyU.s5Progress,skyEvent.progress);
        gl.uniform2fv(skyU.s5Center,skyEventCenter);
        gl.uniform2fv(skyU.s5Vector,skyEvent.vector);
        gl.uniform3fv(skyU.s5Color,skyEvent.color);
        // Retired chunk buffers may leave enabled attributes unbound on
        // the default VAO. Isolate the attribute-free fullscreen pass.
        gl.bindVertexArray(skyVao);
        try{gl.drawArrays(gl.TRIANGLES,0,3);}
        finally{gl.bindVertexArray(null);}
      }
      gl.enable(gl.DEPTH_TEST);
      const baseColors=renderPreset==='economy'?economyTerrainForContext():null;
      const terrainPass=baseColors?.program??program;
      gl.useProgram(terrainPass);
      const setTerrainUniforms=uniforms=>{
        gl.uniform3fv(uniforms.uEye,veilreachCamera.eye);
        gl.uniform3fv(uniforms.uForward,veilreachCamera.forward);
        gl.uniform3fv(uniforms.uRight,veilreachCamera.right);
        gl.uniform3fv(uniforms.uUp,veilreachCamera.up);
        gl.uniform1f(uniforms.uAspect,w/h);
        gl.uniform1f(uniforms.uTan,Math.tan(72*Math.PI/360));
        if(caveShade>0)gl.uniform3fv(uniforms.uFog,fog);
        else{
          gl.uniform3fv(uniforms.uFog,atmosphere.fog);
          if(s6Biome)gl.uniform3fv(uniforms.uFog,s6Mood.fog);
        }
        gl.uniform1f(uniforms.uCaveHaze,caveShade);
        gl.uniform1f(uniforms.uVeilreachWorld,world.base?.upperSourceProfile?1:0);
        gl.uniform1f(uniforms.uIslandView,extendedIslandView(player.feet));
        // Preserve the live ambient, lunar and cave lighting in both draws.
        gl.uniform3fv(uniforms.uSkyLight,atmosphere.light);
        if(lunar.moonlight>0)gl.uniform3fv(uniforms.uSkyLight,skyLight);
        if(caveShade>0)
          gl.uniform3fv(uniforms.uSkyLight,fadeCave(lunar.moonlight>0?skyLight:atmosphere.light,[.76,.81,.91]));
        gl.uniform1f(uniforms.uArtQuality,renderPreset==='economy'?0:1);
      };
      setTerrainUniforms(baseColors?.uniforms??U);
      if(frame%12===0){
        canvas.dataset.skySunAltitude=String(atmosphere.elevation.toFixed(4));
        canvas.dataset.skySunScreen=JSON.stringify(sunScreen.map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyDaylight=String(atmosphere.daylight.toFixed(4));
        canvas.dataset.skyAmbient=JSON.stringify(skyLight.map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyMoonCount=String(S3_LUNAR_CONTRACT.count);
        canvas.dataset.skyLunarPersistence=lunarClock.persistence;
        canvas.dataset.skyLunarAgeDays=lunar.ageDays.toFixed(5);
        canvas.dataset.skyMoonScreens=JSON.stringify(moonScreens.map(v=>v.map(n=>Number(n.toFixed(4)))));
        canvas.dataset.skyMoonPhases=JSON.stringify(lunar.moons.map(m=>Number(m.phaseFraction.toFixed(5))));
        canvas.dataset.skyMoonIlluminations=JSON.stringify(lunar.moons.map(m=>Number(m.illumination.toFixed(5))));
        canvas.dataset.skyMoonVisibilities=JSON.stringify(lunar.moons.map(m=>Number(m.visibility.toFixed(5))));
        canvas.dataset.skyFog=JSON.stringify(fadeCave(s6Mood.fog).map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyBackdrop=caveShade===1?'deep-cave':caveShade>0?'cave-transition':'outdoor';
        canvas.dataset.skyS6SourceStatus=s6SourceState;
        canvas.dataset.skyS6BiomeName=s6Biome?.name??'none';
        canvas.dataset.skyS6WorldBiomeName=s6V6?(s6Biome?.name??'plains'):
          (s6Biome?.name??'none');
        canvas.dataset.skyS6WorldBiomeCount=String(s6V6?5:4);
        canvas.dataset.skyS6BiomeStrength=(s6Biome?.strength??0).toFixed(5);
        canvas.dataset.skyS6Profile=s6Biome?.generator??'none';
        canvas.dataset.skyS6BiomeCount=String(S6_SKY_CONTRACT.count);
        canvas.dataset.skyS6Horizon=JSON.stringify(s6Mood.horizon.map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyS4StarCount=String(SKY_S4_CONTRACT.starFamilyCount);
        canvas.dataset.skyS4StarVisibility=nightCanvas.starVisibility.toFixed(5);
        canvas.dataset.skyS4FieldCells=String(nightCanvas.starFieldCellCount);
        canvas.dataset.skyS4CloudA=JSON.stringify(nightCanvas.cloudA.map(v=>Number(v.toFixed(5))));
        canvas.dataset.skyS4CloudB=JSON.stringify(nightCanvas.cloudB.map(v=>Number(v.toFixed(5))));
        canvas.dataset.skyS5EventType=String(skyEvent.kind);
        canvas.dataset.skyS5EventId=skyEvent.id;
        canvas.dataset.skyS5EventStrength=skyEvent.strength.toFixed(5);
        canvas.dataset.skyS5EventProgress=skyEvent.progress.toFixed(5);
        canvas.dataset.skyS5EventCenter=JSON.stringify(skyEventCenter.map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyS5EventDirection=JSON.stringify(skyEvent.direction.map(v=>Number(v.toFixed(4))));
        canvas.dataset.skyS5EventTypes=String(S5_EVENT_CONTRACT.kinds);
      }
      const terrainStart=performance.now();
      const upperPlanes=world.base?.upperSourceProfile?veilreachSideFrustum(veilreachProductionVP(veilreachCamera)):null;
      stream(upperPlanes,veilreachCamera);
      nearbyIslandTerrain.step(world,player,veilreachCamera,chunks,prepareNearbyIslandMesh,terrainStart);
      mobEnvironment=atmosphere;
      if(help.hidden&&!exploration.isOpen()&&mobSession&&mobRenderer&&
         !mobAcceptanceFrozen&&!mobRuntimeError){
        try{
        const section=sectionForY(Math.floor(player.feet))??0;
        const regions=[...chunks.values()].filter(c=>c.section===section)
          .sort((a,b)=>(a.x*16+8-player.x)**2+(a.z*16+8-player.z)**2-
            ((b.x*16+8-player.x)**2+(b.z*16+8-player.z)**2))
          .slice(0,32).map(c=>({cx:c.x,cz:c.z,section:c.section,feet:player.feet}));
        mobSession.advance(dt,regions);
        if(ordinaryCitizenExtraSteps&&mobSession===ordinaryClockSession&&!document.hidden&&!graphicsLost&&
           !storageReadOnly&&!nativeDimension&&!temporalSlot&&help.hidden&&!exploration.isOpen()&&!g2Active())
          mobSession.advanceOrdinaryResidentCitizenSteps?.(ordinaryCitizenExtraSteps);
        const easternTownGuard=stockSettlement?.easternTownGuard;
        const activeStreetGuard=streetGuard??stockDesertCity?.guard??easternTownGuard;
        if(activeStreetGuard){
          const guard=mobSession.citizenStatus?.(activeStreetGuard.id);
          const seen=guard?.actor&&guard.alert&&Math.hypot(guard.actor.position[0]-player.x,guard.actor.position[2]-player.z)<=8?
            guard.alert:null;
          if(seen&&lastStreetGuardWarning!==seen.id)
            message(((townGuard||activeStreetGuard===easternTownGuard)?'Town':'City')+' guard spotted '+getSpecies(seen.species).displayName);
          lastStreetGuardWarning=seen?.id??null;
        }
        const riding=mobSession.riderPosition();
        if(riding){
          [player.x,player.feet,player.z]=riding;
          player.vX=player.vY=player.vZ=0;player.onGround=true;
        }
        if(now-mobLastSave>12000){mobSession.save();mobLastSave=now;}
        }catch(error){
          mobRuntimeError=String(error?.message||error);
          console.error('MYTHWROUGHT CREATURE SIMULATION PAUSED',error);
          message('Creatures paused safely · terrain and saved world remain active');
        }
      }
      const c6Far=caveFarGpu?.step({world,player,nearChunks:chunks,
        nearPending:pending,frame,viewport:[w,h],enabled:!!caveSession||combinedWorld()})??
        {chunks:0,bytes:0,pending:0,uncovered:0,vertices:0,failures:0,uploads:0,lastMeshMs:0};
      canvas.dataset.c6FarChunks=String(c6Far.chunks);
      canvas.dataset.c6FarBytes=String(c6Far.bytes);
      canvas.dataset.c6FarPending=String(c6Far.pending);
      canvas.dataset.c6FarUncovered=String(c6Far.uncovered);
      canvas.dataset.c6FarVertices=String(c6Far.vertices);
      canvas.dataset.c6FarFailures=String(c6Far.failures);
      canvas.dataset.c6FarUploads=String(c6Far.uploads);
      canvas.dataset.c6FarMeshMs=String(c6Far.lastMeshMs);
      canvas.dataset.renderedFrames=String(frame);
      canvas.dataset.meshCadenceSkipped=String(meshCadence.skipped);
      canvas.dataset.loadedChunks=String(chunks.size);
      canvas.dataset.pendingChunks=String(pending.size);
      if(veilreachStreamStats){
        const {source:_source,...stats}=veilreachStreamStats;
        canvas.dataset.veilreachPhysicalStream=JSON.stringify(stats);
      }else if(canvas.dataset.veilreachPhysicalStream)delete canvas.dataset.veilreachPhysicalStream;
      canvas.dataset.chunkCenter=lastStreamingCenter;
      canvas.dataset.meshEditBatches=String(editMeshBatches);
      canvas.dataset.lastEditedChunks=lastEditMeshKeys.join(';');
      const residentVertexCount=c=>c.count+(c.styledOpaque?.vertexCount??0)+(c.packedOpaque?.vertexCount??0)+(c.instancedRoof?.vertexCount??0)+(c.brickRoof?.vertexCount??0);
      canvas.dataset.renderedMeshVertices=String([...chunks.values()].reduce((sum,c)=>sum+residentVertexCount(c),0));
      canvas.dataset.upperReadySections=String([...chunks.values()].filter(c=>c.section>0).length);
      canvas.dataset.upperMeshVertices=String([...chunks.values()].filter(c=>c.section>0)
        .reduce((n,c)=>n+residentVertexCount(c),0));
      const upperStats=upperGpuStats(chunks);
      canvas.dataset.upperGpuBytes=String(upperStats.bytes);
      canvas.dataset.upperGpuOwners=String(upperStats.owners);
      canvas.dataset.pack3PhysicalCount=String(pack3.runtime.size());
      if(loopback)canvas.dataset.pack3IndexedSections=String([...chunks.values()].filter(chunk=>chunk.indexBuffer||chunk.styledOpaque).length);
      canvas.dataset.pack3SelectedId=String(isPack3BlockId(selected)?selected:0);
      canvas.dataset.manual14PhysicalCount=String(manual14.layer.size());
      canvas.dataset.manual14SelectedId=String(manual14Ids.has(selected)?selected:0);
      // This is the ACTUAL GPU-resident source geometry, not just a saved
      // sidecar count. Browser acceptance checks this positive on three sizes.
      let manual14ResidentVerts=0,manual14ResidentInstances=0;
      for(const c of chunks.values()){
        manual14ResidentVerts+=c.manualVertices??0;
        manual14ResidentInstances+=c.manualInstances??0;
      }
      canvas.dataset.manual14MeshVertices=String(manual14ResidentVerts);
      canvas.dataset.manual14VisibleInstances=String(manual14ResidentInstances);
      let upperCulled=0,upperCulledVertices=0,upperDrawnVertices=0,groundCulled=0,groundCulledVertices=0;
      let pack3IndexedDraws=0,packedOpaqueDraws=0,instancedRoofDraws=0;
      const visibleIslandOwners=loopback?[]:null;
      const terrainAttributes={atPos,atColor,atUv,atMat};
      const nearbyIslandStats=nearbyIslandTerrain.stats();
      const visibleIslandExtras=[];
      const terrainPointers=offset=>{
        gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,offset);
        gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,offset+12);
        gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,offset+24);
        gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,offset+32);
      };
      const drawTerrainBuffer=(buffer,count,indexBuffer,indexCount,indexRanges)=>{
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        if(indexRanges){
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
          for(const range of indexRanges){
            terrainPointers(range.vertexOffset*36);
            gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.indexOffset*2);
          }
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
          return;
        }
        terrainPointers(0);
        if(indexBuffer){
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
          gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
        }else gl.drawArrays(gl.TRIANGLES,0,count);
      };
      const painted=paintedTerrain&&renderPreset==='balanced'
        ?paintedTerrain.frame(terrainPass,setTerrainUniforms):null;
      const drawInstancedRoof=part=>{
        drawPack3RoofInstances(gl,roofInstanceGpu,part,terrainPass,instancedRoofDraws?null:setTerrainUniforms);
        instancedRoofDraws++;
      };
      let styledUniformsSet=false;
      const drawStyledTerrain=part=>{
        const styled=styledTerrainGpu;
        const previousUnit=gl.getParameter(gl.ACTIVE_TEXTURE);
        gl.activeTexture(gl.TEXTURE1);
        const previousTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
        gl.useProgram(styled.program);
        try{
          if(!styledUniformsSet){
            setTerrainUniforms(styled.uniforms);
            gl.uniform1i(styled.sampler,1);
            gl.uniform1i(styled.compactSamples,0);
            styledUniformsSet=true;
          }
          gl.bindTexture(gl.TEXTURE_2D,part.texture);
          drawIndexedTerrainStyle(gl,part);
        }finally{
          gl.bindTexture(gl.TEXTURE_2D,previousTexture);
          gl.activeTexture(previousUnit);
          gl.useProgram(terrainPass);
        }
      };
      updateInstitutionOverlay();
      canvas.dataset.upperGpuBytes=String(upperStats.bytes+institutionOverlay.status().upperBytes);
      canvas.dataset.admittedInstitutionOverlayBytes=String(institutionOverlay.status().bytes);
      const civDrawKeys=civVisualWitnessEnabled?new Set():null;
      for(const [key,c] of chunks){
        const styled=c.styledOpaque,primary=Boolean(c.buffer&&c.count||styled),packed=c.packedOpaque,instanced=c.instancedRoof,brick=c.brickRoof;
        if(!primary&&!packed&&!instanced&&!brick)continue;
        const primaryVisible=primary&&(!upperPlanes||!veilreachOutsideSideFrustum(upperPlanes,c.visualBounds));
        const packedVisible=packed&&(!upperPlanes||!veilreachOutsideSideFrustum(upperPlanes,packed.bounds));
        const instancedVisible=instanced&&(!upperPlanes||!veilreachOutsideSideFrustum(upperPlanes,instanced.bounds));
        const brickVisible=brick&&(!upperPlanes||!veilreachOutsideSideFrustum(upperPlanes,brick.bounds));
        if(primaryVisible||packedVisible||instancedVisible||brickVisible)civDrawKeys?.add(key);
        if(primaryVisible){
          if(styled)drawStyledTerrain(styled);
          else if(painted)painted(c.buffer,()=>drawTerrainBuffer(c.buffer,c.count,c.indexBuffer,c.indexCount,c.indexRanges));
          else drawTerrainBuffer(c.buffer,c.count,c.indexBuffer,c.indexCount,c.indexRanges);
          if(loopback&&(c.indexBuffer||styled))pack3IndexedDraws++;
        }
        if(instancedVisible)drawInstancedRoof(instanced);
        if(brickVisible)drawExactBrickRoof(gl,brickRoofGpu,brick,terrainPass,setTerrainUniforms);
        if(packedVisible){
          if(painted)painted(null,()=>drawPackedOpaqueTerrain(gl,packed,terrainAttributes));
          else drawPackedOpaqueTerrain(gl,packed,terrainAttributes);
          packedOpaqueDraws++;
        }
        if(c.section>0){
          const drawn=(primaryVisible?(styled?.vertexCount??c.count):0)+(packedVisible?packed.vertexCount:0)+(instancedVisible?instanced.vertexCount:0)+(brickVisible?brick.vertexCount:0);
          upperDrawnVertices+=drawn;
          upperCulledVertices+=residentVertexCount(c)-drawn;
          if(drawn)visibleIslandOwners?.push(key);
          else upperCulled++;
        }else if(!primaryVisible&&!instancedVisible){
          groundCulled++;
          groundCulledVertices+=styled?.vertexCount??c.count;
        }
      }
      if(institutionOverlayContext)institutionOverlay.drawOpaque(institutionOverlayContext,(buffer,count,host,owners)=>{drawTerrainBuffer(buffer,count);const error=civDrawKeys?gl.getError():gl.NO_ERROR;if(error===gl.NO_ERROR&&!gl.isContextLost())institutionOverlayDrawn.push(...owners);else institutionOverlayFaults.push({phase:"opaque",host,error});});
      for(const [key,c] of nearbyIslandTerrain.entries){
        if(chunks.has(key))continue;
        const part=c.opaque;
        let drawn=false;
        if(part&&!veilreachOutsideSideFrustum(upperPlanes,part.bounds)){
          if(!nearbyIslandTerrain.draw(part,terrainAttributes))drawTerrainBuffer(part.buffer,part.count);
          if(loopback&&part.exact)pack3IndexedDraws++;
          upperDrawnVertices+=part.count;
          drawn=true;
        }
        if(c.instancedRoof&&!veilreachOutsideSideFrustum(upperPlanes,c.instancedRoof.bounds)){
          drawInstancedRoof(c.instancedRoof);
          upperDrawnVertices+=c.instancedRoof.vertexCount;
          drawn=true;
        }
        if(c.brickRoof&&!veilreachOutsideSideFrustum(upperPlanes,c.brickRoof.bounds)){
          drawExactBrickRoof(gl,brickRoofGpu,c.brickRoof,terrainPass,setTerrainUniforms);
          upperDrawnVertices+=c.brickRoof.vertexCount;drawn=true;
        }
        if(c.packedOpaque&&!veilreachOutsideSideFrustum(upperPlanes,c.packedOpaque.bounds)){
          drawPackedOpaqueTerrain(gl,c.packedOpaque,terrainAttributes);
          packedOpaqueDraws++;
          upperDrawnVertices+=c.packedOpaque.vertexCount;
          drawn=true;
        }
        if(drawn){visibleIslandOwners?.push(key);civDrawKeys?.add(key);}
        if(c.water)visibleIslandExtras.push({x:c.x,z:c.z,section:c.section,
          waterBuffer:c.water.buffer,waterCount:c.water.count,waterVisualBounds:c.water.bounds,indexedWater:c.water});
      }
      if(civDrawKeys)civVisualWitnessFrame={frame,camera:veilreachCamera,pose:{x:player.x,z:player.z,feet:player.feet,onGround:player.onGround,creative:g2Active(),seed:world.seed},yaw:player.yaw,pitch:renderPitch,wanted:[...wanted],resident:[...chunks.keys(),...nearbyIslandTerrain.entries.keys()],pending:[...pending.keys()],drawn:[...civDrawKeys],admittedInstitutionOverlay:{...institutionOverlay.status(),...institutionOverlayStatus,opaqueDrawn:[...institutionOverlayDrawn],drawFaults:[...institutionOverlayFaults]},transparentDrawn:[],transparentDrawFaults:[],normalStockHeightSelection:!wholePreview&&normalStockHeightSelection?structuredClone(normalStockHeightSelection):null};
      if(nearbyIslandStats.owners)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      if(loopback){
        canvas.dataset.veilreachVisibleOwners=visibleIslandOwners.join(';');
        canvas.dataset.pack3IndexedDraws=String(pack3IndexedDraws);
        canvas.dataset.pack3RoofInstanceDraws=String(instancedRoofDraws);
        canvas.dataset.pack4OpaqueIndexedDraws=String(packedOpaqueDraws);
      }
      if(relicRuntime)canvas.dataset.aetherwildsRodVertices=String(relicRuntime.drawRod());
      else delete canvas.dataset.aetherwildsRodVertices;
      canvas.dataset.veilreachPhysicalCulled=String(upperCulled);
      canvas.dataset.veilreachPhysicalCulledVertices=String(upperCulledVertices);
      canvas.dataset.veilreachGroundCulled=String(groundCulled);
      canvas.dataset.veilreachGroundCulledVertices=String(groundCulledVertices);
      canvas.dataset.upperDrawnVertices=String(upperDrawnVertices);
      canvas.dataset.c6FarDrawn=String(temporalSlot?0:(caveFarGpu?.draw({atPos,atColor,atUv,atMat})??0));
      // Pack 5 uses the EXISTING game terrain program and fog, exactly one
      // optional shaped-triangle draw, with bounded GPU memory and streaming.
      if(pack5Gpu){
        // At most one <=384 KiB page upload per refresh. Progress pending
        // rooms every third frame; fully resident scenes retain 20-frame scans.
        if(pack5Gpu.refreshView)pack5Gpu.refreshView(veilreachCamera);
        else if(frame%20===0||frame===1||
           (pack5Gpu.stats().pendingPages>0&&frame%3===0))
          pack5Gpu.refresh(eye());
        canvas.dataset.pack5MeshVertices=String(
          pack5Gpu.draw({atPos,atColor,atUv,atMat,captureWitness:Boolean(civDrawKeys)},terrainPass,setTerrainUniforms));
        const pack5Stats=pack5Gpu.stats();
        if(civVisualWitnessFrame&&civDrawKeys){civVisualWitnessFrame.pack5Drawn=pack5Gpu.drawWitness?.()??null;civVisualWitnessFrame.pack5Renderer={brickInstancedAnchors:pack5Stats.brickInstancedAnchors??0,brickInstancedDrawn:pack5Stats.brickInstancedDrawn===true,brickInstancedBytes:pack5Stats.brickInstancedBytes??0};}
        canvas.dataset.pack5VisibleInstances=String(pack5Stats.instances);
        canvas.dataset.pack5GpuBytes=String(pack5Stats.bytes);
        canvas.dataset.pack5DrawCalls=String(pack5Stats.drawCalls);
        canvas.dataset.pack5PendingPages=String(pack5Stats.pendingPages);
        canvas.dataset.pack5BudgetExcluded=String(pack5Stats.budgetExcluded);
      }else{
        canvas.dataset.pack5MeshVertices='0';
        canvas.dataset.pack5VisibleInstances='0';
        canvas.dataset.pack5GpuBytes='0';
        canvas.dataset.pack5DrawCalls='0';
        canvas.dataset.pack5PendingPages='0';
        canvas.dataset.pack5BudgetExcluded='0';
      }
      if(nonblockWorld&&!hasLiveScenery())retireLiveScenery();
      const sceneryHit=hasLiveScenery()?drawStagedScene():null;
      // Real depth-tested 40-model instancing, inside the existing WebGL pass.
      if(mobRenderer&&mobSession&&!mobRuntimeError){
        try{
        const mobDraw=mobRenderer.render(mobAcceptanceHidden?[]:visibleWorldActors(veilreachCamera.eye),{
          eye:veilreachCamera.eye,forward:veilreachCamera.forward,
          right:veilreachCamera.right,up:veilreachCamera.up,
          aspect:w/h,light:skyLight,fog:s6Mood.fog,time:now/1000,restoreProgram:terrainPass
        });
        canvas.dataset.mobActors=String(mobDraw.actors);
        canvas.dataset.mobDrawCalls=String(mobDraw.draws);
        canvas.dataset.mobGpuBytes=String(mobDraw.bytes);
        canvas.dataset.mobTotal=String(mobSession.status().counts.total);
        canvas.dataset.mobHealth=String(mobSession.status().health);
        canvas.dataset.mobSpecies=String(mobSession.status().species);
        }catch(error){
          mobRuntimeError=String(error?.message||error);
          console.error('MYTHWROUGHT CREATURE GPU PAUSED',error);
          message('Creature rendering paused safely · original terrain remains playable');
          canvas.dataset.mobActors='0';canvas.dataset.mobDrawCalls='0';
          canvas.dataset.mobSpecies='0';
        }
      }else{
        canvas.dataset.mobActors='0';canvas.dataset.mobTotal='0';
        canvas.dataset.mobDrawCalls='0';canvas.dataset.mobSpecies='0';
      }
      // Genuine transparent-water pass, only for chunks with water candidates.
      const waterChunks=[...chunks.values()].filter(c=>c.waterBuffer).concat(visibleIslandExtras);
      canvas.dataset.waterSections=String(waterChunks.length);
      let waterCulled=0,waterCulledVertices=0;
      if(waterChunks.length||institutionOverlay.status().hosts.length){
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        waterChunks.sort((a,b)=>{
          const distance=c=>((c.x*16+8-player.x)**2+(c.z*16+8-player.z)**2+
            ((c.section>0?20+(c.section-1)*16:c.section*16)-player.feet)**2);
          return distance(b)-distance(a);
        });
        for(const chunk of waterChunks){
          if(upperPlanes&&veilreachOutsideSideFrustum(upperPlanes,chunk.waterVisualBounds)){waterCulled++;waterCulledVertices+=chunk.waterCount;continue;}
          if(chunk.indexedWater&&nearbyIslandTerrain.draw(chunk.indexedWater,terrainAttributes))continue;
          drawTerrainBuffer(chunk.waterBuffer,chunk.waterCount,chunk.waterIndexBuffer,chunk.waterIndexCount);
          // Exact same stock post-cull draw, only after it returned. Never mark
          // an owner based on mesh selection alone or count a natural-water extra.
          if(civDrawKeys&&civVisualWitnessFrame?.frame===frame&&chunk.transparentOnlyUpload&&currentPrestigeQualification().active){
            const key=runtimeMeshKey(chunk.x,chunk.z,chunk.section),glError=gl.getError(),contextLost=gl.isContextLost();
            if(glError!==0||contextLost)civVisualWitnessFrame.transparentDrawFaults.push({key,glError,contextLost});
            const receipt=transparentOnlyDrawReceipt({frame,key,chunk,resident:chunks.get(key),planes:upperPlanes,drawReturned:true,glError,contextLost});
            if(receipt)civVisualWitnessFrame.transparentDrawn.push(receipt);
          }
        }
        if(institutionOverlayContext)institutionOverlay.drawTransparent(institutionOverlayContext,(buffer,count,host,owners)=>{drawTerrainBuffer(buffer,count);if(civDrawKeys&&civVisualWitnessFrame?.frame===frame){const error=gl.getError();if(error||gl.isContextLost())civVisualWitnessFrame.admittedInstitutionOverlay.drawFaults.push({phase:"transparent",host,error});else (civVisualWitnessFrame.admittedInstitutionOverlay.transparentDrawn??=[]).push(...owners);}});
        if(visibleIslandExtras.length)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      canvas.dataset.veilreachWaterCulled=String(waterCulled);
      canvas.dataset.veilreachWaterCulledVertices=String(waterCulledVertices);
      const effects=nonblockStage?.effects??worldEffects;
      const wet=combinedWorld()&&!nonblockStage?.effects?waterChunks:null;
      const drawFrostfire=!temporalSlot&&!nonblockStage&&world.base?.hasFrostfireShrines;
      if(effects||wet?.length||drawFrostfire)drawStagedEffects(now,effects,wet,drawFrostfire);
      else if(effectVertexCount){
        effectVertexCount=0;lastEffectUpload=-Infinity;
        canvas.dataset.nonblockEffects='0';canvas.dataset.nonblockEffectVertices='0';
        canvas.dataset.nonblockWaterEffects='0';
        canvas.dataset.frostfireEmitters='0';canvas.dataset.frostfireVertices='0';
      }
      // A faint world-space targeted-block outline, never a HUD covering the scene.
      const focused=help.hidden&&!sceneryHit?inspectBlockTarget(world,eye(),facing(),selected,player,selectedRotation):null;
      const focusKey=focused?.hit?.join(',')||'';
      const placeKey=focused?.canPlace?focused.adjacent.join(','):'';
      canvas.dataset.targetBlock=focusKey;
      canvas.dataset.targetPlace=placeKey;
      canvas.dataset.canPlace=String(Boolean(placeKey));
      const dungeonGate=dungeonDiscovery?.secretInteraction();
      const keyAction=dungeonDiscovery&&!g2Active()&&!nativeDimension?dungeonDiscovery.keyInteraction():null;
      const puzzle=keyAction||!dungeonDiscovery||g2Active()||nativeDimension?null:dungeonDiscovery.puzzleInteraction();
      const ambush=keyAction||puzzle||dungeonGate?null:dungeonDiscovery?.ambushInteraction();
      const coffer=keyAction||puzzle||dungeonGate||ambush?null:dungeonDiscovery?.mimicCofferInteraction(readDungeonAim());
      const reward=keyAction||puzzle||dungeonGate||ambush||coffer?null:dungeonDiscovery?.rewardInteraction();
      const hint=puzzle?.clue??(dungeonDiscovery&&!g2Active()&&!nativeDimension?dungeonDiscovery.puzzleClue():null);
      const clue=hint?hint.title+' · '+hint.clue:'';
      if(clue!==puzzleCluePrompt){
        puzzleCluePrompt=clue;
        if(clue)message(clue);
      }
      const gatePrompt=keyAction?.kind??(puzzle?'puzzle':dungeonGate?'door':ambush?'ambush':coffer?'coffer':reward?'reward':'');
      if(dungeonGatePrompt!==gatePrompt){
        dungeonGatePrompt=gatePrompt;
        if(!g2Active()){
          const place=document.getElementById('place');
          place.textContent=['key','reward'].includes(gatePrompt)?'TAKE':gatePrompt==='puzzle'?'USE':
            gatePrompt==='ambush'||gatePrompt==='coffer'?'INSPECT':gatePrompt?'OPEN':'PLACE';
          place.setAttribute('aria-label',gatePrompt==='key'?'Take dungeon key':gatePrompt==='hatch'?'Open stair hatch':
            gatePrompt==='puzzle'?'Use dungeon station':gatePrompt==='door'?'Open concealed stone door':
            gatePrompt==='ambush'?'Inspect stone alcove':gatePrompt==='coffer'?'Inspect old coffer':
            gatePrompt==='reward'?'Take dungeon reward':'Place selected block');
        }
      }
      const display=gatePrompt==='key'?'DUNGEON KEY\nTAKE KEY':gatePrompt==='hatch'?
        (keyAction.hasKey?'STAIR HATCH\nOPEN':'STAIR HATCH\nDUNGEON KEY REQUIRED'):
        gatePrompt==='puzzle'?(clue||'DUNGEON PUZZLE')+'\nUSE STATION':
        gatePrompt==='door'?(dungeonGate.locked?'CONCEALED STONE DOOR\nPUZZLE REQUIRED':'CONCEALED STONE DOOR\nOPEN'):
        gatePrompt==='ambush'?'STONE ALCOVE\nINSPECT':gatePrompt==='coffer'?'OLD COFFER\nINSPECT':
        gatePrompt==='reward'?'DUNGEON REWARD\nTAKE':sceneryHit
        ? sceneryHit.sceneId.split(':').at(-1).replaceAll('-',' ').toUpperCase()+
          ' · '+sceneryHit.distance.toFixed(1)+'m\nMINE = REMOVE SCENERY'
        : focused?.hit?
        (BLOCK_NAMES[focused.block]||world.base?.aetherwildsGatewayMaterialName?.(focused.block)||'block').toUpperCase()+' · '+focused.distance.toFixed(1)+'m'+
        '\n'+(focused.canPlace?'GOLD = BUILD SPACE':'PLACE BLOCKED'):
        'LOOK AT A BLOCK';
      if(display!==lastTargetText){
        lastTargetText=display;targetInfo.textContent=display;
        // Do not leave a previous "no target" or "blocked" warning on the
        // footer after the player successfully re-aims elsewhere.
        if(focused?.hit&&status.textContent==='Look at a nearby block')
          message('Target found · use MINE or PLACE');
        if(focused?.canPlace&&status.textContent==='Cannot place inside the player')
          message('Build space clear · choose MINE or PLACE');
      }
      const echo=help.hidden?sampleWorldEditFeedback(editFeedback,now):{key:'',vertices:new Float32Array()};
      const showHazards=help.hidden&&!exploration.isOpen();
      const trap=showHazards?(needlewalkTrap?.picture()??dungeonDiscovery?.trapPicture()):null;
      const gravity=showHazards?dungeonDiscovery?.gravityPicture():null;
      const alarm=showHazards?dungeonDiscovery?.alarmPicture():null;
      const boss=showHazards?mobSession?.dungeonBossPicture?.():null;
      const encounter=showHazards&&!mobAcceptanceHidden?mobSession?.dungeonEncounterPicture?.():null;
      if(mountForgottenDepths||needlewatchEncounter)canvas.dataset.dungeonEncounterVertices=String((encounter?.vertices.length??0)/9);
      if(mountForgottenDepths){
        canvas.dataset.dungeonTrapVertices=String((trap?.vertices.length??0)/9);
        canvas.dataset.dungeonGravityVertices=String((gravity?.vertices.length??0)/9);
        canvas.dataset.dungeonAlarmVertices=String((alarm?.vertices.length??0)/9);
        canvas.dataset.dungeonBossVertices=String((boss?.vertices.length??0)/9);
      }
      const nextOutlineKey=focusKey+'|'+placeKey+'|'+echo.key+'|'+(trap?.key??'')+'|'+(gravity?.key??'')+'|'+(alarm?.key??'')+'|'+(boss?.key??'')+'|'+(encounter?.key??'');
      if(nextOutlineKey!==outlineKey){
        outlineKey=nextOutlineKey;
        // Teal indicates the mineable target; amber marks the adjacent
        // valid placement cell. Both are world-space geometry, not HUD.
        const mine=focused?.hit?outlineVertices(focused.hit,[.44,.90,.81]):new Float32Array();
        const preview=placeKey?outlineVertices(focused.adjacent,[.97,.76,.38]):new Float32Array();
        const layers=[mine,preview,echo.vertices,trap?.vertices,gravity?.vertices,alarm?.vertices,boss?.vertices,encounter?.vertices].filter(Boolean);
        const data=new Float32Array(layers.reduce((length,vertices)=>length+vertices.length,0));
        let offset=0;
        for(const vertices of layers){data.set(vertices,offset);offset+=vertices.length;}
        gl.bindBuffer(gl.ARRAY_BUFFER,outlineBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
        outlineCount=data.length/9;
      }
      if(outlineCount){
        gl.bindBuffer(gl.ARRAY_BUFFER,outlineBuffer);
        gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
        gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
        gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
        gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
        gl.drawArrays(gl.LINES,0,outlineCount);
      }
      worldEditParticles?.draw(veilreachCamera,w,h);
      updateCompass();
      canvas.dataset.skyDrawn='true';
      canvas.dataset.cameraYaw=String(player.yaw);
      canvas.dataset.cameraPitch=String(player.pitch);
      canvas.dataset.playerX=String(player.x);
      canvas.dataset.playerZ=String(player.z);
      canvas.dataset.playerFeet=String(player.feet);
      canvas.dataset.playerGrounded=String(player.onGround);
      canvas.dataset.playerVelocityY=String(player.vY);
      canvas.dataset.playerVelocityX=String(player.vX);
      canvas.dataset.playerVelocityZ=String(player.vZ);
      canvas.dataset.playerColliding=String(collides(world,player.x,player.feet,player.z));
      canvas.dataset.lookMode=lookMode;
      canvas.dataset.precision=String(precisionHeld||keys.has('ShiftLeft')||keys.has('ShiftRight'));
      if(rendererFlightCapture){
        if(help.hidden&&!exploration.isOpen())
          rendererFlightCapture.frame(now,upperStats,upperDrawnVertices);
        else rendererFlightCapture.pause();
      }
      photoMode?.confirm();
    }
  }
  const frameDriver=new ForegroundFrameDriver(
    callback=>requestAnimationFrame(callback),id=>cancelAnimationFrame(id),draw
  );
  // iPhone Touch.identifier is stable across simultaneous fingers even if
  // WebKit drops a synthetic PointerEvent/pointer capture during another tap.
  // Keep a separate positive ID namespace for Touch Events.
  const g2TouchPointerId=t=>{
    const n=t?.identifier;
    return Number.isSafeInteger(n)&&n>-100000000&&n<100000000?
      1000000000+n:null;
  };
  // Capture is per grip: moving and aiming simultaneously never compete for one pointer.
  function pointerPad(el,update,release,g2Zone=null){
    let active=null,activeTouch=null,activePointerType=null,pointerStartedAt=-Infinity,lastX=0,lastY=0;
    function stop(){
      if(active===null)return;
      if(g2Active()&&g2Zone)g2Controls=dispatchG2Control(g2Controls,{type:'pointerup',id:active});
      heldPointers.delete(active);active=null;activeTouch=null;activePointerType=null;release();el.classList.remove('engaged');
    }
    el.addEventListener('pointerdown',e=>{
      // A second touch must never steal a held grip. Settings and background
      // transitions cannot create invisible held pointers behind the overlay.
      if(active!==null||!help.hidden||exploration.isOpen()||document.hidden)return;
      e.preventDefault();active=e.pointerId;activePointerType=e.pointerType;pointerStartedAt=e.timeStamp;
      lastX=e.clientX;lastY=e.clientY;
      heldPointers.set(active,stop);
      try{el.setPointerCapture(active);}catch(_){}
      el.classList.add('engaged');update(e,0,0,true);
      if(g2Active()&&g2Zone){
        g2ResumeControls();
        g2Controls=dispatchG2Control(g2Controls,{type:'pointerdown',id:active,zone:g2Zone});
        if(g2Zone==='move')g2Controls=dispatchG2Control(g2Controls,
          {type:'pointermove',id:active,x:joystick.x,y:joystick.y});
      }
    });
    el.addEventListener('pointermove',e=>{
      if(active!==e.pointerId)return;
      e.preventDefault();
      const dx=e.clientX-lastX,dy=e.clientY-lastY;
      lastX=e.clientX;lastY=e.clientY;update(e,dx,dy,false);
      if(g2Active()&&g2Zone){
        g2Controls=dispatchG2Control(g2Controls,{type:'pointermove',
          id:active,x:g2Zone==='move'?joystick.x:lookStick.x,
          y:g2Zone==='move'?joystick.y:lookStick.y});
      }
    });
    for(const event of ['pointerup','pointercancel']){
      el.addEventListener(event,e=>{if(active===e.pointerId)stop();});
      // iOS can release capture during a second-finger action or resize.
      // A window capture listener catches the release even if the grip
      // no longer receives its own pointerup; stop() is idempotent.
      window.addEventListener(event,e=>{if(active===e.pointerId)stop();},true);
    }
    el.addEventListener('lostpointercapture',e=>{if(activeTouch===null&&active===e.pointerId)stop();});
    // Use native WebKit Touch Events for real two-thumb iPhone grips.
    // PointerEvents on iOS can be cancelled when a second finger is added.
    el.addEventListener('touchstart',e=>{
      if(!help.hidden||exploration.isOpen()||document.hidden)return;
      const t=Array.from(e.changedTouches).find(x=>x.target&&el.contains(x.target))||
        (e.changedTouches.length===1?e.changedTouches[0]:null);
      const id=g2TouchPointerId(t);
      if(id===null)return;
      // When pointerdown precedes touchstart, promote only its first
      // near-synchronous touch, never a later second finger or mouse/pen.
      if(active!==null){
        if(activeTouch!==null||activePointerType!=='touch'||
           e.timeStamp-pointerStartedAt<0||e.timeStamp-pointerStartedAt>250)return;
        const old=active;
        if(g2Active()&&g2Zone)
          g2Controls=dispatchG2Control(g2Controls,{type:'pointerup',id:old});
        heldPointers.delete(old);active=null;activePointerType=null;
        try{el.releasePointerCapture(old);}catch(_){}
      }
      e.preventDefault();active=id;activeTouch=t.identifier;activePointerType='touch';
      lastX=t.clientX;lastY=t.clientY;
      heldPointers.set(active,stop);el.classList.add('engaged');
      update(t,0,0,true);
      if(g2Active()&&g2Zone){
        g2ResumeControls();
        g2Controls=dispatchG2Control(g2Controls,{type:'pointerdown',id:active,zone:g2Zone});
        if(g2Zone==='move')g2Controls=dispatchG2Control(g2Controls,
          {type:'pointermove',id:active,x:joystick.x,y:joystick.y});
      }
    },{passive:false});
    window.addEventListener('touchmove',e=>{
      if(activeTouch===null)return;
      const t=Array.from(e.touches).find(x=>x.identifier===activeTouch);
      if(!t)return;
      e.preventDefault();
      const dx=t.clientX-lastX,dy=t.clientY-lastY;
      lastX=t.clientX;lastY=t.clientY;update(t,dx,dy,false);
      if(g2Active()&&g2Zone)
        g2Controls=dispatchG2Control(g2Controls,{type:'pointermove',
          id:active,x:g2Zone==='move'?joystick.x:lookStick.x,
          y:g2Zone==='move'?joystick.y:lookStick.y});
    },{passive:false});
    for(const kind of ['touchend','touchcancel'])window.addEventListener(kind,e=>{
      if(activeTouch!==null&&Array.from(e.changedTouches)
        .some(t=>t.identifier===activeTouch))stop();
    },true);
    return stop;
  }
  const movementPad=document.getElementById('movePad'),knob=document.getElementById('moveKnob');
  const consoleFrame=document.querySelector('.console');
  const sizeSelect=document.getElementById('controlSize');
  sizeSelect.value=controlSize;
  function updateControllerLayout(){
    // Mobile viewport units can lag behind orientation/Chrome emulation resize.
    // Pin the physical console to the visible viewport height before sizing grips.
    const visibleHeight=Math.max(1,Math.floor(window.visualViewport?.height||window.innerHeight));
    consoleFrame.style.setProperty('--console-height',visibleHeight+'px');
    const style=getComputedStyle(consoleFrame);
    const inset=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0);
    const width=Math.max(280,consoleFrame.getBoundingClientRect().width-inset);
    const grip=calculateGripWidth(width,consoleFrame.getBoundingClientRect().height,controlSize);
    consoleFrame.style.setProperty('--grip-width',grip+'px');
    canvas.dataset.gripWidth=String(grip);
  }
  sizeSelect.addEventListener('change',()=>{
    controlSize=normalizeControlSize(sizeSelect.value);
    try{localStorage.setItem(CONTROL_SIZE_KEY,controlSize);}catch(_){}
    updateControllerLayout();
  });
  window.addEventListener('resize',updateControllerLayout,{passive:true});
  window.visualViewport?.addEventListener('resize',updateControllerLayout,{passive:true});
  updateControllerLayout();
  const cameraPad=document.getElementById('lookPad'),cameraKnob=document.getElementById('lookKnob');
  function padPosition(el,e){
    const r=el.getBoundingClientRect();
    return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2,radius:Math.max(1,Math.min(r.width,r.height)*.36)};
  }
  pointerPad(movementPad,e=>{
    if(!help.hidden)return;
    const p=padPosition(movementPad,e);
    const next=normalizedStick(p.x,p.y,p.radius);
    joystick.x=touchMovementX(next.x);joystick.y=next.y;
    const travel=Math.max(0,(movementPad.clientWidth-knob.offsetWidth)/2-7);
    knob.style.transform='translate('+Math.round(next.x*travel)+'px,'+Math.round(next.y*travel)+'px)';
  },()=>{joystick.x=joystick.y=0;knob.style.transform='';},'move');
  pointerPad(cameraPad,(e,dx,dy,initial)=>{
    if(!help.hidden)return;
    if(lookMode==='stick'){
      const p=padPosition(cameraPad,e);
      const next=normalizedStick(p.x,p.y,p.radius,.1);
      lookStick.x=touchCameraX(next.x);lookStick.y=next.y;
      const travel=Math.max(0,(cameraPad.clientWidth-cameraKnob.offsetWidth)/2-7);
      cameraKnob.style.transform='translate('+Math.round(next.x*travel)+'px,'+Math.round(next.y*travel)+'px)';
    }else if(!initial){
      const d=safePointerDelta(dx,dy);
      look(touchCameraX(d.x),d.y);
    }
  },()=>{lookStick.x=lookStick.y=0;cameraKnob.style.transform='';},'look');
  const precisionButton=document.getElementById('precision');
  let precisionPointer=null,precisionTouchId=null;
  function releasePrecision(e){
    if(precisionPointer===null||(e&&e.pointerId!==precisionPointer))return;
    precisionPointer=null;precisionTouchId=null;precisionHeld=false;
    precisionButton.classList.remove('held');
  }
  precisionButton.addEventListener('pointerdown',e=>{
    // Retain the first precision finger until it actually releases.
    // Otherwise a second touch overwrites its ID and leaves AIM stuck.
    if(precisionPointer!==null||!help.hidden||exploration.isOpen()||document.hidden)return;
    e.preventDefault();precisionPointer=e.pointerId;precisionHeld=true;
    precisionButton.classList.add('held');
    try{precisionButton.setPointerCapture(e.pointerId);}catch(_){}
  });
  for(const event of ['pointerup','pointercancel']){
    precisionButton.addEventListener(event,releasePrecision);
    window.addEventListener(event,releasePrecision,true);
  }
  precisionButton.addEventListener('lostpointercapture',releasePrecision);
  // Preserve the owning touch across Safari pointer-capture interruptions.
  // TouchEnd identifies the finger even if the matching pointerup is lost.
  precisionButton.addEventListener('touchstart',e=>{
    // touchstart precedes pointerdown on Chromium/Safari. Remember the first
    // finger before a second touch can race into the AIM button.
    if(precisionTouchId===null&&help.hidden&&!exploration.isOpen()&&!document.hidden&&e.changedTouches.length)
      precisionTouchId=e.changedTouches[0].identifier;
  },{passive:true});
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,e=>{
    if(precisionTouchId!==null&&Array.from(e.changedTouches)
      .some(t=>t.identifier===precisionTouchId))releasePrecision();
  },true);
  function cancelAllPointers(){
    mobSession?.cancelWeaponAction?.();
    for(const stop of [...heldPointers.values()])stop();
    lookStick.x=lookStick.y=0;
    precisionPointer=null;precisionTouchId=null;precisionHeld=false;
    keys.clear();joystick.x=joystick.y=0;
    jumpQueued=false;drag=null;
    precisionButton.classList.remove('held');
    cameraKnob.style.transform='';knob.style.transform='';
    g2Pause('Touch interrupted; hover safely');
  }
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&help.hidden&&!exploration.isOpen()&&!document.hidden){drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,button:e.button};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {x:dx,y:dy}=safePointerDelta(e.clientX-drag.x,e.clientY-drag.y);
    if(Math.abs(dx)+Math.abs(dy)>1)drag.moved=true;
    look(dx,dy,.006);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{if(drag&&drag.id===e.pointerId){if(!g2Active()&&!drag.moved&&help.hidden&&!exploration.isOpen()&&!document.hidden)edit(drag.button===2?'place':'mine');drag=null;}});
  // Interrupted mouse drags must not become delayed mine/place actions.
  canvas.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)drag=null;});
  canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('keydown',e=>{
    // Do not steal arrows, space or WASD from accessibility controls and form fields.
    if(!isWorldControlTarget(e.target,e)||!help.hidden||exploration.isOpen()||document.hidden)return;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
    if(g2Active()){
      g2ResumeControls();
      g2Controls=dispatchG2Control(g2Controls,{type:'key',code:e.code,pressed:true});
      if(['KeyQ','KeyE','Space'].includes(e.code))e.preventDefault();
    }else if(e.code==='Space'&&!e.repeat)jump();
    keys.add(e.code);
  });
  document.addEventListener('keyup',e=>{
    keys.delete(e.code);
    if(g2Active())g2Controls=dispatchG2Control(g2Controls,
      {type:'key',code:e.code,pressed:false});
  });
  window.addEventListener('blur',cancelAllPointers);
  document.addEventListener('visibilitychange',()=>{
    miningTrace?.resetContinuity();
    if(document.hidden){
      worldEditSound?.suspend();
      worldEditParticles?.pause();
      cameraEffects?.reset();
      clearPrivateCast();
      frameDriver.pause();
      frameHistory.frame(performance.now(),false);
      rendererFlightCapture?.pause();
      cancelAllPointers();
      if(mirrorEnabled&&pendingMirrors.size)flushMirror();
    }else if(!graphicsLost){
      if(canvas.dataset.mobWriter==='busy'&&usesMobWriterLease())resetLiveMobSession();
      lastFrame=performance.now(); // never simulate hidden time as movement
      frameDriver.resume();
    }
  });
  const lookModeSelect=document.getElementById('lookMode');
  lookModeSelect.value=lookMode;
  lookModeSelect.addEventListener('change',()=>{
    lookMode=selectedLookMode(lookModeSelect.value);
    lookStick.x=lookStick.y=0;cameraKnob.style.transform='';
    try{localStorage.setItem(LOOK_MODE_KEY,lookMode);}catch(_){}
  });
  const sensitivitySlider=document.getElementById('lookSensitivity');
  const sensitivityValue=document.getElementById('lookValue');
  function syncSensitivity(){
    sensitivitySlider.value=String(Math.round(sensitivity*100));
    sensitivityValue.textContent=Math.round(sensitivity*100)+'%';
  }
  syncSensitivity();
  sensitivitySlider.addEventListener('input',()=>{
    sensitivity=Math.max(.5,Math.min(1.8,Number(sensitivitySlider.value)/100));
    syncSensitivity();
    try{localStorage.setItem(CAMERA_PREF,String(Math.round(sensitivity*100)));}catch(_){}
  });
  // A mode-changing LAND pointerdown must consume its own subsequent click.
  // Otherwise a delayed click could activate ordinary Explore JUMP after landing.
  const g2ConsumedClicks=new Map();
  // Safari can suppress a synthesized click on a second touch while the
  // movement pad holds pointer capture. Execute touch actions on pointerdown,
  // but preserve click for mouse, keyboard and accessibility activation.
  function bindGameplayAction(id,action){
    const button=document.getElementById(id);
    let lastTouchAt=-Infinity;
    button.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch')return;
      e.preventDefault();
      // A flight-mode tap may switch to Explore before Safari emits click.
      if(g2Active()){
        lastTouchAt=e.timeStamp;
        g2ConsumedClicks.set(id,lastTouchAt);
        return;
      }
      // A queued iOS touch must not edit the world behind settings or on app suspension.
      if(!help.hidden||exploration.isOpen()||document.hidden||button.disabled)return;
      lastTouchAt=e.timeStamp;
      action();
    });
    button.addEventListener('click',e=>{
      const consumed=g2ConsumedClicks.get(id);
      if(consumed!==undefined&&(e.pointerType==='touch'||
         e.sourceCapabilities?.firesTouchEvents===true||
         (e.timeStamp-consumed>=0&&e.timeStamp-consumed<1500))){
        g2ConsumedClicks.delete(id);
        e.preventDefault();return;
      }
      g2ConsumedClicks.delete(id);
      if(lastTouchAt!==-Infinity&&(e.pointerType==='touch'||
         e.sourceCapabilities?.firesTouchEvents===true||
         (e.timeStamp-lastTouchAt>=0&&e.timeStamp-lastTouchAt<1500))){
        e.preventDefault();
        return;
      }
      if(!help.hidden||exploration.isOpen()||document.hidden||button.disabled||g2Active()){e.preventDefault();return;}
      action();
    });
  }
  // Single tap preserves normal JUMP; double-tap toggles Creative Flight.
  // iPhone touch uses pointerdown because another thumb may suppress click.
  const G2_JUMP_DOUBLE_TAP_MS=650;
  let lastG2JumpReleaseAt=-Infinity;
  function g2JumpTap(now=performance.now()){
    // Measure between the previous finger RELEASE and the new PRESS.
    // Under a busy mobile GPU one touch can be held/processed for >500ms;
    // press-to-press timing incorrectly treats a genuine double tap as two singles.
    const gap=now-lastG2JumpReleaseAt;
    if(g2CreativeEnabled&&gap>=0&&gap<=G2_JUMP_DOUBLE_TAP_MS){
      lastG2JumpReleaseAt=-Infinity;
      if(g2Active())g2Land();else g2Start();
      return true;
    }
    if(!g2Active())jump();
    return false;
  }
  function g2BindJumpToggle(){
    const button=document.getElementById('jump');
    let lastTouchAt=-Infinity,activeTouch=null,doubleForTouch=false;
    button.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch')return;
      e.preventDefault();
      if(activeTouch!==null||!help.hidden||exploration.isOpen()||
         document.hidden||graphicsLost||button.disabled)return;
      activeTouch=e.pointerId;
      lastTouchAt=e.timeStamp;
      doubleForTouch=g2JumpTap(e.timeStamp);
    });
    const finishTouch=e=>{
      if(activeTouch===null||e.pointerId!==activeTouch)return;
      // A completed second tap is consumed: its release cannot become the
      // first half of an accidental third toggle.
      if(e.type==='pointerup'&&!doubleForTouch)
        lastG2JumpReleaseAt=e.timeStamp;
      if(e.type!=='pointerup')lastG2JumpReleaseAt=-Infinity;
      activeTouch=null;doubleForTouch=false;
    };
    for(const kind of ['pointerup','pointercancel']){
      button.addEventListener(kind,finishTouch);
      window.addEventListener(kind,finishTouch,true);
    }
    window.addEventListener('blur',()=>{
      activeTouch=null;doubleForTouch=false;lastG2JumpReleaseAt=-Infinity;
    });
    button.addEventListener('click',e=>{
      // Touch click may arrive many frames late with detail=0; never count twice.
      const since=e.timeStamp-lastTouchAt;
      if(lastTouchAt!==-Infinity&&(e.pointerType==='touch'||
          e.sourceCapabilities?.firesTouchEvents===true||(since>=0&&since<1500))){
        e.preventDefault();return;
      }
      if(!help.hidden||exploration.isOpen()||document.hidden||
         graphicsLost||button.disabled){e.preventDefault();return;}
      const doubled=g2JumpTap(e.timeStamp);
      // Non-touch clicks have no touch pointerup; their activation is the
      // completed tap for mouse/keyboard accessibility.
      if(!doubled)lastG2JumpReleaseAt=e.timeStamp;
    });
  }
  g2BindJumpToggle();
  bindGameplayAction('dig',()=>edit('mine'));
  bindGameplayAction('place',()=>edit('place'));
  // Held flight actions are NEVER generic MINE/PLACE/JUMP actions.
  // Pointerdown is necessary on iPhone while another thumb holds its pad.
  function g2BindHold(id,zone){
    const button=document.getElementById(id);
    let active=null,activeTouch=null,activePointerType=null,pointerStartedAt=-Infinity,lastTouch=-Infinity;
    const release=e=>{
      if(active===null||(e&&e.pointerId!==active))return;
      if(g2Active())g2Controls=dispatchG2Control(g2Controls,{type:'pointerup',id:active});
      if(zone==='up'||zone==='down')g2TouchVertical[zone]=false;
      active=null;activeTouch=null;activePointerType=null;
    };
    button.addEventListener('pointerdown',e=>{
      if(!g2Active()||!help.hidden||exploration.isOpen()||document.hidden||
         graphicsLost||button.disabled||active!==null)return;
      e.preventDefault();active=e.pointerId;activePointerType=e.pointerType;
      pointerStartedAt=e.timeStamp;
      lastTouch=e.timeStamp;g2ConsumedClicks.set(id,lastTouch);
      g2ResumeControls();
      g2Controls=dispatchG2Control(g2Controls,{type:'pointerdown',id:active,zone});
      if(zone==='up'||zone==='down')g2TouchVertical[zone]=true;
      try{button.setPointerCapture(active);}catch(_){}
      // A quick tap may start/end between frames. One immediate bounded,
      // physically checked step guarantees an UP/DOWN response on iPhone.
      // Keeping the pointer owned continues movement while held.
      if(zone==='up'||zone==='down')g2Move(.05);
    });
    // iPhone WebKit may suppress PointerEvents for another finger; use the
    // stable native touch identifier for independent UP/DOWN hold tracking.
    button.addEventListener('touchstart',e=>{
      if(!g2Active()||!help.hidden||exploration.isOpen()||document.hidden||
         graphicsLost||button.disabled)return;
      const t=Array.from(e.changedTouches).find(x=>x.target&&button.contains(x.target))||
        (e.changedTouches.length===1?e.changedTouches[0]:null);
      const touchId=g2TouchPointerId(t);
      if(touchId===null)return;
      if(active!==null){
        if(activeTouch!==null||activePointerType!=='touch'||
           e.timeStamp-pointerStartedAt<0||e.timeStamp-pointerStartedAt>250)return;
        const old=active;release({pointerId:old});
        try{button.releasePointerCapture(old);}catch(_){}
      }
      e.preventDefault();active=touchId;activeTouch=t.identifier;activePointerType='touch';
      lastTouch=e.timeStamp;g2ConsumedClicks.set(button.id,lastTouch);
      g2ResumeControls();
      g2Controls=dispatchG2Control(g2Controls,{type:'pointerdown',id:active,zone});
      if(zone==='up'||zone==='down')g2TouchVertical[zone]=true;
      if(zone==='up'||zone==='down')g2Move(.05);
    },{passive:false});
    for(const kind of ['touchend','touchcancel'])window.addEventListener(kind,e=>{
      if(activeTouch!==null&&Array.from(e.changedTouches)
        .some(t=>t.identifier===activeTouch))release();
    },true);
    for(const type of ['pointerup','pointercancel']){
      button.addEventListener(type,release);
      window.addEventListener(type,release,true);
    }
    button.addEventListener('lostpointercapture',e=>{if(activeTouch===null&&active===e.pointerId)release(e);});
    button.addEventListener('click',e=>{
      if(!g2Active())return;
      e.preventDefault();
      if(lastTouch!==-Infinity&&(e.pointerType==='touch'||
          e.sourceCapabilities?.firesTouchEvents===true||
          (e.timeStamp-lastTouch>=0&&e.timeStamp-lastTouch<1500)))return;
      // Accessible keyboard activation: a single small UP/DOWN nudge;
      // keyboard Q/E continue to supply sustained motion.
      if(!g2Ready({x:player.x,y:player.feet,z:player.z}))return;
      const action=zone==='up'?1:-1;
      try{
        const r=planG2FlightStep(g2Flight,{dt:.05,vertical:action,
          yaw:player.yaw,pitch:player.pitch},g2Host());
        if(!r.state.blocked&&g2Ready(r.state.position)&&g2Clear(r.state.position)){
          g2Flight=r.state;player.feet=r.state.position.y;
          player.onGround=false;player.vX=player.vY=player.vZ=0;
        }
      }catch(_){g2Pause('Keyboard flight nudge refused safely');}
    });
  }
  g2BindHold('dig','down');g2BindHold('place','up');
  const pack5Enabled=document.getElementById('pack5Enabled'),
    pack5Family=document.getElementById('pack5Family'),
    pack5Variant=document.getElementById('pack5Variant'),
    pack5Status=document.getElementById('pack5Status');
  function refreshPack5Variants(){
    if(!pack5Builder)return;
    const item=pack5Builder.layer.catalog.find(x=>x.symbolicId===pack5Family.value);
    pack5Variant.replaceChildren();
    for(const variant of (item?.variants||[])){
      const option=document.createElement('option');
      option.value=variant;option.textContent=variant.replaceAll('-',' ');
      pack5Variant.append(option);
    }
  }
  pack5Family.addEventListener('change',refreshPack5Variants);
  let pack5LoadPromise=null,pack5LoadWorld=null;
  function pendingConstructionEdit(){
    if(caveSession||temporalSlot)return null;
    const blocker=savedPack5EditBlocker(localStorage,world,{mounted:Boolean(pack5Builder),
      loading:pack5LoadWorld===world&&Boolean(pack5LoadPromise),failure:pack5LoadFailure?.kind});
    const blockedAt=pack5LoadFailure?.position;
    const clearAttempt=blocker?.state==='retry'&&
      (blockedAt[0]!==player.x||blockedAt[1]!==player.feet||blockedAt[2]!==player.z);
    if(blocker?.state==='pending'||clearAttempt)void restoreSavedPack5Scene();
    return blocker?.reason??null;
  }
  async function ensurePack5Loaded(){
    if(pack5Builder)return true;
    if(pack5LoadPromise&&pack5LoadWorld===world)return pack5LoadPromise;
    const requestedWorld=world;
    pack5LoadFailure=null;
    const current=(async()=>{
      const [{createPack5LiveAdapter},{createPack5GpuStream}]=await Promise.all([
        import('./pack5-integration/live-adapter.mjs'),
        import('./pack5-integration/terrain-buffer.mjs')
      ]);
      if(world!==requestedWorld)return false;
      const manualOptions={rebuild:refreshManual14Cells,allowCompactPack1:alphaPreview};
      const mountManual14=prepareManual14MasonryRecovery(world,localStorage,manual14,manualOptions);
      const recoveredUpper=new Set();
      // Cold restore keeps every upper chunk private until both physical owners are ready.
      let mounting=true;
      const candidate=createPack5LiveAdapter(world,{storage:localStorage,mountManual14,upperRebuild(next,affected){
        if(mounting){for(const key of affected)recoveredUpper.add(key);}
        else rebuildUpperPack5(next,affected);
      }});
      const box=[player.x-.28,player.feet,player.z-.28,
        player.x+.28,player.feet+1.78,player.z+.28];
      if(candidate.layer.collidesPack5(box)||candidate.restoredManual14?.collision(box))
        throw Object.assign(Error('Stored furnishing overlaps player. Move clear before loading.'),{pack5PlayerOverlap:true});
      let selectPartition=constructionLease()?.miragePartitionBinding?.(requestedWorld,candidate.layer)??null;
      if(!selectPartition && requestedWorld.seed===167826651 && candidate.layer.count()===3160){
        const {readBankArcadePriority}=await import('./civilization/bank-arcade-priority.mjs');
        selectPartition=await readBankArcadePriority(requestedWorld,candidate.layer,globalThis.indexedDB,
          ()=>world===requestedWorld);
        if(world!==requestedWorld)return false;
      }
      const bricks=constructionLease()?.barracksBrickBinding?.(requestedWorld,candidate.layer);
      const stream=bricks?await import('./civilization/barracks-brick-stream.mjs'):null;
      const desert=await import('./civilization/desert-stream.mjs');
      if(world!==requestedWorld)return false;
      const ordinary=()=>createPack5GpuStream(gl,candidate.layer,{includeRecord:row=>row.anchor[1]<20,selectPartition});
      const manualCandidate=candidate.restoredManual14?.layer??requestedWorld.manual14Layer;
      const renderer=bricks?stream.createBarracksBrickStream(gl,candidate.layer,bricks,brickRoofForUpload):
        desert.desertStream(gl,requestedWorld,manualCandidate,candidate.layer,brickRoofForUpload,ordinary,createShelterSourceRevision(requestedWorld));
      if(world!==requestedWorld){renderer.dispose();return false;}
      // Stage standalone furniture before publishing or rebuilding any combined terrain.
      try{renderer.refresh(eye());}
      catch(error){renderer.dispose();throw error;}
      const priorManual14=manual14;
      function abandonMount(){
        manual14=priorManual14;world.manual14Layer=priorManual14.layer;
        manual14MeshCache.clear();
        world.pack5Layer=null;world.pack5Collision=null;
        pack5Builder=null;pack5Gpu=null;
        renderer.dispose();
      }
      pack5Builder=candidate;pack5Gpu=renderer;
      world.pack5Collision=box=>candidate.collision(box);
      world.pack5Layer=candidate.layer;
      const cells=[];
      if(candidate.restoredManual14){
        manual14=candidate.restoredManual14;
        world.manual14Layer=manual14.layer;
        for(const row of manual14.layer.entries())cells.push(row.at);
      }
      if(candidate.restoredManual14||recoveredUpper.size){
        for(const key of recoveredUpper){
          const [cx,cz,index]=key.slice(4).split(',').map(Number);
          cells.push([cx*CHUNK_SIZE,runtimeSectionBounds(index+1).minY,cz*CHUNK_SIZE]);
        }
        try{refreshManual14Cells(cells);}
        catch(error){abandonMount();throw error;}
      }
      mounting=false;
      if(candidate.restoredManual14){
        const status=document.getElementById('manual14Status');
        if(status)status.textContent='Ready · '+manual14.layer.size()+' saved shaped Pack 1/4 pieces for seed '+world.seed;
      }
      if(developmentHost?.connectDesertCityResidents&&!desertCityResidents.length){
        void developmentHost.connectDesertCityResidents(requestedWorld).then(residents=>{
          if(world!==requestedWorld||!residents.length||desertCityResidents.length)return;
          desertCityResidents=residents;
          civCitizens.push(...residents);
          resetLiveMobSession();
          restartMobRenderer();
        });
      }
      if(villagePlayLease?.isCurrent()&&requestedWorld.base?.generationProfile?.generator===WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR){
        void import('./civilization/desert-city-resident.mjs').then(({isOriginalDesertCity})=>{
          if(world===requestedWorld&&isOriginalDesertCity(requestedWorld))resetLiveMobSession();
        }).catch(()=>{});
      }
      pack5Family.replaceChildren();
      for(const f of candidate.layer.catalog){
        const option=document.createElement('option');
        option.value=f.symbolicId;option.textContent=f.symbolicId+' · '+f.name;
        pack5Family.append(option);
      }
      refreshPack5Variants();
      return true;
    })();
    pack5LoadWorld=requestedWorld;pack5LoadPromise=current;
    try{return await current;}
    catch(error){
      if(world===requestedWorld&&pack5LoadPromise===current)
        pack5LoadFailure=error?.pack5PlayerOverlap
          ? {kind:'player-overlap',position:[player.x,player.feet,player.z]} : {kind:'unavailable'};
      throw error;
    }finally{
      if(pack5LoadPromise===current){pack5LoadPromise=null;pack5LoadWorld=null;}
    }
  }
  async function restoreSavedPack5Scene(){
    if(caveSession||temporalSlot||storageReadOnly||pack5Builder)return;
    const requestedWorld=world;
    const blocker=savedPack5EditBlocker(localStorage,requestedWorld,{mounted:false});
    if(!blocker)return;
    if(blocker.state==='protected'){pack5Status.textContent=blocker.reason;return;}
    try{
      if(await ensurePack5Loaded()&&world===requestedWorld&&!pack5Mode)
        pack5Status.textContent='Saved Pack 5 furniture restored and physically solid · editing OFF.';
    }catch(error){
      if(world!==requestedWorld)return;
      pack5Status.textContent=error?.pack5PlayerOverlap
        ? 'Move clear of the saved furniture, then retry the edit.'
        : 'Pack 5 stored data protected and not loaded: '+String(error.message||error);
    }
  }
  pack5Enabled.addEventListener('change',async()=>{
    const activation=++pack5ToggleEpoch;
    creativePack5Owned=false;
    if(caveSession){
      pack5Enabled.checked=false;pack5Mode=false;
      pack5Status.textContent='Cave World keeps a separate voxel-only profile; shaped furnishings are available in ordinary worlds.';
      return;
    }
    if(!pack5Enabled.checked){
      pack5Mode=false;
      pack5Status.textContent='Editing off. Placed Pack 5 pieces remain rendered and solid.';
      return;
    }
    try{
      const loaded=await ensurePack5Loaded();
      if(!loaded||!pack5Enabled.checked||activation!==pack5ToggleEpoch)return;
      pack5Mode=true;creativeSpawnSpecies=null;
      creativeInventory?.syncSelection();
      pack5Status.textContent='Pack 5 ON · MINE/PLACE edit shaped furniture · '+
        pack5Builder.layer.count()+' pieces in verified separate seed sidecar.';
    }catch(error){
      if(activation!==pack5ToggleEpoch)return;
      pack5Mode=false;pack5Enabled.checked=false;
      pack5Status.textContent='Pack 5 unavailable; original saves preserved: '+
        String(error.message||error);
    }
  });
  document.getElementById('pack5Export').addEventListener('click',()=>{
    if(!pack5Builder){
      pack5Status.textContent='No loaded Pack 5 construction to export.';
      return;
    }
    try{
      const raw=JSON.stringify(pack5Builder.snapshot(),null,2);
      const href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=href;link.download='mythwrought-pack5-seed-'+world.seed+'.json';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(href),1500);
      pack5Status.textContent='Separate Pack 5 JSON export prepared; schema-1 world untouched.';
    }catch(error){
      pack5Status.textContent='Pack 5 export unavailable; original sidecar preserved: '+String(error);
    }
  });
  const pack5ImportFile=document.getElementById('pack5ImportFile');
  document.getElementById('pack5Import').addEventListener('click',()=>{
    if(caveSession){
      pack5Status.textContent='Cave World cannot import Pack5 sidecars; existing ordinary-world builds are protected.';
      return;
    }
    if(storageReadOnly){
      pack5Status.textContent='Protected world read-only; Pack 5 import blocked';
      return;
    }
    pack5ImportFile.click();
  });
  pack5ImportFile.addEventListener('change',async e=>{
    const file=e.target.files?.[0];
    try{
      if(!file||storageReadOnly)return;
      if(caveSession)throw Error('Pack 5 import cannot write into the protected Cave World profile');
      if(file.size>2*1024*1024)throw Error('Pack 5 JSON exceeds 2 MiB limit');
      const raw=await file.text(),data=JSON.parse(raw),requestedWorld=world;
      if(!data||data.format!=='mythwrought.pack5.builder-layer.v1'||
          data.seed!==world.seed||!Array.isArray(data.entries))
        throw Error('Not a Pack 5 sidecar for the current world seed');
      if(!await ensurePack5Loaded()||world!==requestedWorld)
        throw Error('World changed while preparing Pack 5 import');
      if(!window.confirm('Replace Pack 5 furnishings for world '+world.seed+
          ' with '+data.entries.length+' pieces? This does not edit terrain.'))
        return;
      if(world!==requestedWorld)throw Error('World changed before import');
      const playerBox=[player.x-.28,player.feet,player.z-.28,
        player.x+.28,player.feet+1.78,player.z+.28];
      const result=pack5Builder.importJson(raw,{confirmReplace:true,playerBox});
      pack5Gpu.refresh(eye());
      pack5Status.textContent='Pack 5 import saved: '+result.count+
        ' pieces. Prior primary preserved in sidecar backup.';
    }catch(error){
      pack5Status.textContent='Pack 5 import rejected; original saves retained: '+
        String(error.message||error);
    }finally{e.target.value='';}
  });
  const pack2List=document.getElementById('pack2Materials');
  for(const id of PACK2_LIVE_IDS){
    const b=document.createElement('button');
    b.type='button';b.dataset.block=String(id);b.textContent=id+' · '+PACK2_LIVE_NAMES[id];
    b.setAttribute('aria-pressed','false');pack2List.append(b);
  }
  const pack2StateText=document.getElementById('pack2StateText');
  function updatePack2SelectionUI(){
    world.nextPack2State=pack2Selection;
    const s=pack2Selection;
    pack2StateText.textContent=s?
      PACK2_LIVE_NAMES[s.id]+' · '+
      (s.rotation===undefined?'':('rotation '+s.rotation*90+'° · '))+
      (s.variant===undefined?'':(s.variant+' · '))+
      (s.open===undefined?'':(s.open?'open · ':'closed · '))+
      (s.level===undefined?'':('water level '+s.level+' · '+s.flow)):
      'Select a Pack 2 material to adjust its physical placement state.';
  }
  // The full biome130 palette lives in the existing scrollable settings sheet,
  // NOT in the independent two-thumb control rails or over the game viewport.
  const physicalPalette=document.createElement('div');
  physicalPalette.className='looksetting';
  const physicalLabel=document.createElement('label');
  physicalLabel.htmlFor='biome130Select';
  physicalLabel.textContent='AUTOMATION BIOME BLOCKS · '+BIOME130_REGISTERED_IDS.length+' PHYSICAL MATERIALS';
  const biomeSelect=document.createElement('select');
  biomeSelect.id='biome130Select';
  biomeSelect.setAttribute('aria-label','Biome construction block');
  const emptyChoice=document.createElement('option');
  emptyChoice.value='';emptyChoice.textContent='Select a biome construction material';
  biomeSelect.append(emptyChoice);
  for(const [title,start,end] of [['Desert',1,15],['Snow',16,30],['Enchanted forest',31,45],['Mountains',46,60],['Ancient ruins',61,70],['Underground civilization',71,80],['Dungeon hardware',81,90],['Biome architecture',91,100],['Natural stone',101,112],['Raw logs',113,121],['Natural foliage',122,130]]){
    const group=document.createElement('optgroup');group.label=title;
    for(const id of BIOME130_REGISTERED_IDS){
      const ordinal=id-255;if(ordinal<start||ordinal>end)continue;
      const opt=document.createElement('option');
      opt.value=String(id);opt.textContent=String(ordinal).padStart(3,'0')+' · '+biome130Block(id).name;
      group.append(opt);
    }
    biomeSelect.append(group);
  }
  const turnLabel=document.createElement('label');
  turnLabel.htmlFor='biome130Rotation';
  turnLabel.textContent='Block orientation';
  const biomeRotation=document.createElement('select');
  biomeRotation.id='biome130Rotation';biomeRotation.setAttribute('aria-label','Biome block rotation');
  for(const [rotation,name] of ['North','East','South','West'].entries()){
    const opt=document.createElement('option');opt.value=String(rotation);opt.textContent=name;
    biomeRotation.append(opt);
  }
  physicalPalette.append(physicalLabel,biomeSelect,turnLabel,biomeRotation);
  const moreBlockArea=help.querySelector('[data-block="8"]')?.closest('.looksetting');
  if(moreBlockArea?.parentElement)moreBlockArea.insertAdjacentElement('afterend',physicalPalette);
  else document.getElementById('advancedTools').append(physicalPalette);
  biomeRotation.addEventListener('change',()=>{
    selectedRotation=Number(biomeRotation.value);
    if(BIOME130_REGISTERED_IDS.includes(selected))
      message('Selected '+biome130Block(selected).name+' · '+biomeRotation.selectedOptions[0].textContent);
  });
  function clearCreativePlacementOverride(){
    creativeSpawnSpecies=null;
    if(g2CreativeEnabled){pack5ToggleEpoch++;pack5Mode=false;pack5Enabled.checked=false;creativePack5Owned=false;}
  }
  biomeSelect.addEventListener('change',()=>{
    const chosen=Number(biomeSelect.value);
    if(!BIOME130_REGISTERED_IDS.includes(chosen))return;
    clearCreativePlacementOverride();
    selected=chosen;selectedRotation=Number(biomeRotation.value);
    manual14Select.value='';pack3Palette.clear();pack2Selection=null;world.nextPack2State=null;
    document.getElementById('pack2StateText').textContent='Select a Pack 2 block to adjust its state.';
    document.querySelectorAll('[data-block]').forEach(q=>{
      q.classList.remove('selected');q.setAttribute('aria-pressed','false');
    });
    message('Selected '+biome130Block(selected).name+' · PLACE to build, MINE to remove');
  });
  const manual14Panel=document.createElement('div');
  manual14Panel.className='looksetting';
  manual14Panel.setAttribute('aria-label','Manual Block Packs 1 and 4');
  const manual14Heading=document.createElement('h2');
  manual14Heading.className='audit-title';
  manual14Heading.textContent='MANUAL BLOCK PACKS 1 & 4 · 53 PHYSICAL VARIANTS';
  const manual14Label=document.createElement('label');
  manual14Label.htmlFor='manual14Select';manual14Label.textContent='Shaped construction material';
  const manual14Select=document.createElement('select');
  manual14Select.id='manual14Select';
  const empty14=document.createElement('option');empty14.value='';
  empty14.textContent='Select a physical Block Pack 1/4 asset';
  manual14Select.append(empty14);
  for(const pack of [1,4]){
    const group=document.createElement('optgroup');
    group.label=pack===1?'Pack 1 · masonry, stone, flora':'Pack 4 · windows, lights, furnishings';
    for(const asset of MANUAL_FIVE_PACK_CATALOG.filter(x=>x.pack===pack)){
      const option=document.createElement('option');
      option.value=String(asset.numericId);
      option.textContent=asset.numericId+' · '+(asset.name||asset.symbol);
      group.append(option);
    }
    manual14Select.append(group);
  }
  const manual14RotateLabel=document.createElement('label');
  manual14RotateLabel.htmlFor='manual14Rotate';
  manual14RotateLabel.textContent='Shaped material orientation';
  const manual14Rotate=document.createElement('select');
  manual14Rotate.id='manual14Rotate';
  for(const [i,name] of ['North','East','South','West'].entries()){
    const option=document.createElement('option');option.value=String(i);option.textContent=name;
    manual14Rotate.append(option);
  }
  const manual14UpperLabel=document.createElement('label');
  manual14UpperLabel.htmlFor='manual14Upper';
  const manual14Upper=document.createElement('input');
  manual14Upper.type='checkbox';manual14Upper.id='manual14Upper';
  manual14UpperLabel.append(manual14Upper,document.createTextNode(' Upper slab/stair variant (IDs 15/16)'));
  const manual14Status=document.createElement('p');
  manual14Status.id='manual14Status';manual14Status.className='controlhint';
  manual14Status.setAttribute('role','status');
  manual14Status.textContent='Shaped objects save separately by seed; original world save stays schema-1.';
  manual14Panel.append(manual14Heading,manual14Label,manual14Select,
    manual14RotateLabel,manual14Rotate,manual14UpperLabel,manual14Status);
  const pack2Section=document.getElementById('pack2Materials')?.closest('.looksetting');
  if(pack2Section?.parentElement)pack2Section.insertAdjacentElement('beforebegin',manual14Panel);
  else document.getElementById('advancedTools').append(manual14Panel);
  manual14Select.addEventListener('change',()=>{
    const id=Number(manual14Select.value);
    if(!manual14Ids.has(id))return;
    clearCreativePlacementOverride();
    selected=id;manual14Yaw=Number(manual14Rotate.value);
    manual14Variant=manual14Upper.checked?'upper':'lower';
    if(manual14Variant==='upper'&&id!==15&&id!==16){
      manual14Upper.checked=false;manual14Variant='lower';
    }
    pack2Selection=null;updatePack2SelectionUI();biomeSelect.value='';
    document.querySelectorAll('[data-block]').forEach(q=>{
      q.classList.remove('selected');q.setAttribute('aria-pressed','false');
    });
    pack3Palette.clear();
    manual14Status.textContent=manual14.blocked??('Selected '+BLOCK_NAMES[id]+
      ' · '+manual14Yaw*90+'° · Return then use PLACE/MINE');
  });
  manual14Rotate.addEventListener('change',()=>{manual14Yaw=Number(manual14Rotate.value);});
  manual14Upper.addEventListener('change',()=>{
    manual14Variant=(manual14Upper.checked&&[15,16].includes(selected))?'upper':'lower';
  });
  const pack3Palette=installPack3Palette(help,(id,yaw)=>{
    clearCreativePlacementOverride();
    selected=id;pack3Yaw=yaw;biomeSelect.value='';manual14Select.value='';
    pack2Selection=null;updatePack2SelectionUI();
    document.querySelectorAll('[data-block]').forEach(q=>{
      q.classList.remove('selected');q.setAttribute('aria-pressed','false');
    });
    message('Selected '+BLOCK_NAMES[id]+' · facing '+yaw*90+'°');
  },{
    onExport:()=>({raw:exportPack3Portable(pack3,world,localStorage),seed:world.seed}),
    onImport:async raw=>{
      if(caveSession)throw Error('Pack3 import unavailable in separately saved Cave World; existing construction is protected');
      if(storageReadOnly||changed)throw Error('Save current world safely before importing physical construction');
      if(help.hidden||document.hidden||graphicsLost)throw Error('Pack 3 import requires active settings');
      const editBlocker=pendingConstructionEdit();
      if(editBlocker)throw Error(editBlocker);
      const examined=inspectPack3Portable(raw,world);
      if(!window.confirm('Restore '+examined.count+' Pack 3 blocks for seed '+examined.seed+'? Existing construction is backed up first.'))
        return {message:'Pack 3 restore cancelled; existing construction unchanged'};
      const result=restorePack3Portable(raw,pack3,world,localStorage,{approved:true});
      if(result.requiresReload)location.reload();
      return {message:result.requiresReload?'Pack 3 restored and reloading':'Pack 3 record already current'};
    }
  });
  // Retain the actual Pack 3 palette and handlers; relocate its existing panel.
  document.getElementById('advancedTools').append(pack3Palette.material.closest('.looksetting'));
  document.querySelectorAll('[data-block]').forEach(b=>b.onclick=()=>{
    clearCreativePlacementOverride();
    selected=Number(b.dataset.block);
    biomeSelect.value='';manual14Select.value='';pack3Palette.clear();
    pack2Selection=isPack2LiveId(selected)?pack2NormalizeState(selected):null;
    selectedRotation=0;
    document.querySelectorAll('[data-block]').forEach(q=>{
      q.classList.toggle('selected',q===b);
      q.setAttribute('aria-pressed',String(q===b));
    });
    updatePack2SelectionUI();
    message('Selected '+(BLOCK_NAMES[selected]||'material'));
  });
  for(const [button,action] of [['pack2Rotate','rotate'],['pack2Variant','variant'],
    ['pack2WaterLevel','water-level'],['pack2WaterFlow','water-flow']]){
    document.getElementById(button).onclick=()=>{
      if(!pack2Selection){message('Select a Pack 2 material first');return;}
      pack2Selection=pack2CycleState(selected,pack2Selection,action);
      updatePack2SelectionUI();
    };
  }
  document.getElementById('menu').onclick=()=>{
    clearPrivateCast();
    worldEditSound?.suspend();
    worldEditParticles?.pause();
    gameplayRecorder?.interrupt('Settings opened');cancelAllPointers();
    document.getElementById('advancedMenu').open=false;
    miningTrace?.resetContinuity();
    help.querySelector('.helpbody').scrollTop=0;help.hidden=false;
    buttonForageView?.refreshActions();
  };
  document.getElementById('closeHelp').onclick=()=>{
    photoMode?.interrupt('Photo mode closed.');
    cancelAllPointers();document.getElementById('advancedMenu').open=false;help.hidden=true;
    if(g2CreativeEnabled)creativeInventory?.syncSelection();
    // Return keyboard/gamepad-like input focus to world after closing modal.
    canvas.focus({preventScroll:true});
  };
  document.getElementById('save').onclick=()=>{
    if(temporalSlot){
      void temporalSlot.save().then(()=>message('Lifetime and discoveries verified and saved'))
        .catch(error=>message('Lifetime save refused: '+String(error.message||error)));
      return;
    }
    if(nativeDimension){void relicRuntime?.savePosition();return;}
    if(save()){
      const citizenSaved=mobSession?.saveCitizen?.();
      message(citizenSaved===false?'World edits saved. The citizen work shift could not be saved.':'World edits verified and saved');
      const forage=buttonForageWorld===world?buttonForage:null;
      if(forage)void forage.flushActivity().then(ok=>{
        if(!ok&&buttonForage===forage)message('World edits saved. Food and water could not be saved.');
      }).catch(()=>{if(buttonForage===forage)message('World edits saved. Food and water could not be saved.');});
    }
  };
  // User-initiated diagnostics only; no world write, migration, auto-repair or
  // fabricated physical-device acceptance. On-screen report can be copied on iOS.
  const auditReport=document.getElementById('auditReport');
  const auditStatus=document.getElementById('auditStatus');
  const rendererCaptureStatus=document.getElementById('rendererCaptureStatus');
  document.getElementById('startRendererCapture').onclick=()=>{
    rendererFlightCapture=createRendererFlightCapture();
    rendererCaptureStatus.textContent='Recording. Return to play, then run Device Check to finish and copy.';
  };
  document.getElementById('runAudit').onclick=async()=>{
    // Never show or copy an outdated report while a new asynchronous probe runs.
    auditReport.value='';
    auditStatus.textContent='Gathering read-only session measurements…';
    const rendererReport=rendererFlightCapture?.report();
    rendererFlightCapture=null;
    try{
      const left=document.querySelector('.left').getBoundingClientRect();
      const right=document.querySelector('.right').getBoundingClientRect();
      const view=canvas.getBoundingClientRect();
      const grips=gripClearance(left,right,view);
      let saved='unknown';
      if(storageReadOnly)saved='READ ONLY: damaged selected save preserved; no automatic repair';
      else if(changed)saved='UNSAVED world edits; export a backup';
      else try{
        const raw=localStorage.getItem(worldSlotKey(world.seed));
        if(raw===null)saved='No canonical save for this seed yet';
        else{
          const loaded=world.base instanceof FourRegionWorld?
            openM2World(localStorage,planM2WorldChoice(String(world.seed)),{authoredTerrain:world.base.authoredTerrain}):
            loadWorldSafe(localStorage,world.seed);
          const same=JSON.stringify(loaded.world.save())===JSON.stringify(world.save());
          saved=(same?'Current world matches stored edits':'MISMATCH: world edits differ')+
            '; source='+loaded.source;
        }
      }catch(err){saved='UNVERIFIED: '+String(err);}
      const probe=probeTemporaryStorage(localStorage,
        'mythwrought-v010-probe-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11));
      let quota='not exposed by browser';
      try{
        const estimate=await navigator.storage?.estimate?.();
        if(estimate){
          const mb=n=>Number.isFinite(n)?(n/1048576).toFixed(1)+' MiB':'unknown';
          quota='usage '+mb(estimate.usage)+' / browser quota '+mb(estimate.quota)+' (eviction still possible)';
        }
      }catch(err){quota='unavailable: '+String(err);}
      const standalone=Boolean(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
      auditReport.value=formatPreflightReport({
        stamp:new Date().toISOString(),agent:navigator.userAgent,build:GAME_RELEASE,
        world:world.seed+' · '+(world.base.generationProfile?.generator??'legacy schema-1'),
        dimensions:innerWidth+'×'+innerHeight+' CSS px, DPR '+(devicePixelRatio||1),
        homeScreen:standalone?'standalone reported, not independently confirmed':'browser or unknown',
        grips,frames:frameHistory.stats(),
        render:graphicsLost?'WebGL context lost':'WebGL2 active, '+chunks.size+' loaded GPU chunks; '+renderPreset+' '+canvas.width+'×'+canvas.height+' framebuffer pixels; mesh uploads '+meshCadence.meshes+', deferred frames '+meshCadence.skipped+', longest measured mesh '+meshCadence.slowestMs+' ms; GPU upload retry faults '+gpuRetry.stats().failures+', pending '+gpuRetry.stats().pendingRetries,
        save:saved,probe,quota
      });
      if(miningTrace){
        auditReport.value+='\nMINING TRACE v1 (diagnostic only; CPU wall times, nested phases not additive; not GPU presentation)\n'+JSON.stringify({baselineSource:'40f0fbd7fbbc5fe0e5df289001ded91d19295d7f',release:document.querySelector('meta[name="mythwrought-release"]')?.content,moduleUrl:import.meta.url,startedAt:traceStartedAt,context:traceContext(),...miningTrace.report()});
        miningTrace=null;traceMeasure=null;traceStartedAt=null;
        traceStatus.textContent='Capture finished. COPY REPORT. Recording is off.';
      }
      if(rendererReport){
        const {source:_source,...stream}=veilreachStreamStats??{};
        auditReport.value+='\nVEILREACH FLIGHT CAPTURE · FOREGROUND SUBMITTED FRAMES\n'+JSON.stringify({
          ...rendererReport,stream,nearbyTerrain:nearbyIslandTerrain.stats(),position:{x:player.x,feet:player.feet,z:player.z,yaw:player.yaw,pitch:player.pitch},graphicsLossCount});
        rendererCaptureStatus.textContent='Capture finished. Copy the report from Device Check.';
      }
      auditStatus.textContent='Report ready. Copy it for Gate A review; manual iPhone and art approval remain open.';
    }catch(err){auditStatus.textContent='Device check could not finish: '+String(err);}
  };
  document.getElementById('copyAudit').onclick=async()=>{
    if(!auditReport.value){auditStatus.textContent='Run the check before copying.';return;}
    try{
      if(!navigator.clipboard?.writeText)throw Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(auditReport.value);
      auditStatus.textContent='Diagnostic text copied; no world edits were changed.';
    }catch(_){
      auditReport.focus();auditReport.select();
      auditStatus.textContent='Clipboard blocked; text selected for manual Copy.';
    }
  };
  // Optional Gate A snapshots live in IndexedDB; v0.02 localStorage remains
  // the canonical save. No startup migration or automatic destructive restore.
  const vaultSelect=document.getElementById('vaultSelect');
  const vaultStatus=document.getElementById('vaultStatus');
  const vaultLink=document.getElementById('vaultDownloadLink');
  const vaultButtons=[...document.querySelectorAll('.vault-settings button')];
  let vaultBusy=false,vaultObjectUrl=null;
  function prepareSnapshotRestore(raw,seed){
    rejectLegacyWorldWhereCaveExists(localStorage,seed);
    const restored=inspectSnapshotWorld(raw,seed,snapshotOptions);
    const profile=readFourRegionProfile(localStorage,seed)?.profile;
    if(restored instanceof Pack2LiveWorld){
      if(!profile||JSON.stringify(profile)!==JSON.stringify(restored.base.generationProfile))
        throw Error('Backup generation profile differs from this seed. Use WORLD IMPORT to open a profiled backup on an unused seed.');
      return restored;
    }
    if(profile)throw Error('A legacy snapshot cannot replace a seed with a saved generation profile');
    const bundle=JSON.parse(raw);
    return bundle.pack2?pack2ImportBundle(bundle,restored):
      loadPack2LiveWorld(localStorage,restored).world;
  }
  function clearVaultLink(){
    if(vaultObjectUrl){URL.revokeObjectURL(vaultObjectUrl);vaultObjectUrl=null;}
    vaultLink.hidden=true;vaultLink.removeAttribute('href');
  }
  function chosenVaultId(){
    const id=vaultSelect.value;
    if(!id)throw Error('Show device backups and select a snapshot first');
    return id;
  }
  async function useVault(action){
    if(caveSession){
      vaultStatus.textContent='Device vault uses ordinary-world schema-1 snapshots. In Cave World use SAVE / EXPORT CAVE PROFILE; vault writes and restores are blocked.';
      return;
    }
    if(vaultBusy)return;
    vaultBusy=true;vaultButtons.forEach(button=>button.disabled=true);
    vaultStatus.textContent='Checking on-device backup storage…';
    try{
      if(isolatedMountain&&authoredSnapshots.size===0){
        const {reviewedAuthoredSeed,openReviewedAuthoredReadback}=await import('./civilization/reviewed-authored-source.mjs');
        const descriptor=localStorage.getItem(authoredTerrainSlotKey(reviewedAuthoredSeed));
        if(descriptor!==null){
          const input=await openReviewedAuthoredReadback(reviewedAuthoredSeed,readFourRegionProfile(localStorage,reviewedAuthoredSeed)?.profile.generator);
          if(input&&descriptor===authoredTerrainSlotRecord(input.authoredTerrain))
            authoredSnapshots.set(reviewedAuthoredSeed,input.authoredTerrain);
        }
      }
      await action();
    }
    catch(error){vaultStatus.textContent='Device vault: '+String(error.message||error)+'. Live world unchanged unless explicitly stated.';}
    finally{vaultButtons.forEach(button=>button.disabled=false);vaultBusy=false;}
  }
  async function refreshVault(prefer=''){
    clearVaultLink();
    const records=await listVaultBackups(databaseFactory,snapshotOptions);
    const selected=prefer||vaultSelect.value;
    vaultSelect.replaceChildren();
    const prompt=document.createElement('option');
    prompt.value='';prompt.textContent='Choose a device backup';vaultSelect.append(prompt);
    for(const record of records){
      const option=document.createElement('option');
      option.value=record.id;
      option.textContent=(record.valid?'✓ ':'⚠ DAMAGED · ')+
        'Seed '+(record.seed??'?')+' · '+String(record.createdAt).slice(0,16).replace('T',' ')+
        (record.valid?' · '+record.edits+' edits':' · cannot restore');
      vaultSelect.append(option);
    }
    if(records.some(record=>record.id===selected))vaultSelect.value=selected;
    vaultStatus.textContent=records.length+' device backups found; select one to prepare JSON or restore. No automatic migration.';
    return records;
  }
  vaultSelect.addEventListener('change',clearVaultLink);
  document.getElementById('vaultRefresh').onclick=()=>useVault(()=>refreshVault());
  document.getElementById('vaultBackup').onclick=()=>useVault(async()=>{
    if(storageReadOnly)throw Error('Current world is in protected read-only mode; select a healthy seed or import a backup');
    const capturedSeed=world.seed;
    const raw=world.base instanceof FourRegionWorld?exportM2World(world):JSON.stringify(world.pack2Cells.size?
      pack2ExportBundle(world):world.save());
    const snapshot=await createVaultBackup(raw,databaseFactory,snapshotOptions);
    if(capturedSeed!==snapshot.seed)throw Error('Snapshot seed mismatch');
    await refreshVault(snapshot.id);
    vaultStatus.textContent='Verified device backup for seed '+snapshot.seed+
      ' ('+snapshot.edits+' world edits'+
      (world.pack2Cells.size?', '+world.pack2Cells.size+' Pack 2 placements':'')+
      '). Download JSON for an independent off-device copy.';
  });
  document.getElementById('vaultPrepare').onclick=()=>useVault(async()=>{
    clearVaultLink();
    const snapshot=await inspectVaultBackup(chosenVaultId(),databaseFactory,snapshotOptions);
    // A second user tap on the actual link preserves Safari's download gesture.
    vaultObjectUrl=URL.createObjectURL(new Blob([snapshot.raw],{type:'application/json'}));
    vaultLink.href=vaultObjectUrl;
    vaultLink.download='mythwrought-vault-seed-'+snapshot.seed+'-'+snapshot.id.replace(/:/g,'-')+'.json';
    vaultLink.hidden=false;
    vaultStatus.textContent='Backup verified. Tap DOWNLOAD VERIFIED JSON BACKUP; use regular IMPORT to restore this file later.';
  });
  document.getElementById('vaultRestore').onclick=()=>useVault(async()=>{
    requireWorldTransfer();
    clearVaultLink();
    const activeSeed=world.seed;
    const snapshot=await inspectVaultBackup(chosenVaultId(),databaseFactory,snapshotOptions);
    const candidate=prepareSnapshotRestore(snapshot.raw,snapshot.seed);
    // Always require approval, including when restoring a different seed.
    if(!window.confirm('RESTORE device backup for seed '+snapshot.seed+' with '+snapshot.edits+
      ' edits? The current saved world will be preserved in the previous-good slot where possible. Cancel changes nothing.')) {
      vaultStatus.textContent='Restore cancelled. Current world and backups unchanged.';return;
    }
    if(world.seed!==activeSeed)throw Error('Current world changed while restoring; retry');
    if(!storageReadOnly&&changed&&!save())throw Error('Current world has unsaved edits. Export it before restoring');
    let damaged=false;
    try{loadWorldSafe(localStorage,candidate.seed);}catch(_){damaged=true;}
    if(candidate.base instanceof FourRegionWorld){
      await enterCombinedVillageSlot(candidate.seed,()=>{
        const status=saveM2World(localStorage,candidate,{allowReplaceCorrupt:damaged});
        if(!status.ok)throw Error('Profile snapshot restore failed: '+status.reason);
        enterPreparedM2World(candidate,'Restored device backup for seed '+candidate.seed);
        vaultStatus.textContent='Verified device snapshot restored with the matching generation profile.';
      });
      return;
    }
    const result=saveWorldSafe(localStorage,candidate.base,{allowReplaceCorrupt:damaged});
    if(!result.ok)throw Error('Restore failed without replacing the active game: '+result.detail);
    const overlay=savePack2LiveWorld(localStorage,candidate);
    if(!overlay.ok)throw Error('Pack 2 verified overlay not updated; export backups before retry: '+overlay.reason);
    for(const c of chunks.values())deleteChunkBuffers(c);
    chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
    gpuRetry.clear();
    outlineKey='';outlineCount=0;lastEditMeshKeys=[];
    disposeLiveMobSession();g2NewWorld();caveFarGpu.invalidate();
    world=candidate;world.nextPack2State=pack2Selection;pack3=mountPack3(world);
    resetManual14ForWorld();resetPack5ForWorld();storageReadOnly=false;changed=false;
    reactivateSkyClock();resetLiveMobSession();
    clearMirrorDownload();
    respawnPrototype();seedLabel.textContent='WORLD '+world.seed;
    document.getElementById('seedInput').value=String(world.seed);
    saveHealth.textContent='Restored a verified IndexedDB snapshot; original schema-1 live save confirmed.';
    message('Restored device backup for seed '+world.seed+' · '+snapshot.edits+' edits');
    vaultStatus.textContent='Restore complete. Export JSON for an independent off-device backup.';
    scheduleMirrorForWorld();
  });
  document.getElementById('vaultDelete').onclick=()=>useVault(async()=>{
    clearVaultLink();
    const id=chosenVaultId();
    const all=await listVaultBackups(databaseFactory,snapshotOptions);
    const entry=all.find(item=>item.id===id);
    if(!entry)throw Error('Selected backup no longer exists');
    if(!window.confirm('Permanently DELETE only this device backup from seed '+(entry.seed??'?')+
      '? This cannot be undone. Your live world and other snapshots will not be touched.')){
      vaultStatus.textContent='Deletion cancelled. No backup changed.';return;
    }
    await deleteVaultBackup(id,databaseFactory);
    const remaining=await refreshVault();
    vaultStatus.textContent='Selected snapshot deleted and verified; '+remaining.length+' backups remain. Live world unchanged.';
  });
  // Explicit opt-in. No existing seed is migrated, restored or mirrored on
  // startup. Only successful, read-back-verified canonical writes enqueue a
  // secondary copy, and only while the player has enabled this preference.
  const mirrorEnabledCheck=document.getElementById('mirrorEnabled');
  const mirrorButtons=[...document.querySelectorAll('.mirror-settings button')];
  let mirrorBusy=false;
  mirrorEnabledCheck.checked=mirrorEnabled;
  mirrorStatus.textContent=mirrorEnabled?
    'Mirroring enabled. New verified local saves will be copied after a short delay.':
    'Mirroring off. Existing backups can still be inspected or exported.';
  mirrorEnabledCheck.addEventListener('change',()=>{
    const requested=mirrorEnabledCheck.checked;
    try{
      // Refuse enabling before changing preferences when startup has protected
      // a damaged world; otherwise a reload could accidentally opt the user in.
      if(requested&&caveSession)throw Error('Normal-world mirroring is disabled in Cave World; use separate Cave SAVE / EXPORT');
      if(requested&&storageReadOnly)throw Error('Selected world is protected read-only; export or select a healthy seed first');
      localStorage.setItem(MIRROR_PREF,requested?'enabled':'disabled');
      if(localStorage.getItem(MIRROR_PREF)!==(requested?'enabled':'disabled'))
        throw Error('Preference read-back failed');
      mirrorEnabled=requested;
      if(!requested){
        if(mirrorTimer!==null){clearTimeout(mirrorTimer);mirrorTimer=null;}
        pendingMirrors.clear();
      }
      mirrorStatus.textContent=requested?
        'Mirroring enabled; existing snapshots are unchanged. Sync to verify the current seed.':
        'Mirroring disabled. Already committed copies remain; automatic future copies stopped.';
      if(requested)scheduleMirrorForWorld();
    }catch(error){
      mirrorEnabledCheck.checked=mirrorEnabled;
      mirrorStatus.textContent='Could not persist mirror preference: '+String(error)+'. Current setting unchanged.';
    }
  });
  async function withMirror(action){
    if(caveSession){
      mirrorStatus.textContent='Normal-world mirror writes and restores are blocked in Cave World. Use SAVE / EXPORT CAVE PROFILE.';
      return;
    }
    if(mirrorBusy)return;
    mirrorBusy=true;mirrorButtons.forEach(button=>button.disabled=true);
    clearMirrorDownload();
    mirrorStatus.textContent='Checking verified local saves and on-device mirror…';
    try{await action();}
    catch(error){mirrorStatus.textContent='Mirror operation refused: '+String(error.message||error)+
      '. Check the current world and exported backups before retrying.';}
    finally{mirrorBusy=false;mirrorButtons.forEach(button=>button.disabled=false);}
  }
  document.getElementById('mirrorSync').onclick=()=>withMirror(async()=>{
    const raw=verifiedLiveBytes(),seed=world.seed;
    await settleMirrorWrites();
    const result=await queueMirror(seed,raw);
    mirrorStatus.textContent='Verified mirror synced for seed '+seed+' ('+result.edits+
      ' edits). Current and prior copies retained separately from live localStorage.';
  });
  document.getElementById('mirrorCheck').onclick=()=>withMirror(async()=>{
    await settleMirrorWrites();
    const state=await inspectMirror(world.seed,databaseFactory,snapshotOptions);
    if(!state.exists){mirrorStatus.textContent='No device mirror for seed '+world.seed+'. Save and SYNC to make one.';return;}
    const summarize=(label,slot)=>label+': '+(slot===null?'absent':
      slot.valid?'verified, '+slot.edits+' edits, '+slot.createdAt:'DAMAGED ('+slot.error+')');
    mirrorStatus.textContent='Seed '+world.seed+' — '+
      summarize('latest',state.current)+'; '+summarize('previous',state.previous)+
      '. No restoration performed.';
  });
  mirrorSlot.addEventListener('change',clearMirrorDownload);
  document.getElementById('mirrorPrepare').onclick=()=>withMirror(async()=>{
    await settleMirrorWrites();
    const selectedSeed=world.seed,selectedVersion=mirrorSlot.value;
    const snap=await getMirrorCopy(selectedSeed,selectedVersion,databaseFactory,snapshotOptions);
    if(world.seed!==selectedSeed)throw Error('Active world changed during export; select this seed again');
    mirrorDownloadUrl=URL.createObjectURL(new Blob([snap.raw],{type:'application/json'}));
    mirrorDownload.href=mirrorDownloadUrl;
    mirrorDownload.download='mythwrought-mirror-seed-'+selectedSeed+'-'+selectedVersion+'.json';
    mirrorDownload.hidden=false;
    mirrorStatus.textContent='Verified '+mirrorSlot.value+' copy. Tap the separate DOWNLOAD link to export the verified world JSON.';
  });
  document.getElementById('mirrorRestore').onclick=()=>withMirror(async()=>{
    requireWorldTransfer();
    if(storageReadOnly)throw Error('Read-only startup protection active; use the regular IMPORT flow to repair damaged saved bytes');
    await settleMirrorWrites(); // Never let an older queued write race a restore.
    const seed=world.seed,which=mirrorSlot.value;
    const snap=await getMirrorCopy(seed,which,databaseFactory,snapshotOptions);
    const candidate=prepareSnapshotRestore(snap.raw,seed);
    if(!window.confirm('RESTORE the '+which+' verified mirror of seed '+seed+
      ' with '+snap.edits+' edits? The current primary will be kept in the previous-good local backup. Cancel changes nothing.')){
      mirrorStatus.textContent='Restore cancelled. No world or mirror copy changed.';return;
    }
    if(world.seed!==seed||changed)throw Error('World changed or contains unsaved edits; export or SAVE before restoring');
    if(candidate.base instanceof FourRegionWorld){
      const status=saveM2World(localStorage,candidate);
      if(!status.ok)throw Error('Profile mirror restore failed: '+status.reason);
      enterPreparedM2World(candidate,'Restored '+which+' device mirror for seed '+seed);
      mirrorStatus.textContent='Restore verified with the matching generation profile.';
      return;
    }
    const out=saveWorldSafe(localStorage,candidate.base);
    if(!out.ok)throw Error('Canonical world restore failed; '+out.detail);
    const overlay=savePack2LiveWorld(localStorage,candidate);
    if(!overlay.ok)throw Error('Cannot verify Pack 2 state after restore: '+overlay.reason);
    for(const c of chunks.values())deleteChunkBuffers(c);
    chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
    gpuRetry.clear();
    outlineKey='';outlineCount=0;lastEditMeshKeys=[];
    disposeLiveMobSession();g2NewWorld();world=candidate;world.nextPack2State=pack2Selection;pack3=mountPack3(world);resetManual14ForWorld();resetPack5ForWorld();resetLiveMobSession();changed=false;respawnPrototype();
    reactivateSkyClock();
    seedLabel.textContent='WORLD '+seed;
    saveHealth.textContent='Verified mirror restored to original schema-1 canonical storage; previous-good backup retained.';
    message('Restored '+which+' device mirror · '+snap.edits+' edits · saved');
    mirrorStatus.textContent='Restore verified for seed '+seed+'. Export JSON for storage outside the browser.';
    scheduleMirrorForWorld({announceSuccess:false});
  });
  const seedInput=document.getElementById('seedInput'),seedMessage=document.getElementById('seedMessage');
  seedInput.value=String(world.seed);
  // Staging-only new-Cave World selector: explicit buttons + confirmation,
  // never a default seed migration, never canonical v0.02/Pack2 sidecar writes.
  const caveWorldStatus=document.getElementById('caveWorldStatus');
  async function openExplicitCaveWorld(action){
    try{
      requireWorldTransfer();
      const next=worldSeedFromText(seedInput.value);
      if(!window.confirm(action==='create'?
        'CREATE a separate NEW CAVE WORLD for seed '+next+'? Existing worlds are never converted. Use a seed you have not used before.':
        'LOAD your separately saved CAVE WORLD for seed '+next+'? Existing ordinary worlds will remain untouched.')){
        caveWorldStatus.textContent='Cave selection cancelled; current world unchanged';return;
      }
      // The accepted M5 service worker caches its unchanged biome module list.
      // Load cave code only on explicitly confirmed Cave World selection;
      // the separate cave SW caches/validates all cave modules for offline.
      const loadedOps=await import('./manual-caves/game-startup-contract.mjs');
      if(!storageReadOnly&&loadedOps.existingWorldNeedsSaveBeforeCaveSwitch(localStorage,world,changed)&&!save())
        throw Error('Current world is not safely saved; export before entering caves');
      // Validate storage and all source-authored entrances *before* committing
      // to a gameplay world switch. Failed preflight leaves current scene intact.
      if(readFourRegionProfile(localStorage,next))
        throw Error('Cave World cannot overwrite the four-biome generation profile for this seed');
      const selected=loadedOps.prepareExplicitCaveWorld(localStorage,next,{action,approved:true});
      const mouth=selected.runtime.entrancePlan.entrances[0].mouth;
      const spawn=findSafeSpawn(selected.world,mouth.x,mouth.z);
      for(const c of chunks.values())deleteChunkBuffers(c);
      chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
      gpuRetry.clear();outlineKey='';outlineCount=0;lastEditMeshKeys=[];
      disposeLiveMobSession();g2NewWorld();world=selected.world;caveOps=loadedOps;
      caveFarGpu.invalidate();caveSession=selected;
      world.nextPack2State=pack2Selection;
      pack3=mountPack3(world);
      resetManual14ForWorld();resetPack5ForWorld();
      storageReadOnly=false;resetLiveMobSession();changed=false;respawnPrototype();
      Object.assign(player,spawn,{vX:0,vY:0,vZ:0,onGround:true});
      clearMirrorDownload();
      seedLabel.textContent='CAVE WORLD '+world.seed;
      seedInput.value=String(world.seed);
      saveHealth.textContent='Separate CAVE profile loaded. Basic voxel editing and separate SAVE/EXPORT only. Shaped Pack 1–5 and ordinary-world vault/mirror edits are disabled.';
      caveWorldStatus.textContent=(selected.created?'NEW CAVE WORLD CREATED':'CAVE WORLD LOADED')+
        (selected.recovery?' · RECOVERED '+selected.recovery:'')+
        ' · near '+selected.runtime.entrancePlan.entrances[0].name+' entrance. Tap RETURN to explore.';
      message('Cave world ready · source-authored routes · ordinary worlds protected');
      // Use the EXISTING same-scope M5 PWA registration for explicit cave
      // profiles as well: no second worker can replace the Home Screen app.
      void ensureWorldOfflineCache().then(result=>{
        if(result.supported)
          caveWorldStatus.textContent+=' · shared offline shell requested; complete its install while online';
        else caveWorldStatus.textContent+=' · offline not verified: '+result.reason;
      });
    }catch(err){caveWorldStatus.textContent='CAVE NOT ACTIVATED: '+err.message;}
  }
  if(developerWorldFixtures){
    const fixture=document.getElementById('developerCaveCreateFixture');
    fixture.replaceWith(fixture.content.cloneNode(true));
    document.getElementById('caveCreateWorld').onclick=()=>openExplicitCaveWorld('create');
  }
  document.getElementById('caveLoadWorld').onclick=()=>openExplicitCaveWorld('load');
  // Explicit, separate NEW WORLD action in the existing settings sheet:
  // never an implicit alternate seed, ordinary LOAD or save migration.
  const createFourBiomeButton=document.createElement('button');
  createFourBiomeButton.id='createFourBiomeWorld';createFourBiomeButton.type='button';
  createFourBiomeButton.textContent='CREATE NEW FOUR-BIOME WORLD';
  createFourBiomeButton.setAttribute('aria-label','Create separate new world with Desert, Snow, Mountains and Enchanted Forest');
  const biomeChoiceHint=document.createElement('p');
  biomeChoiceHint.className='controlhint';
  biomeChoiceHint.textContent='LOAD / CREATE opens saved seeds or starts the current game on an unused seed.';
  const seedRow=document.getElementById('legacyWorldTools');
  if(seedRow&&developerWorldFixtures){
    seedRow.append(createFourBiomeButton);
    createFourBiomeButton.insertAdjacentElement('afterend',biomeChoiceHint);
  }
  // Different explicit NEW seed action: existing v4 selection stays default.
  const createV5MountainWorldButton=document.createElement('button');
  createV5MountainWorldButton.id='createExperimentalV5World';
  createV5MountainWorldButton.type='button';
  createV5MountainWorldButton.textContent='CREATE NEW MOUNTAIN-PASS WORLD (V5 TEST)';
  createV5MountainWorldButton.setAttribute('aria-label',
    'Experimental version 5 Mountain walking world, unused seed only');
  const v5Hint=document.createElement('p');
  v5Hint.className='controlhint';
  v5Hint.textContent='Experimental v5 for NEW UNUSED SEEDS only. The ordinary v4 generator, older worlds and existing saves are unchanged. Use WORLD EXPORT for version-safe backups.';
  if(seedRow&&developerWorldFixtures){
    biomeChoiceHint.insertAdjacentElement('afterend',createV5MountainWorldButton);
    createV5MountainWorldButton.insertAdjacentElement('afterend',v5Hint);
  }
  // V6 is a distinct generator: NEVER reinterpret any older saved profile.
  const createBalancedV6Button=document.createElement('button');
  createBalancedV6Button.id='createBalancedV6World';createBalancedV6Button.type='button';
  createBalancedV6Button.textContent='CREATE NEW BALANCED FIVE-BIOME WORLD (V6)';
  createBalancedV6Button.setAttribute('aria-label',
    'Create unused-seed world with 30 percent Plains and 17.5 percent each other biome');
  const v6Hint=document.createElement('p');v6Hint.className='controlhint';
  v6Hint.textContent='NEW UNUSED SEEDS ONLY: 30% Plains; 17.5% each Mountains, Desert, Snow and Enchanted Forest. Your existing worlds and saves stay intact.';
  if(seedRow&&developerWorldFixtures){
    v5Hint.insertAdjacentElement('afterend',createBalancedV6Button);
    createBalancedV6Button.insertAdjacentElement('afterend',v6Hint);
  }
  const createEnchantedButton=document.createElement('button');
  createEnchantedButton.id='createEnchantedP2World';createEnchantedButton.type='button';
  createEnchantedButton.textContent='CREATE NEW ENCHANTED FOREST WORLD';
  const enchantedHint=document.createElement('p');enchantedHint.className='controlhint';
  enchantedHint.textContent='New unused seed only. Improved forest trees and ground; existing worlds never convert.';
  if(seedRow&&developerWorldFixtures){
    v6Hint.insertAdjacentElement('afterend',createEnchantedButton);
    createEnchantedButton.insertAdjacentElement('afterend',enchantedHint);
  }
  function enterPreparedM2World(candidate,statusText){
    requireWorldTransfer();
    const nextMode=readWorldGameMode(localStorage,candidate.seed);
    if(nextMode===DUPLICATIVE_RPG_MODE)throw Error('This world requires the Duplicative RPG runtime');
    // This commits only a PREVIOUSLY verified and persisted candidate.
    for(const c of chunks.values())deleteChunkBuffers(c);
    chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
    gpuRetry.clear();outlineKey='';outlineCount=0;lastEditMeshKeys=[];
    // Preserve Creative flight's full reset-before-spawn invariant on the
    // explicitly NEW four-biome world path. World assignment is separate
    // so existing restore paths retain their original exact contracts.
    disposeLiveMobSession();g2NewWorld();
    caveFarGpu.invalidate();caveSession=null;world=candidate;world.nextPack2State=pack2Selection;
    stockGameMode=nextMode;canvas.dataset.gameMode=nextMode;g2CreativeEnabled=nextMode==='freeplay';g2Sync();
    pack3=mountPack3(world);
    reactivateSkyClock(); // S1/S3/S6 must rebind after an explicit profiled M5 world is committed.
    // Register *after* the explicit unused-seed v5 creation is safely saved.
    if(shouldRegisterWorldOfflineCache())void ensureWorldOfflineCache();
    resetManual14ForWorld();resetPack5ForWorld();
    storageReadOnly=false;resetLiveMobSession();changed=false;respawnPrototype();
    clearMirrorDownload();
    seedLabel.textContent='WORLD '+world.seed;seedInput.value=String(world.seed);
    seedMessage.textContent=statusText;
    saveHealth.textContent='Four-biome profile and schema-1 saved with independent Pack 2 state; use WORLD EXPORT for profile-safe backup.';
    message(statusText);
  }
  createFourBiomeButton.onclick=()=>{
    try{
      const next=worldSeedFromText(seedInput.value);
      if(next===world.seed)throw Error('Choose a new unused seed different from your current world');
      if(!window.confirm('CREATE A NEW FOUR-BIOME WORLD for seed '+next+'? Only an unused seed is allowed. Older worlds are never converted.'))
        return;
      if(!storageReadOnly&&!save())throw Error('Current world has unsaved edits; export or save before creating a different world');
      rejectLegacyWorldWhereCaveExists(localStorage,next);
      const choice=planM2WorldChoice(seedInput.value,M2_WORLD_MODE.CREATE_FOUR,{confirmed:true});
      const loaded=openM2World(localStorage,choice);
      if(!(loaded.base instanceof FourRegionWorld))
        throw Error('New-world generator profile did not activate');
      const stored=saveM2World(localStorage,loaded.world);
      if(!stored.ok)throw Error('Biome world was not verified saved: '+stored.reason);
      enterPreparedM2World(loaded.world,'New four-biome world '+next+' created safely. Desert, Snow, Mountains and Enchanted Forest are generated in this seed.');
    }catch(error){
      seedMessage.textContent='Four-biome creation refused; original world retained: '+String(error.message||error);
    }
  };
  createV5MountainWorldButton.onclick=()=>{
    try{
      const next=worldSeedFromText(seedInput.value);
      if(next===world.seed)throw Error('Choose a different unused seed for experimental v5');
      if(!window.confirm('CREATE an EXPERIMENTAL V5 MOUNTAIN-PASS FOUR-BIOME WORLD for UNUSED seed '+next+'? Existing worlds are NEVER upgraded or overwritten.'))
        return;
      if(!storageReadOnly&&!save())throw Error('Save your current world before a new experimental seed');
      rejectLegacyWorldWhereCaveExists(localStorage,next);
      const choice=planM2WorldChoice(seedInput.value,
        M2_WORLD_MODE.CREATE_FOUR_V5,{confirmed:true});
      const loaded=openM2World(localStorage,choice);
      if(!(loaded.base instanceof FourRegionWorld)||
         loaded.base.generationProfile.generator!==M5_EXPERIMENTAL_GENERATOR)
        throw Error('Experimental v5 generator did not activate');
      const stored=saveM2World(localStorage,loaded.world);
      if(!stored.ok)throw Error('Experimental v5 save not verified: '+stored.reason);
      enterPreparedM2World(loaded.world,
        'Experimental v5 Mountain-pass four-biome world '+next+
        ' created. Other world seeds, profiles and saves remain unchanged.');
    }catch(error){
      seedMessage.textContent='Experimental v5 creation refused; original world retained: '+
        String(error.message||error);
    }
  };
  createBalancedV6Button.onclick=()=>{
    try{
      const next=worldSeedFromText(seedInput.value);
      if(next===world.seed)throw Error('Choose a different unused seed for balanced v6');
      if(!window.confirm('CREATE NEW BALANCED FIVE-BIOME WORLD for unused seed '+next+'? 30% Plains and 17.5% each other biome. Existing worlds NEVER convert.'))return;
      if(!storageReadOnly&&!save())throw Error('Save current world before creating a balanced seed');
      const choice=planM2WorldChoice(seedInput.value,
        M2_WORLD_MODE.CREATE_BALANCED_V6,{confirmed:true});
      const loaded=openM2World(localStorage,choice);
      if(!(loaded.base instanceof FourRegionWorld)||
         loaded.base.generationProfile.generator!==M6_BALANCED_GENERATOR)
        throw Error('Balanced v6 profile did not activate');
      const stored=saveM2World(localStorage,loaded.world);
      if(!stored.ok)throw Error('Balanced v6 save not verified: '+stored.reason);
      enterPreparedM2World(loaded.world,
        'Balanced five-biome world '+next+' created: 30% Plains, 17.5% each special biome.');
    }catch(error){
      seedMessage.textContent='Balanced v6 creation refused; original world retained: '+
        String(error.message||error);
    }
  };
  // Public explicit new-world admission uses the qualified isolated namespace.
  // Older tabs retain their ordinary keys, never the Mountain save namespace.
  if(mountainEnabled&&seedRow){
    if(isolatedMountain){
      const exit=document.createElement('button');exit.id='exitMountainV8Candidate';exit.type='button';
      exit.textContent='RETURN TO PREVIOUS SAVED WORLD';seedRow.append(exit);
      exit.onclick=()=>{try{requireWorldTransfer();if(!storageReadOnly&&!save())throw Error('Save Mountain V8 first');
        setMountainV8Active(rawStorage,false);location.reload();
      }catch(error){seedMessage.textContent=String(error.message||error);}};
    }
    if(!isolatedMountain){
      const resume=document.createElement('button');resume.id='resumeMountainV8Candidate';resume.type='button';
      resume.textContent='RESUME LATEST SAVED WORLD';
      const scoped=mountainV8Storage(rawStorage);
      resume.hidden=scoped.getItem(SELECTED_SEED_KEY)===null;
      seedRow.append(resume);
      resume.onclick=()=>{try{
        const seed=worldSeedFromText(scoped.getItem(SELECTED_SEED_KEY));
        if(!usesMountainV8Terrain(readFourRegionProfile(scoped,seed)?.profile.generator))
          throw Error('No verified isolated Mountain save');
        if(!storageReadOnly&&!save())throw Error('Save ordinary world first');
        setMountainV8Active(rawStorage,true);location.reload();
      }catch(error){seedMessage.textContent=String(error.message||error);}};
    }
    if(developerWorldFixtures){
    const v8Button=document.createElement('button');
    v8Button.id='createMountainV8Candidate';v8Button.type='button';
    v8Button.textContent='CREATE NEW MOUNTAIN V8';
    seedRow.append(v8Button);
    v8Button.onclick=async()=>{
      if(v8Button.disabled)return;
      v8Button.disabled=true;
      try{
        const next=worldSeedFromText(seedInput.value),former=world;
        if(next===former.seed)throw Error('Choose a different unused seed');
        if(!window.confirm('Create isolated Mountain V8 world for unused seed '+next+'?'))return;
        if(!storageReadOnly&&!save())throw Error('Current world must be saved first');
        const {createMountainV8IsolatedWorld}=await import('./manual-biomes/mountain-v8-new-world-admission.mjs');
        const candidate=await createMountainV8IsolatedWorld(String(next),{confirmed:true,storage:rawStorage});
        if(world!==former||changed)throw Error('Current world changed while admission ran; candidate saved separately, not selected');
        const scoped=mountainV8Storage(rawStorage);
        const stored=saveM2World(scoped,candidate.world);
        if(!stored.ok)throw Error('V8 save verification failed: '+stored.reason);
        setMountainV8Active(rawStorage,true);location.reload();
      }catch(error){seedMessage.textContent='V8 candidate not selected: '+String(error.message||error);}
      finally{v8Button.disabled=false;}
    };
    }
  }
  if(isolatedMountain||temporalSlot){
    for(const button of [createFourBiomeButton,createV5MountainWorldButton,createBalancedV6Button,createEnchantedButton,
      document.getElementById('caveCreateWorld'),document.getElementById('caveLoadWorld')].filter(Boolean)){
      button.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();
        seedMessage.textContent='Return to the ordinary world before using this generator.';},true);
    }
  }
  const newWorldMode=document.getElementById('newWorldMode');
  for(const {id,label} of GAME_MODES){
    const choice=document.createElement('option');
    choice.value=id;choice.textContent=label;
    choice.disabled=id===DUPLICATIVE_RPG_MODE&&!alphaPreview;
    newWorldMode.append(choice);
  }
  newWorldMode.value='rpg';
  async function createLatestMenuWorld(next,admission,mode='rpg',prepareEarthworks,privateChoice){
    requireWorldTransfer();
    const selectedMode=resolveGameMode(mode);
    if(prepareEarthworks&&selectedMode!=='rpg')throw Error('Staged Snow earthworks requires RPG mode');
    if(selectedMode===DUPLICATIVE_RPG_MODE&&!alphaPreview)throw Error('Duplicative RPG is available in the Alpha preview');
    if(next===world.seed)throw Error('Choose a different unused seed for a new world');
    if(!mountainEnabled)throw Error('Latest world creation not available in staging');
    const gameName=GAME_MODES.find(choice=>choice.id===selectedMode).label;
    if(!window.confirm(newWorldLabel+' for unused seed '+next+' in '+gameName+'? Existing worlds stay intact.'))return false;
    if(privateChoice&&(!hostedGatewayCurrent()||privateChoice.seed!==next||
      privateChoice.generator!==hostedGateway?.generator||selectedMode!=='rpg'))throw Error('Private Alpha release changed before creation');
    if(storageReadOnly||!(temporalSlot?await temporalSlot.save():save()))throw Error('Save current world before creating a new seed');
    const former=world;
    const generator=privateChoice?.generator??(prepareEarthworks?WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR:newWorldGeneratorFor(next));
    if(selectedMode===DUPLICATIVE_RPG_MODE){
      await createStockDuplicativeSlot({rawStorage,indexedDB:rawDatabase,seed:next,generator,admission,admissionOptions:ordinaryAlphaAdmission});
      if(world!==former||changed)throw Error('Current world changed; new world retained separately');
      selectDuplicativeSeed(rawStorage,next);
      location.reload();
      return true;
    }
    const [{createMountainV8IsolatedWorld},city]=await Promise.all([
      import('./manual-biomes/mountain-v8-new-world-admission.mjs'),
      alphaPreview?import('./civilization/reviewed-settlement-startup.mjs'):null
    ]);
    if(privateChoice&&!hostedGatewayCurrent())throw Error('Private Alpha release changed before world admission');
    const loaded=await createMountainV8IsolatedWorld(String(next),{confirmed:true,generator,storage:rawStorage,
      ...(prepareEarthworks?{}:ordinaryAlphaAdmission),admission,prepareEarthworks});
    if(world!==former||changed)throw Error('Current world changed; new world retained separately');
    const scoped=mountainV8Storage(rawStorage);
    if(prepareEarthworks){
      assertMountainV8WriteIdentity(scoped,loaded.world);
      if(scoped.getItem(worldSlotKey(next))!==JSON.stringify(loaded.world.save()))
        throw Error('Staged Snow save changed before selection');
    }else{
      const stored=saveM2World(scoped,loaded.world,{select:false});
      if(!stored.ok)throw Error('New world save not verified: '+stored.reason);
    }
    persistWorldGameMode(scoped,next,selectedMode);
    enableOrdinarySettlementSlot(scoped,next,loaded.base.generationProfile.generator);
    city?.reserveNewReviewedSettlement(scoped,next,loaded.base.generationProfile.generator,undefined,requestedSettlementReview(next));
    scoped.setItem(SELECTED_SEED_KEY,String(next));
    if(scoped.getItem(SELECTED_SEED_KEY)!==String(next))throw Error('New world selection could not be verified');
    setMountainV8Active(rawStorage,true);
    if(temporalSlot)selectDuplicativeSeed(rawStorage,null);
    location.reload();
    return true;
  }
  createEnchantedButton.onclick=async()=>{
    try{await createLatestMenuWorld(worldSeedFromText(seedInput.value));}
    catch(error){seedMessage.textContent='New world refused; original world retained: '+String(error.message||error);}
  };
  document.getElementById('newWorld').onclick=async()=>{
    const button=document.getElementById('newWorld');if(button.disabled)return;button.disabled=true;
    const mode=newWorldMode.value;
    newWorldMode.disabled=true;
    try{
      requireWorldTransfer();
      if(alphaPreview)seedMessage.textContent='Checking the new world site…';
      const trial=stagedSnowEarthworks?await import('./civilization/fresh-snow-earthworks.mjs'):null;
      let privateChoice=null;
      if(hostedGateway){
        const controllerRelease=await hostedGatewayWorkerRelease();
        const scoped=mountainV8Storage(rawStorage);
        privateChoice=privateV123NewWorld(hostedGateway,{controllerRelease,mode,currentSeed:world.seed,
          isUnused:seed=>isUnclaimedWorldSeed(rawStorage,seed)&&isUnclaimedWorldSeed(scoped,seed)&&!readFourRegionProfile(scoped,seed),
          survey:surveyCombinedRandomSeed});
        if(!privateChoice)throw Error('Private Alpha requires its exact installed build and the unused Gateway seed in RPG mode');
      }
      const choice=privateChoice??(trial?{seed:trial.stagedSnowEarthworksSeed}:await unusedCombinedSeed(rawStorage,world.seed));
      if(!choice)throw Error('Could not find a safe unused seed. Try again.');
      if(!await createLatestMenuWorld(choice.seed,choice.admission,mode,trial?.prepareStagedSnowEarthworks,privateChoice)&&alphaPreview)seedMessage.textContent='';
    }catch(error){seedMessage.textContent='New world refused; original world retained: '+String(error.message||error);}
    finally{button.disabled=false;newWorldMode.disabled=false;}
  };
  document.getElementById('switchWorld').onclick=async()=>{
    try{
      if(nativeDimension||crossingBusy)throw Error('Use the Aetherwilds return rod before switching worlds.');
      const next=worldSeedFromText(seedInput.value);
      if(alphaPreview&&next!==world.seed&&readWorldGameMode(rawStorage,next)===DUPLICATIVE_RPG_MODE){
        if(storageReadOnly||!(temporalSlot?await temporalSlot.save():save()))throw Error('Save current world before changing seeds');
        selectDuplicativeSeed(rawStorage,next);location.reload();return;
      }
      if(temporalSlot&&next!==world.seed){
        const scoped=mountainV8Storage(rawStorage);
        const profile=readFourRegionProfile(scoped,next)?.profile;
        const destination=profile?scoped:rawStorage;
        if(isUnclaimedWorldSeed(destination,next)){await createLatestMenuWorld(next);return;}
        const former=world;
        await temporalSlot.save();
        await verifySnowEarthworksDestination(destination,next,profile);
        if(world!==former)throw Error('Current world changed during destination verification');
        destination.setItem(SELECTED_SEED_KEY,String(next));
        if(destination.getItem(SELECTED_SEED_KEY)!==String(next))throw Error('World selection could not be verified');
        setMountainV8Active(rawStorage,Boolean(profile));
        selectDuplicativeSeed(rawStorage,null);location.reload();return;
      }
      if(caveSession&&next===world.seed)
        throw Error('This seed belongs to a cave profile. LOAD CAVE PROFILE or enter a different ordinary world seed.');
      if(next===world.seed&&!storageReadOnly){seedMessage.textContent='Already exploring this seed.';return;}
      if(developmentHost){
        const result=await developmentHost.switchSavedWorld(next,()=>{
          if(storageReadOnly||!save())return {ok:false,state:'source-save'};
          const destination=new URL(location.href);
          destination.searchParams.set('civ-seed',String(next));
          location.assign(destination);
          return {ok:true,state:'selected'};
        });
        if(!result.ok)seedMessage.textContent='Saved world unavailable · '+result.state;
        return;
      }
      if(!developerWorldFixtures){
        // Explicit test codes may open saved worlds, or create the exact
        // same latest profile as NEW WORLD; never create a legacy generator.
        const other=isolatedMountain?rawStorage:mountainV8Storage(rawStorage);
        if(isUnclaimedWorldSeed(localStorage,next)){
          if(isUnclaimedWorldSeed(other,next)){await createLatestMenuWorld(next);return;}
          const profile=readFourRegionProfile(other,next)?.profile;
          if(!isolatedMountain&&!usesMountainV8Terrain(profile?.generator))
            throw Error('No verified latest saved world for this seed');
          if(isolatedMountain&&usesMountainV8Terrain(profile?.generator))
            throw Error('Unexpected ordinary world profile');
          if(isolatedMountain)rejectLegacyWorldWhereCaveExists(other,next);
          const former=world;
          await verifySnowEarthworksDestination(other,next,profile);
          if(world!==former)throw Error('Current world changed during destination verification');
          if(storageReadOnly||!save())throw Error('Save current world before loading another seed');
          other.setItem(SELECTED_SEED_KEY,String(next));
          if(other.getItem(SELECTED_SEED_KEY)!==String(next))throw Error('Saved world selection not verified');
          setMountainV8Active(rawStorage,!isolatedMountain);location.reload();return;
        }
      }
      rejectLegacyWorldWhereCaveExists(localStorage,next);
      if(!storageReadOnly&&!save())throw Error('Current world is not verified saved. Export before switching.');
      await enterCombinedVillageSlot(next,authoredTerrain=>{
        const candidate=loadWorld(next,authoredTerrain);
        const result=candidate.base instanceof FourRegionWorld?
          saveM2World(localStorage,candidate):
          saveWorldSafe(localStorage,candidate);
        if(!result.ok)throw Error(result.reason||result.detail||'World save refused');
        if(candidate.base instanceof FourRegionWorld){
          enterPreparedM2World(candidate,'World '+next+' ready to explore.');
          return;
        }
        caveFarGpu.invalidate();
        for(const c of chunks.values())deleteChunkBuffers(c);
        chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
        gpuRetry.clear();
        outlineKey='';outlineCount=0;lastEditMeshKeys=[];
        disposeLiveMobSession();g2NewWorld();world=candidate;caveSession=null;world.nextPack2State=pack2Selection;pack3=mountPack3(world);resetManual14ForWorld();resetPack5ForWorld();resetLiveMobSession();
        storageReadOnly=false;changed=false;respawnPrototype();
        reactivateSkyClock();
        clearMirrorDownload();
        seedLabel.textContent='WORLD '+world.seed;seedInput.value=String(world.seed);
        saveHealth.textContent='Verified separate seed '+world.seed+'; other world slots preserved.';
        seedMessage.textContent='World '+world.seed+' loaded safely. Other seeds remain separate.';
        message('Loaded seed '+world.seed+' with saved world edits');
        scheduleMirrorForWorld();
      });
    }catch(err){seedMessage.textContent='World not changed: '+err.message;}
  };
  document.getElementById('export').onclick=()=>{
    try{
      if(caveSession){
        if(!save())throw Error('Cave profile has unsaved edits; refuse incomplete export');
        const envelope=localStorage.getItem(caveProfileStorageKey(world.seed));
        if(!envelope)throw Error('Verified cave profile not found');
        const blob=new Blob([envelope],{type:'application/json'});
        const url=URL.createObjectURL(blob),a=document.createElement('a');
        a.href=url;a.download='mythwrought-cave-profile-'+world.seed+'.json';
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),3000);
        message('Exported separate checked Cave World envelope · ordinary world untouched');
        return;
      }
      const profiled=world.base instanceof FourRegionWorld;
      const exported=profiled?JSON.parse(exportM2World(world)):
        (world.pack2Cells.size?pack2ExportBundle(world):world.save());
      const data=JSON.stringify(exported,null,2);
      if(profiled)inspectM2WorldExport(data,{authoredTerrain:world.base.authoredTerrain});
      else{
        importWorldData(data); // Legacy schema-1 fields remain valid and unchanged.
        if(exported.pack2)pack2ImportBundle(exported,world.base);
      }
      const blob=new Blob([data],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='mythwrought-seed-'+world.seed+'-prototype.json';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),3000);
      message('Exported verified world backup · '+saveFingerprint(data));
    }catch(err){message('Export failed: '+err.message);}
  };
  document.getElementById('import').onclick=()=>document.getElementById('importFile').click();
  document.getElementById('importFile').addEventListener('change',async e=>{
    const f=e.target.files?.[0];if(!f)return;
    try{
      requireWorldTransfer();
      if(caveSession)throw Error('Ordinary WORLD IMPORT is disabled while cave profile is selected. Save/export Cave World or switch to another seed first.');
      if(f.size>MAX_IMPORT_BYTES)throw Error('Backup file is too large');
      const rawImport=await f.text();
      const incoming=JSON.parse(rawImport);
      if(isolatedMountain&&!usesMountainV8Terrain(incoming?.profile?.generator))
        throw Error('Return to the ordinary world to import a non-Mountain profile');
      if(incoming?.kind==='mythwrought-four-biomes-export'){
        if(incoming.version===2&&Object.hasOwn(incoming,'authoredTerrain')){
          const seed=incoming.profile?.seed;
          if(!mountainEnabled||storageReadOnly||!Number.isInteger(seed)||seed===world.seed)
            throw Error('Choose a healthy world and an unused seed for the reviewed import');
          if(!window.confirm('Import the reviewed Alpha world for unused seed '+seed+'?'))return;
          if(!save())throw Error('Save your current world before importing');
          const former=world,scoped=mountainV8Storage(rawStorage);
          const previousMode=rawStorage.getItem(V8_ACTIVE_KEY),previousSeed=scoped.getItem(SELECTED_SEED_KEY);
          const selected=localStorage.getItem(SELECTED_SEED_KEY);
          const current=()=>world===former&&!changed&&rawStorage.getItem(V8_ACTIVE_KEY)===previousMode&&
            scoped.getItem(SELECTED_SEED_KEY)===previousSeed&&localStorage.getItem(SELECTED_SEED_KEY)===selected;
          message('Preparing the reviewed world backup…');
          const {importReviewedAuthoredWorld}=await import('./civilization/reviewed-authored-import.mjs');
          const imported=await importReviewedAuthoredWorld(rawImport,{confirmed:true,storage:rawStorage,
            indexedDB:rawDatabase,verifyCurrent:current});
          if(!current())throw Error('Current world changed; the imported seed is saved separately');
          scoped.setItem(SELECTED_SEED_KEY,String(imported.seed));
          if(scoped.getItem(SELECTED_SEED_KEY)!==String(imported.seed))throw Error('Imported world selection could not be verified');
          setMountainV8Active(rawStorage,true);location.reload();return;
        }
        // Never flatten a profiled world through the legacy importer.
        // New-seed-only restore; no destructive overwrite of a prior seed.
        const examined=inspectM2WorldExport(rawImport);
        if(usesMountainV8Terrain(examined.world.base.generationProfile.generator)&&!mountainEnabled)
          throw Error('Mountain V8 import is not publicly enabled');
        if(storageReadOnly)throw Error('Read-only save protection is active');
        if(examined.seed===world.seed)
          throw Error('Biome bundle cannot replace your active seed; export your world and choose a separate unused seed');
        if(!window.confirm('IMPORT a verified FOUR-BIOME profile for UNUSED seed '+examined.seed+'? Existing worlds are never overwritten.'))
          return;
        if(!save())throw Error('Save your current world before importing');
        if(usesMountainV8Terrain(examined.world.base.generationProfile.generator)){
          if(!mountainEnabled)throw Error('Mountain V8 import is not publicly enabled');
          const {importMountainV8IsolatedWorld}=await import('./manual-biomes/mountain-v8-new-world-admission.mjs');
          const former=world;
          const imported=await importMountainV8IsolatedWorld(rawImport,{confirmed:true,storage:rawStorage});
          if(world!==former||changed)throw Error('Current world changed; imported Mountain save retained separately');
          if(imported.base.generationProfile.generator!==examined.world.base.generationProfile.generator)throw Error('Mountain import profile mismatch');
          setMountainV8Active(rawStorage,true);location.reload();return;
        }
        // Preserve EXACT imported generator identity, even for older v2/v3.
        const intent=planM2WorldChoice(String(examined.seed),
          M2_WORLD_MODE.IMPORT_PROFILE,{confirmed:true,
            generator:examined.world.base.generationProfile.generator});
        rejectLegacyWorldWhereCaveExists(localStorage,examined.seed);
        openM2World(localStorage,intent); // Exact profile, fresh-slot check.
        const stored=saveM2World(localStorage,examined.world);
        if(!stored.ok)throw Error('Profile import not verified; seed is protected: '+stored.reason);
        enterPreparedM2World(examined.world,
          'Imported verified four-biome profile for seed '+examined.seed+
          '; source world and other seed slots preserved.');
        return;
      }
      if(incoming?.profile||incoming?.kind)
        throw Error('Unknown generator metadata; refusing unsafe legacy import');
      const imported=importWorldData(rawImport); // Validate original schema-1 first.
      rejectLegacyWorldWhereCaveExists(localStorage,imported.seed);
      if(readFourRegionProfile(localStorage,imported.seed))
        throw Error('Legacy import cannot overwrite a four-biome generation profile');
      const previousOverlay=loadPack2LiveWorld(localStorage,imported).world;
      // Legacy-only imports must NOT delete placed Pack 2 objects. Preserve
      // the matching per-seed sidecar, or refuse incompatible old-world bytes.
      const candidate=Object.hasOwn(incoming,'pack2')?
        pack2ImportBundle(incoming,imported):previousOverlay;
      const pack2Conflict=JSON.stringify(candidate.pack2Snapshot())!==
        JSON.stringify(previousOverlay.pack2Snapshot());
      if(!storageReadOnly&&!save())throw Error('Current world could not be verified saved; export first.');
      let existing=null,damaged=false;
      try{existing=loadWorldSafe(localStorage,imported.seed).world;}
      catch(_){damaged=true;}
      const conflict=existing&&JSON.stringify(existing.save())!==JSON.stringify(imported.save())&&
        (existing.edits.size>0||imported.seed===world.seed);
      if((damaged||conflict||pack2Conflict)&&!window.confirm(
        'Replace saved edits for seed '+imported.seed+
        (pack2Conflict?' AND its Pack 2 constructions?':'?')+
        ' Prior versions will be preserved in local backup slots where available. Cancel leaves the current world unchanged.'
      )){
        message('Import cancelled; existing world unchanged');return;
      }
      const outcome=saveWorldSafe(localStorage,imported,{allowReplaceCorrupt:damaged});
      if(!outcome.ok)throw Error(outcome.reason);
      const overlay=savePack2LiveWorld(localStorage,candidate);
      if(!overlay.ok)throw Error('Pack 2 sidecar not written; previous verified data retained: '+overlay.reason);
      disposeLiveMobSession();g2NewWorld();world=candidate;caveSession=null;world.nextPack2State=pack2Selection;pack3=mountPack3(world);resetManual14ForWorld();resetPack5ForWorld();resetLiveMobSession();storageReadOnly=false;changed=false;
      clearMirrorDownload();
      for(const c of chunks.values())deleteChunkBuffers(c);
      chunks.clear();pending.clear();lastStreamingCenter='';wanted.clear();
    gpuRetry.clear();
      outlineKey='';outlineCount=0;lastEditMeshKeys=[];
      respawnPrototype();seedLabel.textContent='WORLD '+world.seed;
      seedInput.value=String(world.seed);
      saveHealth.textContent='Imported verified schema-1 world with previous data preserved.';
      message('Imported world safely · '+world.edits.size+' block edit deltas');
      scheduleMirrorForWorld();
    }catch(err){message('Import rejected; existing world unchanged: '+err.message);}
    finally{e.target.value='';}
  });
  let graphicsLost=false,graphicsLossCount=0,graphicsRestoreCount=0;
  canvas.addEventListener('webglcontextlost',e=>{
    // Safari/WebKit can evict the WebGL context without losing JS or local
    // storage. Prevent default allows the browser to attempt recovery.
    e.preventDefault();
    if(graphicsLost)return;
    graphicsLost=true;graphicsLossCount++;
    clearInstitutionOverlay();
    rendererFlightCapture?.contextLost();
    nearbyIslandTerrain.clear();
    worldEditSound?.suspend();
    worldEditParticles?.contextLost();
    cameraEffects?.reset();
    clearPrivateCast();
    skyVao=null; // Context owns invalid handles; initializeGpuPipeline rebuilds it.
    roofInstanceGpu=null;brickRoofGpu=null;
    styledTerrainGpu=null;
    economyTerrain=undefined;
    mobRenderer=null;
    caveFarGpu?.resetForLostContext();
    pack5Gpu?.invalidate();
    frameDriver.pause();cancelAllPointers();
    frameHistory.frame(performance.now(),false);
    fatal('Graphics paused — attempting a safe WebGL recovery. Your saved world is untouched.');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!graphicsLost)return;
    try{
      // Context loss invalidates EVERY old WebGL object; rebuilding only the
      // terrain mesh buffers while keeping old programs produces black frames.
      initializeGpuPipeline();
      restartMobRenderer();
      // Invalidate ephemeral GPU cache, never world edits or save metadata.
      chunks.clear();pending.clear();wanted.clear();lastStreamingCenter='';
      caveFarGpu?.resetForLostContext();
      nonblockBuffer=null;nonblockDrawKey='';nonblockVertexCount=0;
      effectBuffer=null;effectBytes=0;effectVertexCount=0;lastEffectUpload=-Infinity;
      pack5Gpu?.invalidate();
      gpuRetry.clear();meshCadence.resetCooldown();
      outlineKey='';outlineCount=0;lastTargetText='';
      lastEditMeshKeys=[];lastFrame=performance.now();
      graphicsLost=false;graphicsRestoreCount++;
      relicRuntime?.restoreGraphics();
      notice.hidden=true;
      message('Graphics restored · rebuilding the nearby world without reloading saves');
      if(!document.hidden)frameDriver.resume();
    }catch(error){
      // Fail closed: no half-initialized rendering loop and no world writes.
      graphicsLost=true;frameDriver.pause();
      fatal('Graphics recovery failed safely: '+error.message+' Reload to retry; saved worlds were not changed.');
    }
  });
  window.addEventListener('pagehide',event=>{
    cameraEffects?.reset();
    if(event.persisted){
      worldEditSound?.suspend();
      worldEditParticles?.pause();
    }else{
      worldEditSound?.dispose();
      worldEditParticles?.dispose();
      photoMode?.dispose();
      cameraControl?.removeEventListener('change',configureCameraEffects);
      reducedMotion?.removeEventListener?.('change',configureCameraEffects);
    }
    redwashCommerceView?.close();
    firstDescent?.close();
    dungeonJournal?.dispose();dungeonJournal=null;
    dungeonPlatformButton?.remove();dungeonPlatformButton=null;
    dungeonInventory?.remove();dungeonInventory=null;
    dungeonDiscovery?.dispose();dungeonDiscovery=null;discoveryWorld=null;
    dungeonEncounterRuntime=null;
    if(usesMobWriterLease())disposeLiveMobSession();
    else mobSession?.save();
    if(graphicsLost)caveFarGpu?.resetForLostContext();
    else caveFarGpu?.invalidate();
    frameDriver.pause();
    frameHistory.frame(performance.now(),false);
    cancelAllPointers();
    closeFrontierHarvest();
    // Do not rewrite valid/externally damaged saves on an ordinary reload.
    // Actual edits already save synchronously; only retry if still dirty.
    if(changed&&!storageReadOnly)save();
    villagePlayLease?.close();
    temporal?.release();
    // Best effort only: Safari may terminate pending IndexedDB transactions.
    // Already-verified localStorage remains authoritative on force quit.
    if(mirrorEnabled&&pendingMirrors.size)flushMirror();
  });
  window.addEventListener('pageshow',event=>{
    // iOS Safari BFCache restoration can resume without rerunning this module.
    if(event.persisted&&(villagePlayLease||temporalSlot)){location.reload();return;}
    if(event.persisted&&usesMobWriterLease())resetLiveMobSession();
    if(!document.hidden&&!graphicsLost){
      lastFrame=performance.now();
      frameDriver.resume();
    }
  });
  if(['localhost','127.0.0.1'].includes(location.hostname)){
    // Local-only regression interface; absent from the public Pages runtime.
    window.__mythwroughtTest=Object.freeze({
      async beginWholeSourcePreview(request){
        if(wholePreview||!currentPrestigeQualification().active||!alphaPreview||!loopback||graphicsLost||g2Active())throw Error('Private preview scope required');
        const heldWorld=world,qualification=currentPrestigeQualification(),{catalog}=await readOrdinaryProduction();
        let manifestBytes,offlineManifestProof;
        if(request.offlineManifest===true){const cached=await readPrivateOfflinePreviewManifest(request,{origin:location.origin,cacheStorage:caches,online:navigator.onLine,qualification});manifestBytes=cached.bytes;offlineManifestProof=cached.proof;}
        else{const manifestResponse=await fetch('./nonblock-stage-assets.json',{cache:'no-store'});if(!manifestResponse.ok)throw Error('Preview manifest unavailable');manifestBytes=await manifestResponse.arrayBuffer();}
        const manifestSha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',manifestBytes)),x=>x.toString(16).padStart(2,'0')).join('');if(manifestSha256!==request.manifestSha256)throw Error('Preview manifest mismatch');
        if(world!==heldWorld)throw Error('Preview source changed');
        const grant=await openWholeSourcePreview({request:{...request,classification:settlementClassForSite(qualification.site)},world:heldWorld,catalog,qualification,readQualification:currentPrestigeQualification,readHealth:()=>mobSession?.status()?.health,readFaults:()=>[...gpuRetry.faults.keys(),...(graphicsLost?['graphics-lost']:[])]});
        if(world!==heldWorld){revokeWholeSourcePreview(grant);throw Error('Preview world changed');}
        wholePreview=grant;wholePreviewFailure=null;wholePreviewStock=new Set(wanted);lastStreamingCenter='';return {...previewSourceStatus(grant),...(offlineManifestProof&&{offlineManifestProof})};
      },
      wholeSourcePreviewStatus(){if(!wholePreview)return {active:false,failure:wholePreviewFailure};try{return {active:true,...previewSourceStatus(wholePreview,player,world),...(previewSourceStatus(wholePreview).allowed.length?previewResidentBudget(wholePreview,previewRows()):{measured:false,budgetVerified:false,pendingSelection:true})};}catch(e){stopWholePreview(e.message);return {active:false,failure:wholePreviewFailure};}},
      endWholeSourcePreview(){stopWholePreview();},
      startCivVisualWitness(){civVisualWitnessEnabled=true;civVisualWitnessFrame=null;if(needsNormalStockSelectionWitnessRefresh(wanted,normalStockHeightSelection,wholePreview))lastStreamingCenter="";},
      civVisualWitnessFrame(){return civVisualWitnessFrame&&{...civVisualWitnessFrame,graphics:{lost:graphicsLost,shaderReady:Boolean(program&&skyProgram),faults:[...gpuRetry.faults.keys()]}};},
      stopCivVisualWitness(){civVisualWitnessEnabled=false;civVisualWitnessFrame=null;},
      caveMode(){return {enabled:!!caveSession,seed:world.seed,
        profile:caveSession?.profile??null,
        entranceSites:caveSession?.runtime.entrancePlan.entrances.map(e=>({
          name:e.name,mouth:e.mouth}))??[],
        sourceCounts:caveSession?.world.base.cavePlanReport??null,
        saveIsolation:!caveSession||localStorage.getItem(worldSlotKey(world.seed))===null};},
      async verifyAetherwildsArrival(){
        if(!developerWorldFixtures||graphicsLost||document.hidden)throw Error('Local arrival verification unavailable');
        const [{createAetherwildsArrival},{verifyAetherwildsArrivalGpu}]=await Promise.all([
          import('./world-ascension/aetherwilds-arrival.mjs'),import('./world-ascension/aetherwilds-arrival-gpu.mjs')
        ]);
        const terrain=createAetherwildsArrival(19),{batch,budget}=terrain.stageArrival();
        const frame=verifyAetherwildsArrivalGpu(gl,terrain.arrival,batch,
          {program,atPos,atColor,atUv,atMat,uniforms:U});
        return {arrival:terrain.arrival,metadata:terrain.metadata,budget,frame,
          owners:batch.map(item=>({key:item.key,bytes:item.vertices.byteLength}))};
      },
      fourBiomeMode(){return world.base instanceof FourRegionWorld?'four-regions':'legacy';},
      fourBiomeProfile(){return world.base instanceof FourRegionWorld?world.base.generationProfile:null;},
      environmentEntrances(){return world.base?.environmentCaves?.entranceSites??[];},
      // M5 read-only local browser acceptance: no displacement/rotation methods.
      frontierFormationResidency(cells){return cells.map(([x,y,z])=>{
        const section=runtimeSectionForY(y),key=runtimeMeshKey(chunkCoord(x),chunkCoord(z),section);
        return {cell:[x,y,z],key,resident:chunks.has(key),nearbyResident:nearbyIslandTerrain.entries.has(key),value:world.get(x,y,z)};
      });},
      nearbyIslandStatus(){return {ready:[...nearbyIslandTerrain.entries.keys()],...nearbyIslandTerrain.stats(),...nearbyIslandTerrain.debug()};},
      ordinaryVillageAcceptance(site){
        const location=site===undefined?ordinaryLocations.values().next().value:ordinaryLocations.get(site);
        const owners=site===undefined?ordinaryStock:ordinaryStock.filter(owner=>owner.site===site);
        return Object.freeze({site:location?.scope??null,name:location?.name,
          phase:location?(ordinaryLastPlacement===location.scope.site?'placed':'reopened'):undefined,
          citizens:owners.flatMap(owner=>owner.citizens.map(citizen=>citizen.id)),
          tradeAvailable:owners.some(owner=>owner.isTradeAvailable())});
      },
      prestigeQualificationEcologyStatus(){return Object.freeze(currentPrestigeQualification());},
      ordinarySettlementStatus(){
        return Object.freeze({enabled:ordinaryEnabled&&ordinaryWorld===world,pack5Ready:Boolean(world.pack5Layer),
          saveLease:villagePlayLease?.isCurrent()===true,surveying:Boolean(ordinarySurvey),
          deferred:ordinaryDeferred?.id??null,surveyStarts:ordinarySurveyStarts,
          phase:canvas.dataset.ordinaryVillagePhase});
      },
      ordinaryLedgerClerk(site, category) {
        const owner = ordinaryStock.find(row => row.site === site && row.ledgerLessons);
        const clerk = owner?.citizens.find(c => c.id === site + ':' + category + ':clerk');
        return clerk ? { clerk: mobSession?.citizenStatus?.(clerk.id) ?? null, visit: owner.observe() } : null;
      },
      ordinaryCivicHall(site){
        const owner=ordinaryStock.find(row=>row.site===site&&row.civicLesson),clerk=owner?.citizens.find(c=>c.id===site+':civic-hall:clerk');
        return clerk?{clerk:mobSession?.citizenStatus?.(clerk.id)??null,visit:owner.civicLesson.observe()}:null;
      },
      ordinaryClinic(site){
        const clinic=ordinaryStock.find(owner=>owner.site===site)?.clinic;
        return clinic?Object.freeze({healer:mobSession?.citizenStatus?.(clinic.citizen.id)??null,treatment:clinic.readTreatment(),
          health:ordinaryClinicHealth?.health.project()??null,owner:ordinaryClinicHealth?'ordinary-clinic':
            gardenCourtHealth?'garden-court':avalancheHealth?'preview-fixture':null}):null;
      },
      rimecroftFeedStatus(){return rimecroftPreview?{bound:!!rimecroftFeedBinding,result:rimecroftFeedResult,recovery:rimecroftFeedRecovery}:null;},
      ordinaryRegisteredSchoolVisit(site){const visit=ordinaryStock.find(owner=>owner.site===site)?.observe?.()??null;return isRegisteredSchoolVisit(site,visit?.id)?visit:null;},
      ordinaryRegisteredLibraryVisit(site){const visit=ordinaryStock.find(owner=>owner.site===site)?.observe?.()??null;return visit?.service==='library-visit'?visit:null;},
      ordinaryInventoryInspection(site){
        const owner=ordinaryStock.find(row=>row.site===site&&row.readInspectionOffer);
        return owner?{offer:owner.readInspectionOffer(),record:owner.readInspectionRecord(),handoff:owner.readInspectionVisit()}:null;
      },
      ordinarySeedSorting(site){
        const owner=ordinaryStock.find(row=>row.site===site&&row.readSeedOffer);
        return owner?{offer:owner.readSeedOffer(),handoff:owner.readSeedHandoff()}:null;
      },
      ordinaryWatchtowerDuty(site){const owner=ordinaryStock.find(row=>row.site===site&&row.readWatchtowerDuty);return owner?.readWatchtowerDuty()??null;},
      ordinaryVillageWorkday(occupation,site){
        const owners=site===undefined?ordinaryStock:ordinaryStock.filter(owner=>owner.site===site);
        const citizen=owners.flatMap(owner=>owner.citizens).find(owner=>owner.id.endsWith(':'+occupation));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      duplicativeStatus(){
        if(!temporalSlot)return null;
        const {session}=temporalSlot;
        return {revision:temporalSlot.revision,original:session.original,player:session.player,
          statistics:session.statistics(),paused:temporalSlot.paused,
          replayBacklog:temporalSlot.inputBlocked&&!temporalSlot.paused,health:temporalSlot.health,
          inventory:frontierHarvest?.inventory()?.stock??{}};
      },
      duplicativeActor(id){
        const actor=temporalSlot?.session.actorState(id);
        return actor?{...actor,inventory:Object.fromEntries(actor.inventory),equipment:Object.fromEntries(actor.equipment),
          ...(actor.quests&&{quests:Object.fromEntries(actor.quests)})}:null;
      },
      m5ObservedPose(){return Object.freeze({x:player.x,z:player.z,feet:player.feet,
        yaw:player.yaw,seed:world.seed,creative:g2Active(),onGround:player.onGround});},
      observedWaterImmersion(){return waterImmersion(world,player);},
      civFishingReview(){return fishingReview;},
      gpuUploadFaults(){return [...gpuRetry.faults.entries()].map(([key,value])=>({key,...value}));},
      // Localhost-only acceptance uses actual edit+save and never synthetic
      // screenshot fixtures. Production Pages never exposes this diagnostic.
      editBiomeCell(x,y,z,id){
        if(![x,y,z,id].every(Number.isInteger))throw Error('Invalid test cell');
        return world.set(x,y,z,id);
      },
      teleport(x,z){
        if(![x,z].every(Number.isFinite))throw Error('Invalid debug position');
        const pos=findSafeSpawn(world,x,z);
        Object.assign(player,pos,{vX:0,vZ:0,vY:0,onGround:true});
        jumpQueued=false;
        return {...pos};
      },
      teleportCave(x,y,z,{offsetX=.5,offsetZ=.5}={}){
        // Local regression-only camera for inspecting actual underground art.
        // Never accessible from the public GitHub Pages build.
        if(![x,y,z].every(Number.isInteger)||![offsetX,offsetZ].every(value=>Number.isFinite(value)&&value>=0&&value<1))
          throw Error('Unsafe local-only underground camera position');
        const pose={x:x+offsetX,feet:y+.01,z:z+offsetZ}, realm=nativeDimension?.world??world;
        if(collides(realm,pose.x,pose.feet,pose.z)||nativeDimension&&
           (!collides(realm,pose.x,pose.feet-.05,pose.z)||!nativeDimension.preparePosition(pose,performance.now())))
          throw Error('Unsafe local-only underground camera position');
        Object.assign(player,pose,{vX:0,vY:0,vZ:0,onGround:true});
        jumpQueued=false;
        return {x:player.x,feet:player.feet,z:player.z};
      },
      aimAt(x,y,z){
        const dx=x+.5-player.x,dy=y+.5-(player.feet+1.55),dz=z+.5-player.z;
        player.yaw=Math.atan2(dx,dz);
        player.pitch=Math.atan2(dy,Math.hypot(dx,dz));
      },
      aimAtStagedPoint(x,y,z){
        if(!hasLiveScenery()||![x,y,z].every(Number.isFinite))throw Error('Invalid scenery aim');
        const [ex,ey,ez]=eye();
        player.yaw=Math.atan2(x-ex,z-ez);
        player.pitch=Math.atan2(y-ey,Math.hypot(x-ex,z-ez));
      },
      block(x,y,z){return manual14.layer.get([x,y,z])?.numericId??pack3.getAt(x,y,z)?.id??world.get(x,y,z);},
      manual14Block(x,y,z){return manual14.layer.get([x,y,z])??null;},
      prestigePack2Cell(x,y,z){if(!currentPrestigeQualification().active||!alphaPreview||!loopback||g2Active()||!g2Ready({x:player.x,y:player.feet,z:player.z})||![x,y,z].every(Number.isSafeInteger))throw Error('Resident qualification-only Pack 2 reader required');return world.getPack2State(...[x,y,z])??null;},
      pack5Block(x,y,z){return pack5Builder?.layer.cell([x,y,z])??null;},
      // Localhost-only building-roadmap acceptance: the actual internal
      // production builder contract, not a separate mock voxel world.
      placeBuilderAsset(row){return fivePackBuilder.place(row);},
      async placeOwnedFitting(sceneId,options){
        if(!nonblockStage||storageReadOnly||graphicsLost||document.hidden)
          throw Error('Owned fitting stage is unavailable');
        const originalWorld=world;
        const {planOwnedFitting,placeOwnedDoorPair}=await import('./nonblock/physical-fittings.mjs');
        if(originalWorld!==world||storageReadOnly||graphicsLost||document.hidden)
          throw Error('World changed before owned fitting placement');
        const editBlocker=pendingConstructionEdit();
        if(editBlocker)throw Error(editBlocker);
        if(sceneId==='scene36:double-door-pair'){
          const result=placeOwnedDoorPair(options,{world,storage:localStorage,
            rebuild:refreshEditedMeshes,player});
          if(result.requiresRecovery)storageReadOnly=true;
          return result;
        }
        const {placements}=planOwnedFitting(sceneId,options);
        return fivePackBuilder.place(placements[0]);
      },
      placeManualBuilderBatch(rows){return fivePackBuilder.placeManual14Batch(rows);},
      builderInventory(){return fivePackBuilder.inventory;},
      placeManual14Fixture(x,y,z,id,yaw=0,variant='lower'){
        const item=manual14ById.get(id);
        if(!item)throw Error('Unknown Pack 1/4 ID');
        const entry={asset:item.symbol,numericId:id,at:[x,y,z],orientation:yaw,
          ...(item.pack===1?{variant}:{})};
        const result=manual14.placeMany([entry]);
        if(!result.ok)throw Error(result.reason);
        return {ok:true,id,at:[x,y,z],worldSchema:world.save().schema};
      },
      removeManual14Fixture(x,y,z){
        const result=manual14.remove([x,y,z]);
        if(!result.ok)throw Error(result.reason);
        return result;
      },
      pack3Block(x,y,z){return pack3.getAt(x,y,z);},
      placePack3Fixture(x,y,z,id,yaw=0){
        const result=pack3.mutate({mode:'place',cell:[x,y,z],id,orientation:yaw,
          player:{x:1e6,feet:19,z:1e6},rebuild:refreshPhysicalChunk});
        if(!result.ok)throw Error(result.reason);
        return result;
      },
      removePack3Fixture(x,y,z){
        const result=pack3.mutate({mode:'mine',cell:[x,y,z],rebuild:refreshPhysicalChunk});
        if(!result.ok)throw Error(result.reason);
        return result;
      },
      setOrientation(yaw,pitch){
        if(![yaw,pitch].every(Number.isFinite))throw Error('Invalid debug camera orientation');
        player.yaw=yaw;player.pitch=Math.max(-MAX_PITCH,Math.min(MAX_PITCH,pitch));
      },
      placeFixture(x,y,z,id){
        const old=world.get(x,y,z);
        if(!world.set(x,y,z,id))throw Error('Invalid test block');
        try{refreshEditedMeshes(x,z,y);}catch(err){world.set(x,y,z,old);throw err;}
        save();
      },
      // Localhost-only real-game GPU fixture, unavailable on deployed Pages.
      // Used by Chromium to verify the actual terrain shader + Pack 5 buffer.
      placePack5DenseTestFixture(count=64){
        if(!pack5Builder||!Number.isInteger(count)||count<1||count>96)
          throw Error('Invalid local-only Pack 5 dense fixture request');
        const old=pack5Builder.snapshot();
        const x=Math.floor(player.x)+4,z=Math.floor(player.z)+4;
        let added=0,heightTotal=0;
        try{
          for(let i=0;i<count;i++){
            const px=x+i%10*2,pz=z+Math.floor(i/10)*2;
            // Highest genuine solid-to-air transition: bricks sit on the
            // untouched seed terrain rather than floating above the camera.
            let accepted=false;
            for(let y=19;y>=1;y--){
              if(world.get(px,y,pz)!==0||world.get(px,y-1,pz)===0)continue;
              const result=pack5Builder.layer.place('pack5:080',[px,y,pz],i%4);
              if(result.ok){accepted=true;heightTotal+=y;break;}
            }
            if(!accepted)throw Error('No supported, empty test cell');
            added++;
          }
          pack5Builder.save();
          // Local-only test camera, aimed at actual authored rendered bricks.
          // No player position, terrain edits or touch controls are changed.
          const tx=x+9.5,tz=z+6.5,ty=heightTotal/count+.6;
          const dx=tx-player.x,dz=tz-player.z,dy=ty-(player.feet+1.55);
          player.yaw=Math.atan2(dx,dz);
          player.pitch=Math.max(-MAX_PITCH,
            Math.min(MAX_PITCH,Math.atan2(dy,Math.hypot(dx,dz))));
        }catch(error){
          pack5Builder.layer.restore(old);
          throw error;
        }
        pack5Gpu.refresh(eye());
        return {ok:true,added,total:pack5Builder.layer.count(),
          resident:pack5Gpu.stats(),schema:world.save().schema};
      },
      placePack5TestFixture(x,y,z){
        if(!pack5Builder||![x,y,z].every(Number.isSafeInteger))
          throw Error('Pack 5 test mode not initialized');
        const cell=[x,y,z];
        const result=pack5Builder.layer.place('pack5:080',cell,0);
        if(result.ok){
          try{pack5Builder.save();}
          catch(error){pack5Builder.layer.remove(cell);throw error;}
          pack5Gpu.refresh(eye());
          const dx=x+.5-player.x,dy=y+.5-(player.feet+1.55),dz=z+.5-player.z;
          player.yaw=Math.atan2(dx,dz);
          player.pitch=Math.atan2(dy,Math.hypot(dx,dz));
        }
        return {...result,scene:pack5Gpu.stats(),worldSchema:world.save().schema};
      },
      heightFixture(){
        if(!developerWorldFixtures||g2Active())throw Error('Local height fixture only');
        const x=Math.floor(player.x),z=Math.floor(player.z);
        const cells=[];
        for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)cells.push([x+dx,252,z+dz,3]);
        cells.push([x+5,256,z,3]);
        for(const row of cells)if(!world.set(...row))throw Error('Fixture edit refused');
        for(const [a,b,c] of cells)refreshEditedMeshes(a,c,b);
        changed=true;if(!save())throw Error('Fixture save refused');
        return {x,z,target:[x+5,256,z],platformY:252};
      },
      heightTarget(){return inspectBlockTarget(world,eye(),facing(),selected,player,selectedRotation);},
      flightInfo(){return {creativeEnabled:g2CreativeEnabled,active:g2Active(),profile:g2Active()?g2Flight.profile:'off',
        position:{x:player.x,y:player.feet,z:player.z},
        blocked:Boolean(g2Flight?.blocked),reason:g2Flight?.reason||'off',
        controlsPaused:g2Controls.paused,
        heldKeys:[...g2Controls.controls.keys],
        token:g2Token(),pendingPlans:g2Flight?.prefetch.pending.length||0,
        minY:WORLD_MIN_Y,maxY:G2_FLIGHT_MAX_FEET,
        bodyClear:g2Clear({x:player.x,y:player.feet,z:player.z}),
        resident:g2Ready({x:player.x,y:player.feet,z:player.z}),
        residentChunks:chunks.size};},
      mobAcceptanceFixture(speciesId,{freeze=true,preserveCitizens=false,position}={}){
        // Localhost ONLY. Real game GPU, voxel collision and camera; no fake
        // models, fabricated blocks, offscreen canvas or save mutations.
        const species=getSpecies(speciesId);
        if(!species||!mobSession||!mobRenderer||mobRuntimeError||mobSession.status().readonly)
          throw Error('Creature fixture requires active, healthy live game');
        if(position!==undefined&&(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||
          Math.hypot(position[0]-player.x,position[1]-player.feet,position[2]-player.z)>2.75))
          throw Error('Creature fixture position must be within interaction range');
        mobAcceptanceFrozen=freeze;mobAcceptanceHidden=false;
        const keptCitizens=preserveCitizens?
          [...civCitizens,...(stockSettlement?.citizens??[]),...(stockDesertCity?.citizens??[]),
            ...ordinaryStock.flatMap(owner=>owner.citizens)]:[];
        for(const mob of mobSession.engine.all()){
          if(keptCitizens.some(citizen=>citizen.id===mob.species.id))continue;
          if(mob.important)throw Error('Cannot replace a real bonded companion');
          if(mobSession.engine.get(mob.id))mobSession.engine.transition(mob.id,'removed');
        }
        const body=species.body,query=mobSession.query;
        const baseYaw=player.yaw,eyePos=eye();
        const distances=freeze?[5.5,4.5,6.5,3.5,7.5,8.5,2.6]:[1.25,1.75,2.6];
        let placed=null;
        function tryPlace(at){
          if(!query.grounded(at,body))return 'fixture body is '+query.volume(at,body)+
            ' with '+query.volume([at[0],at[1]-.035,at[2]],body)+' supporting volume';
          const [x,y,z]=at,focus=[x,y+body.height*.6,z];
          if(!query.lineOfSight(eyePos,focus))return 'fixture sightline is obstructed';
          const id=mobSession.engine.spawn(speciesId,at);
          if(id)placed={id,at,focus};
          return id?undefined:'the creature owner refused the clear grounded stance';
        }
        if(position){
          const reason=tryPlace(position);
          if(reason)throw Error(reason);
        }
        else for(const delta of [0,.22,-.22,.48,-.48,.8,-.8]){
          if(placed)break;
          const yaw=baseYaw+delta;
          for(const radius of distances){
            if(placed)break;
            const x=Math.floor(player.x+Math.sin(yaw)*radius)+.5;
            const z=Math.floor(player.z+Math.cos(yaw)*radius)+.5;
            for(let y=Math.floor(player.feet)+3;!placed&&y>=Math.floor(player.feet)-5;y-=.25)tryPlace([x,y,z]);
          }
        }
        if(!placed)throw Error('No real resident/grounded spawn for '+speciesId);
        const dx=placed.focus[0]-eyePos[0],dy=placed.focus[1]-eyePos[1],
          dz=placed.focus[2]-eyePos[2];
        player.yaw=Math.atan2(dx,dz);
        player.pitch=Math.max(-MAX_PITCH,Math.min(MAX_PITCH,
          Math.atan2(dy,Math.hypot(dx,dz))));
        return {speciesId,entityId:placed.id,position:placed.at,
          camera:[player.yaw,player.pitch],worldSeed:world.seed,
          schema:world.save().schema};
      },
      mobAcceptanceVisible(value){mobAcceptanceHidden=value===false;return !mobAcceptanceHidden;},
      mobAcceptanceSnapshot(trackedId){return {
        ...mobSession?.status(),visible:!mobAcceptanceHidden,
        ...(trackedId?{tracked:mobSession?.drawEntities().find(actor=>actor.id===trackedId)??null}:{}),
        drawn:Number(canvas.dataset.mobActors||0),
        drawCalls:Number(canvas.dataset.mobDrawCalls||0),
        gpuBytes:Number(canvas.dataset.mobGpuBytes||0),
        glError:gl.getError(),contextLost:gl.isContextLost(),
        scene:canvas.dataset.skyDrawn,renderedFrames:Number(canvas.dataset.renderedFrames)
      };},
      mobSourceRevision(){return mobSession?.query.revision()??null;},
      redwashAccess:readRedwashAccess,
      ...(civGameFixture&&redwashCitizen?{redwashCitizen:()=>mobSession?.citizenStatus?.(redwashCitizen.id)??null}:{}),
      ...(civGameFixture&&cinnabarWorker?{cinnabarWorker:()=>mobSession?.citizenStatus?.(cinnabarWorker.id)??null}:{}),
      ...(civGameFixture&&athenaeumLibrarian?
        {athenaeumLibrarian:()=>mobSession?.citizenStatus?.(athenaeumLibrarian.id)??null}:{}),
      ...(civGameFixture&&snowLibraryLibrarian?
        {snowLibraryLibrarian:()=>mobSession?.citizenStatus?.(snowLibraryLibrarian.id)??null}:{}),
      ...(civGameFixture&&meltglassInnkeeper?
        {meltglassInnkeeper:()=>mobSession?.citizenStatus?.(meltglassInnkeeper.id)??null}:{}),
      ...(civGameFixture&&saffroncupPublican?
        {saffroncupPublican:()=>mobSession?.citizenStatus?.(saffroncupPublican.id)??null}:{}),
      stockDunefluteInnkeeper(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:duneflute:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockFrostmugInnkeeper(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:frostmug:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockSnowWorkplace(occupation){
        const rooms={'barn-worker':'snowroot-provision-barn','bath-attendant':'hearthfrost-winter-baths'};
        const key=rooms[occupation];
        const citizen=key&&stockSettlement?.citizens.find(({id})=>id.endsWith(':'+key+':'+occupation));
        return citizen?{id:citizen.id,workday:mobSession?.citizenStatus?.(citizen.id)??null,
          tradeAvailable:stockSettlement.isTradeAvailable?.()===true,warmRoom:readWarmRoom()}:null;
      },
      stockBrassfanReception(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:brassfan:'));
        return citizen?{workday:mobSession?.citizenStatus?.(citizen.id)??null,access:stockSettlement.observe?.()??null}:null;
      },
      stockDesertLumberyardWorker(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.endsWith(':desert-lumberyard:lumber-worker'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockRimepineResident(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:snow-village:')&&id.includes(':rimepine-shelter:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockSnowVillageResident(id){
        if(!id?.startsWith('citizen:snow-village:')||!stockSettlement?.citizens.some(citizen=>citizen.id===id))return null;
        return mobSession?.citizenStatus?.(id)??null;
      },
      stockStonebridleResident(id){
        if(!id?.startsWith('citizen:mountain-town:'+world.seed+':')||
           !stockSettlement?.citizens.some(citizen=>citizen.id===id))return null;
        return mobSession?.citizenStatus?.(id)??null;
      },
      stockRedwashMerchant(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:redwash:'))??
          ordinaryStock.flatMap(owner=>owner.citizens).find(({id})=>id.startsWith('citizen:redwash:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      latticeWildlife(){return mobSession?.nativeFaunaStatus?.()??null;},
      frontierWildlife(species){return mobSession?.nativeFaunaActors?.(species)??[];},
      stockRedwashCounter(){return stockSettlement?.readStaffedCounter?.(id=>mobSession?.citizenStatus?.(id))??null;},
      stockDesertVillageResidents(){
        return (stockSettlement?.citizens??[]).filter(({id})=>id.startsWith('citizen:desert-village:'))
          .map(({id})=>mobSession?.citizenStatus?.(id)).filter(Boolean);
      },
      stockSunshaleAttendant(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:sunshale:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockCinnabarWorker(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:cinnabar:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockSaffroncupPublican(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:saffroncup:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockAthenaeumLibrarian(){
        const citizen=stockSettlement?.citizens.find(({id})=>id.startsWith('citizen:twin-wing-athenaeum:'));
        return citizen?mobSession?.citizenStatus?.(citizen.id)??null:null;
      },
      stockSaffrongateTeacher(){
        const teacher=stockSettlement?.citizens?.find(owner=>owner.id==='citizen:saffrongate-school:32231:teacher');
        return teacher?mobSession?.citizenStatus?.(teacher.id)??null:null;
      },
      stockCloverbridgeTeacher(){
        const teacher=stockSettlement?.citizens?.find(owner=>owner.id==='citizen:cloverbridge-school:-88:teacher');
        return teacher?{workday:mobSession?.citizenStatus?.(teacher.id)??null,visit:stockSettlement.observe()}:null;
      },
      stockEasternTownPublican(){
        const citizen=stockSettlement?.readEasternTownPublican?.();
        return citizen?{citizen,access:stockSettlement.observe()}:null;
      },
      stockCinnabarProduceVendor(){
        const owner=stockSettlement?.citizens?.find(citizen=>citizen.id.endsWith(':cinnabar-produce-counter:market-vendor'));
        return owner?mobSession?.citizenStatus?.(owner.id)??null:null;
      },
      needlewalkTrapStatus(){return needlewalkTrap?.status()??null;},
      needlewalkRegisterState(){return needlewalkRegister?.read()??null;},
      needlewatchEncounterStatus(){return needlewatchEncounter?.status()??null;},
      frontierArenaStatus(){return frontierLiveArena?.status()??null;},
      stockEasternDesertTownResidents(){
        return (stockSettlement?.citizens??[]).filter(owner=>owner.id.startsWith('citizen:desert-town:-1247:2:3:'))
          .map(owner=>mobSession?.citizenStatus?.(owner.id)).filter(Boolean);
      },
      stockWesternDesertTownResidents(){
        return (stockSettlement?.citizens??[]).filter(owner=>owner.id.startsWith('citizen:desert-town:-1247:-4:4:'))
          .map(owner=>mobSession?.citizenStatus?.(owner.id)).filter(Boolean);
      },
      stockTemperateTownResidents(){
        return (stockSettlement?.temperateTownResidents??[])
          .map(owner=>mobSession?.citizenStatus?.(owner.id)).filter(Boolean);
      },
      stockTemperateTownStaff(){
        return (stockSettlement?.temperateTownStaff??[])
          .map(owner=>mobSession?.citizenStatus?.(owner.id)).filter(Boolean);
      },
      stockTemperateTownService(){
        return { library:stockSettlement?.readTemperateLibrary?.()??null,
          treatment:stockSettlement?.readTemperateTreatment?.()??null };
      },
      stockDunefluteCityPublican(){return stockSettlement?.readDunefluteCityPublican?.()??null;},
      stockDesertCityPublican(){
        const publican=stockDesertCity?.publican;
        return publican?{citizen:mobSession?.citizenStatus?.(publican.id),access:stockDesertCity.counter?.read()??null}:null;
      },
      stockDesertCityRoute(){
        const blocked=stockDesertCity?.readBlockedRoute();
        return blocked?{blocked:[...blocked],publicanCurrent:Boolean(stockDesertCity.publican?.isCurrent())}:null;
      },
      stockDesertCityRouteCost(repeats=20){
        if(!stockDesertCity)return null;
        return {live:stockDesertCity.readRouteCheckCost(),measured:stockDesertCity.measureRouteCheck(repeats)};
      },
      stockDesertCityTransitions(){
        const publican=stockDesertCity?.publican;
        return publican?mobSession?.citizenTransitions?.(publican.id)??null:null;
      },
      stockDesertCityProduction(){
        const production=stockDesertCity?.production;
        return production?{ok:production.ok,funded:(production.funded??[]).map(receipt=>receipt.claim),
          unpaid:production.unpaid??null,refused:production.refused??production.state??null}:null;
      },
      stockDesertCityResidents(){
        const residents=stockDesertCity?.residents??stockSettlement?.citizens.filter(({id})=>id.startsWith('citizen:desert-city:'));
        return (residents??[]).map(({id})=>mobSession?.citizenStatus?.(id)).filter(Boolean);
      },
      stockDesertCityRoles(){
        return {
          marketWorker:mobSession?.citizenStatus?.(stockDesertCity?.marketWorker?.id)??null,
          guard:mobSession?.citizenStatus?.(stockDesertCity?.guard?.id)??null,
          awake:mobSession?.status().counts.awake??0,
        };
      },
      ...(civGameFixture&&developmentHost?.connectDesertCityResidents?{
        desertCityResident:()=>mobSession?.citizenStatus?.(desertCityResidents[0]?.id)??null,
        desertCityResidents:()=>desertCityResidents.map(({id})=>mobSession?.citizenStatus?.(id)).filter(Boolean),
        desertCityPublicanAccess:()=>desertCityPublicanCounter?.read()??null
      }:{}),
      ...(civGameFixture&&avalancheHospitalHealer?
        {avalancheHospitalHealer:()=>mobSession?.citizenStatus?.(avalancheHospitalHealer.id)??null}:{}),
      ...(civGameFixture&&sunshaleAttendant?
        {sunshaleAttendant:()=>mobSession?.citizenStatus?.(sunshaleAttendant.id)??null}:{}),
      ...(civGameFixture&&dunefluteInnkeeper?
        {dunefluteInnkeeper:()=>mobSession?.citizenStatus?.(dunefluteInnkeeper.id)??null}:{}),
      ...(civGameFixture&&frostmugInnkeeper?
        {frostmugInnkeeper:()=>mobSession?.citizenStatus?.(frostmugInnkeeper.id)??null}:{}),
      ...(civGameFixture&&willowsettingCitizen?{willowsettingCitizen:()=>mobSession?.citizenStatus?.(willowsettingCitizen.id)??null}:{}),
      ...(civGameFixture&&willowchoirCitizen?{willowchoirCitizen:()=>mobSession?.citizenStatus?.(willowchoirCitizen.id)??null}:{}),
      ...(civGameFixture&&streetGuard?{[townGuard?'townGuard':'cityGuard']:()=>mobSession?.citizenStatus?.(streetGuard.id)??null}:{}),
      ...(civGameFixture&&hillwoodScholar?
        {hillwoodScholar:()=>mobSession?.citizenStatus?.(hillwoodScholar.id)??null}:{}),
      ...(civGameFixture&&new URLSearchParams(location.search).has('temple-discovery-fixture')&&
        developmentHost?.connectTempleDiscovery?{
          willowchoirVisit:readWillowchoirVisit,
          willowchoirCourt:readWillowchoirCourt,
          openTempleDiscovery
        }:{}),
      ...(civGameFixture&&new URLSearchParams(location.search).has('production-funding-fixture')&&
        developmentHost?.connectProductionFunding?{openProductionFunding:terms=>developmentHost.connectProductionFunding(terms)}:{}),
      ...(civGameFixture&&new URLSearchParams(location.search).has('redwash-commerce-fixture')&&
        developmentHost?.connectRedwashCommerce?{
          openRedwashCommerce:terms=>developmentHost.connectRedwashCommerce(terms,readRedwashAccess)
        }:{}),
      ...(world.forgottenDepthsSource?{
        forgottenDepthsSource:()=>world.forgottenDepthsSource??null,
        forgottenDepthsDiscovery:()=>dungeonDiscovery?.read()??null,
        forgottenDepthsReward:()=>dungeonDiscovery?.rewardProposal()??null,
        forgottenDepthsModelCount:()=>dungeonModels?dungeonModels.size-Number(dungeonModels.has(MIMIC_COFFER_MODEL)):0,
        forgottenDepthsMimicCoffers:()=>dungeonDiscovery?.mimicCofferDraw()??[],
        forgottenDepthsEncounterTerminal:(id,encounterId)=>dungeonDiscovery?.isEncounterTerminal(id,encounterId)??null,
        forgottenDepthsLiveEncounter:(reference=false)=>{
          const runtime=dungeonEncounterRuntime;
          const candidate=reference===true?runtime?.boss:reference==='keeper'?runtime?.keeper:
            typeof reference==='string'?runtime?.candidate(reference):runtime?.archer;
          if(!candidate||!mobSession?.admitDungeonEncounter)return null;
          const actor=mobSession.engine.get(candidate.actorId);
          return {id:candidate.actorId,encounterId:candidate.encounterId,
            actor:actor?{position:actor.position,health:actor.health,state:actor.state,height:actor.species.body.height,
              grounded:actor.grounded,motionMode:actor.motionMode}:null,
            visible:mobSession.drawEntities().some(entity=>entity.id===candidate.actorId),
            ...(reference===true?{battle:mobSession.dungeonBossStatus()}:{}),
          };
        },
        forgottenDepthsTrap:()=>dungeonDiscovery?.trapStatus()??null,
        forgottenDepthsAlarm:()=>dungeonDiscovery?.alarmStatus()??null,
        forgottenDepthsCamp:()=>dungeonDiscovery?.readCamp()??null,
        forgottenDepthsFloodCells:id=>world.forgottenDepthsLayout?.floods.find(spec=>spec.id===id)?.cells??[],
        forgottenDepthsPlatformStations:id=>world.forgottenDepthsLayout?.platforms.find(spec=>spec.id===id)?.stations??[],
        forgottenDepthsAmbushDoor:id=>world.forgottenDepthsLayout?.ambushes.find(spec=>spec.id===id)?.door??[],
      }:{}),
      mobStatus(){return mobSession?.status()??null;},
      ...(new URLSearchParams(location.search).has('ordinary-roster-adoption')?{rehearseOrdinaryMobAdoption}:{}),
      mobRoster(){return mobSession?.drawEntities().map(m=>({id:m.id,species:m.species.id,position:m.position,state:m.state}))??[];},
      mobCommittedHealth(id){return committedMobRoster===undefined?null:
        mobSession?.engine.checkpoint().entities.find(actor=>actor.id===id)?.health??null;},
      mobPersistedRoster(){return mobSession?.engine.checkpoint().entities.map(m=>({
        id:m.id,species:m.species,position:[...m.position],state:m.state,important:m.important
      }))??[];},
      snapshot(){return {chunks:[...chunks.keys()],pending:[...pending.keys()],
        lastEditMeshKeys:[...lastEditMeshKeys],editMeshBatches,seed:world.seed,
        frameDriver:frameDriver.snapshot(),meshCadence:meshCadence.stats(),
        gpuRetry:gpuRetry.stats(),pack3PhysicalBlocks:pack3.runtime.size(),
        manual14PhysicalBlocks:manual14.layer.size(),
        graphics:{lost:graphicsLost,lossCount:graphicsLossCount,
          restoredCount:graphicsRestoreCount,shaderReady:Boolean(program&&skyProgram)}};}
    });
  }
  // Creative Phase 3: reuse the installed physical placement owners.
  const creativeCatalog=buildCreativeCatalog();
  creativeInventory=installCreativeInventory({
    catalog:creativeCatalog,includeCreatures:true,
    historyStatus:()=>creativeHistory.status(),onHistory:replayCreativeOwner,
    getActiveKey:()=>{
      if(creativeSpawnSpecies)return 'spawn:'+creativeSpawnSpecies;
      if(pack5Mode&&pack5Builder)return creativeCatalog.blocks.find(item=>item.owner==='pack5'&&item.symbol===pack5Family.value)?.key??null;
      return 'block:'+selected;
    },
    onOpen:()=>{
      if(!g2CreativeEnabled||!help.hidden||exploration.isOpen()||document.hidden||graphicsLost)return false;
      gameplayRecorder?.interrupt('Freeplay inventory opened');cancelAllPointers();
      help.hidden=false;help.classList.add('mw-inventory-paused');return true;
    },
    onClose:()=>{
      creativeActivationEpoch++;
      help.classList.remove('mw-inventory-paused');help.hidden=true;
      canvas.focus({preventScroll:true});
    },
    onRotate:item=>{
      if(item.kind==='spawn')return 'Creature eggs have no orientation';
      if(!g2CreativeEnabled||storageReadOnly)return 'Editing unavailable';
      const next=field=>{
        const n=(Number(field.value)+1)%4;field.value=String(n);
        field.dispatchEvent(new Event('change',{bubbles:true}));
        return item.name+' · rotated '+n*90+'°';
      };
      if(item.owner==='biome130')return next(biomeRotation);
      if(item.owner==='pack1'||item.owner==='pack4')return next(manual14Rotate);
      if(item.owner==='pack3')return pack3Palette.yaw.disabled?'Fixed orientation':next(pack3Palette.yaw);
      if(item.owner==='pack2'){document.getElementById('pack2Rotate').click();return pack2StateText.textContent;}
      if(item.owner==='pack5')return next(document.getElementById('pack5Rotation'));
      return item.name+' has fixed orientation';
    },
    onVariant:item=>{
      if(item.kind==='spawn')return 'Creature eggs have no material variant';
      if(!g2CreativeEnabled||storageReadOnly)return 'Editing unavailable';
      if(item.owner==='pack2'){
        document.getElementById(/water/i.test(item.name)?'pack2WaterLevel':'pack2Variant').click();
        return pack2StateText.textContent;
      }
      if(item.owner==='pack5'&&item.variants?.length){
        pack5Variant.value=item.variants[(item.variants.indexOf(pack5Variant.value)+1)%item.variants.length];
        return item.name+' · '+pack5Variant.value;
      }
      return item.name+' · variants are separate catalog entries';
    },
    onSelect:async item=>{
      if(!g2CreativeEnabled||storageReadOnly)throw Error('Freeplay editing unavailable');
      if(item.kind==='spawn'){
        if(!getSpecies(item.id)||!mobSession||typeof mobSession.spawnCreative!=='function'||
           mobSession.status()?.readonly!==false||!mobRenderer||mobRuntimeError)
          throw Error('Creature egg requires a writable live creature host and renderer');
        pack5ToggleEpoch++;pack5Mode=false;pack5Enabled.checked=false;creativePack5Owned=false;
        creativeSpawnSpecies=item.id;return;
      }
      if(item.kind!=='block')throw Error('Unknown Freeplay item');
      if(caveSession&&!['core','biome130'].includes(item.owner))throw Error('Shaped materials require a normal world');
      if(item.owner==='pack5'){
        const requestedWorld=world,epoch=creativeActivationEpoch;
        if(!await ensurePack5Loaded()||world!==requestedWorld||epoch!==creativeActivationEpoch||
           !g2CreativeEnabled||storageReadOnly||caveSession)throw Error('Pack 5 selection canceled');
        pack5Family.value=item.symbol;
        if(pack5Family.value!==item.symbol)throw Error('Pack 5 family not installed');
        pack5Family.dispatchEvent(new Event('change',{bubbles:true}));
        pack5Variant.value=item.variants[0];
        if(pack5Variant.value!==item.variants[0])throw Error('Pack 5 variant not installed');
        pack5ToggleEpoch++;pack5Enabled.checked=true;pack5Mode=true;creativePack5Owned=true;creativeSpawnSpecies=null;return;
      }
      let target;
      if(item.owner==='core'||item.owner==='pack2')target=document.querySelector('[data-block="'+item.id+'"]');
      else if(item.owner==='biome130')target=biomeSelect;
      else if(item.owner==='pack1'||item.owner==='pack4')target=manual14Select;
      else if(item.owner==='pack3')target=pack3Palette.material;
      if(!target)throw Error('Placement owner not mounted: '+item.key);
      if(target.dataset.block)target.click();
      else {target.value=String(item.id);target.dispatchEvent(new Event('change',{bubbles:true}));}
      if(selected!==item.id)throw Error('Material selection not confirmed: '+item.key);
      pack5ToggleEpoch++;pack5Mode=false;pack5Enabled.checked=false;creativePack5Owned=false;creativeSpawnSpecies=null;
    }
  });
  inventoryHeader.addEventListener('click',()=>{
    if(g2CreativeEnabled)creativeInventory.open();
  });
  g2Sync();

  saveHealth.textContent=storageReadOnly?
    'READ ONLY: damaged world data preserved; import or select another seed.':
    'Schema-1 saved edits; checksum journal and verified previous-world backup.';
  message(recoveryNote||'Move, look, mine and place · ☰ for help');
  // Restore saved shaped pieces without enabling construction editing.
  void restoreSavedPack5Scene();
  if(!document.hidden)frameDriver.resume();
  // Recorder is installed only after a valid world and WebGL render loop exist.
  // Recording never touches canonical saves, gameplay controls or GPU state.
  document.getElementById('gameBuild').textContent='Build '+GAME_RELEASE;
  installGameUpdater({
    button:document.getElementById('checkGameUpdate'),
    status:document.getElementById('gameUpdateStatus'),
    baseUrl:new URL('../',import.meta.url),
    hasUnsavedChanges:()=>changed
  });
  gameplayRecorder=installGameplayRecorder({
    canvas,button:document.getElementById('captureToggle'),
    panel:document.getElementById('capturePanel'),
    video:document.getElementById('capturePreview'),
    info:document.getElementById('captureInfo'),
    saveLink:document.getElementById('captureSave'),
    shareButton:document.getElementById('captureShare'),
    closeButton:document.getElementById('captureClose'),
    canRecord:()=>help.hidden&&!exploration.isOpen()&&!graphicsLost&&!photoMode?.active()
  });
  const audioContext=globalThis.AudioContext??globalThis.webkitAudioContext;
  const soundControl=document.getElementById('worldSoundEffects');
  const ambienceControl=document.getElementById('worldAmbience');
  if(soundControl&&ambienceControl&&typeof audioContext==='function'){
    worldEditSound=mountWorldEditSound({gestureTarget:document,control:soundControl,ambienceControl,
      createContext:()=>new audioContext(),
      canUnlock:()=>help.hidden&&!exploration.isOpen()&&!document.hidden&&!graphicsLost,
      blockNames:BLOCK_NAMES});
  }else{
    if(soundControl)soundControl.disabled=true;
    if(ambienceControl)ambienceControl.disabled=true;
  }
  const particleControl=document.getElementById('worldEditParticles');
  if(particleControl){
    worldEditParticles=mountWorldEditParticles({gl,control:particleControl,
      mediaQuery:reducedMotion,blockNames:BLOCK_NAMES});
  }
  function configureCameraEffects(){
    cameraEffects?.configure({enabled:cameraControl.checked,reducedMotion:reducedMotion?.matches===true});
  }
  if(cameraControl){
    cameraEffects=createCameraEffects({clearance:offset=>safePolishPitch(offset.pitch)});
    configureCameraEffects();
    cameraControl.addEventListener('change',configureCameraEffects);
    reducedMotion?.addEventListener?.('change',configureCameraEffects);
  }
  const photoRoot=document.getElementById('worldPhotoControls');
  if(photoRoot&&cameraEffects){
    const photoSettings=photoRoot.closest('details');
    photoMode=mountFixedPhoto({canvas,root:photoRoot,camera:cameraEffects,urls:URL,worldToken:()=>world,
      recorderState:()=>gameplayRecorder.state(),
      canEnter:()=>photoSettings?.open===true&&!document.hidden&&!graphicsLost&&!help.hidden&&!exploration.isOpen()&&
        !help.classList.contains('mw-inventory-paused')&&!g2Active()&&!nativeDimension&&!crossingBusy&&
        document.getElementById('capturePanel').hidden});
  }
}





