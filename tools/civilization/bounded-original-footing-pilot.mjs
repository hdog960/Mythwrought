import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { housePositions, placeHouse, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, chunkCoord, meshChunk, worldKey } from '../../src/voxel.mjs';
import { SELECTED_SEED_KEY } from '../../src/seeds.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { walkHouse } from './mounted-hearth-access.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const sha = raw => createHash('sha256').update(raw).digest('hex');

/** Plan the minimum certified fill beneath already transformed authored footings. */
export function planBoundedFootingFill(world, site, contract, contacts, baseY, {
  maxGradeDepth, maxGradeCells, reservedAt,
}) {
  assert.ok(Number.isSafeInteger(baseY) && Number.isSafeInteger(maxGradeDepth) && maxGradeDepth >= 0 &&
    Number.isSafeInteger(maxGradeCells) && maxGradeCells >= 0 && typeof reservedAt === 'function');
  assert.equal(contacts.length, contract.foundations.length);
  assert.ok(contacts.every(at => at.length === 2 && at.every(Number.isSafeInteger)));
  assert.equal(new Set(contacts.map(at => at.join(','))).size, contacts.length);
  const columns = contacts.map(([x, z]) => ({ x, z, bearing: readSettlementPlotBearing(world, x, z, site.biome) }));
  const missing = columns.find(({ bearing }) => !bearing || bearing.water || !Number.isSafeInteger(bearing.topY));
  if (missing) return { ok: false, reason: 'unverified-natural-bearing', column: [missing.x, missing.z] };
  const top = Math.max(...columns.map(({ bearing }) => bearing.topY));
  if (top >= baseY) return { ok: false, reason: 'cut-required' };
  const total = columns.reduce((sum, { bearing }) => sum + baseY - bearing.topY - 1, 0);
  if (total > contract.maxFoundationCells) return { ok: false, reason: 'foundation-budget', total };
  const target = Math.max(baseY - 1 - contract.maxFoundationDepth, top - contract.maxSurfaceRise);
  const edits = [];
  for (const { x, z, bearing: { topY } } of columns) {
    if (target - topY > maxGradeDepth) return { ok: false, reason: 'grade-depth', column: [x, z] };
    for (let y = topY + 1; y <= target; y++) {
      if (edits.length >= maxGradeCells) return { ok: false, reason: 'grade-budget' };
      const at = [x, y, z], check = inspectTerrainPreparationCell(world, at, 'fill', { reservedAt });
      if (!check.ok) return { ok: false, reason: check.reason, at: check.at };
      edits.push({ at, before: check.material, after: BLOCK.STONE });
    }
  }
  return { ok: true, edits, total, naturalMin: Math.min(...columns.map(({ bearing }) => bearing.topY)), naturalMax: top };
}

/** The original Builder transforms each authored contact. This pass only records coordinates. */
function originalContacts(builder, contract, pose) {
  const contacts = [];
  const read = builder.planBuildingPlacement(contract, pose, {
    isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
    surfaceAt(x, z) {
      contacts.push([x, z]);
      return { kind: 'desert', bearing: true, topY: pose.origin[1] - 1 };
    },
  });
  assert.ok(read.ok);
  return contacts;
}

function projectedTerrain(world, edits) {
  const cells = new Map(edits.map(({ at, after }) => [worldKey(...at), after]));
  const projected = Object.create(world);
  Object.defineProperty(projected, 'get', {
    value: (x, y, z) => cells.get(worldKey(x, y, z)) ?? world.get(x, y, z),
  });
  return projected;
}

function exactSurvey(world, site, contract, planner, { origin, turns }, options, reservedAt) {
  const [x, y, z] = origin, [width, , depth] = contract.dimensions;
  assert.deepEqual(contract.orientations, [turns]);
  const [w, d] = turns % 2 === 0 ? [width, depth] : [depth, width];
  return surveyHearthCityPlot(world, site, contract, planner, {
    ...options, isReserved: (px, pz) => reservedAt(px, y, pz),
    centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], radius: 1, stride: 1,
    screenFoundation: (px, pz) => px === x && pz === z ? undefined : 'different-pose',
  });
}

function relativeCell(cell, origin) {
  return cell.map((value, axis) => value - origin[axis]);
}

function savedShapeRows(world, layers, overlay, at, origin) {
  return overlay.staticPlacements.map(cell => {
    const point = at(cell.at), local = relativeCell(point, origin);
    const manual = layers.manual14.layer.get(point), roof = layers.pack3?.runtime.get(point), furnishing = layers.pack5.layer.cell(point);
    if (manual) return [local, manual.asset, manual.numericId, manual.orientation, manual.variant];
    if (roof) return [local, roof.asset, roof.id, roof.yaw, roof.authoredRoof];
    if (furnishing) return [local, furnishing.symbolicId, furnishing.variant, furnishing.rotation, relativeCell(furnishing.anchor, origin)];
    return [local, world.get(...point), world.rotationAt(...point), world.getPack2State(...point)];
  });
}

