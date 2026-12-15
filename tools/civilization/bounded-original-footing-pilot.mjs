import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { prepareHearthCityCohort } from '../../src/civilization/cohort-placement.mjs';
import { housePositions, placeHouse, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { planBoundedFootingFill, previewSettlementFootingFills, settlementFootingContacts } from '../../src/civilization/settlement-footing-fills.mjs';
import { surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, chunkCoord, meshChunk } from '../../src/voxel.mjs';
import { SELECTED_SEED_KEY } from '../../src/seeds.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { walkHouse } from './mounted-hearth-access.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const sha = raw => createHash('sha256').update(raw).digest('hex');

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

export async function runOriginalFootingPilot(builderCheckout, { receiving = false } = {}) {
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
    const filled = planBoundedFootingFill(opened.world, site, contract, settlementFootingContacts(contract, pose), pose.origin[1], {
      maxGradeCells: 2, reservedAt,
    });
    const fill = filled.ok ? { ok: true, edits: filled.fills.map(({ at, material }) => ({ at, before: material, after: BLOCK.STONE })),
      total: filled.totalFoundationCells, naturalMin: filled.naturalMin, naturalMax: filled.naturalMax } : filled;
    const evidence = { origin: pose.origin, naturalResult, fill };
    results.push(evidence);
    if (!filled.ok) continue;
    const receivingOptions = { ...options, adaptFootingTerrain: receiving, maxGradeCells: 2 };
    const view = receiving ? opened.world : previewSettlementFootingFills(opened.world, filled.fills);
    const proposed = exactSurvey(view, site, contract, builder.planBuildingPlacement, pose, receivingOptions, reservedAt);
    if (!proposed.candidate) {
      evidence.postGradeRefusals = proposed.refusals;
      continue;
    }
    const { plan, approaches, approachFill } = proposed.candidate;
    assert.deepEqual(plan.origin, pose.origin);
    assert.equal(plan.foundationCells, filled.remainingFoundationCells);
    evidence.foundationCells = plan.foundationCells;
    evidence.approaches = approaches;
    try {
      const positioned = housePositions(overlay, plan);
      validateHearthRoofBudget(overlay, plan, positioned.at);
      let storage, savedWorld, savedLayers;
      if (receiving) {
        const { candidate } = proposed;
        assert.deepEqual(candidate.footingFills ?? [], filled.fills);
        const plots = [{ contract, candidate, supportApproach: options.supportApproach,
          detourApproach: options.detourApproach, adaptFootingTerrain: true }];
        const current = () => JSON.stringify(opened.world.save()) === originalBytes.base[0];
        const cohort = prepareHearthCityCohort({ getWorld: () => opened.world, site, plots,
          planBuildingPlacement: builder.planBuildingPlacement, sourceIsCurrent: current, isReserved: (x, z) => reservedAt(x, 0, z) });
        assert.ok(cohort.ok, cohort.state);
        const survey = { site, plots, isCurrent: current };
        const materializer = await prepareSettlementMaterializer({ world: opened.world, survey, catalog: production.catalog,
          buildHearthsDoorSuccessor: production.buildHearthsDoorSuccessor });
        const stage = materializer.stage(initialStorage, readback => { storage = readback.storage; savedWorld = readback.reopened.world; });
        assert.ok(stage.ok, stage.state);
        savedLayers = mountSettlementConstruction(savedWorld, storage, { includePack3: true, allowCompactPack1: true });
        evidence.receivingStageSha256 = sha(stage.record);
      } else {
        const draft = draftFrom(seed, originalBytes);
        for (const { at, before, after } of fill.edits) {
          assert.equal(draft.world.get(...at), before);
          assert.ok(draft.world.set(...at, after));
        }
        placeHouse(draft.world, draft.layers, overlay, plan, positioned.at, approachFill);
        assert.ok(saveM2World(draft.storage, draft.world).ok);
        ({ storage, world: savedWorld, layers: savedLayers } = draft);
      }
      evidence.upper = measureUpperSections(savedWorld, savedLayers, overlay, positioned.at);
      const shape = sha(JSON.stringify(savedShapeRows(savedWorld, savedLayers, overlay, positioned.at, plan.origin)));
      if (receivedShape === undefined) receivedShape = shape;
      assert.equal(shape, receivedShape, 'Mounted original shape identity differs from the natural control');
      evidence.mountedOriginalShapeSha256 = shape;
      const cold = openM2World(storage, planM2WorldChoice(String(seed)));
      assert.equal(cold.source, 'primary');
      const coldLayers = mountSettlementConstruction(cold.world, storage, { includePack3: true, allowCompactPack1: true });
      assert.equal(sha(JSON.stringify(savedShapeRows(cold.world, coldLayers, overlay, positioned.at, plan.origin))), shape);
      for (const { at, after } of fill.edits) assert.equal(cold.world.get(...at), after);
      evidence.coldMounted = true;
      evidence.walk = walkHouse(cold.world, { overlay, plan, approach: approaches[0], ...positioned }, doors.hearthsDoorCrossing);
    } catch (error) {
      evidence.nativePlacementRefusal = error.message;
    }
  }

  assert.equal(sha(JSON.stringify(overlay)), authored);
  assert.equal(JSON.stringify(opened.world.save()) === originalBytes.base[0], true);
  assert.deepEqual(readVillagePlacementSave(initialStorage, seed, { includePack3: true }), originalBytes);
  if (receiving) assert.ok(results.every(row => row.receivingStageSha256 && row.coldMounted && row.walk),
    JSON.stringify(results.map(({ origin, nativePlacementRefusal, postGradeRefusals }) => ({ origin, nativePlacementRefusal, postGradeRefusals }))));
  return { scope: controls.scope, source: { canonicalId, sourceVersion, builderHead: source.builderHead, builderTree: source.builderTree },
    controlSha256: sha(controlsBytes), contractSha256: sha(JSON.stringify(contract)), originalOverlaySha256: authored,
    saveUnchanged: true, ...(receiving && { receivingCohortAndNativeStage: true }),
    nativeMilliseconds: Math.round(performance.now() - started), results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [builder, output, mode, ...extra] = process.argv.slice(2);
  assert.ok(builder && output && !extra.length && (mode === undefined || mode === '--receiving'),
    'Supply exact Builder checkout and fresh output path, optionally --receiving');
  const report = await runOriginalFootingPilot(builder, { receiving: mode === '--receiving' });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
