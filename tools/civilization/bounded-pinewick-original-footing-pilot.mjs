import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHearthRoofScreen } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain } from '../../src/civilization/settlement-foundation-centers.mjs';
import { planBoundedFootingFill, settlementFootingContacts } from '../../src/civilization/settlement-footing-fills.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, scanHearthPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass NEW_REPORT.json');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
async function readEvidence(file, expected) {
  const bytes = await readFile(new URL(file, evidence));
  assert.equal(sha(bytes), expected);
  return JSON.parse(gunzipSync(bytes));
}
const [baseline, sourceStage] = await Promise.all([
  readEvidence('ordinary-pinewick-v1214-seven-plot-production-refusal.json.gz',
    '2ad55f9deed890a921e3b3b1944e3992eae6d1230164f9f71506557a30c6a76b'),
  readEvidence('original-fircrest-v1214-independent-stage-pair.json.gz',
    '8a8ed0dc5423298d70d5fc3224cd819d8835f6d0b5c0e288a3a12779f2d563f2'),
]);
const [historical] = baseline.rows;
const scope = villagePlacementStageScope(sourceStage.placement);
assert.deepEqual(scope, { seed: historical.seed, generator: historical.generator, site: historical.site.id });
const region = [-3, 3];
const { before: originalImage } = openVillagePlacementStage(sourceStage.placement, scope).stage;
const storage = storageForVillageImage(scope.seed, originalImage);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
const site = discoverProceduralSettlementSite(world, ...region);
assert.deepEqual(site, historical.site);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const snapshot = () => ({ terrain: world.save(), pack2: world.pack2Snapshot(),
  storage: Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key, storage.getItem(key)]) });
const original = snapshot();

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
const naturalBearing = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
const plotOptions = { supportApproach: true, detourApproach: true, stride: 1, bearingColumnAt: naturalBearing };
const plan = (entry, pose, terrain) =>
  production.catalog.planPlacement(entry.canonicalId, { ...pose, settlement: 'village', version: entry.sourceVersion }, terrain);
function dimensions(entry, turn) {
  const [width, , depth] = entry.placement.dimensions;
  return turn % 2 === 0 ? [width, depth] : [depth, width];
}
function exactPlot(entry, { origin: [x, y, z], turns }, isReserved, adaptFootingTerrain = false) {
  assert.deepEqual(entry.placement.orientations, [turns]);
  const [width, depth] = dimensions(entry, turns);
  return surveyHearthVillagePlot(world, site, entry.placement, (_contract, pose, terrain) => plan(entry, pose, terrain), {
    ...plotOptions, isReserved, radius: 1, adaptFootingTerrain,
    centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]],
    screenFoundation: (px, pz) => px === x && pz === z ? undefined : 'different-pose',
    screenPose: pose => screen.screenPose(entry, pose),
  });
}

const retained = [];
const reservations = [];
const held = (x, z) => outside(x, z) || reservations.some(reservation => reservation(x, z));
for (const recorded of historical.strongestRefusedLayout.plots) {
  const entry = production.catalog.get(recorded.canonicalId);
  assert.equal(entry.sourceVersion, recorded.sourceVersion);
  await screen.preparePlot(entry, site);
  const checked = exactPlot(entry, recorded, held);
  assert.ok(checked.candidate, JSON.stringify({ recorded, refused: checked.refusals }));
  const { candidate } = checked;
  assert.deepEqual([candidate.plan.origin, candidate.plan.turns, candidate.plan.foundationCells],
    [recorded.origin, recorded.turns, recorded.foundations]);
  retained.push({ ...recorded, bounds: candidate.plan.bounds, approaches: candidate.approaches });
  reservations.push(hearthPlotReservation(candidate));
}

const target = production.catalog.get('r1:house:snow:medium:013');
const companion = production.catalog.get('r1:house:snow:small:018');
assert.deepEqual([production.residentCapacity(target), production.residentCapacity(companion)], [3, 2]);
await screen.preparePlot(target, site);
const index = scanVillageBearingTerrain(world, site, naturalBearing, () => true, 192);
let step = index.next();
while (!step.done) step = index.next();
const indexTerrain = step.value;
const heldCenters = rankExactVillageFoundationCenters(site, target.placement, indexTerrain, held, [], 240);
const centers = rankExactVillageFoundationCenters(site, target.placement, indexTerrain, outside, [], 240);
const heldCompanionCenters = rankExactVillageFoundationCenters(site, companion.placement, indexTerrain, held, [], 240);
const companionCenters = rankExactVillageFoundationCenters(site, companion.placement, indexTerrain, outside, [], 240);
const earlier = historical.checkedPlacements[target.canonicalId];
const recovered = new Map();
const observed = { yielded: 0, complete: false };
const maximumPoses = 20;
const maximumAttempts = earlier.attempts;
function inspectNatural(_contract, pose, terrain) {
  const result = plan(target, pose, terrain);
  if (result.reason === 'foundation-depth') recovered.set(pose.origin.join(','), pose);
  return result;
}
for (let first = 0; first < centers.length && recovered.size < maximumPoses && observed.yielded < maximumAttempts; first += 8) {
  const survey = scanHearthPlot(world, site, target.placement, inspectNatural, 'village', {
    ...plotOptions, isReserved: outside, radius: 4, centers: centers.slice(first, first + 8),
    screenPose: pose => screen.screenPose(target, pose),
    acceptPlacement: () => 'already-natural-not-footing-control',
  });
  try {
    while (recovered.size < maximumPoses && observed.yielded < maximumAttempts) {
      const result = survey.next();
      if (result.done) {
        observed.complete = true;
        break;
      }
      observed.yielded++;
    }
  } finally {
    survey.return();
  }
}

function bounds(entry, [x, , z], turns) {
  const [width, depth] = dimensions(entry, turns), margin = entry.placement.setbacks;
  return [x - margin, z - margin, x + width + margin, z + depth + margin];
}
const overlap = ([ax, az, amx, amz], [bx, bz, bmx, bmz]) => ax < bmx && bx < amx && az < bmz && bz < amz;
const turn = companion.placement.orientations[0];
const [width, depth] = dimensions(companion, turn);
const companionBounds = companionCenters.map(([x, y, z]) => bounds(companion,
  [x - Math.floor(width / 2), y, z - Math.floor(depth / 2)], turn));
const exactPoses = [...recovered.values()].map(pose => ({ pose, conflictingCenters:
  companionBounds.filter(other => overlap(bounds(target, pose.origin, pose.turns), other)).length }));
exactPoses.sort((a, b) => a.conflictingCenters - b.conflictingCenters);
const trials = exactPoses.map(({ pose, conflictingCenters }) => {
  const supported = planBoundedFootingFill(world, site, target.placement, settlementFootingContacts(target.placement, pose), pose.origin[1], {
    reservedAt: (x, _y, z) => held(x, z),
  });
  const owner = supported.ok && supported.fills.length ? exactPlot(target, pose, held, true) : null;
  return { pose, naturalRefusal: 'foundation-depth', conflictingCenters, supported,
    ...(owner && { owner: { refusals: owner.refusals, candidate: owner.candidate } }) };
});
assert.deepEqual(snapshot(), original);
const summary = { site: site.id, checkedPoses: observed.yielded, recovered: recovered.size, attempted: trials.length,
  protectedFits: trials.filter(row => row.owner?.candidate).length, geometryReads, elapsedMs: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify({ scope, site, catalog: production.qualifiedVersions, earlier,
  retained, centers, heldCenters, companionCenters, heldCompanionCenters, observed, trials, summary, sourceUnchanged: true }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(summary));