function measureUpperSections(world, layers, overlay, at) {
  const seen = new Map();
  for (const row of overlay.staticPlacements) {
    const [x, y, z] = at(row.at);
    const cx = chunkCoord(x), cz = chunkCoord(z), section = runtimeSectionForY(y);
    if (section > 0) seen.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  return [...seen].map(([key, [cx, cz, section]]) => {
    const fittings = meshManual14Chunk(layers.manual14.layer, cx, cz, section);
    const { vertices, indices } = composeTerrainMesh(meshChunk(world, cx, cz, section), layers.pack3?.runtime,
      fittings.opaque, layers.pack5.layer.upperMesh(key), cx, cz, section);
    const water = combineTerrainVertices(pack2WaterSectionVertices(world, cx, cz, section), fittings.transparent);
    return { key, bytes: validateUpperSectionGeometry(vertices, water, indices) };
  });
}

function draftFrom(seed, source) {
  const storage = storageForVillageImage(seed, source);
  const choice = planM2WorldChoice(String(seed));
  const opened = openM2World(storage, choice);
  assert.equal(opened.source, 'primary');
  const layers = mountSettlementConstruction(opened.world, storage, { includePack3: true, allowCompactPack1: true });
  return { storage, world: opened.world, layers, choice };
}

export async function runOriginalFootingPilot(builderCheckout) {
  const started = performance.now();
  const evidenceRoot = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
  const controlsBytes = await readFile(new URL('original-city-district-2-fast-terrain-replay-input.json', evidenceRoot));
  assert.equal(sha(controlsBytes), '0904fc8b8b0340487543254c48f7186838e87eea01ad84c23d96c5e4e1f4f594');
  const controls = JSON.parse(controlsBytes), probe = controls.probes[1];
  const rawProbe = await readFile(new URL(probe.path, evidenceRoot));
  assert.equal(sha(rawProbe), probe.gzipSha256);
  const decodedProbe = gunzipSync(rawProbe);
  assert.equal(sha(decodedProbe), probe.rawSha256);

  const canonicalId = 'r1:house:desert:medium:018', sourceVersion = 'f19234c4a3b8a02add27c44b236ceefb8c8a87f24fe20a54b0080262e37dc3dd';
  const originals = JSON.parse(decodedProbe).records.find(row => row.source.canonicalId === canonicalId);
  assert.equal(originals.source.sourceVersion, sourceVersion);
  const accepted = controls.exactReplay.find(row => row.source.canonicalId === canonicalId && row.naturalResult === 'accepted');
  const originalControls = [accepted, ...originals.exactFoundationRefusals.map(({ pose, reason }) =>
    ({ pose, options: originals.options, naturalResult: reason }))];
  assert.equal(originalControls.length, 3);
  const assetRoot = new URL('../../assets/civilization/', import.meta.url);
  const localCatalog = new URL('http://localhost/assets/civilization/');
  const [source, builder, doors, production] = await Promise.all([
    openPinnedBuilderSources(builderCheckout),
    import(pathToFileURL(resolve(builderCheckout, 'src/building-pool/unified/placement.mjs'))),
    import(pathToFileURL(resolve(builderCheckout, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
    openOrdinaryDesertProduction({ assets: localCatalog, async fetcher(url) {
      return new Response(await readFile(new URL(new URL(url).pathname.slice(localCatalog.pathname.length), assetRoot)));
    } }),
  ]);
  const entry = production.catalog.get(canonicalId);
  assert.equal(entry.sourceVersion, sourceVersion);
  assert.ok(entry.settlements.includes('city') && source.sources.get(canonicalId).version === sourceVersion);
  const contract = builder.createPlacementContract({ ...entry.placement, orientations: [3] });
  assert.equal(sha(JSON.stringify(contract)), 'a7dd7d023e6e3c1c867a80744678cc880cc819ba5d074bcf3e50135cf3ea5271');
  const blueprint = await production.catalog.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
  const overlay = production.buildHearthsDoorSuccessor(blueprint);
  const authored = sha(JSON.stringify(overlay));

  const { seed, generator } = controls.scope;
  const initialStorage = storageForVillageImage(seed, { base: [null, null, null], profile: [null, null],
    manual14: [null, null], pack2: [null, null, null], pack5: [null, null, null] });
  initialStorage.removeItem(SELECTED_SEED_KEY);
  const opened = await createMountainV8CandidateWorld(String(seed), {
    confirmed: true, generator, storage: initialStorage,
    factory: { databases: async () => [], open() { throw Error('Native footing proof cannot open a database'); } },
    locks: { request: (name, { mode }, run) => run({ name, mode }) },
    allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true,
  });
  const site = discoverProceduralSettlementSite(opened.world, 0, -1, 2);
  assert.deepEqual([site.id, site.center], [controls.scope.site, controls.siteCenter]);
  mountSettlementConstruction(opened.world, initialStorage, { includePack3: true, allowCompactPack1: true });
  const originalBytes = readVillagePlacementSave(initialStorage, seed, { includePack3: true });
  const reservedAt = (x, _y, z) => !settlementRegionContains(0, -1, x, z);

  const results = [];
  let receivedShape;
  for (const control of originalControls) {
    const { pose, options, naturalResult } = control;
    const natural = exactSurvey(opened.world, site, contract, builder.planBuildingPlacement, pose, options, reservedAt);
    assert.equal(natural.candidate ? 'accepted' : Object.keys(natural.refusals).find(key => key !== 'different-pose'), naturalResult);
    if (natural.candidate) assert.equal(natural.candidate.plan.foundationCells, control.naturalFoundationCells);
    const fill = planBoundedFootingFill(opened.world, site, contract, originalContacts(builder, contract, pose), pose.origin[1], {
      maxGradeDepth: 1, maxGradeCells: 2, reservedAt,
    });
    const evidence = { origin: pose.origin, naturalResult, fill };
    results.push(evidence);
    if (!fill.ok) continue;
    const view = projectedTerrain(opened.world, fill.edits);
    const proposed = exactSurvey(view, site, contract, builder.planBuildingPlacement, pose, options, reservedAt);
    if (!proposed.candidate) {
      evidence.postGradeRefusals = proposed.refusals;
      continue;
    }
    const { plan, approaches, approachFill } = proposed.candidate;
    assert.deepEqual(plan.origin, pose.origin);
    assert.equal(plan.foundationCells + fill.edits.length, fill.total);
    evidence.foundationCells = plan.foundationCells;
    evidence.approaches = approaches;
    const draft = draftFrom(seed, originalBytes);
    try {
      for (const { at, before, after } of fill.edits) {
        assert.equal(draft.world.get(...at), before);
        assert.ok(draft.world.set(...at, after));
      }
      const positioned = housePositions(overlay, plan);
      validateHearthRoofBudget(overlay, plan, positioned.at);
      placeHouse(draft.world, draft.layers, overlay, plan, positioned.at, approachFill);
      evidence.upper = measureUpperSections(draft.world, draft.layers, overlay, positioned.at);
      const shape = sha(JSON.stringify(savedShapeRows(draft.world, draft.layers, overlay, positioned.at, plan.origin)));
      if (receivedShape === undefined) receivedShape = shape;
      assert.equal(shape, receivedShape, 'Mounted original shape identity differs from the natural control');
      evidence.mountedOriginalShapeSha256 = shape;
      assert.ok(saveM2World(draft.storage, draft.world).ok);
      const cold = openM2World(draft.storage, draft.choice);
      assert.equal(cold.source, 'primary');
      const coldLayers = mountSettlementConstruction(cold.world, draft.storage, { includePack3: true, allowCompactPack1: true });
      assert.equal(sha(JSON.stringify(savedShapeRows(cold.world, coldLayers, overlay, positioned.at, plan.origin))), shape);
      for (const { at, after } of fill.edits) assert.equal(cold.world.get(...at), after);
      evidence.coldMounted = true;
      evidence.walk = walkHouse(cold.world, { overlay, plan, approach: approaches[0], ...positioned }, doors.hearthsDoorCrossing);
    } catch (error) {
      evidence.nativePlacementRefusal = error.message;
    }
  }

  assert.equal(sha(JSON.stringify(overlay)), authored);
  assert.deepEqual(readVillagePlacementSave(initialStorage, seed, { includePack3: true }), originalBytes);
  return { scope: controls.scope, source: { canonicalId, sourceVersion, builderHead: source.builderHead, builderTree: source.builderTree },
    controlSha256: sha(controlsBytes), contractSha256: sha(JSON.stringify(contract)), originalOverlaySha256: authored,
    saveUnchanged: true, nativeMilliseconds: Math.round(performance.now() - started), results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [builder, output, ...extra] = process.argv.slice(2);
  assert.ok(builder && output && !extra.length, 'Supply exact Builder checkout and fresh output path');
  const report = await runOriginalFootingPilot(builder);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
