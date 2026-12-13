import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { review as snowReview } from '../../assets/civilization/seed38612-v55-snow/review.mjs';
import { review as desertReview } from '../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, production, output, family, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && !extra.length && (family === undefined || family === '--lodging'));
const lodging = family === '--lodging';
const review = lodging ? desertReview : snowReview;
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const originalDirectory = lodging ? 'negative1247-v55-eastern-desert-town' : 'seed38612-v55-snow';
const sourceAssets = new URL('../../assets/civilization/' + originalDirectory + '/', import.meta.url);
const { builderHead, builderTree, sources } = await openPinnedBuilderSources(builder);
const { pins: prior } = await import(pathToFileURL(resolve(production, 'catalog-pins.mjs')));
const [catalogBytes, approvalBytes, scopedBytes, nativeBytes, installedBytes, stableBytes] = await Promise.all([
  readFile(resolve(production, 'catalog.json.gz')).then(gunzipSync),
  readFile(resolve(production, 'production-approvals.json.gz')).then(gunzipSync),
  readFile(new URL('catalog.json.gz', sourceAssets)).then(gunzipSync),
  readFile(new URL(lodging ? '2026-12-13/ordinary-selected-snow-siltarch-native-first.json.gz' :
    '2026-12-13/ordinary-selected-snow-community-services-native.json.gz', evidence)),
  readFile(new URL(lodging ? '2026-12-13/ordinary-siltarch-paid-lodging-installed.json' :
    '2026-12-13/ordinary-snow-services-representative-installed.json', evidence)),
  readFile(new URL('2026-12-12/v758-snow-resident-shelter-stock.json', evidence)),
]);
assert.deepEqual([builderHead, catalogBytes.length, sha(catalogBytes), approvalBytes.length, sha(approvalBytes)],
  [prior.expectedBuilderHead, prior.expectedIndexBytes, prior.expectedIndexSha256, prior.expectedApprovalBytes, prior.expectedApprovalSha256]);
assert.deepEqual([scopedBytes.length, sha(scopedBytes)], [review.indexBytes, review.indexSha256]);
const catalog = JSON.parse(catalogBytes), packet = JSON.parse(approvalBytes), scoped = JSON.parse(scopedBytes);
const native = JSON.parse(gunzipSync(nativeBytes)), installed = JSON.parse(installedBytes), shelter = JSON.parse(stableBytes);
assert.equal(catalog.geometry.builderTree, builderTree);
assert.equal(packet.indexSha256, sha(catalogBytes));
assert.deepEqual([native.builderHead, native.builderTree, scoped.geometry.builderHead, scoped.geometry.builderTree],
  [builderHead, builderTree, builderHead, builderTree]);
