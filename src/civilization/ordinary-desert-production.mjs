import { originalStoneveinBath } from './original-stonevein-bath.mjs';
import { originalCragsteamBath } from './original-cragsteam-bath.mjs';
import { originalThimblebrookBath, originalWrenstepBath, originalWistermereBath } from './original-temperate-bathhouse.mjs';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { fixtureOverlays as serviceFixtures } from '../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { allowsNewAlphaBuilding } from './alpha-building-scope.mjs';
import { openProductionBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { inspectCityCapability, inspectCityDraftServices, snowCityServices } from './city-capability.mjs';
import { inspectSettlementHomes, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces, inspectVillageWorkplaces } from './desert-village-workplaces.mjs';
import { inspectIcetrailShelter, inspectRegionalStableShelter } from './icetrail-animal-shelter.mjs';
import { inspectOrdinarySaffroncup } from './ordinary-saffroncup-publican.mjs';
import { saffroncupOriginal } from './saffroncup-town-identity.mjs';
import { inspectOriginalBlacksmithWorkplace } from './original-blacksmith-workplace.mjs';
import { cinnabarProduceWorkday } from './original-cinnabar-produce.mjs';
import { desertLumberyardWorkday } from './original-desert-lumberyard.mjs';
import { originalFiberBarns } from './original-fiber-barns.mjs';
import { originalForestBathhouses } from './original-forest-bathhouses.mjs';
import { originalRegionalGrainBarns } from './original-grain-barns.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import {originalStonefallBath} from './original-stonefall-bath.mjs';
import { originalScreeledgeBath } from './original-screeledge-bath.mjs';
import { originalRegionalStableShelters } from './original-stable-shelters.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';
import { inspectRedwashWorkday } from './redwash-citizen.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementBiomeAt, settlementRegionContains } from './site-discovery.mjs';
import { inspectSettlementCatalogCapacity, isSettlementSizeEligible } from './settlement-catalog-offer.mjs';
import { inspectSnowVillageWorkplaces } from './snow-village-workplaces.mjs';
import { hasWalkableSettlementEntrance } from './village-connection.mjs';
import { inspectVillageGuestRooms } from './village-lodging.mjs';

const regionalBarns = [...originalRegionalGrainBarns, ...originalFiberBarns];
const regionalServices = [...originalRegionalInns, ...originalForestBathhouses, originalScreeledgeBath, originalStoneveinBath, originalCragsteamBath, originalStonefallBath, originalThimblebrookBath, originalWrenstepBath, originalWistermereBath];
const regionalWorkplaces = [...regionalBarns, ...regionalServices];
const regionalVillageBiomes = ['temperate', 'mountain', 'enchanted-forest'];

export function inspectProductionVillageServices(world, site, plots, homeTemplates) {
  return inspectVillageServices(world, site, plots, inspectSettlementHomes(world, site.id, plots, homeTemplates, site.biome).length);
}

function inspectVillageServices(world, site, plots, beds) {
  const snow = site.biome === 'snow';
  const regional = regionalVillageBiomes.includes(site.biome);
  const workplaces = snow ? inspectSnowVillageWorkplaces(world, plots) : regional ?
    inspectVillageWorkplaces(world, plots, regionalWorkplaces) : inspectDesertVillageWorkplaces(world, plots);
  const staffed = occupation => workplaces.some(({ contract }) => contract.occupation === occupation);
  const missing = [];
  if (!staffed('barn-worker')) missing.push('barn-worker');
  const lodging = !snow && staffed('innkeeper') && plots.some(plot => inspectVillageGuestRooms(world, plot));
  if (!staffed('bath-attendant') && !lodging) missing.push(snow ? 'bath-attendant' : 'bathhouse-or-paid-lodging');
  if ((snow || regional) && !(snow && inspectIcetrailShelter(world, plots)) && !inspectRegionalStableShelter(world, plots))
    missing.push('animal-shelter');
  return { ok: beds >= 8 && missing.length === 0, beds, minimumResidents: 8, missing };
}

async function inspectDesertTownServices(world, site, plots, homes, minimumResidents, surveyedPlots, catalog, road) {
  const beds = homes.length;
  const workplaces = inspectVillageWorkplaces(world, plots, [cinnabarProduceWorkday, desertLumberyardWorkday]);
  const innkeepers = inspectDesertVillageWorkplaces(world, plots).filter(({ contract }) => contract.occupation === 'innkeeper');
  const missing = [];
  if (!workplaces.some(({ contract }) => contract === cinnabarProduceWorkday)) missing.push('market');
  if (!workplaces.some(({ contract }) => contract === desertLumberyardWorkday)) {
    const forge = plots.find(plot => plot.canonicalId === 'r3:blacksmith:desert:small:1');
    const source = forge && await catalog.loadBlueprint(forge.canonicalId, { settlement: 'town', version: forge.sourceVersion });
    if (!source || !inspectOriginalBlacksmithWorkplace(world, source, forge)) missing.push('craft');
  }
  if (!innkeepers.some(({ contract }) => inspectVillageGuestRooms(world, plots.find(plot => plot.canonicalId === contract.canonicalId))))
    missing.push('lodging');
  if (!inspectRedwashWorkday(world, plots)) missing.push('specialized-trade');
  if (plots.some(plot => plot.canonicalId === saffroncupOriginal.canonicalId) &&
      !inspectOrdinarySaffroncup(world, { site: site.id, generator: world.base?.generationProfile?.generator },
        plots, catalog, homes, road)) missing.push('saffroncup-publican-road');
  if (surveyedPlots) {
    for (const { entry, candidate } of surveyedPlots) {
      if (['market-square', 'lumberyard', 'blacksmith', 'inn', 'butcher', 'bakery'].includes(entry.category) && !hasWalkableSettlementEntrance(world, candidate))
        missing.push(entry.category + '-entrance');
    }
  }
  return { ok: beds >= minimumResidents && missing.length === 0, beds, minimumResidents, missing };
}

/** The actual production receiver, including a future staged catalog and its real service registry. */
export function createOrdinaryHearthReceiving(catalog,residences,fixtures=serviceFixtures){
  // External paired panels are separate from the immutable static placements.
  // The fixture source guard also runs when the original is materialized.
  const doorOverlays = { ...residences.doorOverlays };
  for (const [id, fixture] of Object.entries(fixtures)) if (fixture.pairedDoors !== undefined) {
    if (Object.hasOwn(doorOverlays, id) || catalog.get(id)?.sourceVersion !== fixture.sourceVersion ||
        !Array.isArray(fixture.pairedDoors) || !fixture.pairedDoors.length) throw Error('Conflicting paired service doors');
    doorOverlays[id] = fixture.pairedDoors;
  }
  const overlays = {
    doorOverlays,
    fixtureOverlays: { ...residences.fixtureOverlays, ...fixtures },
  };
  const build=blueprint=>buildReviewedHearthOverlay(blueprint,catalog.get(blueprint.id).sourceVersion,overlays,buildHearthsDoorSuccessor);
  return {build,overlays};
}

/** Use the same pinned asset transport in installed Survival and the native cohort. */
export async function openOrdinaryDesertProduction({
  assets = new URL('../../assets/civilization/', import.meta.url), fetcher = globalThis.fetch,
} = {}) {
  const directory = new URL('ordinary-desert-production/', assets);
  const [opened, residences] = await Promise.all([openProductionBoundedSettlementCatalog(directory, {
    ...pins, createBuildingCatalog,
    async fetchGeometry(url, options) {
      const name = url.pathname.split('/').at(-1);
      const version = /^([a-f0-9]{64})\.json$/.exec(name)?.[1];
      const producer = version && pins.geometry[version];
      if (version && !producer) return new Response(null, { status: 404 });
      const asset = producer ? new URL(producer + '/' + name, assets) : url;
      const response = await fetcher(asset.href + '.gz', options);
      return response.ok && response.body
        ? new Response(response.body.pipeThrough(new DecompressionStream('gzip')))
        : response;
    },
  }), readProductionResidenceCatalog()]);
  const scheduling = { ...opened, allowsNewAlphaBuilding };
  const regionalBiomes = regionalVillageBiomes.filter(biome => {
    const capacity = inspectSettlementCatalogCapacity({ ...scheduling, biome, classification: 'village' });
    if (!capacity.byCount.some(row => row.state === 'ready-for-terrain-survey')) return false;
    const entries = opened.catalog.query({ biome, settlement: 'village' }).filter(allowsNewAlphaBuilding);
    return [regionalBarns, regionalServices, originalRegionalStableShelters].every(family =>
      entries.some(entry => family.some(policy => policy.canonicalId === entry.canonicalId && policy.sourceVersion === entry.sourceVersion &&
        entry.placement.orientations.includes(policy.turns))));
  });
  const villageBiomes = Object.freeze(['desert', 'snow', ...regionalBiomes]);
  const desertTown = inspectSettlementCatalogCapacity({ ...scheduling, biome: 'desert', classification: 'town' });
  const townReady = desertTown.byCount.some(row => row.state === 'ready-for-terrain-survey');
  const desertCity = inspectSettlementCatalogCapacity({ ...scheduling, biome: 'desert', classification: 'city' });
  const cityReady = desertCity.byCount.some(row => row.state === 'ready-for-terrain-survey');
  const snowCity = inspectCityCapability(scheduling, 'snow', snowCityServices);
  const {build:buildInstalledHearth,overlays}=createOrdinaryHearthReceiving(opened.catalog,residences);
  return Object.freeze({
    ...scheduling,
    homeTemplates: residences.templates,
    villageBiomes,
    acceptsSite: site => site.classification === 'village' ? villageBiomes.includes(site.biome) :
      site.biome === 'desert' && (site.classification === 'town' && townReady || site.classification === 'city' && cityReady) ||
      site.biome === 'snow' && site.classification === 'city' && snowCity.ready,
    buildHearthsDoorSuccessor: buildInstalledHearth,
    // A narrow authored passive Town candidate, not complete Forest Town generation authority.
    async inspectReviewedForestTownBeacon({ site, canonicalId, sourceVersion, turns }) {
      const id='r1:lighthouse:enchanted-forest:large:004';
      const version='d228b347a329887337269b0ddde9d6d364095962f7ed576abdd3b2170862b98e';
      if(canonicalId!==id||sourceVersion!==version||turns!==1||site?.classification!=='town'||site.biome!=='enchanted-forest'||
          settlementClassForSite(site.id)!=='town'||!Array.isArray(site.center)||site.center.length!==3||!site.center.every(Number.isSafeInteger))return null;
      const [seed,rx,rz]=site.id.split(':').slice(2).map(Number);
      if(!settlementRegionContains(rx,rz,site.center[0],site.center[2])||settlementBiomeAt(site.center[0],site.center[2],seed)!==site.biome)return null;
      const entry=opened.catalog.get(id);
      if(!entry||entry.sourceVersion!==version||entry.category!=='lighthouse'||!entry.settlements.includes('town')||
          !isSettlementSizeEligible('town',entry.size)||!entry.placement.orientations.includes(turns)||
          !allowsNewAlphaBuilding(entry)||!opened.catalog.query({biome:site.biome,settlement:'town',category:'lighthouse'}).includes(entry))return null;
      const blueprint=await opened.catalog.loadBlueprint(id,{settlement:'town',version});
      if(!blueprint||blueprint.id!==id||blueprint.placements.some(p=>p.operational||p.workingMechanics)||
          blueprint.architecturalIdentity?.beaconRoom?.use!=='beacon-service')return null;
      const mounted=buildReviewedHearthOverlay(blueprint,version,overlays,buildHearthsDoorSuccessor);
      const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,'0')).join('');
      if(await sha(blueprint)!==version||await sha(entry.placement)!=='0776c30ca404f6bdbd93a676eef39428b3c8e1514a243cc5320f37a2e97bb30b'||
          await sha(mounted.doors)!=='c73cdb3d980f5dc1116f532cc400b7ae4c4e4c1b44be2bf0817aa02852d7518f')throw Error('Reviewed Forest Town beacon source or receiving overlay changed');
      return Object.freeze({state:'reviewed-town-source-ready',entry,blueprint,mounted,turns,role:'passive-public-access',classification:'town',biome:site.biome,site:site.id,placementAuthority:false});
    },
    async verifyServices(world, site, plots, surveyedPlots, { includeHomes = false, road, catalog = opened.catalog } = {}) {
      const homes = inspectSettlementHomes(world, site.id, plots, residences.templates, site.biome);
      let services;
      if (site.classification === 'city' && site.biome === 'snow') {
        services = await inspectCityDraftServices(world, plots, { catalog, beds: homes.length,
          minimumResidents: snowCity.minimumResidents, surveyedPlots, services: snowCityServices });
      } else if (site.classification === 'city') {
        const { inspectOriginalDesertCityServices } = await import('./original-desert-city-services.mjs');
        services = await inspectOriginalDesertCityServices(world, site, plots, residences.templates, desertCity.minimumResidents,
          opened.catalog, surveyedPlots, homes.length);
      } else if (site.classification === 'town') {
        services = await inspectDesertTownServices(world, site, plots, homes, desertTown.minimumResidents, surveyedPlots, catalog, road);
      } else {
        services = inspectVillageServices(world, site, plots, homes.length);
      }
      return includeHomes ? { ...services, homes } : services;
    },
  });
}

