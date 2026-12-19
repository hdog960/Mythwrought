import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { openFrostfoldFrostmug } from '../src/civilization/reviewed-frostfold-frostmug.mjs';
import { inspectCombinedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { openSettlementCatalogOffer } from '../src/civilization/settlement-catalog-offer.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { indexTerrainTrianglesInFinalBuffers } from '../src/indexed-terrain-geometry.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { composeTerrainMesh, combineTerrainVertices } from '../src/terrain-mesh-composition.mjs';
import { BLOCK, meshChunk } from '../src/voxel.mjs';
import { UpperTerrainBudgetExceeded, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const root = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const read = name => readFile(new URL(name, root));
const hash = value => createHash('sha256').update(value).digest('hex');
const [witnessFile, nativeFile, ledgerFile, baseFile] = await Promise.all([
  read('2026-12-16/frostmug-frostfold/stock-witness.json.gz'),
  read('2026-12-16/frostmug-frostfold/native-extension.json.gz'),
  read('2026-12-16/frostmug-frostfold/placement-ledger.json'),
  read('2026-12-13/ordinary-snow-first-complete-native-stages.json.gz'),
]);
const witness = JSON.parse(gunzipSync(witnessFile));
const { record, report } = JSON.parse(gunzipSync(nativeFile));
const ledger = JSON.parse(ledgerFile);
const ledgerRaw = JSON.parse(ledger.value);
const { placement, paving } = JSON.parse(gunzipSync(baseFile));
const { scope } = witness.binding;
const citizenId = scope.site + ':frostmug-hearth:innkeeper';
const databaseName = V8_STORAGE_PREFIX + 'mythwrought-gameplay-transactions-v1';

test('portable Frostmug evidence authenticates the exact extension of the signed Frostfold pair', () => {
  assert.deepEqual([hash(witnessFile), hash(gunzipSync(witnessFile)), hash(nativeFile), hash(ledgerFile), hash(baseFile)], [
    '7102f2d74f85c93f98ceb3e5d23e5b3b5c60c16994ecf557a96fbaddf77b63de',
    '7f55dcaa6a57ddda1f8d5e00486e39127481f9ceb5a45645d5a14bd02da6972d',
    '2981b05402649e3b9bba0f5a5226f5907218a6a15e0f812b8e53e2e7aa95796f',
    '202e836fc03630719777b2fff109817156010c3e4d3e06ded1343d632ee8fb19',
    '67ad4f319cb75ac38edba0b2db6375e24f6f82d9d52fab58502afc4821a29279',
  ]);
  assert.deepEqual(ledgerRaw.receipts, witness.gameplay.receipts);
  assert.deepEqual([hash(placement), hash(paving), hash(record)],
    ledgerRaw.receipts.map(receipt => JSON.parse(receipt.request.evidence).digest));
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const before = openVillagePlacementStage(paving, scope).stage;
  const after = openVillagePlacementStage(record, scope).stage;
  assert.deepEqual(after.before, before.staged);
  assert.deepEqual(after.plots, [...before.plots, witness.binding.plot]);
  assert.deepEqual([report.retainedPlots, report.retainedPavers, report.newPavers.length], [7, 404, 5]);
});

test('the original Frostmug is offered only to Snow Villages without opening the reviewed-site scope', async () => {
  const { canonicalId, sourceVersion } = witness.binding.plot;
  const stock = await openOrdinaryDesertProduction({ assets: new URL('http://catalog.invalid/'), async fetcher(url) {
    return new Response(await readFile(new URL('../assets/civilization' + new URL(url).pathname, import.meta.url)));
  } });
  const entry = stock.catalog.get(canonicalId);
  assert.equal(entry?.sourceVersion, sourceVersion);
  assert.equal(entry.biome, 'snow');
  assert.deepEqual(entry.settlements, ['village']);
  assert.deepEqual(entry.placement.orientations, [0]);
  assert.ok(stock.catalog.query({ biome: 'snow', settlement: 'village' }).some(row => row.canonicalId === canonicalId));
  assert.ok(!stock.catalog.query({ biome: 'snow', settlement: 'town' }).some(row => row.canonicalId === canonicalId));
  assert.ok(!stock.catalog.query({ biome: 'temperate', settlement: 'village' }).some(row => row.canonicalId === canonicalId));
  const offer = openSettlementCatalogOffer({ catalog: stock.catalog,
    site: { id: 'civ:surface-v1:38612:-4:2', classification: 'village', biome: 'snow' }, isGeographicallyEligible: () => true });
  assert.equal(offer.ok, true);
  assert.ok(await stock.catalog.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }));
  assert.equal(await stock.catalog.loadBlueprint(canonicalId, { settlement: 'town', version: sourceVersion }), null);
});

function journal(override) {
  const { databases, indexedDB } = nativeJournalDatabases();
  const raw = structuredClone(ledgerRaw);
  override?.(raw);
  databases.set(databaseName, new Map([[GAMEPLAY_STORE, new Map([[JSON.stringify(ledger.key), JSON.stringify(raw)]])]]));
  return { databases, indexedDB };
}

