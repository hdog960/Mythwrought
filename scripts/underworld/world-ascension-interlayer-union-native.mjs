import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { editAffectedChunks } from '../../src/chunks.mjs';
import { depthMeshKey, verticalEditSections } from '../../src/depth.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { exactQualifiedInterlayer, exactQualifiedSocket } from '../../src/living-underworld/exact-qualified-socket.mjs';
import { auditGalleryEngineWorkingSet, engineWantedSections } from '../../src/living-underworld/gallery-streaming-working-set.mjs';
import { EXACT_STAIR_HALL_PROFILE } from '../../src/living-underworld/grade-hall-geometry.mjs';
import { GALLERY_CONSTRUCTION_LIMITS as limits } from '../../src/living-underworld/physical-gallery-construction.mjs';
import { captureRetainedDeckSource, inspectRetainedDeckCandidate } from '../../src/living-underworld/retained-deck-combined-candidate.mjs';
import { meshReadOnlySharedBatch } from '../../src/living-underworld/shared-native-mesh-snapshot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { auditCandidateDepthFaces, depthPlannerSha256, openCandidateDepthProjection, physicsSourceRevision } from './ascension-depth-projection.mjs';

const strictResidency = process.argv.includes('--strict-cave-residency');
const detachedWebGL = process.argv.includes('--with-webgl2');
const fullReleasedWalk = process.argv.includes('--with-released-full-route-webgl2');
const releasedWalk = fullReleasedWalk || process.argv.includes('--with-released-route-webgl2');
const releasedWesternWalk = process.argv.includes('--with-released-western-route-webgl2');
assert.ok(!(releasedWalk || releasedWesternWalk) || strictResidency, 'Use --strict-cave-residency for the released WebGL2 walk');

const extraOwners = [];
for (let cx = -41; cx <= -39; cx++) {
  for (let cz = -136; cz <= -134; cz++) extraOwners.push(`${cx},${cz},-5`);
}
extraOwners.push('-42,-135,-4', '-42,-135,-5', '-42,-136,-4', '-42,-136,-5', '-42,-134,-5', '-43,-135,-4', '-43,-135,-5');

const socket = exactQualifiedSocket();
const interlayer = exactQualifiedInterlayer();
const capture = captureRetainedDeckSource({ extraOwners, socket, interlayer });
assert.equal(capture.owners.length, 58);
assert.equal(capture.cuts.size, 18390);
assert.equal(capture.socketConflicts.addedCuts, 693);
assert.deepEqual(capture.interlayerSource, { checkedSupport: 277, checkedAir: 831, addedCuts: 813 });

let projection;
const profile = EXACT_STAIR_HALL_PROFILE;
assert.throws(() => inspectRetainedDeckCandidate({ capture: { ...capture, interlayer: null }, profile }), /HALL_REQUIRES_BOTH_STAIRWAYS/);
const result = inspectRetainedDeckCandidate({ capture, profile, joinAir: true, inspectProjection: value => { projection = value; } });
const geometry = result.rows.map(row => {
  const [cx, cz, section] = row.key.split(',').map(Number);
  return { key: row.key, cx, cz, section, cuts: row.combinedCuts, faces: row.combinedGrowth };
});
const workingSet = auditGalleryEngineWorkingSet(geometry);
const owners = new Map(result.rows.map(row => [row.key, row]));
const { staged: keys, edit } = workingSet.peakEdit;
assert.ok(keys.every(key => owners.has(key)), 'Peak edit must be inside the captured owner union');
const originalByCell = new Map();
const view = Object.create(projection.original, {
  get: { value(x, y, z) {
    const key = `${x},${y},${z}`;
    if (capture.cuts.has(key) || projection.future.has(key)) return BLOCK.AIR;
    if (!originalByCell.has(key)) {
      assert.ok(originalByCell.size < limits.originalNaturalReads, 'Combined original read budget exceeded');
      originalByCell.set(key, projection.original.get(x, y, z));
    }
    return originalByCell.get(key);
  } },
  set: { value() { throw Error('READ_ONLY_NATIVE_PROJECTION'); } },
});
const batch = meshReadOnlySharedBatch(view, keys);
const meshes = batch.meshes.map(({ key, vertices }) => ({
  key, bytes: vertices.byteLength, vertices: vertices.length / 9,
  expectedVertices: owners.get(key).combinedFaces * 6,
  digest: createHash('sha256').update(Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength)).digest('hex'),
}));
const nativeBatch = {
  ok: batch.ok && meshes.every(mesh => mesh.vertices === mesh.expectedVertices),
  reason: batch.reason ?? null, sharedHalo: batch.theoretical, projectionReads: batch.calls,
  directOriginalCalls: originalByCell.size, cacheHits: batch.hits, meshes,
};
assert.equal(nativeBatch.ok, true);

