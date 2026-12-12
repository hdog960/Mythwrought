import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as receivingGenerator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { admitEntranceChamber } from '../../src/living-underworld/entrance-chamber.mjs';
import { surveyUnderworldEntrance } from '../../src/living-underworld/ordinary-surface-entrance.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { baseBlock, collides } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
const sourceHead = '9d8e601384dc8c5e0d225e0f885220b8abd2a475';
assert.ok(source && !extra.length, 'Pass the clean exact Underworld candidate checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = module => import(pathToFileURL(resolve(source, 'src', module)));
const [{ exactQualifiedInterlayer, exactQualifiedSocket }, { actualGallerySectionCosts, auditGalleryEngineWorkingSet, auditSharedSingleEditHaloBound },
  { SOCKET_UNION_PROFILES }, { captureRetainedDeckSource, inspectRetainedDeckCandidate }, { traverseRetainedDescent },
  { BLOCK }, { meshReadOnlySharedBatch }] = await Promise.all([
  load('living-underworld/exact-qualified-socket.mjs'), load('living-underworld/gallery-streaming-working-set.mjs'),
  load('living-underworld/grade-hall-geometry.mjs'), load('living-underworld/retained-deck-combined-candidate.mjs'),
  load('living-underworld/retained-switchback-descent-route.mjs'), load('voxel.mjs'),
  load('living-underworld/shared-native-mesh-snapshot.mjs'),
]);
const extraOwners = [];
for (let cx = -41; cx <= -39; cx++) for (let cz = -136; cz <= -134; cz++) extraOwners.push(`${cx},${cz},-5`);
extraOwners.push('-42,-135,-4', '-42,-135,-5', '-42,-136,-4', '-42,-136,-5', '-42,-134,-5', '-43,-135,-4', '-43,-135,-5');
const socket = exactQualifiedSocket(), interlayer = exactQualifiedInterlayer();
const capture = captureRetainedDeckSource({ extraOwners, socket, interlayer });
const profile = SOCKET_UNION_PROFILES.find(p => p.id === 'socket-union-tapered');
const result = inspectRetainedDeckCandidate({ capture, profile, joinAir: true });
assert.equal(result.joinedReplay.ok, true);
const route = [...interlayer.joined, ...result.joinedReplay.bridge, ...socket.joined];
assert.equal(route.length, 211);
const { original } = capture;
const supports = new Set([...socket.support, ...interlayer.support, ...route.map(({ x, feet, z }) => [x, feet - 1, z].join(','))]);
const exact = new Set([...socket.air, ...interlayer.air].filter(key => original.get(...key.split(',').map(Number)) !== BLOCK.AIR));
assert.ok([...supports].every(key => !exact.has(key)));
const variants = [
  { name: 'gallery clearance around original path', radius: 1, headroom: 3, corners: true },
  { name: 'route and cardinal gallery clearance', radius: 1, headroom: 3, corners: false },
  { name: 'route and low cardinal gallery clearance', radius: 1, headroom: 2, corners: false },
  { name: 'route-center gallery clearance', radius: 0, headroom: 3, corners: false },
  { name: 'two-cell route-center gallery clearance', radius: 0, headroom: 2, corners: false },
];
const sharedHalo = auditSharedSingleEditHaloBound();
function measureNativeStaging(original, view, costs, budget) {
  const { edit, staged } = budget.peakEdit;
  const before = meshReadOnlySharedBatch(view, staged);
  const baseline = meshReadOnlySharedBatch(original, staged);
  const id = view.get(...edit);
  const edited = Object.create(view, {
    get: { value(x, y, z) {
      return x === edit[0] && y === edit[1] && z === edit[2] ? id === BLOCK.AIR ? BLOCK.STONE : BLOCK.AIR : view.get(x, y, z);
    } }
  });
  const after = meshReadOnlySharedBatch(edited, staged);
  assert.ok(before.ok && baseline.ok && after.ok);
  const vertices = mesh => Buffer.from(mesh.vertices.buffer, mesh.vertices.byteOffset, mesh.vertices.byteLength);
  const pendingGrowth = after.meshes.map((mesh, i) => ({
    key: mesh.key,
    faces: mesh.vertices.length / 54,
    stagedGrowth: vertices(mesh).equals(vertices(before.meshes[i])) ? 0
      : Math.max(0, (mesh.vertices.length - baseline.meshes[i].vertices.length) / 54)
  }));
  const byOwner = new Map(costs.map(row => [row.key, row.faces]));
  const resident = budget.peakEdit.faces - staged.reduce((sum, key) => sum + (byOwner.get(key) ?? 0), 0);
  const actualStagingFaces = resident + pendingGrowth.reduce((sum, row) => sum + row.stagedGrowth, 0);
  return { edit, editValue: id, originalReads: baseline.calls, beforeReads: before.calls, editedReads: after.calls,
    sharedHalo: after.theoretical, resident, actualStagingFaces, pendingGrowth };
}

function connectSurface(receiving, cuts) {
  const { seed, base } = receiving;
  const source = {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) ||
      base.shatteredPeaksDiscoveryReserves(x, y, z) || base.naturalUnderworldCutAt(x, y, z)
  };
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const getPack2State = (x, y, z) => receiving.getPack2State(x, y, z);
  let survey, cursor, probes = 0;
  do {
    survey = surveyUnderworldEntrance(seed, -3, -9, { source, sourceId: receivingGenerator, biomeAt,
      controller: { collides, stepPlayer }, getPack2State, limit: 8, cursor });
    cursor = survey.cursor;
    probes += survey.probes;
  } while (cursor);
  const plan = survey.plan;
  assert.ok(plan, 'The native desert entrance did not reproduce');
  const chamber = admitEntranceChamber(seed, plan, source, getPack2State);
  assert.ok(chamber, 'The source-safe upper chamber did not reproduce');
  const hub = plan.route[0], approach = socket.joined[0];
  assert.deepEqual([hub.x, hub.feet, hub.z - approach.z], [approach.x, approach.feet, 3]);

  const cross = [];
  const bridgeCuts = new Set();
  for (let z = hub.z - 1; z >= approach.z; z--) {
    cross.push({ x: hub.x, feet: hub.feet, z });
    const foundation = [hub.x, hub.feet - 1, z];
    assert.notEqual(receiving.get(...foundation), BLOCK.AIR);
    assert.ok(!cuts.has(foundation.join(',')) && !plan.cuts.has(foundation.join(',')));
    for (let dy = 0; dy < 2; dy++) {
      const point = [hub.x, hub.feet + dy, z], key = point.join(',');
      if (receiving.get(...point) === BLOCK.AIR || cuts.has(key) || plan.cuts.has(key)) continue;
      assert.ok(chamber.has(key), 'Connector escaped the approved chamber');
      bridgeCuts.add(key);
    }
  }
  const union = new Set([...cuts, ...plan.cuts, ...bridgeCuts]);
  assert.ok([...supports, ...plan.support].every(key => !union.has(key)));
  const view = Object.create(receiving, {
    get: { value(x, y, z) { return union.has(`${x},${y},${z}`) ? BLOCK.AIR : receiving.get(x, y, z); } }
  });
  const toMiddle = [...plan.route.toReversed(), ...cross,
    ...route.slice(0, route.length - socket.joined.length).toReversed()];
  const down = traverseRetainedDescent(view, toMiddle), up = traverseRetainedDescent(view, toMiddle.toReversed());
  const costs = actualGallerySectionCosts(union, source.naturalAt);
  const middleBudget = auditGalleryEngineWorkingSet(costs);
  // Qualify a direct middle-level connection independently from the upper socket branch.
  const directCuts = new Set([...plan.cuts, ...bridgeCuts, ...[...cuts].filter(key => interlayer.air.has(key))]);
  for (const { x, feet, z } of toMiddle) for (let dy = 0; dy < 3; dy++) {
    const key = [x, feet + dy, z].join(',');
    if (union.has(key)) directCuts.add(key);
  }
  assert.ok([...supports, ...plan.support].every(key => !directCuts.has(key)));
  const direct = Object.create(receiving, {
    get: { value(x, y, z) { return directCuts.has(`${x},${y},${z}`) ? BLOCK.AIR : receiving.get(x, y, z); } }
  });
  const directDown = traverseRetainedDescent(direct, toMiddle);
  const directUp = traverseRetainedDescent(direct, toMiddle.toReversed());
  const directCosts = actualGallerySectionCosts(directCuts, source.naturalAt);
  const directBudget = auditGalleryEngineWorkingSet(directCosts);
  const directProjection = { cuts: directCuts.size, down: directDown, up: directUp,
    residentFaces: directBudget.maxResidentFaces, stagingFaces: directBudget.maxEditStagedFaces,
    nativeEdit: measureNativeStaging(receiving, direct, directCosts, directBudget) };
  return { region: [-3, -9], probes, entrance: plan.route.at(-1), hub, approach, bridgeCuts: bridgeCuts.size,
    entranceCuts: plan.cuts.size, totalCuts: union.size, stations: toMiddle.length, up, down,
    residentFaces: middleBudget.maxResidentFaces, stagingFaces: middleBudget.maxEditStagedFaces,
    nativeEdit: measureNativeStaging(receiving, view, costs, middleBudget), directProjection };
}

