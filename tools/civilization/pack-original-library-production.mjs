import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, transferDirectory, courseFile, installedFile, visualFile, ...terrainFiles] = process.argv.slice(2);
assert.ok(builder && production && output && transferDirectory && courseFile && installedFile && visualFile &&
  terrainFiles.length >= 2 && terrainFiles.length <= 4 && new Set(terrainFiles).size === terrainFiles.length,
'Pass BUILDER PRODUCTION OUTPUT TRANSFER_DIRECTORY COURSE INSTALLED VISUAL and two to four independent City terrain reports.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (bytes, id) => 'sha256:' + sha(bytes) + '#' + id;
const [courseBytes, installedBytes, visualBytes, ...terrainBytes] = await Promise.all(
  [courseFile, installedFile, visualFile, ...terrainFiles].map(path => readFile(path)));
const course = JSON.parse(courseBytes), installed = JSON.parse(installedBytes), visual = JSON.parse(visualBytes);
const terrain = terrainBytes.map(bytes => ({ bytes, data: JSON.parse(bytes) }));
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([course.builderHead, course.builderTree], [builderHead, builderTree]);
assert.ok(terrain.every(({ data }) => data.builderHead === builderHead && data.builderTree === builderTree && data.saveUnchanged &&
  data.site.biome === 'desert' && settlementClassForSite(data.site.id) === 'city' && data.results.length <= 8));
assert.ok(new Set(terrain.map(({ data }) => data.seed)).size >= 2);
assert.ok(course.results.length > 0 && course.results.length <= 8 && new Set(course.results.map(row => row.canonicalId)).size === course.results.length);
const representative = course.results.find(row => row.canonicalId === installed.canonicalId);
assert.equal(representative?.state, 'native-workday');
assert.deepEqual([installed.canonicalId, installed.sourceVersion, installed.stageSha256, installed.identity.site],
  [representative.canonicalId, representative.sourceVersion, representative.stageSha256, course.scope]);
assert.deepEqual([visual.canonicalId, visual.sourceVersion, visual.stageSha256, visual.scope],
  [installed.canonicalId, installed.sourceVersion, installed.stageSha256, installed.identity]);
assert.equal(installed.release, visual.release);
assert.ok(installed.study.worldExact && installed.study.offline && installed.study.coldReceiptBytesExact &&
  installed.study.completion === 'completed' && installed.study.arrival.actor.grounded && installed.study.reading.actor.grounded);
const journal = JSON.parse(installed.study.raw);
assert.deepEqual(journal.receipts.map(row => row.request.source),
  ['adventure:quest:accept', 'adventure:school:study', 'adventure:quest:complete']);
const record = JSON.parse(journal.state);
assert.deepEqual([record.placement, record.run.status, record.classroom.point, record.observation.point, record.review.point],
  [representative.stageSha256, 'completed', representative.route[0].map(Math.floor), representative.route.at(-1).map(Math.floor),
    representative.route[0].map(Math.floor)]);
assert.deepEqual([installed.errors, visual.errors], [[], []]);
assert.equal(visual.stage, 'verified original library rendering, grounded reading course and cold stage recovery');
assert.ok(visual.ownerRecovery.saveBytesEqual && visual.ownerRecovery.legacyEqual && visual.ownerRecovery.gpuErrors === 0 &&
  visual.ownerRecovery.visibleInstances > 0 && visual.ownerRecovery.vertices > 0 && visual.groundStops.length >= 4 &&
  visual.groundStops.every(({ reached }) => reached.onGround && !reached.creative));

const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const entries = [], payloads = new Map(), withheld = [];
let archiveReads = 0, transferReads = 0;
const fixtureProfiles = blueprint => [...new Set(blueprint.cells.filter(cell => cell.asset.startsWith('pack4:')).map(cell => cell.asset))].sort();
const geometryFor = async (id, version) => {
  const original = sources.get(id);
  assert.ok(original?.version === version && inherited.get(id)?.category === 'library');
  assert.equal(original.sourceBlob, git('rev-parse', builderHead + ':' + original.sourcePath));
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, transferDirectory);
  archiveReads += Number(archiveRead);
  transferReads += Number(!archiveRead);
  return { original, blueprint };
};
const baseline = await geometryFor(representative.canonicalId, representative.sourceVersion);
for (const row of course.results) {
  const { canonicalId, sourceVersion, turns } = row;
  if (row.state !== 'native-workday' || !row.forward?.ok || !row.reverse?.ok) {
    withheld.push({ canonicalId, reason: 'original-librarian-route' });
    continue;
  }
  const bySeed = new Map();
  for (const { bytes, data } of terrain) {
    const witness = data.results.find(result => result.canonicalId === canonicalId && result.sourceVersion === sourceVersion);
    if (witness?.state !== 'native-placement' || witness.accepted.turns !== turns || bySeed.has(data.seed)) continue;
    const { accepted } = witness;
    assert.match(accepted.stageSha256, /^[a-f0-9]{64}$/);
    assert.ok(accepted.foundations > 0 && accepted.mountedEntrances.length && accepted.interiors.rooms.length > 0);
    bySeed.set(data.seed, { site: data.site.id, origin: accepted.origin, turns, stage: accepted.stageSha256,
      raw: accepted, receipt: receipt(bytes, canonicalId) });
  }
  const placements = [...bySeed.values()];
  if (placements.length < 2) {
    withheld.push({ canonicalId, reason: 'second-independent-exact-orientation' });
    continue;
  }
  assert.ok(placements.some(proof => proof.site === course.scope && proof.stage === row.stageSha256));
  assert.ok(!catalog.sources.some(source => source.canonicalId === canonicalId) &&
    !packet.admissions.some(admission => admission.canonicalId === canonicalId));
  const { original, blueprint } = canonicalId === representative.canonicalId ? baseline : await geometryFor(canonicalId, sourceVersion);
  if (blueprint.schema !== baseline.blueprint.schema ||
      JSON.stringify(fixtureProfiles(blueprint)) !== JSON.stringify(fixtureProfiles(baseline.blueprint))) {
    withheld.push({ canonicalId, reason: 'distinct-fixture-family' });
    continue;
  }
  const plan = originalInstitutionPlacement(blueprint, sourceVersion);
  const expectedFixtures = plan.overlay.staticPlacements.filter(cell => plan.materials.some(material => material.ref === cell.asset)).length;
  for (const proof of placements) {
    assert.equal(proof.raw.interiors.fixtures.length, expectedFixtures);
    assert.deepEqual(proof.raw.interiors.rooms.map(({ kind, entranceToRoom, forward, reverse }) => {
      assert.ok(entranceToRoom > 0 && forward === entranceToRoom && reverse === entranceToRoom);
      return kind;
    }), blueprint.spaces.map(({ kind }) => kind));
  }
  if (canonicalId === representative.canonicalId) assert.equal(visual.ownerRecovery.fixtures.length, expectedFixtures);
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  const { placement } = plan;
  placement.orientations = [turns];
  catalog.sources.push({ ...original, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
    sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  const [primary, ...secondary] = placements.map(({ raw, ...proof }) => proof);
  entries.push({ canonicalId, sourceVersion, classes: ['city'], turns, role: 'original librarian and Adventure Journal study',
    native: primary.receipt, originalPlacement: primary, additionalPlacements: secondary,
    authenticatedCourse: receipt(courseBytes, canonicalId), functional: receipt(installedBytes, representative.canonicalId),
    originalVisual: receipt(visualBytes, representative.canonicalId),
    representative: { canonicalId: representative.canonicalId, sourceVersion: representative.sourceVersion, stage: representative.stageSha256 },
    source: { path: original.sourcePath, blob: original.sourceBlob }, placement });
}
assert.ok(entries.length > 0, 'No original libraries match the exact installed and independent terrain evidence');
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads, withheld, milliseconds: Math.round(performance.now() - began) }));