// A disposable edit overlay measures byte-identical owner retention. Old
// resident faces are still charged when a changed owner needs a staging copy.
const [editX, editY, editZ] = edit;
const originalValue = view.get(editX, editY, editZ);
assert.equal(originalValue, BLOCK.DEEPSTONE, 'Measured mining fixture changed');
const edited = Object.create(view, { get: { value(x, y, z) {
  return x === editX && y === editY && z === editZ ? BLOCK.AIR : view.get(x, y, z);
} } });
const editedBatch = meshReadOnlySharedBatch(edited, keys);
assert.equal(editedBatch.ok, true);
const buffer = vertices => Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength);
const floatsPerFace = 6 * 9;
function changedFaces(before, after) {
  const faceBytes = floatsPerFace * Float32Array.BYTES_PER_ELEMENT;
  const oldBytes = buffer(before), newBytes = buffer(after);
  assert.equal(oldBytes.length % faceBytes, 0);
  assert.equal(newBytes.length % faceBytes, 0);
  const counts = new Map();
  for (const [bytes, delta] of [[oldBytes, -1], [newBytes, 1]]) {
    for (let offset = 0; offset < bytes.length; offset += faceBytes) {
      const record = bytes.toString('base64', offset, offset + faceBytes);
      counts.set(record, (counts.get(record) ?? 0) + delta);
    }
  }
  let removed = 0, added = 0;
  for (const count of counts.values()) {
    removed += Math.max(0, -count);
    added += Math.max(0, count);
  }
  return { removed, added };
}
const editedOwners = editedBatch.meshes.map(({ key, vertices }, index) => {
  const previous = batch.meshes[index];
  assert.equal(previous.key, key);
  const unchanged = buffer(previous.vertices).equals(buffer(vertices));
  const editedFaces = vertices.length / floatsPerFace;
  return { key, unchanged, oldFaces: previous.vertices.length / floatsPerFace, editedFaces,
    changedFaces: changedFaces(previous.vertices, vertices),
    stagedGrowth: unchanged ? 0 : Math.max(0, editedFaces - owners.get(key).oldFaces) };
});
const residentFaces = workingSet.peakEdit.faces - keys.reduce((total, key) => total + owners.get(key).combinedGrowth, 0);
const editReuse = {
  edit, directOriginalCalls: originalByCell.size, owners: editedOwners,
  residentPlusChangedStaging: residentFaces + editedOwners.reduce((total, owner) => total + owner.stagedGrowth, 0),
};
// Measure only the old and new records of this full-cube edit. A renderer
// that patches slots must separately prove buffer capacity and atomicity.
const changedFaceTotal = editedOwners.reduce((total, { changedFaces: { removed, added } }) => total + removed + added, 0);
assert.equal(changedFaceTotal, 6, 'Single deepstone mine should change the six incident face records');
const faceDelta = { changedFaceTotal, residentPlusChangedRecords: residentFaces + changedFaceTotal };
const residentBudgetPassed = workingSet.maxResidentFaces <= limits.faceGrowth &&
  workingSet.maxResidentCuts <= limits.ownedCarves && workingSet.maxOwnerFaces <= limits.perChunkFaceGrowth;
const budgetPassed = residentBudgetPassed && result.peakCost.withinLimits && result.selectedCost.withinLimits &&
  workingSet.maxEditStagedFaces <= limits.faceGrowth && workingSet.maxEditStagedCuts <= limits.ownedCarves &&
  workingSet.maxFullReplacementFaces <= limits.faceGrowth && nativeBatch.ok;

