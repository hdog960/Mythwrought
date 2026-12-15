import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { prepareHearthVillageCohort } from '../../src/civilization/cohort-placement.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { worldKey } from '../../src/voxel.mjs';
import { walkHouse } from './mounted-hearth-access.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, mode, builder, stages, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (mode === undefined || mode === '--receiving' && builder),
  'Supply a fresh output JSON path, optionally --receiving ORIGINAL_BUILDER_CHECKOUT [NEW_PLACEMENT_STAGE_GZ]');

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = '../../docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/';
const fixture = await readFile(new URL(evidence + 'native-stage-pair.json.gz', import.meta.url));
const fixtureSha256 = '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00';
assert.equal(sha(fixture), fixtureSha256);
const { placement } = JSON.parse(gunzipSync(fixture));
const scope = villagePlacementStageScope(placement);
assert.deepEqual(scope, { seed: 167826651, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:167826651:9:8' });
const { stage } = openVillagePlacementStage(placement, scope);
const storage = storageForVillageImage(scope.seed, stage.before);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, 9, 8);
assert.equal(site.id, scope.site);
assert.equal(site.classification, 'village');
assert.equal(site.biome, 'mountain');
const snapshot = () => ({ terrain: world.save(), pack2: world.pack2Snapshot(),
  storage: Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key, storage.getItem(key)]) });
const before = snapshot();

const catalogURL = new URL('http://localhost/assets/civilization/');
const assets = new URL('../../assets/civilization/', import.meta.url);
const { catalog, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets: catalogURL, async fetcher(url) {
  return new Response(await readFile(new URL(new URL(url).pathname.slice(catalogURL.pathname.length), assets)));
} });
const canonicalId = 'r1:house:mountain:small:001';
const sourceVersion = '29b522fed7503c16f9c05ee64a3aec13c7372cdfaee849d475f8353965583542';
const entry = catalog.get(canonicalId);
assert.equal(entry.sourceVersion, sourceVersion);
const contract = entry.placement;
const [width, , depth] = contract.dimensions;
const plan = (_contract, pose, terrain) => catalog.planPlacement(canonicalId,
  { ...pose, settlement: site.classification, version: sourceVersion }, terrain);

const cases = [[7344, 6460], [7346, 6460], [7348, 6460], [7350, 6460], [7344, 6462], [7346, 6462],
  [7348, 6462], [7350, 6462], [7340, 6457], [7342, 6457], [7344, 6457], [7346, 6457]];
const results = [], accepted = [];
const started = performance.now();
for (const [x, z] of cases) {
  const origin = [x, 17, z];
  const options = { centers: [[x + Math.floor(width / 2), 18, z + Math.floor(depth / 2)]],
    radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    screenFoundation: (px, pz, turns) => px === x && pz === z && turns === 0 ? undefined : 'other-pose' };
  const natural = surveyHearthVillagePlot(world, site, contract, plan, options);
  const six = surveyHearthVillagePlot(world, site, contract, plan, { ...options, adaptFootprintTerrain: true, maxFootprintCuts: 6 });
  const adapted = { ...options, adaptFootprintTerrain: true };
  const { candidate, refusals } = surveyHearthVillagePlot(world, site, contract, plan, adapted);
  assert.equal(natural.candidate, null);
  assert.deepEqual(natural.refusals, six.refusals);
  assert.equal(six.candidate, null);
  const result = { origin, turns: 0, natural: natural.refusals, six: six.refusals };
  if (!candidate) result.adapted = { ok: false, refusals };
  else {
    assert.deepEqual(candidate.plan.origin, origin);
    assert.equal(candidate.footprintCuts.length, 22);
    assert.equal(candidate.entranceCuts, undefined);
    assert.equal(candidate.footingBudget, contract.maxFoundationCells);
    assert.ok(candidate.totalFoundationCells <= contract.maxFoundationCells);
    const recheck = prepareHearthVillagePlacement(() => world, site, contract, plan, candidate, adapted);
    assert.ok(recheck.ok && recheck.recheck().ok);
    accepted.push({ contract, candidate, supportApproach: true, detourApproach: true, adaptFootprintTerrain: true });
    result.adapted = { ok: true, cuts: candidate.footprintCuts, bounds: candidate.footprintBounds,
      footingFills: candidate.footingFills, foundationCells: candidate.plan.foundationCells,
      total: candidate.totalFoundationCells, approaches: candidate.approaches };
  }
  results.push(result);
}
assert.deepEqual(results.filter(row => row.adapted.ok).map(row => [row.origin, row.adapted.total]),
  [[[7350, 17, 6460], 34], [[7348, 17, 6462], 46], [[7350, 17, 6462], 26]]);
