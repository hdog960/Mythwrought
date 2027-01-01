import {requireExactSourceLocalPrestigeToken} from './source-local-prestige-guard-DOT.mjs';
import {resolveManualFivePackAsset as courtyardStone} from '../builder-assets/manual-five-pack.mjs';
import {fittedBearingRuntime as practicalFit} from './fitted-bearing-runtime.mjs';
import {sourceLocalCandidate,sourceLocalProfile,sourceLocalFixtureMount} from './combined-source-local-registry.mjs';
import { inventoryInspectionFor } from './original-inventory-inspection.mjs';
import { seedSortingFor } from './original-seed-sorting.mjs';
import {inactiveSecondForgeAnvilAt} from './original-blacksmith-second-layout.mjs';
import {isRegisteredTownPetShop} from './original-pet-shops.mjs';
import {desertGatehouseBrickBindings} from './desert-gatehouse-brick-bindings.mjs';
import {desertSmall2GatehouseBrickBindings} from './desert-gatehouse-small2-brick-bindings.mjs';
import {smallBarracksSource, smallBarracksSurfaces} from './small-barracks-sources.mjs';
import { bankHillSource, bankSource, prepareBankDoors } from './bank-source.mjs';
import { isAlternateMasonId } from './stonemason-identities.mjs';
import { bindMasonBearings } from './original-stonemasons.mjs';
import { saveFingerprint } from '../persistence.mjs';
import {villageLumberyards} from './original-village-lumberyards.mjs';
import { villagePublicanForPlot } from './original-village-publicans.mjs';
import { armorers, bindArmorerBearings } from './original-armorers.mjs';
import {materialWorkshops, matchesModuleProducer} from './original-material-workshops.mjs';
import {smallForgeCandidates} from './original-blacksmith-workplace.mjs';
import {mountainMerchantContactInScope} from './mountain-merchant-tree-projection.mjs';
import {prepareReviewedGeneralStore,generalStoreSources,isDesertManuscriptShop,registeredTownTailorSource} from './original-general-store.mjs';
import {planSnowTreeClearance} from './prestige-snow-bearing.mjs';
import {prepareAuthoredStageStairs, requiresAuthoredStageStairs} from './authored-stage-stair-receiving.mjs';
import {exactTownMasonHill,rederiveOrdinaryMerchantHill,rederiveOrdinaryInstitutionHill,rederiveOrdinaryTheaterHill,supportsOrdinaryInstitutionHillBiome,supportsOrdinaryInstitutionHillSite,supportsRegisteredTownTailorHillPlacement,registeredTownForgeHillPolicy,supportsOrdinaryMerchantHillSource} from './ordinary-theater-hill.mjs';
import { generatedTreeClearanceView, planGeneratedTreeClearance } from './prestige-generated-trees.mjs';
import { rederivePrestigeBearingGaps } from './prestige-bearing-gap.mjs';
import { frostwardExactCityHillDimensions } from './frostward-temple.mjs';
import { villageTempleForPlot } from './settlement-temple.mjs';
import { fourWindsExactCityHillDimensions } from './original-four-winds-market.mjs';
import { verifySnowCityServiceBearing } from './snow-city-service-bearing.mjs';
import{bindInsetMasonPilot,insetPilotFor,insetPilotSource}from'./inset-mason-pilot.mjs';
import{miningInsetPilots}from'./mining-inset-source-lineage.mjs';
import { MANUAL14_EXPANDED_MAX_ROWS, manual14OriginalCount, fingerprintManual14Rows } from '../builder-assets/manual14-expanded-documents.mjs';
import { createManual14ExpandedBridge, createManual14SavedBridge, MANUAL14_MAX_CELLS,
  prepareManual14MasonryRecovery } from '../builder-assets/manual14-layer.mjs';
import { manual14ExpandedKeys, openManual14ExpandedStore, prepareManual14Expansion,
  readManual14ConstructionFence } from '../builder-assets/manual14-expanded-store.mjs';
