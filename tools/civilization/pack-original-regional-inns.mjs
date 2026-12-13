import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, installedPath, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && nativePath && installedPath && !extra.length,
  'Pass the pinned Builder, prior packet, new output, native room checks and installed lodging evidence');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, sources } = await openPinnedBuilderSources(builder);
const { pins: prior } = await import(pathToFileURL(resolve(production, 'catalog-pins.mjs')));
const [catalogBytes, approvalBytes, nativeBytes, installedBytes] = await Promise.all([
  readFile(resolve(production, 'catalog.json.gz')).then(gunzipSync),
  readFile(resolve(production, 'production-approvals.json.gz')).then(gunzipSync),
  readFile(nativePath), readFile(installedPath),
]);
assert.deepEqual([builderHead, catalogBytes.length, sha(catalogBytes), approvalBytes.length, sha(approvalBytes)],
  [prior.expectedBuilderHead, prior.expectedIndexBytes, prior.expectedIndexSha256, prior.expectedApprovalBytes, prior.expectedApprovalSha256]);
const catalog = JSON.parse(catalogBytes), packet = JSON.parse(approvalBytes);
const native = JSON.parse(nativePath.endsWith('.gz') ? gunzipSync(nativeBytes) : nativeBytes);
const installed = JSON.parse(installedBytes);
assert.deepEqual([native.builderHead, native.builderTree, catalog.geometry.builderTree, packet.indexSha256],
  [builderHead, builderTree, builderTree, sha(catalogBytes)]);
assert.equal(installed.stage, 'original Brookrail worker supplied grain, traded and recovered offline');
assert.deepEqual(installed.errors, []);
const representative = originalRegionalInns.find(inn => inn.key === 'spinnerbrook');
const lodging = installed.lodging;
assert.deepEqual([lodging.canonicalId, lodging.sourceVersion, lodging.guestRooms, lodging.spent, lodging.wallet],
  [representative.canonicalId, representative.sourceVersion, representative.rooms.length, 120, 760]);
assert.ok(lodging.exactCold && lodging.wrongRoomRefused && lodging.repeatRefused);

const geometry = { ...prior.geometry }, payloads = new Map(), entries = [];
const priorSpinnerbrook = 'negative88-temperate';
const archived = new URL('../../assets/civilization/' + priorSpinnerbrook + '/', import.meta.url);
for (const inn of originalRegionalInns) {
  const { canonicalId, sourceVersion, turns } = inn;
  const row = native.results.find(entry => entry.canonicalId === canonicalId);
  const source = sources.get(canonicalId);
  assert.deepEqual([row.state, row.sourceVersion, row.turns, row.producer.path, row.producer.blob],
    ['native-compatible', sourceVersion, turns, source.sourcePath, source.sourceBlob]);
  assert.equal(source.version, sourceVersion);
  assert.ok(row.originalWitness && row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0);
  assert.equal(row.reception.liveCoverage, true);
  assert.deepEqual([row.reception.fixture, row.reception.publicCell, row.reception.route], [inn.fixture, inn.publicCell, inn.route]);
  assert.ok(row.reception.verifiedMovementTicks.every(ticks => ticks > 0));
  assert.equal(row.rooms.length, inn.rooms.length);
  assert.ok(row.rooms.every(room => room.route.length > 1 && inn.rooms.some(entry => entry.id === room.room && entry.variant === room.bedVariant)));
  assert.deepEqual(row.placement.orientations, [turns]);
  assert.equal(row.fixtureOverrides.length, 0);
  assert.equal(row.compactPack1Sections.length, 0);
  assert.equal(row.roofAlignment?.indexedBytes, undefined);
  const reused = canonicalId === representative.canonicalId;
  const payload = gunzipSync(await readFile(reused ? new URL(sourceVersion + '.json.gz', archived) :
    resolve(nativePath + '.geometry', sourceVersion + '.json.gz')));
  const blueprint = JSON.parse(payload);
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'inn']);
  assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = reused ? priorSpinnerbrook : 'ordinary-desert-production/services';
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: 'staffed paid lodging',
    originalWitness: row.originalWitness, guestRooms: row.rooms.length, nativeSnapshot: row.nativeSnapshot,
    native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId, functional: 'sha256:' + sha(installedBytes) + '#' + representative.canonicalId,
    source: row.producer, placement: row.placement });
}
const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...outcome, milliseconds: Math.round(performance.now() - started) }));