const output = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'world-ascension-interlayer-union');
await mkdir(output, { recursive: true });
const report = { ...result, workingSet, nativeBatch, editReuse, faceDelta, residentBudgetPassed, budgetPassed };
if (strictResidency) {
  const release = process.env.UNIFIED_GAME_SOURCE, master = process.env.ASCENSION_SOURCE;
  assert.ok(release && master, 'Set UNIFIED_GAME_SOURCE and ASCENSION_SOURCE to the pinned checkouts');
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: release, encoding: 'utf8' }).trim(), physicsSourceRevision);
  const planner = await readFile(resolve(master, 'scripts/world-ascension/composition-depth-residency.mjs'), 'utf8');
  const depthProjection = await openCandidateDepthProjection(release, planner);
  report.cappedDepthResidency = { plannerSha256: depthPlannerSha256, release: physicsSourceRevision,
    ...auditCandidateDepthFaces(geometry, depthProjection, limits) };
  report.releasedRoutes = await verifyReleasedRoutes(release);
  if (releasedWalk || releasedWesternWalk) {
    const { walkReleasedInterlayer } = await import('./world-ascension-interlayer-walk-webgl2.mjs');
    const browser = { root: release, planner, limits,
      seed: projection.original.seed, cuts: new Set([...capture.cuts, ...projection.future]),
      costs: new Map(geometry.map(({ key, faces }) => [key, faces])), ownerLimit: depthProjection.limit };
    if (releasedWalk) {
      const route = fullReleasedWalk ? projection.joinedRoute : projection.joinedRoute.slice(38, 107);
      assert.equal(route.length, fullReleasedWalk ? 211 : 69);
      report.releasedRouteWebGL2 = await walkReleasedInterlayer({ ...browser, output, route });
    }
    if (releasedWesternWalk) {
      const route = projection.routePaths.get('phase48 52-station endpoint');
      assert.equal(route.length, 52);
      report.releasedWesternRouteWebGL2 = await walkReleasedInterlayer({ ...browser, route,
        output: resolve(output, 'western-approach'), viewNames: ['western-entrance', 'western-endpoint', 'western-return'] });
    }
  }
}
const nearbyGpuEdits = [];
if (process.argv.includes('--near-peak-edit-sweep')) {
  report.nearPeakEdits = measureNearbyEdits(detachedWebGL ? (point, batch) => {
    nearbyGpuEdits.push([`sweep-mine:${point.join(',')}`, batch], [`sweep-restore:${point.join(',')}`, { ok: true, meshes: [] }]);
  } : undefined);
}
if (process.argv.includes('--with-geology-native')) {
  const { qualifyGalleryWallGeology } = await import('./world-ascension-gallery-geology-native.mjs');
  report.geology = qualifyGalleryWallGeology({ capture, projection, owners });
}
const withSceneryWebGL = process.argv.includes('--with-scenery-webgl2');
if (withSceneryWebGL || process.argv.includes('--with-scenery-native')) {
  const { qualifyRetainedGalleryScenery } = await import('./world-ascension-gallery-scenery-native.mjs');
  const witnesses = [];
  report.scenery = qualifyRetainedGalleryScenery({ projection, capture,
    onWitness: withSceneryWebGL ? witness => witnesses.push(witness) : undefined });
  if (withSceneryWebGL) {
    const { renderGalleryScenery } = await import('./world-ascension-gallery-scenery-webgl2.mjs');
    const sceneryView = Object.create(projection.original, { get: { value(x, y, z) {
      const key = [x, y, z].join(',');
      return capture.cuts.has(key) || projection.future.has(key) ? BLOCK.AIR : projection.original.get(x, y, z);
    } } });
    report.scenery.webgl2 = await renderGalleryScenery({ view: sceneryView, witnesses, output });
  }
}
if (process.argv.includes('--with-unified-webgl2')) {
  const { compareUnifiedCaveEdit } = await import('./world-ascension-unified-edit-webgl2.mjs');
  report.unifiedEdit = await compareUnifiedCaveEdit({ projection, workingSet, meshes: editedBatch.meshes, faceLimit: limits.faceGrowth });
  assert.equal(report.unifiedEdit.residentFaces, residentFaces);
  assert.equal(report.unifiedEdit.meetsGalleryFaceLimit, false);
}
if (detachedWebGL) {
  const adjacentY = editY + 1;
  assert.equal(view.get(editX, adjacentY, editZ), BLOCK.DEEPSTONE);
  const wanted = new Set(workingSet.peak.wanted);
  const adjacentOwners = verticalEditSections(adjacentY).flatMap(section => editAffectedChunks(editX, editZ)
    .map(({ cx, cz }) => depthMeshKey(cx, cz, section))).filter(key => wanted.has(key));
  assert.deepEqual(new Set(adjacentOwners), new Set(keys));
  const replaceAdjacent = id => Object.create(edited, { get: { value(x, y, z) {
    return x === editX && y === adjacentY && z === editZ ? id : edited.get(x, y, z);
  } } });
  const [otherX, otherY, otherZ] = [-655, -30, -2170];
  assert.equal(projection.projectedAt(otherX, otherY, otherZ), BLOCK.STONE);
  assert.equal(capture.floors.has([otherX, otherY, otherZ].join(',')), false);
  const otherKeys = verticalEditSections(otherY).flatMap(section => editAffectedChunks(otherX, otherZ)
    .map(({ cx, cz }) => depthMeshKey(cx, cz, section))).filter(key => wanted.has(key));
  assert.deepEqual(otherKeys, ['-41,-136,-2']);
  assert.ok(!keys.includes(otherKeys[0]));
  const otherView = Object.create(projection.view, { get: { value(x, y, z) {
    return x === otherX && y === otherY && z === otherZ ? BLOCK.AIR : projection.projectedAt(x, y, z);
  } } });
  const otherMined = meshReadOnlySharedBatch(otherView, otherKeys);
  const otherRestored = meshReadOnlySharedBatch(projection.view, otherKeys);
  const bothMined = meshReadOnlySharedBatch(replaceAdjacent(BLOCK.AIR), keys);
  assert.ok(bothMined.ok && otherMined.ok && otherRestored.ok);
  const nativeSequence = [
    ['mine', editedBatch],
    ['mine-adjacent', bothMined],
    ['refuse-third-mine', { ok: true, meshes: [...bothMined.meshes, ...otherMined.meshes] }, 'Shared slots refused'],
    ['place-stone', meshReadOnlySharedBatch(replaceAdjacent(BLOCK.STONE), keys)],
    ['restore-original', batch],
    ['mine-other-owner', otherMined],
    ['restore-other-owner', otherRestored],
    ...nearbyGpuEdits,
  ];
  const edits = nativeSequence.map(([label, stage, refusal]) => {
    assert.equal(stage.ok, true, label);
    return { label, meshes: stage.meshes, refusal };
  });
  const { qualifyEditTransaction } = await import('./world-ascension-edit-transaction-webgl2.mjs');
  const { cx, cz, active, shaft } = workingSet.peak;
  const lateralWanted = engineWantedSections(cx, cz - 1, active, shaft);
  const outsideCapture = lateralWanted.filter(key => !owners.has(key));
  assert.equal(outsideCapture.length, 3);
  let externalReads = 0;
  const lateralView = Object.create(projection.original, { get: { value(x, y, z) {
    if (capture.halo.has([x, y, z].join(','))) return projection.projectedAt(x, y, z);
    // New halo cells are original world reads only. The carve scope stays fixed.
    externalReads++;
    return projection.original.get(x, y, z);
  } } });
  const lateralBatch = meshReadOnlySharedBatch(lateralView, outsideCapture);
  assert.equal(lateralBatch.ok, true);
  assert.ok(externalReads <= lateralBatch.calls && lateralBatch.calls <= limits.originalNaturalReads);
  const lateral = { wanted: lateralWanted, meshes: new Map(lateralBatch.meshes.map(row => [row.key, row.vertices])) };
  report.gpuEdit = await qualifyEditTransaction({ projection, workingSet, owners, edits, lateral, faceLimit: limits.faceGrowth });
  report.gpuEdit.lateralSource = { outsideCapture, calls: lateralBatch.calls, sharedHalo: lateralBatch.theoretical, externalReads };
  assert.equal(report.gpuEdit.residentFaces, residentFaces);
  assert.equal(report.gpuEdit.steps[0].uploads, faceDelta.changedFaceTotal);
  assert.ok(report.gpuEdit.peakStagedFaces <= limits.faceGrowth);
  assert.ok(report.gpuEdit.steps.find(step => step.label === 'mine-other-owner').uploads > 0);
  if (report.nearPeakEdits) {
    const sweep = report.gpuEdit.steps.slice(-nearbyGpuEdits.length);
    assert.equal(sweep.length, report.nearPeakEdits.observations.length * 2);
    for (const [index, { nextResident, added, removed }] of report.nearPeakEdits.observations.entries()) {
      assert.equal(sweep[index * 2].liveFaces, nextResident);
      assert.equal(sweep[index * 2].uploads, added);
      assert.equal(sweep[index * 2 + 1].liveFaces, residentFaces);
      assert.equal(sweep[index * 2 + 1].uploads, removed);
    }
    report.nearPeakEdits.gpu = { stages: sweep.length, maximumStagedFaces: Math.max(...sweep.map(row => row.stagedFaces)),
      finalResidentFaces: sweep.at(-1).liveFaces, fullNativeFaceParity: report.gpuEdit.fullNativeFaceParity };
  }
  report.gpuEdit.otherEdit = { at: [otherX, otherY, otherZ], keys: otherKeys, sourceReads: otherMined.calls };
  report.gpuEdit.directOriginalCalls = originalByCell.size;
}
await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  socket: result.socketReplay, interlayer: result.interlayerReplay, joined: result.joinedReplay,
  lowerRoutes: result.lowerRoutes.map(({ label, ok }) => ({ label, ok })), westPatch: result.westPatch,
  airComponents: result.airConnectivity.revisedComponents, lostBoundaryPatches: result.seams.lostPatches,
  stagedFaces: workingSet.maxEditStagedFaces, maxOwnerFaces: workingSet.maxOwnerFaces,
  residentFaces: workingSet.maxResidentFaces, residentBudgetPassed,
  nativeBatch, editReuse, faceDelta, nearPeakEdits: report.nearPeakEdits, geology: report.geology, scenery: report.scenery,
  unifiedEdit: report.unifiedEdit, gpuEdit: report.gpuEdit,
  budgetPassed, constructionAdmission: result.constructionAdmission,
}, null, 2));

