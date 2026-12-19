import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHearthRoofScreen } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain, screenIndexedFoundation }
  from '../../src/civilization/settlement-foundation-centers.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';

const [output, indexReport, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass NEW_REPORT.json [PREVIOUS_CENTER_REPORT.json]');
const started = performance.now();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function readEvidence(file, expected) {
  const bytes = await readFile(new URL(file, evidence));
  assert.equal(sha(bytes), expected);
  return JSON.parse(gunzipSync(bytes));
}
const [previous, original] = await Promise.all([
  readEvidence('ordinary-western-forest-six-190-production-native.json.gz',
    '4bca29a8f2b442444566cd2704cb946dbfd48a5ea138896ea34624a1b4409167'),
  readEvidence('ordinary-western-forest-six-original-three-bed-houses-native.json.gz',
    '138a72a0250bbc90fbf90e5fabd5b753e1fbf34bbddf01c6822370887833d013'),
]);
const [held] = previous.rows;
const { seed, generator } = held;
const region = [-2, -4];
const canonicalId = 'r1:house:enchanted-forest:medium:013';
const earlier = original.results.find(row => row.canonicalId === canonicalId);
assert.ok(held.plotsFound === 5 && held.originalBuildingCount === 6 && earlier.refusals.road === 1);

const values = new Map();
const storage = {
  get length() { return values.size; },
  key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
};
const { world } = await createMountainV8CandidateWorld(String(seed), {
  confirmed: true, storage, generator,
  factory: { databases: async () => [], open() { throw Error('The pilot is read-only'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true,
});
const site = discoverProceduralSettlementSite(world, ...region);
assert.deepEqual(site, held.site);
assert.deepEqual(site, original.site);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const snapshot = () => ({ native: world.save(), pack2: world.pack2Snapshot(), storage: [...values] });
const before = snapshot();

const assets = new URL('../../assets/civilization/', import.meta.url);
let geometryReads = 0;
const production = await openOrdinaryDesertProduction({
  assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    const path = new URL(url).pathname.replace('/assets/civilization/', '');
    if (/\/[a-f0-9]{64}\.json\.gz$/.test(path)) geometryReads++;
    return new Response(await readFile(new URL(path, assets)));
  },
});
const screen = createHearthRoofScreen(production.catalog, production.buildHearthsDoorSuccessor);
const outside = (x, z) => !settlementRegionContains(...region, x, z);
const plan = (entry, pose, terrain) => production.catalog.planPlacement(entry.canonicalId,
  { ...pose, settlement: 'village', version: entry.sourceVersion }, terrain);
const plotOptions = { supportApproach: true, detourApproach: true, stride: 1 };
function exactPlot(entry, { origin: [x, y, z], turns }, check, readPlan, adaptEntranceTerrain = false) {
  assert.deepEqual(entry.placement.orientations, [turns]);
  const [width, , depth] = entry.placement.dimensions;
  const [w, d] = turns % 2 === 0 ? [width, depth] : [depth, width];
  return surveyHearthVillagePlot(world, site, entry.placement, readPlan, {
    ...plotOptions, adaptEntranceTerrain, isReserved: check, radius: 1,
    centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]],
    screenFoundation: (px, pz) => px === x && pz === z ? undefined : 'different-pose',
    screenPose: pose => screen.screenPose(entry, pose),
  });
}

const reservations = [];
const retained = [];
for (const fixed of held.strongestRefusedLayout.plots) {
  const entry = production.catalog.get(fixed.canonicalId);
  assert.equal(entry.sourceVersion, fixed.sourceVersion);
  await screen.preparePlot(entry, site);
  const originalPlot = exactPlot(entry, fixed, (x, z) => outside(x, z) || reservations.some(check => check(x, z)),
    (_contract, pose, terrain) => plan(entry, pose, terrain));
  assert.ok(originalPlot.candidate, JSON.stringify({ fixed, refusals: originalPlot.refusals }));
  const { candidate } = originalPlot;
  assert.deepEqual([candidate.plan.origin, candidate.plan.turns, candidate.plan.foundationCells],
    [fixed.origin, fixed.turns, fixed.foundations]);
  retained.push({ ...fixed, bounds: candidate.plan.bounds, approaches: candidate.approaches });
  reservations.push(hearthPlotReservation(candidate));
}

const target = production.catalog.get(canonicalId);
assert.equal(target.sourceVersion, earlier.sourceVersion);
await screen.preparePlot(target, site);
const priorIndexBytes = indexReport && await readFile(indexReport);
const priorIndex = priorIndexBytes && JSON.parse(priorIndexBytes);
if (priorIndex) {
  assert.ok(priorIndex.sourceUnchanged && priorIndex.centers.length > 0 && priorIndex.centers.length <= 8);
  assert.deepEqual(priorIndex.scope.site, site);
  assert.deepEqual(priorIndex.target, { canonicalId, sourceVersion: target.sourceVersion });
}
const indexedSite = priorIndex ? { ...site, center: [0, site.center[1], 0] } : site;
let reach = 256;
if (priorIndex) {
  const halfExtent = Math.ceil(Math.max(target.placement.dimensions[0], target.placement.dimensions[2]) / 2);
  reach = 16 + halfExtent + target.placement.setbacks + 1;
  let spread = 0;
  for (const axis of [0, 2]) {
    const axisCenters = priorIndex.centers.map(center => center[axis]);
    const min = Math.min(...axisCenters), max = Math.max(...axisCenters);
    indexedSite.center[axis] = Math.floor((min + max) / 2);
    spread = Math.max(spread, max - indexedSite.center[axis]);
  }
  reach += spread;
}
const scan = scanVillageBearingTerrain(world, indexedSite, (x, z) => readSettlementPlotBearing(world, x, z, site.biome), () => true, reach);
let step = scan.next();
while (!step.done) step = scan.next();
const terrain = step.value;
const centers = priorIndex?.centers ?? rankExactVillageFoundationCenters(site, target.placement, terrain, outside, [], 320, true);
const roads = new Map(), naturallyFitted = new Map();
function observe(_contract, pose, ground) {
  const refused = [];
  const result = plan(target, pose, { ...ground, canConnectRoad(entrance) {
    const allowed = ground.canConnectRoad(entrance);
    if (!allowed) refused.push(entrance);
    return allowed;
  } });
  if (result.reason === 'road') roads.set([pose.turns, ...pose.origin].join(','), { pose, entrances: refused });
  return result;
}
const survey = surveyHearthVillagePlot(world, site, target.placement, observe, {
  ...plotOptions, centers: centers.slice(0, 8), radius: 16, isReserved: outside,
  screenFoundation: (x, z, turns) => screenIndexedFoundation(terrain, target.placement, x, z, turns),
  screenPose: pose => screen.screenPose(target, pose),
  acceptPlacement(candidate) {
    const { origin, turns, entrances } = candidate.plan;
    naturallyFitted.set([turns, ...origin].join(','), { pose: { origin, turns }, entrances });
    return 'recorded-natural-pose';
  },
});
const heldAt = (x, z) => outside(x, z) || reservations.some(check => check(x, z));
const direction = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const exact = [];
for (const [key, { pose, entrances }] of [...roads, ...naturallyFitted]) {
  const natural = exactPlot(target, pose, heldAt, (_contract, proposal, ground) => plan(target, proposal, ground));
  const adapted = exactPlot(target, pose, heldAt, (_contract, proposal, ground) => plan(target, proposal, ground), true);
  const bearings = entrances.map(({ at: [x, y, z], facing }) => {
    const [dx, dz] = direction[facing];
    return Array.from({ length: 6 }, (_, index) => {
      const offset = index + 1, px = x + dx * offset, pz = z + dz * offset;
      const bearing = readSettlementPlotBearing(world, px, pz, site.biome);
      const naturalFeet = bearing && bearing.topY + 1;
      const source = bearing ? Array.from({ length: 3 }, (_, depth) => {
        const point = [px, naturalFeet - 1 - depth, pz];
        return { point, protection: inspectTerrainPreparationCell(world, point, 'cut') };
      }) : [];
      return { offset, at: [px, y, pz], naturalFeet, kind: bearing?.kind, reserved: heldAt(px, pz), source };
    });
  });
  exact.push({ pose, entrances, firstFit: naturallyFitted.has(key) ? 'natural' : 'road-refused', natural: { refusals: natural.refusals, candidate: natural.candidate },
    adapted: { refusals: adapted.refusals, candidate: adapted.candidate }, bearings });
}
assert.deepEqual(snapshot(), before);
await writeFile(output, JSON.stringify({ scope: { seed, generator, site }, catalog: production.qualifiedVersions,
  target: { canonicalId, sourceVersion: target.sourceVersion }, retained, centers, geometryReads,
  index: { reach, reusedCentersSha256: priorIndexBytes ? sha(priorIndexBytes) : null },
  elapsedMs: Math.round(performance.now() - started),
  earlier: { centers: earlier.centers, attempts: earlier.attempts, refusals: earlier.refusals },
  natural: { attempts: survey.attempts, refusals: survey.refusals }, exact, sourceUnchanged: true }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ site: site.id, centers: centers.length, target: canonicalId, geometryReads,
  retained: retained.length, historicalRoadRefusals: earlier.refusals.road, causalComparisons: exact.length,
  admitted: exact.filter(row => row.adapted.candidate).length }));
