import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { GALLERY_CONSTRUCTION_LIMITS } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { planUnderworldRegion } from '../../src/living-underworld/worldwide-network.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { baseBlock } from '../../src/voxel.mjs';
import { planGeneratedMiddleStairs } from '../../src/living-underworld/generated-middle-stair.mjs';
import { measureMiddleStairStaging } from '../../src/living-underworld/middle-stair-staging.mjs';

const [root, mode, ...extra] = process.argv.slice(2);
const drifting = mode === '--drifting';
const sourceHead = '9d8e601384dc8c5e0d225e0f885220b8abd2a475';
assert.ok(root && !extra.length && (!mode || drifting), 'Pass the pinned Underworld checkout and optional --drifting');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const [{ exactQualifiedInterlayer }, { actualGallerySectionCosts, auditGalleryEngineWorkingSet }] = await Promise.all([
  import(pathToFileURL(resolve(root, 'src/living-underworld/exact-qualified-socket.mjs'))),
  import(pathToFileURL(resolve(root, 'src/living-underworld/gallery-streaming-working-set.mjs'))),
]);
const originalHub = planUnderworldRegion(179, -3, -9).layers[0].hub;
const moves = exactQualifiedInterlayer().route.map(({ x, y, z }) => [x - originalHub.x, y - originalHub.y, z - originalHub.z]);
const rotations = [
  ([x, y, z]) => [x, y, z],
  ([x, y, z]) => [-z, y, x],
  ([x, y, z]) => [-x, y, -z],
  ([x, y, z]) => [z, y, -x],
];

const outcomes = [];
for (const seed of [179, 180, -743, 10301]) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base);
  const source = {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) ||
      base.naturalUnderworldCutAt(x, y, z) || base.shatteredPeaksDiscoveryReserves(x, y, z)
  };
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const getPack2State = (x, y, z) => world.getPack2State(x, y, z);
  const regions = [];
  const radius = drifting ? 3 : 5;
  for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) regions.push([x, z]);
  regions.sort(([ax, az], [bx, bz]) => Math.hypot(ax, az) - Math.hypot(bx, bz) || ax - bx || az - bz);
  if (seed === 179) regions.unshift([-3, -9]);
  const refusals = {}, nearestFailures = [];
  let found = 0;
  for (const [rx, rz] of regions) {
    const buildShapes = drifting ? undefined : upper => rotations.map(rotate => moves.map(offset => {
      const [dx, dy, dz] = rotate(offset);
      return { x: upper.x + dx, y: upper.y + dy, z: upper.z + dz };
    }));
    const result = planGeneratedMiddleStairs(world, rx, rz, {
      source, sourceId: generator, biomeAt, getPack2State, buildShapes
    });
    for (const [reason, count] of Object.entries(result.refusals)) {
      refusals[reason] = (refusals[reason] ?? 0) + count;
    }
    nearestFailures.push(...result.nearestFailures.map(failure => ({ region: [rx, rz], ...failure })));
    nearestFailures.sort((a, b) => b.reached / b.stations - a.reached / a.stations);
    nearestFailures.length = Math.min(nearestFailures.length, 6);
    for (const { shape, probes, route, cuts, up, down } of result.candidates) {
      const rows = actualGallerySectionCosts(cuts, source.naturalAt);
      const budget = auditGalleryEngineWorkingSet(rows);
      assert.deepEqual(measureMiddleStairStaging(rows), {
        residentFaces: budget.maxResidentFaces, stagingFaces: budget.maxEditStagedFaces
      });
      const faceLimit = GALLERY_CONSTRUCTION_LIMITS.faceGrowth;
      outcomes.push({ seed, region: [rx, rz], shape, probes, stations: route.length, cuts: cuts.size,
        up, down, residentFaces: budget.maxResidentFaces, stagingFaces: budget.maxEditStagedFaces,
        withinFaceLimit: budget.maxEditStagedFaces <= faceLimit });
      if (budget.maxEditStagedFaces <= faceLimit) found++;
    }
    if (found >= 2) break;
  }
  outcomes.push({ seed, refusals, nearestFailures });
  assert.deepEqual(world.save().edits, []);
}
console.log(JSON.stringify({ sourceHead, generator, drifting, outcomes }, null, 2));
