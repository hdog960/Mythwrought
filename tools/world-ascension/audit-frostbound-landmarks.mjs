import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_GENERATOR, WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,
  WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_WILDS_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, chunkCoord, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, mode, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length && [undefined, '--mounted', '--catalog-v3', '--catalog-v3-ground', '--catalog-v3-mounted'].includes(mode),
  'Pass the clean detached Frostbound checkout and optional --mounted, --catalog-v3, --catalog-v3-ground or --catalog-v3-mounted');
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = name => import(pathToFileURL(resolve(source, 'src/frostbound', name)).href);
const [{ FrostboundSixRegionsCandidate }, { surveyFrostboundLandmarkTile }, { openFrostboundIceFormationWitness }] =
  await Promise.all([load('s4-silverwood-barrens.mjs'), load('s9-landmark-tiles.mjs'), load('s5-glacier-arch.mjs')]);
const mountedV3 = mode === '--catalog-v3-mounted';
const groundDetails = mountedV3 || mode === '--catalog-v3-ground';
const catalogVersion = groundDetails || mode === '--catalog-v3' ? 3 : 2;
const titanSource = catalogVersion === 3 ? await load('s8-sleeping-titan.mjs') : null;
const profiles = catalogVersion === 3 ? [groundDetails ? WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR : WORLD_ASCENSION_FROSTBOUND_GENERATOR] :
  [WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_WILDS_GENERATOR];
const fixtures = catalogVersion === 3 ? [
  { seed: 42, tile: [-3, 5], family: 'Sleeping Titan', origin: [-367, 11, 672], probes: 2799,
    earlierReceiving: { origin: [-368, 11, 676], probes: 2036, turn: 3, conflictingCell: [-365, 12, 675, 273] } },
  { seed: 179, tile: [11, 12], family: 'Frostfire Shrine', origin: [1428, 8, 1634], probes: 129 },
] : [
  { seed: -743, tile: [-2, 4], family: 'Frozen Worldwyrm', origin: [-176, 9, 545], probes: 138 },
  { seed: -743, tile: [1, 5], family: 'Crown of Winter', origin: [149, 9, 658], probes: 1056 },
  { seed: 19777, tile: [-2, 3], family: 'Glacier Bridge', origin: [-145, 10, 438], probes: 108 },
  { seed: 19777, tile: [-3, 7], family: 'Whispering Stones', origin: [-320, 7, 1003], probes: 3842 },
];

function scan(world, tile, limit) {
  let result, cursor, probes = 0;
  const started = performance.now();
  do {
    result = surveyFrostboundLandmarkTile(world, ...tile, { cursor, limit, version: catalogVersion });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes, ms: Math.round(performance.now() - started) };
}

function receivingSource(world) {
  return {
    seed: world.seed, edits: world.edits, generationProfile: world.generationProfile,
    forestSourceVersion: 'world-ascension-receiving', _columnPlan: world._columnPlan.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z)
      ? BLOCK.AIR : world.environmentCaves.get(x, y, z) },
    get: world.get.bind(world), naturalAndLandmarkBlock: world.naturalAndLandmarkBlock.bind(world),
    upperNaturalOccupied: world.upperNaturalOccupied.bind(world), upperNaturalRevision: world.upperNaturalRevision,
    surfaceApproachUpperOccupied: world.surfaceApproachUpperOccupied.bind(world),
  };
}

function qualify(projected, formation) {
  const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(projected, route), reverse = traverseRetainedDescent(projected, route.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const sections = new Map();
  for (const [x, y, z] of formation.cells) {
    const owner = physicalRegionAt(x, y, z);
    if (owner.kind === 'upper') sections.set(owner.key, owner);
  }
  const upperMeshes = [...sections.values()].map(({ cx, cz, section, key }) => ({ key,
    bytes: validateUpperSectionGeometry(meshChunk(projected, cx, cz, section + 1), new Float32Array()),
  }));
  assert.ok(upperMeshes.reduce((total, mesh) => total + mesh.bytes, 0) <= UPPER_STAGE_BYTES);
  const visibility = [route[0], route.at(-1)].map(({ x, feet, z }) => {
    const ground = chunkWindow(x, z, 2).map(chunk => ({ ...chunk, section: 0 }));
    const owners = planHeightStream(projected, { x: x + .5, feet, z: z + .5 }, ground);
    assert.equal(owners.length, 25);
    const occupiedUpper = owners.filter(owner => owner.section > 0 && owner.occupied).length;
    assert.ok(occupiedUpper <= UPPER_GPU_OWNERS);
    return { owners: owners.length, occupiedUpper };
  });
  if (sections.size) assert.ok(visibility.some(view => view.occupiedUpper > 0));
  return { forward, reverse, upperMeshes, visibility };
}

function project(world, formation) {
  for (const [x, y, z] of formation.cells) {
    assert.equal(world.get(x, y, z), BLOCK.AIR);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  const projected = openFrostboundIceFormationWitness(world, formation);
  const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z))
    .filter(owner => owner.kind === 'upper').map(owner => owner.key));
  Object.defineProperty(projected, 'surfaceApproachUpperOccupied', {
    value: key => owners.has(key) || world.surfaceApproachUpperOccupied(key),
  });
  return projected;
}