assert.deepEqual(installed.errors, []);
const siltarch = 'r1:inn:desert:small:003';
if (lodging) {
  assert.equal(installed.stage, 'original Siltarch paid lodging and one-time rest recovered offline');
  const paid = JSON.parse(installed.checkIn.receipt.outcome), rest = JSON.parse(installed.rest.receipt.outcome);
  assert.deepEqual([paid.canonicalId, rest.canonicalId], [siltarch, siltarch]);
  assert.deepEqual([paid.kind, rest.kind, paid.room, rest.room, paid.units, installed.checkIn.exactPurse],
    ['lodging-check-in', 'lodging-rest', 'west-sleeping', 'west-sleeping', 120, 880]);
  assert.equal(paid.stayRevision, rest.stayRevision);
  assert.ok(installed.rest.exactCold && installed.rest.wrongRoomRefused && installed.rest.repeatRefused);
} else {
  assert.equal(installed.stage, 'representative installed Snow workday, service and cold recovery verified');
  assert.deepEqual(installed.scope, review.scope);
  assert.deepEqual(installed.receipts, { placementSha256: review.placementSha256, pavedStageSha256: review.pavedStageSha256 });
  assert.ok(installed.barnStance.onGround && installed.bathStance.onGround && installed.grain.restock.cycle > 0);
  assert.equal(installed.grain.restock.merchantId, 'r1:farm-barn:snow:small:001');
  assert.equal(installed.grain.inventory.stock['artifice:material:threshed-grain'], 1);
  assert.equal(installed.grain.account.wallet, 880);
  assert.ok(shelter.exactColdOffline && shelter.shelter.untamedRefused && shelter.shelter.exactOfflineOwnership);
}
const policies = new Map(lodging ? [[siltarch, { role: 'staffed paid lodging', proof: installedBytes }]] : [
  ['r1:farm-barn:snow:small:001', { role: 'food production and stocked commerce', proof: installedBytes, actor: 'barn-worker' }],
  ['r1:bathhouse:snow:small:001', { role: 'staffed bathing', proof: installedBytes, actor: 'bath-attendant' }],
  [shelter.shelter.stable.canonicalId, { role: 'owned livestock shelter', proof: stableBytes }],
]);
const geometry = { ...prior.geometry }, payloads = new Map(), entries = [];
for (const row of native.results) {
  const { canonicalId, sourceVersion, turns } = row;
  const policy = policies.get(canonicalId);
  if (lodging && !policy) continue;
  const original = sources.get(canonicalId);
  const reviewed = review.selection.find(plot => plot.canonicalId === canonicalId);
  const source = scoped.sources.find(copy => copy.canonicalId === canonicalId);
  const record = scoped.geometry.records.find(copy => copy.canonicalId === canonicalId);
  assert.ok(policy && row.state === 'native-compatible' && row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0);
  assert.deepEqual([sourceVersion, row.producer.path, row.producer.blob, turns],
    [original.version, original.sourcePath, original.sourceBlob, reviewed.turns]);
  assert.equal(sourceVersion, reviewed.sourceVersion);
  assert.deepEqual(row.placement.orientations, [turns]);
  assert.equal(row.fixtureOverrides.length, 0);
  if (lodging) {
    assert.equal(sourceVersion, installed.sourceVersion);
    assert.ok(row.originalWitness && row.rooms.length === 3 && row.rooms.every(room => room.route.length > 1));
  } else {
    assert.equal(row.structuralBasis.foundationContacts, row.placement.foundations.length);
    assert.equal(row.structuralBasis.outsidePortals, row.placement.entrances.length);
    assert.ok(row.structuralBasis.exercisedFoundationCells > 0 && row.structuralBasis.outsidePortals > 0);
    if (policy.actor) assert.equal(row.workday.occupation, policy.actor);
    else assert.deepEqual([sourceVersion, turns], [shelter.shelter.stable.sourceVersion, shelter.shelter.stable.turns]);
  }

  const payload = gunzipSync(await readFile(new URL(sourceVersion + '.json.gz', sourceAssets)));
  assert.deepEqual([record.bytes, record.version, source.version, JSON.parse(payload).id, sha(payload)],
    [payload.length, sourceVersion, sourceVersion, canonicalId, sourceVersion]);
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));
  assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
  geometry[sourceVersion] = originalDirectory;
  catalog.sources.push(source);
  catalog.geometry.records.push(record);
  payloads.set(sourceVersion, payload);
  const originalVisual = lodging ? 'sha256:' + sha(await readFile(resolve(builder, 'docs/building-pool/unified', original.visualEvidence))) : null;
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: policy.role,
    ...(lodging ? { originalWitness: row.originalWitness, guestRooms: row.rooms.length } : { structuralBasis: row.structuralBasis }),
    native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId,
    functional: 'sha256:' + sha(policy.proof), ...(originalVisual ? { originalVisual } : {}), nativeSnapshot: row.nativeSnapshot,
    source: row.producer, placement: row.placement });
}
assert.equal(entries.length, policies.size);
const before = packet.admissions.length;
const decisions = entries.map(({ placement, ...entry }) => ({ ...entry, placementContractSha256: sha(JSON.stringify(placement)) }));
const decision = JSON.stringify({ schema: 'mythwrought.original-service-production.v1', builderHead, builderTree,
  priorProductionVersions: before, newlyAdmitted: decisions.length, entries: decisions }, null, 2) + '\n';
const index = JSON.stringify(catalog);
packet.indexSha256 = sha(index);
for (const entry of entries) {
  packet.admissions.push({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion,
    settlements: entry.classes, placement: entry.placement, receipts: {
      structural: entry.native, functional: entry.functional, visual: entry.originalVisual ?? entry.functional, placement: entry.native,
      approval: 'sha256:' + sha(decision) + '#' + entry.canonicalId,
    } });
}
const approvals = JSON.stringify(packet);
const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index), expectedIndexSha256: sha(index),
  expectedApprovalBytes: Buffer.byteLength(approvals), expectedApprovalSha256: sha(approvals), geometry };
let geometryReads = 0;
const reopened = await openProductionBoundedSettlementCatalog('http://localhost/original-services/', { ...pins, createBuildingCatalog,
  fetchGeometry(url) {
    const name = url.pathname.split('/').at(-1);
    if (name === 'catalog.json') return new Response(index);
    if (name === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    return new Response(payloads.get(name.slice(0, -5)));
  },
});
assert.equal(reopened.qualifiedVersions, before + entries.length);
assert.equal(reopened.catalog.query({}).length, 3030);
assert.equal(geometryReads, 0);
for (const entry of entries) assert.ok(await reopened.catalog.inspectPlacementSource(entry.canonicalId, entry.sourceVersion));
assert.equal(geometryReads, entries.length);
await mkdir(output);
await Promise.all([writeFile(resolve(output, 'catalog.json.gz'), gzipSync(index)),
  writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(approvals)),
  writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n'),
  writeFile(resolve(output, 'decision.json'), decision)]);
console.log(JSON.stringify({ newlyAdmitted: entries.length, qualifiedVersions: reopened.qualifiedVersions,
  geometryReads, milliseconds: Math.round(performance.now() - started), decisionSha256: sha(decision) }));
