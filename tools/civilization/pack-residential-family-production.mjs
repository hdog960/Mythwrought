import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { pack3AssetBudget, pack3CompactAssetBudget, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { resolvePack5BuilderAsset } from '../../src/pack5-integration/catalog.mjs';
import { PACK5_GPU_PAGE_BYTES, pack5TerrainVertices } from '../../src/pack5-integration/terrain-buffer.mjs';
import { measureNorthRoofSections } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { stockGalleryRoofSchema, verifyStockGalleryRoof } from './verify-stock-gallery-roof.mjs';

const [builder, priorDirectory, output, ...options] = process.argv.slice(2);
const evidencePrefix = '--indexed-roof-evidence=';
const compactPrefix = '--compact-pack1-evidence=';
const galleryTerrainPrefix = '--gallery-terrain=';
const galleryInstalledPrefix = '--gallery-installed=';
const optionPaths = prefix => options.filter(option => option.startsWith(prefix)).map(option => option.slice(prefix.length));
const evidencePaths = optionPaths(evidencePrefix);
const reports = options.filter(option => !option.startsWith('--'));
assert.ok(builder && priorDirectory && output && reports.length && new Set(reports).size === reports.length,
  'Pass pinned Builder, the prior approved production directory, a new output directory and native housing qualification reports.');
const root = fileURLToPath(new URL('../../', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const ref = (bytes, id) => 'sha256:' + sha(bytes) + (id ? '#' + id : '');
const started = performance.now();
const { builderHead, builderTree, sources } = await openPinnedBuilderSources(builder);
const evidenceReports = prefix => Promise.all(optionPaths(prefix).map(async path => {
  const bytes = await readFile(path);
  return { path, bytes, data: JSON.parse(bytes) };
}));
const [galleryTerrain, galleryInstalled, compactReports] = await Promise.all([
  evidenceReports(galleryTerrainPrefix), evidenceReports(galleryInstalledPrefix), evidenceReports(compactPrefix),
]);
const observedGalleryTerrain = new Set();
for (const { data } of galleryTerrain) {
  assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
  assert.ok(data.saveUnchanged && data.site.biome === 'desert' && ['city', 'village'].includes(data.site.classification) &&
    settlementClassForSite(data.site.id) === data.site.classification);
  for (const row of data.results.filter(row => row.state === 'native-placement')) {
    const key = [data.site.id, row.canonicalId, row.sourceVersion].join('/');
    assert.ok(!observedGalleryTerrain.has(key), 'Duplicate original gallery house evidence on one terrain site');
    observedGalleryTerrain.add(key);
  }
}
assert.equal(new Set(galleryInstalled.map(({ data }) => data.canonicalId)).size, galleryInstalled.length);
assert.equal(options.length, reports.length + evidencePaths.length + galleryTerrain.length + galleryInstalled.length + compactReports.length);
const indexedByAsset = new Map();
const indexedMixedBySource = new Map();
const indexedContactsBySource = new Map();
const indexedReports = (await Promise.all(evidencePaths.map(path => readFile(path)))).flatMap(bytes => {
  const data = JSON.parse(bytes);
  if (data.schema !== 'mythwrought.indexed-roof-installed-cohort.v1') return [{ indexed: data, bytes }];
  assert.ok(Array.isArray(data.reports) && data.reports.length);
  return data.reports.filter(indexed => indexed.stage === 'indexed original roof rendered and recovered exactly offline')
    .map(indexed => ({ indexed, bytes }));
});
for (const { indexed, bytes } of indexedReports) {
  assert.equal(indexed.stage, 'indexed original roof rendered and recovered exactly offline');
  assert.equal(sources.get(indexed.source)?.version, indexed.sourceVersion);
  assert.equal(indexed.yaw, 0);
  assert.ok(Number.isSafeInteger(indexed.exactOriginalCells) && indexed.exactOriginalCells > 0);
  assert.ok(indexed.indexedSections > 0);
  const materials = new Map(Object.entries(indexed.materials ?? { [indexed.asset]: indexed.exactOriginalCells }));
  assert.ok([...materials.values()].every(count => Number.isSafeInteger(count) && count > 0));
  if (indexed.contacts) {
    assert.ok(indexed.compact && indexed.rawVertices > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT && indexed.visibleVertices <= PACK3_RUNTIME_INDEX_INPUT_LIMIT &&
      indexed.indexedDraws > 0 && indexed.roofVertices <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT && indexed.roofBytes <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36);
    assert.ok([indexed.layout, indexed.section].every(point => point?.length === 3 && point.every(Number.isSafeInteger)));
    assert.match(indexed.overlaySha256, /^[a-f0-9]{64}$/);
    assert.deepEqual(indexed.errors, []);
    const witnesses = indexedContactsBySource.get(indexed.sourceVersion) ?? [];
    witnesses.push({ ...indexed, materials, receipt: ref(bytes, indexed.source) });
    indexedContactsBySource.set(indexed.sourceVersion, witnesses);
    continue;
  }
  let raw = 0, vertices = 0, meshBytes = 0, cells = 0;
  for (const [asset, count] of materials) {
    const cost = (indexed.compact ? pack3CompactAssetBudget : pack3AssetBudget)(asset, indexed.yaw);
    raw += count * cost.raw;
    vertices += count * cost.vertices;
    meshBytes += count * cost.bytes;
    cells += count;
  }
  assert.equal(cells, indexed.exactOriginalCells);
  assert.ok(raw > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  if (indexed.compact) {
    assert.equal(indexed.rawVertices, raw);
    assert.ok(raw <= PACK3_RUNTIME_INDEX_INPUT_LIMIT);
  }
  assert.ok(vertices <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT && meshBytes <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36);
  if (indexed.roofVertices !== undefined) {
    assert.deepEqual([indexed.roofVertices, indexed.roofBytes], [vertices, meshBytes]);
    assert.ok(indexed.indexedDraws > 0);
  }
  assert.match(indexed.overlaySha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(indexed.errors, []);
  const evidence = { receipt: ref(bytes, indexed.source), vertices, meshBytes, materials, compact: indexed.compact === true };
  if (indexed.materials) {
    assert.ok(materials.size > 1 && Number.isSafeInteger(indexed.indexedDraws) && indexed.indexedDraws > 0);
    assert.ok([indexed.layout, indexed.section].every(point => point.length === 3 && point.every(Number.isSafeInteger)));
    const mixed = indexedMixedBySource.get(indexed.sourceVersion) ?? [];
    mixed.push({ ...evidence, layout: indexed.layout, section: indexed.section.join(',') });
    indexedMixedBySource.set(indexed.sourceVersion, mixed);
  } else {
    const key = [indexed.asset, evidence.compact].join(':');
    const shared = indexedByAsset.get(key) ?? [];
    shared.push(evidence);
    indexedByAsset.set(key, shared);
  }
}

function indexedRoofReceipts(blueprint, result) {
  const originalRoof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
  assert.ok(result.turns === 0 && originalRoof.every(cell => ['none', 'north'].includes(cell.orientation)));
  const compact = result.roofAlignment.compact === true;
  const sections = measureNorthRoofSections(originalRoof, result.roofAlignment.origin, { compact });
  const contacts = result.roofAlignment.contacts ? measureNorthRoofSections(originalRoof, result.roofAlignment.origin,
    { compact, contacts: true }) : null;
  const coveredContacts = (indexedContactsBySource.get(result.sourceVersion) ?? []).filter(witness => {
    if (!contacts || witness.layout.join(',') !== result.roofAlignment.origin.join(',')) return false;
    const [cx, index, cz] = witness.section, key = [cx, index, cz].join(',');
    const original = sections.get(key), visible = contacts.get(key);
    if (!original || !visible) return false;
    assert.deepEqual([witness.rawVertices, witness.visibleVertices, witness.roofVertices, witness.roofBytes, witness.materials],
      [original.raw, visible.raw, visible.vertices, visible.bytes, visible.counts]);
    return true;
  });
  const mixed = indexedMixedBySource.get(result.sourceVersion) ?? [];
  const coveredMixed = mixed.filter(witness => {
    const sourceSection = sections.get(witness.section);
    if (witness.layout.join(',') !== result.roofAlignment.origin.join(',') || !sourceSection) return false;
    assert.deepEqual(sourceSection.counts, witness.materials, 'Installed mix differs from the exact source section');
    return true;
  });
  const receipts = new Set();
  for (const [key, section] of sections) {
    if (section.raw <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) continue;
    if (contacts && section.raw > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT) {
      const visible = contacts.get(key);
      const witness = coveredContacts.find(row => row.section.join(',') === key &&
        visible.raw <= row.visibleVertices && visible.vertices <= row.roofVertices &&
        visible.bytes <= row.roofBytes && [...visible.counts].every(([asset, count]) => count <= row.materials.get(asset)));
      assert.ok(witness, 'Missing installed same-source roof contact evidence at the original material and density');
      receipts.add(witness.receipt);
      continue;
    }
    const candidates = section.counts.size === 1 ? indexedByAsset.get([section.counts.keys().next().value, compact].join(':')) ?? [] :
      coveredMixed.filter(witness => witness.section === key);
    const witness = candidates.find(evidence => evidence && section.vertices <= evidence.vertices &&
      evidence.compact === compact && section.bytes <= evidence.meshBytes &&
      [...section.counts].every(([asset, count]) => count <= evidence.materials.get(asset)));
    assert.ok(witness, 'Missing installed indexed roof evidence at the original material and density');
    receipts.add(witness.receipt);
  }
  assert.ok(receipts.size > 0);
  return [...receipts].sort();
}

async function verifyGalleryMount(result, overlay, blueprint) {
  const { canonicalId, sourceVersion } = result;
  const mounted = result.fixtureOverrides.flatMap(([index, patch]) => {
    const fixture = overlay.staticPlacements[index];
    if (!patch.at || fixture.asset !== 'pack4:064') return [];
    const shape = resolveManualFivePackAsset(fixture.asset, { numericId: fixture.numericId, orientation: fixture.orientation });
    const localBacking = patch.at.map((value, axis) => value + shape.supportOffsets[0][axis]);
    const wall = overlay.staticPlacements.find(row => row.asset === 'pack5:080' && row.at.every((value, axis) => value === localBacking[axis]));
    return wall ? [{ fixture, wall, localBacking, orientation: shape.orientation }] : [];
  });
  if (!mounted.length) return null;
  assert.equal(mounted.length, 1);
  assert.equal(result.turns, 0);
  const proof = galleryInstalled.find(({ data }) => data.canonicalId === canonicalId && data.sourceVersion === sourceVersion);
  assert.ok(proof, 'Original cross-pack gallery needs its installed physical and recovery evidence');
  const [{ fixture, wall, localBacking, orientation }] = mounted;
  const needsStockStrips = Boolean(result.roofAlignment?.instancedSections?.length);
  const exactStock = proof.data.schema === stockGalleryRoofSchema;
  assert.equal(exactStock, needsStockStrips, 'Original gallery roof must use its exact installed representation evidence');
  const stock = exactStock ? await verifyStockGalleryRoof({ ...proof, blueprint, result, localLamp: fixture.at, localBacking }) : null;
  const { scope, stageSha256, recovered, groundStops } = stock ?? proof.data;
  const classification = settlementClassForSite(scope.site);
  if (!stock) {
    assert.equal(proof.data.stage, 'original gallery mounting, grounded bedroom route and cold stock recovery verified');
    assert.ok(recovered.exactSave && recovered.historical && recovered.offline && recovered.mesh.furnishingVertices > 0);
    assert.deepEqual(proof.data.errors, []);
  }
  assert.ok(groundStops.length > 3 && groundStops.every(({ reached }) => reached.onGround && !reached.creative));
  const placements = galleryTerrain.flatMap(({ bytes, data }) => {
    if (data.site.classification !== classification) return [];
    const row = data.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion && row.state === 'native-placement');
    if (!row) return [];
    const { accepted } = row;
    assert.ok(accepted.turns === 0 && accepted.foundations > 0 && accepted.mountedEntrances.every(door => door.road));
    assert.ok(accepted.interiors.exactColdHousing);
    assert.deepEqual(accepted.interiors.rooms.map(({ room, bedVariant, bedRotation, routePositions }) => ({ room, bedVariant,
      bedRotation, routePositions })), result.rooms.map(({ room, bedVariant, bedRotation, route }) => ({ room, bedVariant,
      bedRotation, routePositions: route.length })));
    return [{ scope: { seed: data.seed, site: data.site.id, generator: data.generator }, stageSha256: accepted.stageSha256,
      origin: accepted.origin, evidence: ref(bytes, canonicalId) }];
  });
  assert.ok(new Set(placements.map(row => row.scope.seed)).size >= 2,
    'Original gallery mounting needs independent ordinary terrain evidence in its installed settlement class');
  const placement = placements.find(row => row.stageSha256 === stageSha256 && row.scope.site === scope.site &&
    row.scope.seed === scope.seed && row.scope.generator === scope.generator);
  assert.ok(placement);
  if (stock) for (const expected of stock.terrain)
    assert.ok(placements.some(row => row.stageSha256 === expected.stageSha256 && row.scope.site === expected.scope.site &&
      row.scope.seed === expected.scope.seed && row.scope.generator === expected.scope.generator &&
      row.origin.join(',') === expected.origin.join(',')), 'Missing exact independently checked stock strip terrain stage');
  const worldAt = point => point.map((value, axis) => value + placement.origin[axis]);
  assert.deepEqual([recovered.lamp, recovered.backing, recovered.light, recovered.wall.asset, recovered.wall.variant],
    [worldAt(fixture.at), worldAt(localBacking), { asset: fixture.asset, orientation, supports: [worldAt(localBacking)] }, wall.asset, wall.variant]);
  return { installed: ref(proof.bytes, canonicalId), classification, placements,
    ...(stock && { roofInstancing: { phase: stock.phase, sections: stock.sections, receipts: stock.receipts } }) };
}
const { pins: prior } = await import(pathToFileURL(resolve(priorDirectory, 'catalog-pins.mjs')));
const [indexBytes, approvalBytes, installedSmall, installedMedium, installedCity, installedCompactPack1] = await Promise.all([
  readFile(resolve(priorDirectory, 'catalog.json.gz')).then(gunzipSync),
  readFile(resolve(priorDirectory, 'production-approvals.json.gz')).then(gunzipSync),
  readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-13/ordinary-copperfold-production-stock-road-and-map.json.gz')),
  readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-13/ordinary-desert-production-six-installed-diagnostic.json')),
  readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-05/v359-stock-city-population.json')),
  readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-12/v876-pack1-lumberyard/dense-section.json')),
]);
assert.deepEqual([builderHead, indexBytes.length, sha(indexBytes), approvalBytes.length, sha(approvalBytes)],
  [prior.expectedBuilderHead, prior.expectedIndexBytes, prior.expectedIndexSha256, prior.expectedApprovalBytes, prior.expectedApprovalSha256]);
const catalog = JSON.parse(indexBytes), approval = JSON.parse(approvalBytes);
assert.equal(catalog.geometry.builderTree, builderTree);
assert.equal(approval.indexSha256, sha(indexBytes));
const installed = JSON.parse(gunzipSync(installedSmall)), medium = JSON.parse(installedMedium), city = JSON.parse(installedCity);
const compact = JSON.parse(installedCompactPack1);
assert.ok(installed.groundStops.length === 100 && installed.streetStops.length === 74 && installed.liveVillage.citizens.length === 11);
assert.ok(medium.offline && medium.cold.live.citizens.length === 11 && medium.cold.live.phase === 'reopened');
assert.equal(city.exactColdOrdinarySave, true);
assert.equal(city.workday.cityPopulation.residents.length, 32);
assert.ok(city.workday.cityPopulation.awake <= city.workday.awakeLimit && city.workday.citizen.actor.grounded);
assert.equal(compact.exactColdSidecar, true);
assert.deepEqual(compact.errors, []);
assert.deepEqual(compact.renderErrors, []);
assert.deepEqual(compact.rendered, compact.restored);
assert.equal(compact.placed.rows, compact.rendered.instances);
const compactWitnesses = [{ instances: compact.rendered.instances, vertices: compact.rendered.vertices,
  opaqueBytes: compact.rendered.vertices * 36, materialIds: compact.placed.originalShapeIds, receipt: ref(installedCompactPack1) }];
for (const { bytes, data } of compactReports) {
  assert.equal(data.schema, 'mythwrought.compact-pack1-installed-cohort.v1');
  for (const proof of data.reports.filter(row => row.exactColdSidecar)) {
    assert.equal(proof.stage, 'original compact Pack 1 section rendered and recovered exactly offline');
    assert.equal(sources.get(proof.source)?.version, proof.sourceVersion);
    assert.match(proof.overlaySha256, /^[a-f0-9]{64}$/);
    assert.deepEqual(proof.errors, []);
    assert.deepEqual(proof.renderErrors, []);
    const { section, placed, rendered } = proof;
    assert.deepEqual([placed.rows, placed.result.count, rendered.instances, rendered.vertices, rendered.opaqueBytes],
      [section.instances, section.instances, section.instances, section.vertices, section.opaqueBytes]);
    assert.deepEqual(placed.originalShapeIds, section.materialIds);
    assert.ok(placed.result.ok && placed.result.sourceExact && placed.result.verifiedSave &&
      section.compactInstances > 0 && section.compactInstances <= section.instances && section.vertices > 0 &&
      section.opaqueBytes > 0 && section.opaqueBytes <= section.vertices * 36);
    compactWitnesses.push({ ...rendered, materialIds: section.materialIds, receipt: ref(bytes, proof.source) });
  }
}

const existing = new Set(approval.admissions.map(row => row.canonicalId));
const geometry = { ...prior.geometry };
const previousReceiving = await import(pathToFileURL(resolve(priorDirectory, 'residential-receiving.mjs')))
  .catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND' || error.url !== pathToFileURL(resolve(priorDirectory, 'residential-receiving.mjs')).href) throw error;
    return { templates: [], fixtureOverlays: {} };
  });
const entries = [], exceptions = [], rooms = [...previousReceiving.templates], overrides = { ...previousReceiving.fixtureOverlays };
const newFiles = new Map(), meshSizes = new Map(), seen = new Set();
let transferGeometryReads = 0;
for (const filename of reports) {
  const archive = await readFile(filename);
  const report = JSON.parse(filename.endsWith('.gz') ? gunzipSync(archive) : archive);
  assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
  assert.equal(report.inspected, report.results.length);
  assert.equal(report.passed, report.results.filter(row => row.state === 'native-compatible').length);
  for (const result of report.results) {
    const { canonicalId, sourceVersion } = result;
    assert.ok(!seen.has(canonicalId), 'Duplicate native report for ' + canonicalId);
    seen.add(canonicalId);
    if (existing.has(canonicalId)) continue;
    if (result.state !== 'native-compatible') {
      exceptions.push({ canonicalId, sourceVersion, check: result.failedCheck, reason: result.reason });
      continue;
    }
    let check = 'source-and-native-evidence';
    try {
      check = 'alpha-source-scope';
      requireNewAlphaBuilding(result);
      check = 'source-and-native-evidence';
      const original = sources.get(canonicalId);
      assert.deepEqual([original.version, original.sourcePath, original.sourceBlob],
        [sourceVersion, result.producer.path, result.producer.blob]);
      assert.ok(result.nativeAccess.walkableCellsChecked > 0 && result.nativeSnapshot && result.rooms.length > 0);
      assert.ok(result.rooms.every(home => home.route.length > 1 && home.bedVariant));
      if (!result.originalWitness) {
        const basis = result.structuralBasis;
        assert.equal(basis?.sourceVersion, sourceVersion);
        assert.equal(basis.foundationContacts, result.placement.foundations.length);
        assert.ok(basis.exercisedFoundationCells > 0 && basis.outsidePortals === result.placement.entrances.length);
      }
      check = 'exact-geometry-transfer';
      const packed = await readFile(resolve(filename + '.geometry', sourceVersion + '.json.gz'));
      transferGeometryReads++;
      const payload = gunzipSync(packed);
      assert.equal(sha(payload), sourceVersion);
      const blueprint = JSON.parse(payload);
      assert.equal(blueprint.id, original.producerId ?? canonicalId);
      assert.equal(blueprint.category, 'house', 'Residential admissions require an original house');

      check = 'compact-pack1-runtime-evidence';
      const compactSections = result.compactPack1Sections ?? [];
      const compactReceipts = new Set();
      if (report.allowCompactPack1) {
        assert.ok(Array.isArray(result.compactPack1Sections), 'Compact Pack 1 native evidence is missing its section measurements');
        for (const section of compactSections) {
          const witness = compactWitnesses.find(row => section.compactInstances > 0 && section.compactInstances <= section.instances &&
            section.instances <= row.instances && section.vertices > 0 && section.vertices <= row.vertices &&
            section.opaqueBytes <= Math.min(row.opaqueBytes, section.vertices * 36) && section.materialIds.length &&
            section.materialIds.every(id => row.materialIds.includes(id)));
          assert.ok(witness, 'Compact Pack 1 section is outside the installed material and density evidence');
          compactReceipts.add(witness.receipt);
        }
      }

      check = 'indexed-roof-runtime-evidence';
      const indexedRoof = result.roofAlignment?.indexedBytes === undefined ? null : result.roofAlignment;
      const indexedReceipts = indexedRoof ? indexedRoofReceipts(blueprint, result) : [];
      check = 'receiving-fixtures-and-mesh';
      const fixture = { [blueprint.id]: { sourceVersion, overrides: result.fixtureOverrides } };
      const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion, { fixtureOverlays: fixture }, buildHearthsDoorSuccessor);
      assert.equal(overlay.doors.length, result.nativeAccess.doorPairsChecked);
      const galleryMount = await verifyGalleryMount(result, overlay, blueprint);
      if (result.roofAlignment?.instancedSections?.length)
        assert.ok(galleryMount?.roofInstancing, 'Missing exact stock roof instance evidence');
      let pack5Bytes = 0;
      for (const placement of overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack5:'))) {
        const { asset, variant } = placement;
        const rotation = (['north', 'east', 'south', 'west'].indexOf(placement.orientation === 'none' ? 'north' : placement.orientation) + result.turns) % 4;
        const key = JSON.stringify([asset, variant, rotation]);
        if (!meshSizes.has(key)) {
          const { descriptor, mesh } = resolvePack5BuilderAsset(asset, variant);
          meshSizes.set(key, pack5TerrainVertices(mesh(descriptor, { rotation })).byteLength);
        }
        assert.ok(meshSizes.get(key) <= PACK5_GPU_PAGE_BYTES);
        pack5Bytes += meshSizes.get(key);
      }
      const orientation = result.turns;
      const allowedClasses = blueprint.size === 'small' ? ['village', 'town'] : blueprint.size === 'medium' ?
        ['village', 'town', 'city'] : ['town', 'city'];
      if (galleryMount) assert.ok(allowedClasses.includes(galleryMount.classification));
      const supported = galleryMount ? [galleryMount.classification] : allowedClasses;
      const native = ref(archive, canonicalId);
      const visualPath = original.visualEvidence;
      check = 'version-and-family-evidence';
      const visual = typeof visualPath === 'string' ? await readFile(resolve(builder, 'docs/building-pool/unified', visualPath)) : null;
      const representation = ref(blueprint.size === 'small' ? installedSmall : blueprint.size === 'medium' ? installedMedium : installedCity);
      const entry = { canonicalId, sourceVersion, roles: ['residence'], classes: supported, orientation, rooms: result.rooms.length,
        native, nativeSnapshot: result.nativeSnapshot, ...(result.originalWitness ? { originalWitness: result.originalWitness } :
          { structuralBasis: result.structuralBasis }), familyInstalledEvidence: representation,
        ...(blueprint.size === 'large' ? { familyDensityEvidence: ref(installedCity) } : {}),
        ...(compactSections.length ? { compactPack1: { sections: compactSections, installed: compactReceipts.size === 1 ?
          [...compactReceipts][0] : [...compactReceipts].sort() } } : {}),
        ...(indexedRoof ? { indexedRoof: { ...indexedRoof, installed: indexedReceipts } } : {}),
        ...(galleryMount && { galleryMount }),
        visual: visual ? { receipt: ref(visual), path: visualPath } : { receipt: representation, scope: 'shared installed rendering' },
        pack5Bytes, originalSource: result.producer };
      const toLocal = point => point.map((coordinate, axis) => coordinate - result.nativeOrigin[axis]);
      const localRooms = result.rooms.map(home => ({ house: canonicalId, sourceVersion, origin: [0, 0, 0], turns: orientation,
        room: home.room, bed: toLocal(home.bed), bedVariant: home.bedVariant, bedRotation: home.bedRotation,
        route: home.route.map(toLocal) }));
      assert.ok(!newFiles.has(sourceVersion));
      entries.push(entry);
      rooms.push(...localRooms);
      if (result.fixtureOverrides.length) overrides[canonicalId] = { sourceVersion, overrides: result.fixtureOverrides };
      if (!catalog.sources.some(source => source.canonicalId === canonicalId)) {
        catalog.sources.push({ ...original, sourceSelection: 'bounded' });
        catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
          sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.byteLength });
      }
      geometry[sourceVersion] = 'ordinary-desert-production/housing';
      newFiles.set(sourceVersion, { packed, payload, result });
    } catch (error) {
      exceptions.push({ canonicalId, sourceVersion, check, reason: String(error.message).split('\n')[0] });
    }
  }
}
const decision = Buffer.from(JSON.stringify({ schema: 'mythwrought.residential-family-production.v1', builderHead, builderTree,
  priorProductionVersions: existing.size, newlyAdmitted: entries.length, entries, exceptions }, null, 2) + '\n');