const results = variants.map(({ name, radius, headroom, corners }) => {
  const cuts = new Set(exact);
  for (const { x, feet, z } of route) {
    for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
      if (!corners && Math.abs(dx) + Math.abs(dz) > radius) continue;
      for (let dy = 0; dy < headroom; dy++) {
        const point = [x + dx, feet + dy, z + dz], key = point.join(',');
        if (!supports.has(key) && capture.cuts.has(key) && original.get(...point) !== BLOCK.AIR) cuts.add(key);
      }
    }
  }
  const view = Object.create(original, {
    get: { value(x, y, z) { return cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : original.get(x, y, z); } },
    set: { value() { throw Error('This candidate is read-only'); } }
  });
  const up = traverseRetainedDescent(view, route), down = traverseRetainedDescent(view, route.toReversed());
  const costs = actualGallerySectionCosts(cuts, (x, y, z) => original.get(x, y, z));
  const budget = auditGalleryEngineWorkingSet(costs);
  assert.ok([...supports].every(key => !cuts.has(key)));
  let native;
  if (up.ok && down.ok && budget.maxEditStagedFaces <= 3500) {
    const nativeStaging = measureNativeStaging(original, view, costs, budget);

    const receiving = new Pack2LiveWorld(new FourRegionWorld(original.seed, fourRegionProfile(original.seed, receivingGenerator)));
    const matches = key => {
      const point = key.split(',').map(Number);
      return original.get(...point) === receiving.get(...point);
    };
    const changedSupports = [...supports].filter(key => !matches(key)).length;
    const changedCuts = [...cuts].filter(key => !matches(key)).length;
    const protectedCuts = [...cuts].filter(key => {
      const point = key.split(',').map(Number);
      return receiving.base.environmentCaves.get(...point) !== undefined || receiving.base.naturalUnderworldCutAt(...point);
    }).length;
    const fitted = Object.create(receiving, {
      get: { value(x, y, z) { return cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : receiving.get(x, y, z); } }
    });
    const fitUp = traverseRetainedDescent(fitted, route), fitDown = traverseRetainedDescent(fitted, route.toReversed());
    native = { ...nativeStaging, receivingGenerator,
      changedSupports, changedCuts, protectedCuts, fitUp, fitDown,
      surface: connectSurface(receiving, cuts) };
    assert.deepEqual(receiving.save().edits, []);
  }
  return { name, cuts: cuts.size, digest: createHash('sha256').update([...cuts].sort().join('\n')).digest('hex'),
    up, down, ...(native ? { native } : {}), residentFaces: budget.maxResidentFaces, stagingFaces: budget.maxEditStagedFaces,
    residentCuts: budget.maxResidentCuts, stagingCuts: budget.maxEditStagedCuts,
    stagingReads: budget.maxEditGenerationHalo, worstOwnerFaces: budget.maxOwnerFaces,
    meetsNumericLimits: budget.galleryResidentAndSingleEditWithinNumericLimits };
});
assert.deepEqual(original.save().edits, []);
console.log(JSON.stringify({ sourceHead, seed: original.seed, stations: route.length, supports: supports.size, exactCuts: exact.size, sharedHalo, results }, null, 2));