function qualifyMount(seed, formation) {
  const profile = fourRegionProfile(seed, mountedV3 ? WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR : WORLD_ASCENSION_FROSTBOUND_GENERATOR);
  const world = new FourRegionWorld(seed, profile);
  const previous = new FourRegionWorld(seed, fourRegionProfile(seed,
    mountedV3 ? WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR : WORLD_ASCENSION_WILDS_GENERATOR));
  const [x, y, z, id] = formation.cells[0];
  const cx = chunkCoord(x), cz = chunkCoord(z);
  function measure(chunkWorld) {
    const started = performance.now();
    const mesh = meshChunk(chunkWorld, cx, cz);
    return { ms: Math.round(performance.now() - started), bytes: mesh.byteLength };
  }
  const oldMesh = measure(previous), currentMesh = measure(world);
  const groundMesh = mountedV3 ? { v6: oldMesh, v7: currentMesh } : { v4: oldMesh, v5: currentMesh };
  const before = world.save(), prior = previous.save();
  for (const [x, y, z, id] of formation.cells) {
    assert.equal(previous.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
  }
  const native = qualify(world, formation);
  assert.deepEqual(previous.save(), prior);
  assert.deepEqual(world.save(), before);
  assert.equal(world.set(x, y, z, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(x, y, z), BLOCK.AIR);
  assert.deepEqual(reopened.save().edits, [[x, y, z, BLOCK.AIR]]);
  assert.equal(reopened.set(x, y, z, id), true);
  assert.deepEqual(reopened.save(), before);
  return { generator: profile.generator, groundMesh, native, removedAndRestored: [x, y, z, id] };
}

const cases = fixtures.map(({ seed, tile, family, origin, probes, earlierReceiving }) => {
  const inheritedWorld = new FrostboundSixRegionsCandidate(seed);
  const inherited = scan(inheritedWorld, tile, 64);
  assert.equal(inherited.state, 'admitted');
  assert.equal(inherited.family, family);
  assert.equal(inherited.probes, probes);
  assert.deepEqual(inherited.formation.origin, origin);
  const receiving = profiles.map((generator, index) => {
    const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
    const before = world.save();
    const baseline = receivingSource(world);
    const result = scan(baseline, tile, index ? 64 : 17);
    assert.equal(result.state, 'admitted');
    assert.equal(result.family, family);
    let exact = result.formation, selection;
    if (earlierReceiving && !groundDetails) {
      const { surveySleepingTitan } = titanSource;
      const [x, , z] = origin, [earlyX, , earlyZ] = earlierReceiving.origin;
      assert.equal(result.probes, earlierReceiving.probes);
      assert.deepEqual(result.formation.origin, earlierReceiving.origin);
      assert.equal(surveySleepingTitan(inheritedWorld, { x: earlyX, z: earlyZ, turn: earlierReceiving.turn }), null);
      const [a, y, b, material] = earlierReceiving.conflictingCell;
      assert.equal(inheritedWorld.get(a, y, b), material);
      assert.equal(baseline.get(a, y, b), BLOCK.AIR);
      exact = [0, 1, 2, 3].map(turn => surveySleepingTitan(baseline, { x, z, turn }))
        .find(candidate => JSON.stringify(candidate) === JSON.stringify(inherited.formation));
      assert.ok(exact, 'Inherited Sleeping Titan geometry at its original origin');
      selection = { ...earlierReceiving, inheritedMaterial: material, receivingMaterial: BLOCK.AIR,
        native: qualify(project(baseline, result.formation), result.formation) };
    } else {
      assert.equal(result.probes, probes);
      assert.deepEqual(result.formation, inherited.formation);
      assert.deepEqual(result.walk, inherited.walk);
    }
    const native = index || catalogVersion === 3 ? qualify(project(baseline, exact), exact) : undefined;
    assert.deepEqual(world.save(), before);
    let restoredDetail;
    if (groundDetails && earlierReceiving) {
      const [x, y, z, id] = earlierReceiving.conflictingCell;
      assert.equal(world.get(x, y, z), id);
      const historical = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_FROSTBOUND_GENERATOR));
      assert.equal(historical.get(x, y, z), BLOCK.AIR);
      assert.ok(world.set(x, y, z, BLOCK.AIR));
      const reopened = restoreFourRegionWorld(world.save(), world.generationProfile);
      assert.deepEqual(reopened.save().edits, [[x, y, z, BLOCK.AIR]]);
      assert.equal(reopened.get(x, y, z), BLOCK.AIR);
      assert.ok(reopened.set(x, y, z, id));
      assert.deepEqual(reopened.save(), before);
      restoredDetail = earlierReceiving.conflictingCell;
    }
    return { generator, scanMs: result.ms, native, ...(selection ? { earlierReceivingSelection: selection } : {}),
      ...(restoredDetail ? { restoredDetail, editReopened: true, historicalCellPreserved: true } : {}) };
  });
  const formation = inherited.formation;
  return { seed, tile, family, origin, probes, cells: formation.cells.length, route: formation.route.length,
    layoutSha256: createHash('sha256').update(JSON.stringify(formation)).digest('hex'), inheritedWalk: inherited.walk,
    ...(mode === '--mounted' || mountedV3 ? { mounted: qualifyMount(seed, formation) } : { receiving }) };
});
let historicalLandmarks;
if (mountedV3) {
  const old = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-03/frostbound-landmark-mount.json', import.meta.url), 'utf8'));
  historicalLandmarks = old.cases.map(({ seed, family, mounted }) => {
    const [x, y, z, id] = mounted.removedAndRestored;
    const world = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR));
    assert.equal(world.get(x, y, z), id);
    return { seed, family, retainedCell: [x, y, z, id] };
  });
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), catalogVersion,
  nativeSavesPreserved: true, cases, ...(historicalLandmarks ? { historicalLandmarks } : {}) }, null, 2));
