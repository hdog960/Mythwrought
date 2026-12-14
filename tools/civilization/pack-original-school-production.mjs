import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { desertSchoolReference } from '../../src/civilization/reviewed-desert-school.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, terrainFile, courseFile, installedFile, ...options] = process.argv.slice(2);
const terrainFiles = [terrainFile, ...options.filter(value => value.startsWith('--terrain=')).map(value => value.slice(10))];
const transfer = options.find(value => value.startsWith('--geometry='))?.slice(11);
assert.ok(builder && production && output && terrainFile && courseFile && installedFile && terrainFiles.length <= 4 &&
  new Set(terrainFiles).size === terrainFiles.length && options.length === terrainFiles.length - 1 + Number(Boolean(transfer)),
  'Pass BUILDER PRODUCTION OUTPUT TERRAIN COURSE INSTALLED, optional --terrain=FILE and --geometry=FILE.');
const began = performance.now();
const canonicalId = 'r4:schoolhouse:desert:medium:01';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = bytes => 'sha256:' + sha(bytes) + '#' + canonicalId;
const [courseBytes, installedBytes, ...terrainBytes] = await Promise.all([courseFile, installedFile, ...terrainFiles].map(path => readFile(path)));
const course = JSON.parse(courseBytes), installed = JSON.parse(installedBytes);
const { study } = installed;
const reference = JSON.parse(desertSchoolReference);
assert.ok(installed.pass && installed.priorCityReceiptsExact && installed.teacher.exactColdWorkday);
assert.equal(installed.build, '20261214-grounded-school-lesson-rc1');
assert.deepEqual([installed.scope, installed.school, installed.revision, installed.receipt.request.evidence, installed.errors],
  [review.scope, canonicalId, 3, desertSchoolReference, []]);
assert.ok(study.exactColdLesson && study.libraryCompletionRefused && study.footsteps.length > 2 &&
  study.footsteps.every(stop => stop.reached.onGround && !stop.reached.creative));
assert.deepEqual(study.finished.receipts.map(receipt => receipt.request.source),
  ['adventure:quest:accept', 'adventure:school:study', 'adventure:quest:complete']);
const lesson = JSON.parse(study.finished.state);
assert.deepEqual([lesson.placement, lesson.run.status, lesson.classroom.point, lesson.observation.point, lesson.review.point],
  [reference.digest, 'completed', course.start, course.finish, course.start]);
assert.ok(course.forward.ok && course.reverse.ok);
assert.deepEqual([course.scope, course.placement, sha(JSON.stringify(course.route))], [review.scope, reference.digest, course.routeSha256]);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const original = sources.get(canonicalId), { version: sourceVersion } = original;
function verifySource(proof) {
  assert.deepEqual([proof.builderHead, proof.builderTree, proof.canonicalId, proof.sourceVersion],
    [builderHead, builderTree, canonicalId, sourceVersion]);
}
verifySource(course);
assert.equal(git('rev-parse', builderHead + ':' + original.sourcePath), original.sourceBlob);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
let blueprint, payload;
if (transfer) {
  const bytes = await readFile(transfer);
  payload = transfer.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  blueprint = JSON.parse(payload);
  assert.equal(sha(payload), sourceVersion);
} else {
  blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  payload = Buffer.from(JSON.stringify(blueprint));
}
assert.equal(authenticatePinnedBlueprint(blueprint, original), sourceVersion);
const placements = terrainBytes.map(bytes => {
  const terrain = JSON.parse(bytes), { accepted } = terrain;
  verifySource(terrain);
  const { id: site, biome } = terrain.site;
  assert.ok(terrain.saveUnchanged && biome === 'desert' && settlementClassForSite(site) === 'city' &&
    site.split(':')[2] !== String(review.scope.seed) && accepted.turns === 0 && accepted.foundationCells > 0 && accepted.approach.length > 1);
  assert.ok(accepted.native.workday.outbound.ok && accepted.native.workday.returning.ok);
  assert.equal(accepted.native.fixtures.length, installed.restoredFixtures);
  assert.match(accepted.stageSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(accepted.native.rooms.map(({ kind, entranceToRoom, forward, reverse }) => {
    assert.ok(entranceToRoom > 0 && forward === entranceToRoom && reverse === entranceToRoom);
    return kind;
  }), blueprint.spaces.map(({ kind }) => kind));
  return { site, origin: accepted.origin, turns: accepted.turns, stage: accepted.stageSha256, receipt: receipt(bytes) };
});
assert.equal(new Set(placements.map(({ site }) => site.split(':')[2])).size, placements.length);
const { placement } = originalInstitutionPlacement(blueprint, sourceVersion);
placement.orientations = [placements[0].turns];
catalog.sources.push({ ...original, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
  sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [{ canonicalId, sourceVersion, classes: ['city'], role: 'original teacher and Adventure Journal study',
    native: placements[0].receipt, functional: receipt(installedBytes), authenticatedCourse: receipt(courseBytes),
    originalPlacement: placements[0], ...(placements.length > 1 && { additionalPlacements: placements.slice(1) }),
    installedPlacement: { scope: installed.scope, stage: reference.digest, lessonRevision: study.finished.revision },
    source: { path: original.sourcePath, blob: original.sourceBlob }, placement }], payloads: new Map([[sourceVersion, payload]]) });
console.log(JSON.stringify({ ...result, sourceReads: Number(!transfer), transferReads: Number(Boolean(transfer)), milliseconds: Math.round(performance.now() - began) }));
