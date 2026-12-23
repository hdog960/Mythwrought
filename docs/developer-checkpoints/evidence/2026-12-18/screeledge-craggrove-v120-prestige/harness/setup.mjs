// Screeledge Switchback Stone Baths (r1:bathhouse:mountain:small:001) by the detached Prestige receiver on the
// pristine stock v120 Craggrove before-image. Independent in-memory clones only; no player saves, no repo writes,
// no Earthworks permit, no approach fill, no biome generator change. Output: plan, stage pair and the browser input.
// Shared setup. Usage: REPO=<prestige scratch> CANON=<canonical checkout> node run.mjs OUT_DIR
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
const { REPO: R, CANON: C } = process.env;
assert.ok(R && C);
const imp = p => import(R + '/' + p);
const sha = b => createHash('sha256').update(b).digest('hex');
const digest = v => sha(JSON.stringify(v));
const report = { receiver: R, canonical: C, label: 'prestige (detached receiver, developer-only)', timings: {} };
const t = () => performance.now();
const region = (process.env.REGION ?? '9,8').split(',').map(Number);
const scope = { site: 'civ:surface-v1:167826651:' + region.join(':'), seed: 167826651, generator: 'mythwrought-world-ascension-v120' };
// The pristine before-image is the untouched world save; the native pair is read only for that world image.
const nativeScope = { site: 'civ:surface-v1:167826651:9:8', seed: 167826651, generator: 'mythwrought-world-ascension-v120' };
const canonicalId = 'r1:bathhouse:mountain:small:001';
const sourceVersion = '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954';
const pose = { origin: [7356, 18, 6474], turns: 0 };

// 1. Pristine before-image: the "before" of the archived native pair, which is the untouched stock world.
const archive = await readFile(C + '/docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/native-stage-pair.json.gz');
assert.equal(sha(archive), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
const { placement: nativePlacement } = JSON.parse(gunzipSync(archive));
const { openVillagePlacementStage, consecutiveVillageRoadStages } = await imp('src/civilization/placement-stage.mjs');
const before = openVillagePlacementStage(nativePlacement, nativeScope).stage.before;
assert.equal(JSON.parse(before.base[0]).edits.length, 0, 'before-image is not pristine');
assert.equal(before.pack2[0], null);
// The native stage stored its before without the (empty) pack3 owner; the Prestige receiver reads that owner too.
const { draftVillagePlacementStorage, readVillagePlacementSave } = await imp('src/civilization/placement-save-repair.mjs');
const owners = { includePack3: true };
const image = readVillagePlacementSave(draftVillagePlacementStorage(scope.seed, before), scope.seed, owners);
assert.deepEqual(image.pack3, [null, null]);
const { pack3: _empty, ...withoutPack3 } = image;
assert.equal(JSON.stringify(withoutPack3), JSON.stringify(before), 'receiver read-back differs from the stock before-image');
const beforeSha256 = digest(image);
report.before = { sha256: beforeSha256, nativeBeforeSha256: digest(before), edits: 0, pack2: null, pack3: 'empty owner added',
  source: 'native-stage-pair.json.gz#placement.before (untouched stock v120 world)' };

// 2. Exact original through the repo's reviewed seed180-mountain packet (payload authenticated at its Builder pin).
const prefix = 'assets/civilization/seed180-mountain/';
const payloadBytes = gunzipSync(await readFile(R + '/' + prefix + sourceVersion + '.json.gz'));
assert.equal(sha(payloadBytes), sourceVersion);
assert.deepEqual(payloadBytes, gunzipSync(await readFile(C + '/' + prefix + sourceVersion + '.json.gz')));
const { review } = await imp(prefix + 'review.mjs');
const { openReviewedBoundedSettlementCatalog } = await imp('src/civilization/bounded-building-source.mjs');
const { createBuildingCatalog, buildHearthsDoorSuccessor } = await imp('assets/civilization/seed42/catalog-runtime.mjs');
const fetchGeometry = async url => {
  const path = new URL(url).pathname.replace('/assets/civilization/', '');
  try { return new Response(gunzipSync(await readFile(R + '/assets/civilization/' + path + '.gz'))); }
  catch { return new Response(null, { status: 404 }); }
};
const reviewed = await openReviewedBoundedSettlementCatalog(new URL('http://localhost/' + prefix), {
  expectedBuilderHead: review.builderHead, expectedScope: review.scope, expectedIndexBytes: review.indexBytes,
  expectedIndexSha256: review.indexSha256, expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
  approvalName: review.approvalName, createBuildingCatalog, fetchGeometry });
const stockEntry = reviewed.catalog.get(canonicalId);
assert.equal(stockEntry?.sourceVersion, sourceVersion);
export const samePose = p => JSON.stringify(p.origin) === JSON.stringify(pose.origin) && p.turns === pose.turns;
const detached = Object.freeze({
  get: id => id === canonicalId ? stockEntry : null,
  query: () => [],
  loadBlueprint: async (id, { settlement, version } = {}) => id === canonicalId && settlement === 'village' && version === sourceVersion
    ? reviewed.catalog.loadBlueprint(id, { settlement, version }) : null,
  planPlacement: (id, p, terrain) => id === canonicalId && p.settlement === 'village' && p.version === sourceVersion && samePose(p)
    ? reviewed.catalog.planPlacement(id, p, terrain) : null,
});
assert.deepEqual(Buffer.from(JSON.stringify(await detached.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }))), payloadBytes);
report.original = { canonicalId, sourceVersion, builderHead: review.builderHead, contract: stockEntry.placement };

// 3. Independent clones of the before-image, mounted the stock way.
const { openM2World, planM2WorldChoice } = await imp('src/manual-biomes/m2-runtime-bridge.mjs');
const { mountSettlementConstruction } = await imp('src/civilization/settlement-materializer.mjs');
const { discoverSettlementSite, readSettlementPlotBearing, settlementCellProtected } = await imp('src/civilization/site-discovery.mjs');
function clone() {
  const port = draftVillagePlacementStorage(scope.seed, image);
  const { world, source } = openM2World(port, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, port, owners);
  assert.equal(digest(readVillagePlacementSave(port, scope.seed, owners)), beforeSha256);
  const site = discoverSettlementSite(world, ...region);
  assert.deepEqual([site.id, site.classification, site.biome], [scope.site, 'village', 'mountain']);
  return { world, port, site, read: () => readVillagePlacementSave(port, scope.seed, owners) };
}
const reservedAt = world => (...at) => Boolean(settlementCellProtected(world, ...at) || world.getPack2State(...at));


export { assert, sha, digest, imp, R, C, scope, canonicalId, sourceVersion, pose, image, beforeSha256, review, reviewed, stockEntry,
  buildHearthsDoorSuccessor, clone, reservedAt, report };
