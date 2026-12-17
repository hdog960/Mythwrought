import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { emptyStarterInventory, replayPrivateCommerceInventory } from '../../src/age-of-integration/private-inventory-ports.mjs';
import { combinedVillagePlacementScope } from '../../src/civilization/service-placement.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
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
for (const row of [live.workAtAnvil, live.coldWorkday]) {
  assert.deepEqual([row.id, row.registrationRevision, row.placementRevision], [scope.site + ':blacksmith', 1, 3]);
}
assert.ok(live.phases.some(({ label }) => label === 'Normal Settings Save verified paid owner bytes'));
assert.equal(saveFingerprint(live.coldExactSchedule.payload), live.coldExactSchedule.checksum);
assert.deepEqual(JSON.parse(live.coldExactSchedule.payload), live.saved.schedule);
assert.equal(live.cold.economy, live.saved.economy);
assert.equal(live.cold.schedule.placement, digest);

const stock = deliveryStockForPolicy(desertBlacksmithStockPolicy(canonicalId));
const ledger = JSON.parse(live.saved.economy);
const beforeTrade = JSON.parse(live.beforeTrade.economy);
const before = JSON.parse(beforeTrade.state), after = JSON.parse(ledger.state);
assert.deepEqual(ledger.receipts.slice(0, beforeTrade.receipts.length), beforeTrade.receipts);
const outputs = ledger.receipts.filter(row => row.request.source === 'civ:commerce:restock')
  .map(row => JSON.parse(row.outcome)).filter(row => row.merchantId === canonicalId);
assert.equal(outputs.length, 1);
const [delivered] = outputs;
assert.ok(delivered.cycle >= 1 && delivered.cycle <= stock.foundingLots);
assert.deepEqual([delivered.itemId, delivered.recipeId, delivered.quantity, delivered.consumed],
  [stock.itemId, stock.crafting.id, delivered.cycle * stock.crafting.outputs[0].quantity,
    stock.crafting.ingredients.map(ingredient => ({ ...ingredient, quantity: ingredient.quantity * delivered.cycle }))]);
const purchases = ledger.receipts.slice(beforeTrade.receipts.length).filter(row => row.request.source === 'civ:commerce:action' &&
  JSON.parse(row.outcome).merchantId === canonicalId);
assert.equal(purchases.length, 1);
const [purchaseReceipt] = purchases;
const purchase = JSON.parse(purchaseReceipt.outcome);
assert.deepEqual([purchase.kind, purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits, purchase.currencyRef],
  ['adventure-trade', canonicalId, stock.itemId, 'buy', 1, 120, 'adventure:coin']);
const merchant = ({ merchantOffer, merchantAccount, additionalMerchants }) => merchantOffer.terms.merchantId === canonicalId ?
  { binding: merchantOffer, account: merchantAccount } : additionalMerchants.find(row => row.binding.terms.merchantId === canonicalId);
const oldMerchant = merchant(before), exactMerchant = merchant(after);
assert.deepEqual([exactMerchant.binding.placementReference, exactMerchant.binding.terms.placementVersion,
  exactMerchant.binding.terms.stockPolicyRevision],
  [live.savedReceipts.reference, sourceVersion, desertBlacksmithStockPolicy(canonicalId)]);
const reservation = ledger.receipts.find(row => row.revision === purchaseReceipt.revision - 1);
assert.deepEqual(replayPrivateCommerceInventory(before.inventory ?? emptyStarterInventory, purchaseReceipt,
  exactMerchant.binding.terms, combinedVillagePlacementScope(scope), reservation), after.inventory);
assert.deepEqual([after.merchantAccount.wallet, exactMerchant.account.funds, exactMerchant.account.stock, after.inventory.stock[stock.itemId]],
  [before.merchantAccount.wallet - 120, oldMerchant.account.funds + 120, oldMerchant.account.stock - 1,
    (before.inventory?.stock?.[stock.itemId] ?? 0) + 1]);

assert.deepEqual([visual.site, visual.sourceVersion, visual.extension], [scope.site, sourceVersion, digest]);
assert.deepEqual(visual.views.map(({ filename, sha256 }) => [filename, sha256]),
  live.visuals.map(({ filename, sha256 }) => [filename, sha256]));
assert.ok(visual.authoredApproach && visual.originalOpenFlue && visual.originalAnvil && visual.litInterior);
assert.deepEqual(visual.views.map(({ filename }) => filename), ['grounded-approach-and-original-forge.png',
  'anvil-and-staffed-forge-interior.png', 'original-open-flue.png']);
for (const { metrics } of live.visuals) {
  assert.deepEqual([metrics.contextLost, metrics.glError, metrics.faults], [false, 0, []]);
  assert.ok(metrics.pose.onGround && !metrics.pose.creative);
  assert.ok(metrics.draws.some(row => row.hash === native.draw.vertexSha256 && row.count === native.draw.count && row.first === 0));
}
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
