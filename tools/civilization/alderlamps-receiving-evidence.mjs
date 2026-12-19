import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { writeOriginalServiceProduction } from './write-original-service-production.mjs';

const evidenceDirectory = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const inn = originalRegionalInns.find(({ key }) => key === 'alderlamps');
const { canonicalId, sourceVersion, turns } = inn;
const generator = 'mythwrought-world-ascension-v120';
const paidSite = { seed: -1928978366, generator, site: 'civ:surface-v1:-1928978366:-2:-4' };
const independentSite = { seed: 167826651, generator, site: 'civ:surface-v1:167826651:-1:-1' };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cite = digest => 'sha256:' + digest + '#' + canonicalId;
const viewIds = ['exterior-roof', 'exterior-wings', 'reception', 'lantern-gallery', ...inn.rooms.map(({ id }) => id)];
const nativeDigest = '167314ddf793845ce36d4b754a5fc76624ab1e45a059a2afed09371f0a13c278';
const paidDigest = 'ff705f91dacac91bd4fcc4e4eb86d1b762463498b66166014d42e1d9c011a145';
const visualPlanDigest = '63268e30bb9632f4abc7d2a597e0b080b990199e95d03536f31673e85041ac1c';

async function exactEvidence(file, digest) {
  const bytes = await readFile(new URL(file + '.json.gz', evidenceDirectory));
  assert.equal(sha(bytes), digest, 'Original Alderlamps evidence changed: ' + file);
  return JSON.parse(gunzipSync(bytes));
}

function verifyStages(pair, scope, origin, [placementSha256, pavingSha256], roofCells) {
  assert.deepEqual([sha(pair.placement), sha(pair.paving)], [placementSha256, pavingSha256]);
  assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, scope));
  const { stage } = openVillagePlacementStage(pair.paving, scope);
  const plot = { canonicalId, sourceVersion, turns, origin };
  assert.deepEqual(stage.plots.filter(entry => entry.canonicalId === canonicalId), [plot]);
  assert.ok(stage.road.length > 0);
  const at = tradePlacementTransform(inn, plot);
  const edits = new Map(JSON.parse(stage.staged.base[0]).edits.map(([x, y, z, block]) => [[x, y, z].join(','), block]));
  assert.ok(roofCells.every(cell => edits.get(at(cell).join(',')) === BLOCK.WOOD));
  const table = at(inn.fixture.at);
  const manual = JSON.parse(stage.staged.manual14[0]).entries;
  assert.ok(manual.some(row => row.asset === inn.fixture.asset && row.numericId === inn.fixture.numericId &&
    row.orientation === (inn.fixture.orientation + turns) % 4 && row.at.join(',') === table.join(',')));
  const beds = inn.rooms.map(({ id, bed }) => ({ id, bed: at(bed) }));
  const bedRows = JSON.parse(stage.staged.pack5[0]).entries.map(row => JSON.stringify(row));
  for (const [index, { bed }] of beds.entries()) {
    const { variant, rotation } = inn.rooms[index];
    assert.ok(bedRows.includes(JSON.stringify([...bed, 'pack5:082', (rotation + turns) % 4, variant])));
  }
  return { table, beds, stage, roof: roofCells.map(cell => at(cell)) };
}

