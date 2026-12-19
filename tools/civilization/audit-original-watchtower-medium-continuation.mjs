import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decodeManual14ExpandedDocument, encodeManual14ExpandedDocument, MANUAL14_EXPANDED_MAX_RECORD,
  verifyManual14ExpandedDocument } from '../../src/builder-assets/manual14-expanded-documents.mjs';
import { openManual14ExpandedStore } from '../../src/builder-assets/manual14-expanded-store.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey } from '../../src/builder-assets/manual14-mesh.mjs';
import { MANUAL_FIVE_PACK_CATALOG } from '../../src/builder-assets/manual-five-pack.mjs';
import { prepareCombinedSettlementRoad } from '../../src/civilization/combined-settlement-region.mjs';
import { resolveHearthCell, validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { openExpandedManual14World } from '../../src/civilization/manual14-expanded-world.mjs';
import { openManual14ConstructionWorldStorage } from '../../src/civilization/manual14-construction-world-storage.mjs';
import { withVillagePlacementOwner } from '../../src/civilization/placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave }
  from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { writeStagedVillagePaving } from '../../src/civilization/road-placement.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { mountSettlementConstruction, originalModuleStaticPlacements, prepareSettlementMaterializer }
  from '../../src/civilization/settlement-materializer.mjs';
import { discoverSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const read = async path => await readFile(new URL(path, evidence));
const [builder, reportPath, pairPath, ...extra] = process.argv.slice(2);
const options = { includePack3: true, allowCompactPack1: true, includeConstructionFence: true };
const controlKey = worldSlotKey(179), control = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
if (builder === '--measure-residency') {
  const bytes = await readFile(reportPath);
  const fixtureSha256 = sha(bytes);
  assert.equal(fixtureSha256, '1f180c161a2752cd33f632e5e90bffe40dc7c8ac09bd85d55a7c302a64fec1e8');
  const { identity, placement, paving, result } = JSON.parse(gunzipSync(bytes));
  const before = openVillagePlacementStage(placement, identity).stage.before;
  const after = openVillagePlacementStage(paving, identity).stage.staged;
  assert.deepEqual(after.manual14.map(sha), result.constructionDigests);
  const samples = [];
  for (const { label, image, logicalRows } of [
    { label: 'original-town', image: before, logicalRows: 2628 },
    { label: 'exact-town-and-city', image: after, logicalRows: 4470 },
  ]) {
    const disk = draftVillagePlacementStorage(identity.seed, image);
    const store = await openManual14ExpandedStore(disk, identity);
    assert.equal(store.state, 'current');
    assert.equal(store.view.count, logicalRows);
    const port = openManual14ConstructionWorldStorage(disk, { ...identity,
      constructionFence: image.constructionFence[0], manual14: image.manual14 });
    const { source, world } = openM2World(port, planM2WorldChoice(String(identity.seed)));
    assert.equal(source, 'primary');
    const { manual14, validateUpperFurnishings } = mountSettlementConstruction(world, port, { ...options, expandedManual14Store: store });
    const layers = validateUpperFurnishings();
    const { layer } = manual14;
    const cold = layer.residency();
    const directory = [...store.view.directory];
    for (const direction of [directory, directory.toReversed()]) for (const [section, { count }] of direction) {
      const rows = layer.entriesInSection(...section.split(',').map(Number));
      assert.equal(rows.length, count);
      const entry = rows.at(-1);
      assert.equal(layer.get(entry.at).numericId, store.view.readRow(entry.at).numericId);
    }
    const traversed = layer.residency();
    assert.equal(traversed.logicalRows, logicalRows);
    const maximumPageRows = Math.max(...directory.map(([, { count }]) => count));
    assert.ok(traversed.peakDecodedRows <= MANUAL14_MAX_CELLS);
    assert.ok(traversed.cachedRows <= MANUAL14_MAX_CELLS / 2 - 1);
    assert.deepEqual(readVillagePlacementSave(disk, identity.seed, options), image);
    samples.push({ label, primary: image.manual14[0].length, previousGood: image.manual14[1].length,
      maximumPageRows, visits: directory.length * 2, cold, traversed,
      largestCheckedUpperSectionBytes: Math.max(0, ...layers.map(({ bytes }) => bytes)) });
  }
  const measurement = { identity, fixtureSha256, decodedRowCap: MANUAL14_MAX_CELLS, samples,
    scope: 'Native physical decoded rows and validated section bytes. No process heap, GPU device residency or iPhone frame measurement.',
    elapsedMs: Math.round(performance.now() - started) };
  await writeFile(pairPath, JSON.stringify(measurement, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(measurement));
  process.exit(0);
}
if (builder === '--export-cold') {
  const { identity, paving, result } = JSON.parse(gunzipSync(await readFile(reportPath)));
  assert.equal(sha(paving), result.paving);
  const { stage, state } = openVillagePlacementStage(paving, identity);
  assert.equal(state, 'verified');
  assert.deepEqual(stage.staged.manual14.map(sha), result.constructionDigests);
  await writeFile(pairPath, JSON.stringify({ identity, staged: stage.staged, paving }), { flag: 'wx' });
  process.exit(0);
}
if (builder === '--verify-v1270-downgrade') {
  const { identity, staged, paving } = JSON.parse(await readFile(reportPath, 'utf8'));
  assert.equal(JSON.parse(staged.manual14[0]).state.pageEncoding, 'cells-v1');
  assert.equal(JSON.parse(staged.manual14[1]).state.pageEncoding, undefined);
  const disk = draftVillagePlacementStorage(identity.seed, staged);
  disk.setItem(controlKey, control);
  const attemptedWrites = [];
  const port = { getItem: key => disk.getItem(key),
    setItem: key => { attemptedWrites.push(key); throw Error('Downgrade attempted a save write'); },
    removeItem: key => { attemptedWrites.push(key); throw Error('Downgrade attempted a save removal'); } };
  // The stock startup exclusive lease calls this exact gate before it opens terrain or enables play.
  let startupRefusal;
  await assert.rejects(openExpandedManual14World(port, { ...identity, constructionFence: staged.constructionFence[0],
    hasWriteAuthority: () => true }), error => {
    startupRefusal = error.message;
    return /^Expanded construction needs its exact current save before play[.]/.test(error.message);
  });
  const oldStage = openVillagePlacementStage(paving, identity);
  assert.equal(oldStage.state, 'invalid-stage');
  const store = await openManual14ExpandedStore(port, { ...identity, hasWriteAuthority: () => true });
  assert.deepEqual([store.state, store.writable, store.view.revision, store.view.count], ['previous-good', false, 3, 2628]);
  assert.deepEqual(readVillagePlacementSave(disk, identity.seed, options), staged);
  assert.equal(disk.getItem(controlKey), control);
  assert.deepEqual(attemptedWrites, []);
  const output = { identity, startupRefusal, oldStage: oldStage.state, storeState: store.state, writable: store.writable,
    previousGoodRevision: store.view.revision, previousGoodRows: store.view.count, pairSha256: staged.manual14.map(sha),
    exactOwners: true, exactHistoricalSchema1: true, attemptedWrites, elapsedMs: Math.round(performance.now() - started) };
  await writeFile(pairPath, JSON.stringify(output, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(output));
  process.exit(0);
}
assert.ok(builder && reportPath && !extra.length, 'Pass PINNED_BUILDER NEW_REPORT.json [NEW_STAGES.json.gz | --wire]');
const fixtureBytes = await read('original-temperate-watchtower-expanded-stock-fixture.json.gz');
assert.equal(sha(fixtureBytes), '36920441f16aca3c26637ba9dfb14505c1e34a0941cd4490ec8c5ce19ed94f4e');
const priorProofBytes = gunzipSync(await read('original-temperate-watchtower-v1268-stock-and-cold.json.gz'));
assert.equal(sha(priorProofBytes), '1dd68a12788b920801c46c14137d9a118ccf21f398dd6f41bbc1936dc310474e');
const reconciliationBytes = await read('original-builder-handoff-v1270-201-qualified-reconciliation.json.gz');
const reconciliationSha256 = '445f530415d79ea1ee0978b517e9cb8f6d44ff12f0fe59da6957eb0d08883bcf';
assert.equal(sha(reconciliationBytes), reconciliationSha256);
const followups = ['medium:1', 'small:1', 'small:2'].map(suffix => 'r3:watchtower:temperate:' + suffix);
const readyRows = JSON.parse(gunzipSync(reconciliationBytes)).reconciliation
  .filter(row => followups.includes(row.canonicalId)).map(({ canonicalId, sourceVersion, action, eligibleClasses }) =>
    ({ canonicalId, sourceVersion, action, eligibleClasses }));
assert.equal(readyRows.length, 3);
assert.ok(readyRows.every(row => row.action === 'automated-verification'));
const { identity, paving, tower, edit } = JSON.parse(gunzipSync(fixtureBytes));
const priorProof = JSON.parse(priorProofBytes), { seed, generator } = identity;
const setup = planM2WorldChoice(String(seed)), scope = { seed, generator, site: 'civ:surface-v1:-1777979795:-1:-2' };
const { stage: original } = openVillagePlacementStage(paving, identity);
assert.deepEqual(original.plots, [tower]);
const initial = decodeManual14ExpandedDocument(original.staged.manual14[0], identity);
assert.equal(initial.revision, 1);
const editKey = manual14ChunkKey(edit.cell), withBrick = structuredClone(initial.pages);
const loggedPage = withBrick.find(page => page.key === editKey);
if (loggedPage) loggedPage.changes.push({ at: edit.cell, row: edit.row });
else withBrick.push({ key: editKey, changes: [{ at: edit.cell, row: edit.row }] });
const previous = encodeManual14ExpandedDocument(identity, 2, { sources: initial.sources, pages: withBrick });
const primary = encodeManual14ExpandedDocument(identity, 3, initial);
assert.deepEqual([sha(previous), sha(primary)], edit.hashes);
assert.deepEqual([sha(previous), sha(primary)], [priorProof.cold.previousGood, priorProof.cold.primary]);
assert.deepEqual(priorProof.cold.receipts, priorProof.receipts);
const before = { ...original.staged, manual14: [primary, previous] };
const resolveManual14Source = () => assert.fail('These exact placed images use literal original rows');
const [{ builderHead, builderTree, sources, inherited }, { createPlacementContract, planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(builder), import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs'))),
]);
const id = 'r3:watchtower:temperate:medium:1', pin = sources.get(id);
assert.equal(pin.version, 'ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d');
const { blueprint } = await readPinnedBlueprint(inherited, pin);
const sourceCells = originalModuleStaticPlacements(blueprint, pin.version);
const manual = sourceCells.filter(row => row.asset.startsWith('pack1:')), roof = sourceCells.filter(row => row.asset.startsWith('pack3:'));
assert.deepEqual([manual.length, roof.length], [1842, 55]);

if (pairPath === '--wire') {
  const terminalBytes = await read('original-temperate-medium-watchtower-v1270-literal-save-refusal.json');
  const terminalSha256 = '7869d5c76f6ceba2fdbac65918f8e28518245db4bb6f2c58a10f46ee6ec49327';
  assert.equal(sha(terminalBytes), terminalSha256);
  const terminal = JSON.parse(terminalBytes);
  assert.deepEqual([terminal.sourceVersion, terminal.scope, terminal.priorExactPair], [pin.version, scope, [sha(primary), sha(previous)]]);
  const envelope = state => JSON.stringify({ state, checksum: saveFingerprint(JSON.stringify(state)) });
  const recipes = new TextEncoder().encode(JSON.stringify(blueprint));
  const assets = new Map(MANUAL_FIVE_PACK_CATALOG.map(({ symbol, numericId }) => [numericId, symbol]));
  const byteCounts = [];
  for (const { origin, reason } of terminal.observations) {
    assert.equal(reason, 'Expanded Manual 1/4 record exceeds its ASCII save budget');
    const location = point => point.map((value, axis) => value + origin[axis]);
    const rows = manual.map(cell => {
      const shape = resolveHearthCell(cell);
      return { at: location(cell.at), asset: cell.asset, numericId: shape.numericId, orientation: shape.orientation,
        ...(shape.variant !== null && { variant: shape.variant }), ...(cell.supportAt && { supportAt: location(cell.supportAt) }) };
    });
    const pages = new Map();
    for (const row of rows) {
      const key = manual14ChunkKey(row.at);
      if (!pages.has(key)) pages.set(key, { key, changes: [] });
      pages.get(key).changes.push({ at: row.at, row });
    }
    // Canonicalize each independently bounded half with the real writer before
    // measuring the exact union that the existing whole-record limit refuses.
    const medium = decodeManual14ExpandedDocument(encodeManual14ExpandedDocument(identity, 4,
      { sources: [], pages: [...pages.values()] }), identity);
    const old = decodeManual14ExpandedDocument(primary, identity);
    const combined = [...old.pages, ...medium.pages].sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    assert.equal(new Set(combined.map(page => page.key)).size, combined.length);
    const literalState = { ...old, revision: 4, pages: combined };
    const literal = envelope(literalState);
    assert.ok(literal.length > MANUAL14_EXPANDED_MAX_RECORD);
    const count = combined.reduce((sum, page) => sum + page.changes.length, 0);
    assert.equal(count, 4470);

    const stableRows = medium.pages.flatMap(page => page.changes.map(change => change.row));
    const { fingerprintManual14Rows } = await import('../../src/builder-assets/manual14-expanded-store.mjs');
    const original = { canonicalId: id, sourceVersion: pin.version, origin, turns: 0, count: rows.length,
      recipeSha256: sha(recipes), rowsSha256: await fingerprintManual14Rows(rows) };
    const sourceBacked = encodeManual14ExpandedDocument(identity, 4, { sources: [original], pages: old.pages });
    const verified = await verifyManual14ExpandedDocument(sourceBacked, identity, request => {
      assert.deepEqual(request, original);
      return { recipeBytes: recipes, rows };
    });
    assert.equal(verified.count, count);
    for (const row of stableRows) assert.deepEqual(verified.readSourceRow(row.at), row);
    for (const { at, row } of old.pages.flatMap(page => page.changes)) assert.deepEqual(verified.readRow(at), row);

    // Measure the compact tagged wire exactly. Its typed decoder is responsible
    // for the real save; this diagnostic checks the reversible projection.
    const tuples = combined.map(({ key, changes }) => ({ key, changes: changes.map(({ at, row }) => row ? [
      ...at, row.numericId, row.orientation, row.variant ?? null, ...(row.supportAt ? [row.supportAt] : []),
    ] : at) }));
    const expandedTuples = tuples.map(({ key, changes }) => ({ key, changes: changes.map(row => {
      const at = row.slice(0, 3);
      if (row.length === 3) return { at, row: null };
      const [, , , numericId, orientation, variant, supportAt] = row;
      return { at, row: { at, asset: assets.get(numericId), numericId, orientation, ...(variant === null ? {} : { variant }),
        ...(supportAt === undefined ? {} : { supportAt }) } };
    }) }));
    assert.deepEqual(expandedTuples, combined);
    const { format, seed, generator, revision, sources } = literalState;
    const tupleProjection = envelope({ format, seed, generator, revision, pageEncoding: 'cells-v1', sources, pages: tuples });
    byteCounts.push({ origin, distinctPages: combined.length, mediumRows: rows.length, logicalRows: count,
      literalPrimary: Buffer.byteLength(literal), sourceBackedPrimary: Buffer.byteLength(sourceBacked),
      tupleProjectionPrimary: Buffer.byteLength(tupleProjection), priorPrimary: Buffer.byteLength(primary),
      selectedPreviousGood: Buffer.byteLength(primary), externalExactRecipe: recipes.byteLength,
      authenticatedRowsSha256: original.rowsSha256, sourceReferencePrimarySha256: sha(sourceBacked) });
  }
  const wire = { scope, canonicalId: id, sourceVersion: pin.version, terminalSha256, recordLimit: MANUAL14_EXPANDED_MAX_RECORD,
    priorPreviousGood: Buffer.byteLength(previous), byteCounts, elapsedMs: Math.round(performance.now() - started),
    scopeNote: 'Exact measured literal and authenticated source representation. Tuples measure a hypothetical wire shape with no live writes.' };
  await writeFile(reportPath, JSON.stringify(wire, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(wire));
  process.exit(0);
}

async function cold(image) {
  const disk = draftVillagePlacementStorage(seed, image);
  const store = await openManual14ExpandedStore(disk, { ...scope, resolveSource: resolveManual14Source });
  assert.equal(store.state, 'current');
  const port = openManual14ConstructionWorldStorage(disk, { ...scope, constructionFence: image.constructionFence[0], manual14: image.manual14 });
  const { source, world } = openM2World(port, setup);
  assert.equal(source, 'primary');
  const physical = mountSettlementConstruction(world, port, { ...options, expandedManual14Store: store });
  const renderer = physical.validateUpperFurnishings();
  return { disk, store, world, renderer };
}
const prior = await cold(before);
prior.disk.setItem(controlKey, control);
const site = discoverSettlementSite(prior.world, -1, -2);
assert.deepEqual([site?.id, site?.biome, site?.classification], [scope.site, 'temperate', 'city']);
const contract = createPlacementContract(originalModulePlacement(blueprint, pin.version, site.biome));
assert.equal(prior.store.view.count, 2628);
assert.ok(isSettlementSizeEligible(site.classification, blueprint.size));
const [width, , depth] = contract.dimensions;
const trade = { tradeApproach: true, detourApproach: true };
const centers = [[-440 + Math.floor(width / 2), 8, -1046 + Math.floor(depth / 2)], site.center];
const accepted = [];
const scan = scanHearthPlot(prior.world, site, contract, planBuildingPlacement, site.classification, {
  ...trade, centers, radius: 10, stride: 2, includeFineAlignments: true,
  screenPose(plan) {
    const at = point => point.map((value, axis) => value + plan.origin[axis]);
    try {
      validateHearthManual14Budget(manual, plan, at, true);
      validateHearthRoofBudget({ staticPlacements: roof }, plan, at);
    } catch (error) {
      if (!error.sectionKey) throw error;
      return error.constructor.name;
    }
  },
  acceptPlacement(candidate) {
    accepted.push(candidate);
    return accepted.length >= 2 || 'second-pose-control';
  },
});
let step = scan.next();
while (!step.done) step = scan.next();
const { attempts, refusals } = step.value;

function walkOriginal(world, plan) {
  const { nodes, edges } = blueprint.navigation;
  const byId = new Map(nodes.map(node => [node.id, node]));
  const route = [];
  function positions(a, b) {
    const length = Math.abs(b.x - a.x) + Math.abs(b.z - a.z);
    assert.ok(length && (a.x === b.x || a.z === b.z));
    return Array.from({ length: length + 1 }, (_, i) => [
      plan.origin[0] + a.x + i * Math.sign(b.x - a.x),
      plan.origin[1] + a.y + i * (b.y - a.y) / length,
      plan.origin[2] + a.z + i * Math.sign(b.z - a.z),
    ]);
  }
  for (const { from, to, kind } of edges) {
    const a = byId.get(from), b = byId.get(to), diagonal = a.x !== b.x && a.z !== b.z;
    assert.ok(!diagonal || kind === 'level' && a.y === b.y);
    const paths = diagonal ? [{ x: a.x, y: a.y, z: b.z }, { x: b.x, y: a.y, z: a.z }].map(turn =>
      [...positions(a, turn), ...positions(turn, b).slice(1)]) : [positions(a, b)];
    const grounded = paths.map(points => points.map(([x, y, z]) => ({ x, z, feet: [y, y - .5, y + .5].find(feet =>
      !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5)) })))
      .find(path => path.every(point => point.feet !== undefined) &&
        traverseRetainedDescent(world, path).ok && traverseRetainedDescent(world, path.toReversed()).ok);
    if (!grounded) return { ok: false, refusedEdge: [from, to] };
    route.push(...grounded.slice(route.length ? 1 : 0));
  }
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  return { ok: forward.ok && reverse.ok, positions: route.length, forward, reverse, route };
}

function verifyPriorOwners(world, store, image) {
  for (const name of ['profile', 'pack5', 'constructionFence']) assert.deepEqual(image[name], before[name], name);
  const oldRows = prior.store.view.pages.flatMap(page => page.changes);
  for (const { at, row } of oldRows) assert.deepEqual(store.view.readRow(at), row);
  const sameCoordinates = (current, old, key) => {
    const rows = new Map(current.map(row => [key(row), row]));
    for (const row of old) assert.deepEqual(rows.get(key(row)), row);
  };
  const tuple = row => row.slice(0, 3).join(',');
  sameCoordinates(world.save().edits, prior.world.save().edits, tuple);
  sameCoordinates(world.pack2Snapshot().cells, prior.world.pack2Snapshot().cells, tuple);
  sameCoordinates(world.pack3Runtime.entries(), prior.world.pack3Runtime.entries(), row => row.at.join(','));
}

const observations = [];
let result;
for (const candidate of accepted) {
  const { plan } = candidate;
  const survey = { site, plots: [{ candidate, contract, ...trade }],
    isCurrent: () => readVillagePlacementSave(prior.disk, seed, options).manual14[0] === primary };
  let phase = 'released-expanded-selector';
  try {
    const materializer = await prepareSettlementMaterializer({ world: prior.world, survey,
      catalog: { async loadBlueprint(requested, { settlement, version }) {
        assert.deepEqual([requested, settlement, version], [id, 'city', pin.version]);
        return blueprint;
      } }, buildHearthsDoorSuccessor: () => assert.fail('The known original is an R3 module') });
    let readback;
    const draft = await materializer.stageForWorld(prior.disk, { manual14Expansion: { resolveSource: resolveManual14Source },
      resolveManual14Source }, value => { readback = value; });
    assert.ok(draft.ok, JSON.stringify(draft));
    assert.equal(JSON.parse(draft.record).version, 12);
    const placed = openVillagePlacementStage(draft.record, scope).stage;
    assert.deepEqual(placed.before, before);
    assert.deepEqual(placed.staged.manual14.map(raw => decodeManual14ExpandedDocument(raw, scope).revision), [4, 3]);
    assert.equal(placed.staged.manual14[1], primary);
    assert.equal(JSON.parse(placed.staged.manual14[0]).state.pageEncoding, 'cells-v1');
    assert.equal(Buffer.byteLength(placed.staged.manual14[0]), 132994);
    const built = readback.reopened.world, mounted = readback.expandedManual14Store;
    mountSettlementConstruction(built, readback.storage, { ...options, expandedManual14Store: mounted });
    phase = 'original-navigation';
    const navigation = walkOriginal(built, plan);
    assert.ok(hasWalkableSettlementEntrance(built, candidate) && navigation.ok, JSON.stringify(navigation));
    phase = 'ordinary-city-road';
    const origin = candidate.approaches[0].at(-1), [x, , z] = origin, reserved = hearthPlotReservation(candidate);
    let road, route;
    roads: for (const distance of [6, 10]) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const tx = x + dx * distance, tz = z + dz * distance;
      if (reserved(tx, tz)) continue;
      const bearing = readSettlementPlotBearing(built, tx, tz, site.biome);
      if (!bearing || bearing.water) continue;
      const link = findVillageConnection(built, site, origin, [tx, bearing.topY + 1, tz], reserved);
      if (!link?.forward.ok || !link.reverse.ok) continue;
      const attempt = prepareCombinedSettlementRoad({ ...draft, survey: { ...survey, links: [link.route] },
        verifyNavigation: true }, readback);
      if (attempt.ok) {
        road = attempt.record;
        route = link.route;
        break roads;
      }
    }
    assert.ok(road, 'No native road continuation in the bounded current City scope');
    assert.ok(consecutiveVillageRoadStages(draft.record, road, scope));
    const paved = openVillagePlacementStage(road, scope).stage;
    assert.deepEqual(paved.staged.manual14, placed.staged.manual14);
    phase = 'leased-writes-and-cold-owners';
    const ownerHost = disk => ({ storage: disk, scope, isolated: false,
      verifyWriteAuthority: check => check.seed === seed && check.generator === generator && check.site === scope.site });
    const disk = draftVillagePlacementStorage(seed, before);
    disk.setItem(controlKey, control);
    await withVillagePlacementOwner(ownerHost(disk), async owner => {
      assert.equal((await owner.prepare(draft.record)).state, 'prior');
      assert.equal((await owner.apply(port => writeReviewedVillageSave(port, placed))).state, 'staged');
    });
    const roadDisk = draftVillagePlacementStorage(seed, readVillagePlacementSave(disk, seed, options));
    roadDisk.setItem(controlKey, disk.getItem(controlKey));
    await withVillagePlacementOwner(ownerHost(roadDisk), async owner => {
      assert.equal((await owner.prepare(road)).state, 'prior');
      assert.equal((await owner.apply(port => writeStagedVillagePaving(port, scope, road))).state, 'staged');
    });
    assert.equal(roadDisk.getItem(controlKey), control);
    assert.deepEqual(readVillagePlacementSave(roadDisk, seed, options), paved.staged);
    const reopened = await cold(paved.staged);
    verifyPriorOwners(reopened.world, reopened.store, paved.staged);
    assert.equal(reopened.store.view.count, 4470);
    assert.deepEqual(verifyPavedVillageConnections(reopened.world, [route]), { ok: true });
    assert.ok(hasWalkableSettlementEntrance(reopened.world, candidate));
    for (const cell of sourceCells) {
      const at = cell.at.map((value, axis) => value + plan.origin[axis]);
      if (cell.asset === 'builtin:stone') assert.equal(reopened.world.get(...at), BLOCK.STONE);
      else if (cell.asset.startsWith('pack3:')) assert.equal(reopened.world.pack3Runtime.get(at).asset, cell.asset);
      else {
        const material = resolveHearthCell(cell);
        const actual = material.sourcePack === 1 ? reopened.store.view.readRow(at)?.numericId : reopened.world.get(...at);
        assert.equal(actual, material.numericId);
      }
    }
    const sectionControls = new Map();
    for (const cell of manual) {
      const at = cell.at.map((value, axis) => value + plan.origin[axis]);
      const section = manual14ChunkKey(at);
      const row = reopened.store.view.readRow(at);
      if (!sectionControls.has(section)) sectionControls.set(section, { relative: cell.at, ...row });
    }
    result = { scope, canonicalId: id, version: pin.version, origin: plan.origin, turns: plan.turns, sourceRows: reopened.store.view.count,
      priorRows: prior.store.view.count, oldRevision: 3, newRevision: reopened.store.view.revision,
      pavingCells: paved.road.length, foundationCells: plan.foundationCells, navigation, renderer: reopened.renderer,
      placement: sha(draft.record), paving: sha(road), exactPriorOwners: true,
      constructionBytes: paved.staged.manual14.map(raw => Buffer.byteLength(raw)), constructionDigests: paved.staged.manual14.map(sha) };
    if (pairPath) await writeFile(pairPath, gzipSync(JSON.stringify({ identity: scope, placement: draft.record, paving: road,
      priorReceipts: priorProof.receipts, original: priorProof.tower, result, originalRoad: route, exterior: candidate.approaches[0], sectionControls: [...sectionControls] })), { flag: 'wx' });
    break;
  } catch (error) {
    observations.push({ origin: plan.origin, phase, reason: error.message.split('\n')[0], section: error.sectionKey });
  }
}
assert.deepEqual(readVillagePlacementSave(prior.disk, seed, options), before);
assert.equal(prior.disk.getItem(controlKey), control);
const report = { scope, original: priorProof.tower, priorReceipts: priorProof.receipts, priorExactPair: [sha(primary), sha(previous)],
  canonicalId: id, sourceVersion: pin.version, builderHead, builderTree, reconciliationSha256, readyRows, attempts, refusals, observations,
  ...(result && { result }), elapsedMs: Math.round(performance.now() - started) };
await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report));
if (!result) process.exitCode = 1;
