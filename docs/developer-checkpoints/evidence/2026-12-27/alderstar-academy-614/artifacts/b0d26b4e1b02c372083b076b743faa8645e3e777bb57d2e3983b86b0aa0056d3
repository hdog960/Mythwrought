import {hasBarracksPaving,smallBarracksIds} from './small-barracks-sources.mjs';
import {originalSnowTownGrainBarns} from './original-snow-hearth-workplaces.mjs';
import { originalStoneveinBath } from './original-stonevein-bath.mjs';
import { originalCragsteamBath } from './original-cragsteam-bath.mjs';
import { originalThimblebrookBath, originalWrenstepBath, originalWistermereBath } from './original-temperate-bathhouse.mjs';
import { mayHoldTemperateTownBath, openTemperateTownBaths } from './temperate-town-baths.mjs';
import { mayHoldRegionalTownBath, openRegionalTownBaths, withRegionalTownBaths } from './ordinary-town-baths.mjs';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { openBarnStockCommerce } from './barn-stock-commerce.mjs';
import { openOrdinaryVillageResidents } from './desert-village-residents.mjs';
import { openDesertVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalRegionalStableShelters } from './original-stable-shelters.mjs';
import { openPlacedIcetrailShelter, openRegionalAnimalShelter, openStandaloneStableShelter } from './icetrail-animal-shelter.mjs';
import { openCinnabarProduceMarket } from './original-cinnabar-produce.mjs';
import { hasOriginalBlacksmithHearth } from './original-blacksmith-hearth.mjs';
import { openDesertLumberyard } from './original-desert-lumberyard.mjs';
import { canOpenSandhemFromCatalog, openOriginalDesertShops, originalDesertShopWorkplaces, sandhemWorkplace } from './original-desert-shop-workplaces.mjs';
import { openOriginalMountainMarketStaff } from './original-mountain-market-workday.mjs';
import { admittedBriarhallTownPlot, briarhallCuringBarn, isExactBriarhallTownPlot, originalFiberBarns } from './original-fiber-barns.mjs';
import { isExactElderwillowPlot, ordinaryForestSettlementBaths, originalForestBathhouses } from './original-forest-bathhouses.mjs';
import { authorizesElderwillowTownService } from './elderwillow-town-capability.mjs';
import { admittedForestLumberyardPlot, forestLumberyardTrade, forestLumberyardWorkday, isExactForestLumberyardPlot,
  openForestLumberyardCommerce } from './original-forest-lumberyard.mjs';
import { inventoryInspectionFor } from './original-inventory-inspection.mjs';
import { seedSortingFor } from './original-seed-sorting.mjs';
import { originalRegionalGrainBarns, originalTownGrainBarns } from './original-grain-barns.mjs';
import {petShopSources} from './original-pet-shops.mjs';
import {regionalLivestockFeedBarns} from './rimecroft-feed-stock.mjs';
import {openSiteLivestockFeed} from './rimecroft-feed-live.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import {originalStonefallBath} from './original-stonefall-bath.mjs';
import { originalScreeledgeBath } from './original-screeledge-bath.mjs';
import { hasOriginalSunbarterMarket, openOriginalSunbarterMarketStaff } from './original-sunbarter-market.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { ochreshadePublicanSite, openReviewedOchreshadePublican } from './reviewed-ochreshade-publican.mjs';
import { openOrdinarySaffroncupPublican } from './ordinary-saffroncup-publican.mjs';
import { saffroncupOriginal } from './saffroncup-town-identity.mjs';
import { openReviewedOchreshadeShelter } from './reviewed-ochreshade-shelter.mjs';
import { openFrostfoldFrostmug } from './reviewed-frostfold-frostmug.mjs';
import { authorizeOrdinaryWhitehook, frostfoldWhitehookPaversIntact, includesWhitehookProvision,
  matchesFrostfoldWhitehookReceipts } from './reviewed-frostfold-whitehook.mjs';
import { openRedwashStockCommerce } from './redwash-stock-commerce.mjs';
import { isForestTownInnPlot, openForestTownLodging, openMountainTownLodging, isTemperateTownInnPlot, openTemperateTownLodging, isSnowTownInnPlot, openSnowTownLodging } from './regional-town-services.mjs';
import { combinedVillagePlacementScope, inspectCombinedVillagePlacement } from './service-placement.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionAt } from './site-discovery.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openOriginalDesertTemple, openOriginalTemperateVillageTemple, openVillageTemple, villageTempleForPlot } from './settlement-temple.mjs';
import { openSnowVillageWorkplaces } from './snow-village-workplaces.mjs';
import { hasOrdinarySunshale } from './sunshale-citizen.mjs';
import { openPlacedSunspireSchool, sunspireSchoolId } from './sunspire-school.mjs';
import { routeStockSettlementVenues } from './stock-settlement-commerce.mjs';
import { openReviewedTownServices } from './town-citizens.mjs';
import { openVillageLodging } from './village-lodging.mjs';
import { openPlacedWallGateActuator } from './wall-gate-actuator.mjs';

/** Ordinary Desert Village stock shelter policies use the same exact live pen reader as other Village biomes. The independently reviewed Town shelter remains separate. */
export function openOrdinaryDesertAnimalShelter({world,receipts,plots,isCurrent,classification}){
  if(classification==='village')return openRegionalAnimalShelter(world,plots,isCurrent);
  if(classification==='town')return openReviewedOchreshadeShelter(world,receipts,plots,isCurrent);
  return null;
}
export async function openDesertSettlementWorkplaces(ports, receipts) {
  const workplaces = await openDesertVillageWorkplaces(ports, receipts);
  const barns = workplaces.filter(workplace => workplace.occupation === 'barn-worker');
  const baths = workplaces.filter(workplace => workplace.occupation === 'bath-attendant');
  const reception = workplaces.find(workplace => workplace.occupation === 'innkeeper');
  const grains = await Promise.all(barns.map(barn => {
    const contract = originalDesertHearthWorkplaces.find(({ canonicalId }) => canonicalId === barn.canonicalId);
    return openBarnStockCommerce(ports, receipts, barn, contract ? {
      label: contract.building, catalogRevision: 'civ:' + contract.key + ':wares-v1',
      valuationRevision: 'adventure:ad5:' + contract.key + '-v1', stockPolicyRevision: contract.stockPolicyRevision,
    } : {
      label: 'Saltwind Threshing Store', catalogRevision: 'civ:saltwind:wares-v1', valuationRevision: 'adventure:ad5:saltwind-v1',
    });
  }));
  return { workplaces, barn: barns[0], reception, grains,
    readWarmRoom: () => ports.canTrade?.() === true ? baths.reduce((visit, bath) => visit ?? bath.observe(), null) ?? null : null };
}

export async function openOrdinaryCityWallGates(ports, location, catalog, storage) {
  const { scope, placementSha256, pavedStageSha256 } = location;
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (settlementClassForSite(scope.site) !== 'city' || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const placed = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true,
  });
  if (!placed.paving || placed.placementSha256 !== placementSha256 || placed.pavedStageSha256 !== pavedStageSha256 ||
      !isCurrent()) return null;
  const plots = readVillageCohortPlacements(placed.receipt.request.evidence, placed.receipt.outcome);
  return plots && openPlacedWallGateActuator({ world, storage, catalog, plots, isCurrent });
}

// Existing placement receipts authenticate the stage digest without retaining its road cells.
// Each reviewed entry binds that digest to the ordered cells decoded from the signed stage.
const standaloneTownShelterPaving = new Map([
  ['90eb4aa0860acc73de1561845f45e1d9dcb9c752a6544788329f36c53c8fade3', '4326163b8dbb6f615dbb1cb9912a902fee190d5aeac1f92b5c678d8ef549109c'],
]);