test('stock Frostfold opens the exact staffed counter and rejects changed authority or paving', () =>
  inspectSavedVillageStage(record, async world => {
    const { databases, indexedDB } = journal();
    const view = Object.create(world);
    let missingPaver = false, current = true, observedWorkday = null, visitor = null;
    view.get = (x, y, z) => missingPaver && x === -435 && y === 7 && z === 2775 ? BLOCK.AIR : world.get(x, y, z);
    const ports = { indexedDB, storage: { getItem: () => null }, getWorld: () => view,
      readPlayer: () => visitor, readCitizen: id => id === citizenId ? observedWorkday : null,
      canTrade: () => false, isCurrent: () => current };
    const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: ports.isCurrent, includePaving: true });
    const baseline = { scope, placementSha256: status.placementSha256, pavedStageSha256: status.pavedStageSha256 };
    const service = await openOrdinarySettlement(ports, scope);
    assert.ok(service);
    const staff = service.citizens.filter(citizen => citizen.id === citizenId);
    assert.equal(staff.length, 1);
    assert.deepEqual([staff[0].registrationRevision, staff[0].placementRevision], [1, 3]);
    assert.equal(staff[0].isCurrent(), true);
    assert.equal(service.observe(), null);
    const savedVisitor = witness.gameplay.playerAtSave;
    visitor = { x: savedVisitor.x, feet: savedVisitor.feet, z: savedVisitor.z, onGround: true };
    observedWorkday = witness.gameplay.staff;
    const landmark = service.observe();
    assert.deepEqual({ id: landmark.id, label: landmark.label, point: landmark.point },
      { id: witness.gameplay.mark.id, label: witness.gameplay.mark.label, point: [-435, 9, 2784] });
    assert.equal(service.readLodgingOffer, undefined);
    assert.deepEqual(JSON.parse(databases.get(databaseName).get(GAMEPLAY_STORE).get(JSON.stringify(ledger.key))), ledgerRaw);
    assert.equal(await openFrostfoldFrostmug(ports, { ...baseline, scope: { ...scope, site: 'civ:surface-v1:1518278573:-2:3' } }), null);
    assert.equal(await openFrostfoldFrostmug(ports, { ...baseline, scope: { ...scope, generator: 'mythwrought-world-ascension-v45' } }), null);
    assert.equal(await openFrostfoldFrostmug(ports, { ...baseline, pavedStageSha256: '0'.repeat(64) }), null);
    for (const mutate of [
      raw => { raw.receipts.pop(); },
      raw => { raw.receipts[2].request.evidence = raw.receipts[1].request.evidence; },
      ...[['sourceVersion', '0'.repeat(64)], ['origin', [-439, 8, 2782]], ['turns', 1]].map(([key, value]) => raw => {
        const outcome = JSON.parse(raw.receipts[2].outcome);
        outcome.placements.at(-1)[key] = value;
        raw.receipts[2].outcome = JSON.stringify(outcome);
      }),
    ]) {
      const changed = journal(mutate);
      assert.equal(await openFrostfoldFrostmug({ ...ports, indexedDB: changed.indexedDB }, baseline), null);
      assert.equal(changed.databases.get(databaseName).get(GAMEPLAY_STORE).size, 1);
    }
    missingPaver = true;
    assert.equal(staff[0].isCurrent(), false);
    assert.equal(await openFrostfoldFrostmug(ports, baseline), null);
    missingPaver = false;
    current = false;
    assert.equal(await openFrostfoldFrostmug(ports, baseline), null);
  }, { allowCompactPack1: true }));

test('Frostmug literal roof and terrain reproduce the ordered triangles within the stock limits', () =>
  inspectSavedVillageStage(record, world => {
    const [cx, cz, section] = [-28, 174, 0];
    const terrain = meshChunk(world, cx, cz, section);
    const fittings = meshManual14Chunk(world.manual14Layer, cx, cz, section);
    const roof = world.pack3Runtime.compactChunkMesh(cx, cz, section);
    const dense = indexTerrainTrianglesInFinalBuffers(
      [terrain, fittings.opaque, fittings.indexedOpaque, roof].filter(Boolean), null,
      bytes => assert.ok(bytes <= witness.certificate.budget[0]));
    const compose = options => composeTerrainMesh(terrain, world.pack3Runtime, fittings.opaque, null,
      cx, cz, section, fittings.packedOpaque, fittings.indexedOpaque, options);
    assert.throws(() => compose(), UpperTerrainBudgetExceeded);
    const mesh = compose({ reuseSurfaceSource: true });
    assert.equal(mesh.indexedRoofSelectors, undefined);
    assert.deepEqual(mesh.indices, dense.indices);
    assert.equal(mesh.indices.length / 3, witness.certificate.triangleCount);
    assert.deepEqual(mesh.roofInstances, roof.roofInstances);
    const { positions, styleIds, texels } = mesh.styledOpaque;
    const expanded = new Float32Array(dense.vertices.length);
    for (let vertex = 0; vertex < styleIds.length; vertex++) {
      expanded.set(positions.subarray(vertex * 3, vertex * 3 + 3), vertex * 9);
      expanded.set(texels.subarray(styleIds[vertex] * 8, styleIds[vertex] * 8 + 6), vertex * 9 + 3);
    }
    assert.deepEqual(new Uint32Array(expanded.buffer), new Uint32Array(dense.vertices.buffer));
    const naturalWater = pack2WaterSectionVertices(world, cx, cz, section);
    const water = fittings.packedOpaque || fittings.indexedOpaque ? naturalWater :
      combineTerrainVertices(naturalWater, fittings.transparent);
    assert.equal(validateUpperSectionGeometry(mesh.vertices, water, mesh.indices,
      fittings.packedOpaque, mesh.roofInstances, mesh.indexedRoofSelectors, mesh.styledOpaque), witness.certificate.resident);
  }, { allowCompactPack1: true }));