async function verifyVisual(visualPath, imageDirectory, installed, paidStage) {
  const [bytes, plan] = await Promise.all([readFile(visualPath),
    exactEvidence('original-alderlamps-v1233-visual-native-plan', visualPlanDigest)]);
  const raw = visualPath.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  const report = JSON.parse(raw);
  const { visual } = report;
  assert.equal(report.stage, 'original Alderlamps stock visual evidence captured for review');
  assert.deepEqual([report.scope, report.release, report.receipts, report.errors], [paidSite, installed.release, installed.receipts, []]);
  assert.deepEqual([visual.canonicalId, visual.sourceVersion, visual.turns, visual.scope, visual.viewport, visual.pendingCanonicalReview,
    visual.paidEvidenceSha256, visual.paidLedgerSha256, visual.nativePlanSha256, visual.roofCells, visual.roofMaterial,
    visual.originalManualCells, visual.offline, visual.glError, visual.contextLost],
  [canonicalId, sourceVersion, turns, paidSite, { width: 932, height: 430 }, true,
    paidDigest, installed.cold.ledgerSha256, visualPlanDigest, 753, 'live:wood', 23, true, 0, false]);
  assert.deepEqual([plan.roof.cells, visual.table, visual.lantern, visual.beds],
    [paidStage.roof, paidStage.table, plan.lantern, paidStage.beds]);
  assert.deepEqual([plan.views.map(view => view.id), visual.captures.map(capture => capture.id)], [viewIds, viewIds]);
  for (const [index, capture] of visual.captures.entries()) {
    const expected = plan.views[index];
    assert.equal(capture.filename, capture.id + '.png');
    assert.deepEqual([capture.aim, capture.pavement], [expected.aim, expected.pavement]);
    assert.ok(capture.pose.onGround && !capture.pose.creative && capture.terrainVertices > 0);
    const image = await readFile(resolve(imageDirectory, capture.filename));
    assert.deepEqual([image.length, sha(image)], [capture.bytes, capture.sha256]);
    assert.equal(image.subarray(0, 16).toString('hex'), '89504e470d0a1a0a0000000d49484452');
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [visual.viewport.width, visual.viewport.height]);
  }
  return cite(sha(raw));
}

