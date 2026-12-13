import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { pins } from '../../assets/civilization/ordinary-desert-qualification/catalog-pins.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { openBoundedBuildingCatalog } from './bounded-building-source.mjs';
import { inspectOrdinaryDesertVillageHomes } from './desert-village-residents.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';

const root = new URL('../../assets/civilization/', import.meta.url);
const directory = new URL('ordinary-desert-qualification/', root);

async function readCompressed(url, options) {
  const name = url.pathname.split('/').at(-1);
  const version = /^([a-f0-9]{64})\.json$/.exec(name)?.[1];
  const producer = version && pins.geometry[version];
  const asset = producer ? new URL(producer + '/' + name, root) : url;
  const response = await fetch(asset.href + '.gz', options);
  return response.ok && response.body ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
}

export async function openOrdinaryDesertQualification() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return null;
  const response = await readCompressed(new URL('qualification-admissions.json', directory), { redirect: 'error' });
  if (!response.ok) throw Error('Village qualification evidence is unavailable');
  const bytes = await response.arrayBuffer();
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), value =>
    value.toString(16).padStart(2, '0')).join('');
  if (bytes.byteLength !== pins.qualificationBytes || digest !== pins.qualificationSha256)
    throw Error('Village qualification evidence changed');
  const packet = JSON.parse(new TextDecoder().decode(bytes));
  if (packet.schema !== 'mythwrought.ordinary-village-qualification.v1' || packet.builderHead !== pins.builderHead ||
      packet.indexSha256 !== pins.indexSha256 || !Array.isArray(packet.admissions) ||
      packet.admissions.some(admission => admission.receipts.approval !== 'isolated-planner-rehearsal-only'))
    throw Error('Village qualification evidence does not match the original sources');
  const catalog = await openBoundedBuildingCatalog(directory, { expectedBuilderHead: pins.builderHead,
    expectedIndexBytes: pins.indexBytes, expectedIndexSha256: pins.indexSha256, createBuildingCatalog,
    admissions: packet.admissions, fetchGeometry: readCompressed });
  return {
    catalog,
    residentCapacity: entry => desertVillageHomes.filter(home => home.house === entry.canonicalId &&
      home.sourceVersion === entry.sourceVersion && entry.placement.orientations.includes(home.turns)).length,
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint, catalog.get(blueprint.id).sourceVersion,
      pins.overlays[blueprint.id], buildHearthsDoorSuccessor),
    acceptsSite: site => site.biome === 'desert' && site.classification === 'village',
    verifyServices(world, site, plots) {
      const homes = inspectOrdinaryDesertVillageHomes(world, site.id, plots);
      return { ok: homes.length >= 8, beds: homes.length, minimumResidents: 8 };
    },
  };
}
