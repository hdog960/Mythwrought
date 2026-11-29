// Individual art and controller evidence for the original gallery roster.
// The aggregate is a diagnostic. Construction still uses its fixed caps.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GALLERY_CENSUS_SITES } from '../../src/living-underworld/full-gallery-cost-census.mjs';
import { actualGallerySectionCosts, auditGalleryEngineWorkingSet } from '../../src/living-underworld/gallery-streaming-working-set.mjs';
import { constructRetainedRoofGalleryCohort, GALLERY_CONSTRUCTION_LIMITS, GALLERY_PAIRS }
  from '../../src/living-underworld/physical-gallery-construction.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';

const release = 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7', seed = 179;
assert.ok(process.env.UNIFIED_GAME_SOURCE, 'Set UNIFIED_GAME_SOURCE to the pinned Veilreach release');
const root = resolve(process.env.UNIFIED_GAME_SOURCE);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }] = await Promise.all([load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs')]);
const original = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
const regional = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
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
  totalStations += route.stations;
  roster.push({ ...target, stations: route.stations, cuts: route.addedCuts, faces: report.budget.faceGrowth,
    reads: report.originalRoleCalls.naturalAt, walkedBothWays: true });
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
console.log(JSON.stringify(readerReport, null, 2));