assert.equal(result.socketReplay.ok, true);
assert.equal(result.interlayerReplay.ok, true);
assert.equal(result.joinedReplay?.ok, true);
assert.equal(result.joinedReplay.stations, 211);
assert.equal(result.walking.routes.find(({ label }) => label === 'middle hub')?.ok, true);
const westernApproach = result.walking.routes.find(({ label }) => label === 'phase48 52-station endpoint');
assert.equal(westernApproach?.ok, true);
assert.equal(westernApproach.stations, 52);
assert.equal(result.lowerRoutes.filter(({ ok }) => ok).length, 3);
assert.equal(result.airConnectivity.revisedComponents, 1);
assert.equal(result.seams.lostPatches, 0);
assert.ok(result.westPatch.actualOpenPairs > 0);
assert.equal(result.sourceSaveUnchanged, true);
assert.equal(result.floorReadback, true);
assert.equal(residentBudgetPassed, true);
assert.equal(result.constructionAdmission, false);
assert.equal(JSON.stringify(capture.original.save()), capture.p.initial);

async function verifyReleasedRoutes(root) {
  const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
  const [P, { VEILREACH_GENERATOR }, { collides }, { stepPlayer }, { Pack2LiveWorld }] = await Promise.all([
    'manual-biomes/profile-world.mjs', 'environment-ground.mjs', 'voxel.mjs', 'physics.mjs', 'pack2-world.mjs'
  ].map(load));
  const seed = projection.original.seed;
  const original = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
  const originalSave = JSON.stringify(original.save());
  for (const [key, id] of capture.halo) assert.equal(original.get(...key.split(',').map(Number)), id, key);
  const get = (x, y, z) => projection.projectedAt(x, y, z);
  const fixture = Object.create(original, {
    get: { value: get }, naturalAndLandmarkBlock: { value: get }
  });
  const current = new Pack2LiveWorld(fixture);
  const scoped = [
    ['joined stairs and hall', projection.joinedRoute, 211],
    ['western approach', projection.routePaths.get('phase48 52-station endpoint'), 52]
  ];
  const routes = scoped.map(([name, route, stations]) => {
    assert.equal(route.length, stations);
    const controller = { collides, stepPlayer };
    const forward = traverseRetainedDescent(current, route, controller);
    const reverse = traverseRetainedDescent(current, route.toReversed(), controller);
    assert.ok(forward.ok && reverse.ok, name + ' ' + JSON.stringify({ forward, reverse }));
    return { name, stations, forwardFrames: forward.frames, reverseFrames: reverse.frames };
  });
  assert.equal(JSON.stringify(original.save()), originalSave);
  return { seed, sourceCells: capture.halo.size, routes, releaseSaveByteExact: true };
}