assert.deepEqual(snapshot(), before);
let receiving;
if (mode === '--receiving') {
  const placement = accepted[0];
  const sourceIsCurrent = () => JSON.stringify(snapshot()) === JSON.stringify(before);
  const plots = [placement];
  const cohort = prepareHearthVillageCohort({ getWorld: () => world, site, plots,
    planBuildingPlacement: plan, sourceIsCurrent });
  assert.ok(cohort.ok, cohort.state);
  const materializer = await prepareSettlementMaterializer({ world,
    survey: { site, plots, isCurrent: sourceIsCurrent }, catalog, buildHearthsDoorSuccessor });
  let draft;
  const mounted = materializer.stage(storage, readback => { draft = readback.storage; });
  assert.ok(mounted.ok, mounted.state);
  const cold = openM2World(draft, planM2WorldChoice(String(scope.seed)));
  assert.equal(cold.source, 'primary');
  assert.equal(cold.world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(cold.world, draft, { includePack3: materializer.includePack3, allowCompactPack1: true });
  const { plan: placed, approaches, footprintCuts } = placement.candidate;
  const blueprint = await catalog.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
  const overlay = buildHearthsDoorSuccessor(blueprint);
  const positions = housePositions(overlay, placed);
  const pinned = await openPinnedBuilderSources(builder);
  assert.equal(pinned.sources.get(canonicalId).version, sourceVersion);
  const doors = await import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));
  assert.equal(overlay.doors.length, 2);
  const walk = walkHouse(cold.world, { plan: placed, approach: approaches[0], overlay, ...positions }, doors.hearthsDoorCrossing);
  const coldCuts = footprintCuts.map(({ at, material }) => {
    assert.equal(world.get(...at), material);
    assert.ok(cold.world.base.edits.has(worldKey(...at)), 'Cold save must bind every planned footprint cut');
    return { at, original: material, cold: cold.world.get(...at) };
  });
  const { stage: persisted } = openVillagePlacementStage(mounted.record, scope);
  assert.deepEqual(persisted.plots, [{ canonicalId, sourceVersion, origin: placed.origin, turns: placed.turns }]);
  const sourceBytes = Buffer.byteLength(persisted.before.base[0]);
  const finalBytes = Buffer.byteLength(persisted.staged.base[0]);
  receiving = { nativePlacementSha256: sha(mounted.record), builderHead: pinned.builderHead, builderTree: pinned.builderTree,
    sourceBytes, finalBytes, coldCuts, walk };
  assert.deepEqual(snapshot(), before);
  if (stages) await writeFile(stages, gzipSync(mounted.record), { flag: 'wx' });
}
await writeFile(output, JSON.stringify({ scope, canonicalId, sourceVersion, fixtureSha256,
  geometryContract: { dimensions: contract.dimensions, orientations: contract.orientations, maxFoundationCells: contract.maxFoundationCells },
  untouchedSource: true, evidenceScope: 'One original catalog house on native terrain', ...(receiving && { receiving }),
  results, elapsedMs: Math.round(performance.now() - started) }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ natural: 0, six: 0, adapted: 3, cases: results.length }));
