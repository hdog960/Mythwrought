import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { brassfanWorkplace } from '../../src/civilization/brassfan-reception.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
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
const { canonicalId, sourceVersion, turns } = brassfanWorkplace;
const prefix = 'original-brassfan-v1260-copperfold-';
const [pinned, native, fixture, booked, cold, first, supplemental, visual] = await Promise.all([
  openPinnedBuilderSources(builder), proof('mythwrought-v1196-original-inn-cohort-1-native.json.gz'),
  proof('original-brassfan-saltwind-v120-copperfold-native.json.gz'), proof(prefix + 'stock-booked.json.gz'),
  proof(prefix + 'cold-rest.json.gz'), proof(prefix + 'visual-attempt-01.json.gz'),
  proof(prefix + 'visual-supplement-installed.json.gz'), proof(prefix + 'canonical-visual-review.json'),
]);
const { builderHead, builderTree, sources } = pinned;
const source = sources.get(canonicalId);
const row = native.data.results.find(candidate => candidate.canonicalId === canonicalId);
assert.deepEqual([native.data.builderHead, native.data.builderTree, row.state, row.sourceVersion, row.turns, row.producer,
  row.placement.orientations, row.fixtureOverrides], [builderHead, builderTree, 'native-compatible', sourceVersion, turns,
  { path: source.sourcePath, blob: source.sourceBlob }, [turns], []]);
assert.ok(row.originalWitness && row.nativeSnapshot && row.reception.verifiedMovementTicks.every(ticks => ticks > 0));
const { qualification, placement, paving } = fixture.data;
const { scope, placementSha256, pavingSha256 } = qualification;
assert.deepEqual(scope, { seed: 1417612859, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1417612859:1:5' });
assert.deepEqual([sha(placement), sha(paving), qualification.builderHead, qualification.builderTree],
  [placementSha256, pavingSha256, builderHead, builderTree]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots.find(plot => plot.canonicalId === canonicalId),
  { canonicalId, sourceVersion, origin: [1193, 10, 4257], turns });
assert.ok(qualification.rooms.length === 3 && qualification.rooms.every(room => room.forward.ok && room.reverse.ok));
const release = '20261214-return-mark-and-ochrehollow-rc1';
for (const { data } of [booked, cold, first, supplemental]) {
  assert.deepEqual([data.scope, data.release, data.fixtureSha256, data.receipts, data.errors, data.render],
    [scope, release, fixture.digest, [placementSha256, pavingSha256], [], { glError: 0, contextLost: false, offline: true }]);
}
assert.equal(booked.data.stage, 'stock Brassfan check-in and wrong-room refusal verified');
assert.equal(cold.data.stage, 'cold Brassfan rest and detached offline receipt equality verified');
assert.deepEqual([booked.data.lodging.walletBefore, booked.data.lodging.walletAfter,
  booked.data.lodging.wrongRooms.map(room => [room.id, room.refused]), cold.data.stockReportSha256,
  cold.data.coldEntitlementSha256, cold.data.lodging.exactColdEntitlement, cold.data.lodging.repeatRefused],
[880, 760, [['middle-guest', true], ['east-guest', true]], booked.rawDigest,
  sha(booked.data.lodging.ledgerAfterBooking), true, true]);
assert.deepEqual([visual.data.scope, visual.data.release, visual.data.fixtureSha256, visual.data.firstCaptureSha256,
  visual.data.supplementalCaptureSha256, visual.data.reviewed, supplemental.data.exactPaidLedgerAndRefusalsRetained],
[scope, release, fixture.digest, first.digest, supplemental.digest, true, true]);
assert.deepEqual(visual.data.views.map(view => view.id), ['front-west-complete', 'rear-east-day',
  'west-guest-complete', 'middle-guest-complete', 'east-guest-complete', 'staffed-reception', 'courtyard-lantern']);
for (const view of visual.data.views) {
  const capture = view.capture === 'supplement' ? supplemental : first;
  const image = capture.data.visual.find(item => item.id === view.id);
  const directory = view.capture === 'supplement' ? 'visual-supplement' : 'visual-attempt-01';
  const png = await readFile(new URL('brassfan-v1260-copperfold-' + directory + '/' + view.filename, evidence));
  assert.deepEqual([image.filename, image.sha256, sha(png), png.readUInt32BE(16), png.readUInt32BE(20),
    image.pose.onGround, image.pose.creative], [view.filename, view.sha256, view.sha256, 932, 430, true, false]);
}
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, 199);
assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId) && !Object.hasOwn(geometry, sourceVersion));
const directory = 'seed30231-v55-brassfan';
const payload = gunzipSync(await readFile(new URL('../../assets/civilization/' + directory + '/' + sourceVersion + '.json.gz', import.meta.url)));
const blueprint = JSON.parse(payload);
assert.deepEqual([source.version, sha(payload), blueprint.id, blueprint.category], [sourceVersion, sourceVersion, canonicalId, 'inn']);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath,
  sourceExport: source.sourceExport, sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = directory;
const reference = digest => 'sha256:' + digest + '#' + canonicalId;
const candidate = { canonicalId, sourceVersion, turns, classes: ['village'], role: 'staffed original paid lodging',
  source: row.producer, placement: row.placement, originalWitness: row.originalWitness, nativeSnapshot: row.nativeSnapshot,
  stockCheckIn: reference(booked.digest), native: reference(native.digest), placementReceipt: reference(fixture.digest),
  functional: reference(cold.digest), originalVisual: reference(visual.digest) };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, priorProductionVersions: 199, geometryTransfersReused: 1 }));
