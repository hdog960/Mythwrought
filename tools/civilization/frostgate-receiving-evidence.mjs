import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { resolveHearthCell, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { writeOriginalServiceProduction } from './write-original-service-production.mjs';

const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const assets = fileURLToPath(new URL('../../assets/', import.meta.url));
const inn = originalRegionalInns.find(({ key }) => key === 'frostgate');
const { canonicalId, sourceVersion, turns } = inn;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cite = digest => 'sha256:' + digest + '#' + canonicalId;
const mountedSconce = [7, 3, 2];
const fixtureOverrides = [[630, { at: mountedSconce, orientation: 'south' }]];
const generator = 'mythwrought-world-ascension-v120';
const frostfold = { seed: 1518278573, generator, site: 'civ:surface-v1:1518278573:-1:3' };
const pinewick = { seed: 1775983142, generator, site: 'civ:surface-v1:1775983142:-3:3' };
const frostfoldOrigin = [-442, 10, 2823];
const nativeDigest = '167314ddf793845ce36d4b754a5fc76624ab1e45a059a2afed09371f0a13c278';
const frostfoldTerrainDigest = '369607229eb20a24577b98ebf7d3bea857706f51f12fa35906c7fcaeb4ed1c59';
const paidDigest = '760badfaa8aa29757dae1491bd1eddd387df8fd975a707190f6f6f1878b1a4ac';
const publication = 'tests/building-pool/roadmap-1a/m3-hospitality-baseline260.json';
const publicationBlob = '2ae422a082c1d2f6560c46372f25270d36724bc0';

async function readPinnedEvidence(name, digest) {
  const bytes = await readFile(new URL('original-frostgate-' + name + '.json.gz', evidence));
  assert.equal(sha(bytes), digest, 'Frostgate terrain or stage witness changed: ' + name);
  return JSON.parse(gunzipSync(bytes));
}

const translate = origin => cell => cell.map((coordinate, axis) => coordinate + origin[axis]);
const comparable = records => records.map(record => JSON.stringify(record)).sort();

function openMountedPair(pair, scope, origin, overlay, placementSha, pavingSha) {
  assert.deepEqual([sha(pair.placement), sha(pair.paving)], [placementSha, pavingSha]);
  const placed = openVillagePlacementStage(pair.placement, scope);
  const paved = openVillagePlacementStage(pair.paving, scope);
  assert.deepEqual([placed.state, paved.state], ['verified', 'verified']);
  const { stage } = paved;
  assert.deepEqual(stage.plots, placed.stage.plots);
  assert.deepEqual(stage.before, placed.stage.staged);
  assert.ok(stage.road.length > 0);
  assert.deepEqual(stage.plots.filter(plot => plot.canonicalId === canonicalId), [{ canonicalId, sourceVersion, origin, turns }]);
  const at = translate(origin);
  // Compare every original roof cell and rerun the same section budget check used by ordinary placement.
  const roofs = overlay.staticPlacements.filter(cell => cell.role === 'roof');
  const roofBytes = stage.staged.pack3[0];
  const roof = JSON.parse(roofBytes).entries;
  assert.deepEqual(comparable(roof.map(row => [row.at, row.asset, row.orientation])),
    comparable(roofs.map(cell => [at(cell.at), cell.asset, resolveHearthCell(cell).orientation])));
  validateHearthRoofBudget(overlay, { turns }, at);
  const furniture = JSON.parse(stage.staged.manual14[0]).entries;
  for (const { asset, numericId, at: originCell, orientation } of [inn.fixture,
    { asset: 'pack4:064', numericId: 177, at: mountedSconce, orientation: 2 }]) {
    const position = at(originCell);
    const mounted = furniture.filter(row => row.asset === asset && row.at.every((coordinate, axis) => coordinate === position[axis]));
    assert.deepEqual(mounted.map(row => [row.numericId, row.orientation]), [[numericId, orientation]]);
  }
  const originalSconce = at([7, 1, 4]);
  assert.ok(!furniture.some(row => row.asset === 'pack4:064' && row.at.every((coordinate, axis) => coordinate === originalSconce[axis])));
  const beds = JSON.parse(stage.staged.pack5[0]).entries;
  for (const { bed, rotation, variant } of inn.rooms)
    assert.ok(beds.some(row => JSON.stringify(row) === JSON.stringify([...at(bed), 'pack5:082', rotation, variant])));
  return { stage, roofDigest: sha(roofBytes) };
}

async function verifyVisual(visualPath, images, installed, roofDigest) {
  const bytes = await readFile(visualPath);
  const report = JSON.parse(bytes);
  const visual = report.visual;
  assert.equal(report.stage, 'original Frostgate stock visual evidence captured for review');
  assert.deepEqual([report.scope, report.release, report.receipts, report.errors],
    [frostfold, installed.release, installed.receipts, []]);
  assert.deepEqual([visual.canonicalId, visual.sourceVersion, visual.turns, visual.scope, visual.viewport,
    visual.paidEvidenceSha256, visual.paidLedgerSha256, visual.roofCells, visual.roofOverlaySha256,
    visual.offline, visual.glError, visual.contextLost],
  [canonicalId, sourceVersion, turns, frostfold, { width: 932, height: 430 },
    paidDigest, installed.cold.ledgerSha256, 306, roofDigest, true, 0, false]);
  const at = translate(frostfoldOrigin);
  assert.deepEqual([visual.table, visual.sconce, visual.beds], [at(inn.fixture.at), at(mountedSconce),
    inn.rooms.map(({ id, bed }) => ({ id, bed: at(bed) }))]);
  const viewIds = ['exterior-roof', 'reception', 'commons-sconce', ...inn.rooms.map(({ id }) => id)];
  assert.deepEqual(visual.captures.map(({ id }) => id), viewIds);
  assert.ok(visual.captures[0].draws > 0 && visual.captures[0].indexedSections > 0);
  for (const capture of visual.captures) {
    assert.equal(capture.filename, capture.id + '.png');
    assert.ok(capture.pose.onGround && !capture.pose.creative);
    const image = await readFile(resolve(images, capture.filename));
    assert.deepEqual([image.length, sha(image)], [capture.bytes, capture.sha256]);
    assert.equal(image.subarray(0, 16).toString('hex'), '89504e470d0a1a0a0000000d49484452');
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [visual.viewport.width, visual.viewport.height]);
  }
  return cite(sha(bytes));
}

