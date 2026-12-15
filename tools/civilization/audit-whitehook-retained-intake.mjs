import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { originalSnowHearthWorkplaces } from '../../src/civilization/original-snow-hearth-workplaces.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { collides } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [builder, output, mode, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && output && ['--preflight', '--native'].includes(mode) && !extra.length);
const started = performance.now();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = async path => {
  const bytes = await readFile(new URL(path, evidence));
  return { path, sha256: digest(bytes), data: JSON.parse(gunzipSync(bytes)) };
};
const [current, workday, prior, recoverable] = await Promise.all([
  archive('original-builder-handoff-v1268-200-qualified-reconciliation.json.gz'),
  archive('original-six-snow-v1214-final-owner-native.json.gz'),
  archive('original-two-snow-workplaces-v1214-new-approach-poses.json.gz'),
  archive('original-frostgate-fircrest-paid-service-native-stage.json.gz'),
]);
assert.deepEqual([current.data.admitted, current.data.pendingActions['automated-verification'], current.data.pendingActions['shared-correction']],
  [200, 38, 2792]);
assert.equal(recoverable.sha256, '66c4452084fb4f266c9534231187a635c105cc8b6d3ab588b0c37dfb8f8f9159');
const snowBarns = current.data.reconciliation.filter(row => row.action === 'automated-verification' &&
  row.category === 'farm-barn' && row.biome === 'snow');
assert.deepEqual(snowBarns.map(row => row.canonicalId),
  ['r1:farm-barn:snow:medium:002', 'r1:farm-barn:snow:small:002', 'r1:farm-barn:snow:small:003']);
const report = { scope: 'Exact v1268 pending original Snow barn family and a retained Frostfold placement',
  reconciliation: { path: current.path, sha256: current.sha256, originalVersions: 3030, admissions: 200 },
  historicalWorkdays: { path: workday.path, sha256: workday.sha256, freshRuntimePass: false },
  priorTerrain: { path: prior.path, sha256: prior.sha256, freshRuntimePass: false },
  variants: snowBarns.map(row => {
    const native = workday.data.results.find(candidate => candidate.canonicalId === row.canonicalId);
    assert.deepEqual([row.sourceVersion, native.state],
      [native.sourceVersion, 'native-compatible']);
    const historical = row.runtimeEvidence.find(proof => proof.report === workday.path);
    assert.deepEqual([historical.digest, historical.currentDependencies], [workday.sha256, false]);
    const binding = native.workday.nativeBinding;
    return { source: row.canonicalId, version: row.sourceVersion, name: binding.building, classes: row.eligibleClasses,
      originalWorkdayStances: binding.routeOffset.length, originalNativeSnapshot: historical.nativeSnapshot,
      disposition: row.canonicalId.endsWith(':003') ? 'Pending original Whitehook ground approach and individual installed qualification' :
        'Pending original hay delivery authority and individual placement and installed qualification' };
  }), productionQualified: false, stockProofReusedForDifferentOriginal: false };
const canonicalId = 'r1:farm-barn:snow:small:003';
const binding = originalSnowHearthWorkplaces.find(row => row.canonicalId === canonicalId);
const native = workday.data.results.find(row => row.canonicalId === canonicalId);
assert.deepEqual({ ...native.workday.nativeBinding, stockPolicyRevision: binding.stockPolicyRevision }, binding);
assert.deepEqual(deliveryStockForPolicy(binding.stockPolicyRevision),
  { canonicalId, itemId: 'artifice:material:threshed-grain', capacity: 8 });
const scope = { seed: 1518278573, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1518278573:-1:3' };
const origin = [-530, 10, 2795];
const retained = prior.data.results.find(row => row.canonicalId === canonicalId);
assert.deepEqual(retained.mountedRefusals.find(row => JSON.stringify(row.origin) === JSON.stringify(origin)),
  { origin, turns: 0, type: 'AssertionError', reason: 'Original public approach is unusable' });
const { stage: predecessor } = openVillagePlacementStage(recoverable.data.placement, scope);
assert.equal(digest(JSON.stringify(predecessor.before)), '110bf8cdac4b118a2a842aef81f8f6bda10c10522e098721763b9d8097754c09');
report.retained = { canonicalId, origin, turns: 0, scope, sourceVersion: binding.sourceVersion,
  beforeSha256: digest(JSON.stringify(predecessor.before)), recoveryArchiveSha256: recoverable.sha256, archive: recoverable.path };

function diagnostics(world, candidate) {
  const examine = ([x, y, z]) => ({ at: [x, y, z], column: [-2, -1, 0, 1].map(dy => world.get(x, y + dy, z)),
    obstructed: collides(world, x + .5, y, z + .5), supported: collides(world, x + .5, y - .002, z + .5) });
  return { entrances: candidate.plan.entrances.map(row => ({ ...examine(row.at), facing: row.facing })),
    approaches: candidate.approaches.map(route => route.map(examine)) };
}

function pave(world, storage, survey, candidate) {
  const start = candidate.approaches[0].at(-1);
  const [x, , z] = start, site = survey.site;
  const reserved = hearthPlotReservation(candidate);
  let refusal = 'no-walkable-exterior-road';
  for (const distance of [6, 10]) for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const targetX = x + dx * distance, targetZ = z + dz * distance;
    const column = readSettlementPlotBearing(world, targetX, targetZ, site.biome);
    if (reserved(targetX, targetZ) || !column || column.water) continue;
    const link = findVillageConnection(world, site, start, [targetX, column.topY + 1, targetZ], reserved);
    if (!link?.forward.ok || !link.reverse.ok) continue;
    const { plan } = prepareSurveyedRoadPlacement({ survey: { ...survey, links: [link.route] },
      world, storage, retainNaturalApproaches: true, verifyNavigation: true });
    if (plan.ok) return { plan, link: link.route };
    refusal = plan.state;
  }
  return { refusal };
}