import { Manual14ChunkBudgetExceeded, meshManual14Chunk } from '../builder-assets/manual14-mesh.mjs';
import { composeIndexedTransparentStream } from '../indexed-transparent-stream.mjs';
import { createPack3LiveBridge, pack3OverlayKey } from '../builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_LIMIT } from '../builder-assets/pack3-runtime.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { pack2WaterSectionVertices } from '../pack2-integration.mjs';
import { createPack5LiveAdapter } from '../pack5-integration/live-adapter.mjs';
import { PACK5_BUILDER_MAX_INSTANCES, PACK5_FIRED_BRICK } from '../pack5-integration/construction-layer.mjs';
import { combineTerrainVertices, composeTerrainMesh, prepareOwnedUpperSource } from '../terrain-mesh-composition.mjs';
import { BLOCK, CHUNK_SIZE, chunkCoord, meshChunk, worldKey } from '../voxel.mjs';
import { physicalCellY, runtimeMeshKey, runtimeSectionForY } from '../world-height.mjs';
import { planNativeUpperStaging, UpperTerrainBudgetExceeded, validateUpperSectionGeometry } from '../world-height-budget.mjs';
import { createHearthRoofScreen, housePositions, placeHouse, placeHouses, resolveHearthCell, validateHearthManual14Budget } from './hearth-materializer.mjs';
import { originalBlacksmithHearthPlacements } from './original-blacksmith-hearth.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { isOriginalInstitutionBlueprint, originalInstitutionPlacement } from './original-institution.mjs';
import { isOriginalMountainMarket, prepareOriginalMountainMarket } from './original-mountain-market.mjs';
import { readOriginalWallDoors } from './original-wall-gate-assemblies.mjs';
import { originalGatehouseDoors } from './original-gatehouse-gate.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from './placement-save-repair.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage, consecutiveVillageRoadStages } from './placement-stage.mjs';
import { SettlementLayoutRefusal } from './settlement-fit.mjs';
import { entranceCutWithinPlan, inSettlementSiteRegion, maxSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { maxSettlementFootingFills } from './settlement-footing-fills.mjs';
import { footprintCutsWithinPlan, maxSettlementFootprintCuts } from './settlement-footprint-cuts.mjs';
import { applyHillsideReceiver, conflictsWithHillside, hillsideDeferredRoad, readHillsideTerrainPlan, matchesHillsideGroveScope, matchesHillsideSource, verifyMountedHillsideReceiver } from './settlement-hillside.mjs';
import { inspectSettlementVegetation, inspectTemperateGrove, inspectTemperateGroveBatch, inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { prepareReviewedInactiveTheaterFixtures } from './original-trade-shop-fixtures.mjs';
import { bindSunveilCatalogStructuralSource, readPreparedSunveilStructuralFloor, requiresSunveilStaging } from './sunveil-sanctuary-source-receiving.mjs';
import { placeVillageTrade, tradeNativeMaterialOverrides, tradePlacementTransform } from './trade-materializer.mjs';
import { verifyPavedVillageConnections } from './village-connection.mjs';
import { prepareCityRoadPlacement, prepareTownRoadPlacement, prepareVillageRoadPlacement } from './road-placement.mjs';

import { resolvePack5BlueprintPhysical } from '../pack5-integration/blueprint-handoff.mjs';
import {reviewedVariant2WatchtowerSurfaceBindings} from './reviewed-watchtower-variant2-surfaces.mjs';

export const hearthUsesPack3 = ({ overlay }) => overlay.staticPlacements.some(cell => cell.asset.startsWith('pack3:'));

const bearings = ['north', 'east', 'south', 'west'];
const wallMaterials = new Set(['builtin:stone', 'builtin:wood', 'pack2:017', 'pack4:035']);
export const isOriginalModuleBlueprint = blueprint => /^r3[ab]?:/.test(blueprint.id) &&
  blueprint.envelope && Array.isArray(blueprint.modules);

function originalWallAcceptsMaterial(blueprint, asset) {
  return blueprint.gateAssemblies ? wallMaterials.has(asset) :
    /^(?:builtin:(?:stone|wood)|biome130:\d{3}|pack[1-4]:\d{3})$/.test(asset);
}

function originalWallPlot(blueprint, plan) {
  const { x, y, z, width, height, depth } = blueprint.envelope;
  const dimensions = [width, height, depth];
  if (blueprint.id !== plan.canonicalId || !plan.ok || x !== 0 || y !== 0 || z !== 0 ||
      ![0, 1, 2, 3].includes(plan.turns) || !dimensions.every(value => Number.isSafeInteger(value) && value > 0))
    throw Error('Original wall requires its verified placement plan');
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
  const inEnvelope = cell => cell.length === 3 && cell.every((value, axis) =>
    Number.isSafeInteger(value) && value >= 0 && value < dimensions[axis]);
  const anchors = blueprint.openings.flatMap(opening => {
    const bearing = bearings.indexOf(opening.facing);
    if (bearing < 0 || !Number.isSafeInteger(opening.width) || opening.width <= 0)
      throw Error('Original wall opening has invalid geometry');
    const acrossX = bearing % 2 === 0;
    return Array.from({ length: opening.width }, (_, lane) => ({
      openingId: opening.id,
      at: at([opening.x + (acrossX ? lane : 0), opening.y, opening.z + (acrossX ? 0 : lane)]),
      facing: bearings[(bearing + plan.turns) % bearings.length],
    }));
  });
  if (plan.entrances.length !== anchors.length || anchors.some((anchor, index) => {
    const entrance = plan.entrances[index];
    return entrance.openingId !== anchor.openingId || entrance.facing !== anchor.facing ||
      entrance.road !== true || !anchor.at.every((value, axis) => value === entrance.at[axis]);
  })) throw Error('Original wall entrances differ from the plan');

  const doors = readOriginalWallDoors(blueprint);
  const staticPlacements = blueprint.modules.flatMap(({ cells }) => cells.map(([x, y, z, asset, ...extra]) => {
    const cell = [x, y, z];
    if (extra.length || !inEnvelope(cell) || !originalWallAcceptsMaterial(blueprint, asset))
      throw Error('Original wall cell needs a verified material and orientation: ' + asset);
    return { at: cell, asset };
  }));
  return { overlay: { staticPlacements, doors }, at, writePack5: false };
}

// R3 module cells use the Builder's default orientation and the existing material owners.
// The receiving catalog controls the source version and settlement admission.
function originalModulePlot(blueprint, plan) {
  const { x, y, z, width, height, depth } = blueprint.envelope;
  if (!matchesModuleProducer(plan, blueprint.id) || x !== 0 || y !== 0 || z !== 0 || plan.turns !== 0 ||
      ![width, height, depth].every(value => Number.isSafeInteger(value) && value > 0))
    throw Error('Original module placement requires the source pose');
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
  for (const entrance of plan.entrances) {
    if (!blueprint.openings.some(({ x, y, z, facing }) =>
      facing === entrance.facing && at([x, y, z]).every((value, axis) => value === entrance.at[axis])))
      throw Error('Original module entrance differs from its plan');
  }
  // The exact authored gatehouse gate reuses the native gate panels; every other module keeps no doors.
  return { overlay: { staticPlacements: originalModuleStaticPlacements(blueprint, plan.sourceVersion),
    doors: originalGatehouseDoors(blueprint, plan.sourceVersion) }, at };
}

// The original industry source leaves the Fired Brick course and yaw open.
// Bind the existing Pack 5 construction default only for these original versions.
const desertLumberyardBrickVersions = new Map([
  ['r3:lumberyard:desert:small:4', '759d0d1f8b98a1e8ab17923785accdafffd4971d2aad53e8b78850ca28a9be38'],
  ['r3:lumberyard:desert:medium:4', '5dc35cbe81887462046d770f04bb05e517427a40a3c7dc1a2a3dab662b38d24e'],
]);

const moduleWallTrim='pack5:079';
const wallBackingRoles=new Set(['wall','room-bulkhead','structural']);
const temperateSmallBarracksTrim=Object.freeze({
  canonicalId:'r3:barracks:temperate:small:1',
  sourceVersion:'678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813',
  anchors:new Set(['1,3,4','20,3,13','3,3,23','20,3,1']),
});
const approvedBarracksFinish=Object.freeze({orientation:'east',variant:'chalk-lime'});

function declaredModuleWallTrim(blueprint,sourceVersion){
  const index=new Map(),trim=[];
  for(const {role,cells} of blueprint.modules)for(const row of cells){
    const key=row.slice(0,3).join(),group=index.get(key)??[];
    group.push({role,row});index.set(key,group);
    if(row[3]===moduleWallTrim)trim.push({key,role,row});
  }
  const exact=blueprint.id===temperateSmallBarracksTrim.canonicalId&&
    sourceVersion===temperateSmallBarracksTrim.sourceVersion;
  if(exact&&(trim.length!==temperateSmallBarracksTrim.anchors.size||
    trim.some(({key,role,row})=>role!=='equipment-store'||row.length!==4||!temperateSmallBarracksTrim.anchors.has(key))))
    throw Error('Original module wall trim differs from the four reviewed Barracks anchors');
  const bindings=new Map();
  for(const {key,row:[x,y,z,asset,authored,...extra]} of trim){
    const at=[x,y,z],finish=exact?approvedBarracksFinish:authored;
    const refuse=()=>{throw Error('Original module wall trim needs a verified finish and full authored backing at '+key);};
    if(index.get(key)?.length!==1||extra.length||!bearings.includes(finish?.orientation)||
      !['chalk-lime','hand-troweled'].includes(finish?.variant)||
      Object.keys(finish).some(k=>!['orientation','variant'].includes(k)))refuse();
    const resolved=resolvePack5BlueprintPhysical({at,asset,...finish});
    const [back]=resolved.physical.requiredSupports;
    if(resolved.attachment!=='wall'||resolved.physical.requiredSupports.length!==1)refuse();
    const backing=index.get(back.join());
    if(backing?.length!==1||!wallBackingRoles.has(backing[0].role))refuse();
    const [,,,backingAsset,backingAuthored,...remainder]=backing[0].row;
    if(!/^pack1:\d{3}$/.test(backingAsset)||remainder.length||exact&&backingAsset!=='pack1:002')refuse();
    const shape=resolveHearthCell({asset:backingAsset,orientation:backingAuthored?.orientation,variant:backingAuthored?.variant});
    if(shape.collisionBoxes.length!==1||shape.collisionBoxes[0].join()!=='0,0,0,1,1,1')refuse();
    bindings.set(key,finish);
  }
  return bindings;
}

// Standalone authored yard walls, drying strips and fired brick use existing
// same-cell structural finishes. Never substitute for an explicit finish.
const yardSurfaces = new Map([
  ['pack5:079', { orientation: 'east', variant: 'chalk-lime-oak-backed' }],
  ['pack5:080', { orientation: 'north', variant: 'hearth-running-bond' }],
  ['pack5:081', { orientation: 'north', variant: 'moonwoven-glaze' }],
]);

const exactSourceFinishes=[["r3:mill:enchanted-forest:medium:4",["9dfcc42b60e6624d73b81f2d58fa5c1260408095d5142b2a403ad897bdc71c04"],{"interior-plaster fairy curtain":["pack5:079",22]}],["r3:lumberyard:mountain:medium:3",["aa77ab7376d10440cbc4790501f2995dc3ac2cad726de36555d62dd364041fa7"],{"fired brick timber-kiln breastwork":["pack5:080",12]}],["r3:lumberyard:mountain:medium:4",["f72c5142a12ea1acbd9ccba2eeed02f07d51d7526cb9fc045499905364302afb"],{"source finished stock reserve":["pack5:079",27]}],["r3:lumberyard:snow:medium:4",["d702fe766259150d19c5199963af1059193fdb89da72c9180e6566299b612135"],{"interior-glazed timber-service strip":["pack5:081",12]}],["r3:mill:desert:small:4",["bb01b1c6b6fc2dccbcca65ae3e5bc9a48c52d5d4bf309f7dd4d5715d26fabd30"],{"wall":["pack5:080",973],"interior-fired brick masonry screen":["pack5:080",8]}],["r3:mill:enchanted-forest:small:3",["09e9c8cdc3962f2e53afc251114c1942506d1386b1659ed404d1c65543c4d58f"],{"interior-spore-sealed plaster process baffle":["pack5:079",5]}]];
function lumberyardSurfaceBindings(blueprint, version) {
  const source=exactSourceFinishes.find(([id,versions])=>id===blueprint.id && versions.includes(version))
  if(source){
    const limits=new Map(Object.entries(source[2])),result=new Map()
    for(const {role,cells} of blueprint.modules)for(const [x,y,z,asset,...state] of cells){
      if(!asset.startsWith('pack5:'))continue
      const at=[x,y,z].join(),bound=limits.get(role)
      if(!bound||asset!==bound[0]||state.length||result.has(at)||!yardSurfaces.has(asset)||!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(z))throw Error('Unexpected source finish')
      limits.set(role,[asset,bound[1]-1])
      result.set(at,{asset,role,...yardSurfaces.get(asset),...(blueprint.id==='r3:mill:enchanted-forest:small:3'?{orientation:'west'}:{})})
    }
    if([...limits.values()].some(([,n])=>n!==0))throw Error('Incomplete source finish')
    return result
  }
  if (blueprint.type !== 'lumberyard') return null;
  const yard = villageLumberyards.find(y => y.canonicalId === blueprint.id && y.sourceVersion === version);
  const specs = yard?.surfaces;
  if (!specs) return null;
  if (saveFingerprint(JSON.stringify(blueprint)) !== yard.fingerprint) throw Error('Changed lumberyard original');
  const remaining = new Map(Object.entries(specs).map(([role, [, count]]) => [role, count]));
  const bindings = new Map();
  for (const {role, cells} of blueprint.modules) for (const [x, y, z, asset, ...state] of cells) {
    if (!asset.startsWith('pack5:')) continue;
    const key = [x, y, z].join();
    if (!remaining.get(role) || specs[role][0] !== asset || state.length || bindings.has(key) || !yardSurfaces.has(asset))
      throw Error('Unexpected original lumberyard surface');
    remaining.set(role, remaining.get(role) - 1);
    bindings.set(key, { asset, role, ...yardSurfaces.get(asset) });
  }
  // Only the slab directly beneath each authored drying tile is paired.
  // All walking cells retain their half-height surface.
  const floor = blueprint.modules.find(m => m.role === 'floor').cells;
  for (const [key, shape] of bindings) if (shape.asset === 'pack5:081') {
    const [x, y, z] = key.split(',').map(Number);
    if (y !== 2 || !floor.some(c => c.length === 4 && c[0] === x && c[1] === 1 && c[2] === z && c[3] === 'pack1:007'))
      throw Error('Missing authored slab under lumberyard tile');
    bindings.set([x, 1, z].join(), {asset: 'pack1:007', role: 'floor', orientation: 'north', variant: 'paired-stone-slab'});
  }
  if ([...remaining.values()].some(Boolean)) throw Error('Missing original lumberyard surface');
  return bindings;
}

export function originalModuleStaticPlacements(blueprint, sourceVersion) {
  const { width, height, depth } = blueprint.envelope;
  const yardBindings = lumberyardSurfaceBindings(blueprint, sourceVersion);
  const watchtowerSurfaces=reviewedVariant2WatchtowerSurfaceBindings(blueprint,sourceVersion);
  const barracksSurfaces=smallBarracksSurfaces(blueprint,sourceVersion)??desertGatehouseBrickBindings(blueprint,sourceVersion)??desertSmall2GatehouseBrickBindings(blueprint,sourceVersion);
  const trimBindings=!yardBindings&&!barracksSurfaces&&!watchtowerSurfaces&&blueprint.modules.some(({cells})=>cells.some(row=>row[3]===moduleWallTrim))?
    declaredModuleWallTrim(blueprint,sourceVersion):null;
  const brickVersion = desertLumberyardBrickVersions.get(blueprint.id);
  const receivesBrick = ((brickVersion !== undefined && brickVersion === sourceVersion) ||
    (blueprint.id==='r3:lumberyard:desert:medium:4' && sourceVersion==='5efb21eb80d02d565a81591f9c0a35791c7251b7d412e8ed73b1caf91b06427d' && blueprint.localBearings?.source===brickVersion)) ||
    (blueprint.id==='r3:lumberyard:desert:small:4' && sourceVersion==='46b48655f9e1480b5d78e92e755f3af7fc55d5da557a370a53a9a02280f3dfc6' && blueprint.localBearings?.source===brickVersion);
  const quarry = blueprint.id === 'r3:mill:mountain:small:4' && practicalFit.candidate({canonicalId:blueprint.id,sourceVersion});
  const screen = quarry && quarry.sourceVersion === "eabe8e320d515a917aa47dbd732c85ae53526f5a347abf63ffd5d126c685f93c" && quarry.previous === "0a02b5a969e575616188388f52e21c63939e3af9770e21e6376146e28cfa9ca6" && quarry.profile.quarryScreen;
  if(screen && (JSON.stringify(blueprint.localBearings) !== JSON.stringify(quarry.profile) || JSON.stringify(blueprint.modules.find(m=>m.role==='interior-quarry fired brick screen')?.cells)!==JSON.stringify(screen.cells.map(at=>[...at,PACK5_FIRED_BRICK]))))throw Error('Changed exact quarry brick screen');
  const staticPlacements = blueprint.modules.flatMap(({ role, cells }) => cells.map(([x, y, z, asset, authored, ...extra]) => {
    const cell = [x, y, z];
    const yard = yardBindings?.get(cell.join());
    if (yard) {
      if (yard.asset !== asset || yard.role !== role || !cell.every(Number.isSafeInteger) ||
          x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth)
        throw Error('Lumberyard surface outside its authored slot');
      return { at: cell, ...yard };
    }
    const trim=barracksSurfaces?.get(cell.join());
    if(trim){
      if((trim.originalAsset ?? trim.asset)!==asset||trim.role!==role||authored!==undefined||extra.length||![x,y,z].every(Number.isSafeInteger)||
        x<0||x>=width||y<0||y>=height||z<0||z>=depth)throw Error('Barracks trim outside its authored slot');
      return {at:cell,...trim};
    }
    const watchtowerSurface=watchtowerSurfaces?.get(cell.join());if(watchtowerSurface){if(asset!==watchtowerSurface.asset||role!==watchtowerSurface.role||authored!==undefined||extra.length||![x,y,z].every(Number.isSafeInteger)||x<0||x>=width||y<0||y>=height||z<0||z>=depth)throw Error('Approved lookout surface outside its exact source slot');return {at:cell,...watchtowerSurface};}
    const brick = asset === PACK5_FIRED_BRICK && authored === undefined && ((receivesBrick && (role==='wall'||role==='source finished stock reserve')) || (screen && role==='interior-quarry fired brick screen'&&screen.cells.some(at=>at.join()===cell.join())));
    const anvil = blueprint.type === 'blacksmith' && asset === 'pack5:088' && blueprint.features?.some(feature =>
      feature.name === 'anvil' && feature.assetRef === asset && feature.position.every((value, axis) => value === cell[axis])) || blueprint.type==='blacksmith'&&asset==='pack5:088'&&inactiveSecondForgeAnvilAt(blueprint,sourceVersion,cell,authored);
    const registeredMaterial = /^(?:builtin:(?:stone|wood|dirt)|biome130:\d{3}|pack[1-4]:\d{3})$/.test(asset);
    const declaredAnvil = asset === 'pack5:088' && blueprint.type === 'armorer' && authored?.variant === 'blackiron-horn' &&
      blueprint.features?.some(feature => feature.assetRef === asset && feature.position.every((value, axis) => value === cell[axis]));
    if (authored && (!bearings.includes(authored.orientation) || Object.keys(authored.state ?? {}).length ||
        Object.keys(authored).some(key => !['orientation', 'state', 'variant'].includes(key))))
      throw Error('Original module contains a physical state that requires a receiving contract: ' + asset);
    if (extra.length || ![x, y, z].every(Number.isSafeInteger) ||
        x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth || !(registeredMaterial || anvil || declaredAnvil || brick || asset===moduleWallTrim&&trimBindings?.has(cell.join())))
      throw Error('Original module cell needs a verified material and orientation: ' + asset);
    if (brick) return { at: cell, asset, orientation: 'north', variant: 'hearth-running-bond', role };
    if(asset===moduleWallTrim)return {at:cell,asset,...trimBindings.get(cell.join())};
    const orientation = authored?.orientation, variant = authored?.variant ?? (anvil ? 'blackiron-horn' : undefined);
    return { at: cell, asset, orientation, variant };
  }));
  if (blueprint.type === 'armorer' && blueprint.variant === 1)
    return bindArmorerBearings(blueprint, sourceVersion, staticPlacements);
  if(blueprint.id==='r3:lumberyard:mountain:medium:3'&&sourceVersion==='aa77ab7376d10440cbc4790501f2995dc3ac2cad726de36555d62dd364041fa7'){
    const entries=new Map(staticPlacements.map(r=>[r.at.join(),r]))
    if(entries.size!==staticPlacements.length||blueprint.localBearings?.platform?.length!==25)throw Error('Platform count')
    for(const [j,k] of blueprint.localBearings.platform){
      const [x,y,z]=blueprint.modules[j].cells[k],at=[x,1,z],r=entries.get([x,y,z].join())
      if(y!==2||r?.asset!=='pack1:007'||r.variant!=='paired-stone-slab'||entries.get(at.join())?.asset!=='pack1:002'||entries.get([x,0,z].join())?.asset!=='builtin:stone')throw Error('Platform bearing')
      r.supportAt=at
    }
  }
  if(blueprint.id==='r3:mill:desert:medium:3'&&sourceVersion==='ea8eb1182e84a540a3f80ba61b800c9468cd52ec234bf871575f6fa1342894e2'){
    const entries=new Map(staticPlacements.map(r=>[r.at.join(),r]))
    if(entries.size!==staticPlacements.length||blueprint.localBearings?.platform?.length!==23)throw Error('Platform count')
    for(const [j,k] of blueprint.localBearings.platform){
      const [x,y,z]=blueprint.modules[j].cells[k],at=[x,1,z],r=entries.get([x,y,z].join())
      if(y!==2||r?.asset!=='pack1:007'||r.variant!=='paired-stone-slab'||entries.get(at.join())?.asset!=='pack1:002'||entries.get([x,0,z].join())?.asset!=='builtin:stone')throw Error('Platform bearing')
      r.supportAt=at
    }
  }
  const overlaySource=miningInsetPilots.find(p=>p.authoredFloorOverlayFingerprint&&p.sourceVersion===sourceVersion);
  if(overlaySource&&overlaySource.producerId!==blueprint.id)throw Error('Wrong exact authored mining floor overlay source');
  if(miningInsetPilots.some(p=>p.sourceVersion===sourceVersion&&p.producerId===blueprint.id))return bindInsetMasonPilot(blueprint,sourceVersion,staticPlacements);
  if (staticPlacements.some(p=>p.variant==='inset-stone-bearing-v1')&&!isAlternateMasonId(blueprint.id)) {const rows=staticPlacements.filter(p=>p.variant==='inset-stone-bearing-v1'),pairs=staticPlacements.filter(p=>p.variant==='paired-stone-slab');if(blueprint.id!=="r3a:blacksmith:mountain:large:2"||sourceVersion!=="453ca7011330de612675c02c00d99c3c8b071c00af9739f10fb287a3cb6e1fa4"||saveFingerprint(JSON.stringify(blueprint))!=="00592434"||JSON.stringify(rows.map(p=>p.at))!=="[[7,1,3],[7,1,26],[32,1,3]]"||JSON.stringify(pairs.map(p=>p.at))!=="[[0,1,0],[0,1,14],[6,1,3],[34,1,5],[35,1,5],[35,1,12],[35,1,26]]")throw Error('Unregistered inset masonry source');for(const row of [...rows,...pairs]){const at=[row.at[0],row.at[1]-1,row.at[2]];if(!staticPlacements.some(r=>r.asset==='pack1:002'&&r.at.join(',')===at.join(',')))throw Error('Missing exact fitted stone foundation');row.supportAt=at;}}
  if (isAlternateMasonId(blueprint.id)) return bindMasonBearings(blueprint, sourceVersion, staticPlacements);
  return originalBlacksmithHearthPlacements(blueprint, sourceVersion, staticPlacements);
}

/** Screen exact craft-module geometry with its existing per-section mesh limits. */
function createOriginalModuleBudgetScreen(catalog, { allowCompactPack1 = false,
  manual14Capacity = MANUAL14_MAX_CELLS } = {}) {
  const profiles = new Map();
  return Object.freeze({
    async preparePlot(entry, site) {
      if (!/^r3[ab]?:/.test(entry.canonicalId)) return;
      if (profiles.has(entry)) return profiles.get(entry)?.sourceRefusal;
      const blueprint = await catalog.loadBlueprint(entry.canonicalId, { settlement: site.classification, version: entry.sourceVersion });
      if (!blueprint) throw Error('Original module source is unavailable: ' + entry.canonicalId);
      if (!isOriginalModuleBlueprint(blueprint)) {
        profiles.set(entry, null);
        return;
      }
      if (blueprint.type === 'city-wall') {
        let pack3Cells = 0, unsupported = false;
        for (const { cells } of blueprint.modules) for (const [, , , asset, ...extra] of cells) {
          if (extra.length || !originalWallAcceptsMaterial(blueprint, asset)) unsupported = true;
          if (asset.startsWith('pack3:')) pack3Cells++;
        }
        const sourceRefusal = unsupported ? 'original-wall-material' :
          pack3Cells > PACK3_RUNTIME_LIMIT ? 'original-wall-pack3-capacity' : undefined;
        if (sourceRefusal) {
          profiles.set(entry, { sourceRefusal });
          return sourceRefusal;
        }
      }
      const cells = originalModuleStaticPlacements(blueprint, entry.sourceVersion).filter(({ asset }) => /^pack[14]:/.test(asset));
      if (cells.length > manual14Capacity) {
        profiles.set(entry, { overCapacity: true });
        return;
      }
      const { width, depth } = blueprint.envelope;
      const heights = [...new Set(cells.map(({ at }) => at[1]))];
      profiles.set(entry, { cells, heights, extents: { x: width, z: depth }, decisions: new Map() });
    },
    verifyPose(entry, plan) {
      const profile = profiles.get(entry);
      if (profile?.overCapacity || profile?.sourceRefusal) return false;
      if (!profile?.cells.length) return true;
      const [x, y, z] = plan.origin;
      if (profile.heights.some(height => !physicalCellY(y + height))) return false;
      const alignment = [x - CHUNK_SIZE * chunkCoord(x), y, z - CHUNK_SIZE * chunkCoord(z), plan.turns].join(',');
      if (profile.decisions.has(alignment)) return profile.decisions.get(alignment);
      let fits = true;
      try {
        const at = tradePlacementTransform(profile, plan);
        validateHearthManual14Budget(profile.cells, plan, at, allowCompactPack1);
      } catch (error) {
        if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
        fits = false;
      }
      if (profile.decisions.size < 1024) profile.decisions.set(alignment, fits);
      return fits;
    },
  });
}

export function createCityPlotBudgetScreen(catalog, buildHearthsDoorSuccessor, options) {
  const roof = createHearthRoofScreen(catalog, buildHearthsDoorSuccessor, options);
  const modules = createOriginalModuleBudgetScreen(catalog, options);
  const verifyPose = (entry, pose) => roof.verifyPose(entry, pose) && modules.verifyPose(entry, pose);
  return Object.freeze({
    async preparePlot(entry, site) {
      const [, sourceRefusal] = await Promise.all([roof.preparePlot(entry, site), modules.preparePlot(entry, site)]);
      return sourceRefusal && { sourceRefusal };
    },
    verifyPose,
    verifyPlot: (entry, { plan }) => verifyPose(entry, plan),
  });
}

export function mountSettlementConstruction(world, storage, { includePack3 = false, allowCompactPack1 = false,
  expandedManual14Store, preparedOriginal, pack3Bridge, rebuildManual14 } = {}) {
  if (pack3Bridge && pack3Bridge.runtime !== world.pack3Runtime) throw Error('Stored Pack 3 world authority differs');
  const pack3 = pack3Bridge ?? (includePack3 || storage.getItem(pack3OverlayKey(world.seed)) !== null ?
    createPack3LiveBridge(world, storage) : null);
  if (pack3?.blocked) throw Error('Stored Pack 3 construction is damaged');
  // Trade voxels can affect an upper section without packed fittings or furniture.
  const upperFittingOwners = new Set(), upperTradeOwners = new Set(), surfaceOwners = new Set();
  const roofOwners = new Set();
  function registerRoofPlacements(rows) {
    for (const { at: [x, y, z] } of rows) {
      const section = runtimeSectionForY(y);
      if (section !== null && section >= 0) roofOwners.add(runtimeMeshKey(chunkCoord(x), chunkCoord(z), section));
    }
  }
  function registerCompositionCell(owners, x, y, z) {
    const section = runtimeSectionForY(y);
    if (section > 0) owners.add(runtimeMeshKey(chunkCoord(x), chunkCoord(z), section));
    else if (section === 0) surfaceOwners.add(runtimeMeshKey(chunkCoord(x), chunkCoord(z), section));
  }
  const registerUpperTradeCell = (x, y, z) => registerCompositionCell(upperTradeOwners, x, y, z);
  const manualOptions = { allowCompactPack1, preparedOriginal, rebuild(cells) {
    for (const [x, y, z] of cells) registerCompositionCell(upperFittingOwners, x, y, z);
    rebuildManual14?.(cells);
  } };
  let initialManual14, mountManual14;
  if (expandedManual14Store) {
    try {
      initialManual14 = createManual14ExpandedBridge(world, expandedManual14Store, manualOptions);
    } catch (error) {
      if (!error.message.startsWith('Missing certified structural mount at ')) throw error;
      mountManual14 = projection => {
        let staged = projection;
        try {
          return createManual14ExpandedBridge(world, expandedManual14Store, { ...manualOptions,
            externalCell: at => staged?.occupied(at) === true, externalBacking: at => staged?.backing(at) === true });
        } finally { staged = null; }
      };
    }
    for (const name of expandedManual14Store.view.directory.keys()) {
      const [cx, cz, section] = name.split(',').map(Number);
      if (section > 0) upperFittingOwners.add(runtimeMeshKey(cx, cz, section));
      else if (section === 0) surfaceOwners.add(runtimeMeshKey(cx, cz, section));
    }
  } else {
    initialManual14 = createManual14SavedBridge(world, storage, manualOptions);
    mountManual14 = prepareManual14MasonryRecovery(world, storage, initialManual14, manualOptions);
    if (initialManual14.blocked && !mountManual14) throw Error('Stored Manual 1–4 construction is damaged');
  }
  world.manual14Layer = initialManual14?.layer ?? null;
  const upperFurnitureOwners = new Set();
  const stagedDirectory=preparedOriginal??expandedManual14Store?.view;
  if(stagedDirectory?.sources.some(s=>practicalFit.courtyardFloor(s)))
    practicalFit.stageCourtyard(world,stagedDirectory,courtyardStone('pack1:005',{orientation:0}));
  const pack5 = createPack5LiveAdapter(world, { storage, mountManual14, upperRebuild: (_next, affected) => {
    for (const key of affected) upperFurnitureOwners.add(key);
  } });
  const manual14 = pack5.restoredManual14 ?? initialManual14;
  world.manual14Layer = manual14.layer;
  world.manual14Collision = manual14.collision;
  world.pack5Layer = pack5.layer;
  world.pack5Collision = pack5.collision;
  if(expandedManual14Store&&!preparedOriginal&&expandedManual14Store.view.sources.some(sourceLocalCandidate))sourceLocalFixtureMount(world,expandedManual14Store.view);
  if (!expandedManual14Store) for (const name of manual14.layer.sectionKeys()) {
    const [cx, cz, section] = name.split(',').map(Number);
    if (section === 0) surfaceOwners.add(runtimeMeshKey(cx, cz, section));
  }
  function validateUpperFurnishings(ownedFinalLimit, nativeUpperGroup) {
    for(const at of [...practicalFit.worldCells(world,'local:'),...practicalFit.worldCells(world,'biome130:')])registerUpperTradeCell(...at);
    for(const source of manual14.snapshot().sources??[]){const p=practicalFit.candidate(source);if(!p?.roofHosts)continue;if(!practicalFit.source(source)||!pack3?.runtime)throw Error('Wrong practical forge physical roof owner');const roof=p.roofHosts.map(r=>{const at=r.at.map((v,i)=>v+source.origin[i]),actual=pack3.runtime.get(at);if(actual?.asset!==r.asset||actual.yaw!==r.yaw)throw Error('Missing exact practical forge roof '+at);return{at};});registerRoofPlacements(roof);}
    const measured = [];
    for (const key of new Set([...upperFurnitureOwners, ...upperFittingOwners, ...upperTradeOwners, ...surfaceOwners, ...roofOwners, ...(nativeUpperGroup?.keys??[])])) {
      const upper = key.startsWith('sky:');
      const [cx, cz, index] = (upper ? key.slice(4) : key).split(',').map(Number), section = upper ? index + 1 : 0;
      const indexedRoofCandidate = (roofOwners.has(key)||nativeUpperGroup?.keys.includes(key)) && pack3?.runtime.chunkNeedsIndex(cx, cz, section);
      try {
        if (!upper && !indexedRoofCandidate) {
          const rows = manual14.layer.entriesInSection(cx, cz, section);
          if (!rows.some(row => row.sourcePack === 1) || !rows.some(row => row.sourcePack === 4)) continue;
        }
        let original;
        const fittings = meshManual14Chunk(manual14.layer, cx, cz, section, { beforeUpperOpaque(count) {
          if ((expandedManual14Store || upperFurnitureOwners.has(key) || upperTradeOwners.has(key)) &&
              !pack3?.runtime.chunkNeedsIndex(cx, cz, section))
            original = prepareOwnedUpperSource(meshChunk(world, cx, cz, section), count,{allowExpandedCpuScratch:section>0});
        } });
        if (!upper && !indexedRoofCandidate && !fittings.indexedOpaque) continue;
        if (upper && !nativeUpperGroup?.keys.includes(key) && !indexedRoofCandidate && !expandedManual14Store && !fittings.packedOpaque && !fittings.indexedOpaque && !fittings.indexedTransparent &&
            !upperFurnitureOwners.has(key) && !upperTradeOwners.has(key)) continue;
        original ??= meshChunk(world, cx, cz, section);
        const furniture=upper?pack5.layer.upperSection(key):null;
        const { vertices, indices, roofInstances, indexedRoofSelectors, styledOpaque } = composeTerrainMesh(original, pack3?.runtime, fittings.opaque,
          furniture?.dense??null, cx, cz, section, fittings.packedOpaque, fittings.indexedOpaque, { reuseSurfaceSource: true, retainedTransparent: fittings.indexedTransparent ?? fittings.transparent });
        // The stock uploader also validates surface sections with a roof strip.
        if (!upper && !roofInstances) continue;
        const naturalWater = pack2WaterSectionVertices(world, cx, cz, section);
        const stockRoofUsesNaturalWater = indexedRoofCandidate && roofInstances && (fittings.packedOpaque || fittings.indexedOpaque);
        const water = stockRoofUsesNaturalWater ? naturalWater : fittings.indexedTransparent ?
          composeIndexedTransparentStream(naturalWater, fittings.indexedTransparent) : combineTerrainVertices(naturalWater, fittings.transparent);
        measured.push({ key, bytes: validateUpperSectionGeometry(vertices, water, indices, fittings.packedOpaque, roofInstances, indexedRoofSelectors, styledOpaque, ownedFinalLimit?.(key),key,furniture?.brickRoof) });
      } catch (error) {
        if (!(error instanceof UpperTerrainBudgetExceeded || error instanceof RangeError &&
            (error.message.includes('budget') || error.message === 'Indexed terrain section exceeds addressable vertices')))
          throw error;
        const refusal=new SettlementLayoutRefusal(error.message, key);
        if(error.renderBudget)refusal.renderBudget=error.renderBudget;
        if(error.indexBudget)refusal.indexBudget=error.indexBudget;
        if(error.stack)refusal.causeStack=error.stack;
        throw refusal;
      }
    }
    if(nativeUpperGroup){
      const result=nativeUpperGroup.evidence();
      if(!result?.complete)throw new SettlementLayoutRefusal('Incomplete authenticated upper section measurement');
      const phases=planNativeUpperStaging(result.sections);
      if(!phases)throw new SettlementLayoutRefusal('Authenticated upper section phases exceed stock staging or resident owner budget');
      nativeUpperGroup.recordPhases(phases);
    }
    upperFurnitureOwners.clear();
    upperFittingOwners.clear();
    upperTradeOwners.clear();
    surfaceOwners.clear();
    roofOwners.clear();
    return measured;
  }
  const manual14Capacity = expandedManual14Store ? (preparedOriginal?.count ?? MANUAL14_EXPANDED_MAX_ROWS) : MANUAL14_MAX_CELLS;
  return { manual14, manual14Capacity, pack5, pack3, registerUpperTradeCell, registerRoofPlacements, validateUpperFurnishings };
}

// Rotation and terrain elevation cannot change how many exact instances a seed owns.
/** Only registered, exact expanded merchant sources may bind the original
 * pristine six-bank hill proof across the privately introduced construction
 * fence. This is not an issuer: the caller still checks expanding/priorFence,
 * both empty Manual14 owners, and rederives the full source/terrain receipt. */
export async function authorizedExpandedMerchantPristineSource({site,plan,contract,manual14,blueprint,overlay}){
 if(site?.classification!=='village'||plan?.turns!==0||!contract||!blueprint||overlay||!Number.isSafeInteger(manual14)||manual14<=MANUAL14_MAX_CELLS||manual14>MANUAL14_EXPANDED_MAX_ROWS)return false;
 const row=generalStoreSources.find(s=>s.canonicalId===plan.canonicalId&&s.sourceVersion===plan.sourceVersion);
 if(!row||!supportsOrdinaryMerchantHillSource(site,row,plan.turns)||contract.canonicalId!==plan.canonicalId||contract.sourceVersion!==plan.sourceVersion||blueprint.id!==row.canonicalId)return false;
 const serialized=JSON.stringify(contract),sourceBytes=JSON.stringify(blueprint),authenticated=await prepareReviewedGeneralStore(blueprint,plan.sourceVersion);
 if(!authenticated||JSON.stringify(blueprint)!==sourceBytes||JSON.stringify(contract)!==serialized)return false;
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(serialized)))].map(v=>v.toString(16).padStart(2,'0')).join('');
 return digest===row.placementSha256&&JSON.stringify(contract)===serialized&&JSON.stringify(blueprint)===sourceBytes&&settlementOverlayAdditions([{blueprint}]).manual14===manual14;
}
/** No foreign/pre-existing construction owner is reinterpreted as pristine. */
export function pristineExpandedHillOwners({expanding,priorFence,liveManual14,candidateManual14}){
 return expanding===true&&priorFence===null&&liveManual14===0&&candidateManual14===0;
}
function settlementOverlayAdditions(positioned) {
  const added = { manual14: 0, pack3: 0, pack5: 0 };
  function count(asset) {
    if (asset.startsWith('pack1:') || asset.startsWith('pack4:')) added.manual14++;
    else if (asset.startsWith('pack3:')) added.pack3++;
    else if (asset.startsWith('pack5:')) added.pack5++;
  }
  for (const { overlay, blueprint } of positioned) {
    if (overlay) {
      for (const { asset } of overlay.staticPlacements) count(asset);
    } else {
      const overrides = tradeNativeMaterialOverrides(blueprint);
      for (const { x, y, z, material } of blueprint.voxels) {
        if (!overrides.size || !overrides.get([x, y, z].join(','))) count(material);
      }
    }
  }
  return added;
}

