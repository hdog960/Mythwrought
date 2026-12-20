// Run one detached first-building + real paving pair. No world writes or site grants.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { planInitialPrestigeFrontage } from './plan-initial-prestige-frontage.mjs';

const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [input, pin, output] = process.argv.slice(2);
assert(output, 'Usage: node tools/civilization/prepare-initial-prestige.mjs REQUEST.json REQUEST_SHA256 FRESH_OUTPUT_DIR');
const bytes = await readFile(input);
assert.equal(sha(bytes), pin);
const { seed, before, beforeSha256, site, siteSha256, source, producer, bounds } = JSON.parse(bytes);
assert(Number.isSafeInteger(seed) && typeof producer === 'string' && /^[a-z0-9-]+$/.test(producer));
assert.equal(sha(JSON.stringify(before)), beforeSha256);
assert.equal(sha(JSON.stringify(site)), siteSha256);
assert.deepEqual(Object.keys(before).sort(), ['base','manual14','pack2','pack3','pack5','profile']);
const assets = new URL('../../assets/civilization/', import.meta.url);
const stock = await openOrdinaryDesertProduction({assets: new URL('http://localhost/'),
  fetcher: async path => new Response(await readFile(new URL(new URL(path).pathname.slice(1), assets)))});
assert(stock.acceptsSite(site), 'Not a supported ordinary site class and biome');
assert(stock.allowsNewAlphaBuilding(source), 'Outside current Alpha originals');
assert(!stock.catalog.get(source.canonicalId)?.settlements.includes(site.classification), 'Already offered in this class');

// The historical pack provides exact Builder source and contract only. Never inherit its site, staging or workers.
const directory = new URL(producer + '/', assets);
const { review } = await import(new URL('review.mjs', directory));
const { catalog } = await openReviewedBoundedSettlementCatalog('http://localhost/source/', {
  createBuildingCatalog, expectedScope: review.scope, expectedBuilderHead: review.builderHead,
  expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
  expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
  async fetchGeometry(url) {
    const name = new URL(url).pathname.split('/').at(-1);
    return new Response(gunzipSync(await readFile(new URL(name+'.gz', directory))));
  },
});
const storage = draftVillagePlacementStorage(seed, before);
const { world, source: bank } = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(bank, 'primary');
assert.equal(world.seed, seed);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const result = await planInitialPrestigeFrontage({world, storage, site, siteSha256, source, catalog, beforeSha256, bounds,
  buildHearthsDoorSuccessor(blueprint) {
    assert.equal(sha(JSON.stringify(blueprint)), source.sourceVersion);
    return buildReviewedHearthOverlay(blueprint, source.sourceVersion, {}, buildHearthsDoorSuccessor);
  }});
assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}), before);
const { pair, ...summary } = result;
await mkdir(output);
if (pair) {
  assert(consecutiveVillageRoadStages(pair.placement, pair.paving, pair.scope));
  assert.equal(sha(pair.planBytes), summary.planSha256);
  const data = JSON.stringify(pair)+'\n';
  await writeFile(join(output,'pair.json'), data, { flag:'wx' });
  summary.pairSha256 = sha(data);
  summary.proposal = pair.proposal;
}
Object.assign(summary, {inputSha256:pin, beforeSha256, source, siteSha256, sourceUnchanged:true,
  milliseconds: Math.round(performance.now()-start), authority:'detached-only', admitted:false});
await writeFile(join(output,'summary.json'), JSON.stringify(summary,null,2)+'\n', {flag:'wx'});
console.log(JSON.stringify(summary));
if (!result.ok) process.exitCode = 1;
