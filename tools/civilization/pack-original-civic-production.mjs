import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, transferDirectory, visualPath, ...paths] = process.argv.slice(2);
assert.ok(builder && production && output && transferDirectory && visualPath && paths.length === 6,
  'Pass BUILDER PRODUCTION OUTPUT TRANSFER_DIRECTORY VISUAL and TERRAIN WORKDAY INSTALLED for two independent sites.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (bytes, id) => 'sha256:' + sha(bytes) + '#' + id;
const [visualBytes, ...evidence] = await Promise.all([visualPath, ...paths].map(path => readFile(path)));
const visual = JSON.parse(visualBytes);
const { canonicalId, sourceVersion } = visual;
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const original = sources.get(canonicalId);
assert.ok(original?.version === sourceVersion && inherited.get(canonicalId)?.category === 'civic-hall');
assert.equal(git('rev-parse', builderHead + ':' + original.sourcePath), original.sourceBlob);
const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, transferDirectory);
const contract = originalInstitutionPlacement(blueprint, sourceVersion);
const fixtureCount = contract.overlay.staticPlacements.filter(cell => contract.materials.some(material => material.ref === cell.asset)).length;
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.ok(!catalog.sources.some(source => source.canonicalId === canonicalId) &&
  !packet.admissions.some(admission => admission.canonicalId === canonicalId));
const placements = new Map();
for (let index = 0; index < evidence.length; index += 3) {
  const [terrainBytes, courseBytes, installedBytes] = evidence.slice(index, index + 3);
  const [terrain, course, installed] = [terrainBytes, courseBytes, installedBytes].map(bytes => JSON.parse(bytes));
  const { seed, site } = terrain;
  assert.ok(terrain.saveUnchanged && site.biome === 'desert' && settlementClassForSite(site.id) === 'city' && !placements.has(seed));
  for (const report of [terrain, course]) assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
  assert.equal(course.scope, site.id);
  const placement = terrain.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const workday = course.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  assert.ok(placement?.state === 'native-placement' && workday?.state === 'native-workday' && workday.forward.ok && workday.reverse.ok);
  const { accepted } = placement;
  assert.ok(accepted.foundations > 0 && accepted.mountedEntrances.length === 1 && accepted.interiors.fixtures.length === fixtureCount);
  assert.deepEqual(accepted.interiors.rooms.map(({ kind, entranceToRoom, forward, reverse }) => {
    assert.ok(entranceToRoom > 0 && forward >= entranceToRoom && reverse >= entranceToRoom);
    return kind;
  }), blueprint.spaces.map(({ kind }) => kind));
  assert.deepEqual([workday.stageSha256, workday.origin, workday.turns], [accepted.stageSha256, accepted.origin, accepted.turns]);
  assert.deepEqual([installed.canonicalId, installed.sourceVersion, installed.stageSha256, installed.identity.site],
    [canonicalId, sourceVersion, accepted.stageSha256, site.id]);
  assert.equal(installed.release, visual.release);
  assert.deepEqual(installed.errors, []);
  const { study } = installed;
  assert.ok(study.worldExact && study.offline && study.coldReceiptBytesExact && study.completion === 'completed' &&
    [study.arrival, study.reading, study.returned].every(({ actor }) => actor.grounded));
  const journal = JSON.parse(study.raw);
  assert.deepEqual(journal.receipts.map(row => row.request.source),
    ['adventure:quest:accept', 'adventure:civic:register', 'adventure:quest:complete']);
  const record = JSON.parse(journal.state);
  assert.deepEqual([record.placement, record.run.status, record.classroom.point, record.observation.point, record.review.point],
    [accepted.stageSha256, 'completed', workday.records, workday.council, workday.records]);
  placements.set(seed, { site: site.id, origin: accepted.origin, turns: accepted.turns, stage: accepted.stageSha256,
    receipt: receipt(terrainBytes, canonicalId), course: receipt(courseBytes, canonicalId), functional: receipt(installedBytes, canonicalId) });
}
const witnesses = [...placements.values()];
const primary = witnesses.find(row => row.site === visual.scope.site && row.stage === visual.stageSha256);
assert.ok(primary && visual.ownerRecovery.saveBytesEqual && visual.ownerRecovery.legacyEqual && visual.ownerRecovery.gpuErrors === 0 &&
  visual.ownerRecovery.fixtures.length === fixtureCount && visual.ownerRecovery.roof.indexedSections > 0 &&
  visual.groundStops.length > 0 && visual.groundStops.every(({ reached }) => reached.onGround && !reached.creative));
assert.deepEqual(visual.errors, []);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.equal(sha(payload), sourceVersion);
const { placement } = contract;
placement.orientations = [...new Set(witnesses.map(({ turns }) => turns))].sort();
catalog.sources.push({ ...original, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
  sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const entries = [{ canonicalId, sourceVersion, classes: ['city'], turns: placement.orientations,
  role: 'original municipal clerk and Adventure Journal council record', native: primary.receipt,
  originalPlacement: primary, additionalPlacements: witnesses.filter(row => row !== primary), authenticatedCourse: primary.course,
  functional: primary.functional, originalVisual: receipt(visualBytes, canonicalId),
  source: { path: original.sourcePath, blob: original.sourceBlob }, placement }];
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries, payloads: new Map([[sourceVersion, payload]]) });
console.log(JSON.stringify({ ...result, archiveReads: Number(archiveRead), transferReads: Number(!archiveRead),
  milliseconds: Math.round(performance.now() - began) }));
