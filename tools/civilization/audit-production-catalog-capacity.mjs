import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectSettlementCatalogCapacity } from '../../src/civilization/settlement-catalog-offer.mjs';
import { civilizationBiomes } from '../../src/civilization/site-discovery.mjs';

const [output, privateStage, ...extra] = process.argv.slice(2);
assert.ok(!extra.length, 'Pass an optional output path and the optional immutable private stage.');
const assets = privateStage ? pathToFileURL(resolve(privateStage, 'assets', 'civilization') + sep) :
  new URL('../../assets/civilization/', import.meta.url);
const runtimePath = privateStage ? pathToFileURL(resolve(privateStage, 'src', 'civilization', 'ordinary-desert-production.mjs')) :
  new URL('../../src/civilization/ordinary-desert-production.mjs', import.meta.url);
const { openOrdinaryDesertProduction } = await import(runtimePath);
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