/** Read shelter alone. Never add this plot to discovery, population or commerce. */
export async function openUnstaffedTownShelter(ports, location) {
  const { scope, placementSha256, pavedStageSha256, roads } = location;
  const world = ports.getWorld();
  const current = () => ports.isCurrent() && ports.getWorld() === world;
  const roadDigest = standaloneTownShelterPaving.get(pavedStageSha256);
  if (!roadDigest || settlementClassForSite(scope.site) !== 'town' || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== scope.generator || !roads?.length || !current()) return null;
  const recordedRoad = JSON.stringify(roads);
  const { settlementStageDigest } = await import('./combined-settlement-region.mjs');
  if (await settlementStageDigest(recordedRoad) !== roadDigest || !current()) return null;
  const placed = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent: current, includePaving: true,
  });
  if (!current() || !placed.paving || placed.placementSha256 !== placementSha256 ||
      placed.pavedStageSha256 !== pavedStageSha256) return null;
  const plots = readVillageCohortPlacements(placed.receipt.request.evidence, placed.receipt.outcome);
  if (plots?.length !== 1 || !plots[0].canonicalId.startsWith('r1:stable:mountain:')) return null;
  const [x, , z] = plots[0].origin;
  const region = settlementRegionAt(x, z);
  if (!region || scope.site !== 'civ:surface-v1:' + [scope.seed, region.regionX, region.regionZ].join(':')) return null;
  const paving = JSON.parse(recordedRoad).map(cell => cell.split(',').map(Number));
  const paved = () => current() && paving.every(([x, y, z]) => world.get(x, y, z) === VILLAGE_ROAD_PAVING_ID);
  return openStandaloneStableShelter(world, plots[0], paved);
}

/**
 * Existing ordinary Forest Town only. Stock lumberyard, exact Elderwillow bath attendant, exact Town-admitted
 * Briarhall barn worker and exact Hawthorn innkeeper open independently through the shared owners.
 * Each role retains its own service: fiber stock, warm room, or lodging. A Town-admitted yard also sells its lumber.
 */
export async function openForestSettlementServices(ports, receipts, plots, classification,
  { workplaces = openVillageWorkplaces, residents = openOrdinaryVillageResidents, bathAuthorized = false,
    catalog = null, barnStock = openBarnStockCommerce, lumberStock = openForestLumberyardCommerce,
    lodging = openForestTownLodging } = {}) {
  const biome = 'enchanted-forest';
  if (!['town', 'city'].includes(classification) || !plots?.length ||
      plots.some(plot => plot.canonicalId.split(':')[2] !== biome)) return null;
  const hasBath = bathAuthorized === true && classification === 'town' && plots.some(isExactElderwillowPlot);
  const hasBarn = classification === 'town' && Boolean(admittedBriarhallTownPlot(plots, catalog));
  const hasInn = classification === 'town' && Boolean(catalog) && plots.some(isForestTownInnPlot);
  const yardWorkday = classification === 'town' && admittedForestLumberyardPlot(plots, catalog) ?
    forestLumberyardTrade : forestLumberyardWorkday;
  const [yards, baths, barns, inn] = await Promise.all([
    classification === 'town' ? workplaces(ports, receipts, { biome, contracts: [yardWorkday] }) : [],
    hasBath ? workplaces(ports, receipts, { biome, contracts: ordinaryForestSettlementBaths }) : [],
    hasBarn ? workplaces(ports, receipts, { biome, contracts: [briarhallCuringBarn] }) : [],
    hasInn ? lodging(ports, receipts, plots, catalog) : null,
  ]);
  const [yard] = yards;
  const bath = baths.find(workplace => workplace.occupation === 'bath-attendant');
  const barn = barns.find(workplace => workplace.occupation === 'barn-worker' && workplace.canonicalId === briarhallCuringBarn.canonicalId);
  if (!ports.isCurrent() || !yard && !bath && !barn && !inn) return null;
  const { key, building, stockPolicyRevision } = briarhallCuringBarn;
  const [townsfolk, fiber, lumber] = await Promise.all([
    classification === 'town' ? residents(ports, receipts, biome) : [],
    barn ? barnStock(ports, receipts, barn, { label: building, catalogRevision: 'civ:' + key + ':wares-v1',
      valuationRevision: 'adventure:ad5:' + key + '-v1', stockPolicyRevision }) : null,
    yard && yardWorkday === forestLumberyardTrade ? lumberStock(ports, receipts, yard) : null,
  ]);
  if (!ports.isCurrent()) return null;
  const venues = [fiber, lumber].filter(Boolean), trade = routeStockSettlementVenues(venues);
  const owner = { site: receipts.scope.site,
    citizens: [...townsfolk, ...yard ? [yard.citizen] : [], ...bath ? [bath.citizen] : [], ...barn ? [barn.citizen] : [], ...inn ? [inn.citizen] : []],
    isCurrent: ports.isCurrent, isTradeAvailable: trade.isTradeAvailable,
    ...(venues.length && { openCommerce: trade.openCommerce }),
    ...(bath && { readWarmRoom: () => ports.canTrade?.() === true ? bath.observe?.() ?? null : null }),
    ...(inn && { readLodgingOffer: inn.lodging.readOffer, readGuestRest: inn.lodging.readRest }) };
  // A staffed counter and its store are available only after the worker arrives.
  // Object spread snapshots accessors at construction, losing the future venue
  // label and host. Preserve live routing through the exact stock owner.
  if (venues.length) Object.defineProperties(owner, {
    commerce: { enumerable: true, get: () => trade.commerce },
    commerceLabel: { enumerable: true, get: () => trade.commerceLabel },
  });
  return Object.freeze(owner);
}

// Unstaffed registered Town shelters retain the actual stock receipt and catalog source.
// They introduce no worker, commerce or population and preserve any existing Town roles.
async function attachRegisteredTownStable(ports,scope,{catalog,readCatalog,roads},settlement){
  if(settlementClassForSite(scope?.site)!=='town'||!roads?.length)return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||world.base?.generationProfile?.generator!==scope.generator||!isCurrent())return settlement;
  const intake=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  if(!intake.paving||!isCurrent())return settlement;
  const plots=readVillageCohortPlacements(intake.receipt.request.evidence,intake.receipt.outcome)??[];
  const matches=plots.flatMap(plot=>{const policy=originalRegionalStableShelters.find(p=>p.settlement==='town'&&p.canonicalId===plot.canonicalId&&p.sourceVersion===plot.sourceVersion&&p.turns===plot.turns);return policy?[{plot,policy}]:[]});
  if(!matches.length)return settlement;
  const c=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const authorized=matches.filter(({plot})=>{const row=c?.get?.(plot.canonicalId);const [x,,z]=plot.origin,region=settlementRegionAt(x,z);return row?.sourceVersion===plot.sourceVersion&&row.settlements?.includes('town')&&region&&scope.site==='civ:surface-v1:'+ [scope.seed,region.regionX,region.regionZ].join(':');});
  const paved=()=>isCurrent()&&roads.every(cell=>typeof cell==='string'&&world.get(...cell.split(',').map(Number))===VILLAGE_ROAD_PAVING_ID);
  if(!authorized.length||!paved())return settlement;
  const readers=authorized.map(({plot,policy})=>openStandaloneStableShelter(world,plot,paved,policy)).filter(Boolean);
  if(!readers.length)return settlement;
  const previous=settlement?.readAnimalShelter,readAnimalShelter=(mob,query)=>previous?.(mob,query)??readers.reduce((v,read)=>v??read(mob,query),null);
  if(!settlement)return Object.freeze({site:scope.site,citizens:[],isCurrent,readAnimalShelter,isTradeAvailable:()=>false});
  return Object.freeze(Object.defineProperties({}, {...Object.getOwnPropertyDescriptors(settlement),readAnimalShelter:{enumerable:true,value:readAnimalShelter}}));
}
// Bind non-trading visits through the verified Town placement and paved roads.
// Keep independent services on the same site, including any other registered jobs.
async function attachAgriculturalVisits(ports, receipts, plots, catalog, digest, settlement, lookup) {
  const { scope } = receipts;
  const contracts = [];
  for (const plot of plots) {
    const role = lookup(plot);
    if (!role) continue;
    const { canonicalId, sourceVersion, settlement: classification } = role;
    const [, category, biome, size] = canonicalId.split(':');
    const [x,,z] = plot.origin, region = settlementRegionAt(x,z), row = catalog?.get?.(canonicalId);
    if (row?.canonicalId !== canonicalId || row.sourceVersion !== sourceVersion || row.category !== category ||
        row.biome !== biome || row.size !== size || !row.settlements?.includes(classification) ||
        !region || scope.site !== 'civ:surface-v1:' + [scope.seed,region.regionX,region.regionZ].join(':') ||
        !plots.every(p => p.canonicalId.split(':')[2] === biome) ||
        plots.filter(p => p.canonicalId === canonicalId).length !== 1 ||
        !row.placement || await digest(row.placement) !== role.placementContractSha256) continue;
    contracts.push(role);
  }
  if (!contracts.length || !ports.isCurrent()) return settlement;
  const workers = await openVillageWorkplaces(ports, receipts, { biome: contracts[0].canonicalId.split(':')[2], contracts });
  if (!workers.length || !ports.isCurrent()) return settlement;
  function visit(confirm = false) {
    if (!ports.isCurrent() || ports.canTrade?.() !== true) return null;
    for (const { citizen, observe } of workers) {
      const cycle = citizen.readCompletedCycles();
      if (!cycle || cycle <= (citizen.readHandoff()?.cycle ?? 0)) continue;
      const offer = observe(), record = citizen.readInspection?.();
      if (lookup === inventoryInspectionFor && record?.cycle !== cycle) continue;
      if (offer && (!confirm || citizen.confirmHandoff())) {
        return { ...offer, point: [...offer.point], cycle, ...(record && { record }) };
      }
    }
    return null;
  }
  const prior = settlement ?? { site: scope.site, isCurrent: ports.isCurrent, isTradeAvailable: () => false };
  return Object.freeze(Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(prior),
    citizens: { enumerable: true, value: Object.freeze([...(prior.citizens ?? []), ...workers.map(w => w.citizen)]) },
    ...(lookup === inventoryInspectionFor ? {
      readInspectionOffer: { enumerable: true, value: () => visit() },
      acknowledgeInspection: { enumerable: true, value: () => visit(true) },
      readInspectionRecord: { enumerable: true, value: () => workers.reduce((r,w) => r ?? w.citizen.readInspection(), null) },
      readInspectionVisit: { enumerable: true, value: () => workers.reduce((h,w) => h ?? w.citizen.readHandoff(), null) },
    } : {
      readSeedOffer: { enumerable: true, value: () => visit() },
      confirmSeedSorting: { enumerable: true, value: () => visit(true) },
      readSeedHandoff: { enumerable: true, value: () => workers.reduce((h, w) => h ?? w.citizen.readHandoff(), null) },
    }),
  }));
}