function measureNearbyEdits(onMine) {
  const wanted = new Set(workingSet.peak.wanted), prior = new Map(), observations = [];
  const skip = { protected: 0, outsideOwnerScope: 0, unsupportedMaterial: 0 };
  for (let x = editX - 1; x <= editX + 1; x++) {
    for (let y = editY - 1; y <= editY + 1; y++) {
      for (let z = editZ - 1; z <= editZ + 1; z++) {
        const point = [x, y, z], key = point.join(',');
        if (capture.floors.has(key) || projection.original.environmentCaves.get(...point) !== undefined) {
          skip.protected++;
          continue;
        }
        if (!capture.halo.has(key)) {
          skip.outsideOwnerScope++;
          continue;
        }
        const id = projection.projectedAt(...point);
        if (![BLOCK.DEEPSTONE, BLOCK.STONE].includes(id)) {
          skip.unsupportedMaterial++;
          continue;
        }
        const stagingKeys = verticalEditSections(y).flatMap(section => editAffectedChunks(x, z)
          .map(({ cx, cz }) => depthMeshKey(cx, cz, section))).filter(key => wanted.has(key)).sort();
        if (!stagingKeys.length || !stagingKeys.every(key => owners.has(key))) {
          skip.outsideOwnerScope++;
          continue;
        }
        const cacheKey = stagingKeys.join(';');
        if (!prior.has(cacheKey)) prior.set(cacheKey, meshReadOnlySharedBatch(projection.view, stagingKeys));
        const before = prior.get(cacheKey);
        const changed = Object.create(projection.view, {
          get: { value(a, b, c) { return a === x && b === y && c === z ? BLOCK.AIR : projection.projectedAt(a, b, c); } },
        });
        const after = meshReadOnlySharedBatch(changed, stagingKeys);
        assert.ok(before.ok && after.ok, JSON.stringify({ point, before: before.reason, after: after.reason }));
        const delta = { removed: 0, added: 0 };
        for (const [index, mesh] of after.meshes.entries()) {
          assert.equal(mesh.key, before.meshes[index].key);
          const records = changedFaces(before.meshes[index].vertices, mesh.vertices);
          delta.removed += records.removed;
          delta.added += records.added;
        }
        const nextResident = residentFaces + delta.added - delta.removed;
        observations.push({ point, material: id, owners: stagingKeys, ...delta, nextResident,
          recordStaging: residentFaces + delta.added + delta.removed, sourceReads: after.calls });
        onMine?.(point, after);
      }
    }
  }
  assert.equal(observations.length + Object.values(skip).reduce((sum, count) => sum + count, 0), 27);
  assert.ok(observations.some(row => row.owners.length === 6));
  assert.ok(observations.some(row => row.point.join() === edit.join() &&
    row.added + row.removed === faceDelta.changedFaceTotal));
  const peak = observations.reduce((best, row) => row.recordStaging > best.recordStaging ? row : best);
  return { origin: edit, residentFaces, maxSourceReads: Math.max(...observations.map(row => row.sourceReads)), peak,
    fitsFaceLimit: peak.recordStaging <= limits.faceGrowth, skip, observations };
}
