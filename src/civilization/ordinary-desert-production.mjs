import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { inspectSettlementHomes, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces } from './desert-village-workplaces.mjs';
import { inspectIcetrailShelter } from './icetrail-animal-shelter.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';
import { inspectSnowVillageWorkplaces } from './snow-village-workplaces.mjs';
import { inspectVillageGuestRooms } from './village-lodging.mjs';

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
  return Object.freeze({
    ...opened,
    homeTemplates: residences.templates,
    acceptsSite: site => ['desert', 'snow'].includes(site.biome) && site.classification === 'village',
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint,
      opened.catalog.get(blueprint.id).sourceVersion, residences, buildHearthsDoorSuccessor),
    verifyServices(world, site, plots) {
      const beds = inspectSettlementHomes(world, site.id, plots, residences.templates, site.biome).length;
      const snow = site.biome === 'snow';
      const workplaces = snow ? inspectSnowVillageWorkplaces(world, plots) : inspectDesertVillageWorkplaces(world, plots);
      const staffed = occupation => workplaces.some(({ contract }) => contract.occupation === occupation);
      const missing = [];
      if (!staffed('barn-worker')) missing.push('barn-worker');
      const lodging = !snow && staffed('innkeeper') && plots.some(plot => inspectVillageGuestRooms(world, plot));
      if (!staffed('bath-attendant') && !lodging) missing.push(snow ? 'bath-attendant' : 'bathhouse-or-paid-lodging');
      if (snow && !inspectIcetrailShelter(world, plots)) missing.push('animal-shelter');
      return { ok: beds >= 8 && missing.length === 0, beds, minimumResidents: 8, missing };
    },
  });
}
