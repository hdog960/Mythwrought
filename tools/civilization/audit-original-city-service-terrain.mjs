import {graniteglow450Successor,deriveGraniteglow450Successor,requireGraniteglow450Successor} from './pending-graniteglow450-source-local.mjs';
import {exactCarpenterSeat} from '../../src/civilization/carpenter-seat-pins.mjs';
import {deriveCarpenterSeatSource,requireCarpenterSeatSuccessor} from './pending-carpenter-seat-source.mjs';
import {isRegisteredTownPetShop} from '../../src/civilization/original-pet-shops.mjs';
import { chunkCoord, chunkWindow } from '../../src/voxel.mjs';
import {rebindMountedMerchantGrade} from './mounted-merchant-grade-rebind.mjs';
import {merchantGradeCourseCountMatches} from './merchant-grade-course-count.mjs';
import {rankedVillagePotionMerchant,rankedVillageSnowTailorMerchant,rankedTownSnowMagicMerchant,rankedTownForestPotionMerchant,rankedVillageMountainTailorMerchant,rankedForestMagicMerchant} from './ranked-temperate-village-potion-merchant.mjs';
import {switchbackStoneMarketWorkdays} from '../../src/civilization/original-mountain-market-workday.mjs';
import {observeBearing,emptyTerrainResult,sourceSurveyEnvelope} from './empty-terrain-survey.mjs';
import {smallBarracksIds,smallBarracksSource} from '../../src/civilization/small-barracks-sources.mjs';
import {barracksStockAlcoveSource,deriveBarracksStockAlcove} from './pending-barracks-stock-alcove.mjs';
import {ownerFileOptions,nativeOwnerGeometry} from './prestige-owner-claims.mjs';
import { bankFixtureVariant, bankApproachLength, bankHillSource, bankPlacement, expandedLedgerBank } from '../../src/civilization/bank-source.mjs';
import { bankClerkSources, inspectBankClerk } from '../../src/civilization/original-bank.mjs';
import { freshModuleRoofScreen } from './fresh-module-roof-screen.mjs';
import {protectedHillContacts} from './protected-hill-contacts.mjs';
import {createHillRefusalIndex,rankOrdinaryHillParcels} from './rank-ordinary-hill-parcels.mjs';
import { isAlternateMasonId, matchesMasonSource } from '../../src/civilization/stonemason-identities.mjs';
import { armorers } from '../../src/civilization/original-armorers.mjs';
import { stonemasons } from '../../src/civilization/original-stonemasons.mjs';
import {lookoutSources} from '../../src/civilization/original-watchtower-lookout.mjs';
import {createSourceLookoutRetreatAlignment} from './lookout-retreat-alignment.mjs';
import {chooseInstitutionHillBase} from '../../src/civilization/institution-hill-base-pick.mjs';
import {inspectRegisteredSchool} from "../../src/civilization/ordinary-registered-school.mjs";
import {fitAuthoredWorkerDoorways} from '../../src/civilization/worker-doorway-course.mjs';
import {waterImmersion} from '../../src/physics.mjs';
import {projectMountainMerchantFootprint} from '../../src/civilization/mountain-merchant-tree-projection.mjs';
import {claimedColumns} from './plan-initial-prestige-frontage.mjs';
import {hillRefusalOwner,nominateClearHillCenters} from './clear-hill-centers.mjs';
import {sharedGatehouseGateSources} from '../../src/civilization/original-gatehouse-gate.mjs';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedGeneralStorePlacement,isDesertManuscriptShop,registeredTownTailorSource} from '../../src/civilization/original-general-store.mjs';
import {planShiftAside,shopLotScreen,shopHillPoseScreen,checkMountedShopSeats} from './workday-observer.mjs';
import {reviewedGeneralStoreStreet} from '../../src/civilization/ordinary-reviewed-general-store.mjs';
import {customerCourse} from './reviewed-general-store.mjs';
import {smallForgeCandidates} from '../../src/civilization/original-blacksmith-workplace.mjs';
import {villageLumberyards} from '../../src/civilization/original-village-lumberyards.mjs';
import {materialWorkshops, workshopForProducer} from '../../src/civilization/original-material-workshops.mjs';
const registeredVillageGatehouse=(id,version,biome)=>sharedGatehouseGateSources.some(row=>row.canonicalId===id&&(version===undefined||row.sourceVersion===version&&id.split(':')[2]===biome));
const registeredVillageCraft=(id,version,biome,settlement)=>[...smallForgeCandidates.filter(row=>row.classification==='village'),...villageLumberyards,...materialWorkshops].some(row=>row.canonicalId===id&&(version===undefined||row.sourceVersion===version&&row.biome===biome&&row.classification===settlement));
import {villageButchers} from '../../src/civilization/original-village-butchers.mjs';
import {villageButcherStreet} from '../../src/civilization/ordinary-village-butcher.mjs';
import {villageButcherPlacement} from './village-butcher-source.mjs';
import { villagePublicanForPlot, hasPublicanTable } from '../../src/civilization/original-village-publicans.mjs';
import { villagePublicanStreet, villagePublicanTerms } from '../../src/civilization/ordinary-village-publican.mjs';
import { villageBakeries } from '../../src/civilization/original-village-bakeries.mjs';
import { villageBakeryStreet } from '../../src/civilization/ordinary-village-bakery.mjs';
import { villageBakeryPlacement } from './village-bakery-source.mjs';
import {approvedSaffronRiverbendSuccessor,deriveApprovedSaffronRiverbendSuccessor} from './pending-approved-saffron-riverbend-successor.mjs';
import {approvedArmorerRoofSuccessor,deriveApprovedArmorerRoofSuccessor} from './pending-armorer-roof-successor.mjs';
import {exactStockWorkshop} from '../../src/civilization/exact-stock-workshop-lineage.mjs';
import {deriveStockWorkshop,requireStockWorkshopSuccessor} from './exact-stock-workshop.mjs';
import {approvedMediumBakerySuccessor,deriveApprovedMediumBakerySuccessor} from './pending-medium-bakery-successor.mjs';
import {prepareApprovedMediumBakeryUpperFit} from './approved-medium-bakery-upper-fit.mjs';
import {institutionRoadIntermediatesClear,hasAdjacentPavedFrontage} from './rank-local-road-outlets.mjs';
import { inspectLedgerClerk, ledgerSource } from '../../src/civilization/ordinary-ledger-clerk.mjs';
import {civicVillageStreet} from '../../src/civilization/original-civic-hall.mjs';
import {prepareOrdinaryInstitutionHill,prepareOrdinaryMerchantHill,chooseMerchantHillBase,ordinaryTheaterHillDoorLanes,supportsOrdinaryInstitutionHillSite,registeredTownForgeHillPolicy,supportsOrdinaryInstitutionHillBiome,readOrdinaryInstitutionHillTreeProbe,readOrdinaryInstitutionHillTreeProbes,ordinaryInstitutionHillCenters} from '../../src/civilization/ordinary-theater-hill.mjs';
import {readVillagePlacementSave,draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {openManual14ConstructionWorldStorage} from '../../src/civilization/manual14-construction-world-storage.mjs';
import {openManual14ExpandedStore} from '../../src/builder-assets/manual14-expanded-store.mjs';
import {settlementCellProtected} from '../../src/civilization/site-discovery.mjs';
import {WORLD_MAX_Y} from '../../src/depth.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {inspectAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
import{inspectMountedSourceStyleOwners}from'./dev-mounted-source-style-preflight.mjs';
import{insetMasonPilots,insetDesertPilot,insetMountainPilot}from'../../src/civilization/inset-mason-pilot.mjs';
import{deriveInsetMasonPilot,deriveInsetDesertPilot,deriveInsetMountainPilot}from'./inset-mason-pilot-source.mjs';
import {deriveMasonStockThree} from './pending-mason-stock-three.mjs';
import {masonStockThreeSource} from '../../src/civilization/mason-stock-three-lineage.mjs';
import {inspectAuthoredArmorerModuleRoofContact} from './prestige-module-roof-contact.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { originalMaterialBudgetAlignment, originalTradeManual14Cells } from './audit-original-trade-section-phases.mjs';
import { MANUAL14_EXPANDED_MAX_ROWS, manual14OriginalCount } from '../../src/builder-assets/manual14-expanded-documents.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import {openStagedShopWorld} from './open-staged-shop-world.mjs';
import { Manual14ChunkBudgetExceeded } from '../../src/builder-assets/manual14-mesh.mjs';
import { Pack3UncertifiedRotation, resolveAuthoredPack3Asset, resolvePack3BuilderAsset } from '../../src/builder-assets/pack3.mjs';
import { Pack3ChunkBudgetExceeded } from '../../src/builder-assets/pack3-runtime.mjs';
import { brassfanWorkplace } from '../../src/civilization/brassfan-reception.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectSettlementHomes } from '../../src/civilization/desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces, inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { inspectRegionalStableShelter } from '../../src/civilization/icetrail-animal-shelter.mjs';
import { resolveOriginalManual14Construction } from '../../src/civilization/manual14-expanded-world.mjs';
import { readLodgingPolicy } from '../../src/civilization/lodging-policy.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { inspectOriginalCivicHall } from '../../src/civilization/original-civic-hall.mjs';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { inspectOriginalGroundedInstitutionCourse } from '../../src/civilization/original-library-course.mjs';
import { isOriginalInstitutionBlueprint } from '../../src/civilization/original-institution.mjs';
import { isOriginalMountainMarket } from '../../src/civilization/original-mountain-market.mjs';
import { originalForestBathhouses } from '../../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { originalRegionalTownBaths } from '../../src/civilization/ordinary-town-baths.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { isSettlementSizeEligible, representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain, screenIndexedFoundation } from '../../src/civilization/settlement-foundation-centers.mjs';
import { isOriginalModuleBlueprint, mountSettlementConstruction, originalModuleStaticPlacements, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { findVillageConnection, scanVillageConnection, verifyPavedVillageConnections, hasWalkableSettlementEntrance, inspectWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { hearthPlotReservation, scanHearthPlot, inspectExactTradePlotApproaches } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { collides } from '../../src/voxel.mjs';
import { physicalCellY,runtimeSectionForY } from '../../src/world-height.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { captureCityAuditEntranceCourse } from './capture-city-audit-entrance-course.mjs';
import { originalModulePlacement, verifyOriginalModuleNavigation } from './original-module-placement.mjs';
import { verifyAuthoredInnReception, verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openPinnedOriginalGeometryTransfers, readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

import { inventoryInspectionFor } from '../../src/civilization/original-inventory-inspection.mjs';
import { seedSortingFor } from '../../src/civilization/original-seed-sorting.mjs';
import {freshRegions,confirmFreshSite} from './prestige-fresh-regions.mjs';
import {openPinnedRetainedShopPoseFilter} from './prestige-shop-route-residency-advisory.mjs';
const [builder, output, requestedSeed, generator, regionText, ...selection] = process.argv.slice(2);
const retainedShopOption=selection.find(x=>x.startsWith('--retained-shop-residency='));if(retainedShopOption)selection.splice(selection.indexOf(retainedShopOption),1);
// A Town bath registered at its own exact version and turn may use the Town hearth probe.
const registeredTownBaths = Object.values(originalRegionalTownBaths).flat();
let seedText=requestedSeed;
const freshOnly=selection.includes('--fresh-preflight');
const alternatives=selection.find(v=>v.startsWith('--fresh-alternates='));
if(freshOnly)selection.splice(selection.indexOf('--fresh-preflight'),1);
if(alternatives)selection.splice(selection.indexOf(alternatives),1);
const ownerFiles=ownerFileOptions(selection);
const upperOption = selection.find(arg => arg.startsWith('--rank-upper-resident='));
if (upperOption) selection.splice(selection.indexOf(upperOption),1);
// Registered Village craft must always retain the actual entrance course consumed by the installed job verifier.
if((selection.includes('--village-module-probe') && selection.some(id=>registeredVillageCraft(id))||selection.includes('--town-module-probe')&&selection.filter(id=>smallForgeCandidates.some(row=>row.classification==='town'&&row.canonicalId===id)).length===1&&selection.filter(id=>/^r3[ab]?:/.test(id)).length===1) && !selection.includes('--capture-public-approach-course')) selection.push('--capture-public-approach-course');
const directoryOption = selection.find(value => value.startsWith('--geometry-directory='));
const geometryDirectory = directoryOption?.slice('--geometry-directory='.length);
const geometryManifestOption = selection.find(value => value.startsWith('--geometry-manifest-sha256='));
const geometryManifestSha256 = geometryManifestOption?.slice('--geometry-manifest-sha256='.length);
const homeOption = selection.find(value => value.startsWith('--native-homes='));
const villageHomeOption = selection.find(value => value.startsWith('--village-homes='));
const homeReportPath = homeOption?.slice('--native-homes='.length) ?? villageHomeOption?.slice('--village-homes='.length);
const homeReport = homeReportPath && JSON.parse(await readFile(homeReportPath));
const reservedLotsOption = selection.find(value => value.startsWith('--reserved-village-lots='));
const reservedLotsBytes = reservedLotsOption && await readFile(reservedLotsOption.slice('--reserved-village-lots='.length));
const reservedLots = reservedLotsBytes ? JSON.parse(reservedLotsBytes).held : [];
assert.ok(!reservedLotsOption || Array.isArray(reservedLots) && reservedLots.length > 0 &&
  reservedLots.every(({ bounds }) => Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isSafeInteger) &&
    bounds[0] < bounds[2] && bounds[1] < bounds[3]), 'Retained lots require valid original boundaries');
const forestBathsOnly = selection.some(value => value.startsWith('--forest-baths='));
const forestOption = selection.find(value => /^--forest-(baths|services)=/.test(value));
const forestReport = forestOption && JSON.parse(await readFile(forestOption.slice(forestOption.indexOf('=') + 1)));
const hearthOption = selection.find(value => /^--(?:desert-services|hearth-workplaces|city-hearth-workplaces|town-hearth-workplaces)=/.test(value));
const cityHearth = hearthOption?.startsWith('--city-hearth-workplaces=');
const townHearth=hearthOption?.startsWith('--town-hearth-workplaces=')===true;
const hearthReportPath = hearthOption?.slice(hearthOption.indexOf('=') + 1);
const hearthBytes = hearthReportPath && await readFile(hearthReportPath);
const hearthReport = hearthBytes && JSON.parse(hearthReportPath.endsWith('.gz') ? gunzipSync(hearthBytes) : hearthBytes);
const shelterOption = selection.find(value => /^--(?:regional|town|pristine-town)-shelters=/.test(value));
const shelterReport = shelterOption && JSON.parse(await readFile(shelterOption.slice(shelterOption.indexOf('=') + 1)));
const pristineTownShelterProbe = shelterOption?.startsWith('--pristine-town-shelters=') === true;
const townShelterProbe = pristineTownShelterProbe || shelterOption?.startsWith('--town-shelters=') === true;
const retainedOption = selection.find(value => /^--retained-(?:shelter|workplace)-placement=/.test(value));
const retainedWorkplace = retainedOption?.startsWith('--retained-workplace-placement=');
const retainedReport = retainedOption && JSON.parse(await readFile(retainedOption.slice(retainedOption.indexOf('=') + 1)));
const priorOption = selection.find(value => /^--prior-(?:approach|module-batch)-refusals=/.test(value));
const retryModuleBatch = priorOption?.startsWith('--prior-module-batch-refusals=');
const priorBytes = priorOption && await readFile(priorOption.slice(priorOption.indexOf('=') + 1));
const priorReport = priorBytes && JSON.parse(priorBytes);
const serviceReport = forestReport ?? hearthReport ?? shelterReport;
const innWorkplaces = [...originalRegionalInns, brassfanWorkplace];
const serviceBiome = forestReport ? 'enchanted-forest' :
  cityHearth || hearthOption?.startsWith('--desert-services=') ? 'desert' : null;
const townTradeProbe = selection.includes('--town-trade-probe');
const townModuleProbe = selection.includes('--town-module-probe');
const villageModuleProbe = selection.includes('--village-module-probe');
const moduleProbe=townModuleProbe||villageModuleProbe;
const townInstitutionProbe = selection.includes('--town-institution-probe');
// The same exact r4 institution probe on a pristine stock Village, for a registered Village healers-house.
const villageInstitutionProbe = selection.includes('--village-institution-probe');
const institutionProbe = townInstitutionProbe || villageInstitutionProbe;
// A registered Village butcher or bakery uses the same bank, placement, workplace and street proof as a reviewed general store.
const townBankProbe = selection.includes('--town-bank-probe');
const bankProbe = townBankProbe || selection.includes('--village-bank-probe');
const villageMerchantSources=[...generalStoreSources,...villageButchers,...villageBakeries];
const storeBankOption=selection.find(v=>v.startsWith('--village-general-store-bank='));
const villageGeneralStoreProbe=Boolean(storeBankOption);
const storeBankRaw=storeBankOption&&await readFile(storeBankOption.slice('--village-general-store-bank='.length));
const storeBank=storeBankRaw&&JSON.parse(storeBankRaw);
let retainedMerchantHill;
if(storeBank?.retainedMerchantHill){
  const {path,sha256}=storeBank.retainedMerchantHill,raw=await readFile(path);assert.equal(createHash('sha256').update(raw).digest('hex'),sha256,'Changed actual retained merchant hill evidence');
  const old=JSON.parse(raw),row=old.results.find(r=>r.canonicalId===storeBank.source.canonicalId&&r.sourceVersion===storeBank.source.sourceVersion);
  assert.deepEqual(old.site,storeBank.site);assert.equal(old.saveUnchanged,true);assert.equal(row.state,'exception');
  assert.equal(row.mountedRefusals.length,1);assert(['Builder orientation must be north/east/south/west or 0..3','Mounted merchant workplace and exact fixtures/route refused'].includes(row.mountedRefusals[0].reason));
  const {origin,turns}=row.mountedRefusals[0];assert.equal(turns,0);assert.deepEqual([origin[0],origin[2]],storeBank.preflight.mountainTreeOrigin);
  assert(row.merchantHillMeasurement?.grade?.courses.length===2&&row.merchantTreeProjection?.contacts.length>0);
  retainedMerchantHill={origin,measurement:row.merchantHillMeasurement,tree:row.merchantTreeProjection,sha256};
}
let storeRetry;
if(storeBank?.retry){const {path,sha256,origin}=storeBank.retry,raw=await readFile(path);assert.equal(createHash('sha256').update(raw).digest('hex'),sha256,'Changed causal merchant refusal evidence');const old=JSON.parse(raw),row=old.results.find(r=>r.canonicalId===storeBank.source.canonicalId&&r.sourceVersion===storeBank.source.sourceVersion),failure=row?.mountedRefusals?.find(r=>JSON.stringify(r.origin)===JSON.stringify(origin));
 assert.deepEqual(old.site,storeBank.site);assert.equal(old.saveUnchanged,true);assert.equal(row.state,'exception');assert.equal(failure?.turns,0);assert.equal(failure?.reason,'Missing certified structural mount at '+origin.map((v,i)=>v+[2,4,3][i]).join(','));storeRetry=origin;
}
if(storeBank?.roadRetry){const {path,sha256,origin}=storeBank.roadRetry,raw=await readFile(path);
 assert.deepEqual(origin,storeRetry,'Road diagnostic may not change the previously verified one-pose correction');assert.equal(createHash('sha256').update(raw).digest('hex'),sha256,'Changed exact road refusal evidence');
 const old=JSON.parse(raw),row=old.results.find(r=>r.canonicalId===storeBank.source.canonicalId&&r.sourceVersion===storeBank.source.sourceVersion);
 assert.deepEqual(old.site,storeBank.site);assert.equal(old.saveUnchanged,true);assert.equal(row.state,'exception');assert.equal(row.attempts,1);
 assert.deepEqual(row.mountedRefusals,[{origin,turns:0,type:'AssertionError',reason:'Cold stock merchant entrance/road refused'}]);}
// Shop banks derive the class from the pinned registration, never the supplied site.
const townShop = villageGeneralStoreProbe && generalStoreSources.some(shop =>
  shop.settlement === 'town' && shop.size === 'large' && (['potion-shop','magic-shop','butcher'].includes(shop.category)||isRegisteredTownPetShop(shop)||isDesertManuscriptShop(shop)||registeredTownTailorSource(shop)) &&
  shop.canonicalId === storeBank?.source?.canonicalId && shop.sourceVersion === storeBank.source.sourceVersion &&
  shop.placementSha256 === storeBank.source.placementContractSha256);
const classification = townShop || townBankProbe ? 'town' : bankProbe || villageInstitutionProbe || villageGeneralStoreProbe || villageModuleProbe ? 'village' : townTradeProbe || townModuleProbe || townInstitutionProbe || townShelterProbe || townHearth ? 'town' :
  !cityHearth && (serviceReport || villageHomeOption) ? 'village' : 'city';
const siteOption = selection.find(value => value.startsWith(forestReport ? '--forest-clearing=' :
  '--' + classification + '-site='));
const alternateSite = siteOption === undefined ? 0 : Number(siteOption.match(/=(\d+)$/)?.[1]);
const orientationOption = selection.find(value => value.startsWith('--turn='));
const commonTurn = orientationOption === undefined ? undefined : Number(orientationOption.slice('--turn='.length));
const turnReportOption = selection.find(value => value.startsWith('--turns-from='));
const paveWorkplaces = selection.find(value => value === '--pave-hearth-workplaces');
const authoredTradeOption = selection.find(value => value === '--authored-trade-fixtures');
const capturePublicApproach = selection.includes('--capture-public-approach-course');
const diagnoseApproaches = selection.find(value => value === '--diagnose-public-approaches');
const wideCityOption = selection.find(value => value === '--wide-city-survey');
const schoolCourses = selection.includes('--school-courses');
const civicCourse = selection.includes('--civic-course');
const boundedFooting = selection.includes('--bounded-footing');
const sourceStageFlag = selection.find(value => value.startsWith('--source-stage='));
const terrainReachFlag = selection.find(value => value.startsWith('--terrain-reach='));
const terrainReach = terrainReachFlag ? Number(terrainReachFlag.match(/^--terrain-reach=(\d+)$/)?.[1]) : undefined;
const terrainCenterFlag = selection.find(value => value.startsWith('--terrain-center='));
const terrainCenter = terrainCenterFlag?.match(/^--terrain-center=(-?\d+),(-?\d+)$/)?.slice(1).map(Number);
const maxBaseYFlag = selection.find(value => value.startsWith('--max-base-y='));
const minBaseYFlag = selection.find(value => value.startsWith('--min-base-y='));
const maxBaseY = maxBaseYFlag ? Number(maxBaseYFlag.match(/^--max-base-y=(\d+)$/)?.[1]) : undefined;
const minBaseY = minBaseYFlag ? Number(minBaseYFlag.match(/^--min-base-y=(\d+)$/)?.[1]) : undefined;
const wideSurvey = Boolean(homeReport || wideCityOption);
const ids = selection.filter(value => ![directoryOption, geometryManifestOption, orientationOption, turnReportOption, homeOption, villageHomeOption, forestOption, hearthOption, shelterOption, retainedOption,
  priorOption, siteOption, authoredTradeOption, diagnoseApproaches, wideCityOption, paveWorkplaces, reservedLotsOption,
  terrainReachFlag, terrainCenterFlag, maxBaseYFlag, minBaseYFlag, sourceStageFlag,storeBankOption,
  '--capture-public-approach-course', '--bounded-footing', '--school-courses', '--civic-course', '--town-trade-probe', '--town-module-probe', '--village-module-probe',
  '--town-institution-probe', '--village-institution-probe', '--village-bank-probe', '--town-bank-probe'].includes(value));
let seed = Number(seedText), region = regionText?.split(',').map(Number);
const seedStore = townHearth && ids.length === 1 && terrainReachFlag && commonTurn === 0 &&
  paveWorkplaces && capturePublicApproach && (seedSortingFor(hearthReport.results.find(r => r.canonicalId === ids[0])) ??
    inventoryInspectionFor(hearthReport.results.find(r => r.canonicalId === ids[0])));
if (seedStore) {
  const record = hearthReport.results.find(r => r.canonicalId === seedStore.canonicalId);
  assert.equal(createHash('sha256').update(JSON.stringify(record.placement)).digest('hex'), seedStore.placementContractSha256);
  assert.deepEqual(record.workday.nativeBinding, seedStore);
  assert(record.workday.liveCoverage && record.workday.verifiedMovementTicks.length === 2 &&
    record.workday.verifiedMovementTicks.every(n => Number.isSafeInteger(n) && n > 0));
}
const {registeredTownGrainProbe}=await import('./registered-town-grain-probe.mjs');
const townGrain=townHearth&&registeredTownGrainProbe({ids,hearthReport,commonTurn,terrainReachFlag,paveWorkplaces,capturePublicApproach});
const townCounter = townHearth && ids.length === 1 && terrainReachFlag && commonTurn === 0 &&
  hearthReport?.results?.some(service => {
    if (service.canonicalId !== ids[0] || service.turns !== commonTurn) return false;
    const row = villagePublicanForPlot(service);
    return row?.settlement === 'town' && row.placementSha256 ===
      createHash('sha256').update(JSON.stringify(service.placement)).digest('hex');
  });
assert.ok(builder && output && generator && /^-?\d+$/.test(seedText ?? '') && seed === (seed | 0) &&
  region?.length === 2 && region.every(Number.isSafeInteger) && ids.length > 0 && ids.length <= 8 && new Set(ids).size === ids.length &&
  (!directoryOption || geometryDirectory) &&
  (!geometryManifestOption || geometryDirectory && /^[a-f0-9]{64}$/.test(geometryManifestSha256)) && (!orientationOption || /^--turn=[0-3]$/.test(orientationOption)) &&
  (!turnReportOption || turnReportOption.length > '--turns-from='.length && !orientationOption && !retainedOption) &&
  Number.isSafeInteger(alternateSite) && selection.length === ids.length + Number(Boolean(directoryOption)) +
  Number(Boolean(geometryManifestOption)) + Number(Boolean(orientationOption)) + Number(Boolean(homeOption)) + Number(Boolean(villageHomeOption)) +
  Number(Boolean(forestOption)) + Number(Boolean(hearthOption)) + Number(Boolean(shelterOption)) + Number(Boolean(retainedOption)) + Number(Boolean(siteOption)) +
  Number(Boolean(priorOption)) + Number(Boolean(turnReportOption)) + Number(Boolean(authoredTradeOption)) + Number(Boolean(diagnoseApproaches)) +
  Number(Boolean(wideCityOption)) + Number(schoolCourses) + Number(civicCourse) + Number(Boolean(paveWorkplaces)) +
  Number(Boolean(reservedLotsOption)) + Number(boundedFooting) + Number(capturePublicApproach) +
  Number(Boolean(terrainReachFlag)) + Number(Boolean(maxBaseYFlag)) + Number(Boolean(minBaseYFlag)) + Number(Boolean(terrainCenterFlag)) +
  Number(bankProbe) + Number(townTradeProbe) + Number(townModuleProbe) + Number(villageModuleProbe) + Number(townInstitutionProbe) + Number(villageInstitutionProbe) + Number(villageGeneralStoreProbe) + Number(Boolean(sourceStageFlag)) &&
  (!bankProbe || ids.length === 1 && bankClerkSources.some(s => s.canonicalId === ids[0] && (s.size === 'large') === townBankProbe) && terrainReachFlag &&
    !institutionProbe && !villageGeneralStoreProbe && !townTradeProbe && !moduleProbe && !serviceReport &&
    !homeReport && !priorReport && !retainedReport && !sourceStageFlag && commonTurn === 0) &&
  (!villageGeneralStoreProbe || ids.length===1&&villageMerchantSources.some(s=>s.canonicalId===ids[0]&&(s.settlement??'village')===classification)&&terrainReachFlag&&!institutionProbe&&!townTradeProbe&&!moduleProbe&&!serviceReport&&!homeReport&&!priorReport&&!retainedReport&&!sourceStageFlag&&commonTurn===0&&storeBank?.site?.classification===classification) &&
  (!capturePublicApproach || ids.length === 1) &&
  (!sourceStageFlag || !priorReport && !retainedReport && sourceStageFlag.length > '--source-stage='.length) &&
  (!(schoolCourses || civicCourse) || classification === 'city' && !(schoolCourses && civicCourse)) &&
  (!townTradeProbe || !moduleProbe && !serviceReport && !villageHomeOption &&
    ids.length === 1 && ids[0].startsWith('r2:') && terrainReachFlag) &&
  (!moduleProbe || !serviceReport && !homeReport && ids.every(id => /^r3[ab]?:/.test(id))) && (!villageModuleProbe || !townModuleProbe && !institutionProbe && !townTradeProbe && ids.length===1 && (registeredVillageGatehouse(ids[0]) || registeredVillageCraft(ids[0]) || smallBarracksIds.includes(ids[0])) && terrainReachFlag && commonTurn===0) &&
  (!institutionProbe || !townTradeProbe && !moduleProbe && !serviceReport && !homeReport && !(townInstitutionProbe && villageInstitutionProbe) &&
    ids.length === 1 && ids[0].startsWith('r4:') && terrainReachFlag) &&
  (!townShelterProbe || shelterReport && sourceStageFlag && terrainReachFlag && !townTradeProbe && !townModuleProbe &&
    (pristineTownShelterProbe ? !reservedLotsOption : reservedLotsOption)) &&
  (!reservedLotsOption || villageHomeOption || townShelterProbe || (townModuleProbe || institutionProbe) && terrainReachFlag) &&
  (!terrainCenterFlag || terrainReachFlag && terrainCenter?.every(Number.isSafeInteger) && settlementRegionContains(...region, ...terrainCenter)) &&
  (!terrainReachFlag || (ids.length === 1 || townModuleProbe && ids.length <= 4) && !wideSurvey && !retainedOption &&
    Number.isSafeInteger(terrainReach) && terrainReach >= 32 && terrainReach <= 192) &&
  (!maxBaseYFlag || ids.length === 1 && Number.isSafeInteger(maxBaseY) && maxBaseY >= 4 && maxBaseY <= 22) &&
  (!minBaseYFlag || ids.length === 1 && Number.isSafeInteger(minBaseY) && minBaseY >= 4 && minBaseY <= (maxBaseY ?? 22)) &&
  (!(wideCityOption || authoredTradeOption) || classification === 'city') &&
  (!boundedFooting || wideCityOption && ids.length === 1) &&
  (!paveWorkplaces || hearthReport && (classification === 'village' || cityHearth || townHearth)) && (!townHearth || seedStore || townCounter || townGrain || ids.length===1&&terrainReachFlag&&originalRegionalInns.some(inn=>inn.canonicalId===ids[0]&&inn.settlement==='town'&&inn.placementContractSha256&&inn.turns===commonTurn)||ids.length===1&&terrainReachFlag&&registeredTownBaths.some(bath=>bath.canonicalId===ids[0]&&bath.placementContractSha256&&bath.turns===commonTurn)||ids.length===1&&(ids[0].startsWith('r1:inn:mountain:')||ids[0]==='r1:inn:temperate:large:001'||ids[0]==='r1:inn:desert:large:004'||ids[0]==='r1:farm-barn:snow:large:001'||ids[0]==='r1:farm-barn:enchanted-forest:large:003'||ids[0]==='r1:farm-barn:mountain:large:002'||ids[0]==='r1:farm-barn:mountain:small:004'||ids[0]==='r1:bathhouse:temperate:large:001'||ids[0]==='r1:bathhouse:temperate:large:002'||ids[0]==='r1:bathhouse:snow:large:001'||ids[0]==='r1:bathhouse:mountain:large:001')&&terrainReachFlag&&commonTurn===0) &&
  [homeOption, villageHomeOption, forestOption, hearthOption, shelterOption].filter(Boolean).length <= 1 &&
  (!retainedOption || !priorOption && (retainedWorkplace ? hearthReport : shelterReport)) &&
  (!retryModuleBatch || classification === 'city' && ids.length === 1 && !wideSurvey && !terrainReachFlag) &&
  (!(homeOption || villageHomeOption) || homeReport),
'Pass BUILDER OUTPUT SEED GENERATOR REGION and up to eight originals. Town shelter scope requires signed stages, a bounded terrain window and held lots or a pristine same-world archive.');
if (upperOption) assert(/^--rank-upper-resident=[a-f0-9]{64}$/.test(upperOption) &&
  townHearth && paveWorkplaces && terrainReachFlag && ownerFiles && commonTurn === 0 &&
  !retainedOption && !priorOption && !sourceStageFlag && generator === 'mythwrought-world-ascension-v120',
  'Upper ranking requires a fresh owner-pinned Town hearth, paving and exact contract');
const began = performance.now();
const load = file => import(pathToFileURL(resolve(builder, file)));
const [{ builderHead, builderTree, git, inherited, sources }, { createPlacementContract, planBuildingPlacement },
  { hearthsDoorCrossing }, { createTradeFixtureContract }, { traceTradeNavigation }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
]);
// Never retarget a held bank, reserved lot, site index, prior refusal or fixed terrain window.
const fresh = generator==='mythwrought-world-ascension-v120' && ids.length===1 &&
  (institutionProbe||moduleProbe||townTradeProbe||bankProbe) &&
  ![serviceReport,homeReport,storeBankOption,priorOption,retainedOption,sourceStageFlag,
    reservedLotsOption,siteOption,turnReportOption,terrainCenterFlag].some(Boolean);
assert(fresh||!(freshOnly||alternatives),'Fresh selection requires one unbound v120 probe');
let nomination;
if(fresh){
  const [id]=ids,entry=inherited.get(id),version=sources.get(id)?.version;
  assert(entry&&version,'Unknown fresh original');
  const first=seedText+':'+regionText.replace(',',':');
  const more=alternatives?alternatives.slice('--fresh-alternates='.length).split(','):[];
  nomination=freshRegions([first,...more],classification,entry.biome);
  ownerFiles?.checkCurrent();
  const inset=insetMasonPilots.find(p=>p.canonicalId===id);let candidateVersion=version,candidateContract=null;if(inset){assert.deepEqual([entry.sourceVersion,version],[inset.previous,inset.previous]);const {blueprint:frozen}=await readOriginalGeometryTransfer(inherited,sources.get(id));const authored=inset===insetMountainPilot?deriveInsetMountainPilot(frozen) :inset===insetDesertPilot?deriveInsetDesertPilot(frozen):masonStockThreeSource(id)?deriveMasonStockThree(frozen):deriveInsetMasonPilot(frozen);assert.equal(createHash('sha256').update(JSON.stringify(authored)).digest('hex'),inset.sourceVersion);assert(matchesMasonSource(id,authored,inset.sourceVersion));const candidate=find=>createHash('sha256').update(JSON.stringify(find)).digest('hex');candidateContract=candidate(createPlacementContract(originalModulePlacement(authored,inset.sourceVersion,entry.biome)));assert.equal(candidateContract,inset.placementContractSha256);candidateVersion=inset.sourceVersion;}
  const record={freshRegionPreflight:{canonicalId:id,sourceVersion:candidateVersion,predecessorVersion:version,candidateContractSha256:candidateContract,...nomination,
    authority:false,worldOpened:false,placement:false}};
  if(freshOnly||!nomination.selected){
    console.log(JSON.stringify(record));
    process.exitCode=nomination.selected?0:1;
    // No world, bank generation, or output artifacts in this mode.
    await new Promise(done=>process.stdout.write('',done));
    process.exit(process.exitCode);
  }
  if(alternatives)assert(ownerFiles,'Fresh alternate dispatch requires the current owner inputs');
  console.error(JSON.stringify(record));
  ({seed,region}=nomination.selected);
  seedText=String(seed);
}
const loadPinnedTransfer = geometryManifestOption && await openPinnedOriginalGeometryTransfers(geometryDirectory, {
  builderHead, builderTree, manifestSha256: geometryManifestSha256,
});
if (homeReport) assert.deepEqual([homeReport.builderHead, homeReport.builderTree], [builderHead, builderTree]);
if (serviceReport) assert.deepEqual([serviceReport.builderHead, serviceReport.builderTree], [builderHead, builderTree]);
const authoredTradeFixtures = new Map();
if (authoredTradeOption) {
  const qualification = resolve(builder, 'docs/building-pool/unified');
  const index = await readFile(resolve(qualification, 'qualification/fixture-placement-candidates.json'));
  const byId = new Map(JSON.parse(index).rows.map(row => [row.canonicalId, row]));
  const indexSha256 = createHash('sha256').update(index).digest('hex');
  const witnessBytes = new Map();
  for (const canonicalId of ids) {
    const source = sources.get(canonicalId), entry = inherited.get(canonicalId), fixture = byId.get(canonicalId);
    assert.ok(canonicalId.startsWith('r2:') && ['bookshop', 'jeweler', 'tailor', 'butcher'].includes(entry?.category) &&
      fixture && source?.version === fixture.sourceVersion, 'Expected an exact frozen trade fixture for ' + canonicalId);
    const { testedSite, placement } = fixture;
    assert.match(testedSite.evidence, /^qualification\/[a-zA-Z0-9_.-]+\.json$/);
    if (!witnessBytes.has(testedSite.evidence)) witnessBytes.set(testedSite.evidence, await readFile(resolve(qualification, testedSite.evidence)));
    const bytes = witnessBytes.get(testedSite.evidence);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), testedSite.evidenceSha256);
    const witness = JSON.parse(bytes).rows.find(row => row.canonicalId === canonicalId && row.version === source.version);
    assert.equal(witness?.replay?.snapshotDigest, testedSite.snapshotSha256);
    const contract = createPlacementContract(placement);
    assert.deepEqual(contract.dimensions, entry.dimensions);
    assert.ok(contract.orientations.includes(testedSite.turns), 'Original trade witness turn differs from its placement contract');
    authoredTradeFixtures.set(canonicalId, { contract, evidence: { indexSha256, witness: testedSite.evidence,
      witnessSha256: testedSite.evidenceSha256, snapshotSha256: testedSite.snapshotSha256,
      turns: contract.orientations } });
  }
}
const turnBytes = turnReportOption && await readFile(turnReportOption.slice('--turns-from='.length));
const turns = new Map();
if (turnBytes) {
  const report = JSON.parse(turnBytes);
  assert.deepEqual([report.builderHead, report.builderTree, report.generator, report.saveUnchanged], [builderHead, builderTree, generator, true]);
  for (const canonicalId of ids) {
    const matching = report.results.filter(row => row.canonicalId === canonicalId && row.sourceVersion === sources.get(canonicalId)?.version);
    const turn = matching[0]?.accepted?.turns;
    assert.ok(matching.length === 1 && matching[0].state === 'native-placement' && [0, 1, 2, 3].includes(turn),
      `Missing verified turn for ${canonicalId}`);
    turns.set(canonicalId, turn);
  }
}
const values = new Map();
const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
const worldStarted = performance.now();
let retainedWorld;
const priorSurvey = retainedReport ?? priorReport;
if (priorSurvey) {
  assert.deepEqual([priorSurvey.builderHead, priorSurvey.builderTree, priorSurvey.seed, priorSurvey.generator, priorSurvey.saveUnchanged],
    [builderHead, builderTree, seed, generator, true]);
  assert.equal(priorSurvey.site.id, 'civ:surface-v1:' + [seed, ...region].join(':'));
  const flag = retainedOption ?? priorOption;
  const reportPath = flag.slice(flag.indexOf('=') + 1);
  for (const row of priorSurvey.results) {
    if (row.state !== 'native-placement' || sources.get(row.canonicalId)?.version !== row.sourceVersion) continue;
    const record = await readFile(reportPath + '.' + row.canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8')
      .catch(error => { if (error.code !== 'ENOENT') throw error; });
    if (!record) continue;
    const digest = createHash('sha256').update(record).digest('hex');
    assert.equal(digest, row.accepted.stageSha256);
    const { stage } = openVillagePlacementStage(record, { site: priorSurvey.site.id, seed, generator });
    const plot = stage.plots.find(plot => plot.canonicalId === row.canonicalId);
    assert.deepEqual([plot.sourceVersion, plot.origin, plot.turns], [row.sourceVersion, row.accepted.origin, row.accepted.turns]);
    storageForVillageImage(seed, stage.before, storage);
    const opened = openM2World(storage, planM2WorldChoice(seedText));
    assert.equal(opened.world.base.generationProfile.generator, generator);
    retainedWorld = { world: opened.world, digest };
    break;
  }
}
let archivedSource;
if (sourceStageFlag) {
  const path = sourceStageFlag.slice('--source-stage='.length);
  const bytes = await readFile(path);
  const raw = JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  const record = raw.placement;
  const scope = villagePlacementStageScope(record);
  assert.deepEqual([scope?.seed, scope?.generator], [seed, generator], 'The source stage must use this exact stock generation');
  const { stage } = openVillagePlacementStage(record, scope);
  assert.ok(stage && !stage.road && !stage.service && !stage.extension, 'The source stage must be an original cohort placement');
  if (townShelterProbe) {
    const target = 'civ:surface-v1:' + [seed, ...region].join(':');
    assert.ok(consecutiveVillageRoadStages(record, raw.paving ?? raw.paved, scope),
      'Town shelter scope requires a signed placement and paving pair');
    if (pristineTownShelterProbe) {
      assert.notEqual(scope.site, target, 'Pristine Town probe requires a separate original source site');
      assert.deepEqual(JSON.parse(stage.before.base[0]).edits, [], 'Pristine Town probe requires untouched saved terrain');
      assert.ok(Object.entries(stage.before).every(([owner, bytes]) => owner === 'base' || owner === 'profile' ||
        bytes.every(value => value === null)), 'Pristine Town probe requires empty construction owners');
    } else assert.equal(scope.site, target, 'Held Town lots require placement and paving at the same site');
  }
  storageForVillageImage(seed, stage.before, storage);
  const opened = openM2World(storage, planM2WorldChoice(seedText));
  assert.equal(opened.source, 'primary');
  assert.equal(opened.world.base.generationProfile.generator, generator);
  archivedSource = { world: opened.world, scope, sha256: createHash('sha256').update(bytes).digest('hex') };
}
const { world } = retainedWorld ?? archivedSource ?? await createMountainV8CandidateWorld(seedText, { confirmed: true, storage, generator,
  factory: { databases: async () => [], open() { throw Error('Native City service assessment is read-only'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
const worldMilliseconds = Math.round(performance.now() - worldStarted);
const site = discoverProceduralSettlementSite(world, ...region, alternateSite);
if(nomination)confirmFreshSite(nomination,site);
if(villageGeneralStoreProbe){const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');assert.deepEqual(site,storeBank.site,'Changed actual historical Village descriptor');assert.equal(sha(site),storeBank.siteSha256);assert.equal(storeBank.seed,seed);assert.equal(sha(storeBank.before),storeBank.beforeSha256);assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),storeBank.before,'Different actual six-bank pristine before');}
assert.ok(site?.classification === classification && (!serviceBiome || site.biome === serviceBiome));
const surveySite = terrainCenter ? { ...site, center: [terrainCenter[0], site.center[1], terrainCenter[1]] } : site;
if (retainedReport) assert.deepEqual([retainedReport.builderHead, retainedReport.builderTree, retainedReport.seed, retainedReport.generator,
  retainedReport.site.id, retainedReport.saveUnchanged], [builderHead, builderTree, seed, generator, site.id, true]);
if (priorReport) assert.deepEqual([priorReport.builderHead, priorReport.builderTree, priorReport.seed, priorReport.generator,
  priorReport.site, priorReport.saveUnchanged], [builderHead, builderTree, seed, generator, site, true]);
mountSettlementConstruction(world, storage, { allowCompactPack1: true, includePack3: boundedFooting });
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(), [...values]]);
const before = snapshot();
const bearing = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
const outsideRegion = (x, z) => !settlementRegionContains(...region, x, z);
const occupiedLot = (x, z) => reservedLots.some(({ bounds: [minX, minZ, maxX, maxZ] }) =>
  x >= minX && x < maxX && z >= minZ && z < maxZ);
const owners=ownerFiles?.forSeed(seed);
const outsideWindow = (x, z) => outsideRegion(x, z) || occupiedLot(x, z) ||
  terrainReach !== undefined && (Math.abs(x - surveySite.center[0]) > terrainReach || Math.abs(z - surveySite.center[2]) > terrainReach);
const outsideSearch=(x,z)=>outsideWindow(x,z)||owners?.occupied(x,z)===true;
const assetRoot = new URL('../../assets/civilization/', import.meta.url);
const catalogRoot = new URL('http://localhost/assets/civilization/');
let terrain, bearingSurvey, production, archiveReads = 0, transferReads = 0, rejectedBeforeRead = 0;
const results = [], producerBlobs = new Map();

// The four original arcades cannot use one straight line through the
// building to reach the first approach. Verify every lane independently.
// Paving below must then join their outer ends to one connected network.
function allBankApproaches(world, candidate, bank) {
  const { plan, approaches } = candidate;
  if (bank?.canonicalId !== 'r2:bank:enchanted-forest:small:02')
    return plan.entrances.every(e => hasWalkableSettlementEntrance(world, candidate, e));
  return plan.entrances.length === 18 && approaches.length === 18 &&
    plan.entrances.every((entry, i) => hasWalkableSettlementEntrance(world,
      { plan: { ...plan, entrances: [entry] }, approaches: [approaches[i]] }, entry));
}

function prepareArcadeStreet(world, storage, survey, candidate, expandedManual14Store,
    hill, reserved) {
  const { site } = survey, { plan, approaches } = candidate;
  const columns = new Map(), courses = [], hubs = [], cross = [];
  const reject = (state, at) => ({ ok: false, state, at });
  const ground = (x,z) => {
    const key = x + ',' + z;
    if (!columns.has(key)) columns.set(key, readSettlementPlotBearing(world,x,z,site.biome));
    return columns.get(key);
  };
  const water = (x,z) => {
    for (let dx=-1; dx<=1; dx++) for (let dz=-1; dz<=1; dz++)
      if (ground(x+dx,z+dz)?.water) return true;
    return false;
  };
  const blocked = (x,z) => outsideSearch(x,z) || reserved(x,z) || water(x,z);
  const legal = (x,y,z) => !blocked(x,z) && !settlementCellProtected(world,x,y,z);
  const join = (a,b) => {
    if (!hill.current()) return null;
    const search = scanVillageConnection(world, site, a, b, blocked, {
      bearingColumnAt: ground, isCurrent: hill.current, detourMargin: 12,
      canUseStep: (_, [x,y,z]) => legal(x,y-1,z),
    });
    let result = search.next();
    while (!result.done && hill.current()) result = search.next();
    const link = result.done && result.value;
    return link?.forward.ok && link.reverse.ok && link.route.length >= 3 &&
      link.route.at(-1).join() === b.join() && institutionRoadIntermediatesClear(link.route, legal)
      ? link.route : null;
  };
  // All spurs on each side share a natural junction outside the five
  // reserved steps. The same stock two-way search connects the junctions.
  const dirs = { north:[0,-1], east:[1,0], south:[0,1], west:[-1,0] };
  for (const [facing,[dx,dz]] of Object.entries(dirs)) {
    const ends = plan.entrances.flatMap((e,i) => e.facing === facing ? [approaches[i].at(-1)] : []);
    if (!ends.length) return reject('missing-arcade',facing);
    const center = axis => Math.floor(ends.reduce((s,p) => s+p[axis],0)/ends.length);
    let found = false;
    for (const gap of [4,3,5,6]) {
      const x=center(0)+dx*gap, z=center(2)+dz*gap, column=ground(x,z);
      if (!column || !legal(x,column.topY,z)) continue;
      const hub=[x,column.topY+1,z], spurs=[];
      for (const end of ends) {
        const course = join(end,hub);
        if (!course) break;
        spurs.push(course);
      }
      if (spurs.length !== ends.length) continue;
      hubs.push(hub);
      courses.push(...spurs);
      found=true;
      break;
    }
    if (!found) return reject('no-verified-arcade-street',facing);
  }
  for (let i=0; i<4 && cross.length<3; i++) {
    const link = join(hubs[i],hubs[(i+1)%4]);
    if (link) cross.push(link);
  }
  if (cross.length!==3 || courses.length!==18) return reject('disconnected-arcades',hubs);
  const links = [...courses,...cross];
  const { plan: paving } = prepareSurveyedRoadPlacement({
    survey: { ...survey, links }, world, storage, expandedManual14Store, retainPack3Owner:true,
    verifyNavigation:true, retainNaturalApproaches:true, isReserved: (x,z) => outsideSearch(x,z) || water(x,z),
  });
  return paving.ok ? { ...paving, institutionRoad: {
    course:courses[0], courses, network:links, retainedStart:null,
  }} : paving;
}

// Check the same street, fixtures, grounded service point and terms used by the live publican.
function inspectPavedPublican(world, scope, paved, row, interior) {
  const [plot] = paved.plots;
  assert.equal(paved.plots.length, 1);
  assert.deepEqual(villagePublicanForPlot(plot), row);
  const terms = villagePublicanTerms(plot);
  assert.ok(terms && terms.merchantId === plot.canonicalId && terms.placementVersion === plot.sourceVersion,
    'Missing source-bound publican terms');
  assert.ok(villagePublicanStreet(world, scope, plot, paved.road.map(r => r.at.join(','))),
    'Cold publican street or doorway refused');
  const [mounted] = inspectVillageWorkplaces(world, paved.plots, [row]);
  assert.ok(mounted?.publicCell && mounted.route.length > 1, 'Cold publican fixtures or route refused');
  assert.deepEqual([mounted.route, mounted.publicCell], [interior.route, interior.publicCell]);
  const query = createWorldQuery(createM7MobCollisionReader(world), {
    resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }),
  });
  const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === (row.appearance ?? 'aw:seed-trader'));
  const worker = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const outward = walkResidentRoute(query, mounted.route, scope.seed, worker);
  const returning = walkResidentRoute(query, mounted.route.toReversed(), scope.seed, worker);
  assert.ok(outward.ok && returning.ok, JSON.stringify({ reason: 'publican-workday', outward, returning }));
  return { fixtures: row.fixtures, stockPolicyRevision: terms.stockPolicyRevision,
    verifiedMovementTicks: [outward.ticks, returning.ticks], outward, returning };
}

// The original Frostrein entrance is ten cells inside the north edge. The
// five-step trade approach stops inside the reserved pad. Prove the remaining
// straight lane on the signed hill projection, before the pad becomes committed
// edits. Never expose a prepared cell to the road survey as free terrain.
function frostreinRecess(world, proof, candidate) {
  const {plan, approaches} = candidate;
  const [ox,y,oz] = plan.origin, x = ox+31;
  const gate = plan.entrances[0];
  if (plan.turns !== 0 || plan.entrances.length !== 1 || gate.facing !== 'north' ||
      gate.at.join() !== [x,y+1,oz+10].join() || approaches.length !== 1 ||
      approaches[0].at(-1).join() !== [x,y,oz+5].join()) return null;
  const fills = new Map(proof.rows.brush.edits.map(e=>[e.at.join(),e]));
  const course = [], cells = [];
  for (let z=oz+5; z>=oz-1; z--) {
    if (outsideSearch(x,z)) return null;
    const before = readSettlementPlotBearing(world,x,z,'snow');
    const after = readSettlementPlotBearing(proof.view,x,z,'snow');
    if (!before || before.water || !after || after.water || after.topY !== y-1 ||
        before.topY > after.topY) return null;
    for (let u=x-1; u<=x+1; u++) for (let v=z-1; v<=z+1; v++) {
      if (outsideSearch(u,v) || readSettlementPlotBearing(world,u,v,'snow')?.water ||
          readSettlementPlotBearing(proof.view,u,v,'snow')?.water) return null;
    }
    for (let level=before.topY-2; level<=y+2; level++) {
      const at = [x,level,z], old = world.get(...at), id = proof.view.get(...at);
      if (settlementCellProtected(world,...at)) return null;
      if (old !== id) {
        const row = fills.get(at.join());
        if (old !== 0 || row?.prior !== old || row.state.id !== id || level>=y) return null;
      }
      cells.push({at,id});
    }
    course.push([x,y,z]);
  }
  return verifyPavedVillageConnections(proof.view,[course]).ok ? {course,cells} : null;
}

function intactFrostreinRecess(world, {course,cells}) {
  return cells.every(({at,id})=>world.get(...at)===id && !world.manual14Layer?.get?.(at) &&
    !world.pack3Runtime?.get?.(at) && !world.pack5Layer?.cell?.(at)) &&
    verifyPavedVillageConnections(world,[course]).ok;
}

function prepareScopedAccess(world, storage, survey, candidate, expandedManual14Store, hill, publican) {
  const { site } = survey;
  const ownReservation = hearthPlotReservation(candidate);
  const reserved = (x, z) => ownReservation(x, z) || occupiedLot(x, z);
  if (hill && candidate.plan.canonicalId === 'r2:bank:enchanted-forest:small:02' &&
      candidate.approaches.length === 18)
    return prepareArcadeStreet(world, storage, survey, candidate, expandedManual14Store, hill, reserved);
  const start = candidate.approaches[0].at(-1);
  const [x, , z] = start;
  let refusal = { ok: false, state: 'no-walkable-exterior-road' };
  if(candidate.plan.canonicalId.startsWith('r3:gatehouse:')&&candidate.approaches.length===2){
    const courses=[],counts={};
    const tally=k=>{counts[k]=(counts[k]??0)+1;};
    const columns=new Map();
    const column=(a,b)=>{const key=a+','+b;if(!columns.has(key))columns.set(key,readSettlementPlotBearing(world,a,b,site.biome));return columns.get(key);};
    const water=(a,b)=>{for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(column(a+dx,b+dz)?.water)return true;return false;};
    const legal=(a,y,b)=>!outsideSearch(a,b)&&!reserved(a,b)&&!water(a,b)&&!settlementCellProtected(world,a,y,b);
    const current=hill?.current??(()=>true);
    for(const approach of candidate.approaches){
      const origin=approach.at(-1);let chosen;
      for(const distance of [4,6,10,14]){
       for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
        if(!current())return {ok:false,state:'gatehouse-road-deadline',counts};
        const a=origin[0]+dx*distance,b=origin[2]+dz*distance,bearing=column(a,b);
        if(!bearing||bearing.water||!legal(a,bearing.topY,b)){tally('reserved-or-no-bearing');continue;}
        const end=[a,bearing.topY+1,b];
        const search=scanVillageConnection(world,site,origin,end,(x,z)=>outsideSearch(x,z)||reserved(x,z)||water(x,z),{
          bearingColumnAt:column,isCurrent:current,detourMargin:12,canUseStep:(_from,[x,y,z])=>legal(x,y-1,z)});
        let step=search.next();while(!step.done&&current())step=search.next();
        const link=step.done&&step.value;
        if(link?.forward.ok&&link.reverse.ok&&link.route.at(-1)?.join()===end.join()&&institutionRoadIntermediatesClear(link.route,legal)){chosen=link.route;break;}
        tally('no-verified-two-way-route');
       }
       if(chosen)break;
      }
      if(!chosen)return {ok:false,state:'gatehouse-opposite-road-unavailable',counts};
      courses.push(chosen);
    }
    // Both opposite entrances must join one connected street network. Use
    // the stock physics-verified router around the building, never across it.
    const join=(from,to)=>{
      const search=scanVillageConnection(world,site,from,to,(x,z)=>outsideSearch(x,z)||reserved(x,z)||water(x,z),{
        bearingColumnAt:column,isCurrent:current,detourMargin:32,canUseStep:(_from,[x,y,z])=>legal(x,y-1,z)});
      let step=search.next();while(!step.done&&current())step=search.next();
      const link=step.done&&step.value;
      return link?.forward.ok&&link.reverse.ok&&institutionRoadIntermediatesClear(link.route,legal)?link.route:null;
    };
    const from=courses[0].at(-1),to=courses[1].at(-1),direct=join(from,to);let cross=direct&&[direct];
    if(!cross){
      // A wide building can hide its far gate beyond that router's 32-block limit. Keep the limit and go round the nearer end
      // through one natural point beside it: each half is the same two-way search.
      const {min:[minX,,minZ],max:[maxX,,maxZ]}=candidate.plan.bounds,z=Math.floor((minZ+maxZ)/2),gateX=(from[0]+to[0])/2;
      const ends=gap=>gateX-minX<maxX-gateX?[minX-1-gap,maxX+gap]:[maxX+gap,minX-1-gap];
      for(const x of [3,6,10,14].flatMap(ends)){
        if(!current())break;
        const ground=column(x,z);if(!ground||ground.water||!legal(x,ground.topY,z)){tally('no-ground-beside');continue;}
        const beside=[x,ground.topY+1,z],first=join(from,beside),second=first&&join(beside,to);
        if(second){cross=[first,second];break;}
        tally('no-way-round');
      }
    }
    if(!cross)return {ok:false,state:'gatehouse-street-network-no-connection',counts};
    const links=[...courses,...cross];
    const {plan}=prepareSurveyedRoadPlacement({survey:{...survey,links},world,storage,retainNaturalApproaches:true,verifyNavigation:true,expandedManual14Store,retainPack3Owner:true,isReserved:(a,b)=>outsideSearch(a,b)||water(a,b)});
    return plan.ok?{...plan,institutionRoad:{course:courses[0],courses,network:links,counts,retainedStart:null}}:plan;
  }
  if(hill){
    const columns=new Map(),counts={},tally=k=>{counts[k]=(counts[k]??0)+1;};
    const column=(x,z)=>{
      const key=[x,z].join(',');
      if(!columns.has(key))columns.set(key,readSettlementPlotBearing(world,x,z,site.biome));
      return columns.get(key);
    };
    const own=(x,z)=>outsideSearch(x,z)||reserved(x,z);
    const water=(x,z)=>{
      for(let a=x-1;a<=x+1;a++)for(let c=z-1;c<=z+1;c++)if(column(a,c)?.water)return true;
      return false;
    };
    const legal=(x,y,z)=>!own(x,z)&&!water(x,z)&&!settlementCellProtected(world,x,y,z);
    // The first reserved exterior cell stays natural. Only this exact,
    // mounted, bidirectional step may seed the remaining public road.
    let roadStart=start, naturalPrefix=[];
    if(hill.merchantGrade){
      // The exact installed merchant hill already owns two stock-verified
      // exterior grade courses. Preserve the actual grade as a natural
      // approach rather than treating fresh, authenticated brush support as
      // an unrelated saved reservation when expanding the public road.
      let courses=hill.merchantGrade.courses;
      const gradeRefusal=merchantGradeDiagnostic=>({ok:false,state:'merchant-grade-prefix-unverified',counts,merchantGradeDiagnostic});
      if(!merchantGradeCourseCountMatches(candidate.plan.entrances,courses))
        return gradeRefusal({kind:'entrance-cardinality-or-descriptor',entrances:candidate.plan.entrances,courses});
      for(const [routeIndex,course] of courses.entries()){
        if(!Array.isArray(course)||course.length<3)return gradeRefusal({kind:'grade-course-too-short-or-invalid',routeIndex,course});
        for(const at of course){
          const [a,,b]=at;
          if(outsideSearch(a,b))return gradeRefusal({kind:'outside-owner-search',routeIndex,at,course});
          if(water(a,b))return gradeRefusal({kind:'water-or-water-buffer',routeIndex,at,course});
        }
      }
      const physical=verifyPavedVillageConnections(world,courses);
      if(!physical.ok){
        const corrected=rebindMountedMerchantGrade(world,candidate,courses,{outsideSearch,water});
        if(!corrected)return gradeRefusal({kind:'mounted-bidirectional-physics',physical,courses,candidateApproaches:candidate.approaches,approachFill:candidate.approachFill});
        courses=corrected.courses;
        console.log(JSON.stringify({merchantGradeMountedRebinding:corrected.changes,original:hill.merchantGrade.courses,courses}));
      }
      const matching=courses.find(c=>c.some(p=>p.join()===start.join())||Math.abs(c[0][0]-start[0])+Math.abs(c[0][2]-start[2])===1&&verifyPavedVillageConnections(world,[[start,c[0]]]).ok);
      if(!matching){
        // Recessed original merchants have a longer stock approach. Its already
        // authenticated tail can lie beyond the hill grade's shorter exterior ray.
        // Retain the actual mounted approaches only when both exact grade ends
        // occur on distinct corresponding physical routes, and both are walkable.
        const actual=candidate.approaches;
        if(actual.length!==courses.length||!courses.every((c,k)=>{
          const ix=actual[k].findIndex(p=>p.join()===c.at(-1).join());
          return ix>=0&&ix<actual[k].length-1&&verifyPavedVillageConnections(world,[actual[k].slice(ix)]).ok;
        })||outsideSearch(start[0],start[2])||water(start[0],start[2]))
          return {ok:false,state:'merchant-grade-prefix-not-at-mounted-entrance',counts,start,courses,actual};
      }else{
        const i=matching.findIndex(p=>p.join()===start.join());
        const prefix=i>=0?matching.slice(i):[start,...matching];
        if(!verifyPavedVillageConnections(world,[prefix]).ok)return {ok:false,state:'merchant-grade-prefix-not-bidirectional',counts};
        roadStart=prefix.at(-1);naturalPrefix=prefix.slice(0,-1);
      }
    }
    // A verified institution ramp is the same mounted natural approach authority as a merchant grade. Preserve only the matching physically traversable suffix.
    if(hill.institutionGrade&&!hill.merchantGrade){
      const courses=hill.institutionGrade.courses;
      if(!Array.isArray(courses)||!courses.length||courses.some(c=>!Array.isArray(c)||c.length<3||c.some(([a,,b])=>outsideSearch(a,b)||water(a,b)))||!verifyPavedVillageConnections(world,courses).ok)return {ok:false,state:'institution-grade-prefix-unverified',counts};
      const matching=courses.find(c=>c.some(p=>p.join()===start.join())||Math.abs(c[0][0]-start[0])+Math.abs(c[0][2]-start[2])===1&&verifyPavedVillageConnections(world,[[start,c[0]]]).ok);
      if(matching){const i=matching.findIndex(p=>p.join()===start.join()),prefix=i>=0?matching.slice(i):[start,...matching];if(!verifyPavedVillageConnections(world,[prefix]).ok)return {ok:false,state:'institution-grade-prefix-not-bidirectional',counts};roadStart=prefix.at(-1);naturalPrefix=prefix.slice(0,-1);}

    }
    const facing=candidate.plan.entrances[0]?.facing;
    const dir={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[facing];
    const [ox,,oz]=candidate.plan.origin,[w,,d]=hill.dimensions;
    const [wx,wz]=candidate.plan.turns%2?[d,w]:[w,d];
    if (hill.frostrein) {
      const {course} = hill.frostrein;
      if (naturalPrefix.length || course[0].join() !== start.join() ||
          course.some(([a,,b])=>outsideSearch(a,b)||water(a,b)) ||
          !intactFrostreinRecess(world,hill.frostrein))
        return {ok:false,state:'stable-recess-mismatch',counts};
      roadStart=course.at(-1);
      naturalPrefix=course.slice(0,-1);
    }
    if(dir&&!hill.merchantGrade&&!naturalPrefix.length){
      const u=x+dir[0],v=z+dir[1],ground=column(u,v);
      const exterior=u===ox-1&&facing==='west'||u===ox+wx&&facing==='east'||
        v===oz-1&&facing==='north'||v===oz+wz&&facing==='south';
      if(exterior&&ownReservation(u,v)&&!outsideSearch(u,v)&&!water(u,v)&&ground&&!ground.water&&
        !settlementCellProtected(world,u,ground.topY,v)){
        const next=[u,ground.topY+1,v];
        if(verifyPavedVillageConnections(world,[[start,next]]).ok){roadStart=next;naturalPrefix=[start];}
      }
    }
    const offsets=[];
    for(let dx=-16;dx<=16;dx++)for(let dz=-16;dz<=16;dz++){
      const distance=Math.abs(dx)+Math.abs(dz);
      if(distance>=4&&distance<=16)offsets.push({dx,dz,distance});
    }
    // Pack 2 orders rows by x. Prefer a narrow changed span for equally short Town bank routes.
    offsets.sort((a,b)=>a.distance-b.distance||(townBankProbe ? Math.abs(a.dx)-Math.abs(b.dx) : 0)||a.dx-b.dx||a.dz-b.dz);
    for(const {dx,dz} of offsets){
      if(!hill.current())return {ok:false,state:'institution-road-deadline',counts};
      const u=((hill.merchantGrade||hill.institutionGrade&&naturalPrefix.length)?roadStart[0]:x)+dx,v=((hill.merchantGrade||hill.institutionGrade&&naturalPrefix.length)?roadStart[2]:z)+dz;
      if(own(u,v)){tally('reserved');continue;}
      const bearing=column(u,v);
      if(!bearing||bearing.water){tally(bearing?.water?'water':'no-bearing');continue;}
      if(!legal(u,bearing.topY,v)){tally('protected-or-water-buffer');continue;}
      const end=[u,bearing.topY+1,v];
      const search=scanVillageConnection(world,site,roadStart,end,(a,c)=>own(a,c)||water(a,c),{
        bearingColumnAt:column,isCurrent:hill.current,detourMargin:12,
        canUseStep:(_from,[a,b,c])=>legal(a,b-1,c),
      });
      let step=search.next();while(!step.done&&hill.current())step=search.next();
      const link=step.done&&step.value;
      if(!link?.forward.ok||!link.reverse.ok||link.route.at(-1)?.join()!==end.join()||
        !institutionRoadIntermediatesClear(link.route,legal)){tally('no-verified-two-way-route');continue;}
      if (hill.frostrein && naturalPrefix.length+link.route.length-1>16) continue;
      const {plan}=prepareSurveyedRoadPlacement({survey:{...survey,links:[link.route]},world,storage,
        retainNaturalApproaches:true,verifyNavigation:true,expandedManual14Store,retainPack3Owner:true,isReserved:(a,c)=>outsideSearch(a,c)||water(a,c)});
      if (plan.ok) {
        const id = candidate.plan.canonicalId, civic = /^r4:(civic-hall|guildhall|embassy):/.test(id);
        if (publican || civic || materialWorkshops.some(row => row.canonicalId === id)) {
          const paved = openVillagePlacementStage(plan.record, villagePlacementStageScope(plan.record)).stage;
          if (!hasAdjacentPavedFrontage(paved.road)) {
            tally(publican ? 'publican-frontage-needs-adjacent-pavers' :
              civic ? 'civic-frontage-needs-adjacent-pavers' : 'workshop-frontage-needs-adjacent-pavers');
            continue;
          }
        }
        return {...plan,institutionRoad:{end,counts,course:[...naturalPrefix,...link.route],retainedStart:naturalPrefix.length?roadStart:null}};
      }
      tally(plan.state);
    }
    return {ok:false,state:'institution-no-walkable-outlet',counts};
  }
  for (const distance of [6, 10]) for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const targetX = x + dx * distance, targetZ = z + dz * distance;
    if (reserved(targetX, targetZ)) continue;
    const column = readSettlementPlotBearing(world, targetX, targetZ, site.biome);
    if (!column || column.water) continue;
    const link = findVillageConnection(world, site, start, [targetX, column.topY + 1, targetZ], reserved);
    if (!link?.forward.ok || !link.reverse.ok) continue;
    const { plan } = prepareSurveyedRoadPlacement({
      survey: { ...survey, links: [link.route] }, world, storage, retainNaturalApproaches: true, verifyNavigation: true, expandedManual14Store,
    });
    if (plan.ok && publican) {
      const paved = openVillagePlacementStage(plan.record, villagePlacementStageScope(plan.record)).stage;
      if (!hasAdjacentPavedFrontage(paved.road)) continue;
      return { ...plan, institutionRoad: { course: link.route, retainedStart: null } };
    }
    if (plan.ok) return plan;
    refusal = plan;
  }
  return refusal;
}

for (const canonicalId of ids) {
  const entry = inherited.get(canonicalId), source = sources.get(canonicalId);
  assert.ok(!schoolCourses || entry?.category === 'schoolhouse', 'School course verification requires original schoolhouse sources');
  assert.ok(!civicCourse || entry?.category === 'civic-hall', 'Council workday verification requires original civic halls');
  const requestedTurn = turns.get(canonicalId) ?? commonTurn;
  const authoredTrade = authoredTradeFixtures.get(canonicalId);
  const repaired=approvedSaffronRiverbendSuccessor(canonicalId);
  if(repaired){assert.equal(source?.version,repaired.predecessor);assert.equal(entry?.sourceVersion,repaired.predecessor);assert(repaired.name==='saffron'?Boolean(townHearth&&hearthReport):Boolean(townShop&&storeBank),'Exact repaired source requires stock Town role receiver');}
  const scopedService = serviceReport?.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === (repaired?.sourceVersion??source?.version));
  const stable = entry?.category === 'stable';
  const inn = hearthReport && entry?.category === 'inn' && innWorkplaces.find(row =>
    row.canonicalId === canonicalId && row.sourceVersion === source?.version && row.turns === scopedService?.turns);
  const brassfan = inn === brassfanWorkplace;
  const publicanRow = hearthReport && entry?.category === 'tavern' &&
    requestedTurn === 0 && scopedService?.turns === 0 && paveWorkplaces && capturePublicApproach &&
    villagePublicanForPlot({ canonicalId, sourceVersion: source.version, turns: 0 });
  const publican = publicanRow?.settlement === classification && publicanRow;
  const eligibleScopedService = scopedService && (forestBathsOnly ? entry.category === 'bathhouse' : hearthReport ?
    (inn || publican || (seedStore && seedStore.canonicalId === canonicalId) || ['bathhouse', 'farm-barn'].includes(entry.category)) && isSettlementSizeEligible(classification, entry.size) :
    shelterReport ? stable && isSettlementSizeEligible(classification, entry.size) : ['bathhouse', 'farm-barn', 'stable'].includes(entry.category));
  const auxiliary = scopedService || !serviceReport && site.biome === 'desert' && canonicalId.startsWith('r1:') &&
    ['bathhouse', 'farm-barn'].includes(entry?.category);
  const generalSource=villageGeneralStoreProbe&&villageMerchantSources.find(s=>s.canonicalId===canonicalId),butcherSource=villageButchers.includes(generalSource)&&generalSource;
  const bakerySource = villageBakeries.includes(generalSource) && generalSource;
  const tradeShop = ['bookshop', 'jeweler', 'tailor', 'butcher'].includes(entry?.category)||Boolean(generalSource);
  const classRole = representedSettlementFunctions(classification, [entry?.category])[0];
  const exactTownLookout=townModuleProbe&&entry?.category==='watchtower'&&requestedTurn===0&&lookoutSources.some(r=>r.canonicalId===canonicalId&&r.sourceVersion===source?.version&&r.biome===site.biome&&r.settlement===classification);
  const exactVillageGatehouse=villageModuleProbe && entry?.category==="gatehouse" && requestedTurn===0 && registeredVillageGatehouse(canonicalId,source?.version??null,site.biome);
  const inset=insetMasonPilots.find(p=>p.canonicalId===canonicalId),insetRepair=Boolean(inset);
  const exactTownMason = townModuleProbe && entry?.category === 'stonemason' && requestedTurn === 0 &&
    stonemasons.some(row => row.canonicalId === canonicalId && row.sourceVersion === (insetRepair?inset.sourceVersion:approvedArmorerRoofSuccessor(canonicalId)?.sourceVersion??source?.version) &&
      row.biome === site.biome && row.classification === classification);
  const exactTownArmorer = townModuleProbe && entry?.category === 'armorer' && requestedTurn === 0 &&
    armorers.some(row => row.canonicalId === canonicalId && row.sourceVersion === (approvedArmorerRoofSuccessor(canonicalId)?.sourceVersion??source?.version) &&
      row.biome === site.biome && row.classification === classification);
  const graniteRepair=canonicalId===graniteglow450Successor.canonicalId?graniteglow450Successor:null;if(graniteRepair)assert.deepEqual([entry?.sourceVersion,source?.version,classification],[graniteRepair.predecessor,graniteRepair.predecessor,graniteRepair.site]);
  const carpenterRepair=exactCarpenterSeat(canonicalId);
  const stockWorkshop=exactStockWorkshop(canonicalId);
  const exactVillageCraft=exactTownArmorer || exactTownMason || moduleProbe&&['blacksmith','lumberyard','carpenter','mining-workshop'].includes(entry?.category)&&requestedTurn===0&&registeredVillageCraft(canonicalId,carpenterRepair?.sourceVersion??stockWorkshop?.next??source?.version??null,site.biome,classification);
  const bank = bankProbe && bankClerkSources.find(b => b.canonicalId === canonicalId && b.sourceVersion === source?.version);
  const barracksRepair=barracksStockAlcoveSource(canonicalId);if(barracksRepair)assert.deepEqual([source?.version,entry?.sourceVersion],[barracksRepair.predecessor,barracksRepair.predecessor]);
  const exactBarracks=villageModuleProbe&&entry?.category==='barracks'&&requestedTurn===0&&smallBarracksSource(canonicalId,barracksRepair?.sourceVersion??source?.version??null,site.biome);
  const role = bank ? 'clerk' : exactBarracks ? 'barracks-guard' : exactVillageCraft ? 'craft' : exactVillageGatehouse ? 'gatehouse-guard' : exactTownLookout ? 'watchtower-lookout' : auxiliary ? 'auxiliary' : tradeShop ? 'commerce' : classRole ??
    ((townTradeProbe || institutionProbe) && isSettlementSizeEligible(classification, entry?.size) ?
      townTradeProbe ? 'optional-trade' : 'optional-institution' : undefined);
  const reviewedHome = role === 'housing' && homeReport?.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === source?.version);
  if (!source || entry?.biome !== site.biome || !(serviceReport ? eligibleScopedService :
    villageHomeOption ? reviewedHome && ['small', 'medium'].includes(entry.size) :
      moduleProbe ? (townModuleProbe&&(role === 'craft' || exactTownLookout)||exactVillageGatehouse||exactVillageCraft||exactBarracks) && isSettlementSizeEligible(classification, entry.size) :
        (bank || villageInstitutionProbe || villageGeneralStoreProbe || (townTradeProbe && canonicalId==='r2:market-square:mountain:small:01' && source.version==='596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a') ? isSettlementSizeEligible(classification, entry.size) : ['medium', 'large'].includes(entry.size)) && role)) {
    const result = { canonicalId, state: 'catalog-scope-refusal', biome: entry?.biome, size: entry?.size };
    results.push(result);
    rejectedBeforeRead++;
    console.log(JSON.stringify(result));
    continue;
  }
  if (!producerBlobs.has(source.sourcePath)) producerBlobs.set(source.sourcePath, git('rev-parse', builderHead + ':' + source.sourcePath));
  assert.equal(source.sourceBlob, producerBlobs.get(source.sourcePath));
  const bakeryRepair=bakerySource&&approvedMediumBakerySuccessor(canonicalId);
  if(bakeryRepair)assert.deepEqual([entry.sourceVersion,source.version,bakerySource.sourceVersion],[bakeryRepair.predecessor,bakeryRepair.predecessor,bakeryRepair.sourceVersion]);
  const armorerRepair=approvedArmorerRoofSuccessor(canonicalId);if(armorerRepair)assert.deepEqual([entry.sourceVersion,source.version,exactTownArmorer],[armorerRepair.predecessor,armorerRepair.predecessor,true]);
  if(carpenterRepair)assert.deepEqual([entry.sourceVersion,source.version,exactVillageCraft],[carpenterRepair.previous,carpenterRepair.previous,true]);
  if(stockWorkshop)assert.deepEqual([entry.sourceVersion,source.version,exactVillageCraft],[stockWorkshop.old,stockWorkshop.old,true]);
  if(insetRepair)assert.deepEqual([entry.sourceVersion,source.version,exactTownMason],[inset.previous,inset.previous,true]);
  const sourceVersion=graniteRepair?graniteRepair.sourceVersion:carpenterRepair?carpenterRepair.sourceVersion:barracksRepair?barracksRepair.sourceVersion:insetRepair?inset.sourceVersion:stockWorkshop?.next??armorerRepair?.sourceVersion??repaired?.sourceVersion??(bakeryRepair?bakeryRepair.sourceVersion:entry.sourceVersion);
  const { blueprint: frozenBlueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, geometryDirectory, loadPinnedTransfer);
  const authoredBlueprint=graniteRepair?deriveGraniteglow450Successor(frozenBlueprint):carpenterRepair?deriveCarpenterSeatSource(canonicalId,frozenBlueprint):barracksRepair?deriveBarracksStockAlcove(frozenBlueprint):insetRepair?(inset===insetMountainPilot?deriveInsetMountainPilot(frozenBlueprint) :inset===insetDesertPilot?deriveInsetDesertPilot(frozenBlueprint):masonStockThreeSource(canonicalId)?deriveMasonStockThree(frozenBlueprint):deriveInsetMasonPilot(frozenBlueprint)):stockWorkshop?deriveStockWorkshop(canonicalId,frozenBlueprint):armorerRepair?deriveApprovedArmorerRoofSuccessor(canonicalId,frozenBlueprint):repaired?deriveApprovedSaffronRiverbendSuccessor(frozenBlueprint):bakeryRepair?deriveApprovedMediumBakerySuccessor(frozenBlueprint):frozenBlueprint;
  archiveReads += Number(archiveRead);
  transferReads += Number(!archiveRead);
  const producerId = authoredBlueprint.id;
  // The native placement contract addresses the canonical slot. The original
  // producer payload and its verified archive identity stay intact.
  if (isAlternateMasonId(canonicalId)) assert(matchesMasonSource(canonicalId, authoredBlueprint, sourceVersion));
  if (exactTownArmorer) assert(armorers.some(r => r.canonicalId === canonicalId && r.sourceVersion === sourceVersion &&
    (r.producerId ?? r.canonicalId) === producerId && authoredBlueprint.type === 'armorer'));
  const mappedWorkshop = workshopForProducer(producerId, sourceVersion);
  if (mappedWorkshop) {
    assert.equal(mappedWorkshop.canonicalId, canonicalId);
    assert.equal(source.producerId, producerId);
  }
  const blueprint = insetRepair || mappedWorkshop || producerId === canonicalId ? authoredBlueprint : { ...authoredBlueprint, id: canonicalId };
  const producer = producerId === canonicalId ? {} : { producerId };
  const canAlignRetreat=exactTownLookout?createSourceLookoutRetreatAlignment(blueprint):null;
  let institution, contract, hearthEntry, homeTemplates, buildingOverlay, moduleCells,general,roofScreen,retainedShopFilter;if(retainedShopOption)assert(generalSource&&!bakerySource&&!butcherSource,'Retained shop screen requires registered merchant');
  try {
    if (moduleProbe && !isOriginalModuleBlueprint(blueprint)) throw Error('Expected an original Town craft module');
    if (institutionProbe && !isOriginalInstitutionBlueprint(blueprint)) throw Error('Expected an original ' + classification + ' institution');
    if(generalSource){
      assert.deepEqual(storeBank.source,{canonicalId,sourceVersion,placementContractSha256:generalSource.placementSha256??generalSource.placementContractSha256});assert.equal(sourceVersion,generalSource.sourceVersion);
      general = bakerySource || butcherSource ? {role:generalSource,skip:[],moves:[],supports:[]} : await prepareReviewedGeneralStore(blueprint,sourceVersion);
      assert(general);
      contract = bakerySource ? villageBakeryPlacement(blueprint,bakerySource,createTradeFixtureContract,createPlacementContract) :
        butcherSource ? villageButcherPlacement(blueprint,butcherSource,createTradeFixtureContract) : await reviewedGeneralStorePlacement(blueprint,sourceVersion,createTradeFixtureContract(blueprint,{sourceVersion,turns:0,maxFoundationCells:blueprint.voxels.filter(v=>v.kind==='foundation').length*4}),createPlacementContract);assert(contract);
      assert.equal(createHash('sha256').update(JSON.stringify(contract)).digest('hex'),storeBank.source.placementContractSha256);if(graniteRepair)requireGraniteglow450Successor(blueprint,contract);
      assert.deepEqual([site.biome,storeBank.site.biome],[generalSource.biome,generalSource.biome]);
      if(retainedShopOption){assert(!bakerySource&&!butcherSource);retainedShopFilter=await openPinnedRetainedShopPoseFilter({option:retainedShopOption.slice('--retained-shop-residency='.length),blueprint,sourceVersion,contract,destinationSeed:seed});}
    } else if (scopedService) {
      const binding = inn || scopedService.workday?.nativeBinding;
      const verified = brassfan ? scopedService.reception?.verifiedMovementTicks?.length === 2 &&
        scopedService.reception.verifiedMovementTicks.every(ticks => ticks > 0) :
        inn ? scopedService.reception?.liveCoverage :
          hearthReport ? binding : stable ? scopedService.shelter?.liveCoverage : scopedService.workday?.liveCoverage;
      assert.ok(scopedService.state === 'native-compatible' && scopedService.nativeAccess.walkableCellsChecked > 0 && verified);
      if (hearthReport) assert.deepEqual([binding.canonicalId, binding.sourceVersion, binding.turns],
        [canonicalId, sourceVersion, scopedService.turns]);
      if (inn) {
        const { fixture, route, publicCell } = scopedService.reception;
        const lodging = readLodgingPolicy(inn);
        assert.ok(lodging, 'Expected the original lodging policy');
        if (brassfan) {
          const [table] = inn.fixtures;
          assert.deepEqual([fixture.at, fixture.orientation, fixture.numericId], [table.at, table.orientation, table.numericId]);
        } else {
          assert.deepEqual([fixture, route, publicCell], [inn.fixture, inn.route, inn.publicCell]);
        }
        const physical = lodging.rooms.concat(lodging.nonGuestRooms ?? []);
        assert.deepEqual(scopedService.rooms.map(room => room.room).sort(), physical.map(room => room.id).sort());
      }
      assert.deepEqual(scopedService.producer, { path: source.sourcePath, blob: source.sourceBlob });
      hearthEntry = scopedService;
      contract = createPlacementContract(scopedService.placement);
      if (publican) {
        assert.deepEqual(binding, publican, 'Unregistered publican workday');
        assert.deepEqual([publican.occupation, publican.biome, blueprint.category], ['publican', site.biome, 'tavern']);
        if (hasPublicanTable(publican)) {
          for (const f of publican.fixtures) assert.ok(blueprint.placements.some(c => c.role === 'furnishing' &&
            c.room === publican.serviceRoom && c.asset === f.asset && String(c.at) === String(f.at) && c.orientation === 'north'));
        } else assert.ok(publican.fixtures.some(f => f.asset === 'pack5:086' && f.variant === 'ledger-service'),
          'Publican requires the original service ledger');
        assert.equal(createHash('sha256').update(JSON.stringify(contract)).digest('hex'), publican.placementSha256,
          'Publican placement differs from the registered original');
      }
      buildingOverlay = candidate => buildReviewedHearthOverlay(candidate, sourceVersion, {
        fixtureOverlays: { [canonicalId]: { sourceVersion, overrides: scopedService.fixtureOverrides,
          ...(scopedService.reviewedDividerPairs && { dividerPairs: scopedService.reviewedDividerPairs, ...(scopedService.reviewedDividerSingles && {dividerSingles:scopedService.reviewedDividerSingles}) }) } },
      }, buildHearthsDoorSuccessor);
    } else if (reviewedHome) {
      assert.ok(reviewedHome.state === 'native-compatible' && reviewedHome.nativeAccess.walkableCellsChecked > 0 && reviewedHome.rooms.length > 0);
      assert.deepEqual(reviewedHome.producer, { path: source.sourcePath, blob: source.sourceBlob });
      hearthEntry = reviewedHome;
      contract = createPlacementContract(reviewedHome.placement);
      buildingOverlay = candidate => buildReviewedHearthOverlay(candidate, sourceVersion, {
        fixtureOverlays: { [canonicalId]: { sourceVersion, overrides: reviewedHome.fixtureOverrides } },
      }, buildHearthsDoorSuccessor);
      const toLocal = point => point.map((coordinate, axis) => coordinate - reviewedHome.nativeOrigin[axis]);
      homeTemplates = reviewedHome.rooms.map(row => ({ ...row, house: canonicalId, sourceVersion, origin: [0, 0, 0],
        turns: reviewedHome.turns, bed: toLocal(row.bed), route: row.route.map(toLocal) }));
    } else if (role === 'housing' || auxiliary) {
      production ??= await openOrdinaryDesertProduction({ assets: catalogRoot, async fetcher(url) {
        const relative = new URL(url).pathname.slice(catalogRoot.pathname.length);
        return new Response(await readFile(new URL(relative, assetRoot)));
      } });
      hearthEntry = production.catalog.get(canonicalId);
      assert.equal(hearthEntry?.sourceVersion, sourceVersion);
      if (auxiliary) assert.ok(hearthEntry.settlements?.includes('village'), 'Auxiliary service needs a qualified shared workplace');
      else assert.ok(hearthEntry.settlements?.includes(classification) && production.residentCapacity(hearthEntry) > 0,
        'Exact residence needs a qualified shared house contract for the requested settlement class');
      contract = createPlacementContract(hearthEntry.placement);
      homeTemplates = production.homeTemplates;
      buildingOverlay = production.buildHearthsDoorSuccessor;
    } else if (isOriginalInstitutionBlueprint(blueprint)) {
      institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
      contract = institution.contract;
    } else if (isOriginalModuleBlueprint(blueprint)) {
      const staticPlacements = originalModuleStaticPlacements(blueprint, sourceVersion);
      const exactArmorerRoofScreen = exactTownArmorer && approvedArmorerRoofSuccessor(canonicalId)?.sourceVersion === sourceVersion;
      if ((exactTownLookout || exactArmorerRoofScreen) && !retainedWorld && !archivedSource && !retryModuleBatch)
        roofScreen = freshModuleRoofScreen(world, staticPlacements, { exactMixedSource: exactArmorerRoofScreen });
      moduleCells = staticPlacements.filter(({ asset }) => asset.startsWith('pack1:') || asset.startsWith('pack4:'));
      const sourceCount = classification === 'town' && site.biome === 'desert' &&
        manual14OriginalCount({ canonicalId, sourceVersion, turns: requestedTurn });
      if (moduleCells.length > MANUAL14_EXPANDED_MAX_ROWS && moduleCells.length !== sourceCount) {
        results.push({ canonicalId, sourceVersion, ...producer, role, state: 'intrinsic-construction-limit',
          owner: 'manual14-expanded', cells: moduleCells.length, limit: MANUAL14_EXPANDED_MAX_ROWS, attempts: 0 });
        console.log(JSON.stringify(results.at(-1)));
        continue;
      }
      contract = createPlacementContract(originalModulePlacement(blueprint, sourceVersion, site.biome));
      if(carpenterRepair)requireCarpenterSeatSuccessor(canonicalId,blueprint,contract);
      if(stockWorkshop)requireStockWorkshopSuccessor(canonicalId,blueprint,contract);
    } else if (authoredTrade) {
      contract = authoredTrade.contract;
    } else if (Array.isArray(blueprint.voxels)) {
      contract = createPlacementContract(createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 }));
      if (bank) contract = await bankPlacement(blueprint, contract, createPlacementContract);
    } else throw Error('Original source requires a different receiving construction owner');
  } catch (error) {
    results.push({ canonicalId, sourceVersion, ...producer, role, state: 'source-contract-exception', reason: error.message });
    console.log(JSON.stringify(results.at(-1)));
    continue;
  }
  const promising = [], gatehouseFallback = [], seenPlots = new Set(), refusals = {};
  const hearth = buildingOverlay?.(blueprint);
  const construction = hearth ?? institution?.overlay;
  const tradeOwnsVoxels = !construction && !moduleCells && !isOriginalMountainMarket(canonicalId) &&
    !(Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable)) && Array.isArray(blueprint.voxels);
  const budgetSource = bank?.canonicalId === 'r2:bank:mountain:large:01' ?
    { ...blueprint, voxels: blueprint.voxels.map(v => v.physicalVariant === 'unresolved' ?
      { ...v, physicalVariant: bankFixtureVariant(bank, v) } : v) } : blueprint;
  // The frozen/successor source is authenticated above. Before any lot attempt, stop genuine physically detached roofs, not supported overhangs.
  if(moduleCells&&authoredBlueprint.type==='armorer'){
    const roofContact=inspectAuthoredArmorerModuleRoofContact(authoredBlueprint,sourceVersion);
    if(roofContact.state!=='verified'){
      results.push({canonicalId,sourceVersion,...producer,role,state:'source-roof-contact-refusal',reason:roofContact.reason,roofContact});
      console.log(JSON.stringify({canonicalId,sourceVersion,state:'source-roof-contact-refusal',reason:roofContact.reason,unsupportedRoofCells:roofContact.unsupportedRoofCells,firstUnsupported:roofContact.unsupported?.slice(0,8)}));
      continue;
    }
  }
  if(tradeOwnsVoxels){
    const roofContact=inspectAuthoredRoofContact(authoredBlueprint,createHash('sha256').update(JSON.stringify(authoredBlueprint)).digest('hex'));
    if(roofContact.state==='refused'){
      results.push({canonicalId,sourceVersion,...producer,role,state:'source-roof-contact-refusal',reason:roofContact.reason,roofContact});
      console.log(JSON.stringify({canonicalId,sourceVersion,state:'source-roof-contact-refusal',reason:roofContact.reason,unsupportedRoofCells:roofContact.unsupportedRoofCells,firstUnsupported:roofContact.unsupported?.slice(0,8)}));
      continue;
    }
  }
  const tradeManualCells = tradeOwnsVoxels ? originalTradeManual14Cells(budgetSource, sourceVersion) : [];
  // Only the exact registered turn-zero bank may use the existing fenced page owner here.
  const expandedBank = bank && expandedLedgerBank(bank) && requestedTurn === 0;
  const expandedInn = hearth && blueprint.category === 'inn' && requestedTurn === 0 &&
    hearth.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset)).length > MANUAL14_MAX_CELLS;
  // The two oversized pet counters use the stock fenced construction pages.
  // Keep each original's precise count of Pack 1 and 4 cells, including stands.
  const petPages=isRegisteredTownPetShop(generalSource)&&
    tradeManualCells.length===generalSource.manual14Rows;
  // Use existing fenced pages only for the exact registered originals in their approved classes.
  // The placement contract, source seal and entire Pack 1/4 count must agree.
  const arcanePages = generalStoreSources.includes(generalSource) && (generalSource.settlement??'village') === classification &&
    generalSource.placementSha256 === storeBank?.source?.placementContractSha256 && generalSource.sourceVersion === sourceVersion &&
    generalSource.manual14Rows === tradeManualCells.length && (
      (canonicalId === 'r2:magic-shop:mountain:small:02' && sourceVersion === 'f2927c65c2a19fe810cc25baeed2643e78e99e034343b109b8444dc90351a910' && tradeManualCells.length === 2053) ||
      (canonicalId === 'r2:magic-shop:temperate:medium:01' && sourceVersion === 'c5eed2cf34b7b88cff95f8bc8b50ccf3f203e3eb0928738b21b33693fc6cfb8c' && tradeManualCells.length === 2713) ||
      (canonicalId === 'r2:potion-shop:mountain:medium:01' && sourceVersion === '2f1c6a4883e8f43072ddf62c02462e01088dadc5579204e92ad8eaf8ac94d96b' && tradeManualCells.length === 3546) ||
      (canonicalId === 'r2:magic-shop:temperate:medium:03' && sourceVersion === 'f4e847f684c87a4507ba7fc3087e78aa22d06a896c9eca0be21f2ba94c279a5e' && classification === 'village' && tradeManualCells.length === 4020) ||
      (canonicalId === 'r2:magic-shop:mountain:large:03' && sourceVersion === '7ffbd443b5017e593a65faa230f6062171fc93afc9c15aad818edf297b436479' && classification === 'town' && tradeManualCells.length === 3563) ||
      (canonicalId === 'r2:potion-shop:mountain:large:03' && sourceVersion === '217545a59876174db8457f396eabb3abf33320ecda4dbb15a91308b5d78cb5f0' && classification === 'town' && tradeManualCells.length === 4051) ||
      (canonicalId === 'r2:potion-shop:enchanted-forest:medium:02' && sourceVersion === 'b0b3e4435503baa6ad4e100da30dcaa6f7dba0dccae2939fcb152eb80b9c0b6e' && classification === 'village' && tradeManualCells.length === 3188) ||
      (canonicalId === 'r2:magic-shop:enchanted-forest:medium:02' && sourceVersion === '2dbbf010d52bfd646757fbca30ba9200a1db1922f7d7272283510c2370927602' && classification === 'village' && tradeManualCells.length === 2842));
  const expandedShop = requestedTurn === 0 && tradeManualCells.length > MANUAL14_MAX_CELLS &&
    (arcanePages || petPages || (isDesertManuscriptShop(generalSource) && generalSource.manual14Rows === tradeManualCells.length) || (generalStoreSources.includes(generalSource) && generalSource.category === 'butcher') ||
     (villageBakeries.includes(generalSource) && generalSource.manual14Rows === tradeManualCells.length));
  const tradeLimit = expandedBank || expandedShop ? MANUAL14_EXPANDED_MAX_ROWS : MANUAL14_MAX_CELLS;
  if (tradeManualCells.length > tradeLimit) {
    results.push({ canonicalId, sourceVersion, ...producer, role, state: 'intrinsic-construction-limit',
      owner: expandedBank || expandedShop ? 'manual14-expanded' : 'manual14', cells: tradeManualCells.length, limit: tradeLimit, attempts: 0 });
    console.log(JSON.stringify(results.at(-1)));
    continue;
  }
  const roof = construction ? construction.staticPlacements.filter(cell => cell.asset.startsWith('pack3:')) :
    blueprint.modules?.flatMap(module => module.cells.filter(([, , , asset]) => asset.startsWith('pack3:'))
      .map(([x, y, z, asset, metadata]) => ({ at: [x, y, z], asset, orientation: metadata?.orientation }))) ??
    blueprint.voxels?.filter(({ material }) => material.startsWith('pack3:')).map(({ x, y, z, material, orientation = 0 }) => ({
      at: [x, y, z], asset: material, orientation,
    })) ?? [];
  const authoredRoofOrientations = institution?.overlay.authoredRoofOrientations;
  const roofProfile = { staticPlacements: roof, authoredRoofOrientations };
  const forms = new Map(roof.map(({ asset, orientation = 'north' }) => [asset + ':' + orientation, { asset, orientation }]));
  const originalTurns = contract.orientations;
  const resolveRoof = authoredRoofOrientations ? resolveAuthoredPack3Asset : resolvePack3BuilderAsset;
  const orientations = originalTurns.filter(turn => {
    try {
      for (const { asset, orientation } of forms.values()) {
        const { yaw } = resolveRoof(asset, orientation);
        resolveRoof(asset, (yaw + turn) % 4);
      }
      return true;
    } catch (error) {
      if (error instanceof Pack3UncertifiedRotation) return false;
      throw error;
    }
  });
  const refusedTurns = originalTurns.filter(turn => !orientations.includes(turn));
  if (!orientations.length) {
    results.push({ canonicalId, sourceVersion, ...producer, role, state: 'intrinsic-orientation-refusal', refusedTurns, attempts: 0 });
    console.log(JSON.stringify(results.at(-1)));
    continue;
  }
  if (requestedTurn !== undefined && !orientations.includes(requestedTurn)) {
    const result = { canonicalId, sourceVersion, ...producer, role, state: 'requested-orientation-refusal', requestedTurn, refusedTurns, attempts: 0 };
    results.push(result);
    console.log(JSON.stringify(result));
    continue;
  }
  if (refusedTurns.length || requestedTurn !== undefined)
    contract = createPlacementContract({ ...contract, orientations: requestedTurn === undefined ? orientations : [requestedTurn] });
  if (bank) assert.equal(createHash('sha256').update(JSON.stringify(contract)).digest('hex'), bank.placementSha256);
  const retained = retainedReport?.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion &&
    row.state === 'native-placement')?.accepted;
  if (retainedReport) {
    assert.ok(retained && contract.orientations.includes(retained.turns));
    contract = createPlacementContract({ ...contract, orientations: [retained.turns] });
  }
  const prior = priorReport?.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const priorRefusals = new Set();
  for (const { origin, turns, reason } of prior?.mountedRefusals ?? []) {
    if (reason !== 'Original public approach is unusable') continue;
    const orientation = turns ?? (contract.orientations.length === 1 ? contract.orientations[0] : undefined);
    if (contract.orientations.includes(orientation)) priorRefusals.add([orientation, ...origin].join(','));
  }
  const moduleRetryOrigins = retryModuleBatch ? (prior?.mountedRefusals ?? []).filter(({ reason }) =>
    reason === 'Invalid manual 1/4 blueprint batch').map(({ origin, turns }) => {
    assert.ok(Array.isArray(origin) && origin.length === 3 && origin.every(Number.isSafeInteger) &&
      settlementRegionContains(...region, origin[0], origin[2]), 'Invalid prior module pose');
    assert.ok(turns === undefined || turns === contract.orientations[0], 'Prior module turn changed');
    return origin;
  }) : [];
  if (retryModuleBatch) assert.ok(moduleCells?.length > MANUAL14_MAX_CELLS && contract.orientations.length === 1 &&
    moduleRetryOrigins.length > 0 && moduleRetryOrigins.length <= 4, 'Expected exact original module batch refusals');
  const fixedOrigins = retained ? [retained.origin] : general&&storeRetry?[storeRetry]:moduleRetryOrigins;
  const fixedPose = fixedOrigins.length > 0;
  const isFixedOrigin = origin => fixedOrigins.some(fixed => fixed.every((coordinate, axis) => coordinate === origin[axis]));
  let merchantTreeProjection, merchantTreeOrigin;
  if(general&&storeBank?.preflight?.mountainTreeOrigin){
    assert.equal(site.biome,'mountain');merchantTreeOrigin=storeBank.preflight.mountainTreeOrigin;
    assert(Array.isArray(merchantTreeOrigin)&&merchantTreeOrigin.length===2&&merchantTreeOrigin.every(Number.isSafeInteger));
    const [x,z]=merchantTreeOrigin,[w,,d]=contract.dimensions;
    assert(terrainReach>=32&&surveySite.center[0]===x+Math.floor(w/2)&&surveySite.center[2]===z+Math.floor(d/2));
    if(!world.pack3Runtime)mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
    const claimRecords=new Map(),claimed=claimedColumns(world.base,x-16,z-16,x+w+16,z+d+16,world,undefined,undefined,true,claimRecords);
    assert(claimed,'Mountain merchant owner coverage missing');
    const independentReservedAt=(a,_y,b)=>outsideRegion(a,b)||occupiedLot(a,b)||a<x-16||a>x+w+16||b<z-16||b>z+d+16;
    const reservedAt=(a,y,b)=>independentReservedAt(a,y,b)||claimed.has(a+','+b);
    const deadline=performance.now()+55000;
    merchantTreeProjection=projectMountainMerchantFootprint(world,site,generalSource,contract,merchantTreeOrigin,{reservedAt,independentReservedAt,claimRecords,current:()=>performance.now()<deadline});
    if(!merchantTreeProjection.ok){const refusal={canonicalId,sourceVersion,role,state:'exception',attempts:0,merchantTreeRefusal:{reason:merchantTreeProjection.reason,at:merchantTreeProjection.at}};results.push(refusal);console.log(JSON.stringify(refusal));continue;}
  }
  if (terrainReachFlag && !fixedPose && !merchantTreeProjection) {
    const envelope=sourceSurveyEnvelope(contract,terrainReach);
    if(!envelope.ok){
      const refusal={canonicalId,sourceVersion,role,state:'terrain-refusal',reason:envelope.reason,attempts:0,
        terrainSurvey:{envelope,flat:{...envelope,windows:0,dry:0,reserved:0},hill:{entered:false}}};
      results.push(refusal);console.log(JSON.stringify(refusal));continue;
    }
  }
  if (!terrain && !fixedPose&&!merchantTreeProjection) {
    const reach = terrainReach ?? (wideSurvey ? 256 : 192);
    bearingSurvey = observeBearing(surveySite, reach, bearing);
    const scan = scanVillageBearingTerrain(world, surveySite, bearingSurvey.read, () => true, reach);
    let step = scan.next();
    while (!step.done) step = scan.next();
    terrain = step.value;
  }
  // Bind to the original 90 s process window, including world and terrain setup.
  let upper;
  if (upperOption) {
    assert(terrain && !fixedPose && !archivedSource && !retainedWorld && scopedService && hearth &&
      blueprint.size === 'large' && contract.canonicalId === canonicalId && contract.sourceVersion === sourceVersion,
      'Expected an authorized fresh large hearth');
    const { nativeUpperSelection } = await import(repaired?.name==='saffron' ? './upper-resident-alignment-stock-bounded-v3.mjs' : './upper-resident-alignment.mjs');
    upper = nativeUpperSelection(world,site,contract,hearth,{
      owners, queueRevision: ownerFiles.queueRevision, isReserved: outsideWindow,
      current: () => snapshot() === before, withinDeadline: () => performance.now() < 90000,
      contractSha256: upperOption.split('=')[1], recheck: ownerFiles.checkCurrent,
    });
  }
  const [width, , depth] = contract.dimensions;
  const [extentX, extentZ] = contract.orientations[0] % 2 ? [depth, width] : [width, depth];
  if(retainedMerchantHill){assert.deepEqual(merchantTreeProjection.contacts,retainedMerchantHill.tree.contacts);assert.deepEqual(merchantTreeProjection.plan.trees,retainedMerchantHill.tree.trees);assert.deepEqual(merchantTreeProjection.tops,retainedMerchantHill.tree.tops);}
  const centers = merchantTreeProjection?[surveySite.center]:fixedPose ? fixedOrigins.map(([x, y, z]) =>
    [x + Math.floor(extentX / 2), y, z + Math.floor(extentZ / 2)]) :
    rankExactVillageFoundationCenters(surveySite, contract, terrain, (wideSurvey || terrainReachFlag || owners) ? outsideSearch : () => false,
      [], terrainReach ?? (wideSurvey ? 320 : 240), Boolean(hearthEntry));
  // Match the draft owner before reserving one of the bounded mounted candidates.
  const manualCells = moduleCells ?? construction?.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset)) ?? tradeManualCells;
  const materialHeights = [...new Set([...roof, ...manualCells].map(({ at }) => at[1]))], materialAlignments = new Map();
  const retrySectionRefusals = new Map();
  // Only reject an exact, otherwise eligible pose before it spends a mount slot.
  const shopScreen=general&&!bakerySource&&!butcherSource&&shopLotScreen(blueprint,contract);
  // A single exterior witness has at most five horizontal chunk columns.
  // This can reject a proposal. The full physical, seat and image checks still run.
  const frontXs=(isRegisteredTownPetShop(generalSource)||generalSource?.key==='rimefin')?blueprint.voxels
    .filter(v=>v.z<=Math.floor(generalSource.extents.z/3)).map(v=>v.x):null;
  const frontRange=frontXs&&[Math.min(...frontXs),Math.max(...frontXs)];
  const frontOverflow=([x])=>frontRange&&
    Math.floor((x+frontRange[1])/16)-Math.floor((x+frontRange[0])/16)>4;
  // An internal door can shift intermediate worker samples, never the
  // authenticated stock stop or customer cell. Reject only impossible endpoints.
  const distantStock=([x,y,z])=>{
    if(generalSource?.key==='rimefin'){
      const cols=generalSource.route.concat([generalSource.publicCell]).map(([u,,v])=>[Math.floor((x+u)/16),Math.floor((z+v)/16)]);
      return new Set(cols.map(c=>c[1])).size!==1 || new Set(cols.map(c=>c[0])).size!==2;
    }
    if(!frontRange||y+2>15)return false;
    const [a,,b]=generalSource.route[0],[c,,d]=generalSource.publicCell;
    return Math.abs(Math.floor((x+a)/16)-Math.floor((x+c)/16))>1||
      Math.abs(Math.floor((z+b)/16)-Math.floor((z+d)/16))>1;
  };
  // Keep the lengthwise staff aisle within a single row of floor chunks.
  // Diagonal owners can still be queued when the player returns after a restart.
  const stockRowSpread=([,,z])=>frontRange&&new Set(
    generalSource.route.map(at=>Math.floor((z+at[2])/16))).size>1;
  let stagingRefusals = 0, firstStagingRefusal;
  function overRoofStage({ plan }) {
    const issue = roofScreen?.(plan);
    if (!issue) return false;
    firstStagingRefusal ??= { origin: plan.origin, turns: plan.turns, ...issue };
    stagingRefusals++;
    return true;
  }
  let seatRefusals=0,firstSeatRefusal;
  function unsuitableSeat({plan}){
    const issue=shopScreen&&shopScreen(plan);
    if(!issue)return false;
    firstSeatRefusal??={origin:plan.origin,turns:plan.turns,...issue};
    seatRefusals++;
    return true;
  }
  // Starwillow can exceed the whole-source exterior
  // window. This rejects impossible poses only. The installed publican
  // runner still checks bearing, view, every source chunk and actual draw.
  const forestTown = publican && townHearth && publican.biome === 'enchanted-forest' &&
    canonicalId === 'r1:tavern:enchanted-forest:large:001';
  const coverageCache = new Map();
  function rejectOutsideWindow({origin: [x,,z], turns}) {
    if (!forestTown || turns !== 0) return;
    const key = [x % 16,z % 16].join();
    if (!coverageCache.has(key)) {
      const [dx,,dz] = publican.door;
      const keys = new Set(blueprint.placements.map(({at:[u,,v]}) =>
        [chunkCoord(x + u),chunkCoord(z + v)].join()));
      const covers = [18,20,16,22,14,12,11,10,9,8,7,6,5,4,3,2].some(back =>
        [0,3,-3,6,-6].some(side => {
          const window = new Set(chunkWindow(x + dx + side,z + dz - back).map(c => [c.cx,c.cz].join()));
          return [...keys].every(k => window.has(k));
        }));
      coverageCache.set(key, covers);
    }
    if (!coverageCache.get(key)) return 'publican-source-outside-stock-north-views';
  }
  const approvedMediumBakeryUpperFit=bakeryRepair?prepareApprovedMediumBakeryUpperFit(blueprint,bakerySource):null;
  function screenMaterialBudget(plan) {
    if(approvedMediumBakeryUpperFit&&!approvedMediumBakeryUpperFit(plan).ok)return 'pack5-approved-bakery-upper-section-budget';
    const outsideView = rejectOutsideWindow(plan);
    if (outsideView) return outsideView;
    if (retryModuleBatch && !isFixedOrigin(plan.origin)) return 'changed-retained-foundation';
    const [x, y, z] = plan.origin;
    if (maxBaseY !== undefined && y > maxBaseY || minBaseY !== undefined && y < minBaseY) return 'outside-probed-base-elevation';
    if(stockRowSpread(plan.origin))return 'stock-row-spread';
    if(distantStock(plan.origin))return 'stock-endpoint-window';
    if(frontOverflow(plan.origin))return 'source-frontage-span';
    if(exactTownLookout&&!canAlignRetreat(y))return 'no-source-aligned-upper-retreat';
    if (!materialHeights.length) return;
    if (materialHeights.some(height => !physicalCellY(y + height))) return 'original-fixture-height';
    const alignment = retryModuleBatch ? [plan.turns, x, y, z].join(',') :
      originalMaterialBudgetAlignment(plan, materialHeights, manualCells.length > 0);
    if (!materialAlignments.has(alignment)) {
      const [width, , depth] = contract.dimensions;
      const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
      let refusal;
      try {
        if (roof.length) validateHearthRoofBudget(roofProfile, plan, at);
        if (manualCells.length) validateHearthManual14Budget(manualCells, plan, at, true);
      } catch (error) {
        if (error instanceof Pack3ChunkBudgetExceeded) refusal = 'pack3-section-budget';
        else if (error instanceof Pack3UncertifiedRotation) refusal = 'pack3-uncertified-rotation';
        else if (error instanceof Manual14ChunkBudgetExceeded) refusal = 'manual14-section-budget';
        else throw error;
        if (retryModuleBatch) retrySectionRefusals.set(plan.origin.join(','), {
          origin: plan.origin, reason: error.message,
        });
      }
      materialAlignments.set(alignment, refusal);
    }
    return materialAlignments.get(alignment);
  }
  let attempts = 0, indexedRefusals = 0, screenedPoseRefusals = 0, footingProbes = 0, impossibleFootings = 0;
  for (let offset = 0; !retainedMerchantHill&&offset < centers.length && promising.length < 4; offset += 8) {
    const search = scanHearthPlot(merchantTreeProjection?.view??world, site, contract, planBuildingPlacement, classification, {
      centers: centers.slice(offset, offset + 8), radius: fixedPose ? 1 : homeReport ? 16 : 8, stride: 1, tradeApproach: !hearthEntry,
      supportApproach: Boolean(hearthEntry), detourApproach: Boolean(hearthEntry),
      adaptFootingTerrain: boundedFooting,
      ...(boundedFooting && !fixedPose && { screenFootingFoundation: (x, z, turns, fills) =>
        screenIndexedFoundation(terrain, contract, x, z, turns, fills) }),
      ...((wideSurvey || terrainReachFlag || owners) && { isReserved: outsideSearch }),
      screenFoundation: (x, z, turns) => merchantTreeProjection?(x===merchantTreeOrigin[0]&&z===merchantTreeOrigin[1]&&turns===0?undefined:'different-retained-merchant-tree-pose'):fixedPose ?
        fixedOrigins.some(([originX, , originZ]) => x === originX && z === originZ) ? undefined : 'different-retained-pose' :
        screenIndexedFoundation(terrain, contract, x, z, turns),
      screenPose: screenMaterialBudget,
      acceptPlacement(candidate) {
        if (merchantTreeProjection&&(candidate.plan.origin[0]!==merchantTreeOrigin[0]||candidate.plan.origin[2]!==merchantTreeOrigin[1]))return 'changed-merchant-tree-pose';
        if (fixedPose && !isFixedOrigin(candidate.plan.origin)) return 'changed-retained-foundation';
        const key = [candidate.plan.turns, ...candidate.plan.origin].join(',');
        if (seenPlots.has(key)) return 'already-tested-pose';
        seenPlots.add(key);
        if (priorRefusals.has(key)) return 'retained-public-approach-refusal';
        if(retainedShopOption){assert(retainedShopFilter);const refusal=retainedShopFilter(candidate.plan);if(refusal){console.log(JSON.stringify({retainedShopRefusal:refusal,planOrigin:candidate.plan.origin}));return refusal.reason;}}
        if(unsuitableSeat(candidate))return 'shop-route-window';
        if (overRoofStage(candidate)) return 'ground-roof-instance-staging';
        const budget = upper?.beforeMount(candidate,world);
        if (budget) return budget;
        // A gatehouse can fail only after its two road exits are joined. Do not spend all four real mounts on adjacent copies of the same parcel.
        if(role==='gatehouse-guard'&&promising.some(p=>Math.hypot(p.plan.origin[0]-candidate.plan.origin[0],p.plan.origin[2]-candidate.plan.origin[2])<12)){if(gatehouseFallback.length<4)gatehouseFallback.push(candidate);return 'deferred-gatehouse-street-neighborhood';}
        promising.push(candidate);
        return retained || general&&storeRetry ? true : promising.length === 4;
      },
    });
    let step = search.next();
    while (!step.done) step = search.next();
    attempts += step.value.attempts;
    indexedRefusals += step.value.indexedRefusals ?? 0;
    screenedPoseRefusals += step.value.screenedPoseRefusals ?? 0;
    footingProbes += step.value.footingAdaptationProbes ?? 0;
    impossibleFootings += step.value.footingAdaptationScreened ?? 0;
    for (const [reason, count] of Object.entries(step.value.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
  }
  // Close shifts remain valid fallback candidates if the wider survey found fewer than four diverse poses.
  if(role==='gatehouse-guard')promising.push(...gatehouseFallback.slice(0,Math.max(0,4-promising.length)));
  const mountedRefusals = [];
  let hillSurvey;
  const institutionHillRefusals = [], hillProofs = new WeakMap();let merchantHillMeasurement;
  const exactTownForgeHill=Boolean(townModuleProbe&&entry.category==='blacksmith'&&requestedTurn===0&&registeredTownForgeHillPolicy(site,contract));
  const exactStableHill=Boolean(scopedService?.shelter?.liveCoverage&&blueprint.category==='stable'&&supportsOrdinaryInstitutionHillSite(site,contract));
  const exactInnHill=Boolean(scopedService?.reception&&inn?.placementContractSha256&&blueprint.category==='inn'&&supportsOrdinaryInstitutionHillSite(site,contract));
  const exactSeedHill = Boolean(seedStore && seedStore.canonicalId === canonicalId && supportsOrdinaryInstitutionHillSite(site,contract));
  const exactGrainHill=Boolean(scopedService?.workday?.nativeBinding?.occupation==='barn-worker'&&blueprint.category==='farm-barn'&&supportsOrdinaryInstitutionHillSite(site,contract));
  const fernharvest = exactGrainHill && canonicalId === 'r1:farm-barn:enchanted-forest:large:003' &&
      sourceVersion === 'f41877251d5ec8f585cf61453b4020fbd35ba4cdb27fcfc3bd84c38b1377bfad' &&
      site.biome === 'enchanted-forest' && site.classification === 'town' && width === 82 && depth === 84 &&
      terrainCenter && commonTurn === 0;
  const exactPublicanHill = Boolean(publican && supportsOrdinaryInstitutionHillSite(site, contract));
  const exactBathHill=Boolean(scopedService?.workday?.nativeBinding?.occupation==='bath-attendant'&&blueprint.category==='bathhouse'&&supportsOrdinaryInstitutionHillSite(site,contract));
  const exactBankHill = Boolean(bank && bank.biome === site.biome && supportsOrdinaryInstitutionHillSite(site, contract) &&
    (bankHillSource(bank) || site.biome === 'mountain' && site.classification === 'village'));
  const reviewedButcher=generalStoreSources.includes(generalSource)&&generalSource.category==='butcher';
  const registeredPetHill=generalStoreSources.includes(generalSource)&&generalSource.category==='pet-shop'&&
    (generalSource.size==='medium'||generalSource.key==='rimefin'||generalSource.key==='fernmantle'||isRegisteredTownPetShop(generalSource))&&generalSource.paired?.entrances.length===2&&generalSource.paired.entrances.every(d=>d.road&&d.facing==='north');
  const registeredTownTailorHill=classification==='town'&&registeredTownTailorSource(generalSource)?.biome===site.biome;
  const exactFoodShopHill=Boolean((butcherSource||bakerySource||reviewedButcher||registeredPetHill||registeredTownTailorHill||isDesertManuscriptShop(generalSource))&&supportsOrdinaryInstitutionHillSite(site,contract));
  const exactPotionMerchantHill=rankedVillagePotionMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  const exactSnowTailorMerchantHill=rankedVillageSnowTailorMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  const exactForestMagicHill=rankedForestMagicMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  const exactTownSnowMagicHill=rankedTownSnowMagicMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  const exactTownForestPotionHill=rankedTownForestPotionMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  const exactMountainTailorHill=rankedVillageMountainTailorMerchant({canonicalId,sourceVersion,contractSha256:storeBank?.source?.placementContractSha256,classification,biome:site.biome,turns:requestedTurn,villageGeneralStoreProbe,bakerySource,reviewedButcher});
  if (!promising.length && ((institutionProbe && institution)||exactStableHill||exactInnHill||exactSeedHill||exactGrainHill||exactBathHill||exactPublicanHill||exactFoodShopHill||exactBankHill||exactTownLookout||exactVillageCraft||exactTownForgeHill||exactBarracks||exactVillageGatehouse||exactPotionMerchantHill||exactSnowTailorMerchantHill||exactForestMagicHill||exactTownSnowMagicHill||exactTownForestPotionHill||exactMountainTailorHill||(villageGeneralStoreProbe && generalSource?.biome==="temperate")) && !fixedPose && !retainedWorld &&
      generator === 'mythwrought-world-ascension-v120' && supportsOrdinaryInstitutionHillBiome(site.biome)) {
    if(!world.pack3Runtime)mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
    const image=readVillagePlacementSave(storage,seed,{allowCompactPack1:true,includePack3:true});
    const serialized=JSON.stringify(image), beforeSha256=createHash('sha256').update(serialized).digest('hex');
    const scope={site:site.id,seed,generator}, deadline=terrainReachFlag&&ids.length===1?90000:performance.now()+90000;
    hillSurvey={entered:true,startedMs:Math.round(performance.now()),deadlineMs:Math.round(deadline)};
    const current=()=>{
      if(!(performance.now()<deadline)){hillSurvey.deadline=true;return false;}
      return snapshot()===before;
    };
    const reservedAt=(x,y,z)=>outsideSearch(x,z)||Boolean(settlementCellProtected(world,x,y,z));
    // A wide gatehouse has two opposite road gates. After the stock two centres, try ground that touches no landmark and meets both gates,
    // and keep a few raised poses: the street that joins both gates is only checked after a real mount.
    const hillCandidates=exactVillageGatehouse?3:1;
    const clearHillCenters=exactVillageGatehouse&&terrain?nominateClearHillCenters(world,contract,terrain,{isReserved:outsideSearch})?.centers??[]:[];
    const ordinary=Boolean(institutionProbe&&institution||exactStableHill||exactInnHill||exactSeedHill||exactGrainHill||exactBathHill||exactPublicanHill||exactFoodShopHill||exactBankHill||exactTownLookout||exactVillageCraft||exactTownForgeHill||exactBarracks||exactPotionMerchantHill||exactSnowTailorMerchantHill||exactForestMagicHill||exactTownSnowMagicHill||exactTownForestPotionHill||exactMountainTailorHill);
    // Wide vaults can fail the section limit at almost every origin. Keep more
    // nominations so those failures do not exhaust the short list. Every pose
    // still receives the ordinary terrain, approach, mount and save checks.
    const wideVault = exactBankHill && bank.paths && (bank.biome === 'temperate'||bank.canonicalId==='r2:bank:enchanted-forest:small:02') && width >= 43;
    const stoneharrow = exactGrainHill && canonicalId === 'r1:farm-barn:mountain:large:002' &&
      sourceVersion === '1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8' && requestedTurn === 0;
    // The split-cart granary has a 5,671-tile roof. Keep only stock nominations,
    // favoring offsets with lower projected upper-section pressure. This is
    // advisory. The mounted renderer and all other checks still decide each pose.
    const ironheather = exactGrainHill && canonicalId === 'r1:farm-barn:mountain:small:004' &&
      sourceVersion === '867c952b2cf12899de8e2bd7ce2fd25b5e661bbc9b39a3ef4d2d57086bba1181' &&
      width === 124 && depth === 62 && terrainCenter;
    // Every authenticated shop uses the same exact swept-owner screen before
    // the bounded parcel list is spent. Keep the independent existing guards.
    const hillShopScreen=shopHillPoseScreen(contract,shopScreen);
    const shopStockScreen=shopScreen&&(isRegisteredTownPetShop(generalSource)||generalSource?.key==="rimefin");
    // If the actual caller restricts the stock base height, the unconstrained
    // rank may see a different section. Defer this screen to the exact pose.
    const hillMayRebase=fernharvest||exactTownLookout||exactMountainTailorHill&&minBaseY!==undefined&&minBaseY===maxBaseY||
      (exactSeedHill&&minBaseY!==undefined&&minBaseY===maxBaseY);
    const hillRankScreen=forestTown||shopStockScreen||hillShopScreen&&!hillMayRebase ? pose=>
      (forestTown&&rejectOutsideWindow(pose))||
      (shopStockScreen&&(stockRowSpread(pose.origin)||distantStock(pose.origin)||frontOverflow(pose.origin)))||
      (!hillMayRebase&&hillShopScreen?.(pose)) : undefined;
    const ranked=upper ? upper.hills(terrain) : ordinary && terrain && terrainReachFlag ?
      rankOrdinaryHillParcels(world, site, contract, terrain, {
        isReserved: outsideWindow, current, owners, queueRevision: ownerFiles?.queueRevision,
        ...((wideVault || stoneharrow || ironheather || fernharvest || exactSeedHill) && { limit: 192 }),
        screenPose:hillRankScreen,
      }) : null;
    // Center the parcel on the requested survey point. A complete
    // crown can extend beyond the footprint. Ordering grants no clearance.
    if ((bank?.audit === 'C40' || wideVault || exactMountainTailorHill&&minBaseY!==undefined&&minBaseY===maxBaseY) && terrainCenter && ranked) {
      const distance = ({ center: [x,,z] }) =>
        Math.max(Math.abs(x - terrainCenter[0]), Math.abs(z - terrainCenter[1]));
      ranked.poses.sort((a,b) => distance(a) - distance(b));
      // Include the actual requested center when a one-block shift could
      // cross the stock section limit. It is only a proposal, just like
      // the centers in the unranked path below.
      // An owner snapshot makes the ranked owner mask authoritative for nominations.
      if (!owners && wideVault && contract.orientations.includes(0) &&
          !ranked.poses.some(p => !p.turns && !distance(p))) {
        ranked.poses.unshift({ center: surveySite.center, turns: 0 });
      }
    }
    if (stoneharrow && ranked) {
      // The fifth approach cell lies on the outer pad. Prefer an adjacent natural
      // landing with a level continuation. Reorder nominations only. All stock
      // terrain, approach, paving, owner and two-way checks still apply.
      const scores = new Map();
      for (const p of ranked.poses) {
        const [cx, y, cz] = p.center, x = cx - 46, z = cz - 44;
        const pad = chooseInstitutionHillBase(terrain, { x, z, width: 93, depth: 88,
          preferredBaseY: y, permitSparse: true })?.padY;
        let grade = Infinity;
        if (Number.isInteger(pad)) {
          for (const [dx, dz] of [[-1,0], [0,-1], [1,0]]) {
            let score = 0, level = pad;
            for (let step = 0; step < 4; step++) {
              const u = x + 44 + dx*step, v = z - 2 + dz*step;
              const b = outsideSearch(u, v) ? null : bearing(u, v);
              if (!b || b.water || Math.abs(level - b.topY) > 1) { score = Infinity; break; }
              score += Math.abs(level - b.topY);
              level = b.topY;
            }
            grade = Math.min(grade, score);
          }
        }
        scores.set(p,grade);
      }
      ranked.poses.sort((a,b) => scores.get(a) - scores.get(b) || a.work - b.work);
    }
    if (ironheather && ranked) {
      const costs = new Map();
      for (const pose of ranked.poses) {
        const [cx,y,cz] = pose.center, x = cx - 62, z = cz - 31;
        const base = chooseInstitutionHillBase(terrain, { x, z, width, depth, preferredBaseY: y, permitSparse: true });
        const ax = x & 15, az = z & 15;
        const favorable = base?.baseY === 13 ? (ax === 9 || ax === 10) && az === 9 :
          base?.baseY === 14 ? (az === 11 && ax >= 11 && ax <= 13) || (az === 9 && (ax === 9 || ax === 10)) :
          base?.baseY === 15 ? (az === 11 && [8,11,12].includes(ax)) || (az === 9 && ax === 8) :
          base?.baseY === 16 ? (ax === 9 && az === 11) || (ax === 10 && az === 15) :
          base?.baseY === 17 ? (az === 7 && ax >= 9 && ax <= 11) || (az === 3 && (ax === 9 || ax === 10)) || (ax === 10 && az === 9) :
          base?.baseY === 18 ? (az === 7 && ax >= 8 && ax <= 11) || (ax === 7 && az === 11) || (ax === 10 && az === 2) : false;
        costs.set(pose, (favorable ? 0 : 10000) + pose.road * 3 + Math.hypot(cx - terrainCenter[0], cz - terrainCenter[1]));
      }
      ranked.poses.sort((a,b) => costs.get(a) - costs.get(b));
    }
    if (exactSeedHill && terrainCenter && ranked) {
      // Prefer the surveyed apron. A nomination still requires full native
      // grading, occupancy, paving, renderer and two-way movement checks.
      const distance = ({center:[x,,z]}) => Math.hypot(x-terrainCenter[0], z-terrainCenter[1]);
      if (!owners && !ranked.poses.some(p => p.turns === 0 && !distance(p))) {
        ranked.poses.unshift({center:surveySite.center, turns:0});
      }
      ranked.poses.sort((a,b) => distance(a) - distance(b) || a.work - b.work);
    }
    if (fernharvest && ranked) {
      // An ordinary roof starts at local Y7 here. Rank the surveyed center's
      // section alignment first. Rooted crowns, cuts, fill, grade, slope,
      // reservations and the stock renderer are still checked at the actual site.
      const cost = ({ center: [x,,z] }) => {
        const dx = x - terrainCenter[0], dz = z - terrainCenter[1];
        return (dx % 16 || dz % 16 ? 1000 : 0) + Math.hypot(dx,dz);
      };
      ranked.poses.sort((a,b) => cost(a) - cost(b) || a.work - b.work);
    }
    if(ranked)console.log(JSON.stringify({ordinaryHillSurvey:ranked}));
    // Nomination only. Every proposed bank still requires a complete authorized hill and physical replay.
    // Both recessed exterior lanes continue past the generic five-step hill screen.
    // Prefer a natural landing for both leaves. This ranking cannot authorize an approach.
    const bankCenters = !ranked && expandedBank && current() ? nominateClearHillCenters(world, contract, terrain,
      { isReserved: outsideSearch, limit: townBankProbe ? 96 : 128, spacing: 1, stride: 1 })?.centers : undefined;
    if (bankCenters) {
      const cost = ([cx, baseY, cz]) => {
        let slope = 0;
        for (const { at: [localX], facing } of bank.entrances) {
          const x = cx - Math.floor(width / 2) + localX;
          let feet = baseY;
          for (let i = 2; i <= 6; i++) {
            const ground = bearing(x, cz - Math.floor(depth / 2) + (facing === 'south' ? depth - 1 + i : -i));
            if (!ground || ground.water) return Infinity;
            const next = ground.topY + 1, step = Math.abs(feet - next);
            slope += step + (step > 1 ? 50 : 0);
            feet = next;
          }
        }
        return slope;
      };
      const costs = new Map(bankCenters.map(c => [c, cost(c)]));
      bankCenters.sort((a, b) => costs.get(a) - costs.get(b));
      bankCenters.splice(4);
    }
    const legacyCenters=ordinary ? ordinaryInstitutionHillCenters(surveySite.center,centers,{outsideSearch}) :
      [...(terrainCenterFlag?[surveySite.center,...centers.filter(c=>c[0]!==surveySite.center[0]||c[2]!==surveySite.center[2])]:centers.length?centers:[surveySite.center]).slice(0,2),...clearHillCenters];
    const parcels=ranked?.poses ?? (bankCenters ?? legacyCenters).map(center=>({center}));
    hillSurvey.parcels=parcels.length;
    if(ranked)hillSurvey.rank={candidates:ranked.candidates,refusals:ranked.refusals};
    const excluded=ranked&&createHillRefusalIndex(site.biome);
    const protectedContacts=ranked&&protectedHillContacts({world,site,contract,current,outsideSearch,reservedAt});
    for(const parcel of parcels){
      const {center,turns:rankedTurn}=parcel;
      if(!current())break;
      for(const turns of rankedTurn===undefined?contract.orientations.slice(0,4):[rankedTurn]){
        if(!current()||promising.length>=hillCandidates)break;
        if (exactSeedHill && performance.now() > 56000) break;
        const [w,d]=turns%2?[depth,width]:[width,depth], [cx,,cz]=center;
        const ground=bearing(cx,cz);
        if(!ground||ground.water){hillSurvey.unusableCenters=(hillSurvey.unusableCenters??0)+1;continue;}
        const x0=cx-Math.floor(w/2),z0=cz-Math.floor(d/2);
        const selection=chooseInstitutionHillBase(terrain,{x:x0,z:z0,width:w,depth:d,preferredBaseY:ground.topY+1,permitSparse:supportsOrdinaryInstitutionHillBiome(site.biome),
          // Keep the entire original roof above the Y19 surface section.
          ...(fernharvest && {allowsBaseY:y=>y===13}),
          // Restrict the existing search to an explicitly nominated section
          // height. All native cut, fill, tree and mesh limits still apply.
          ...((exactSeedHill || exactMountainTailorHill) && minBaseY !== undefined && minBaseY === maxBaseY &&
            { allowsBaseY: y => y === minBaseY }),
          ...(exactTownLookout&&{allowsBaseY:y=>(minBaseY===undefined||y>=minBaseY)&&(maxBaseY===undefined||y<=maxBaseY)&&canAlignRetreat(y)})});
        if(!selection){institutionHillRefusals.push({pose:{origin:[x0,ground.topY+1,z0],turns},reason:'no-authorized-bearing-base'});continue;}
        const pose={origin:[x0,selection.baseY,z0],turns},held=promising.length;
        // Repeat the negative preflight at the real selected base before any
        // brush/tree probes. Do not replace the mounted-seat rejection below.
        const retainedRefusal=retainedShopFilter?.(pose);if(retainedShopOption)assert(retainedShopFilter);if(retainedRefusal){institutionHillRefusals.push({pose,reason:retainedRefusal.reason,routeRefusal:retainedRefusal});continue;}
        const routeRefusal=hillShopScreen?.(pose);
        if(routeRefusal){
          firstSeatRefusal??={origin:pose.origin,turns:pose.turns,...routeRefusal};seatRefusals++;
          institutionHillRefusals.push({pose,reason:'shop-route-window',routeRefusal});
          continue;
        }
        const repeated=probes=>{
          const held=excluded?.blocked(pose,contract.dimensions,probes) ??
            (probes === undefined ? protectedContacts?.blocked(pose) : undefined);
          if(!held)return false;
          institutionHillRefusals.push({pose,reason:held.reason,at:held.at,reused:true,...(held.probe&&{probe:held.probe})});
          return true;
        };
        if(repeated())continue;
        if (wideVault) {
          const reason = screenMaterialBudget(pose);
          if (reason) {
            institutionHillRefusals.push({ pose, reason });
            continue;
          }
        }
        console.log(JSON.stringify({institutionHillHeightPick:{pose,selection}}));
        const [x,,z]=pose.origin, lanes=ordinaryTheaterHillDoorLanes(contract,pose), probes=[];
        if(!lanes){hillSurvey.noDoorLanes=(hillSurvey.noDoorLanes??0)+1;continue;}
        const columns=new Set(lanes);
        for(let a=x-1;a<=x+w;a++)for(let c=z-1;c<=z+d;c++)columns.add([a,c].join(','));
        for(const key of columns){
          if(performance.now()>=deadline)break;
          const [a,c]=key.split(',').map(Number);
          if(outsideSearch(a,c))continue;
          probes.push(...readOrdinaryInstitutionHillTreeProbes(world,site.biome,contract,pose,a,c));
        }
        if(!current())break;
        if(repeated(probes))continue;
        const merchant=villageGeneralStoreProbe&&!bakerySource&&!reviewedButcher&&!registeredTownTailorHill&&!isRegisteredTownPetShop(generalSource)&&(generalSource?.biome==="temperate"||exactPotionMerchantHill||exactSnowTailorMerchantHill||exactForestMagicHill||exactTownSnowMagicHill||exactTownForestPotionHill||exactMountainTailorHill); const groveActionBoundary=!merchant&&site.biome==='temperate'&&terrainReachFlag&&owners?{
          center:[surveySite.center[0],surveySite.center[2]],reach:terrainReach,
          independentReservedAt:(a,_y,b)=>outsideRegion(a,b)||occupiedLot(a,b)||owners.occupied(a,b)
        }:undefined;
        const proof=await (merchant?prepareOrdinaryMerchantHill:prepareOrdinaryInstitutionHill)(world,{scope,before:serialized,beforeSha256,site,pose,contract,blueprint,probes,reservedAt,current,autoExteriorRamp:!merchant,...(groveActionBoundary&&{groveActionBoundary})});
        if(!proof.ok){
          if (exactSeedHill) console.log(JSON.stringify({ seedParcelRefusal: proof.reason, pose, at:proof.at }));
          excluded?.remember(proof,pose,probes);
          protectedContacts?.remember(proof,pose,probes);
          institutionHillRefusals.push({pose,reason:proof.reason,at:proof.at,owner:hillRefusalOwner(world,proof.at)});
          continue;
        }
        if(exactVillageGatehouse||process.env.MW_INSTITUTION_ROAD_TRACE==="1")console.log(JSON.stringify({gatehouseApproaches:inspectExactTradePlotApproaches(proof.view,site,contract,pose,{isReserved:outsideSearch,onApproachRefusal:row=>console.log(JSON.stringify({gatehouseApproachRefusal:row,pose}))})}));
        const scan=scanHearthPlot(proof.view,site,contract,planBuildingPlacement,classification,{
          centers:[[cx,pose.origin[1],cz]],radius:1,stride:1,tradeApproach:true,isReserved:outsideSearch,screenPose:screenMaterialBudget,
          adaptEntranceTerrain:true,
          screenFoundation:(a,c,t)=>a===x&&c===z&&t===turns?undefined:'different-hill-pose',
          acceptPlacement(candidate){
            if(JSON.stringify(candidate.plan.origin)!==JSON.stringify(pose.origin))return 'changed-hill-base';
            if(retainedShopOption){assert(retainedShopFilter);const refusal=retainedShopFilter(candidate.plan);if(refusal){console.log(JSON.stringify({retainedShopRefusal:refusal,planOrigin:candidate.plan.origin}));return refusal.reason;}}
        if(unsuitableSeat(candidate))return 'shop-route-window';
            if (overRoofStage(candidate)) return 'ground-roof-instance-staging';
            const budget = upper?.beforeMount(candidate,proof.view,parcel,proof.rows.institutionGrade?.courses);
            if (budget) return budget;
            let frostrein;
            if (exactStableHill && canonicalId==='r1:stable:snow:large:001' &&
                sourceVersion==='2421f87dd25ab7aec72eb7c7068bd14bc15da16200b15f3a55a499225894065f') {
              frostrein=frostreinRecess(world,proof,candidate);
              if (!frostrein) return 'invalid-frostrein-recess';
            }
            promising.push(candidate);hillProofs.set(candidate,{proof:proof.proof,current,dimensions:contract.dimensions,...(frostrein&&{frostrein}),...(proof.rows.institutionGrade&&{institutionGrade:proof.rows.institutionGrade}),...(merchant&&{merchant:true,merchantGrade:proof.rows.merchantGrade})});return true;
          },
        });
        let step;do{step=scan.next();}while(!step.done&&current());
        if(exactSeedHill && promising.length===held) console.log(JSON.stringify({seedParcelRefusal:'no-projected-native-fit', pose, refusals:step.value?.refusals}));
        if(promising.length===held)institutionHillRefusals.push({pose,reason:'no-projected-native-fit',refusals:step.done?step.value.refusals:null});
      }
      if(promising.length>=hillCandidates)break;
    }
  }
  // This is the one exact previously admitted tree-projection footprint, not a new search.
  // A stock 5-cell cut/10-cell grounded natural hill may solve the real depth refusal.
  if(!promising.length&&merchantTreeProjection&&storeBank.preflight.allowStockMerchantHill===true&&(retainedMerchantHill||refusals['foundation-depth'])){
    const selection=chooseMerchantHillBase(merchantTreeProjection.tops),[x,z]=merchantTreeOrigin;
    if(!selection)institutionHillRefusals.push({reason:'merchant-hill-depth-envelope',tops:merchantTreeProjection.tops});
    else {
      const pose={origin:[x,selection.baseY,z],turns:0},scope={seed,generator,site:site.id},serialized=JSON.stringify(storeBank.before),deadline=performance.now()+55000;
      const current=()=>performance.now()<deadline;
      const proof=await prepareOrdinaryMerchantHill(world,{scope,before:serialized,beforeSha256:storeBank.beforeSha256,site,pose,contract,blueprint,probes:merchantTreeProjection.contacts,reservedAt:merchantTreeProjection.reservedAt,current});
      if(!proof.ok)institutionHillRefusals.push({pose,selection,reason:proof.reason,at:proof.at});
      else {
        merchantHillMeasurement={trees:proof.rows.trees.cells.length,cuts:proof.rows.cuts.length,brush:proof.rows.brush.edits.length,grade:proof.rows.merchantGrade};
        if(retainedMerchantHill){assert.deepEqual(pose.origin,retainedMerchantHill.origin);assert.deepEqual(merchantHillMeasurement,retainedMerchantHill.measurement);}
        if(exactVillageGatehouse||process.env.MW_INSTITUTION_ROAD_TRACE==="1")console.log(JSON.stringify({gatehouseApproaches:inspectExactTradePlotApproaches(proof.view,site,contract,pose,{isReserved:outsideSearch,onApproachRefusal:row=>console.log(JSON.stringify({gatehouseApproachRefusal:row,pose}))})}));
        const scan=scanHearthPlot(proof.view,site,contract,planBuildingPlacement,classification,{centers:[[surveySite.center[0],selection.baseY,surveySite.center[2]]],radius:1,stride:1,tradeApproach:true,isReserved:outsideSearch,screenPose:screenMaterialBudget,screenFoundation:(a,b,t)=>a===x&&b===z&&t===0?undefined:'different-merchant-hill-pose',acceptPlacement(candidate){if(JSON.stringify(candidate.plan.origin)!==JSON.stringify(pose.origin))return 'different-merchant-hill-height';
          if(retainedShopOption){assert(retainedShopFilter);const refusal=retainedShopFilter(candidate.plan);if(refusal){console.log(JSON.stringify({retainedShopRefusal:refusal,planOrigin:candidate.plan.origin}));return refusal.reason;}}
        if(unsuitableSeat(candidate))return 'shop-route-window';
          promising.push(candidate);hillProofs.set(candidate,{proof:proof.proof,current,dimensions:contract.dimensions,merchant:true,merchantGrade:proof.rows.merchantGrade});return true;}});
        let step;do{step=scan.next();}while(!step.done&&current());
        if(!promising.length)institutionHillRefusals.push({pose,selection,reason:'no-projected-merchant-native-fit',refusals:step.done?step.value.refusals:null});
      }
    }
  }
  let accepted, diagnosedApproach = false;
  // A Town bank probe takes only its first legal lot into the independent cold replay.
  for (const candidate of townBankProbe ? promising.slice(0, 1) : promising) {
    const { plan } = candidate;let capturedMerchantPlacement;
    if(retainedShopOption){assert(retainedShopFilter);const refused=retainedShopFilter(plan);if(refused){mountedRefusals.push({origin:plan.origin,turns:plan.turns,reason:refused.reason,retainedShopRefusal:refused,beforeMount:true});continue;}}
    if (institutionProbe && blueprint.type === 'embassy') console.log(JSON.stringify({embassyLot:plan.origin,elapsed:Math.round(performance.now())}));
    if (townBankProbe || bank?.paths) {
      const projected = hillProofs.get(candidate);
      assert(!projected || projected.proof && projected.current());
      assert(bank && plan.entrances.length === bank.entrances.length && candidate.approaches.length === bank.entrances.length &&
        candidate.approaches.every(route => route.length === bankApproachLength(contract, 5)));
      console.log(JSON.stringify({ bankLot: plan.origin, elapsed: Math.round(performance.now()),
        authorizedHill: Boolean(projected), approachSteps: candidate.approaches.map(route => route.length) }));
    }
    try {
      const hill=hillProofs.get(candidate);
      const survey = { site, plots: [{ candidate }], isCurrent: hill?.current ?? (() => true), ...(hill && (hill.merchant?{ordinaryMerchantHill:hill.proof}:{ordinaryInstitutionHill:hill.proof})),...(!hill&&merchantTreeProjection?.contacts.length&&{trees:{kind:'ordinary-mountain-merchant',contacts:merchantTreeProjection.contacts,reservedAt:merchantTreeProjection.reservedAt,record:merchantTreeProjection.record,before:JSON.stringify(storeBank.before)}}) };
      const catalog = { loadBlueprint: (id, scope) => id === canonicalId && scope.version === sourceVersion &&
        scope.settlement === classification ? blueprint : null, ...((hill||merchantTreeProjection) && {get:id=>id===canonicalId?{canonicalId,sourceVersion,placement:contract,settlements:[classification]}:null}) };
      // These two exact turn-zero archives fit the stock literal pages. Let
      // stageForWorld choose the owner and keep every stock size and save check.
      const pagedArchive = villageInstitutionProbe && requestedTurn === 0 && institution &&
        site.biome === 'desert' && (
          (canonicalId === 'r4:grand-archive:desert:medium:01' &&
           sourceVersion === 'c29a731dece5724de3ae8794c0f0078d1a5c8676c473fe065005b689afd332b6') ||
          (canonicalId === 'r4:grand-archive:desert:small:01' &&
           sourceVersion === '3717473f0775fe5665c5fcaecb3731630893832efe3eb6f8b0c04223d974d84e')
        );
      const resolveManual14Source = (moduleCells || expandedBank || expandedShop || expandedInn || fernharvest || pagedArchive) && (source => resolveOriginalManual14Construction({
        ...catalog,
        get: id => id === canonicalId ? { canonicalId, sourceVersion, placement: contract, settlements: [classification] } : null,
      }, source));
      upper?.checkCurrent();
      const writer = await prepareSettlementMaterializer({ world, survey, catalog,
        buildHearthsDoorSuccessor: buildingOverlay });
      let readback;
      // The two full wood journals alone with their primary and the roof
      // exceed the road record budget. Stage the actual fenced construction
      // owner so the stock road encoder can reference its exact journals.
      // Moonwillow's 11,726 Pack 2 cells need the same native journal sharing.
      const expandedSeed = exactSeedHill && seedStore.key === 'enchanted-forest-moonwillow';
      const stageOptions = (fernharvest || expandedSeed) && hill ? { manual14Expansion: { resolveSource: resolveManual14Source } } : { resolveManual14Source };
      const stage = await writer.stageForWorld(storage, stageOptions, value => { readback = value; });
      assert.ok(stage.ok && readback.reopened?.source === 'primary');
      if(general)capturedMerchantPlacement={scope:stage.scope,placement:stage.record};
      const { world: cold } = readback.reopened;
      const { expandedManual14Store } = readback;
      mountSettlementConstruction(cold, readback.storage, { allowCompactPack1: readback.allowCompactPack1, expandedManual14Store });
      // Developer-only mounted source-owner compositor. This exact turn-zero voxel merchant lane uses no wider runtime budget.
      if(general&&plan.turns===0&&Array.isArray(blueprint.voxels)&&blueprint.voxels.some(v=>v.kind==='roof'&&v.material?.startsWith('pack3:'))&&createHash('sha256').update(JSON.stringify(blueprint)).digest('hex')===sourceVersion){const style=inspectMountedSourceStyleOwners(cold,blueprint,{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns});assert(style.ready,JSON.stringify({reason:'stock-mounted-source-style-preflight-hold',refusals:style.results.filter(r=>!r.ok)}));}
      const capturedApproach = capturePublicApproach ? captureCityAuditEntranceCourse({ enabled: true,
        scope: { site: site.id, seed, generator }, classification, placement: stage.record, readback, candidate, contract }) : undefined;
      const publicApproach = capturePublicApproach ? Boolean(capturedApproach) : hasWalkableSettlementEntrance(cold, candidate);
      if (!publicApproach && diagnoseApproaches && !diagnosedApproach) {
        const inspect = at => {
          const [x, y, z] = at;
          return { at, blocks: [-1, 0, 1].map(dy => cold.get(x, y + dy, z)),
            blocked: collides(cold, x + .5, y, z + .5), supported: collides(cold, x + .5, y - .002, z + .5) };
        };
        const diagnostic = { canonicalId, sourceVersion, scope: { site: site.id, seed, generator },
          origin: plan.origin, turns: plan.turns, placement: stage.record,
          entrances: plan.entrances.map(({ at, facing }) => ({ ...inspect(at), facing })),
          approaches: candidate.approaches.map(route => route.map(inspect)) };
        const artifact = output + '.' + canonicalId.replaceAll(':', '-') + '.first-refused-approach.json';
        await writeFile(artifact, JSON.stringify(diagnostic) + '\n', { flag: 'wx' });
        diagnosedApproach = true;
      }
      assert.ok(publicApproach, 'Original public approach is unusable');
      if (expandedBank) {
        assert(plan.entrances.every(e => hasWalkableSettlementEntrance(cold, candidate, e)), 'Inaccessible mounted bank');
        console.log(JSON.stringify({ bankPublic: plan.origin, elapsed: Math.round(performance.now()) }));
      }
      let interiors;
      if (hearthEntry) {
        const plots = [{ canonicalId, sourceVersion, origin: plan.origin, turns: plan.turns }];
        if (scopedService && stable) {
          assert.ok(inspectRegionalStableShelter(cold, plots), 'The original shelter requires its intact pens and roof');
          interiors = { shelter: 'cow', exactColdShelter: true };
        } else if (inn) {
          const [desk] = inspectVillageWorkplaces(cold, plots, [inn]);
          const guestRooms = inspectVillageGuestRooms(cold, plots[0]);
          assert.ok(desk?.publicCell && guestRooms, 'The original inn requires a staffed desk and every intact guest bed');
          const reception = verifyAuthoredInnReception(cold, blueprint, plan, hearth);
          assert.ok(reception?.verifiedMovementTicks.every(ticks => ticks > 0), 'The original innkeeper route must stay grounded both ways');
          const { floor, fixture, route, publicCell } = scopedService.reception;
          assert.deepEqual([reception.floor, reception.fixture, reception.route, reception.publicCell],
            [floor, fixture, route, publicCell]);
          if (brassfan) {
            const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
            const { species: worker } = ELDERWOOD_WORKERS.find(({ id }) => id === inn.appearance);
            const species = { ...worker, movement: { ...worker.movement, stepHeight: 0 } };
            const outward = walkResidentRoute(query, desk.route, seed, species);
            const returning = walkResidentRoute(query, desk.route.toReversed(), seed, species);
            assert.ok(outward.ok && returning.ok, JSON.stringify({ reason: 'original-brassfan-workday', outward, returning }));
            const path = desk.route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
            const visitorOut = traverseRetainedDescent(cold, path);
            const visitorReturn = traverseRetainedDescent(cold, path.toReversed());
            assert.ok(visitorOut.ok && visitorReturn.ok, 'The Brassfan supper room and workday course must stay grounded');
            reception.originalWorkday = { outward, returning, visitorOut, visitorReturn };
          }
          const move = point => point.map((value, axis) => value + plan.origin[axis] - scopedService.nativeOrigin[axis]);
          const physical = guestRooms.rooms.concat(guestRooms.nonGuestRooms ?? []);
          const rooms = scopedService.rooms.map(({ room, bed, route, bedRotation, bedVariant }) => {
            const mounted = physical.find(({ id }) => id === room);
            assert.deepEqual([mounted.bed, mounted.rotation, mounted.variant], [move(bed), bedRotation, bedVariant]);
            const path = route.map(point => {
              const [x, feet, z] = move(point);
              return { x: x - .5, feet, z: z - .5 };
            });
            assert.ok(traverseRetainedDescent(cold, path).ok && traverseRetainedDescent(cold, path.toReversed()).ok,
              'The original guest course must stay grounded both ways: ' + room);
            return { room, bed: mounted.bed, stance: mounted.stance, routePositions: path.length };
          });
          interiors = { occupation: desk.contract.occupation, route: desk.route, publicCell: desk.publicCell, reception, rooms };
        } else if (auxiliary) {
          const [verified] = hearthReport ? inspectVillageWorkplaces(cold, plots, [scopedService.workday.nativeBinding]) :
            scopedService ? inspectVillageWorkplaces(cold, plots, [...originalForestBathhouses, ...originalFiberBarns]) :
              inspectDesertVillageWorkplaces(cold, plots);
          assert.ok(verified?.publicCell, 'The original staffed service requires its mounted workday and public stance');
          interiors = { occupation: verified.contract.occupation, route: verified.route, publicCell: verified.publicCell };
        } else {
          const homes = inspectSettlementHomes(cold, site.id, plots, homeTemplates, site.biome);
          assert.equal(homes.length, homeTemplates.filter(row => row.house === canonicalId && row.sourceVersion === sourceVersion &&
            row.turns === plan.turns).length, 'Every original room requires its verified bed and grounded two-way course');
          assert.ok(homes.length > 0);
          interiors = { rooms: homes.map(({ id, room, bed, bedVariant, bedRotation, route }) =>
            ({ id, room, bed, bedVariant, bedRotation, routePositions: route.length })), exactColdHousing: true };
        }
      } else if (institution) {
        interiors = verifyOriginalInstitution(cold, blueprint, institution, plan, hearthsDoorCrossing);
        if (civicCourse) {
          const workday = inspectOriginalCivicHall(cold, blueprint, { ...plan, canonicalId, sourceVersion });
          assert.ok(workday, 'Expected the exact original records and council workday with all furnishings');
          const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
          const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');
          const outward = walkResidentRoute(query, workday.route, seed, species);
          const returning = walkResidentRoute(query, workday.route.toReversed(), seed, species);
          assert.ok(outward.ok && returning.ok, JSON.stringify({ reason: 'original-civic-course', outward, returning }));
          interiors.civicCourse = { ...workday, outward, returning };
        }
        if (schoolCourses) {
          const plot = { ...plan, sourceVersion };
          const workday = inspectOriginalGroundedInstitutionCourse(cold, blueprint, plot, 'teacher-area', 'classroom');
          const study = inspectOriginalGroundedInstitutionCourse(cold, blueprint, plot, 'classroom', 'shared-study');
          assert.ok(workday && study, 'The original teacher, classroom and shared-study anchors need grounded authored courses');
          const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
          const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');
          const outbound = walkResidentRoute(query, workday.route, seed, species);
          const returning = walkResidentRoute(query, workday.route.toReversed(), seed, species);
          assert.ok(outbound.ok && returning.ok, JSON.stringify({ reason: 'original-teacher-course', outbound, returning }));
          const positions = study.route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
          const forward = traverseRetainedDescent(cold, positions);
          const reverse = traverseRetainedDescent(cold, positions.toReversed());
          assert.ok(forward.ok && reverse.ok, JSON.stringify({ reason: 'original-shared-study-course', forward, reverse }));
          interiors.schoolCourses = { workday: { ...workday, outbound, returning }, study: { ...study, forward, reverse } };
        }
      } else if (bank) {
        assert(allBankApproaches(cold,candidate,bank),'All bank entrances must be walkable');
        interiors = { role: 'clerk' };
      } else if(general){
        const plot={canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns};
        const workplaceRefusals=[],[workday]=inspectVillageWorkplaces(cold,[plot],[general.role],{onRefusal:r=>workplaceRefusals.push(r)});
        if(!workday?.publicCell){await writeFile(output+'.'+canonicalId.replaceAll(':','-')+'.unaccepted-merchant-workplace-diagnostic.json',JSON.stringify({authority:false,scope:stage.scope,plot,placement:stage.record,workplaceRefusals})+'\n',{flag:'wx'});}
        assert(workday?.publicCell,JSON.stringify({reason:'Mounted merchant workplace and exact fixtures/route refused',workplaceRefusals}));
        const transform=tradePlacementTransform(blueprint,plan),locals=butcherSource?[butcherSource.publicCourse.slice(1)]:generalSource.paired?.publicCourses.map(c=>c.route)??[customerCourse(generalSource)];
        const publicCourses=locals.map(local=>{
          let course=local.map(at=>{const [x,feet,z]=transform(at);return {x,feet,z};});
          if(generalSource.paired){
            const centered=local.map(([x,y,z])=>[x+.5,y,z+.5]),doorways=generalSource.paired.doors.filter(d=>local.some(at=>at.join(',')===d.at.join(','))).map(d=>({...d,plannedClosure:'pack2:020'}));
            const fitted=fitAuthoredWorkerDoorways(cold,{local:centered,doorways,turns:plan.turns,at:transform,playerAt:p=>transform(p,0),certifiedEndpoints:true,check:([x,feet,z])=>!collides(cold,x,feet,z)&&collides(cold,x,feet-.002,z)&&waterImmersion(cold,{x,feet,z})===0});
            assert(fitted,'Mounted original public paired doorway fit refused');course=fitted.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5}));
          }
          const forward=traverseRetainedDescent(cold,course),reverse=traverseRetainedDescent(cold,course.toReversed());assert(forward.ok&&reverse.ok,JSON.stringify({reason:'Mounted public source corridor refused',forward,reverse}));return{forward,reverse,...(generalSource.paired&&{course})};
        });
        if(generalSource.paired)assert(plan.entrances.every(e=>hasWalkableSettlementEntrance(cold,candidate,e)),'Both exact original paired leaves must have real access');
        if(shopScreen)checkMountedShopSeats(cold,workday,general.role,plan.entrances[0].at);
        interiors={role:general.role.occupation,nativeWorkday:{route:workday.route,publicCell:workday.publicCell,fixtures:general.role.fixtures,sourceOwnedUpper:general.skip,lanternMoves:general.moves,lanternSupports:general.supports},publicCourse:publicCourses[0],...(generalSource.paired&&{pairedPublicCourses:publicCourses})};
      } else if (isOriginalModuleBlueprint(blueprint)) interiors = verifyOriginalModuleNavigation(cold, blueprint, plan);
      else if (Array.isArray(blueprint.voxels)) {
        const at = tradePlacementTransform(blueprint, plan);
        const routeTargets = readOriginalTradeRouteTargets(blueprint);
        interiors = traceTradeNavigation({ ...blueprint, routeTargets }, point => !collides(cold, ...at(point, 0)));
        assert.ok(interiors.reachedPositions > 0);
        if (tradeShop) interiors.workday = verifyAuthoredServiceWorkday(cold, blueprint, plan, { shopCounter: true });
      }
      const exactStoneMarket=townTradeProbe&&canonicalId==='r2:market-square:mountain:small:01'&&sourceVersion==='596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a';
      if(exactStoneMarket){const refusals=[],mounted=inspectVillageWorkplaces(cold,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}],switchbackStoneMarketWorkdays,{onRefusal:r=>refusals.push(r)});assert.equal(mounted.length,4,JSON.stringify({reason:'exact four market stall route/fixture refused',refusals}));interiors.fourStalls=mounted.map(w=>({stall:w.contract.stall,route:w.route,publicCell:w.publicCell,fixtures:w.contract.fixtures}));}
      const artifact = output + '.' + canonicalId.replaceAll(':', '-');
      const placementEvidence = { origin: plan.origin, turns: plan.turns, foundations: plan.foundationCells,
        ...(candidate.footingFills?.length && { footingFills: candidate.footingFills, totalFoundationCells: candidate.totalFoundationCells }),
        stageSha256: createHash('sha256').update(stage.record).digest('hex'), mountedEntrances: plan.entrances, interiors, ...capturedApproach };
      if (retained) assert.equal(placementEvidence.stageSha256, retained.stageSha256, 'Retained placement bytes changed before road qualification');
      if (shelterReport || retainedWorkplace || inn || paveWorkplaces || moduleProbe || institutionProbe || villageGeneralStoreProbe || bank || exactStoneMarket) {
        const scopedRoad = prepareScopedAccess(cold, readback.storage, survey, candidate, expandedManual14Store, hill, publican);
        let bankHillReopen;
        if (hill || publican) {
          assert.ok(scopedRoad.ok && consecutiveVillageRoadStages(stage.record,scopedRoad.record,stage.scope),JSON.stringify({state:scopedRoad.state??"nonconsecutive-institution-road-banks",counts:scopedRoad.counts,start:scopedRoad.start,courses:scopedRoad.courses,actual:scopedRoad.actual,merchantGradeDiagnostic:scopedRoad.merchantGradeDiagnostic}));
          const paved=openVillagePlacementStage(scopedRoad.record,stage.scope).stage;
          const bank=draftVillagePlacementStorage(seed,paved.staged);
          let coldPort=bank,coldExpanded;
          if(paved.staged.constructionFence){
            coldExpanded=await openManual14ExpandedStore(bank,{seed,generator,resolveSource:resolveManual14Source,hasWriteAuthority:()=>false});
            assert.equal(coldExpanded.state,'current','Cold expanded construction store refused');
            coldPort=openManual14ConstructionWorldStorage(bank,{seed,generator,constructionFence:paved.staged.constructionFence[0],manual14:paved.staged.manual14});
          }
          const reopened=openM2World(coldPort,planM2WorldChoice(seedText));
          assert.equal(reopened.source,'primary');
          mountSettlementConstruction(reopened.world,coldPort,{allowCompactPack1:true,includePack3:true,expandedManual14Store:coldExpanded});
          assert.ok(hasWalkableSettlementEntrance(reopened.world,candidate),'Paved institution public approach is unusable');
          const {course,retainedStart}=scopedRoad.institutionRoad;
          if (hill?.frostrein) {
            const lane=hill.frostrein.course;
            assert.deepEqual(course.slice(0,lane.length),lane);
            assert.ok(intactFrostreinRecess(reopened.world,hill.frostrein) &&
              lane.every(([x,,z])=>!paved.road.some(({at})=>x===at[0]&&z===at[2])),
              'Frostrein must retain the complete unpaved native recess');
          }
          if(retainedStart)assert.ok(!paved.road.some(({at})=>at[0]===retainedStart[0]&&at[2]===retainedStart[2]),'Institution natural approach was paved');
          assert.ok(verifyPavedVillageConnections(reopened.world,[course]).ok,'Cold institution whole road is not bidirectional');
          if(canonicalId.startsWith('r4:civic-hall:'))assert.ok(civicVillageStreet(reopened.world,stage.scope,paved.plots[0],blueprint,paved.road.map(r=>r.at.join(','))),'Cold native civic frontage must satisfy actual clerk receiver');
          if (publican) {
            Object.assign(interiors, inspectPavedPublican(reopened.world, stage.scope, paved, publican, interiors));
          } else if(exactVillageGatehouse){
            const entrances=plan.entrances.map(e=>({facing:e.facing,at:e.at,ok:hasWalkableSettlementEntrance(reopened.world,candidate,e)})),network=verifyPavedVillageConnections(reopened.world,scopedRoad.institutionRoad.network);
            assert(entrances.every(e=>e.ok)&&scopedRoad.institutionRoad.courses.length===2&&network.ok,JSON.stringify({state:'cold-gatehouse-access',entrances,network}));
            verifyOriginalModuleNavigation(reopened.world,blueprint,plan);
          } else if (registeredTownTailorHill) {
            assert(general.role.occupation==='tailor'&&inspectVillageWorkplaces(reopened.world,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}],[general.role]).length===1,'Cold exact Town tailor fixtures or workday lost after hill/road');
          } else if (registeredPetHill) {
            // A paired merchant uses the source-authenticated shop workplace.
            // The complete merchant street and workday are checked again below.
            assert(general.role.occupation === 'shopkeeper' && inspectVillageWorkplaces(reopened.world,
              [{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}], [general.role]).length === 1,
              'Cold pet shop fixtures or workday lost after hill and road');
          }else if(exactTownLookout||exactVillageCraft||exactTownForgeHill||exactBarracks){verifyOriginalModuleNavigation(reopened.world,blueprint,plan);}else if(exactInnHill){const plot={canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns};const [desk]=inspectVillageWorkplaces(reopened.world,[plot],[inn]);const rooms=inspectVillageGuestRooms(reopened.world,plot);assert(desk?.publicCell&&rooms?.rooms.length===inn.rooms.length,'Cold exact inn job or guest rooms lost after hill and road');}else if(exactStableHill){assert(inspectRegionalStableShelter(reopened.world,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}]),'Cold exact stable pens lost after hill and road');}else if(exactSeedHill||exactGrainHill){assert(inspectVillageWorkplaces(reopened.world,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}],[scopedService.workday.nativeBinding]).length===1,'Cold exact agricultural workday lost after hill and road');}else if(exactBathHill){assert(inspectVillageWorkplaces(reopened.world,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}],[scopedService.workday.nativeBinding]).length===1,'Cold exact bath workday lost after hill and road');}
          else if(isDesertManuscriptShop(generalSource)){
            const [seller]=inspectVillageWorkplaces(reopened.world,paved.plots,[general.role]);
            assert.deepEqual(seller?.route,interiors.nativeWorkday.route,'Bookseller route changed after paving');
            assert.deepEqual(seller?.publicCell,interiors.nativeWorkday.publicCell);
            assert(reviewedGeneralStoreStreet(reopened.world,stage.scope,paved.plots[0],paved.road.map(r=>r.at.join(','))),'Cold bookseller street refused');
          }else if(!hill.merchant&&!butcherSource&&!bakerySource&&!reviewedButcher&&!exactBankHill)verifyOriginalInstitution(reopened.world,blueprint,institution,plan,hearthsDoorCrossing);
          if (hill) assert.ok(hill.current(),'Institution hill deadline or source changed');
          if (exactBankHill && bank.canonicalId === 'r2:bank:enchanted-forest:small:02')
            assert(scopedRoad.institutionRoad.courses.length === 18 &&
              verifyPavedVillageConnections(reopened.world, scopedRoad.institutionRoad.network).ok &&
              allBankApproaches(reopened.world, candidate, bank), 'Disconnected original bank arcade');
          if (exactBankHill) bankHillReopen = reopened;
        }
        if (institutionProbe && (blueprint.type === 'guildhall' || blueprint.type === 'embassy')) {
          assert.ok(scopedRoad.ok && consecutiveVillageRoadStages(stage.record, scopedRoad.record, stage.scope));
          const paved = openVillagePlacementStage(scopedRoad.record, stage.scope).stage;
          const bank = draftVillagePlacementStorage(seed, paved.staged);
          const reopened = openM2World(bank, planM2WorldChoice(seedText));
          assert.equal(reopened.source, 'primary');
          mountSettlementConstruction(reopened.world, bank, { allowCompactPack1: true, includePack3: true, expandedManual14Store });
          const plot = paved.plots[0], source = ledgerSource(plot);
          assert.equal(source?.settlement, classification);
          assert.equal(createHash('sha256').update(JSON.stringify(contract)).digest('hex'), source?.placementSha256);
          assert.ok(hasWalkableSettlementEntrance(reopened.world, candidate), 'Cold ledger approach refused');
          const work = inspectLedgerClerk(reopened.world, blueprint, plot, stage.scope, paved.road.map(row => row.at.join(',')));
          assert.ok(work, 'Cold ledger course, furnishings or street refused');
          const query = createWorldQuery(createM7MobCollisionReader(reopened.world), { resident: () => true, sectionAt: runtimeSectionForY });
          const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:root-archivist');
          const outbound = walkResidentRoute(query, work.route, seed, species);
          const returning = walkResidentRoute(query, work.route.toReversed(), seed, species);
          assert.ok(outbound.ok && returning.ok, JSON.stringify({ reason: 'ledger-clerk-course', outbound, returning }));
          interiors.clerk = { ...work, outbound, returning };
        }
        if(villageInstitutionProbe&&canonicalId==='r4:schoolhouse:temperate:medium:01'){
          assert.equal(sourceVersion,'0d6a41f713622607cf6c177324349370d3f6919de838143745b98503b2dc6feb');
          assert(scopedRoad.ok&&consecutiveVillageRoadStages(stage.record,scopedRoad.record,stage.scope),'Cloverbridge teacher requires exact cold public road bank');
          const paved=openVillagePlacementStage(scopedRoad.record,stage.scope).stage,bank=draftVillagePlacementStorage(seed,paved.staged),reopened=openM2World(bank,planM2WorldChoice(seedText));
          assert.equal(reopened.source,'primary');mountSettlementConstruction(reopened.world,bank,{allowCompactPack1:true,includePack3:true,expandedManual14Store});
          assert(hasWalkableSettlementEntrance(reopened.world,candidate),'Cold Cloverbridge public approach refused');
          const plot={canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns},work=inspectRegisteredSchool(reopened.world,blueprint,plot);
          assert(work?.hasOriginalFittings(reopened.world),'Exact mounted teacher classroom/fixtures/collision route refused');
          const query=createWorldQuery(createM7MobCollisionReader(reopened.world),{resident:()=>true,sectionAt:runtimeSectionForY}),{species}=ELDERWOOD_WORKERS.find(row=>row.id==='aw:root-archivist');
          const outbound=walkResidentRoute(query,work.route,seed,species),returning=walkResidentRoute(query,work.route.toReversed(),seed,species);
          assert(outbound.ok&&returning.ok,JSON.stringify({reason:'Cloverbridge-stock-teacher-course',outbound,returning}));
          placementEvidence.registeredTeacher={visit:work.visit,route:work.route,outbound,returning,exactOriginalFixtures:true};
        }
        if(general){
          assert(scopedRoad.ok&&consecutiveVillageRoadStages(stage.record,scopedRoad.record,stage.scope),'Merchant road did not stage');
          const paved=openVillagePlacementStage(scopedRoad.record,stage.scope).stage,reopened={world:await openStagedShopWorld(paved.staged,stage.scope)};
          const plot={canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns},roads=paved.road.map(row=>row.at.join(','));
          const streetOk=(bakerySource?villageBakeryStreet:butcherSource?villageButcherStreet:reviewedGeneralStoreStreet)(reopened.world,stage.scope,plot,roads);
          const roomOk=streetOk&&inspectVillageWorkplaces(reopened.world,[plot],[general.role]).length===1;
          if(!streetOk||!roomOk){
            const w=reopened.world,entry=plan.entrances[0];
            const diagnostic={state:'refused-read-only-stage',authority:false,scope:stage.scope,plot,entrance:entry,approaches:candidate.approaches,
              placementSha256:createHash('sha256').update(stage.record).digest('hex'),pavingSha256:createHash('sha256').update(scopedRoad.record).digest('hex'),
              stockMountedCourse:inspectWalkableSettlementEntrance(w,candidate,entry),streetOk,roomOk,
              roadRows:paved.road.map(row=>({...row,actualBlock:w.get(...row.at),actualPack2State:w.getPack2State?.(...row.at)})),
              doorCells:[0,1,2].map(dy=>{const at=[entry.at[0],entry.at[1]+dy,entry.at[2]];return{at,block:w.get(...at),pack2:w.getPack2State?.(...at)};}),
              thresholdFloor:w.manual14Layer?.get([entry.at[0],entry.at[1]-1,entry.at[2]])?.shape?.collisionBoxes,
              stockBodyHeights:[-1,-.5,0,.5,1].map(dy=>{const[x,y,z]=entry.at,feet=y+dy;return{feet,bodyClear:!collides(w,x+.5,feet,z+.5),grounded:collides(w,x+.5,feet-.002,z+.5)};}),
              placement:stage.record,paving:scopedRoad.record};
            await writeFile(artifact+'.unaccepted-merchant-cold-diagnostic.json',JSON.stringify(diagnostic)+'\n',{flag:'wx'});
          }
          assert(streetOk,'Cold stock merchant entrance/road refused');
          assert(roomOk,'Cold stock merchant room route refused');
          // Screen the actual paved workplace before owner review, pair output or install.
          if(!bakerySource&&!butcherSource)
            placementEvidence.shiftPlan=planShiftAside(reopened.world,blueprint,plot,plan.entrances[0].at);
        }
        if (bank) {
          assert(scopedRoad.ok && consecutiveVillageRoadStages(stage.record, scopedRoad.record, stage.scope), 'Bank road refused');
          const paved = openVillagePlacementStage(scopedRoad.record, stage.scope).stage;
          let reopened = bankHillReopen;
          if (!reopened) {
            const draft = draftVillagePlacementStorage(seed, paved.staged);
            let coldPort = draft, coldExpanded;
            if (paved.staged.constructionFence) {
              coldExpanded = await openManual14ExpandedStore(draft, { seed, generator, resolveSource: resolveManual14Source, hasWriteAuthority: () => false });
              assert.equal(coldExpanded.state, 'current', 'Cold expanded bank construction store refused');
              coldPort = openManual14ConstructionWorldStorage(draft, { seed, generator, constructionFence: paved.staged.constructionFence[0], manual14: paved.staged.manual14 });
            }
            reopened = openM2World(coldPort, planM2WorldChoice(seedText));
            assert.equal(reopened.source, 'primary');
            mountSettlementConstruction(reopened.world, coldPort, { allowCompactPack1: true, includePack3: true, expandedManual14Store: coldExpanded });
          }
          assert(allBankApproaches(reopened.world,candidate,bank),'Inaccessible cold bank');
          const work = inspectBankClerk(reopened.world, blueprint, paved.plots[0], stage.scope, paved.road.map(r => r.at.join(',')));
          assert(work, 'Bank clerk, customer route, fixtures or paired street refused');
          const query = createWorldQuery(createM7MobCollisionReader(reopened.world), { resident: () => true, sectionAt: runtimeSectionForY });
          const { species } = ELDERWOOD_WORKERS.find(x => x.id === 'aw:root-archivist');
          const outbound = walkResidentRoute(query, work.route, seed, species);
          const returning = walkResidentRoute(query, work.route.toReversed(), seed, species);
          assert(outbound.ok && returning.ok, JSON.stringify({ reason: 'bank-clerk-course', outbound, returning }));
          interiors.clerk = { ...work, outbound, returning };
        }
        if (scopedRoad.ok) {
          if(owners){
            // A single facade omits the other 17 approaches and three cross-links.
            // Preserve the ordinary owner course on every other source.
            const course = (bank?.canonicalId === 'r2:bank:enchanted-forest:small:02' && hill || role==='gatehouse-guard') && Array.isArray(scopedRoad.institutionRoad?.network)
              ? scopedRoad.institutionRoad.network.flat() : scopedRoad.institutionRoad?.course;
            const geometry=nativeOwnerGeometry({placement:stage.record,paving:scopedRoad.record},contract,course);
            const check=owners.review(geometry);
            assert.equal(check.state,'pending-root-reservation');
            ownerFiles.checkCurrent();
            placementEvidence.ownerReview=check;
          }
          await writeFile(artifact + (shelterReport ? '.shelter.json' : inn ? '.inn.json' : moduleProbe ? '.module.json' :
            bank ? '.bank.json' : bakerySource ? '.bakery.json' : butcherSource ? '.butcher.json' : villageGeneralStoreProbe ? '.general-store.json' : institutionProbe ? '.institution.json' : '.workplace.json'),
            JSON.stringify({ placement: stage.record, paving: scopedRoad.record }) + '\n', { flag: 'wx' });
          if (hill || publican || role==='gatehouse-guard') placementEvidence.institutionRoad = scopedRoad.institutionRoad;
          placementEvidence.pavedStageSha256 = createHash('sha256').update(scopedRoad.record).digest('hex');
          if (capturedApproach && consecutiveVillageRoadStages(stage.record, scopedRoad.record, stage.scope))
            capturedApproach.publicApproachCourse.companionPavingSha256 = placementEvidence.pavedStageSha256;
        } else if(moduleProbe&&role==='gatehouse-guard') throw Error('Gatehouse street network refused: '+scopedRoad.state);
        else placementEvidence.pavingRefusal = scopedRoad.state;
      }
      if(owners)assert(placementEvidence.ownerReview,'Owner review requires a consecutive native pair');
      await writeFile(artifact + '.stage.json', stage.record, { flag: 'wx' });
      accepted = placementEvidence;
      break;
    } catch (error) {
      ownerFiles?.checkCurrent();
      if(capturedMerchantPlacement)await writeFile(output+'.'+canonicalId.replaceAll(':','-')+'.unaccepted-mounted-stage'+(mountedRefusals.length?'-'+(mountedRefusals.length+1):'')+'.json',JSON.stringify({authority:false,...capturedMerchantPlacement,refusal:error.message})+'\n',{flag:'wx'});
      mountedRefusals.push({ origin: plan.origin, turns: plan.turns, type: error.name, reason: error.message,
        ...(error.sectionKey && { sectionKey: error.sectionKey }), stack:error.stack, ...(error.renderBudget&&{renderBudget:error.renderBudget}), ...(error.indexBudget&&{indexBudget:error.indexBudget}), ...(error.causeStack&&{causeStack:error.causeStack}) });
    }
  }
  // No flat center and no mounted candidate means no exception was thrown.
  // Keep actual mounted errors, historical retries and successful reports unchanged.
  const empty = !accepted && !centers.length && !attempts && !promising.length && !mountedRefusals.length;
  const result = { canonicalId, sourceVersion, ...producer, role, ...(authoredTrade && { authoredTrade: authoredTrade.evidence }),
    ...(empty ? emptyTerrainResult(bearingSurvey.explain(terrain,contract,
      terrainReach ?? (wideSurvey ? 320 : 240), (wideSurvey || terrainReachFlag || owners) ? outsideSearch : () => false),hillSurvey)
      : {state: accepted ? 'native-placement' : 'exception'}), centers: centers.length,
    attempts, indexedRefusals, screenedPoseRefusals, ...(boundedFooting && { footingProbes, impossibleFootings }), refusals, mountedRefusals, ...(institutionHillRefusals.length&&{institutionHillRefusals}),
    ...(upper && { upperSelection: upper.stats }),
    ...(stagingRefusals && { stagingRefusals, firstStagingRefusal }),
    ...(seatRefusals&&{seatRefusals,firstSeatRefusal}),
    ...(retryModuleBatch && { retriedModuleOrigins: moduleRetryOrigins, sectionRefusals: [...retrySectionRefusals.values()] }),
    ...(refusedTurns.length && { refusedTurns }),...(retainedMerchantHill&&{retainedMerchantHillEvidenceSha256:retainedMerchantHill.sha256}),...(merchantHillMeasurement&&{merchantHillMeasurement}),...(merchantTreeProjection&&{merchantTreeProjection:{contacts:merchantTreeProjection.contacts,trees:merchantTreeProjection.plan?.trees??[],cells:merchantTreeProjection.plan?.cells.length??0,tops:merchantTreeProjection.tops}}), accepted };
  results.push(result);
  console.log(JSON.stringify(result));
}
assert.equal(snapshot(), before);
ownerFiles?.checkCurrent();
await writeFile(output, JSON.stringify({ ...(owners&&{ownerObservation:owners.stamp}),builderHead, builderTree, seed, generator, site, geometryReads: archiveReads + transferReads,
  ...(commonTurn !== undefined && { requestedTurn: commonTurn }), ...(wideSurvey && { wideSurvey: true }),
  ...(terrainReachFlag && { terrainReach }), ...(terrainCenter && { terrainCenter }),
  ...(maxBaseYFlag && { maxBaseY }), ...(minBaseYFlag && { minBaseY }), ...(townTradeProbe && { townTradeProbe }),
  ...(bankProbe && { bankProbe }), ...(townBankProbe && { townBankProbe }), ...(townModuleProbe && { townModuleProbe }), ...(villageModuleProbe && { villageModuleProbe }), ...(townInstitutionProbe && { townInstitutionProbe }), ...(villageInstitutionProbe && { villageInstitutionProbe }), ...(townShelterProbe && { townShelterProbe }),
  ...(pristineTownShelterProbe && { pristineTownShelterProbe }),
  archiveReads, transferReads, rejectedBeforeRead, results,
  ...(geometryManifestSha256 && { geometryManifestSha256 }),
  ...(turnBytes && { requestedTurns: Object.fromEntries(turns), requestedTurnsEvidenceSha256: createHash('sha256').update(turnBytes).digest('hex') }),
  ...(hearthBytes && { hearthEvidenceSha256: createHash('sha256').update(hearthBytes).digest('hex') }),
  ...(priorBytes && { [retryModuleBatch ? 'priorModuleBatchEvidenceSha256' : 'priorApproachEvidenceSha256']:
    createHash('sha256').update(priorBytes).digest('hex') }),
  ...(reservedLotsBytes && { reservedLotsEvidenceSha256: createHash('sha256').update(reservedLotsBytes).digest('hex') }),
  ...(schoolCourses && { schoolCourses: true }), ...(civicCourse && { civicCourse: true }),
  worldMilliseconds, ...(retainedWorld && { retainedWorldReceiptSha256: retainedWorld.digest }),
  ...(archivedSource && { sourcePlacementStage: { scope: archivedSource.scope, archiveSha256: archivedSource.sha256, slot: 'before' } }),
  saveUnchanged: true, productionQualified: false,
  milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });






