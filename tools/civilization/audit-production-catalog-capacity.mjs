import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { inspectSettlementCatalogCapacity } from '../../src/civilization/settlement-catalog-offer.mjs';
import { civilizationBiomes } from '../../src/civilization/site-discovery.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(!extra.length, 'Pass at most one output path for the catalog capacity report.');
const assets = new URL('../../assets/civilization/', import.meta.url);
const start = performance.now();
const reads = [];
const { catalog, qualifiedVersions, residentCapacity, villageBiomes } = await openOrdinaryDesertProduction({
  assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    const asset = new URL(url).pathname.slice('/assets/civilization/'.length);
    reads.push(asset);
    return new Response(await readFile(new URL(asset, assets)));
  },
});
const classes = ['village', 'town', 'city'];
const matrix = civilizationBiomes.flatMap(biome => classes.map(classification =>
  inspectSettlementCatalogCapacity({ catalog, biome, classification, residentCapacity })));
const geometryReads = reads.filter(path => /\/[a-f0-9]{64}\.json\.gz$/.test(path)).length;
assert.equal(geometryReads, 0);
const report = { originalVersions: catalog.query({}).length, qualifiedVersions, geometryReads,
  metadataReads: reads, milliseconds: Math.round(performance.now() - start), villageBiomes, matrix };
const body = JSON.stringify(report, null, 2) + '\n';
if (output) await writeFile(output, body, { flag: 'wx' });
else process.stdout.write(body);
