import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && !extra.length, 'Pass the pinned Builder, current catalog and fresh private packet directory');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function proof(name) {
  const bytes = await readFile(new URL(name, evidence));
  const raw = name.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { data: JSON.parse(raw), digest: sha(bytes), rawDigest: sha(raw) };
}
const canonicalId = 'r3:watchtower:temperate:large:1';
const sourceVersion = '4eacfe7051512366eb44bd8cb1b0ded4b6c3b8337cfd89a66e3000a1fb26a17b';
const scope = { seed: -1777979795, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1777979795:-4:-2' };
const tower = { canonicalId, sourceVersion, origin: [-2707, 10, -1098], turns: 0 };
const prefix = 'original-temperate-watchtower-v1268-';
const [pinned, native, fixture, installed, visual, firstViews, detailViews] = await Promise.all([
  openPinnedBuilderSources(builder), proof('original-temperate-watchtower-expanded-native.json'),
  proof('original-temperate-watchtower-expanded-stock-fixture.json.gz'), proof(prefix + 'stock-and-cold.json.gz'),
  proof(prefix + 'canonical-visual-review.json'), proof(prefix + 'optics/capture-report.json.gz'),
  proof(prefix + 'optics-detail/capture-report.json.gz'),
]);
const { builderHead, builderTree, inherited, sources } = pinned;
const source = sources.get(canonicalId);
assert.deepEqual([native.data.builderHead, native.data.builderTree, native.data.canonicalId, native.data.version],
  [builderHead, builderTree, canonicalId, sourceVersion]);
assert.deepEqual(native.data.originalOwners, { manual14: 2628, pack3: 65, pack2: 28, base: 644, pack5: 0 });
const [observation] = native.data.observations;
assert.deepEqual([observation.scope, observation.origin, observation.turns, observation.foundationCells,
  observation.state, observation.publicEntrance], [scope, tower.origin, 0, 901, 'original-observation-route-native', true]);
assert.ok(observation.navigation.ok && observation.navigation.forward.reached === 65 && observation.navigation.reverse.reached === 65);
const { placement, paving } = fixture.data;
const receipts = [sha(placement), sha(paving)];
assert.equal(receipts[0], observation.exactStageSha256);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots, [tower]);
const stock = installed.data;
assert.deepEqual([stock.identity, stock.tower, stock.fixtureSha256, stock.receipts, stock.errors, stock.originalRows,
  stock.placedRevision, stock.cold.revision, stock.cold.receipts, stock.cold.exactOriginalRows, stock.originalSignal,
  stock.ordinaryTownQualified], [scope, tower, fixture.digest, receipts, [], 2628, 2, 3, receipts, 2628, 'static original mount', false]);
assert.equal(stock.runtime.manifest, '425aba44cb1177ebbd8239948b25bcf9adceb817f46623fddf199520e9f31e0d');
for (const { positions } of [stock.forward, stock.reverse]) {
  assert.equal(positions.length, 75);
  assert.ok(positions.every(({ reached }) => reached));
}
assert.deepEqual([visual.data.scope, visual.data.tower, visual.data.installedProofSha256, visual.data.receipts,
  visual.data.runtimeManifest, visual.data.reviewed], [scope, tower, installed.digest, receipts, stock.runtime.manifest, true]);
assert.deepEqual(visual.data.captureReports, [firstViews.digest, detailViews.digest]);
for (const { data } of [firstViews, detailViews]) {
  assert.deepEqual([data.identity, data.tower, data.runtime, data.priorSha256, data.errors, data.pass, data.sourceStoresUnchanged],
    [scope, tower, stock.runtime, installed.rawDigest, [], true, true]);
}
assert.deepEqual(visual.data.views.map(view => view.id), ['front-south', 'rear-foundation', 'stair-treads', 'static-signal-anchor', 'lookout']);
for (const view of visual.data.views) {
  assert.match(view.file, /^(?:[a-z\d-]+\/)?[a-z\d-]+\.png$/);
  const image = await readFile(new URL(view.file, evidence));
  const size = view.id === 'lookout' ? [844, 390] : [932, 430];
  assert.deepEqual([sha(image), image.subarray(0, 8).toString('hex'), image.readUInt32BE(16), image.readUInt32BE(20)],
    [view.sha256, '89504e470d0a1a0a', ...size]);
  if (view.id === 'lookout') continue;
  const captured = [firstViews, detailViews].flatMap(({ data }) => data.captures).find(row => row.view.id === view.id);
  assert.ok(captured?.observed.pose.onGround && !captured.observed.pose.creative);
  assert.deepEqual([captured.sha256, captured.observed.framebuffer, captured.observed.glError,
    captured.observed.contextLost, captured.observed.faults], [view.sha256, [596, 369], 0, false, []]);
}
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, 200);
assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId) && !Object.hasOwn(geometry, sourceVersion));
const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, source);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.type], [sourceVersion, canonicalId, 'watchtower']);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath,
  sourceExport: source.sourceExport, sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const reference = digest => 'sha256:' + digest + '#' + canonicalId;
const candidate = { canonicalId, sourceVersion, turns: 0, classes: ['town'], role: 'original public lookout',
  source: { path: source.sourcePath, blob: source.sourceBlob }, placement: originalModulePlacement(blueprint, sourceVersion, 'temperate'),
  native: reference(native.digest), placementReceipt: reference(fixture.digest), functional: reference(installed.digest),
  originalVisual: reference(visual.digest), signal: 'static original mount' };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, priorProductionVersions: 200, archiveReads: Number(archiveRead) }));
