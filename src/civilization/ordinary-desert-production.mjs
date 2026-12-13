import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { inspectOrdinaryDesertVillageHomes, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces } from './desert-village-workplaces.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';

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
    acceptsSite: site => site.biome === 'desert' && site.classification === 'village',
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint,
      opened.catalog.get(blueprint.id).sourceVersion, residences, buildHearthsDoorSuccessor),
    verifyServices(world, site, plots) {
      const beds = inspectOrdinaryDesertVillageHomes(world, site.id, plots, residences.templates).length;
      const workplaces = inspectDesertVillageWorkplaces(world, plots);
      const missing = ['barn-worker', 'bath-attendant'].filter(occupation =>
        !workplaces.some(({ contract }) => contract.occupation === occupation));
      return { ok: beds >= 8 && missing.length === 0, beds, minimumResidents: 8, missing };
    },
  });
}
