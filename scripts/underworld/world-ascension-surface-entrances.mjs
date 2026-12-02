import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileGalleryConstructionFootprint } from '../../src/living-underworld/combined-stair-footprints.mjs';
import { actualGallerySectionCosts } from '../../src/living-underworld/gallery-streaming-working-set.mjs';
import { auditProposedSurfaceConnection } from '../../src/living-underworld/physical-connectivity-audit.mjs';
import { GALLERY_CONSTRUCTION_LIMITS as limits } from '../../src/living-underworld/physical-gallery-construction.mjs';
import { auditProtectedEntranceEnvelope, isCandidateGeologyMaterial } from '../../src/living-underworld/protected-entrance-envelope.mjs';
import { auditProtectedSubsurfaceStairs } from '../../src/living-underworld/protected-subsurface-stairs.mjs';
import { planUnderworldSurfaceEntrance } from '../../src/living-underworld/surface-entrance-proposal.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { depthPlannerSha256, openCandidateDepthProjection, physicsSourceRevision } from './ascension-depth-projection.mjs';
import { entranceOpeningNearby } from './surface-entrance-residency.mjs';

const sites = [
  { biome: 'plains', seed: -743, region: [0, 0], choices: [2, 0, 1], mouth: [120, 5, 45], stations: 85 },
  { biome: 'desert', seed: 179, region: [-3, -9], choices: [0, 0, 0], mouth: [-547, 4, -2150], stations: 79 },
  { biome: 'snow', seed: 179, region: [-9, -3], choices: [3, 3, 0], mouth: [-2083, 5, -641], stations: 76 },
  { biome: 'enchanted', seed: 179, region: [-9, -6], choices: [0, 0, 2], mouth: [-2182, 5, -1317], stations: 83 },
  { biome: 'mountain', seed: 179, region: [1, 1], choices: [0, 2, 1], mouth: [335, 6, 262], stations: 99 }
];

assert.ok(process.env.UNIFIED_GAME_SOURCE && process.env.ASCENSION_SOURCE,
  'Set UNIFIED_GAME_SOURCE and ASCENSION_SOURCE to the Physics and World Ascension checkouts');
const root = resolve(process.env.UNIFIED_GAME_SOURCE);
const release = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const veilreachV2Release = '9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f';
assert.ok([physicsSourceRevision, veilreachV2Release].includes(release), 'Expected a pinned entrance test release');
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }, { v6BiomeAt }, V, { stepPlayer }, { LEGACY_WORLD_MIN_Y }] = await Promise.all([
  'manual-biomes/profile-world.mjs', 'environment-ground.mjs', 'manual-biomes/v6-balanced-biomes.mjs', 'voxel.mjs', 'physics.mjs', 'depth.mjs'
].map(load));
const planner = await readFile(resolve(process.env.ASCENSION_SOURCE, 'scripts/world-ascension/composition-depth-residency.mjs'), 'utf8');
const projection = await openCandidateDepthProjection(root, planner);
const biomeAt = (x, z, seed) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
const coordinates = key => key.split(',').map(Number);
const output = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'world-ascension-surface-entrances');
const rows = [];

