import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR as previous,
  WORLD_ASCENSION_WILDS_STARFALL_GENERATOR as current } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { inspectWildsLandmarkWalk } from '../../src/world-ascension/wilds-landmark-walk.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass the clean, detached Enchanted Wilds source');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { buildWildsMonument } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/enchanted-wilds-monuments.mjs')));
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const seed = 42, profile = fourRegionProfile(seed, current);
const world = new FourRegionWorld(seed, profile), old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
const initial = world.save(), historical = old.save(), plan = buildWildsMonument(15, 1595, 7, -229, 0);
const layoutSha256 = sha(plan);
assert.equal(layoutSha256, 'f821e2a0ab1dd4bc61f431182a99f86a4e07df715c37d8c45fd4225c1198c68a');
assert.equal(plan.cells.length, 46);
for (const [x, y, z, id] of plan.cells) {
  assert.equal(world.get(x, y, z), id);
  assert.equal(old.get(x, y, z), BLOCK.AIR);
  assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
  assert.equal(world.environmentCaves.get(x, y, z), undefined);
}
for (const cell of plan.approach) assert.equal(world.get(...cell), BLOCK.AIR);
const walk = inspectWildsLandmarkWalk({ wildsSource: world, get: world.get.bind(world) }, plan);
assert.equal(walk?.distance, 11);
assert.ok(walk.forward > 0 && walk.reverse > 0);

const player = { x: 1595.5, feet: 8, z: -231.5 };
const ground = chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 }));
const residents = planHeightStream(world, player, ground);
assert.equal(residents.length, 25);
const ownerKeys = new Set(plan.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
const meshes = residents.filter(({ cx, cz, section }) => ownerKeys.has(runtimeMeshKey(cx, cz, section)))
  .map(({ cx, cz, section }) => {
    const mesh = meshChunk(world, cx, cz, section);
    assert.notEqual(sha(mesh), sha(meshChunk(old, cx, cz, section)));
    return { owner: runtimeMeshKey(cx, cz, section), bytes: mesh.byteLength, sha256: sha(mesh) };
  });
assert.equal(meshes.length, ownerKeys.size);

const [x, y, z, id] = plan.cells[0];
assert.equal(world.set(x, y, z, BLOCK.AIR), true);
const opened = restoreFourRegionWorld(world.save(), profile);
assert.deepEqual(opened.save().edits, [[x, y, z, BLOCK.AIR]]);
assert.equal(opened.get(x, y, z), BLOCK.AIR);
assert.equal(opened.set(x, y, z, id), true);
assert.deepEqual(opened.save(), initial);

const observatory = buildWildsMonument(12, -200, 9, -579, 0);
for (const [x, y, z, material] of observatory.cells) {
  assert.equal(old.get(x, y, z), material);
  assert.equal(world.get(x, y, z), material);
}
for (const cell of observatory.approach) assert.equal(world.get(...cell), BLOCK.AIR);
assert.equal(world.surfaceApproachUpperOccupied('sky:-13,-37,0'), true);
assert.equal(world.get(1633, 15, -201), 410);
assert.deepEqual(old.save(), historical);
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), previous, current,
  seed, origin: plan.origin, layoutSha256, voxels: plan.cells.length, walk, resident: residents.length, meshes,
  minedAndRestored: [x, y, z, id], retainedObservatory: { origin: observatory.origin, cells: observatory.cells.length },
  retainedPriorTree: [1633, 15, -201, 410], historicalSavePreserved: true }, null, 2));