export async function packAlderlamps({ pinned, prior, native, nativeSha, installed, installedSha, output, visualPath, images }) {
  const { builderHead, builderTree, git, inherited, sources } = pinned;
  const { catalog, packet, geometry } = prior;
  assert.deepEqual([nativeSha, installedSha, native.builderHead, native.builderTree], [nativeDigest, paidDigest, builderHead, builderTree]);
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
  const source = sources.get(canonicalId);
  const { blueprint } = await readOriginalGeometryTransfer(inherited, source);
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.deepEqual([source.version, sha(payload), blueprint.id, blueprint.category], [sourceVersion, sourceVersion, canonicalId, 'inn']);
  assert.equal(git('rev-parse', builderHead + ':' + source.sourcePath), source.sourceBlob);
  const roof = blueprint.placements.filter(cell => cell.role === 'roof');
  assert.ok(roof.length === 753 && roof.every(cell => cell.asset === 'live:wood'));
  const roofCells = roof.map(cell => cell.at);
  const witness = native.results.find(row => row.canonicalId === canonicalId);
  assert.deepEqual([witness.state, witness.sourceVersion, witness.turns, witness.producer, witness.placement.orientations,
    witness.placement.surfaceKinds, witness.fixtureOverrides, witness.compactPack1Sections],
  ['native-compatible', sourceVersion, turns, { path: source.sourcePath, blob: source.sourceBlob }, [turns], ['enchanted'], [], []]);
  assert.ok(witness.reception.liveCoverage && witness.reception.verifiedMovementTicks.every(ticks => ticks > 0));
  assert.deepEqual([witness.reception.fixture, witness.reception.publicCell, witness.reception.route], [inn.fixture, inn.publicCell, inn.route]);
  assert.deepEqual(witness.rooms.map(({ room, bedVariant, route }) => [room, bedVariant, route.length]),
    inn.rooms.map(({ id, variant }, index) => [id, variant, [33, 41][index]]));

  const naturalInputs = [
    [paidSite, [-973, 11, -2790], 'v1222-natural', '4762594a041f6d81ef41bdb54d7f2ed162fedb24f760a06464bcde06000e9cbb', '7a0efe63f46d30937b2104d73e5005adb5d28499e2510ddf5acf0e07c47a00f6'],
    [independentSite, [-295, 10, -419], 'v120-independent', 'bab4cb932c40c6c6fdbe83215f5ec64059736160eaa23f7610aaecba687816f0', 'b0469949fc0eb3053db77bd98b91e0e9d17f63e1d2a9fa9ac8f4cf293d650751'],
  ];
  const natural = await Promise.all(naturalInputs.map(async ([scope, origin, file, terrainDigest, stagesDigest]) => {
    const [terrain, pair] = await Promise.all([exactEvidence('original-alderlamps-' + file + '-terrain', terrainDigest),
      exactEvidence('original-alderlamps-' + file + '-stage-pair', stagesDigest)]);
    assert.deepEqual([terrain.site.id, terrain.seed, terrain.generator, terrain.site.biome, terrain.site.classification,
      terrain.hearthEvidenceSha256, terrain.saveUnchanged, terrain.productionQualified],
    [scope.site, scope.seed, generator, 'enchanted-forest', 'village', nativeSha, true, false]);
    const row = terrain.results.find(entry => entry.canonicalId === canonicalId);
    assert.deepEqual([row.state, row.sourceVersion, row.accepted.origin, row.accepted.turns], ['native-placement', sourceVersion, origin, turns]);
    const { foundations, stageSha256, pavedStageSha256 } = row.accepted;
    assert.ok(foundations > 0);
    verifyStages(pair, scope, origin, [stageSha256, pavedStageSha256], roofCells);
    return { scope, origin, foundations, stageSha256, pavedStageSha256, evidence: cite(terrainDigest) };
  }));

  const joint = await exactEvidence('original-alderlamps-fernhook-paid-service-native-stage', '78315b948efbdac97d512411ccc4225766381a5a82173ba2dea9c1fe7dd34e48');
  const { placementSha256, pavingSha256 } = joint.qualification;
  assert.deepEqual([joint.qualification.identity, joint.qualification.wholeSettlementQualified, joint.qualification.originalSaveUnchanged], [paidSite, false, true]);
  const paidStage = verifyStages(joint, paidSite, natural[0].origin, [placementSha256, pavingSha256], roofCells);
  assert.deepEqual([paidStage.stage.road.length, paidStage.stage.plots.length], [213, 2]);
  assert.ok(paidStage.stage.plots.some(row => row.canonicalId === 'r1:farm-barn:enchanted-forest:small:001'));
  assert.deepEqual([installed.stage, installed.scope, installed.errors, installed.receipts, installed.wholeSettlementQualified, installed.productionQualified],
  ['original Alderlamps paid check-in and rest recovered offline in scoped Forest service fixture', paidSite, [], { placementSha256, pavedStageSha256: pavingSha256 }, false, false]);
  const { lodging, cold } = installed;
  assert.deepEqual([lodging.canonicalId, lodging.sourceVersion, lodging.guestRooms, lodging.spent, lodging.wallet,
    lodging.checkIn.request.source, lodging.rest.request.source, lodging.innkeeper.actor.grounded, lodging.exactColdEntitlement,
    lodging.wrongRoomRefused, lodging.repeatRefused, cold.exactLedger, cold.exactReceipts, cold.offline, cold.glError, cold.contextLost],
  [canonicalId, sourceVersion, 2, 120, 760, 'civ:lodging:check-in', 'civ:lodging:rest', true, true, true, true, true, true, true, 0, false]);
  assert.equal(sha(lodging.ledgerAfterRest), cold.ledgerSha256);
  const receipt = { canonicalId, sourceVersion, turns, status: 'pending-canonical-review', native: cite(nativeSha),
    functional: cite(installedSha), natural, roof: { asset: 'live:wood', cells: roof.length } };
  if (!visualPath) return { ...receipt, visualRequired: true, packetWritten: false };
  const originalVisual = await verifyVisual(visualPath, images, installed, paidStage);
  const assets = await realpath(fileURLToPath(new URL('../../assets/', import.meta.url)));
  const destination = relative(assets, await realpath(dirname(resolve(output))));
  assert.ok(destination === '..' || destination.startsWith('..' + sep) || isAbsolute(destination));
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  const entries = [{ ...receipt, classes: ['village'], role: 'staffed paid lodging', source: witness.producer,
    placement: witness.placement, nativeSnapshot: witness.nativeSnapshot, guestRooms: inn.rooms.length, originalVisual }];
  const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries,
    payloads: new Map([[sourceVersion, payload]]) });
  return { ...receipt, ...result, visual: originalVisual, packetWritten: true };
}
