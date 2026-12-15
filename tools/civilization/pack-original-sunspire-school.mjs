import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, reviewPath, ...extra] = process.argv.slice(2);
const preflight = output === '--preflight';
assert.ok(builder && production && output && !extra.length && preflight === !reviewPath,
  'Pass BUILDER PRIOR_PRODUCTION NEW_PRIVATE_OUTPUT APPROVED_VISUAL_REVIEW or BUILDER PRIOR_PRODUCTION --preflight');
const canonicalId = 'r4:schoolhouse:desert:large:01';
const sourceVersion = '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d';
const release = '20261214-sunspire-private-rc1';
const manifest = '8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b';
const packetHash = '2d5ae89866b1a45cb011f0588f77d4a8d524516fb100dff946bdef88d1977d4d';
const began = performance.now();
const root = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = digest => 'sha256:' + digest + '#' + canonicalId;
async function read(filename) {
  const bytes = await readFile(new URL(filename, root));
  const raw = filename.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { hash: sha(bytes), rawSha256: sha(raw), raw, data: JSON.parse(raw) };
}
const [{ builderHead, builderTree, sources, git }, original, paired] = await Promise.all([
  openPinnedBuilderSources(builder), read('original-sunspire-school-1287-blueprint.json.gz'),
  read('original-sunspire-v125601-scoped-stages.json.gz'),
]);
const source = sources.get(canonicalId), blueprint = original.data;
assert.deepEqual([source.version, original.rawSha256, blueprint.id, blueprint.type, blueprint.biome, blueprint.size,
  git('rev-parse', builderHead + ':' + source.sourcePath)],
[sourceVersion, sourceVersion, canonicalId, 'schoolhouse', 'desert', 'large', source.sourceBlob]);
assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, 197);
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
const receivingPath = resolve(production, 'service-receiving.mjs');
const [receiving, { fixtureOverlays }] = await Promise.all([
  readFile(receivingPath), import(pathToFileURL(receivingPath)),
]);
assert.ok(!Object.hasOwn(fixtureOverlays, canonicalId));
const { rows } = paired.data;
assert.deepEqual([paired.rawSha256, paired.data.builderHead, paired.data.builderTree, paired.data.version,
  paired.data.wholeSettlementQualified, paired.data.productionQualified, rows.map(row => [row.identity.seed, row.plot.turns])],
[packetHash, builderHead, builderTree, sourceVersion, false, false, [[1467945716, 0], [1417612859, 2]]]);
const names = ['north', 'south'];
const native = ['native', 'independent-native'];
const proof = await Promise.all(rows.map(async (row, index) => {
  const [terrain, installed] = await Promise.all([
    read('original-sunspire-school-1287-' + native[index] + '.json.gz'),
    read('original-sunspire-v125601-' + names[index] + '-stock-cold.json.gz'),
  ]);
  const { identity, plot, placement, paving, placementSha256, pavingSha256 } = row;
  const { site } = identity, receiver = installed.data, [nativeRow] = terrain.data.results;
  assert.equal(settlementClassForSite(site), 'city');
  assert.deepEqual([terrain.rawSha256, paired.data.version, nativeRow.canonicalId, nativeRow.sourceVersion, nativeRow.state,
    terrain.data.site.id, terrain.data.site.biome, terrain.data.saveUnchanged,
    nativeRow.accepted.origin, nativeRow.accepted.turns, nativeRow.accepted.stageSha256],
  [row.rawNativeSha256, sourceVersion, canonicalId, sourceVersion, 'native-placement',
    site, 'desert', true, plot.origin, plot.turns, placementSha256]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
  assert.deepEqual([sha(placement), sha(paving), openVillagePlacementStage(paving, identity).stage.plots,
    nativeRow.accepted.interiors.fixtures.length, nativeRow.accepted.interiors.rooms.map(room => room.kind)],
  [placementSha256, pavingSha256, [plot], 39, blueprint.spaces.map(room => room.kind)]);
  assert.ok(nativeRow.accepted.interiors.rooms.every(room => room.forward === room.entranceToRoom && room.reverse === room.entranceToRoom));
  const { workday, study } = row.courses;
  assert.deepEqual(nativeRow.accepted.interiors.schoolCourses, row.courses);
  assert.ok(workday.outbound.ok && workday.returning.ok && study.forward.ok && study.reverse.ok && row.course.forward.ok && row.course.reverse.ok);
  const id = site + ':sunspire:teacher', registration = receiver.saved.registration;
  assert.deepEqual([receiver.release, receiver.manifestSha256, receiver.fixtureSha256, receiver.identity, receiver.original,
    receiver.pass, receiver.errors, receiver.productionQualified, receiver.wholeSettlementQualified, receiver.catalog],
  [release, manifest, packetHash, identity, plot,
    true, [], false, false, { qualifiedVersions: 196, eligible: false, total: 3030 }]);
  assert.deepEqual(receiver.stops.map(stop => stop.point), row.course.points.slice(1));
  assert.equal(receiver.stops.length, 42);
  assert.ok(receiver.stops.every(stop => stop.reached.onGround && !stop.reached.creative && stop.reached.seed === identity.seed));
  assert.deepEqual(registration.map(row => row.request.source), ['civ:citizen:register']);
  assert.deepEqual(JSON.parse(registration[0].outcome), { id, occupation: 'teacher', home: workday.route[0],
    classroom: workday.route.at(-1), placement: placementSha256 });
  assert.deepEqual([receiver.groundedVisit.workday.id, receiver.groundedVisit.workday.intent, receiver.groundedVisit.workday.actor.grounded,
    receiver.groundedVisit.visit.point, receiver.teacherReturn.intent, receiver.teacherReturn.actor.grounded,
    receiver.cold.groundedVisit.workday.id, receiver.cold.groundedVisit.workday.restored, receiver.cold.offline,
    receiver.cold.exactReceiptsScheduleAndConstruction],
  [id, 'teach-in-classroom', true, workday.route.at(-1).map(Math.floor), 'prepare-at-teacher-area', true, id, true, true, true]);
  return { terrain: terrain.hash, installed: installed.hash, installedRaw: installed.rawSha256, identity, plot, placementSha256, pavingSha256 };
}));
const summary = { priorProductionVersions: packet.admissions.length, sourceVersion,
  priorReceivingSha256: sha(receiving), priorReceivingRows: Object.keys(fixtureOverlays).length,
  sites: proof.map(({ identity, plot }) => [identity.site, plot.turns]), archiveReads: 0, transferReads: 1 };
if (preflight) {
  console.log(JSON.stringify({ ...summary, status: 'private-inputs-authenticated', visualReviewChecked: false, candidateWritten: false,
    milliseconds: Math.round(performance.now() - began) }));
} else {
  const reviewBytes = await readFile(reviewPath);
  const review = JSON.parse(reviewBytes);
  assert.deepEqual([review.schema, review.sourceVersion, review.release, review.visualApproval, review.productionQualified, review.entries.length],
  ['mythwrought.sunspire-canonical-visual-review.v1', sourceVersion, release, true, false, 2]);
  const plans = new Map();
  const required = ['front','rear','entrance-threshold','paved-access','classroom','teacher-area','shared-study','visitor-bench','work-table'];
  for (const [index, record] of proof.entries()) {
    const { identity, plot } = record;
    const approval = review.entries[index];
    assert.deepEqual([approval.identity, approval.plot, approval.views.map(view => view.id)], [identity, plot, required]);
    const reports = new Map();
    for (const view of approval.views) {
      const northRear = index === 0 && view.id === 'rear';
      const southFront = index === 1 && view.id === 'front';
      const mode = northRear ? 'north-rear-supplement' : southFront ? 'south-front-supplement' : names[index] + '-first';
      const folder = 'sunspire-v125601-optics-' + mode + '/';
      const path = folder + 'capture-report.json.gz';
      assert.equal(view.captureReport, path);
      if (!reports.has(path)) reports.set(path, await read(path));
      const report = reports.get(path), observation = report.data;
      const planName = southFront ? 'south-front-plan' : northRear || index === 1 ? 'framebuffer-plan' : 'plan';
      if (!plans.has(planName)) plans.set(planName, await read('original-sunspire-v125601-native-optical-' + planName + '.json.gz'));
      const plan = plans.get(planName);
      const plannedScope = plan.data.scopes.find(scope => scope.identity.site === identity.site);
      assert.deepEqual([plan.data.original, plan.data.version, plan.data.pairSha256, plannedScope.identity, plannedScope.plot,
        plannedScope.placementSha256, plannedScope.pavingSha256, observation.visual.planSha256, observation.visual.priorProofSha256],
      [canonicalId, sourceVersion, packetHash, identity, plot, record.placementSha256, record.pavingSha256, plan.rawSha256, record.installedRaw]);
      assert.deepEqual([view.reportSha256, observation.identity, observation.original, observation.release, observation.manifestSha256,
        observation.pass, observation.errors, observation.visual.exactCloneTerrainAndReceiptReadback, observation.visual.mounted.geometry,
        observation.visual.mounted.fittings, observation.visual.mounted.doors, observation.visual.mounted.paving],
      [report.hash, identity, plot, release, manifest, true, [], true, 7172, 39, 4, 6]);
      if (northRear || southFront) assert.deepEqual(observation.visual.requested, [view.id]);
      if (southFront) assert.deepEqual([observation.visual.southFrontSupplement, plan.data.southFrontSupplement], [true, true]);
      const capture = observation.visual.captures.find(row => row.id === view.id);
      const camera = plannedScope.captures.find(row => row.id === view.id);
      assert.deepEqual([capture.stance,capture.aim,capture.targets,capture.visibleChecks], [camera.stance,camera.aim,camera.targets,camera.visibleChecks]);
      if (southFront) assert.deepEqual([camera.sourceFacadeMarkers,camera.visibleChecks], [20,20]);
      assert.equal(capture.filename, (southFront ? 'front-supplement' : view.id) + '.png');
      assert.deepEqual([view.screenshotSha256, capture.observed.framebuffer, capture.observed.pose.onGround,
        capture.observed.pose.creative, capture.observed.offline, capture.observed.glError, capture.observed.contextLost, capture.observed.faults],
      [capture.sha256, [596,369], true, false, true, 0, false, []]);
      assert.ok(capture.observed.phase >= 720000 && capture.observed.phase < 750000 && capture.observed.sun > .25);
      const png = await readFile(new URL(folder + capture.filename, root));
      assert.deepEqual([sha(png), png.subarray(0,8).toString('hex'), png.readUInt32BE(16), png.readUInt32BE(20)],
        [capture.sha256, '89504e470d0a1a0a', 932, 430]);
    }
  }
  const { placement } = originalInstitutionPlacement(blueprint, sourceVersion);
  placement.orientations = proof.map(({ plot }) => plot.turns);
  assert.deepEqual(placement.orientations, [0, 2]);
  const prior = { approvals: structuredClone(packet.admissions), sources: structuredClone(catalog.sources),
    records: structuredClone(catalog.geometry.records), geometry: { ...geometry } };
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath,
    sourceExport: source.sourceExport, sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: original.raw.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  const entry = { canonicalId, sourceVersion, turns: placement.orientations, classes: ['city'], role: 'authored Sunspire teacher and grounded classroom service',
    source: { path: source.sourcePath, blob: source.sourceBlob }, placement, native: receipt(paired.hash),
    terrainEvidence: proof, functional: receipt(proof[0].installed), independentFunctional: receipt(proof[1].installed),
    originalVisual: receipt(sha(reviewBytes)) };
  const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
    entries: [entry], payloads: new Map([[sourceVersion, original.raw]]), candidateOnly: true });
  assert.deepEqual(packet.admissions.slice(0,-1), prior.approvals);
  assert.deepEqual(catalog.sources.slice(0,-1), prior.sources);
  assert.deepEqual(catalog.geometry.records.slice(0,-1), prior.records);
  assert.deepEqual(Object.fromEntries(Object.entries(geometry).filter(([version]) => version !== sourceVersion)), prior.geometry);
  await copyFile(receivingPath, resolve(output, 'service-receiving.mjs'));
  assert.deepEqual(await readFile(resolve(output, 'service-receiving.mjs')), receiving);
  console.log(JSON.stringify({ ...summary, ...result, status: 'pending-private-stock-and-independent-cold', productionQualified: false,
    milliseconds: Math.round(performance.now() - began) }));
}
