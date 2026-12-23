import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { previewSettlementFootprintCuts, settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a new evidence ZIP destination (.json.gz)');
const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const seed = -1828312652;
const canonicalId = 'r1:tavern:temperate:small:001';
const sourceVersion = '3dede30aa91d99bc3993e422243b5e17102507101a2a8d4dcaa5580e51341bba';
const producer = 'b0c07602dd5625aed10d42f566bb60e18fa661dc';
const origin = [1990, 9, 329], turns = 0;
const pose = { origin, turns };
const anchor = [1995, 9, 312];
const cuts = [[2000, 9, 328], [2001, 9, 328], [2002, 9, 328], [2002, 9, 329]];
const extension = 'thistle-and-tankard';
const source = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz', import.meta.url));
assert.equal(sha(source), '6c1df5c73c7ec294b6952eeb27753d9de050f22e082da81aa416915cd6ec9d62');
const { placement, paving } = JSON.parse(gunzipSync(source));
const scope = { seed, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1828312652:2:0' };
assert.deepEqual(villagePlacementStageScope(placement), scope);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const placementDigest = '6f1fa3b8a9a87c508892caeb0ba228908391a01364bb09d181bff4f35e2c4f02';
const pavingDigest = '8a5c8dcc2815b6f0279da4632846d618b814896332928b191c9b59b8b3c7daa1';
assert.equal(sha(placement), placementDigest);
assert.equal(sha(paving), pavingDigest);
const beforeImage = 'de61ffe29666224285002c2204c162edf247dcd44b8d25e8acb8bfde784337f8';
const { stage: previous } = openVillagePlacementStage(paving, scope);
assert.equal(sha(JSON.stringify(previous.staged)), beforeImage);
assert.equal(previous.plots.length, 6);
assert.equal(previous.road.length, 544);
assert.ok(previous.road.some(({ at }) => at.every((value, axis) => value === anchor[axis])));

const pins = await openPinnedBuilderSources(resolve(builder));
const original = pins.sources.get(canonicalId);
assert.equal(original.version, sourceVersion);
assert.equal(original.sourceBlob, producer);
assert.equal(pins.git('rev-parse', pins.builderHead + ':' + original.sourcePath), producer);
const { blueprint } = await readPinnedBlueprint(pins.inherited, original);
const builderModule = path => import(pathToFileURL(resolve(builder, path)));
const [{ createHearthFixtureContract }, { planBuildingPlacement }, { auditM1PhysicalSources },
  { hearthsDoorCrossing }] = await Promise.all([
  builderModule('tools/building-pool/fixture-placement-contracts.mjs'),
  builderModule('src/building-pool/unified/placement.mjs'),
  builderModule('src/building-pool/roadmap-1a/m1-physical-sources.mjs'),
  builderModule('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const { overlay, overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources });
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: 624 });
assert.deepEqual(contract.dimensions, [12, 11, 13]);
assert.equal(contract.setbacks, 1);
assert.equal(contract.foundations.length, 156);
assert.deepEqual(overrides, [[558, { variant: 'ledger-service' }], [561, { variant: 'ashstone-bake-oven' }]]);
const bounds = settlementFootprintBounds({ width: 12, depth: 13 }, pose);

const { admissions } = JSON.parse(gunzipSync(await readFile(new URL(
  '../../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url))));
assert.ok(!admissions.some(({ canonicalId: id }) => id === canonicalId));
const reserved = new Set(JSON.parse(previous.staged.base[0]).edits.map(([x, , z]) => x + ',' + z));
for (const { at: [x, , z] } of previous.road) reserved.add(x + ',' + z);
for (const plot of previous.plots) {
  const row = admissions.find(entry => entry.canonicalId === plot.canonicalId && entry.sourceVersion === plot.sourceVersion);
  assert.ok(row, 'An existing plot lost its exact approved placement contract');
  const [width, , depth] = row.placement.dimensions;
  const { min, max } = settlementFootprintBounds({ width, depth }, plot), pad = row.placement.setbacks;
  for (let x = min[0] - pad; x < max[0] + pad; x++)
    for (let z = min[1] - pad; z < max[1] + pad; z++) reserved.add(x + ',' + z);
}
assert.equal(reserved.size, 7515);
const isReserved = (x, z) => reserved.has(x + ',' + z) || !settlementRegionContains(2, 0, x, z);
const reservedAt = (x, _y, z) => isReserved(x, z);
let site;
const storageSource = await import('./village-plot-replay.mjs');
await storageSource.inspectSavedVillageStage(paving, world => {
  site = discoverProceduralSettlementSite(world, 2, 0);
  assert.equal(site?.id, scope.site);
  assert.equal(site.classification, 'village');
  assert.equal(site.biome, 'temperate');
});
const checkedCuts = [];
function prepareTerrain(world, precedingStage) {
  assert.equal(sha(JSON.stringify(precedingStage.staged)), beforeImage);
  assert.equal(world.seed, seed);
  assert.equal(world.base.generationProfile.generator, scope.generator);
  assert.equal(world.get(...anchor), VILLAGE_ROAD_PAVING_ID);
  const { min, max } = bounds;
  const high = [];
  for (let x = min[0] - 1; x <= max[0]; x++) for (let z = min[1] - 1; z <= max[1]; z++) {
    assert.ok(!isReserved(x, z) && settlementBiomeAt(x, z, seed) === site.biome);
    const bearing = readSettlementPlotBearing(world, x, z, site.biome);
    assert.ok(bearing && !bearing.water);
    if (bearing.topY < origin[1]) continue;
    assert.ok(x < min[0] || x >= max[0] || z < min[1] || z >= max[1], 'Original footprint needs an unreviewed cut');
    assert.equal(bearing.topY, origin[1], 'Reviewed setback cut must be exactly one cell');
    high.push([x, bearing.topY, z]);
  }
  assert.deepEqual(high, cuts, 'Only the exact reviewed setback cells can change');
  for (const at of cuts) {
    const [x, y, z] = at;
    const seen = inspectTerrainPreparationCell(world, at, 'cut', { reservedAt });
    if (!seen.ok) throw Error('Setback protection refused ' + at.join(',') + ': ' + seen.reason);
    assert.equal(seen.material, BLOCK.GRASS);
    assert.equal(world.get(x, y - 1, z), BLOCK.DIRT);
    assert.notEqual(world.get(x, y - 2, z), BLOCK.AIR);
    checkedCuts.push({ at, before: seen.material, after: BLOCK.AIR });
  }
  const prepared = previewSettlementFootprintCuts(world, checkedCuts);
  return { world: { ...prepared, manual14Layer: world.manual14Layer, pack5Layer: world.pack5Layer }, apply() {
    // All reads precede the writes, so adjacent cuts never impersonate player edits.
    for (const { at, before } of checkedCuts) assert.equal(world.get(...at), before);
    for (const { at, after } of checkedCuts) assert.ok(world.set(...at, after), 'Detached setback draft refused a reviewed cut');
  } };
}
const placementOptions = { isReserved, supportApproach: true, detourApproach: true };
let witness;
const native = replayVillageExtension({
  sourceFixture: { record: paving }, expectedSourceSha256: pavingDigest, seed, site, planBuildingPlacement,
  prepareTerrain, constructionOptions: { includePack3: true, allowCompactPack1: true },
  preparePlot: (getWorld, site, contract, plan, candidate) =>
    prepareHearthVillagePlacement(getWorld, site, contract, plan, candidate, placementOptions),
  additions(world) {
    const { candidate, refusals } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, {
      ...placementOptions, centers: [[1996, site.center[1], 335]], stride: 1, radius: 1,
      screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? undefined : 'outside-reviewed-lot',
    });
    assert.ok(candidate, 'Reviewed cut draft did not pass the original planner: ' + JSON.stringify(refusals));
    assert.deepEqual(candidate.plan.origin, origin);
    assert.equal(candidate.plan.turns, turns);
    assert.equal(candidate.plan.foundationCells, 335);
    const route = [[anchor[0], anchor[1] + 1, anchor[2]]];
    for (let z = anchor[2] + 1; z <= 323; z++) {
      assert.ok(!isReserved(anchor[0], z));
      route.push([anchor[0], readSettlementPlotBearing(world, anchor[0], z, site.biome).topY + 1, z]);
    }
    route.push(...candidate.approaches[0].toReversed());
    return [{ blueprint, contract, candidate, supportApproach: true, links: [{ route }] }];
  },
  buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, extension, measureStage: true,
  captureStage: value => { witness = value; },
});
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.equal(stage.extension, extension);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId, sourceVersion, origin, turns }]);
const terrainBefore = new Map(JSON.parse(stage.before.base[0]).edits.map(([x, y, z, material]) => [[x, y, z].join(','), material]));
const terrainAfter = new Map(JSON.parse(stage.staged.base[0]).edits.map(([x, y, z, material]) => [[x, y, z].join(','), material]));
for (const { at, after } of checkedCuts) {
  assert.ok(!terrainBefore.has(at.join(',')));
  assert.equal(terrainAfter.get(at.join(',')), after);
}
const extraSurfaceCuts = [...terrainAfter].filter(([key, material]) => material === BLOCK.AIR && !terrainBefore.has(key));
assert.deepEqual(extraSurfaceCuts.map(([key]) => key).sort(), cuts.map(at => at.join(',')).sort());
const report = { builderHead: pins.builderHead, producer, scope, canonicalId, sourceVersion, beforeImage, placementDigest,
  pavingDigest, retainedPavers: previous.road.length, retainedPlots: previous.plots.length, checkedCuts, native,
  approach: witness.neighborhood[0], door: witness.builds[0].door, milliseconds: Math.round(performance.now() - start),
  registered: false, staffed: false, admitted: false };
await writeFile(output, gzipSync(JSON.stringify({ record: witness.record, report })), { flag: 'wx' });
console.log(JSON.stringify(report, null, 2));
