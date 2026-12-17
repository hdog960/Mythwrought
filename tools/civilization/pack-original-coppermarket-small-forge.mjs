import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy, desertBlacksmithStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, prior, output, installedDirectory, reviewedVisual] = process.argv.slice(2);
assert.ok(builder && prior && output && installedDirectory && reviewedVisual,
  'Pass BUILDER PRIOR OUTPUT INSTALLED_EVIDENCE_DIR REVIEWED_VISUAL');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [nativeBytes, liveBytes, visualBytes, pinned] = await Promise.all([
  readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-16/business-1349-coppermarket-small-forge-portable.json.gz', import.meta.url)),
  readFile(join(installedDirectory, 'stock-proof.json')),
  readFile(reviewedVisual),
  openPinnedBuilderSources(builder),
]);
const { report: native, record } = JSON.parse(gunzipSync(nativeBytes));
const live = JSON.parse(liveBytes), visual = JSON.parse(visualBytes);
const { scope, digest } = native;
const { canonicalId, sourceVersion, origin, turns } = live.plot;
assert.deepEqual([canonicalId, sourceVersion, origin, turns],
  [native.source.canonicalId, native.source.version, native.origin, native.turns]);
assert.equal(canonicalId, 'r3:blacksmith:desert:small:1');
assert.equal(hash(record), digest);
assert.deepEqual(live.identity, scope);
assert.equal(live.seal, '20261217-v133501');
assert.equal(live.manifestHash, '6d1f0047fc6c55f415623219f673599e77a42533217c6d445025ef28b9ac52fb');
assert.deepEqual(live.receipts, [native.predecessor.placement, native.predecessor.paving, digest]);
assert.deepEqual(live.errors, []);
assert.equal(live.failure, undefined);
assert.equal(live.phases.at(-1).label, 'Verified paid owner bytes and signed staffing in independent stopped-origin Chromium');
assert.deepEqual(live.savedReceipts, live.installation);
assert.deepEqual(live.savedReceipts.revisions, [1, 2, 3]);
assert.deepEqual(live.savedReceipts.before, live.savedReceipts.after.slice(0, -1));
assert.equal(live.savedReceipts.before.length, 12);
assert.deepEqual(live.savedReceipts.after.at(-1), live.plot);
assert.deepEqual(live.draw, native.draw);
assert.ok(live.workAtAnvil.actor.grounded && live.workAtAnvil.intent === 'work-at-anvil' && live.workAtAnvil.completedCycles > 0);
assert.ok(live.coldWorkday.restored && live.coldWorkday.actor.grounded);
assert.equal(live.cold.economy, live.saved.economy);
assert.equal(live.cold.schedule.placement, digest);

const stock = deliveryStockForPolicy(desertBlacksmithStockPolicy(canonicalId));
const ledger = JSON.parse(live.saved.economy);
const outputs = ledger.receipts.filter(row => row.request.source === 'civ:commerce:restock').map(row => JSON.parse(row.outcome));
const delivered = outputs.find(row => row.merchantId === canonicalId);
assert.ok(delivered.cycle >= 1 && delivered.cycle <= stock.foundingLots);
assert.deepEqual([delivered.itemId, delivered.recipeId, delivered.quantity, delivered.consumed],
  [stock.itemId, stock.crafting.id, delivered.cycle * stock.crafting.outputs[0].quantity,
    stock.crafting.ingredients.map(ingredient => ({ ...ingredient, quantity: ingredient.quantity * delivered.cycle }))]);
const purchase = ledger.receipts.filter(row => row.request.source === 'civ:commerce:action')
  .map(row => JSON.parse(row.outcome)).find(row => row.merchantId === canonicalId);
assert.deepEqual([purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits],
  [canonicalId, stock.itemId, 'buy', 1, 120]);

assert.deepEqual([visual.site, visual.sourceVersion, visual.extension], [scope.site, sourceVersion, digest]);
assert.deepEqual(visual.views.map(({ filename, sha256 }) => [filename, sha256]),
  live.visuals.map(({ filename, sha256 }) => [filename, sha256]));
assert.ok(visual.views.length >= 2 && visual.authoredApproach && visual.originalOpenFlue && visual.originalAnvil && visual.litInterior);
for (const { filename, sha256 } of visual.views) {
  assert.match(filename, /^[a-z-]+\.png$/);
  assert.equal(hash(await readFile(join(installedDirectory, filename))), sha256);
}

const { builderHead, builderTree, git, sources, inherited } = pinned;
const original = sources.get(canonicalId);
assert.equal(original.version, sourceVersion);
assert.equal(original.sourceBlob, git('rev-parse', builderHead + ':' + original.sourcePath));
const { blueprint } = await readPinnedBlueprint(inherited, original);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.equal(hash(payload), sourceVersion);

const { catalog, packet, geometry } = await openOriginalServiceProduction(prior, { builderHead, builderTree });
assert.equal(packet.admissions.length, 208);
const priorAdmissions = JSON.stringify(packet.admissions);
assert.equal(hash(priorAdmissions), 'b148a91540d1fb0a654b7a792da107d3239af69a5da52d2a17b157f4e4ecadbe');
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !geometry[sourceVersion]);
catalog.sources.push({ ...original, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
  sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const ref = bytes => 'sha256:' + hash(bytes) + '#' + canonicalId;
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  payloads: new Map([[sourceVersion, payload]]), entries: [{ canonicalId, sourceVersion, classes: ['town'], turns,
    role: 'staffed blacksmith and Artifice production', source: { path: original.sourcePath, blob: original.sourceBlob },
    native: ref(nativeBytes), placements: [{ identity: scope, origin, turns, stage: digest, receipt: ref(nativeBytes) }],
    placementReceipt: ref(liveBytes), workday: ref(liveBytes), functional: ref(liveBytes), originalVisual: ref(visualBytes),
    placement: originalModulePlacement(blueprint, sourceVersion, 'desert') }] });
assert.equal(JSON.stringify(packet.admissions.slice(0, -1)), priorAdmissions);
assert.deepEqual([result.newlyAdmitted, result.qualifiedVersions, result.geometryReads], [1, 209, 1]);
console.log(JSON.stringify(result));
