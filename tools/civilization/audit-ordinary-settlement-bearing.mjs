import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openSettlementCatalogOffer, representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain } from '../../src/civilization/settlement-foundation-centers.mjs';
import { civilizationBiomes, discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../../src/environment-ground.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';

const [output, biome, classification, seedText, ...regions] = process.argv.slice(2);
const seed = Number(seedText);
assert.ok(output && civilizationBiomes.includes(biome) && ['village', 'town', 'city'].includes(classification) &&
  /^-?\d+$/.test(seedText ?? '') && seed === (seed | 0) && regions.length > 0 && regions.length <= 12 &&
  regions.every(region => /^-?\d{1,6},-?\d{1,6}$/.test(region)),
'Pass OUTPUT BIOME CLASS SEED and up to twelve original region coordinates X,Z.');

const started = performance.now();
const assets = new URL('../../assets/civilization/', import.meta.url);
const { catalog, residentCapacity } = await openOrdinaryDesertProduction({
  assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    const asset = new URL(url).pathname.slice('/assets/civilization/'.length);
    assert.ok(asset.endsWith('/catalog.json.gz') || asset.endsWith('/production-approvals.json.gz'),
      'Bearing preflight may read the production metadata only');
    return new Response(await readFile(new URL(asset, assets)));
  },
});
const entries = catalog.query({ biome, settlement: classification }).filter(entry => entry.placement);
assert.ok(entries.length, 'No production building metadata covers this biome and class');
const slots = new Map();
const storage = { get length() { return slots.size; }, key: index => [...slots.keys()][index] ?? null,
  getItem: key => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, String(value)), removeItem: key => slots.delete(key) };
const { world } = await createMountainV8CandidateWorld(seedText, { confirmed: true, storage,
  generator: WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  factory: { databases: async () => [], open() { throw Error('Bearing preflight cannot open a save database'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(), [...slots]]);
const before = snapshot();
const rows = [];
for (const coordinate of new Set(regions)) {
  const region = coordinate.split(',').map(Number);
  const site = discoverProceduralSettlementSite(world, ...region);
  if (site?.classification !== classification || site.biome !== biome) {
    rows.push({ region, state: 'outside-requested-class-or-biome' });
    continue;
  }
  const began = performance.now();
  const scan = scanVillageBearingTerrain(world, site, (x, z) => readSettlementPlotBearing(world, x, z, biome), () => true);
  let step = scan.next();
  while (!step.done) step = scan.next();
  const versions = entries.map(entry => {
    const centers = rankExactVillageFoundationCenters(site, entry.placement, step.value, () => false);
    return { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, category: entry.category,
      bedrooms: entry.category === 'house' ? residentCapacity(entry) : 0, centers };
  });
  const viable = versions.filter(row => row.centers.length);
  const offer = openSettlementCatalogOffer({ catalog, site, residentCapacity, isGeographicallyEligible: ({ biome }) => biome === site.biome,
    requireFunctionalComposition: true, preserveBuildingCount: true });
  const roles = representedSettlementFunctions(classification, entries.map(entry => entry.category));
  const functionalSlots = roles.filter(role => role !== 'housing').length;
  const bedrooms = viable.map(version => version.bedrooms).filter(count => count > 0).sort((first, second) => second - first);
  const bedroomUpperBound = offer.ok ? bedrooms.slice(0, Math.max(0, offer.count - functionalSlots))
    .reduce((total, count) => total + count, 0) : undefined;
  const row = { region, site, state: 'bearing-preflight', versions,
    functionsWithBearing: representedSettlementFunctions(classification, viable.map(version => version.category)),
    householdsWithBearing: bedrooms.length,
    ...(offer.ok ? { originalCount: offer.count, minimumResidents: offer.minimumResidents, bedroomUpperBound } : { catalogState: offer.state }),
    milliseconds: Math.round(performance.now() - began) };
  rows.push(row);
  console.log(JSON.stringify({ ...row, versions: undefined }));
}
assert.equal(snapshot(), before);
await writeFile(output, JSON.stringify({ seed, biome, classification, generator: world.base.generationProfile.generator,
  geometryReads: 0, unchanged: true, milliseconds: Math.round(performance.now() - started), rows }, null, 2) + '\n', { flag: 'wx' });