export async function packFrostgate({ pinned, prior, native, nativeSha, installed, installedSha, production, output, visualPath, images }) {
  const { builderHead, builderTree, git, inherited, sources } = pinned;
  const { catalog, packet, geometry } = prior;
  assert.deepEqual([nativeSha, installedSha], [nativeDigest, paidDigest], 'Use the exact reviewed Frostgate room and installed paid-service evidence');
  assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
  assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));

  const source = sources.get(canonicalId);
  assert.deepEqual([source.version, source.frozenPublication, source.dimensions, source.placements, source.rooms, source.navigation],
    [sourceVersion, publication, [18, 12, 17], 1501, 5, 147]);
  assert.equal(git('rev-parse', builderHead + ':' + publication), publicationBlob);
  const { blueprint } = await readOriginalGeometryTransfer(inherited, source);
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'inn']);
  const materials = [...new Set(blueprint.placements.map(({ asset, variant }) => asset + '/' + (variant ?? '')))].sort();
  assert.deepEqual(materials, ['live:wood/', 'pack2:020/', 'pack2:022/', 'pack3:025/', 'pack4:030/',
    'pack4:057/', 'pack4:059/', 'pack4:064/', 'pack5:082/wanderer-quilt']);
  const { at, role, asset, orientation, room } = blueprint.placements[630];
  assert.deepEqual([at, role, asset, orientation, room], [[7, 1, 4], 'furnishing', 'pack4:064', 'north', 'commons']);
  const roofs = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
  assert.equal(roofs.length, 306);
  assert.ok(roofs.every(cell => cell.asset === 'pack3:025' && cell.role === 'roof' && cell.orientation === 'north'));

  const witness = native.results.find(entry => entry.canonicalId === canonicalId);
  assert.deepEqual([witness.state, witness.sourceVersion, witness.turns, witness.producer],
    ['native-compatible', sourceVersion, turns, { path: source.sourcePath, blob: source.sourceBlob }]);
  assert.deepEqual([witness.placement.orientations, witness.placement.surfaceKinds, witness.fixtureOverrides, witness.compactPack1Sections],
    [[0], ['snow'], fixtureOverrides, []]);
  assert.deepEqual([witness.reception.fixture, witness.reception.publicCell, witness.reception.route,
    witness.reception.verifiedMovementTicks, witness.reception.liveCoverage], [inn.fixture, inn.publicCell, inn.route, [32, 32], true]);
  assert.equal(witness.nativeAccess.walkableCellsChecked, 147);
  assert.deepEqual(witness.rooms.map(({ room, bedVariant, route }) => [room, bedVariant, route.length]),
    inn.rooms.map(({ id, variant }, index) => [id, variant, [27, 31][index]]));
  const { roofCells, peak, indexedBytes } = witness.roofAlignment;
  assert.ok(roofCells === 306 && peak === 11040 && indexedBytes === 430560 && peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT &&
    indexedBytes <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 9 * Float32Array.BYTES_PER_ELEMENT);
  const newFixture = { sourceVersion, overrides: fixtureOverrides };
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion, { fixtureOverlays: { [canonicalId]: newFixture } },
    buildHearthsDoorSuccessor);

  const [frostTerrain, frostPair, pineTerrain, pinePair, joint] = await Promise.all([
    readPinnedEvidence('v1222-natural-terrain', frostfoldTerrainDigest),
    readPinnedEvidence('v1222-natural-stage-pair', 'c3430c5090b691108aa343ad8015a13d489356b1c460e21675e1322ca29eb168'),
    readPinnedEvidence('pinewick-v120-independent-terrain', '549922c004d47e944befaee23102565de2904338ed29d6f2fbe1f7571a242e79'),
    readPinnedEvidence('pinewick-v120-independent-stage-pair', '56ff7210126544aa026c6e55d6c448c6e170a52b796c13bb65b262c9eee7c43e'),
    readPinnedEvidence('fircrest-paid-service-native-stage', '66c4452084fb4f266c9534231187a635c105cc8b6d3ab588b0c37dfb8f8f9159'),
  ]);
  const natural = [[frostTerrain, frostPair, frostfold, frostfoldOrigin], [pineTerrain, pinePair, pinewick, [-1914, 9, 2823]]]
    .map(([terrain, pair, scope, origin]) => {
      const { site, seed, generator, results } = terrain;
      assert.deepEqual([site.id, seed, generator, site.classification, site.biome, terrain.hearthEvidenceSha256,
        terrain.saveUnchanged, terrain.productionQualified], [scope.site, scope.seed, scope.generator, 'village', 'snow', nativeSha, true, false]);
      const result = results.find(row => row.canonicalId === canonicalId);
      assert.deepEqual([result.state, result.sourceVersion, result.accepted.origin, result.accepted.turns],
        ['native-placement', sourceVersion, origin, turns]);
      const { foundations, stageSha256, pavedStageSha256 } = result.accepted;
      assert.ok(foundations > 0);
      openMountedPair(pair, scope, origin, overlay, stageSha256, pavedStageSha256);
      return { scope, origin, foundations, stageSha256, pavedStageSha256 };
    });

  assert.deepEqual([joint.qualification.identity, joint.qualification.wholeSettlementQualified, joint.qualification.originalSaveUnchanged],
    [frostfold, false, true]);
  const { placementSha256, pavingSha256 } = joint.qualification;
  const { stage, roofDigest } = openMountedPair(joint, frostfold, frostfoldOrigin, overlay, placementSha256, pavingSha256);
  assert.equal(stage.plots.length, 2);
  assert.ok(stage.plots.some(plot => plot.canonicalId === 'r1:farm-barn:snow:medium:001'));
  assert.deepEqual([installed.stage, installed.scope, installed.errors, installed.receipts, installed.wholeSettlementQualified],
    ['original Frostgate paid check-in and rest recovered offline in scoped Snow service fixture', frostfold, [],
      { placementSha256, pavedStageSha256: pavingSha256 }, false]);
  const { lodging, cold } = installed;
  assert.deepEqual([lodging.canonicalId, lodging.sourceVersion, lodging.guestRooms, lodging.spent, lodging.wallet,
    lodging.checkIn.request.source, lodging.rest.request.source, lodging.innkeeper.actor.grounded, lodging.exactColdEntitlement,
    lodging.wrongRoomRefused, lodging.repeatRefused, lodging.exactCold, cold.offline, cold.glError, cold.contextLost],
    [canonicalId, sourceVersion, inn.rooms.length, 120, 760, 'civ:lodging:check-in', 'civ:lodging:rest',
      true, true, true, true, true, true, 0, false]);

  const receipt = { canonicalId, sourceVersion, turns, status: 'pending-canonical-review',
    producerPublication: { path: publication, blob: publicationBlob }, native: cite(nativeSha), functional: cite(installedSha),
    placementReceipt: cite(frostfoldTerrainDigest),
    roof: { cells: roofCells, peak, indexedBytes, overlaySha256: roofDigest }, fixtureOverrides, natural };
  if (!visualPath) return { ...receipt, visualRequired: true, packetWritten: false };
  const originalVisual = await verifyVisual(visualPath, images, installed, roofDigest);
  const assetsPath = await realpath(assets);
  const outputParent = await realpath(dirname(resolve(output)));
  const scoped = relative(assetsPath, outputParent);
  assert.ok(scoped === '..' || scoped.startsWith('..' + sep) || isAbsolute(scoped),
    'Write the Frostgate candidate outside the production assets tree');

  const receivingPath = resolve(production, 'service-receiving.mjs');
  const { fixtureOverlays } = await import(pathToFileURL(receivingPath));
  assert.ok(!Object.hasOwn(fixtureOverlays, canonicalId));
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  const entries = [{ ...receipt, classes: ['village'], role: 'staffed paid lodging', source: witness.producer,
    placement: witness.placement, nativeSnapshot: witness.nativeSnapshot, guestRooms: inn.rooms.length, materials, originalVisual }];
  const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries,
    payloads: new Map([[sourceVersion, payload]]), candidateReceiving: { ...fixtureOverlays, [canonicalId]: newFixture } });
  return { ...receipt, ...result, visual: originalVisual, packetWritten: true };
}