export function requireSettlementOverlayCapacity(layers, positioned) {
  requireOverlayCapacity(layers, settlementOverlayAdditions(positioned));
}

function requireOverlayCapacity(layers, added) {
  const limits = [
    ['Manual 1/4', layers.manual14.layer.size() + added.manual14, layers.manual14Capacity ?? MANUAL14_MAX_CELLS, 'cells'],
    ['Pack 3', (layers.pack3?.runtime.size() ?? 0) + added.pack3, PACK3_RUNTIME_LIMIT, 'cells'],
    ['Pack 5', layers.pack5.layer.count() + added.pack5, PACK5_BUILDER_MAX_INSTANCES, 'instances'],
  ];
  for (const [owner, used, limit, unit] of limits)
    if (used > limit) throw new SettlementLayoutRefusal(owner + ' seed overlay capacity: ' + used + ' ' + unit + ' exceed ' + limit);
}

/** Check all source cells before writing the existing detached placement draft. */
function planPreparedSettlementTerrain(world, site, candidates, protection) {
  const pending = new Map();
  let fillCount = 0, footprintCutCount = 0, preparedFoundationAir;
  function stage({ at, material }, action, permitted, checked) {
    const [x, , z] = at, key = worldKey(...at);
    if (!permitted || !inSettlementSiteRegion(site, x, z) || pending.has(key))
      throw new SettlementLayoutRefusal('Settlement terrain preparation extent changed');
    const observed = checked ?? inspectTerrainPreparationCell(world, at, action, protection);
    if (!observed.ok || observed.material !== material)
      throw new SettlementLayoutRefusal('Settlement terrain preparation source changed: ' + (observed.reason ?? 'material')+' '+JSON.stringify({at,action,material,actual:world.get(...at),saved:world.edits.get(key)}));
    pending.set(key, { at, material, value: action === 'cut' ? BLOCK.AIR : BLOCK.STONE });
  }
  for (const { plan, approaches, entranceCuts = [], footingFills = [], footprintCuts = [],
    footprintBounds, footprintSource, footprintVegetation = false, totalFoundationCells, footingBudget } of candidates) {
    fillCount += footingFills.length;
    footprintCutCount += footprintCuts.length;
    const preparationCells = footingFills.length + footprintCuts.length;
    if (entranceCuts.length > maxSettlementEntranceCuts || fillCount > maxSettlementFootingFills ||
        footprintCutCount > maxSettlementFootprintCuts ||
        preparationCells && (!Number.isSafeInteger(footingBudget) || totalFoundationCells > footingBudget ||
          totalFoundationCells !== plan.foundationCells + preparationCells))
      throw new SettlementLayoutRefusal('Settlement terrain preparation budget changed');
    if (footprintCuts.length && (!footprintSource || footprintSource.maxFoundationCells !== footingBudget ||
        !footprintCutsWithinPlan(plan, footprintSource, footprintBounds, footprintCuts, { vegetation: footprintVegetation })))
      throw new SettlementLayoutRefusal('Settlement footprint preparation extent or source changed');
    for (const cut of entranceCuts) stage(cut, 'cut', entranceCutWithinPlan(plan, approaches, cut.at));
    if (footprintVegetation) {
      if (site.biome !== 'mountain') throw new SettlementLayoutRefusal('Settlement vegetation source biome changed');
      for (let index = 0; index < footprintCuts.length; index += 2) {
        const expected = footprintCuts.slice(index, index + 2);
        const observed = inspectSettlementVegetation(world, expected[0].at, protection);
        if (!observed.ok)
          throw new SettlementLayoutRefusal('Settlement vegetation source changed: ' + observed.reason);
        for (const [member, cut] of expected.entries()) {
          stage(cut, 'cut', true, { ok: true, material: observed.cuts[member].material });
          (preparedFoundationAir ??= new Set()).add(worldKey(...cut.at));
        }
      }
    } else {
      for (const cut of footprintCuts) stage(cut, 'cut', true);
    }
    for (const fill of footingFills) {
      const [x, y, z] = fill.at;
      stage(fill, 'fill', plan.foundation.some(row => row.x === x && row.z === z && row.fromY - 1 === y));
    }
  }
  return {pending,preparedFoundationAir};
}
function commitPreparedSettlementTerrain(world, {pending,preparedFoundationAir}) {
  for (const {at,material} of pending.values()) if(world.get(...at)!==material)throw new SettlementLayoutRefusal('Settlement terrain preparation target changed after pristine proof');
  for (const {at,value} of pending.values()) if(!world.set(...at,value))throw new SettlementLayoutRefusal('Settlement terrain preparation write was refused');
  return preparedFoundationAir;
}
export function applyPreparedSettlementTerrain(world,site,candidates,protection) {
  return commitPreparedSettlementTerrain(world,planPreparedSettlementTerrain(world,site,candidates,protection));
}