// Source-bound Town grain reception: retain other installed roles and real paving.
async function attachRegisteredTownGrain(ports,scope,{catalog,readCatalog,roads},settlement){
  if(settlementClassForSite(scope?.site)!=='town'||!roads?.length)return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world&&roads.every(cell=>typeof cell==='string'&&world.get(...cell.split(',').map(Number))===VILLAGE_ROAD_PAVING_ID);
  if(world?.seed!==scope.seed||world.base?.generationProfile?.generator!==scope.generator||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  if(!plots?.length)return settlement;
  const actual=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const digest=async value=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const receipts={scope,placement,paving,placementSha256,pavedStageSha256},activePorts={...ports,isCurrent};
  for (const lookup of [seedSortingFor, inventoryInspectionFor]) {
    if (plots.some(lookup)) settlement = await attachAgriculturalVisits(activePorts, receipts, plots, actual, digest, settlement, lookup);
  }
  const authorized=[];
  for(const policy of [...originalSnowTownGrainBarns, ...originalTownGrainBarns]){
    const plot=plots.find(p=>p.canonicalId===policy.canonicalId&&p.sourceVersion===policy.sourceVersion&&p.turns===policy.turns);
    if(!plot)continue;
    const row=actual?.get?.(plot.canonicalId),[x,,z]=plot.origin,region=settlementRegionAt(x,z);
    if(row?.sourceVersion===plot.sourceVersion&&row.biome===policy.canonicalId.split(':')[2]&&row.settlements?.includes('town')&&row.category==='farm-barn'&&row.placement&&await digest(row.placement)===policy.placementContractSha256&&region&&scope.site==='civ:surface-v1:'+ [scope.seed,region.regionX,region.regionZ].join(':'))authorized.push(policy);
  }
  if(!authorized.length||!isCurrent())return settlement;
  const biome = authorized[0].canonicalId.split(':')[2];
  const workplaces=await openVillageWorkplaces(activePorts,receipts,{biome,contracts:authorized});
  const live=(await Promise.all(workplaces.map(async barn=>{const policy=authorized.find(p=>p.canonicalId===barn.canonicalId);const venue=await openBarnStockCommerce(activePorts,receipts,barn,{label:policy.building,catalogRevision:'civ:'+policy.key+':wares-v1',valuationRevision:'adventure:ad5:'+policy.key+'-v1',stockPolicyRevision:policy.stockPolicyRevision});return venue?{barn,venue}:null;}))).filter(Boolean);
  if(!live.length||!isCurrent())return settlement;
  const trade=routeStockSettlementVenues([...(settlement?.isTradeAvailable&&settlement?.openCommerce?[settlement]:[]),...live.map(x=>x.venue)]);
  return Object.freeze(Object.defineProperties({}, {...(settlement?Object.getOwnPropertyDescriptors(settlement):{}),site:{enumerable:true,value:scope.site},isCurrent:{enumerable:true,value:isCurrent},citizens:{enumerable:true,value:Object.freeze([...(settlement?.citizens??[]),...live.map(x=>x.barn.citizen)])},observe:{enumerable:true,value:()=>settlement?.observe?.()??live.reduce((v,x)=>v??x.barn.observe?.(),null)},commerce:{enumerable:true,get:()=>trade.commerce},commerceLabel:{enumerable:true,get:()=>trade.commerceLabel},openCommerce:{enumerable:true,value:trade.openCommerce},isTradeAvailable:{enumerable:true,value:trade.isTradeAvailable}}));
}

/** Attach an actual generated settlement to the existing actor and trade owners. */
export async function openOrdinarySettlement(ports, scope, options = {}) {
  const settlement = await openOrdinarySettlementRoles(ports, scope, options);
  if (!['village','town'].includes(settlementClassForSite(scope?.site))) return settlement;
  const withHealer=await attachOrdinaryVillageHealer(ports,scope,options,settlement);
  const withInstitutions=await attachRegisteredLibraries(ports,scope,options,withHealer);
  const withStore=await attachVillageMerchant(ports,scope,options,withInstitutions,()=>import('./ordinary-reviewed-general-store.mjs')
    .then(m=>({owns:m.reviewedGeneralStoreSourceForPlot,open:m.openReviewedGeneralStore})),['village','town']);
  const withButcher=await attachVillageMerchant(ports,scope,options,withStore,()=>import('./ordinary-village-butcher.mjs')
    .then(m=>({owns:m.villageButcherForPlot,open:m.openVillageButcher})));
  const withBakery=await attachVillageMerchant(ports,scope,options,withButcher,()=>import('./ordinary-village-bakery.mjs')
    .then(m=>({owns:m.villageBakeryForPlot,open:m.openVillageBakery})));
  const withPublican=await attachVillageMerchant(ports,scope,options,withBakery,()=>import('./ordinary-village-publican.mjs')
    .then(m=>({owns:m.villagePublicanForPlot,open:m.openVillagePublican})),['village','town']);
  const withYard=await attachVillageMerchant(ports,scope,options,withPublican,()=>import('./ordinary-village-lumberyard.mjs')
    .then(m=>({owns:m.villageLumberyardForPlot,open:m.openVillageLumberyard})),['village','town']);
  let withWorkshops = withYard;
  for (const occupation of ['carpenter', 'mining-workshop']) {
    withWorkshops = await attachVillageMerchant(ports, scope, options, withWorkshops, async () => {
      const { materialWorkshopForPlot, openMaterialWorkshop } = await import('./ordinary-material-workshop.mjs');
      return {
        owns: plot => materialWorkshopForPlot(plot)?.occupation === occupation,
        open: (host, receipts, context) => openMaterialWorkshop(host, receipts, context, occupation),
      };
    }, ['village', 'town']);
  }
  const withMason=await attachVillageMerchant(ports,scope,options,withWorkshops,()=>import('./ordinary-stonemason.mjs')
    .then(m=>({owns:m.stonemasonForPlot,open:m.openStonemason})),['town']);
  const withArmorer=await attachVillageMerchant(ports,scope,options,withMason,()=>import('./ordinary-armorer.mjs')
    .then(m=>({owns:m.armorerForPlot,open:m.openArmorer})),['town']);
  const withForge=await attachSmallForge(ports,scope,options,withArmorer);
  const withLookout=await attachDesertWatchtowerLookout(ports,scope,options,withForge);
  const withGrain=await attachRegisteredTownGrain(ports,scope,options,withLookout);
  const withBaths=await attachRegisteredTownBaths(ports,scope,options,withGrain);
  const withStable=await attachRegisteredTownStable(ports,scope,options,withBaths);
  const withBarracks=await attachVillageBarracks(ports,scope,options,withStable).catch(()=>withStable);
  return attachVillageTemple(ports,scope,options,withBarracks);
}

// Optional guard on a verified, actually paved site. Preserve existing role getters.
async function attachVillageBarracks(ports,scope,{catalog,readCatalog,roads},settlement){
  if(settlement?.barracksGuard || settlementClassForSite(scope.site)!=='village' || !roads?.length)return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256}=await inspectCombinedVillagePlacement({
    indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  if(!plots?.some(p=>smallBarracksIds.includes(p.canonicalId)))return settlement;
  const paved=()=>isCurrent()&&hasBarracksPaving(world,roads);
  if(!paved())return settlement;
  const {openPlacedBarracksGuard}=await import('./original-barracks-guard.mjs');
  const actual=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const guard=await openPlacedBarracksGuard({...ports,isCurrent:paved,indexedDB:mountainV8DatabaseFactory(ports.indexedDB)},
    {scope,placement,placementSha256},plots,actual).catch(()=>null);
  if(!guard||!paved())return settlement;
  const previous=settlement??{site:scope.site,isCurrent,isTradeAvailable:()=>false};
  return Object.freeze(Object.defineProperties({}, {...Object.getOwnPropertyDescriptors(previous),
    citizens:{enumerable:true,value:Object.freeze([...(settlement?.citizens??[]),guard.citizen])},
    barracksGuard:{enumerable:true,value:guard}}));
}

// An exact registered temple adds its self-service altar to whatever the Village already opened. It adds no worker, and a refusal costs only the altar.
async function attachVillageTemple(ports,scope,{catalog,readCatalog},settlement){
  if(settlement?.temple||settlementClassForSite(scope?.site)!=='village')return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  if(!plots?.some(villageTempleForPlot))return settlement;
  const temple=await openVillageTemple({...ports,isCurrent},{scope,placement,paving,placementSha256,pavedStageSha256},
    catalog??await Promise.resolve().then(readCatalog).catch(()=>null)).catch(()=>null);
  if(!temple||!isCurrent())return settlement;
  const descriptors=settlement?Object.getOwnPropertyDescriptors(settlement):Object.getOwnPropertyDescriptors({site:scope.site,citizens:[],isCurrent,isTradeAvailable:()=>false});
  const observe=settlement?.observe;
  return Object.freeze(Object.defineProperties({}, {...descriptors,temple:{enumerable:true,value:temple},
    observe:{enumerable:true,value:()=>observe?.()??temple.read()}}));
}

// Source-bound Snow and Mountain Town bath attendants: exact rows, the shared Village owner, every other role kept.
async function attachRegisteredTownBaths(ports,scope,{catalog,readCatalog,roads},settlement){
  if(settlementClassForSite(scope?.site)!=='town'||!roads?.length)return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||world.base?.generationProfile?.generator!==scope.generator||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  const biome=plots?.[0]?.canonicalId.split(':')[2];
  if(!plots?.length||!mayHoldRegionalTownBath(plots,biome))return settlement;
  const actual=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  if(!isCurrent())return settlement;
  const activePorts={...ports,isCurrent};
  const baths=await openRegionalTownBaths(activePorts,{scope,placement,paving,placementSha256,pavedStageSha256},plots,actual,biome);
  return isCurrent()?withRegionalTownBaths(settlement,baths,{site:scope.site,isCurrent,canTrade:activePorts.canTrade}):settlement;
}

// An exact placed Desert or Snow Town watchtower adds its lookout to whatever the Town already opened; a refusal costs only the lookout.
async function attachDesertWatchtowerLookout(ports,scope,{catalog,readCatalog},settlement){
  if(settlementClassForSite(scope.site)!=='town')return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  const {openPlacedWatchtowerLookout,watchtowerLookoutIds}=await import('./original-watchtower-lookout.mjs');
  if(!plots?.some(plot=>watchtowerLookoutIds.includes(plot.canonicalId)))return settlement;
  const actualCatalog=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const lookout=await openPlacedWatchtowerLookout({...ports,isCurrent},{scope,placement,placementSha256},plots,actualCatalog).catch(()=>null);
  if(!lookout||!isCurrent())return settlement;
  const descriptors=settlement?Object.getOwnPropertyDescriptors(settlement):{site:{enumerable:true,value:scope.site},
    isCurrent:{enumerable:true,value:isCurrent},isTradeAvailable:{enumerable:true,value:()=>false}};
  return Object.freeze(Object.defineProperties({}, {...descriptors,
    citizens:{enumerable:true,value:Object.freeze([...settlement?.citizens??[],lookout.citizen])},
    readWatchtowerDuty:{enumerable:true,value:lookout.readDuty}}));
}

// Exact placed Village forge still works with other ordinary roles and their live venues.
async function attachSmallForge(ports,scope,{catalog,readCatalog,roads},settlement){
  const classification=settlementClassForSite(scope.site);
  if(!['village','town'].includes(classification))return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  const existing=(classification==='village'?['r3:blacksmith:temperate:small:1','r3:blacksmith:mountain:small:1','r3:blacksmith:mountain:medium:1']:['r3:blacksmith:snow:small:1']).find(id=>plots?.some(plot=>plot.canonicalId===id));
  const candidates=familyForgeCandidates.filter(row=>row.classification===classification&&plots?.some(plot=>plot.canonicalId===row.canonicalId&&plot.sourceVersion===row.sourceVersion));
  // The citizen has site-scoped identity. The pilot never attaches two smiths to the same site. Preserve the old receiver if present.
  const allSmiths=plots?.filter(plot=>plot.canonicalId.split(':')[1]==='blacksmith')??[];
  const wanted=existing??(candidates.length===1&&allSmiths.length===1?candidates[0].canonicalId:null);
  if(!wanted)return settlement;
  const {openPlacedRegisteredSmallForge:openForge}=await import('./original-blacksmith-workplace.mjs');
  const forge=await openForge({...ports,isCurrent},{scope,placement,paving,placementSha256,pavedStageSha256},{roads,catalog:catalog??await Promise.resolve().then(readCatalog).catch(()=>null)},wanted).catch(()=>null);
  if(!forge||!isCurrent())return settlement;
  const trade=routeStockSettlementVenues([...(settlement?.openCommerce?[settlement]:[]),forge.commerce]);
  const descriptors=settlement?Object.getOwnPropertyDescriptors(settlement):{},previous=settlement?.observe;
  return Object.freeze(Object.defineProperties({}, {...descriptors,site:{enumerable:true,value:scope.site},isCurrent:{enumerable:true,value:isCurrent},
    citizens:{enumerable:true,value:Object.freeze([...settlement?.citizens??[],forge.citizen])},
    blacksmith:{enumerable:true,value:forge},observe:{enumerable:true,value:()=>previous?.()??forge.observe()},
    commerce:{enumerable:true,get:()=>trade.commerce},commerceLabel:{enumerable:true,get:()=>trade.commerceLabel},
    openCommerce:{enumerable:true,value:trade.openCommerce},isTradeAvailable:{enumerable:true,value:trade.isTradeAvailable}}));
}

// An exact placed Village merchant adds its counter to whatever the Village already opened; a refusal costs only that counter.
async function attachVillageMerchant(ports,scope,{catalog,readCatalog,roads},settlement,load,classes=['village']){
  if(!classes.includes(settlementClassForSite(scope?.site)))return settlement;
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  if(!plots?.length)return settlement;
  const receiver=await load().catch(()=>null);
  if(!receiver||!isCurrent()||!plots.some(receiver.owns))return settlement;
  const actualCatalog=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const store=await receiver.open({...ports,isCurrent},{scope,placement,paving,placementSha256,pavedStageSha256},{roads,catalog:actualCatalog}).catch(()=>null);
  if(!store||!isCurrent())return settlement;
  const previous=settlement?.observe,trade=routeStockSettlementVenues([...(settlement?.isTradeAvailable&&settlement?.openCommerce?[settlement]:[]),store.venue]);
  const descriptors=settlement?Object.getOwnPropertyDescriptors(settlement):{};
  // A site owns one inventory and one recovery journal, even with multiple feed vendors.
  if(ports.enableRimecroftFeed===true&&!settlement?.rimecroftFeed&&
     petShopSources.some(s=>s.canonicalId===store.canonicalId&&s.sourceVersion===store.sourceVersion)){
    descriptors.rimecroftFeed={enumerable:true,value:Object.freeze({site:scope.site,
      bind:args=>openSiteLivestockFeed({...args,indexedDB:mountainV8DatabaseFactory(ports.indexedDB),
        scope:combinedVillagePlacementScope(scope),seed:scope.seed,site:scope.site,siteCurrent:isCurrent})})};
  }
  return Object.freeze(Object.defineProperties({}, {...descriptors,site:{enumerable:true,value:scope.site},isCurrent:{enumerable:true,value:isCurrent},
    citizens:{enumerable:true,value:Object.freeze([...(settlement?.citizens??[]),store.citizen])},observe:{enumerable:true,value:()=>previous?.()??store.observe()},
    commerce:{enumerable:true,get:()=>trade.commerce},commerceLabel:{enumerable:true,get:()=>trade.commerceLabel},
    openCommerce:{enumerable:true,value:trade.openCommerce},isTradeAvailable:{enumerable:true,value:trade.isTradeAvailable}}));
}
async function attachRegisteredLibraries(ports,scope,{catalog,readCatalog,roads},settlement){
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  if(world?.seed!==scope.seed||!isCurrent())return settlement;
  const {receipt:placement,paving,placementSha256,pavedStageSha256}=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  const plots=paving&&isCurrent()?readVillageCohortPlacements(placement.request.evidence,placement.outcome):null;
  if(!plots?.some(plot=>/^(?:r4:(?:library|schoolhouse|civic-hall|guildhall|embassy)|r2:bank):/.test(plot.canonicalId)))return settlement;
  const intake={scope,placement,paving,placementSha256,pavedStageSha256};
  const actualCatalog=catalog??await Promise.resolve().then(readCatalog).catch(()=>null);
  const libraries=plots.some(plot=>plot.canonicalId.startsWith('r4:library:'))?
    await import('./ordinary-registered-library.mjs').then(m=>m.openRegisteredLibraries({...ports,isCurrent},intake,{roads,catalog:actualCatalog})).catch(()=>[]):[];
  const schools=plots.some(plot=>plot.canonicalId.startsWith('r4:schoolhouse:'))?
    await import('./ordinary-registered-school.mjs').then(m=>m.openRegisteredSchools({...ports,isCurrent},intake,{roads,catalog:actualCatalog})).catch(()=>[]):[];
  const civic=plots.some(plot=>plot.canonicalId.startsWith('r4:civic-hall:'))&&['village','town'].includes(settlementClassForSite(scope.site))?
    await import('./original-civic-hall.mjs').then(m=>m.openPlacedVillageCivicHall({...ports,isCurrent},intake,{roads,catalog:actualCatalog})).catch(()=>null):null;
  const clerks = plots.some(plot => /^(?:r4:(?:guildhall|embassy)|r2:bank):/.test(plot.canonicalId)) ?
    await import('./ordinary-ledger-clerk.mjs').then(m => m.openLedgerClerks({ ...ports, isCurrent }, intake,
      { roads, catalog: actualCatalog })).catch(() => []) : [];
  if (!(libraries.length || schools.length || civic || clerks.length) || !isCurrent()) return settlement;
  const ledgerLessons = Object.freeze(clerks.map(role => role.lesson));
  const observe=()=>[...libraries,...schools,...ledgerLessons].reduce((visit,role)=>visit??role.observe(),null)??civic?.lesson.observe()??null;
  const citizens=[...clerks.map(role=>role.citizen),...libraries.map(role=>role.citizen),...schools.flatMap(role=>role.citizens),...(civic?[civic.citizen]:[])];
  if(!settlement)return Object.freeze({site:scope.site,citizens,isCurrent,observe,...(clerks.length && {ledgerLessons}),...(civic&&{civicLesson:civic.lesson}),isTradeAvailable:()=>false});
  const descriptors=Object.getOwnPropertyDescriptors(settlement),previous=settlement.observe;
  return Object.freeze(Object.defineProperties({}, {...descriptors,citizens:{enumerable:true,value:Object.freeze([...settlement.citizens??[],...citizens])},observe:{enumerable:true,value:()=>previous?.()??observe()},...(clerks.length && {ledgerLessons:{enumerable:true,value:ledgerLessons}}),...(civic&&{civicLesson:{enumerable:true,value:civic.lesson}})}));
}
// An exact registered healers-house adds its healer and ward to whatever the Village already opened.
// It never replaces a stock clinic, and a healer that cannot open never costs the Village its other roles.
async function attachOrdinaryVillageHealer(ports, scope, { catalog, readCatalog, roads }, settlement) {
  const world = ports.getWorld(), isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (settlement?.clinic || world?.seed !== scope.seed || !isCurrent()) return settlement;
  const { receipt: placement, paving, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true });
  const plots = paving && isCurrent() ? readVillageCohortPlacements(placement.request.evidence, placement.outcome) : null;
  const module = plots && await import('./ordinary-village-healer.mjs');
  if (!module?.includesOrdinaryVillageHealer(plots)) return settlement;
  const clinic = await module.openOrdinaryVillageHealer({ ...ports, isCurrent }, { scope, placement, paving, placementSha256, pavedStageSha256 },
    { roads, catalog: catalog ?? await Promise.resolve().then(readCatalog).catch(() => null) }).catch(() => null);
  if (!clinic || !isCurrent()) return settlement;
  if (!settlement) return Object.freeze({ site: scope.site, citizens: [clinic.citizen], isCurrent, clinic, observe: clinic.observe, isTradeAvailable: () => false });
  // Keep live commerce accessors: copy descriptors, never spread values.
  const descriptors = Object.getOwnPropertyDescriptors(settlement), observe = settlement.observe;
  return Object.freeze(Object.defineProperties({}, { ...descriptors,
    citizens: { enumerable: true, value: Object.freeze([...settlement.citizens ?? [], clinic.citizen]) },
    clinic: { enumerable: true, value: clinic },
    observe: { enumerable: true, value: () => observe?.() ?? clinic.observe() } }));
}

async function openOrdinarySettlementRoles(ports, scope, { catalog, readCatalog, reviewedPopulation, roads } = {}) {
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const { receipt: placement, paving, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true,
  });
  if (!paving || !isCurrent()) return null;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (!plots) return null;
  if (includesWhitehookProvision(plots)) {
    const authorized=matchesFrostfoldWhitehookReceipts({scope,placement,paving})?frostfoldWhitehookPaversIntact(world):await authorizeOrdinaryWhitehook(world,{scope,placement,paving,placementSha256,pavedStageSha256},plots,catalog??await Promise.resolve().then(readCatalog).catch(()=>null),roads);
    if(!authorized||!isCurrent())return null;
  }
  const biome = plots[0].canonicalId.split(':')[2];
  if (plots.some(plot => plot.canonicalId.split(':')[2] !== biome)) return null;
  const classification = settlementClassForSite(scope.site);
  const receipts = { scope, placement, paving, placementSha256, pavedStageSha256 };
  const activePorts = { ...ports, isCurrent };
  if(classification==='village'&&biome==='desert'&&plots.some(plot=>plot.canonicalId==='r2:temple:desert:small:01')){
    const {openApprovedSunveilSanctuary}=await import('./ordinary-sunveil-sanctuary.mjs');
    const sunveil=await openApprovedSunveilSanctuary(activePorts,receipts,plots,
      catalog??await Promise.resolve().then(readCatalog).catch(()=>null));
    if(sunveil)return Object.freeze({site:scope.site,citizens:[],isCurrent,temple:sunveil.temple,observe:sunveil.observe,isTradeAvailable:()=>false});
  }
  if(classification==='village'&&biome==='temperate'&&plots.some(plot=>plot.canonicalId==='r2:temple:temperate:small:01')){
    const {openApprovedHearthSanctuary}=await import('./ordinary-hearth-sanctuary.mjs');
    const hearth=await openApprovedHearthSanctuary(activePorts,receipts,plots,
      catalog??await Promise.resolve().then(readCatalog).catch(()=>null));
    if(hearth)return Object.freeze({site:scope.site,citizens:[],isCurrent,temple:hearth.temple,observe:hearth.observe,isTradeAvailable:()=>false});
  }

  if(classification==='town'&&biome==='temperate'){
    const [{includesOrdinaryAthenaeum,openOrdinaryAthenaeum},{includesOrdinaryGardenCourt,openOrdinaryGardenCourt}]=await Promise.all([
      import('./ordinary-athenaeum-librarian.mjs'),import('./ordinary-garden-court-healer.mjs')]);
    const hasLibrary=includesOrdinaryAthenaeum(plots),hasInfirmary=includesOrdinaryGardenCourt(plots),hasInn=plots.some(isTemperateTownInnPlot),mayBath=mayHoldTemperateTownBath(plots);
    if(!hasLibrary&&!hasInfirmary&&!hasInn&&!mayBath)return null;
    const source={roads,catalog:catalog??await Promise.resolve().then(readCatalog).catch(()=>null)};
    // Each role stands alone: an infirmary that cannot open never costs the Town its librarian.
    const [library,clinic,inn,baths]=await Promise.all([hasLibrary?openOrdinaryAthenaeum(activePorts,receipts,source):null,
      hasInfirmary?openOrdinaryGardenCourt(activePorts,receipts,source).catch(()=>null):null,hasInn?openTemperateTownLodging(activePorts,receipts,plots,source.catalog).catch(()=>null):null,
      mayBath?openTemperateTownBaths(activePorts,receipts,plots,source.catalog).catch(()=>[]):[]]);
    const roles=[library,clinic,...baths].filter(Boolean);
    return (roles.length||inn)&&isCurrent()?Object.freeze({site:scope.site,citizens:[...roles.map(role=>role.citizen),...inn?[inn.citizen]:[]],isCurrent,
      observe:()=>[library,clinic].filter(Boolean).reduce((visit,role)=>visit??role.observe(),null),...(baths.length&&{readWarmRoom:()=>activePorts.canTrade?.()===true?baths.reduce((visit,bath)=>visit??bath.observe(),null):null}),...(clinic&&{clinic}),...(inn&&{readLodgingOffer:inn.lodging.readOffer,readGuestRest:inn.lodging.readRest}),isTradeAvailable:()=>false}):null;
  }
  if (classification === 'village' && biome === 'temperate' && scope.site === 'civ:surface-v1:180:4:-2' &&
      scope.generator === 'mythwrought-world-ascension-v120' &&
      placementSha256 === '6fdd9381d181c61f8596097be85fb3a65c3b670efc47f927728df71b3f2d098f' &&
      pavedStageSha256 === '9ce7a6c5f66e8eef67a0df594ab0e92e38ca482ef25e6199287be3fd4c96198b') {
    const { openCombinedSeed180VillageVisits } = await import('./seed180-village-visits.mjs');
    const visits = await openCombinedSeed180VillageVisits(activePorts);
    return visits && Object.freeze({ ...visits, site: scope.site, citizens: [], isCurrent, isTradeAvailable: () => false });
  }
  if (classification === 'city' && biome === 'snow') {
    const { openCityServices, snowCityServices } = await import('./city-capability.mjs');
    const services = await openCityServices(activePorts, receipts,
      catalog ?? await Promise.resolve().then(readCatalog).catch(() => null), { biome, services: snowCityServices });
    if (!services) return null;
    const residents = plots.some(({ canonicalId }) => canonicalId.includes(':house:')) ?
      await openOrdinaryVillageResidents(activePorts, receipts, biome) : [];
    if (!isCurrent()) return null;
    const trade = routeStockSettlementVenues(services.venues);
    return Object.freeze({ ...services.fields, site: scope.site, citizens: [...residents, ...services.citizens],
      observe: services.observe, isCurrent, get commerce() { return trade.commerce; },
      get commerceLabel() { return trade.commerceLabel; }, openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable });
  }
  if (classification === 'city' && biome === 'desert') {
    const temple = openOriginalDesertTemple(activePorts, receipts, plots);
    const hasLibrary = plots.some(plot => catalog?.get(plot.canonicalId)?.category === 'library');
    const hasBlacksmith = plots.some(({ canonicalId, sourceVersion }) => hasOriginalBlacksmithHearth(canonicalId, sourceVersion));
    const hasCivicHall = plots.some(plot => catalog?.get(plot.canonicalId)?.category === 'civic-hall');
    const sameReviewedPopulation = reviewedPopulation?.site === scope.site &&
      reviewedPopulation.placementSha256 === placementSha256 && reviewedPopulation.pavedStageSha256 === pavedStageSha256;
    const hasShops = plots.some(plot => originalDesertShopWorkplaces.some(({ canonicalId }) => canonicalId === plot.canonicalId) ||
      plot.canonicalId === sandhemWorkplace.canonicalId && canOpenSandhemFromCatalog(catalog));
    async function openCityPopulation() {
      if(sameReviewedPopulation)return {citizens:await reviewedPopulation.residents,duneflute:null};
      if(plots.some(plot=>plot.canonicalId==='r1:tavern:desert:large:002')) {
        const {openOrdinaryDuneflutePublican}=await import('./ordinary-duneflute-resident.mjs');
        const duneflute=await openOrdinaryDuneflutePublican(activePorts,receipts,
          catalog??await Promise.resolve().then(readCatalog).catch(()=>null),roads);
        if(duneflute)return {citizens:duneflute.citizens,duneflute};
      }
      return {citizens:await openOrdinaryVillageResidents(activePorts,receipts,biome),duneflute:null};
    }
    async function openCityWorkplaces() {
      // The City bindings use the same bounded geometry reader.
      const library = hasLibrary ? await import('./original-library-service.mjs').then(({ openPlacedDesertLibrary }) =>
        openPlacedDesertLibrary(activePorts, receipts, plots, catalog)) : null;
      const blacksmith = hasBlacksmith ? await import('./original-blacksmith-workplace.mjs').then(({ openPlacedDesertBlacksmith }) =>
        openPlacedDesertBlacksmith(activePorts, receipts, plots, catalog)) : null;
      const civic = hasCivicHall ? await import('./original-civic-hall.mjs').then(({ openPlacedDesertCivicHall }) =>
        openPlacedDesertCivicHall(activePorts, receipts, plots, catalog)) : null;
      const sunspire = plots.some(plot => plot.canonicalId === sunspireSchoolId) ?
        await openPlacedSunspireSchool(activePorts, receipts, catalog) : null;
      return { library, blacksmith, civic, sunspire };
    }
    const [population, school, produce, workplaces, auxiliary, shops, sunbarter] = await Promise.all([
      openCityPopulation(),
      import('./saffrongate-teacher.mjs').then(({ openOrdinarySaffrongateSchool }) => openOrdinarySaffrongateSchool(activePorts, receipts)),
      openCinnabarProduceMarket(activePorts, receipts),
      openCityWorkplaces(),
      openDesertSettlementWorkplaces(activePorts, receipts),
      hasShops ? openOriginalDesertShops(activePorts, receipts, { catalog }) : [],
      plots.some(hasOriginalSunbarterMarket) ? openOriginalSunbarterMarketStaff(activePorts, receipts) : [],
    ]);
    if (!isCurrent()) return null;
    const { library, blacksmith, civic, sunspire } = workplaces;
    const trade = routeStockSettlementVenues([produce?.commerce, blacksmith?.commerce, ...auxiliary.grains,
      ...shops.map(({ commerce }) => commerce), ...sunbarter.map(({ commerce }) => commerce)].filter(Boolean));
    const workers = [produce?.citizen, library?.citizen, blacksmith?.citizen, civic?.citizen].filter(Boolean);
    return Object.freeze({ site: scope.site, citizens: [...population.citizens, ...(school?.citizens ?? []), ...(sunspire?.citizens ?? []), ...workers,
      ...auxiliary.workplaces.map(({ citizen }) => citizen), ...shops.map(({ citizen }) => citizen),
      ...sunbarter.map(({ citizen }) => citizen)],
      temple, duneflute:population.duneflute, schoolLesson: school?.lesson, libraryLesson: library?.lesson, civicLesson: civic?.lesson, blacksmith,
      observe: () => temple?.read() ?? population.duneflute?.observe() ?? school?.lesson.observe() ?? sunspire?.observe() ?? library?.lesson.observe() ??
        civic?.lesson.observe() ?? blacksmith?.observe() ?? auxiliary.barn?.observe() ??
        shops.find(workplace => workplace.observe())?.observe() ??
        sunbarter[0]?.observe() ?? sunbarter[1]?.observe() ?? null, isCurrent,
      readWarmRoom: auxiliary.readWarmRoom,
      get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
      openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable });
  }
  if (classification === 'town' && biome === 'mountain') {
    const originalInn = plots.some(({ canonicalId }) => canonicalId.startsWith('r1:inn:mountain:'));
    const [markets, residents, inn] = await Promise.all([openOriginalMountainMarketStaff(activePorts, receipts),
      plots.some(({ canonicalId }) => canonicalId.includes(':house:')) ?
        openOrdinaryVillageResidents(activePorts, receipts, biome) : [],
      originalInn ? Promise.resolve(catalog ?? readCatalog?.()).then(source =>
        openMountainTownLodging(activePorts, receipts, plots, source)) : null]);
    if (!isCurrent() || !markets.length && !inn && !residents.length) return null;
    const citizens = [...residents, ...markets.map(market => market.citizen), ...inn ? [inn.citizen] : []];
    const trade = routeStockSettlementVenues(markets.map(market => market.commerce).filter(Boolean));
    return Object.freeze({ site: scope.site, citizens, isCurrent,
      observe() {
        for (const market of markets) {
          const counter = market.observe();
          if (counter) return counter;
        }
        return null;
      },
      readAnimalShelter: openRegionalAnimalShelter(world, plots, isCurrent),
      readLodgingOffer: inn?.lodging.readOffer, readGuestRest: inn?.lodging.readRest,
      get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
      openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable });
  }
  if (biome === 'enchanted-forest' && classification === 'town') {
    const sourceCatalog = plots.some(plot => isExactElderwillowPlot(plot) || isExactBriarhallTownPlot(plot) || isForestTownInnPlot(plot) ||
      isExactForestLumberyardPlot(plot)) ?
      catalog ?? await Promise.resolve().then(readCatalog).catch(() => null) : null;
    if (!isCurrent()) return null;
    const bathAuthorized = authorizesElderwillowTownService(world, receipts, sourceCatalog, roads);
    return openForestSettlementServices(activePorts, receipts, plots, classification, { bathAuthorized, catalog: sourceCatalog });
  }
  // A Snow Town opens its registered inn here; its bath, lookout and forge still attach to the same settlement afterwards.
  if (biome === 'snow' && classification === 'town') {
    if (!plots.some(isSnowTownInnPlot)) return null;
    const inn = await openSnowTownLodging(activePorts, receipts, plots, catalog ?? await Promise.resolve().then(readCatalog).catch(() => null)).catch(() => null);
    return inn && isCurrent() ? Object.freeze({ site: scope.site, citizens: [inn.citizen], isCurrent, observe: () => null,
      readLodgingOffer: inn.lodging.readOffer, readGuestRest: inn.lodging.readRest, isTradeAvailable: () => false }) : null;
  }
  const desertTown = classification === 'town' && biome === 'desert';
  if (desertTown && scope.site === 'civ:surface-v1:180:3:3' &&
      scope.generator === 'mythwrought-world-ascension-v120' &&
      placementSha256 === '83ee56081db7836378471072ea4a33c3fa3612aa2af452403fefa8d4af561289' &&
      pavedStageSha256 === '231476c362d96083088afad6bb5622f718ebffa500ae3bee393365c70431545d') {
    const { openReviewedDunefluteV120 } = await import('./duneflute-citizen.mjs');
    const service = await openReviewedDunefluteV120(activePorts);
    return service && Object.freeze({ ...service, site: scope.site, isCurrent, isTradeAvailable: () => false });
  }
  if (classification !== 'village' && !desertTown) return null;
  const originalBarns = [...originalRegionalGrainBarns,...regionalLivestockFeedBarns,...(biome === 'enchanted-forest' ? originalFiberBarns : [])]
    .filter(contract => contract.canonicalId.split(':')[2] === biome);
  const originalInns = originalRegionalInns.filter(contract => contract.canonicalId.split(':')[2] === biome);
  const originalBaths = biome === 'mountain' ? [originalScreeledgeBath, originalStoneveinBath, originalCragsteamBath, originalStonefallBath] :
    biome === 'enchanted-forest' ? originalForestBathhouses : biome === 'temperate' ? [originalThimblebrookBath, originalWrenstepBath, originalWistermereBath] : [];
  if (!['desert', 'snow'].includes(biome) && !originalBarns.length && !originalInns.length && !originalBaths.length) return null;
  const easternTown = desertTown && scope.site === 'civ:surface-v1:-1247:2:3' &&
    scope.generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR;
  const easternPublican = easternTown ?
    await import('./reviewed-eastern-town-publican.mjs').then(({ openReviewedEasternTownPublican }) =>
      openReviewedEasternTownPublican({ ...activePorts, indexedDB: mountainV8DatabaseFactory(ports.indexedDB) }, receipts)) : null;
  const ochreshadePublican = desertTown && scope.site === ochreshadePublicanSite ?
    await openReviewedOchreshadePublican(activePorts, receipts, plots) : null;
  const reviewedPublican = easternPublican ?? ochreshadePublican;
  const hasSaffroncup = desertTown && plots.some(plot => plot.canonicalId === saffroncupOriginal.canonicalId &&
    plot.sourceVersion === saffroncupOriginal.sourceVersion);
  const ordinaryPublican = !reviewedPublican && hasSaffroncup ? await openOrdinarySaffroncupPublican(activePorts, receipts,
    plots, catalog ?? await Promise.resolve().then(readCatalog).catch(() => null), roads) : null;
  const publican = reviewedPublican ?? ordinaryPublican;
  const housing = publican?.citizens ?? openOrdinaryVillageResidents(activePorts, receipts, biome);
  if (biome === 'snow') {
    const [residents, services, frostmug] = await Promise.all([
      housing, openSnowVillageWorkplaces(activePorts, receipts), (async () => {
        const reviewed = await openFrostfoldFrostmug(activePorts, receipts);
        if (reviewed || !plots.some(plot => plot.canonicalId === 'r1:tavern:snow:small:001')) return reviewed;
        const { openOrdinaryFrostmug } = await import('./ordinary-frostmug.mjs');
        const ownerCatalog = catalog ?? await Promise.resolve().then(readCatalog).catch(() => null);
        return openOrdinaryFrostmug(activePorts, receipts, ownerCatalog, {
          scope, placementSha256, pavedStageSha256, roads,
        });
      })(),
    ]);
    if (!isCurrent()) return null;
    const lodging = services?.reception ? await openVillageLodging(activePorts, receipts, plots, services.reception) : null;
    if (!isCurrent()) return null;
    const trade = routeStockSettlementVenues(services?.commerce ? [services.commerce] : []);
    const icetrailShelter = openPlacedIcetrailShelter(world, plots, isCurrent);
    const regionalShelter = openRegionalAnimalShelter(world, plots, isCurrent);
    const readAnimalShelter = icetrailShelter && regionalShelter ?
      (mob, query) => icetrailShelter(mob, query) ?? regionalShelter(mob, query) : icetrailShelter ?? regionalShelter;
    return Object.freeze({ site: scope.site, citizens: [...residents, ...(services?.citizens ?? []), ...frostmug ? [frostmug.citizen] : []], isCurrent,
      observe: frostmug?.observe,
      get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
      openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
      readLodgingOffer: lodging?.readOffer, readGuestRest: lodging?.readRest,
      readWarmRoom: services?.readWarmRoom, readAnimalShelter, rimecroftFeed:services?.rimecroftFeed });
  }
  const thistle = classification === 'village' && biome === 'temperate' &&
    plots.some(plot => plot.canonicalId === 'r1:tavern:temperate:small:001');
  if (originalBarns.length || originalInns.length || thistle) {
    const cloverstead = biome === 'temperate' && (thistle || scope.site === 'civ:surface-v1:-1828312652:2:0') ?
      import('./cloverstead-publican.mjs').then(async ({
        reviewedCloversteadPublicanSite, openCloversteadPublican, openOrdinaryThistleAndTankard,
      }) => {
        if (scope.site === reviewedCloversteadPublicanSite) return openCloversteadPublican(activePorts, receipts);
        return openOrdinaryThistleAndTankard(activePorts, receipts,
          catalog ?? await Promise.resolve().then(readCatalog).catch(() => null));
      }) : null;
    const hasGuard = biome === 'temperate' && classification === 'village' &&
      plots.some(plot => plot.canonicalId==='r3:barracks:temperate:small:1');
    const barracks = hasGuard ? import('./original-barracks-guard.mjs').then(async ({openPlacedBarracksGuard}) =>
      openPlacedBarracksGuard({ ...activePorts, indexedDB: mountainV8DatabaseFactory(ports.indexedDB) }, receipts, plots,
        catalog ?? await Promise.resolve().then(readCatalog).catch(() => null))) : null;
    const [residents, workplaces, publican, guard] = await Promise.all([housing,
      openVillageWorkplaces(activePorts, receipts, { biome, contracts: [...originalBarns, ...originalInns, ...originalBaths] }),
      cloverstead, barracks]);
    if (!isCurrent()) return null;
    const venues = await Promise.all(workplaces.filter(workplace => workplace.occupation === 'barn-worker').map(workplace => {
      const contract = originalBarns.find(barn => barn.canonicalId === workplace.canonicalId);
      return openBarnStockCommerce(activePorts, receipts, workplace, {
        label: contract.building, catalogRevision: 'civ:' + contract.key + ':wares-v1',
        valuationRevision: 'adventure:ad5:' + contract.key + '-v1', stockPolicyRevision: contract.stockPolicyRevision,
      });
    }));
    const feedWorker=workplaces.find(w=>regionalLivestockFeedBarns.some(b=>b.canonicalId===w.canonicalId&&b.sourceVersion===w.sourceVersion));
    const regionalFeed=feedWorker&&ports.enableRimecroftFeed?Object.freeze({site:scope.site,
      bind:args=>openSiteLivestockFeed({...args,indexedDB:mountainV8DatabaseFactory(activePorts.indexedDB),
        scope:combinedVillagePlacementScope(scope),seed:scope.seed,site:scope.site,siteCurrent:isCurrent})}):null;
    const reception = workplaces.find(workplace => workplace.occupation === 'innkeeper');
    const baths = workplaces.find(workplace => workplace.occupation === 'bath-attendant');
    const lodging = reception ? await openVillageLodging(activePorts, receipts, plots, reception) : null;
    if (!isCurrent()) return null;
    const trade = routeStockSettlementVenues(venues.filter(Boolean));
    const temple = biome === 'temperate' ? openOriginalTemperateVillageTemple(activePorts, receipts, plots) : null;
    return Object.freeze({ site: scope.site, citizens: [...residents, ...workplaces.map(site => site.citizen),
      ...(publican ? [publican.citizen] : []), ...(guard ? [guard.citizen] : [])], isCurrent,
      ...(guard ? { barracksGuard: guard } : {}),
      ...(temple ? { temple } : {}),
      ...(temple || publican ? { observe: () => temple?.read() ?? publican?.observe() ?? null } : {}),
      get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
      openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
      readAnimalShelter: openRegionalAnimalShelter(world, plots, isCurrent),
      ...(regionalFeed?{rimecroftFeed:regionalFeed}:{}),
      readWarmRoom: () => ports.canTrade?.() === true ? baths?.observe() ?? null : null,
      readLodgingOffer: lodging?.readOffer, readGuestRest: lodging?.readRest });
  }
  const hasSmallForge = desertTown && plots.some(({ canonicalId, sourceVersion }) =>
    canonicalId === 'r3:blacksmith:desert:small:1' && hasOriginalBlacksmithHearth(canonicalId, sourceVersion));
  const sunshaleCatalog = classification === 'village' && biome === 'desert' &&
    scope.generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR && hasOrdinarySunshale(plots)
    ? catalog ?? await Promise.resolve().then(readCatalog).catch(() => null) : null;
  const [residents, services, auxiliary, produce, yard, forge, mirage] = await Promise.all([
    housing,
    openReviewedTownServices({ ...activePorts, scopeToSite: true }, receipts, sunshaleCatalog),
    openDesertSettlementWorkplaces(activePorts, receipts),
    desertTown ? openCinnabarProduceMarket(activePorts, receipts) : null,
    desertTown ? openDesertLumberyard(activePorts, receipts) : null,
    desertTown ? import('./original-blacksmith-workplace.mjs').then(async module => {
      const readForgeCatalog = async () => catalog ?? await readCatalog?.();
      if (!hasSmallForge) return module.openReviewedCoppermarketSmallForge(activePorts, receipts, readForgeCatalog);
      const source = await readForgeCatalog();
      const venue = await module.openPlacedDesertBlacksmith(activePorts, receipts, plots, source);
      if (venue) return venue;
      const citizen = await module.openPlacedDesertSmallBlacksmithWorker(activePorts, receipts, plots, source);
      return citizen ? { citizen } : null;
    }) : null,
    desertTown && scope.site === 'civ:surface-v1:2131249359:6:2' ?
      import('./sunford-mirage-resident.mjs').then(({ openSunfordMirageResidents }) =>
        openSunfordMirageResidents(activePorts, receipts)) : [],
  ]);
  if (!isCurrent()) return null;
  const redwash = services?.readStaffedCounter ? await openRedwashStockCommerce({
    indexedDB: ports.indexedDB, isCurrent, readSupplyCycle: services.readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true ? services.readStaffedCounter(ports.readCitizen) : null,
  }, receipts) : null;
  const { workplaces, barn, grains, reception } = auxiliary;
  const lodging = reception ? await openVillageLodging(activePorts, receipts, plots, reception) : null;
  if (!isCurrent()) return null;
  const trade = routeStockSettlementVenues([redwash, publican?.commerce, ...grains,
    produce?.commerce, yard?.commerce, forge?.commerce].filter(Boolean));
  function observe() {
    return publican?.observe() ?? barn?.observe() ?? yard?.observe() ?? forge?.observe?.() ?? services?.observe() ?? null;
  }
  const producers = [produce?.citizen, yard?.citizen, forge?.citizen].filter(Boolean);
  return Object.freeze({ site: scope.site, citizens: [...residents, ...mirage, ...(services?.citizens ?? []), ...workplaces.map(site => site.citizen), ...producers],
    get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
    readWarmRoom: auxiliary.readWarmRoom,
    readAnimalShelter: openOrdinaryDesertAnimalShelter({world,receipts,plots,isCurrent,classification}),
    readLodgingOffer: lodging?.readOffer, readGuestRest: lodging?.readRest, observe, isCurrent });
}

import {familyForgeCandidates} from './original-blacksmith-family-candidates.mjs';
