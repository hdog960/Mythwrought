import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, mode, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && !extra.length && (mode === undefined || mode === '--medium'),
  'Pass the pinned Builder, current catalog and fresh private packet directory [--medium]');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function proof(name) {
  const bytes = await readFile(new URL(name, evidence));
  const raw = name.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { data: JSON.parse(raw), digest: sha(bytes), rawDigest: sha(raw) };
}
async function qualifyLarge() {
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
  const { builderHead, builderTree } = pinned;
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
  return { pinned, canonicalId, sourceVersion, native, fixture, installed, visual, classes: ['town'], previous: 200 };
}

async function qualifyMedium() {
  const canonicalId = 'r3:watchtower:temperate:medium:1';
  const sourceVersion = 'ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d';
  const optical = 'temperate-medium-watchtower-v1272-optics/';
  const [pinned, native, fixture, installed, visual, first, detail] = await Promise.all([
    openPinnedBuilderSources(builder), proof('original-temperate-medium-watchtower-compact-native.json'),
    proof('original-temperate-medium-watchtower-native-v12-fixture.json.gz'),
    proof('original-temperate-medium-watchtower-v1272-stock-compact.json'), proof(optical + 'canonical-review.json'),
    proof(optical + 'optics-capture.json'), proof(optical + 'optics-detail-capture.json'),
  ]);
  const witness = native.data.result, run = installed.data;
  const { identity, placement, paving } = fixture.data;
  const receipts = [sha(placement), sha(paving)];
  assert.equal(fixture.digest, '1f180c161a2752cd33f632e5e90bffe40dc7c8ac09bd85d55a7c302a64fec1e8');
  assert.deepEqual([native.data.builderHead, native.data.builderTree, witness.canonicalId, witness.version],
    [pinned.builderHead, pinned.builderTree, canonicalId, sourceVersion]);
  assert.deepEqual([witness.scope, witness.origin, witness.turns, witness.priorRows, witness.sourceRows, witness.foundationCells],
    [identity, [-440, 8, -1046], 0, 2628, 4470, 749]);
  assert.ok(witness.exactPriorOwners && witness.navigation.ok && witness.navigation.positions === 53);
  assert.ok(witness.navigation.forward.ok && witness.navigation.reverse.ok && consecutiveVillageRoadStages(placement, paving, identity));
  const { stage } = openVillagePlacementStage(paving, identity);
  const tower = stage.plots.find(row => row.canonicalId === canonicalId);
  assert.deepEqual(run.city, tower);
  assert.equal(tower.sourceVersion, sourceVersion);
  assert.deepEqual([run.identity, run.cityStages, run.errors, run.pass, run.nativeAndInstalledRows, run.cold.revision,
    run.cold.receipts[1], run.cold.legacySchema1Unchanged], [identity, receipts, [], true, 4470, 6, receipts, true]);
  assert.equal(run.walk.completed.length, 53);
  assert.ok(run.olderRefusal.includes('Expanded construction needs its exact current save before play'));
  assert.equal(detail.data.reverse.completed.length, 52);
  assert.equal(detail.data.reverse.blocked, undefined);
  for (const { data } of [first, detail]) {
    assert.deepEqual([data.identity, data.tower, data.runtime, data.priorSha256, data.errors, data.pass, data.sourceStoresUnchanged],
      [identity, tower, run.runtime.current, installed.rawDigest, [], true, true]);
  }
  assert.deepEqual([visual.data.identity, visual.data.tower, visual.data.reviewed, visual.data.captureReports, visual.data.installed],
    [identity, tower, true, [first.digest, detail.digest], installed.digest]);
  const views = ['entrance-frame-and-footing', 'rear-foundation', 'stair-close-ascent', 'lookout-and-static-signal'];
  assert.deepEqual(visual.data.views.map(view => view.id), views);
  for (const view of visual.data.views) {
    const capture = [...first.data.captures, ...detail.data.captures].find(row => row.view.id === view.id);
    const picture = await readFile(new URL(optical + view.file, evidence));
    assert.deepEqual([sha(picture), capture.sha256, capture.observed.framebuffer, capture.observed.glError,
      capture.observed.contextLost, capture.observed.faults], [view.sha256, view.sha256, [596, 369], 0, false, []]);
  }
  return { pinned, canonicalId, sourceVersion, native, fixture, installed, visual, classes: ['city'], previous: 201 };
}

const { pinned, canonicalId, sourceVersion, native, fixture, installed, visual, classes, previous } =
  await (mode === '--medium' ? qualifyMedium() : qualifyLarge());
const { builderHead, builderTree, inherited, sources } = pinned;
const source = sources.get(canonicalId);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, previous);
assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId) && !Object.hasOwn(geometry, sourceVersion));
const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, source);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.type], [sourceVersion, canonicalId, 'watchtower']);
const signal = blueprint.features.find(({ name }) => name === 'static observation signal mount');
assert.ok(signal?.assetRef === null && signal.unresolvedDependency);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath,
  sourceExport: source.sourceExport, sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const reference = digest => 'sha256:' + digest + '#' + canonicalId;
const candidate = { canonicalId, sourceVersion, turns: 0, classes, role: 'original public lookout',
  source: { path: source.sourcePath, blob: source.sourceBlob }, placement: originalModulePlacement(blueprint, sourceVersion, 'temperate'),
  native: reference(native.digest), placementReceipt: reference(fixture.digest), functional: reference(installed.digest),
  originalVisual: reference(visual.digest), signal: 'static original mount' };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, priorProductionVersions: previous, archiveReads: Number(archiveRead) }));