for (const site of sites) {
  const { biome, seed, region, choices: [searchStart, radialVariant, lateralVariant] } = site;
  const original = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR)), legacy = new V.VoxelWorld(seed);
  const before = JSON.stringify(original.save());
  const naturalAt = (...point) => original.get(...point);
  const source = {
    naturalAt,
    authoredAt: (...point) => original.environmentCaves.get(...point),
    editedAt: (...point) => original.edits.has(point.join(',')),
    protectedAt: (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== V.baseBlock(x, y, z, seed)
  };
  const proposal = planUnderworldSurfaceEntrance(seed, ...region, {
    surfaceHeightAt(x, z) {
      for (let y = 19; y >= -3; y--) {
        const id = naturalAt(x, y, z);
        if (id !== V.BLOCK.AIR && isCandidateGeologyMaterial(id)) return y;
      }
      return -4;
    },
    biomeAt, requiredBiome: biome, searchStart, radialVariant, lateralVariant,
    protectedAt(x, y, z) {
      const id = naturalAt(x, y, z);
      return id !== V.BLOCK.AIR && !isCandidateGeologyMaterial(id);
    }
  });
  assert.equal(proposal.ok, true, biome);
  const { x, y, z } = proposal.mouth;
  assert.deepEqual([x, y, z], site.mouth);
  assert.equal(biomeAt(x, z, seed), biome);
  assert.ok(auditProposedSurfaceConnection(seed, proposal).pass, biome);
  const envelope = auditProtectedEntranceEnvelope(proposal, source);
  const support = auditProtectedSubsurfaceStairs(proposal, { ...source, minY: -210, maxY: 19 });
  assert.ok(envelope.ok && support.ok, JSON.stringify({ biome, envelope, support }));
  const footprint = compileGalleryConstructionFootprint(proposal);
  assert.ok(footprint.ok);
  const cuts = new Set([...footprint.clearance].filter(key => naturalAt(...coordinates(key)) !== V.BLOCK.AIR));
  assert.ok(cuts.size <= limits.ownedCarves);
  const openings = new Set([...footprint.clearance].map(coordinates)
    .filter(([, y]) => y === LEGACY_WORLD_MIN_Y).map(([x, , z]) => [x, z].join(',')));
  assert.ok(openings.size > 0);
  const route = entranceRoute(proposal);
  assert.equal(route.length, site.stations);
  const view = {
    get: (x, y, z) => cuts.has([x, y, z].join(',')) ? V.BLOCK.AIR : original.get(x, y, z),
    hasNaturalNonCubeShapes: original.hasNaturalNonCubeShapes,
    getPack2State: (...point) => original.environmentWaterState(...point)
  };
  const controller = { collides: V.collides, stepPlayer };
  const forward = traverseRetainedDescent(view, route, controller);
  const reverse = traverseRetainedDescent(view, route.toReversed(), controller);
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ biome, forward, reverse }));
  const buckets = new Map(actualGallerySectionCosts(cuts, naturalAt).map(row => [row.key, row]));
  const windows = route.map(({ x, feet, z }) => {
    const player = { x: x + .5, feet, z: z + .5 };
    const releasedOwners = projection.owners(player);
    const owners = projection.owners(player, entranceOpeningNearby(openings, player.x, player.z));
    const required = projection.bodyAndFloor(player);
    assert.ok(owners.length <= projection.limit && required.every(key => owners.includes(key)),
      JSON.stringify({ biome, player, required, owners }));
    const faces = owners.reduce((total, key) => total + (buckets.get(key)?.faces ?? 0), 0);
    assert.ok(faces <= limits.faceGrowth, biome);
    return { owners: owners.length, faces, releaseMissingFloor: required.some(key => !releasedOwners.includes(key)) };
  });
  assert.ok([...buckets.values()].every(row => row.faces <= limits.perChunkFaceGrowth), biome);
  const result = { ...site, cuts: cuts.size, footings: footprint.support.size, envelopeChecks: envelope.checkedCells,
    sourceChecks: support.sourceChecks, hubFeet: route[0].feet, forward, reverse,
    approvedOpenings: openings.size, releasedMissingFloorStations: windows.filter(row => row.releaseMissingFloor).length,
    maximumOwners: Math.max(...windows.map(row => row.owners)), maxFaces: Math.max(...windows.map(row => row.faces)),
    cutsSha256: createHash('sha256').update([...cuts].sort().join('\n')).digest('hex'), originalSaveByteExact: true };
  if (biome === 'desert' && process.argv.includes('--webgl2')) {
    const { walkReleasedInterlayer } = await import('./world-ascension-interlayer-walk-webgl2.mjs');
    const approach = route.slice(-17);
    assert.equal(approach.at(-1).feet, y);
    result.mouthWebGL2 = await walkReleasedInterlayer({ root, planner, output, seed, cuts, route: approach,
      costs: new Map([...buckets].map(([key, row]) => [key, row.faces])), limits, ownerLimit: projection.limit,
      viewNames: ['below-surface', 'desert-mouth', 'return-below-surface'], entranceOpenings: openings });
  }
  assert.equal(JSON.stringify(original.save()), before);
  rows.push(result);
}

await mkdir(output, { recursive: true });
const report = { release, depthPlannerSha256, rows };
await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

function entranceRoute(proposal) {
  const route = [];
  for (const { a, b } of proposal.segments) {
    const distance = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
    for (let index = 0; index <= distance; index++) {
      const t = index / distance;
      const x = Math.round(a.x + (b.x - a.x) * t), z = Math.round(a.z + (b.z - a.z) * t);
      if (route.at(-1)?.x === x && route.at(-1)?.z === z) continue;
      route.push({ x, z, feet: Math.round(a.y + (b.y - a.y) * t) });
    }
  }
  return route;
}
