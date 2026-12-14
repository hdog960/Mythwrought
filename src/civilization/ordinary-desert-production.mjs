import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { fixtureOverlays as serviceFixtures } from '../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { inspectSettlementHomes, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces, inspectVillageWorkplaces } from './desert-village-workplaces.mjs';
import { inspectIcetrailShelter, inspectRegionalStableShelter } from './icetrail-animal-shelter.mjs';
import { originalFiberBarns } from './original-fiber-barns.mjs';
import { originalRegionalGrainBarns } from './original-grain-barns.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import { originalRegionalStableShelters } from './original-stable-shelters.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';
import { inspectSettlementCatalogCapacity } from './settlement-catalog-offer.mjs';
import { inspectSnowVillageWorkplaces } from './snow-village-workplaces.mjs';
import { inspectVillageGuestRooms } from './village-lodging.mjs';

const regionalBarns = [...originalRegionalGrainBarns, ...originalFiberBarns];
const regionalWorkplaces = [...regionalBarns, ...originalRegionalInns];
const regionalVillageBiomes = ['temperate', 'mountain', 'enchanted-forest'];

export function inspectProductionVillageServices(world, site, plots, homeTemplates) {
  const beds = inspectSettlementHomes(world, site.id, plots, homeTemplates, site.biome).length;
  const snow = site.biome === 'snow';
  const regional = regionalVillageBiomes.includes(site.biome);
  const workplaces = snow ? inspectSnowVillageWorkplaces(world, plots) : regional ?
    inspectVillageWorkplaces(world, plots, regionalWorkplaces) : inspectDesertVillageWorkplaces(world, plots);
  const staffed = occupation => workplaces.some(({ contract }) => contract.occupation === occupation);
  const missing = [];
  if (!staffed('barn-worker')) missing.push('barn-worker');
  const lodging = !snow && staffed('innkeeper') && plots.some(plot => inspectVillageGuestRooms(world, plot));
  if (!staffed('bath-attendant') && !lodging) missing.push(snow ? 'bath-attendant' : 'bathhouse-or-paid-lodging');
  if (snow && !inspectIcetrailShelter(world, plots) || regional && !inspectRegionalStableShelter(world, plots)) missing.push('animal-shelter');
  return { ok: beds >= 8 && missing.length === 0, beds, minimumResidents: 8, missing };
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
  const regionalBiomes = regionalVillageBiomes.filter(biome => {
    const capacity = inspectSettlementCatalogCapacity({ ...opened, biome, classification: 'village' });
    if (!capacity.byCount.some(row => row.state === 'ready-for-terrain-survey')) return false;
    const entries = opened.catalog.query({ biome, settlement: 'village' });
    return [regionalBarns, originalRegionalInns, originalRegionalStableShelters].every(family =>
      entries.some(entry => family.some(policy => policy.canonicalId === entry.canonicalId && policy.sourceVersion === entry.sourceVersion &&
        entry.placement.orientations.includes(policy.turns))));
  });
  const villageBiomes = Object.freeze(['desert', 'snow', ...regionalBiomes]);
  const overlays = {
    doorOverlays: residences.doorOverlays,
    fixtureOverlays: { ...residences.fixtureOverlays, ...serviceFixtures },
  };
  return Object.freeze({
    ...opened,
    homeTemplates: residences.templates,
    villageBiomes,
    acceptsSite: site => villageBiomes.includes(site.biome) && site.classification === 'village',
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint,
      opened.catalog.get(blueprint.id).sourceVersion, overlays, buildHearthsDoorSuccessor),
    verifyServices: (world, site, plots) => inspectProductionVillageServices(world, site, plots, residences.templates),
  });
}
