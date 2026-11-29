// Individual art and controller evidence for the original gallery roster.
// The aggregate is a diagnostic. Construction still uses its fixed caps.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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

const physicsRelease = process.argv.includes('--physics-release'), seed = 179;
const release = physicsRelease ? 'e237994d21538461584ce29cffd3ba770f8c71a4' : 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7';
assert.ok(process.env.UNIFIED_GAME_SOURCE, 'Set UNIFIED_GAME_SOURCE to the pinned Veilreach release');
const root = resolve(process.env.UNIFIED_GAME_SOURCE);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }] = await Promise.all([load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs')]);
const original = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
const regional = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
const compareMovement = process.argv.includes('--replay-current-movement');
const controller = compareMovement ? { collides: (await load('voxel.mjs')).collides, stepPlayer: (await load('physics.mjs')).stepPlayer } : null;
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
  let releasedWalk;
  if (controller) {
    const [{ route }] = footprint.routes;
    const originalView = { get: (x, y, z) => footprint.cuts.has([x, y, z].join(',')) ? 0 : original.get(x, y, z),
      hasNaturalNonCubeShapes: original.hasNaturalNonCubeShapes,
      getPack2State: (x, y, z) => original.environmentWaterState(x, y, z) };
    const forward = traverseRetainedDescent(originalView, route, controller);
    const reverse = traverseRetainedDescent(originalView, [...route].reverse(), controller);
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ target, forward, reverse }));
    releasedWalk = { forwardFrames: forward.frames, reverseFrames: reverse.frames };
  }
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
