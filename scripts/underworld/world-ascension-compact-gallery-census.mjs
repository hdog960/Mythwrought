// Individual art and controller evidence for the original gallery roster.
// The aggregate is a diagnostic. Construction still uses its fixed caps.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GALLERY_CENSUS_SITES } from '../../src/living-underworld/full-gallery-cost-census.mjs';
import { actualGallerySectionCosts, auditGalleryEngineWorkingSet, auditSharedSingleEditHaloBound }
  from '../../src/living-underworld/gallery-streaming-working-set.mjs';
import { constructRetainedRoofGalleryCohort, GALLERY_CONSTRUCTION_LIMITS, GALLERY_PAIRS }
  from '../../src/living-underworld/physical-gallery-construction.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { meshReadOnlySharedBatch } from '../../src/living-underworld/shared-native-mesh-snapshot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { depthPlannerSha256, openCandidateDepthProjection, physicsSourceRevision } from './ascension-depth-projection.mjs';

const physicsRelease = process.argv.includes('--physics-release'), seed = 179;
const release = physicsRelease ? physicsSourceRevision : 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7';
assert.ok(process.env.UNIFIED_GAME_SOURCE, 'Set UNIFIED_GAME_SOURCE to the pinned Veilreach release');
const root = resolve(process.env.UNIFIED_GAME_SOURCE);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }] = await Promise.all([load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs')]);
const original = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
const regional = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
const compareMovement = process.argv.includes('--replay-current-movement');
const jointProjection = process.argv.includes('--joint-read-only');
const fullBrowserRoute = process.argv.includes('--joint-full-route-webgl2');
const jointBrowser = fullBrowserRoute || process.argv.includes('--joint-webgl2');
assert.ok(!jointBrowser || jointProjection, 'Use --joint-read-only for the combined WebGL2 walk');
assert.ok(!jointProjection || (physicsRelease && process.env.ASCENSION_SOURCE),
  'Use --physics-release and set ASCENSION_SOURCE to the World Ascension checkpoint');
const originalSave = jointProjection ? JSON.stringify(original.save()) : null;
const controller = compareMovement || jointProjection ? { collides: (await load('voxel.mjs')).collides, stepPlayer: (await load('physics.mjs')).stepPlayer } : null;
const jointRoutes = [];
const options = { clearance: 'swept-body' }, roster = [], observed = new Set(), cuts = new Set(), floors = new Set();
let totalStations = 0;
for (const site of GALLERY_CENSUS_SITES) for (const index of GALLERY_PAIRS) {
  const target = { ...site, index };
  let footprint;
  const report = constructRetainedRoofGalleryCohort(seed, [target], { ...options, inspectCandidate: result => { footprint = result; } });
  assert.ok(report.completeCohort && report.walkedGalleries === 1, JSON.stringify({ target, refused: report.refused }));
  const [route] = report.rows;
  assert.ok(footprint.cuts.size === route.addedCuts && route.forward.ok && route.reverse.ok);
  for (const cell of footprint.support) {
    assert.equal(cuts.has(cell), false, 'Proposed cut overlaps another original gallery floor at ' + cell);
    floors.add(cell);
  }
  for (const cell of footprint.cuts) {
    assert.equal(floors.has(cell), false, 'Proposed cut overlaps an original gallery floor at ' + cell);
    cuts.add(cell);
  }
  for (const cell of [...footprint.support, ...footprint.clearance]) {
    if (observed.has(cell)) continue;
    const point = cell.split(',').map(Number);
    assert.equal(original.get(...point), regional.get(...point), 'Released source diverges at ' + cell);
    observed.add(cell);
  }
  const [{ route: stations }] = footprint.routes;
  if (jointProjection) jointRoutes.push({ target, stations });
  const releasedWalk = compareMovement ? replay(releasedView(footprint.cuts), stations, target) : undefined;
  totalStations += route.stations;
  roster.push({ ...target, stations: route.stations, cuts: route.addedCuts, faces: report.budget.faceGrowth,
    reads: report.originalRoleCalls.naturalAt, walkedBothWays: true, releasedWalk });
}
assert.equal(roster.length, 80);
assert.equal(original.edits.size, 0);
const buckets = actualGallerySectionCosts(cuts, (...point) => original.get(...point));
const ranked = [...roster].sort((a, b) => a.faces - b.faces);
const lowestFive = constructRetainedRoofGalleryCohort(seed, ranked.slice(0, 5), options);
assert.equal(lowestFive.walkedGalleries, 4);
assert.equal(lowestFive.refused[0]?.requestedFaceGrowth, 3882);
const readerReport = { release, seed, individualGalleries: roster.length, totalStations,
  matchingSourceCells: observed.size, retainedFloors: floors.size, uniqueCuts: cuts.size,
  runtimeOwners: buckets.length, aggregatePositiveFaces: buckets.reduce((n, row) => n + row.faces, 0),
  separatelyQualified: roster, bestFiveCohort: { admitted: lowestFive.walkedGalleries, budget: lowestFive.budget.faceGrowth,
    refused: lowestFive.refused }, limits: GALLERY_CONSTRUCTION_LIMITS, liveNetworkQualified: false };
if (jointProjection) {
  const planner = await readFile(resolve(process.env.ASCENSION_SOURCE, 'scripts/world-ascension/composition-depth-residency.mjs'), 'utf8');
  const projection = await openCandidateDepthProjection(root, planner);
  const view = releasedView(cuts), costs = new Map(buckets.map(row => [row.key, row]));
  const result = { galleries: [], stations: 0, maximumOwners: 0, peak: null };
  for (const { target, stations } of jointRoutes) {
    const walk = replay(view, stations, target);
    result.galleries.push({ ...target, stations: stations.length, ...walk });
    for (const { x, feet, z } of stations) {
      const player = { x: x + .5, feet, z: z + .5 };
      const owners = projection.owners(player);
      const required = projection.bodyAndFloor(player);
      assert.ok(required.every(key => owners.includes(key)), JSON.stringify({ target, player, required, owners }));
      assert.ok(owners.length <= projection.limit && new Set(owners).size === owners.length);
      const budget = owners.reduce((total, key) => {
        const row = costs.get(key);
        total.faces += row?.faces ?? 0;
        total.cuts += row?.cuts ?? 0;
        assert.ok((row?.faces ?? 0) <= GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth, key);
        return total;
      }, { faces: 0, cuts: 0 });
      assert.ok(budget.faces <= GALLERY_CONSTRUCTION_LIMITS.faceGrowth &&
        budget.cuts <= GALLERY_CONSTRUCTION_LIMITS.ownedCarves, JSON.stringify({ target, player, ...budget }));
      result.maximumOwners = Math.max(result.maximumOwners, owners.length);
      if (!result.peak || budget.faces > result.peak.faces) result.peak = { target, player, ...budget, owners };
      result.stations++;
    }
  }
  assert.equal(result.galleries.length, roster.length);
  assert.equal(result.stations, totalStations);
  assert.equal(JSON.stringify(original.save()), originalSave);
  readerReport.jointReadOnly = { ...result, plannerSha256: depthPlannerSha256, originalSaveByteExact: true,
    cutsSha256: createHash('sha256').update(JSON.stringify([...cuts])).digest('hex') };
  if (jointBrowser) {
    const { walkReleasedInterlayer } = await import('./world-ascension-interlayer-walk-webgl2.mjs');
    const { stations } = jointRoutes.find(({ target }) => target === result.peak.target);
    const { x, feet, z } = result.peak.player;
    const peakStation = stations.findIndex(point => point.x === x - .5 && point.feet === feet && point.z === z - .5);
    assert.ok(peakStation >= 0);
    const length = fullBrowserRoute ? stations.length : 21;
    const start = Math.max(0, Math.min(peakStation - Math.floor(length / 2), stations.length - length));
    const route = stations.slice(start, start + length);
    assert.equal(route.length, length);
    const walk = await walkReleasedInterlayer({
      root, planner, seed, cuts, route, costs: new Map(buckets.map(row => [row.key, row.faces])),
      limits: GALLERY_CONSTRUCTION_LIMITS, ownerLimit: projection.limit,
      output: resolve(process.env.RUNNER_TEMP ?? 'artifacts', fullBrowserRoute ?
        'world-ascension-joint-gallery-full-route' : 'world-ascension-joint-gallery'),
      viewNames: ['gallery-entry', 'gallery-end', 'gallery-return'],
    });
    assert.ok(walk.ascent.windows > 1 && walk.descent.windows > 1);
    readerReport.jointReadOnly.webgl2 = { target: result.peak.target, firstStation: start, peakStation,
      galleryStations: stations.length, ...walk };
  }
}
if (process.argv.includes('--engine-windows')) {
  readerReport.workingSet = auditGalleryEngineWorkingSet(buckets);
}
if (process.argv.includes('--peak-edit')) {
  assert.ok(readerReport.workingSet, 'Peak staging needs the full renderer window audit');
  const { peakEdit } = readerReport.workingSet;
  const [{ BLOCK, meshChunk }, { meshDepthSection }] = await Promise.all([load('voxel.mjs'), load('depth-mesh.mjs')]);
  const key = point => point.join(','), edit = key(peakEdit.edit);
  const natural = (...point) => cuts.has(key(point)) ? BLOCK.AIR : original.get(...point);
  const identity = natural(...peakEdit.edit), replacement = identity === BLOCK.AIR ? BLOCK.STONE : BLOCK.AIR;
  function inspect(get) {
    const view = Object.create(original, { get: { value: get }, naturalAndLandmarkBlock: { value: get } });
    const measured = meshReadOnlySharedBatch(view, peakEdit.staged);
    assert.ok(measured.ok, JSON.stringify({ reason: measured.reason, reads: measured.calls }));
    const meshes = measured.meshes.map(({ key, vertices }) => {
      const [x, z, section = 0] = key.split(',').map(Number), direct = section === 0 ? meshChunk : meshDepthSection;
      assert.deepEqual(vertices, direct(view, x, z, section), key);
      return { key, vertices: vertices.length / 9, digest: createHash('sha256').update(Buffer.from(vertices.buffer,
        vertices.byteOffset, vertices.byteLength)).digest('hex') };
    });
    return { reads: measured.calls, duplicateReadsAvoided: measured.hits, uniqueHalo: measured.theoretical, meshes };
  }
  const before = inspect(natural), after = inspect((...point) => key(point) === edit ? replacement : natural(...point));
  assert.ok(before.meshes.some((row, index) => row.digest !== after.meshes[index].digest));
  assert.equal(original.edits.size, 0);
  readerReport.peakNativeEdit = { point: peakEdit.edit, identity, replacement, before, after,
    sharedGeometry: auditSharedSingleEditHaloBound() };
}
console.log(JSON.stringify(readerReport, null, 2));


function releasedView(cuts) {
  return {
    get: (x, y, z) => cuts.has([x, y, z].join(',')) ? 0 : original.get(x, y, z),
    hasNaturalNonCubeShapes: original.hasNaturalNonCubeShapes,
    getPack2State: (x, y, z) => original.environmentWaterState(x, y, z),
  };
}

function replay(view, route, target) {
  const forward = traverseRetainedDescent(view, route, controller);
  const reverse = traverseRetainedDescent(view, route.toReversed(), controller);
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ target, forward, reverse }));
  return { forwardFrames: forward.frames, reverseFrames: reverse.frames };
}
