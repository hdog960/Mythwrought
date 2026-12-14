import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { originalForestBathhouses } from '../../src/civilization/original-forest-bathhouses.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, intrinsicPath, visualPath, ...inputs] = process.argv.slice(2);
const terrainPaths = inputs.filter(input => input.startsWith('--terrain=')).map(input => input.slice('--terrain='.length));
const installedPaths = inputs.filter(input => input.startsWith('--installed=')).map(input => input.slice('--installed='.length));
assert.ok(builder && production && output && intrinsicPath && visualPath && terrainPaths.length && installedPaths.length &&
  [...terrainPaths, ...installedPaths].every(Boolean) && inputs.length === terrainPaths.length + installedPaths.length,
  'Pass BUILDER PRIOR_PACKET OUTPUT INTRINSIC_REPORT STOCK_VISUAL_REPORT and repeat --terrain=PATH and --installed=PATH.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(path);
  return { bytes, data: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
};
const { builderHead, builderTree, sources, inherited } = await openPinnedBuilderSources(builder);
const [{ catalog, packet, geometry }, intrinsic, visual, terrains, installed] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }),
  read(intrinsicPath), read(visualPath), Promise.all(terrainPaths.map(read)), Promise.all(installedPaths.map(read)),
]);
for (const { data } of [intrinsic, ...terrains]) assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
for (const { data } of terrains) {
  assert.deepEqual([data.site.biome, data.site.classification, data.saveUnchanged], ['enchanted-forest', 'village', true]);
}
assert.equal(visual.data.exactStockSaveAndColdReopen, true);

const payloads = new Map(), entries = [];
const historicalPayloadDirectories = { 'r1:bathhouse:enchanted-forest:small:001': 'negative743-woodland' };
const installedByVersion = new Map();
for (const report of installed) {
  const { data } = report;
  assert.deepEqual(data.errors, []);
  assert.equal(data.stage, 'original Forest bathhouse staffed, served its visitor and recovered offline');
  assert.deepEqual(data.cold, { exactLedger: true, exactWorkday: true, offline: true });
  assert.ok(data.workday.worldExact && data.workday.ticks > 0 && data.workday.citizen.actor.grounded);
  assert.equal(data.workday.citizen.intent, 'attend-bathing-court');
  assert.deepEqual([data.workday.visit.canonicalId, data.workday.visit.sourceVersion, data.workday.visit.service],
    [data.canonicalId, data.sourceVersion, 'bathhouse']);
  const controls = installedByVersion.get(data.sourceVersion) ?? [];
  controls.push(report);
  installedByVersion.set(data.sourceVersion, controls);
}

for (const { canonicalId, sourceVersion, turns, publicCell, routeOffset } of originalForestBathhouses) {
  const controls = installedByVersion.get(sourceVersion);
  if (!controls) continue;
  const sourcesForVersion = controls.map(({ data }) => data.identity.seed);
  const retained = intrinsic.data.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const matching = terrains.flatMap(terrain => terrain.data.results.filter(row => row.canonicalId === canonicalId &&
    row.sourceVersion === sourceVersion && row.state === 'native-placement').map(natural => ({ terrain, natural })));
  const scoped = matching.find(({ terrain, natural }) => controls.some(({ data }) =>
    data.stageSha256 === natural.accepted.stageSha256 && data.identity.site === terrain.data.site.id));
  assert.ok(scoped, 'No exact installed service check for the natural placement');
  const { terrain, natural } = scoped;
  const witness = visual.data.placements.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const original = sources.get(canonicalId);
  assert.ok(retained?.state === 'native-compatible');
  assert.deepEqual([retained.producer.path, retained.producer.blob, sourceVersion, retained.turns, natural.accepted.turns],
    [original.sourcePath, original.sourceBlob, original.version, turns, turns]);
  assert.deepEqual(retained.placement.orientations, [turns]);
  assert.ok(retained.nativeAccess.walkableCellsChecked > 0 && retained.nativeSnapshot);
  assert.deepEqual([retained.structuralBasis.sourceVersion, retained.structuralBasis.foundationContacts,
    retained.structuralBasis.outsidePortals], [sourceVersion, retained.placement.foundations.length, retained.placement.entrances.length]);
  assert.ok(retained.structuralBasis.exercisedFoundationCells > 0 && retained.structuralBasis.outsidePortals > 0);
  assert.deepEqual([retained.workday.occupation, retained.workday.visitor.cell, retained.workday.route, retained.workday.liveCoverage],
    ['bath-attendant', publicCell, routeOffset, true]);
  assert.deepEqual(retained.fixtureOverrides, []);
  const live = controls.find(({ data }) => data.stageSha256 === natural.accepted.stageSha256 && data.identity.site === terrain.data.site.id);
  assert.deepEqual(live.data.workday.visit.point, natural.accepted.interiors.publicCell);
  if (witness) assert.equal(witness.turns, turns);
  else assert.deepEqual([live.data.visual?.stockResident, live.data.visual?.exactConstruction, live.data.visual?.offline,
    live.data.visual?.glError, live.data.visual?.contextLost], [true, true, true, 0, false]);

  const sourceDirectory = historicalPayloadDirectories[canonicalId];
  const cached = sourceDirectory && new URL('../../assets/civilization/' + sourceDirectory + '/' + sourceVersion + '.json.gz', import.meta.url);
  const payload = cached ? gunzipSync(await readFile(cached)) :
    Buffer.from(JSON.stringify(await inherited.inspectBlueprint(canonicalId, sourceVersion)));
  const blueprint = JSON.parse(payload);
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'bathhouse']);
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
  catalog.sources.push({ ...original, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath, sourceExport: original.sourceExport,
    sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = sourceDirectory ?? 'ordinary-desert-production/services';
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: 'staffed bathing', source: retained.producer,
    nativeSnapshot: retained.nativeSnapshot, installedSeeds: sourcesForVersion, placement: retained.placement,
    native: 'sha256:' + sha(terrain.bytes) + '#' + canonicalId,
    intrinsic: 'sha256:' + sha(intrinsic.bytes) + '#' + canonicalId,
    originalVisual: 'sha256:' + sha(witness ? visual.bytes : live.bytes) + '#' + canonicalId,
    functional: 'sha256:' + sha(live.bytes) + '#' + canonicalId,
    historicFunctional: controls.filter(report => report !== live).map(report => 'sha256:' + sha(report.bytes) + '#' + canonicalId) });
}
assert.equal(entries.length, installedByVersion.size);
const outcome = await writeOriginalServiceProduction({ output: resolve(output), builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...outcome, milliseconds: Math.round(performance.now() - began) }));