// Tree, cave and hill preparation were reviewed for ordinary theaters. Only an exact registered self-service temple shares them.
const sharesTheaterTerrain=(blueprint,plan)=>blueprint?.category==='theater'||blueprint?.category==='temple'&&Boolean(villageTempleForPlot(plan));

export async function prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor, priorSave }) {
  const { site, trees, snowCityBearing, ordinaryTheaterCave, ordinaryTheaterHill, ordinaryInstitutionHill, ordinaryMerchantHill } = survey;
  const requireCurrent = () => {
    if (!survey.isCurrent()) throw Error('Source changed during settlement materialization');
  };
  requireCurrent();
  const positioned = [];
  const terrainCandidates = [];
  let hillside, hillsideHearth, institutionHillBlueprint;
  for (const { candidate } of survey.plots) {
    const planned = structuredClone(candidate);
    const { plan, approaches, approachFill } = planned;
    const blueprint = await catalog.loadBlueprint(plan.canonicalId, { settlement: site.classification, version: plan.sourceVersion });
    requireCurrent();
    if (!blueprint) throw Error('The original catalog did not admit ' + plan.canonicalId);
    if(requiresSunveilStaging(blueprint)&&!readPreparedSunveilStructuralFloor(blueprint,plan.sourceVersion)){
      if(site.classification!=='village'||site.biome!=='desert'||!await bindSunveilCatalogStructuralSource(blueprint,plan.sourceVersion,catalog.get?.(plan.canonicalId)))
        throw new SettlementLayoutRefusal('Unverified approved Sunveil structural-floor source');
      requireCurrent();
    }
    if(requiresAuthoredStageStairs(blueprint)){
      if(!await prepareAuthoredStageStairs(blueprint,plan.sourceVersion))throw new SettlementLayoutRefusal('Unverified authored stage stairs');
      requireCurrent();
    }
    const bank = bankSource(plan);
    if (bank) {
      if (site.classification !== (bank.size === 'large' ? 'town' : 'village') || site.biome !== bank.biome ||
          site.biome !== blueprint.biome || !await prepareBankDoors(blueprint, plan))
        throw new SettlementLayoutRefusal('Unverified original bank');
      requireCurrent();
    }
    if(generalStoreSources.some(s=>s.canonicalId===blueprint.id)){
      if(!await prepareReviewedGeneralStore(blueprint,plan.sourceVersion))throw new SettlementLayoutRefusal('Unreviewed general-store fixture source');
      requireCurrent();
    }
    if (blueprint.category === 'theater' && blueprint.voxels?.some(cell => cell.material === 'pack5:086' && !cell.physicalVariant)) {
      if (!await prepareReviewedInactiveTheaterFixtures(blueprint, plan.sourceVersion))
        throw new SettlementLayoutRefusal('Unreviewed inactive theater fixture source');
      requireCurrent();
    }
    if (planned.hillside) {
      if (hillside || !matchesHillsideSource(candidate, blueprint) ||
          survey.plots.some(row => row.candidate !== candidate && conflictsWithHillside(candidate, row.candidate)))
        throw new SettlementLayoutRefusal('Hillside receiver requires one exact unreserved original');
      hillside = candidate;
    }
    if (planned.footprintCuts?.length) {
      const entry = catalog.get?.(plan.canonicalId), contract = entry?.placement;
      if (entry?.sourceVersion !== plan.sourceVersion || !contract?.orientations.includes(plan.turns))
        throw new SettlementLayoutRefusal('Settlement footprint preparation requires the exact original placement contract');
      const [width, , depth] = contract.dimensions;
      planned.footprintSource = { width, depth, maxFoundationCells: contract.maxFoundationCells };
    }
    if (planned.entranceCuts?.length || planned.footingFills?.length || planned.footprintCuts?.length)
      terrainCandidates.push(planned);
    if(sourceLocalCandidate(plan)){const p=sourceLocalProfile(plan);if(!p.plan(plan)||site.classification!==p.site||site.biome!==p.biome||survey.plots.length!==1||priorSave||world.seed===167826651&&plan.origin?.join()==='6504,8,14118')throw Error('Source-local requires one pristine exact site, never historical');await p.bind(blueprint,catalog.get(plan.canonicalId)?.placement,plan);}
    const institution = isOriginalInstitutionBlueprint(blueprint);
    if(snowCityBearing){
      const shape=snowCityBearing.receipt?.shape;
      const expectedContract=catalog.get?.(plan.canonicalId)?.placement;
      const exactSource=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(blueprint)))),v=>v.toString(16).padStart(2,'0')).join('');
      const dims=institution?blueprint.bounds:isOriginalModuleBlueprint(blueprint)?
        [blueprint.envelope.width,blueprint.envelope.height,blueprint.envelope.depth]:snowCityBearing.hill&&(frostwardExactCityHillDimensions(blueprint,plan,exactSource)??fourWindsExactCityHillDimensions(blueprint,plan,exactSource));
      if(snowCityBearing.hill){
        const r=snowCityBearing.receipt, front=snowCityBearing.hill.front;
        const beforeBytes=snowCityBearing.before;
        const beforeHash=typeof beforeBytes==='string'&&Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(beforeBytes))),v=>v.toString(16).padStart(2,'0')).join('');
        if(r?.beforeSha256!==beforeHash||!Number.isSafeInteger(r?.padY)||r.padY+1!==plan.origin[1]||
           plan.entrances?.length!==1||front?.facing!==plan.entrances[0].facing||
           JSON.stringify(front?.at)!==JSON.stringify(plan.entrances[0].at)||
           JSON.stringify(r?.approach)!==JSON.stringify(candidate.approaches?.[0]?.map(([x,,z])=>[x,z])))
          throw new SettlementLayoutRefusal('Snow City hill does not match the exact source, before-image and routed threshold');
      }
      if(exactSource!==plan.sourceVersion||site.biome!=='snow'||site.classification!=='city'||priorSave||trees||survey.plots.length!==1||planned.hillside||
        !shape||!dims||blueprint.biome!=='snow'||!expectedContract||expectedContract.sourceVersion!==plan.sourceVersion||!expectedContract.orientations.includes(plan.turns)||
        JSON.stringify(shape.origin)!==JSON.stringify([plan.origin[0],plan.origin[2]])||
        JSON.stringify(shape.dimensions)!==JSON.stringify(plan.turns%2?[dims[2],dims[0]]:[dims[0],dims[2]])||shape.setbacks!==expectedContract.setbacks)
        throw new SettlementLayoutRefusal('Snow City bearing only supports the exact detached institution/module or reviewed Frostward/Four-Winds footprint');
    }
    if (blueprint.type === 'city-wall') {
      const plot = originalWallPlot(blueprint, plan);
      positioned.push({ plan, approach: approaches[0], approachFill, ...plot });
    } else if (isOriginalMountainMarket(plan.canonicalId)) {
      const plot = prepareOriginalMountainMarket(blueprint, plan);
      positioned.push({ plan, approach: approaches[0], approachFill, ...plot });
    } else if (isOriginalModuleBlueprint(blueprint)) {
      const plot = originalModulePlot(blueprint, plan);
      if (ordinaryInstitutionHill && ((blueprint.type === 'stonemason' && exactTownMasonHill(site, plan)) ||
        ['gatehouse','watchtower'].includes(blueprint.type)||blueprint.type==='blacksmith'&&registeredTownForgeHillPolicy(site,plan)||
        site.classification==='village'&&smallBarracksSource(plan.canonicalId,plan.sourceVersion,site.biome)||[...villageLumberyards,...materialWorkshops,...armorers,...smallForgeCandidates.filter(r=>r.classification==='village')].some(r=>r.classification===site.classification&&r.canonicalId===plan.canonicalId&&r.sourceVersion===plan.sourceVersion&&r.biome===site.biome))) institutionHillBlueprint=blueprint;
      positioned.push({ plan, approach: approaches[0], approachFill, ...plot });
    } else if (institution || Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable)) {
      const overlay = institution ? originalInstitutionPlacement(blueprint, plan.sourceVersion).overlay :
        buildHearthsDoorSuccessor(blueprint);
      const house = { plan, overlay, approach: approaches[0], approachFill, ...housePositions(overlay, plan) };
      if (ordinaryInstitutionHill && (institution || ['stable','inn','farm-barn','bathhouse'].includes(blueprint.category) ||
          blueprint.category === 'greenhouse' && (seedSortingFor(plan) ?? inventoryInspectionFor(plan))?.settlement === site.classification ||
          blueprint.category === 'tavern' && villagePublicanForPlot(plan)?.settlement === site.classification))
        institutionHillBlueprint = blueprint;
      if (planned.hillside) hillsideHearth = house;
      positioned.push(house);
    } else {
      const orient = tradePlacementTransform(blueprint, plan);
      // The hill proof itself binds the exact registered trade source and contract before any terrain is read.
      if (ordinaryInstitutionHill && (blueprint.category === 'butcher' || blueprint.category === 'bakery' ||
          blueprint.category === 'tailor' && site.classification === 'town' && registeredTownTailorSource(plan)?.biome===site.biome ||
          blueprint.category === 'pet-shop' && generalStoreSources.some(s => ((s.category==='pet-shop'&&(s.size==='medium'||s.key==='rimefin'||s.key==='fernmantle')) ||
            (isRegisteredTownPetShop(s) && site.classification === 'town')) &&
            s.canonicalId === plan.canonicalId && s.sourceVersion === plan.sourceVersion && s.frontWing === 'north') ||
          generalStoreSources.some(s=>isDesertManuscriptShop(s)&&s.canonicalId===blueprint.id&&s.sourceVersion===plan.sourceVersion) ||
          blueprint.category === 'bank' && (bankHillSource(plan) || site.biome === 'mountain' && bankSource(plan)))) institutionHillBlueprint = blueprint;
      positioned.push({ blueprint, plan, approaches, orient, candidate: planned });
    }
  }
  const deferredRoad = hillside && hillsideDeferredRoad(hillside);
  const mixedOwners = positioned.some(place => place.overlay && hearthUsesPack3(place));
  if (hillside && terrainCandidates.length)
    throw new SettlementLayoutRefusal('Hillside receiver needs its own terrain-preparation draft');
  if(['ordinary-forest-theater','ordinary-snow-theater'].includes(trees?.kind)||ordinaryTheaterCave){
    const {blueprint,plan,approaches}=positioned[0]??{}, contract=plan&&catalog.get?.(plan.canonicalId)?.placement;
    const edge=contract?.setbacks, basis=approaches?.[0]?.at(-1), direction=plan&&[[0,-1],[1,0],[0,1],[-1,0]][plan.turns];
    if(trees?.kind==='ordinary-forest-theater'&&site.biome!=='enchanted-forest'||trees?.kind==='ordinary-snow-theater'&&site.biome!=='snow'||site.classification!=='village'||!sharesTheaterTerrain(blueprint,plan)||
      contract?.sourceVersion!==plan?.sourceVersion||!Number.isInteger(edge)||edge<0||edge>8||!basis||!direction)
      throw new SettlementLayoutRefusal('Unverified ordinary theater terrain preparation');
    const lanes=new Set([...approaches.flat(),...Array.from({length:3},(_,i)=>[basis[0]+direction[0]*(i+1),0,basis[2]+direction[1]*(i+1)])].map(([x,,z])=>x+','+z));
    const {min,max}=plan.bounds;
    const inScope=at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger)&&
      (lanes.has(at[0]+','+at[2])||at[0]>=min[0]-edge&&at[0]<max[0]+edge&&at[2]>=min[2]-edge&&at[2]<max[2]+edge);
    if(['ordinary-forest-theater','ordinary-snow-theater'].includes(trees?.kind)&&(!Array.isArray(trees.contacts)||!trees.contacts.length||trees.contacts.some(at=>!inScope(at))))
      throw new SettlementLayoutRefusal('Unrelated Forest theater clearance');
    if(ordinaryTheaterCave&&(hillside||priorSave||positioned.length!==1||trees&&!['ordinary-forest-theater','ordinary-snow-theater'].includes(trees.kind)||snowCityBearing||
      typeof ordinaryTheaterCave.before!=='string'||!Array.isArray(ordinaryTheaterCave.fills)||!ordinaryTheaterCave.fills.length||
      ordinaryTheaterCave.fills.some(f=>!inScope(f?.at))))throw new SettlementLayoutRefusal('Unrelated theater cave preparation');
  }
  if(ordinaryTheaterHill&&(hillside||trees||ordinaryTheaterCave||snowCityBearing||priorSave||positioned.length!==1||
      !sharesTheaterTerrain(positioned[0].blueprint,positioned[0].plan)||!['enchanted-forest','mountain'].includes(site.biome)||site.classification!=='village'))
    throw new SettlementLayoutRefusal('Unrelated ordinary theater hill');
  if(trees?.kind==='ordinary-mountain-merchant'){
    const {blueprint,plan}=positioned[0]??{},contract=plan&&catalog.get?.(plan.canonicalId)?.placement;
    const source=generalStoreSources.find(s=>s.canonicalId===plan?.canonicalId&&s.sourceVersion===plan?.sourceVersion);
    if(blueprint?.category!=='general-store'||!source||!contract||!Array.isArray(trees.contacts)||!trees.contacts.length||
      trees.contacts.some(at=>!mountainMerchantContactInScope(site,source,contract,[plan.origin[0],plan.origin[2]],at)))
      throw new SettlementLayoutRefusal('Unrelated Mountain merchant clearance');
  }
  if (trees && (hillside || positioned.length !== 1 || priorSave))
    throw new SettlementLayoutRefusal('Grove removal requires its single detached site');
  if(ordinaryInstitutionHill&&(ordinaryTheaterHill||ordinaryTheaterCave||hillside||trees||snowCityBearing||priorSave||
    positioned.length!==1||!institutionHillBlueprint||!(supportsOrdinaryInstitutionHillSite(site,positioned[0].plan)||
      supportsRegisteredTownTailorHillPlacement(site,positioned[0].plan,catalog.get?.(positioned[0].plan.canonicalId)?.placement,institutionHillBlueprint,ordinaryInstitutionHill))||
    !supportsOrdinaryInstitutionHillBiome(site.biome)))
    throw new SettlementLayoutRefusal('Unrelated ordinary institution hill');
  if(ordinaryMerchantHill&&(ordinaryInstitutionHill||ordinaryTheaterHill||ordinaryTheaterCave||hillside||trees||snowCityBearing||priorSave||positioned.length!==1||!generalStoreSources.some(s=>s.canonicalId===positioned[0].plan.canonicalId&&s.sourceVersion===positioned[0].plan.sourceVersion&&supportsOrdinaryMerchantHillSource(site,s,positioned[0].plan.turns))))throw new SettlementLayoutRefusal('Unrelated ordinary merchant hill');
  const includePack3 = mixedOwners || Boolean((hillside || trees || snowCityBearing || ordinaryTheaterCave || ordinaryTheaterHill || ordinaryInstitutionHill || ordinaryMerchantHill) && world.pack3Runtime) || positioned.some(place => place.blueprint?.voxels.some(cell => cell.material.startsWith('pack3:'))) ||
    Boolean(priorSave && Object.hasOwn(priorSave, 'pack3'));
  const additions = settlementOverlayAdditions(positioned);
  const allowCompactPack1 = world.manual14Layer?.allowCompactPack1 === true;
  const { seed, generationProfile: { generator } } = world.base;
  const detachedDrafts = new WeakMap();
  // Only stage() passes its exact original six banks. Throwing here or
  // anywhere in mounting, saving or paving discards the private draft.
  function removeGrove(candidateWorld, cells, treeBefore, foundation, preparedAir, cleared) {
    const detachedBefore = detachedDrafts.get(candidateWorld);
    if (!detachedBefore || JSON.stringify(detachedBefore) !== treeBefore)
      throw new SettlementLayoutRefusal('Different grove before-image');
    const size = candidateWorld.edits.size;
    for (const [x,y,z,id] of cells) {
      const key = worldKey(x,y,z);
      if (candidateWorld.edits.has(key) || candidateWorld.get(x,y,z) !== id ||
          !candidateWorld.set(x,y,z,BLOCK.AIR) || candidateWorld.edits.get(key) !== BLOCK.AIR ||
          candidateWorld.get(x,y,z) !== BLOCK.AIR)
        throw new SettlementLayoutRefusal('Grove removal refused');
      cleared.set(key, id);
      if (foundation.some(row => row.x === x && row.z === z && row.fromY <= y && row.toYExclusive > y))
        preparedAir.add(key);
    }
    if (candidateWorld.edits.size !== size + cells.length)
      throw new SettlementLayoutRefusal('Unexpected grove edits');
  }
  function place(candidateWorld, layers, storage) {
    requireCurrent();
    if (candidateWorld === world || candidateWorld.seed !== seed || candidateWorld.base.generationProfile?.generator !== generator)
      throw Error('Settlement materializer requires a matching draft world');
    requireOverlayCapacity(layers, additions);
    let preparedFoundationAir;
    const cleared = new Map();
    if (hillside) {
      if (!matchesHillsideGroveScope(hillside,site,detachedDrafts.has(candidateWorld) &&
          positioned.length === 1 && !priorSave))
        throw new SettlementLayoutRefusal('Grove removal requires its single detached site');
      const prepared = applyHillsideReceiver(hillside, candidateWorld, storage);
      if (!prepared.ok) throw new SettlementLayoutRefusal('Hillside terrain preparation refused: ' + prepared.reason);
      preparedFoundationAir = prepared.preparedAir;
      if(prepared.cave){
        const before=detachedDrafts.get(candidateWorld);
        if(!before||JSON.stringify(before)!==prepared.caveBefore)throw new SettlementLayoutRefusal("Different cave bearing before-image");
        const cells=prepared.cave.columns.flatMap(row=>row.cells),size=candidateWorld.edits.size;
        for(const [x,y,z,source,fill] of cells){
          const key=worldKey(x,y,z);
          if(source!==BLOCK.AIR||fill!==BLOCK.STONE||candidateWorld.edits.has(key)||candidateWorld.get(x,y,z)!==source||
             !candidateWorld.set(x,y,z,fill)||candidateWorld.get(x,y,z)!==fill||candidateWorld.edits.get(key)!==fill)
            throw new SettlementLayoutRefusal("Cave bearing write refused");
        }
        if(candidateWorld.edits.size!==size+cells.length)throw new SettlementLayoutRefusal("Unexpected cave bearing edits");
      }
      if (prepared.grove) {
        removeGrove(candidateWorld, prepared.grove.cells, prepared.treeBefore, hillside.plan.foundation, preparedFoundationAir, cleared);
      }
    } else {
      if(snowCityBearing){
        const before=detachedDrafts.get(candidateWorld);
        const receipt=before&&JSON.stringify(before)===snowCityBearing.before&&verifySnowCityServiceBearing(candidateWorld,site,snowCityBearing.receipt,snowCityBearing.hill);
        if(!receipt)throw new SettlementLayoutRefusal('Snow City bearing source changed');
        preparedFoundationAir=new Set();
        removeGrove(candidateWorld,receipt.cells,snowCityBearing.before,positioned[0].plan.foundation,preparedFoundationAir,cleared);
        for(const [x,y,z,source,fill] of [...receipt.fillCells,...(receipt.hillCells??[])]){
          const key=worldKey(x,y,z);
          if(source!==BLOCK.AIR||![BLOCK.STONE,272,278].includes(fill)||candidateWorld.edits.has(key)&&!(cleared.has(key)&&candidateWorld.edits.get(key)===BLOCK.AIR)||candidateWorld.get(x,y,z)!==source||
            !candidateWorld.set(x,y,z,fill)||candidateWorld.get(x,y,z)!==fill)
            throw new SettlementLayoutRefusal('Snow City bearing write refused');
        }
      }
      const pristineTerrainPreparation=ordinaryInstitutionHill&&terrainCandidates.length?planPreparedSettlementTerrain(candidateWorld,site,terrainCandidates,layers.pack3===null?{knownEmptyOwners:['pack3']}:undefined):null;
      if(ordinaryTheaterHill||ordinaryInstitutionHill||ordinaryMerchantHill){
        const bank=detachedDrafts.get(candidateWorld), plan=positioned[0].plan;
        const replay=ordinaryMerchantHill?rederiveOrdinaryMerchantHill:ordinaryInstitutionHill?rederiveOrdinaryInstitutionHill:rederiveOrdinaryTheaterHill;
        const bound=bank&&replay(ordinaryMerchantHill??ordinaryInstitutionHill??ordinaryTheaterHill,candidateWorld,{before:JSON.stringify(bank),site,blueprint:ordinaryMerchantHill?positioned[0].blueprint:institutionHillBlueprint,
          pose:{origin:plan.origin,turns:plan.turns},contract:catalog.get?.(plan.canonicalId)?.placement});
        if(!bound)throw new SettlementLayoutRefusal('Ordinary theater hill source changed');
        removeGrove(candidateWorld,[...bound.trees.cells,...(bound.cuts??[])].map(({at,material})=>[...at,material]),JSON.stringify(bank),[],new Set(),cleared);
        for(const {at,state} of bound.brush.edits){
          if(candidateWorld.get(...at)!==BLOCK.AIR||!candidateWorld.set(...at,state.id)||candidateWorld.get(...at)!==state.id||
             candidateWorld.edits.get(worldKey(...at))!==state.id)throw new SettlementLayoutRefusal('Ordinary theater hill write refused');
        }
      }
      // Prove the same whole trees again on the untouched draft, before any preparation changes a neighbor.
      const autoSnow=trees?.kind === 'ordinary-snow-theater';
      const autoForest=trees?.kind === 'ordinary-forest-theater';
      const autoMountainMerchant=trees?.kind==='ordinary-mountain-merchant';
      const autoNatural=autoForest||autoSnow||autoMountainMerchant;
      const plan=autoSnow?planSnowTreeClearance(candidateWorld,site,{probes:trees.contacts,reservedAt:trees.reservedAt}):(autoForest||autoMountainMerchant)&&planGeneratedTreeClearance(candidateWorld,{probes:trees.contacts,reservedAt:trees.reservedAt,biome:autoMountainMerchant?'mountain':'enchanted-forest'});
      const proof=autoNatural ? {...plan,record:plan.ok && {...(autoSnow?{groups:plan.groups}:{trees:plan.trees}),cells:plan.cells.map(({at,material})=>[...at,material])}} :
        trees && (trees.contacts.length === 1 ? inspectTemperateGrove(candidateWorld, site, trees.contacts[0], trees.reservedAt) :
          inspectTemperateGroveBatch(candidateWorld, site, trees.contacts, trees.reservedAt));
      if (trees && (!proof.ok || JSON.stringify(proof.record) !== trees.record))
        throw new SettlementLayoutRefusal('Grove removal source changed: ' + (proof.reason ?? 'record'));
      let cave;
      if(ordinaryTheaterCave){
        const before=detachedDrafts.get(candidateWorld);
        if(!before||JSON.stringify(before)!==ordinaryTheaterCave.before)
          throw new SettlementLayoutRefusal('Different theater cave before-image');
        const view=autoNatural?generatedTreeClearanceView(candidateWorld,plan.cells):candidateWorld;
        cave=rederivePrestigeBearingGaps(candidateWorld,site,ordinaryTheaterCave.fills,{reservedAt:ordinaryTheaterCave.reservedAt,view});
        if(!cave)throw new SettlementLayoutRefusal('Theater cave fill source changed');
      }
      if(autoNatural) removeGrove(candidateWorld,proof.record.cells,trees.before,[],new Set(),cleared);
      if(cave){
        const size=candidateWorld.edits.size;
        for(const {at,material,fill} of cave.fills){
          const key=worldKey(...at);
          if(candidateWorld.edits.has(key)||candidateWorld.get(...at)!==material||!candidateWorld.set(...at,fill)||
             candidateWorld.get(...at)!==fill||candidateWorld.edits.get(key)!==fill)
            throw new SettlementLayoutRefusal('Theater cave fill write refused');
        }
        if(candidateWorld.edits.size!==size+cave.fills.length)throw new SettlementLayoutRefusal('Unexpected theater cave edits');
      }
      const otherAir = pristineTerrainPreparation?commitPreparedSettlementTerrain(candidateWorld,pristineTerrainPreparation):applyPreparedSettlementTerrain(candidateWorld, site, terrainCandidates,
        layers.pack3 === null ? { knownEmptyOwners: ['pack3'] } : undefined);
      if(otherAir){preparedFoundationAir??=new Set();for(const key of otherAir)preparedFoundationAir.add(key);}
      if (trees && !autoNatural) removeGrove(candidateWorld, proof.record.cells, trees.before, [], new Set(), cleared);
    }
    if (mixedOwners) placeHouses(candidateWorld, layers, positioned.filter(plot => plot.overlay), preparedFoundationAir, cleared);
    const mounted = positioned.map(plot => {
      if (!plot.overlay) return { ...plot, ...placeVillageTrade(candidateWorld, layers, plot.blueprint, plot.candidate, plot.orient, cleared) };
      if (!mixedOwners) placeHouse(candidateWorld, layers, plot.overlay, plot.plan, plot.at, plot.approachFill,
        { writePack5: plot.writePack5, preparedFoundationAir, cleared });
      return plot;
    });
    if(positioned.some(({plan})=>sourceLocalCandidate(plan))&&!sourceLocalFixtureMount(candidateWorld,layers.manual14.snapshot()))throw Error('Archive518 exact source-backed fixture owner required');
    layers.validateUpperFurnishings(survey.ownedFinalLimit,survey.nativeUpperGroup);
    if (hillside && !verifyMountedHillsideReceiver(hillside, candidateWorld, hillsideHearth))
      throw new SettlementLayoutRefusal('Mounted hillside floor or approach is not walkable');
    return mounted;
  }

  function openSource(storage) {
    const { world: candidate, source } = openM2World(storage, planM2WorldChoice(String(seed)),
      { authoredTerrain: world.base.authoredTerrain });
    if (source !== 'primary' || candidate.base.generationProfile?.generator !== generator)
      throw Error('Settlement materializer could not reopen the source primary');
    return candidate;
  }
  function saveNative(storage, candidate, layers, includeReadback = false) {
    place(candidate, layers, storage);
    const saved = saveM2World(storage, candidate, { includeReadback });
    if (!saved.ok) throw Error('Settlement native save failed: ' + saved.reason);
    return saved.reopened;
  }

  // The cohort owner supplies a storage port for the already-verified slot.
  function writeNative(storage) {
    requireCurrent();
    if(positioned.some(({plan})=>sourceLocalCandidate(plan)))throw Error('Archive518 detached source-backed construction only');
    if (hillside || trees || snowCityBearing) throw new SettlementLayoutRefusal('Hillside receiver is detached-preview only');
    const candidate = openSource(storage);
    saveNative(storage, candidate, mountSettlementConstruction(candidate, storage, { includePack3, allowCompactPack1 }));
  }

  function stage(storage, takeReadback) {
    requireCurrent();
    if(positioned.some(({plan})=>sourceLocalCandidate(plan)))throw Error('Archive518 detached source-backed construction only');
    const owners = { allowCompactPack1, includePack3: includePack3 || Boolean(world.pack3Runtime?.size()) ||
      storage.getItem(pack3OverlayKey(seed)) !== null };
    const before = readVillagePlacementSave(storage, seed, owners);
    const pack2 = world.pack2Snapshot();
    if (before.base[0] !== JSON.stringify(world.save()) ||
        (before.pack2[0] === null ? pack2.cells.length !== 0 : before.pack2[0] !== JSON.stringify(pack2)))
      return { ok: false, state: 'unsaved-source' };
    const draft = draftVillagePlacementStorage(seed, before, world.base.authoredTerrain);
    const candidate = openSource(draft);
    const layers = mountSettlementConstruction(candidate, draft, owners);
    const sameLayer = (snapshot, current) => current ? JSON.stringify(snapshot) === JSON.stringify(current.snapshot()) :
      snapshot.entries.length === 0;
    if (!sameLayer(layers.manual14.snapshot(), world.manual14Layer) ||
        !sameLayer(layers.pack5.snapshot(), world.pack5Layer) ||
        (layers.pack3 && (world.pack3Runtime ? layers.pack3.runtime.serialize() !== world.pack3Runtime.serialize() :
          layers.pack3.runtime.size() !== 0)))
      return { ok: false, state: 'unsaved-source' };
    if (hillside || trees || snowCityBearing || ordinaryTheaterCave || ordinaryTheaterHill || ordinaryInstitutionHill || ordinaryMerchantHill) detachedDrafts.set(candidate, before);
    const reopened = saveNative(draft, candidate, layers, Boolean(takeReadback));
    requireCurrent();
    const scope = Object.freeze({ seed, generator, site: site.id });
    const staged = readVillagePlacementSave(draft, seed, owners);
    const record = encodeVillagePlacementStage({ ...scope, plans: positioned.map(plot => plot.plan), before, staged });
    let paving;
    if (deferredRoad) {
      const { route, cells, reservedAt, retainedLanding, composedHillJointRoad } = deferredRoad;
      const laying=retainedLanding?route.slice(0,-1):route;
      const prepare = { village: prepareVillageRoadPlacement, town: prepareTownRoadPlacement,
        city: prepareCityRoadPlacement }[site.classification];
      const bounds = hillside.plan.bounds;
      const rebuilt = prepare({ getWorld: () => candidate, storage: draft, site, plots: positioned.map(plot => plot.plan),
        routes: [laying], retainNaturalApproaches: true, verifyNavigation: true, retainPack3Owner: owners.includePack3, composedHillJointRoad,
        reserved(x, z) {
          const [, feet] = route.find(([px, , pz]) => px === x && pz === z);
          return reservedAt(x, feet - 1, z) !== false ||
            x >= bounds.min[0] && x < bounds.max[0] && z >= bounds.min[2] && z < bounds.max[2];
        } });
      if (!rebuilt.ok) throw new SettlementLayoutRefusal('Hillside deferred road refused: ' + rebuilt.state);
      const { stage: roadStage } = openVillagePlacementStage(rebuilt.record, scope);
      if (!roadStage || JSON.stringify(roadStage.road) !== JSON.stringify(cells) ||
          JSON.stringify(roadStage.before) !== JSON.stringify(staged))
        throw new SettlementLayoutRefusal('Hillside deferred paving differs from the exact plan');
      const pavedDraft = draftVillagePlacementStorage(seed, roadStage.staged, world.base.authoredTerrain);
      const paved = openSource(pavedDraft);
      const pavedLayers=mountSettlementConstruction(paved, pavedDraft, owners);
      // Independent native cold readback: rebuild every affected upper section
      // from all six persisted after-paving banks. A changed measured byte count
      // is refused by the same token before any proof is returned.
      if(survey.nativeUpperGroup){
        pavedLayers.validateUpperFurnishings(survey.ownedFinalLimit,survey.nativeUpperGroup);
        survey.nativeUpperGroup.recordColdReadback();
      }
      if(retainedLanding){
        const [x,feet,z]=retainedLanding, [rx,rf,rz]=route.at(-1);
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        if(![feet-2,feet-1,feet,feet+1].every(y=>world.get(x,y,z)===paved.get(x,y,z)&&
          same(world.getPack2State(x,y,z),paved.getPack2State(x,y,z)))||
          !same(world.getPack2State(rx,rf-1,rz),paved.getPack2State(rx,rf-1,rz))||
          !verifyPavedVillageConnections(paved,[route]).ok)
          throw new SettlementLayoutRefusal('Natural hill landing or retained road changed');
      }
      if (!verifyMountedHillsideReceiver(hillside, paved, hillsideHearth))
        throw new SettlementLayoutRefusal('Paved hillside floor or approach is not walkable');
      paving = rebuilt.record;
    }
    takeReadback?.({ storage: draft, reopened, allowCompactPack1 });
    return Object.freeze({ ok: true, record, scope, ...(paving && { paving }) });
  }

  // This draft owns only memory. The existing placement witness is the sole
  // live publisher of both the compatibility fence and all paired save owners.
  async function stageExpanded(storage, { resolveSource }, takeReadback) {
    requireCurrent();
    if (deferredRoad) throw new SettlementLayoutRefusal('Hillside deferred paving requires the ordinary construction owner');
    return stageExpandedDraft(storage,{resolveSource},takeReadback);
  }

  // This additional exact source-local method is available only for an issued stock
  // hillside candidate with a separately validated exact prestige token. The generic
  // stage() and stageExpanded() refusals remain unchanged.
  async function stageExactSourceLocalPrestigeForWorld(storage,{resolveManual14Source,token},takeReadback) {
    requireCurrent();
    const plan=positioned.length===1&&positioned[0].plan,profile=sourceLocalProfile(plan);
    if(!hillside||!deferredRoad||!plan||!profile||!sourceLocalCandidate(plan)||typeof resolveManual14Source!=='function')throw new SettlementLayoutRefusal('Exact source-local prestige receiver required');
    const sixBefore=readVillagePlacementSave(storage,seed,{includePack3:true,includeConstructionFence:false});
    const beforeSha256=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(sixBefore)))),v=>v.toString(16).padStart(2,'0')).join('');
    requireExactSourceLocalPrestigeToken(token,{candidate:hillside,plan,profile,scope:{seed,generator,site:site.id},road:deferredRoad,terrain:readHillsideTerrainPlan(hillside),beforeSha256});
    return stageExpandedDraft(storage,{resolveSource:resolveManual14Source,sourceLocalPrestigeToken:token},takeReadback);
  }

  async function stageExpandedDraft(storage, { resolveSource,sourceLocalPrestigeToken }, takeReadback) {
    requireCurrent();
    if(deferredRoad&&!sourceLocalPrestigeToken)throw new SettlementLayoutRefusal('Hillside deferred paving requires the ordinary construction owner');

    const owners = { allowCompactPack1, includeConstructionFence: true, includePack3:
      includePack3 || Boolean(world.pack3Runtime?.size()) || storage.getItem(pack3OverlayKey(seed)) !== null };
    const before = readVillagePlacementSave(storage, seed, owners), pack2 = world.pack2Snapshot();
    if (before.base[0] !== JSON.stringify(world.save()) ||
        (before.pack2[0] === null ? pack2.cells.length !== 0 : before.pack2[0] !== JSON.stringify(pack2)))
      return { ok: false, state: 'unsaved-source' };
    const draft = draftVillagePlacementStorage(seed, before), keys = manual14ExpandedKeys(seed);
    const durableScope = { seed, generator };
    const priorFence = before.constructionFence[0], expanding = !readManual14ConstructionFence(priorFence, durableScope);
    const storeHost = { ...durableScope, resolveSource, hasWriteAuthority: () => survey.isCurrent() };
    if (expanding) {
      const live = world.manual14Layer?.snapshot();
      if (before.manual14[0] !== (live?.entries?.length ? JSON.stringify(live) : null) &&
          before.manual14[0] !== JSON.stringify(live)) return { ok: false, state: 'unsaved-source' };
      const conversion = await prepareManual14Expansion(draft, { ...durableScope, legacyAuthoredTerrain: priorFence });
      for (const key of ['fence', 'previousGood', 'primary']) draft.setItem(keys[key], conversion.staged[key]);
    }
    let store = await openManual14ExpandedStore(draft, storeHost);
    if (store.state !== 'current') return { ok: false, state: 'unsaved-source' };
    if (!expanding && world.manual14Layer?.snapshot()?.raw !== store.view.raw)
      return { ok: false, state: 'unsaved-source' };
    const baseline = store.view, constructionFence = draft.getItem(keys.fence);
    const worldPort = () => openManual14ConstructionWorldStorage(draft, { ...durableScope, constructionFence,
      hasWriteAuthority: storeHost.hasWriteAuthority, manual14() {
        const { primary, previousGood } = store.currentImages();
        return [primary, previousGood];
      } });
    const port = worldPort(), candidate = openSource(port);
    let preparedOriginal;
    const plan = positioned.length === 1 && positioned[0].plan;
    const insetPlan=insetPilotSource(plan),local=sourceLocalProfile(plan);
    if(local&&!(local.plan(plan)&&additions.manual14===local.rows&&site.classification===local.site&&site.biome===local.biome&&expanding&&baseline.count===0&&typeof resolveSource==='function'))throw Error('Source-local requires pristine exact source-backed construction');
    if(insetPlan&&!(additions.manual14===insetPilotFor(plan).manualRows&&site.classification===(insetPilotFor(plan).classification??'town')&&site.biome===(insetPilotFor(plan).biome??'temperate')&&expanding&&baseline.count===0&&typeof resolveSource==='function'))throw Error('Inset masonry requires pristine exact source-backed construction');
    if (plan && ((additions.manual14 > MANUAL14_EXPANDED_MAX_ROWS && additions.manual14 === manual14OriginalCount(plan) &&
        site.classification === 'town' && site.biome === 'desert') || insetPlan || local) && expanding && baseline.count === 0 &&
        typeof resolveSource === 'function') {
      // Authenticate the recipe in the private store. The live physical checks
      // still run after the foundation, Pack 2 and roof have been placed.
      const { canonicalId, sourceVersion, origin, turns } = plan;
      const source = { canonicalId, sourceVersion, origin, turns, recipeSha256: local?local.recipe:sourceVersion, count: additions.manual14 };
      const { rows } = await resolveSource(source);
      source.rowsSha256 = await fingerprintManual14Rows(rows, source);
      preparedOriginal = await store.prepare({ sources: [source], pages: [] });
    }
    const layers = mountSettlementConstruction(candidate, port, { ...owners, expandedManual14Store: store, preparedOriginal });
    const pack5Snapshot = layers.pack5.snapshot();
    const pack5Exact = world.pack5Layer ? JSON.stringify(pack5Snapshot) === JSON.stringify(world.pack5Layer.snapshot()) :
      pack5Snapshot.entries.length === 0;
    if (!pack5Exact ||
        (layers.pack3 && (world.pack3Runtime ? layers.pack3.runtime.serialize() !== world.pack3Runtime.serialize() :
          layers.pack3.runtime.size() !== 0))) return { ok: false, state: 'unsaved-source' };
    // Exact native hill receipts authenticate the pristine ordinary bank before
    // the empty Manual14 owner is expanded. The full fenced before/staged
    // record remains authoritative for the subsequent save and recovery.
    // Expanded merchants still rederive the issuer against its original six
    // pristine banks; the full fenced receipt below remains authoritative.
    const expandedMerchantHill = ordinaryMerchantHill && await authorizedExpandedMerchantPristineSource({
      site, plan, contract: catalog.get?.(plan?.canonicalId)?.placement, manual14: additions.manual14, blueprint: positioned[0]?.blueprint, overlay: positioned[0]?.overlay
    });
    if(ordinaryInstitutionHill || expandedMerchantHill || sourceLocalPrestigeToken){
      if(!pristineExpandedHillOwners({expanding,priorFence,liveManual14:world.manual14Layer?.size(),candidateManual14:candidate.manual14Layer?.size()}))
        throw new SettlementLayoutRefusal('Ordinary institution hill requires a pristine expanded owner');
      const terrainBefore=readVillagePlacementSave(storage,seed,{...owners,includeConstructionFence:false});
      detachedDrafts.set(candidate,terrainBefore);
    }
    saveNative(port, candidate, layers);
    if (preparedOriginal && store.view !== preparedOriginal)
      throw Error('Original Manual 1/4 generation differs from the verified placement');
    if (store.view.revision !== baseline.revision) {
      // Several plots may use the owner in one detached draft. Publish one
      // exact revision and previous-good for the entire placement receipt.
      if (!preparedOriginal) {
        draft.setItem(keys.previousGood, baseline.raw);
        draft.setItem(keys.primary, baseline.prepareEdits(store.view.pages).raw);
      }
      store = await openManual14ExpandedStore(draft, storeHost);
      if (store.state !== 'current') throw Error('Expanded settlement draft could not reopen its final save');
    }
    requireCurrent();
    const scope = Object.freeze({ ...durableScope, site: site.id });
    const staged = readVillagePlacementSave(draft, seed, owners), scopedStorage = worldPort();
    const reopened = openM2World(scopedStorage, planM2WorldChoice(String(seed)), { authoredTerrain: world.base.authoredTerrain });
    const record = encodeVillagePlacementStage({ ...scope, plans: positioned.map(plot => plot.plan), before, staged });
    let paving;
    if(sourceLocalPrestigeToken){
      requireCurrent();
      const {route,cells,reservedAt,retainedLanding,composedHillJointRoad}=deferredRoad;
      if(composedHillJointRoad||site.classification!=='village'||reopened.source!=='primary')throw new SettlementLayoutRefusal('Exact source-local prestige road receiver mismatch');
      const laying=retainedLanding?route.slice(0,-1):route,bounds=hillside.plan.bounds;
      const reopenedWorld=reopened.world;
      mountSettlementConstruction(reopenedWorld,scopedStorage,{...owners,expandedManual14Store:store});
      const rebuilt=prepareVillageRoadPlacement({getWorld:()=>reopenedWorld,storage:draft,site,plots:positioned.map(plot=>plot.plan),routes:[laying],retainNaturalApproaches:true,verifyNavigation:true,retainPack3Owner:owners.includePack3,expandedManual14Store:store,
        reserved(x,z){const point=route.find(([px,,pz])=>px===x&&pz===z);if(!point)return true;const feet=point[1];return reservedAt(x,feet-1,z)!==false||x>=bounds.min[0]&&x<bounds.max[0]&&z>=bounds.min[2]&&z<bounds.max[2];}});
      if(!rebuilt.ok)throw new SettlementLayoutRefusal('Exact source-local prestige deferred road refused: '+rebuilt.state);
      const roadStage=openVillagePlacementStage(rebuilt.record,scope).stage;
      if(!roadStage||JSON.stringify(roadStage.road)!==JSON.stringify(cells)||JSON.stringify(roadStage.before)!==JSON.stringify(staged)||!consecutiveVillageRoadStages(record,rebuilt.record,scope))throw new SettlementLayoutRefusal('Exact source-local prestige deferred paving differs from the issued plan');
      const pavedDraft=draftVillagePlacementStorage(seed,roadStage.staged),pavedStore=await openManual14ExpandedStore(pavedDraft,{...durableScope,resolveSource,hasWriteAuthority:()=>false});
      if(pavedStore.state!=='current')throw new SettlementLayoutRefusal('Exact source-local prestige paved expanded owner cannot reopen');
      const pavedPort=openManual14ConstructionWorldStorage(pavedDraft,{...durableScope,constructionFence:roadStage.staged.constructionFence[0],manual14:roadStage.staged.manual14,hasWriteAuthority:()=>false}),paved=openSource(pavedPort);
      mountSettlementConstruction(paved,pavedPort,{...owners,expandedManual14Store:pavedStore});
      if(retainedLanding){const [x,feet,z]=retainedLanding,[rx,rf,rz]=route.at(-1),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);if(![feet-2,feet-1,feet,feet+1].every(y=>world.get(x,y,z)===paved.get(x,y,z)&&same(world.getPack2State(x,y,z),paved.getPack2State(x,y,z)))||!same(world.getPack2State(rx,rf-1,rz),paved.getPack2State(rx,rf-1,rz)))throw new SettlementLayoutRefusal('Exact source-local prestige retained landing changed');}
      if(!verifyPavedVillageConnections(paved,[route]).ok||!verifyMountedHillsideReceiver(hillside,paved,hillsideHearth))throw new SettlementLayoutRefusal('Exact source-local prestige paved floor, approach or road traversal refused');
      requireCurrent();
      paving=rebuilt.record;
    }
    takeReadback?.({ storage: draft, reopened, allowCompactPack1, expandedManual14Store: store });
    return Object.freeze({ ok: true, record, scope, ...(paving&&{paving}) });
  }

  function stageForWorld(storage, { manual14Expansion, resolveManual14Source }, takeReadback) {
    if (manual14Expansion) return stageExpanded(storage, manual14Expansion, takeReadback);
    if(positioned.some(({plan})=>sourceLocalCandidate(plan))){if(typeof resolveManual14Source!=='function')throw Error('Archive518 exact source resolver required');return stageExpanded(storage,{resolveSource:resolveManual14Source},takeReadback);}
    const manual14Cells = (world.manual14Layer?.size() ?? 0) + additions.manual14;
    if (manual14Cells > MANUAL14_MAX_CELLS && typeof resolveManual14Source === 'function')
      return stageExpanded(storage, { resolveSource: resolveManual14Source }, takeReadback);
    return stage(storage, takeReadback);
  }

  return Object.freeze({ includePack3, place, stage, stageExpanded, stageForWorld, stageExactSourceLocalPrestigeForWorld, writeNative });
}



