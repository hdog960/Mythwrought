// U15 detached native sample across the released five-region source.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BLOCK, baseBlock, VoxelWorld } from '../../src/voxel.mjs';
import { sectionForY } from '../../src/depth.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { surveyCrossRegionGallery } from '../../src/living-underworld/cross-region-gallery.mjs';
import { measureNaturalCaveDensity } from '../../src/living-underworld/density-audit.mjs';
import { selectDistributedUnderworldRegions } from '../../src/living-underworld/distributed-biome-regions.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { UNDERWORLD_LEVELS } from '../../src/living-underworld/worldwide-network.mjs';

const release = 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7';
const root = process.env.UNIFIED_GAME_SOURCE;
assert.ok(root, 'UNIFIED_GAME_SOURCE must point to the pinned release checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }, { v6BiomeAt }, { meshDepthSection }] = await Promise.all([
  'manual-biomes/profile-world.mjs', 'environment-ground.mjs', 'manual-biomes/v6-balanced-biomes.mjs', 'depth-mesh.mjs'
].map(load));
const biomeAt = (x, z, seed) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
const coordinates = key => key.split(',').map(Number);
const incident = [[0, 0, 0], [-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
function compareOwners(released, witness, cuts) {
  const owners = new Set();
  for (const key of cuts) {
    const [x, y, z] = coordinates(key);
    for (const [dx, dy, dz] of incident) owners.add([Math.floor((x + dx) / 16), Math.floor((z + dz) / 16), sectionForY(y + dy)].join(','));
  }
  let addedFaces = 0, bytes = 0;
  for (const key of owners) {
    const owner = coordinates(key);
    const baseline = meshDepthSection(released, ...owner), candidate = meshDepthSection(witness, ...owner);
    addedFaces += (candidate.length - baseline.length) / 54;
    bytes += candidate.byteLength;
  }
  return { owners: owners.size, addedFaces, bytes };
}
const followBearing = process.argv.includes('--bearing');
const report = { release, generator: VEILREACH_GENERATOR, followBearing, seeds: [] };
for (const seed of [179, 42, 2026]) {
  const original = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
  const released = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
  const baseline = JSON.stringify(released.save()), legacy = new VoxelWorld(seed);
  const originalProtected = (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== baseBlock(x, y, z, seed);
  const selected = selectDistributedUnderworldRegions(seed, biomeAt);
  const regions = Object.values(selected).flatMap(rows => rows.filter((_, index) => index % 2 === 0));
  assert.equal(regions.length, 15);
  const density = measureNaturalCaveDensity({ seed, biomeAt, blockAt: (...cell) => released.get(...cell), columnsPerSide: 4,
    regions: regions.map(({ rx, rz }) => ({ name: rx + ',' + rz, x: rx * 256, z: rz * 256 })) });
  const outcomes = [], materialMeshes = new Set();
  for (const { rx, rz, tier, regionCenterBiome } of regions) for (const [level, { name }] of UNDERWORLD_LEVELS.entries()) {
    for (const axis of ['x', 'z']) {
      const row = { rx, rz, tier, regionCenterBiome, level: name, axis };
      const options = { rx, rz, axis, level, reach: 16, originalProtected };
      const straight = surveyCrossRegionGallery(original, options);
      const gallery = straight ?? (followBearing ? surveyCrossRegionGallery(original, { ...options, followBearing: true }) : null);
      if (!gallery) { outcomes.push({ ...row, state: 'source-veto' }); continue; }
      const cells = [...gallery.support, ...gallery.clearance];
      if (cells.some(key => released.get(...coordinates(key)) !== original.get(...coordinates(key)))) {
        outcomes.push({ ...row, state: 'release-difference' }); continue;
      }
      const cuts = gallery.cuts;
      const witness = Object.create(released, {
        get: { value: (x, y, z) => cuts.has([x, y, z].join(',')) ? BLOCK.AIR : released.get(x, y, z) }
      });
      const forward = traverseRetainedDescent(witness, gallery.route);
      const reverse = traverseRetainedDescent(witness, [...gallery.route].reverse());
      if (!forward.ok || !reverse.ok) { outcomes.push({ ...row, state: 'walk-refused' }); continue; }
      const portal = gallery.portal, surfaceBiome = biomeAt(portal.x, portal.z, seed);
      const qualified = { ...row, state: 'qualified', strategy: straight ? 'straight' : 'bearing', portal, surfaceBiome, cells: cells.length, cuts: cuts.size,
        stations: gallery.route.length, forwardFrames: forward.frames, reverseFrames: reverse.frames };
      if (!materialMeshes.has(regionCenterBiome)) {
        qualified.mesh = compareOwners(released, witness, cuts);
        assert.equal(qualified.mesh.addedFaces, gallery.costs.faceGrowth);
        materialMeshes.add(regionCenterBiome);
      }
      outcomes.push(qualified);
    }
  }
  assert.equal(outcomes.length, 120);
  assert.equal(JSON.stringify(released.save()), baseline);
  report.seeds.push({ seed, regions, density, outcomes });
  const qualified = outcomes.filter(row => row.state === 'qualified');
  if (followBearing) assert.equal(qualified.length, outcomes.length, 'Released crossing sample lost native qualification');
  console.log('RELEASED PORTAL COHORT ' + JSON.stringify({ seed, attempts: outcomes.length, qualified: qualified.length,
    depth: [...new Set(qualified.map(row => row.level))], allRegions: regions.length, baselineAir: density.overall.percentage }));
}
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', followBearing ? 'released-bearing-portal-cohort' : 'released-portal-cohort');
await mkdir(out, { recursive: true });
await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