const packedIndex = Buffer.from(JSON.stringify(catalog));
for (const entry of entries) {
  const { result } = newFiles.get(entry.sourceVersion);
  approval.admissions.push({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion,
    settlements: entry.classes, placement: result.placement, residentCapacity: entry.rooms,
    receipts: { structural: entry.originalWitness ? 'sha256:' + entry.originalWitness.digest + '#' + entry.canonicalId : entry.native,
      functional: entry.galleryMount?.installed ?? entry.native,
      visual: entry.visual.receipt, placement: entry.native, approval: ref(decision, entry.canonicalId) } });
}
approval.indexSha256 = sha(packedIndex);
const packedApprovals = Buffer.from(JSON.stringify(approval));
const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: packedIndex.length, expectedIndexSha256: sha(packedIndex),
  expectedApprovalBytes: packedApprovals.length, expectedApprovalSha256: sha(packedApprovals), geometry };
let testedReads = 0;
const reopened = await openProductionBoundedSettlementCatalog('http://localhost/residential-family/', { ...pins, createBuildingCatalog,
  fetchGeometry(url) {
    const name = url.pathname.split('/').at(-1);
    if (name === 'catalog.json') return new Response(packedIndex);
    if (name === 'production-approvals.json') return new Response(packedApprovals);
    testedReads++;
    return new Response(newFiles.get(name.slice(0, -5)).payload);
  },
});
assert.equal(reopened.qualifiedVersions, existing.size + entries.length);
assert.equal(reopened.catalog.query({}).length, 3030);
assert.equal(testedReads, 0);
for (const entry of entries) {
  const { blueprint } = await reopened.catalog.inspectPlacementSource(entry.canonicalId, entry.sourceVersion);
  assert.ok(blueprint);
}
assert.equal(testedReads, entries.length);
await mkdir(output);
await mkdir(resolve(output, 'housing'));
await Promise.all([...newFiles].map(([version, { packed }]) =>
  writeFile(resolve(output, 'housing', version + '.json.gz'), packed, { flag: 'wx' })));
await Promise.all([writeFile(resolve(output, 'catalog.json.gz'), gzipSync(packedIndex)),
  writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(packedApprovals)),
  writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n'),
  writeFile(resolve(output, 'residential-receiving.mjs'), 'export const templates = ' + JSON.stringify(rooms) + ';\n' +
    'export const fixtureOverlays = ' + JSON.stringify(overrides) + ';\n'),
  writeFile(resolve(output, 'decision.json'), decision)]);
console.log(JSON.stringify({ directory: relative(root, output), qualifiedVersions: reopened.qualifiedVersions, newlyAdmitted: entries.length,
  totalExamined: seen.size, transferGeometryReads, geometryReads: testedReads, meshFamilies: meshSizes.size, exceptions: exceptions.length,
  milliseconds: Math.round(performance.now() - started), decisionSha256: sha(decision) }));