if (mode === '--native') {
  const { builderHead, builderTree, sources, inherited } = await openPinnedBuilderSources(builder);
  assert.deepEqual([builderHead, builderTree], [workday.data.builderHead, workday.data.builderTree]);
  const source = sources.get(canonicalId);
  assert.deepEqual([source.version, source.sourcePath, source.sourceBlob], [binding.sourceVersion, native.producer.path, native.producer.blob]);
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
  assert.equal(blueprint.id, canonicalId);
  const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
  const contract = createPlacementContract(native.placement);
  assert.deepEqual(contract.orientations, [0]);
  const originalOverlay = blueprint => buildReviewedHearthOverlay(blueprint, source.version,
    { fixtureOverlays: { [canonicalId]: { sourceVersion: source.version, overrides: native.fixtureOverrides } } }, buildHearthsDoorSuccessor);
  const overlay = originalOverlay(blueprint);
  const manual = overlay.staticPlacements.filter(({ asset }) => /^pack[14]:/.test(asset));
  const storage = storageForVillageImage(scope.seed, predecessor.before);
  const reopened = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(reopened.source, 'primary');
  const world = reopened.world;
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, storage, { includePack3: Boolean(predecessor.before.pack3), allowCompactPack1: true });
  const readOriginalSave = () => readVillagePlacementSave(storage, scope.seed, { includePack3: Boolean(predecessor.before.pack3) });
  assert.deepEqual(readOriginalSave(), predecessor.before);
  const site = discoverProceduralSettlementSite(world, -1, 3);
  assert.deepEqual(site, prior.data.site);
  const [width, , depth] = contract.dimensions;
  const center = [origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)];
  report.terrainTrials = [];
  report.sourceReads = { archive: Number(archiveRead), transfer: Number(!archiveRead) };
  let previousCandidate;
  for (const adaptEntranceTerrain of [false, true]) {
    const result = { adaptEntranceTerrain };
    try {
      const iterator = scanHearthPlot(world, site, contract, planBuildingPlacement, 'village', {
        centers: [center], radius: 1, stride: 1, supportApproach: true, detourApproach: true, adaptEntranceTerrain,
        screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? undefined : 'outside-retained-pose',
        screenPose(plan) {
          if (!plan.origin.every((n, i) => n === origin[i])) return 'changed-original-bearing-elevation';
          const at = point => point.map((n, i) => n + origin[i]);
          validateHearthRoofBudget(overlay, plan, at);
          validateHearthManual14Budget(manual, plan, at, true);
          return true;
        },
      });
      let step = iterator.next();
      while (!step.done) step = iterator.next();
      const { candidate, refusals } = step.value;
      result.refusals = refusals;
      if (candidate) {
        result.entranceCuts = candidate.entranceCuts;
        const candidateSha256 = digest(JSON.stringify(candidate));
        if (candidateSha256 === previousCandidate) {
          report.terrainTrials.push({ ...result, reusedExactMountFrom: 'unchanged native candidate', candidateSha256 });
          break;
        }
        previousCandidate = candidateSha256;
        result.candidateSha256 = candidateSha256;
        const survey = { site, plots: [{ candidate }], isCurrent: () => true };
        const catalog = { loadBlueprint: (id, request) => id === canonicalId && request.version === source.version ? blueprint : null };
        let readback;
        const materializer = await prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor: originalOverlay });
        const stage = materializer.stage(storage, value => { readback = value; });
        assert.ok(stage.ok && readback.reopened.source === 'primary');
        const cold = readback.reopened.world;
        mountSettlementConstruction(cold, readback.storage, { includePack3: true, allowCompactPack1: true });
        result.placementSha256 = digest(stage.record);
        const placementPath = output + (adaptEntranceTerrain ? '.adapted' : '.baseline') + '-placement.json.gz';
        await writeFile(placementPath, gzipSync(stage.record), { flag: 'wx' });
        result.exterior = hasWalkableSettlementEntrance(cold, candidate);
        result.diagnostics = diagnostics(cold, candidate);
        const plots = [{ canonicalId, sourceVersion: source.version, origin, turns: 0 }];
        const [verified] = inspectVillageWorkplaces(cold, plots, [binding]);
        result.workday = verified && { stances: verified.route.length, publicCell: verified.publicCell, occupation: verified.contract.occupation };
        if (result.exterior && verified) {
          const road = pave(cold, readback.storage, survey, candidate);
          result.pavingRefusal = road.refusal;
          if (road.plan) {
            assert.ok(consecutiveVillageRoadStages(stage.record, road.plan.record, scope));
            result.pavingSha256 = digest(road.plan.record);
            await writeFile(output + '.placement-and-road.json.gz',
              gzipSync(JSON.stringify({ placement: stage.record, paving: road.plan.record, scope }) + '\n'), { flag: 'wx' });
          }
        }
      }
    } catch (error) {
      result.error = { name: error.name, message: error.message, section: error.sectionKey };
    }
    report.terrainTrials.push(result);
    if (result.pavingSha256 || adaptEntranceTerrain && !result.entranceCuts?.length) break;
  }
  assert.deepEqual(readOriginalSave(), predecessor.before);
  report.originalSaveUnchanged = true;
}
report.elapsedMilliseconds = Math.round(performance.now() - started);
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, terrainTrials: report.terrainTrials?.map(({ diagnostics, ...result }) => result) }));
