import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_WILDS_OBSERVATORY_GENERATOR as current,
  WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { inspectWildsLandmarkWalk } from '../../src/world-ascension/wilds-landmark-walk.mjs';
import { BLOCK, chunkWindow, meshChunk, raycast } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass the clean, detached Enchanted Wilds source');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { buildWildsMonument } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/enchanted-wilds-monuments.mjs')));
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const seed = 42, profile = fourRegionProfile(seed, current);
const world = new FourRegionWorld(seed, profile), old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
const plan = buildWildsMonument(12, -200, 9, -579, 0), roof = [-200, 21, -579];
const layoutSha256 = digest(plan), initial = world.save(), historical = old.save();
assert.equal(layoutSha256, '20edae45db3c237651cf7ce64e7cbd13dfcdc6381a0f44290a8657aaee5c3dca');
assert.equal(plan.cells.length, 220);

const start = performance.now();
assert.equal(world.get(...roof), BLOCK.CRYSTAL);
const coldLookupMs = Math.round(performance.now() - start);
for (const [x, y, z, id] of plan.cells) {
  assert.equal(world.get(x, y, z), id);
  assert.equal(old.get(x, y, z), BLOCK.AIR);
  assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
  assert.equal(world.environmentCaves.get(x, y, z), undefined);
}
for (const cell of plan.approach) assert.equal(world.get(...cell), BLOCK.AIR);
for (const [x, z] of plan.footprint) assert.equal(world.get(x, plan.origin[1], z), old.get(x, plan.origin[1], z));
const walk = inspectWildsLandmarkWalk({ wildsSource: world, get: world.get.bind(world) }, plan);
assert.equal(walk?.distance, 11);
assert.ok(walk.forward > 0 && walk.reverse > 0);
assert.deepEqual(raycast(world, [-199.5, 24, -578.5], [0, -1, 0], 6)?.hit, roof);

const player = { x: -199.5, feet: 10, z: -581.5 };
const ground = chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 }));
const resident = planHeightStream(world, player, ground);
assert.equal(resident.length, 25);
const roofOwner = physicalRegionAt(...roof).key;
assert.equal(world.surfaceApproachUpperOccupied(roofOwner), true);
assert.equal(old.surfaceApproachUpperOccupied(roofOwner), false);
assert.ok(resident.some(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section) === roofOwner));
const upper = resident.filter(({ section }) => section > 0).map(({ cx, cz, section }) => ({
  owner: runtimeMeshKey(cx, cz, section), bytes: validateUpperSectionGeometry(meshChunk(world, cx, cz, section), new Float32Array()),
})).filter(({ bytes }) => bytes > 0);
assert.ok(upper.length <= UPPER_GPU_OWNERS && upper.reduce((sum, { bytes }) => sum + bytes, 0) <= UPPER_RESIDENT_BYTES);

assert.equal(world.set(...roof, BLOCK.AIR), true);
const reopened = restoreFourRegionWorld(world.save(), profile);
assert.deepEqual(reopened.save().edits, [[...roof, BLOCK.AIR]]);
assert.equal(reopened.get(...roof), BLOCK.AIR);
assert.equal(reopened.set(...roof, BLOCK.CRYSTAL), true);
assert.deepEqual(reopened.save(), initial);
assert.deepEqual(old.save(), historical);
assert.equal(old.get(...roof), BLOCK.AIR);

const canopy = new FourRegionWorld(19777, fourRegionProfile(19777, current));
assert.equal(canopy.get(-44, 42, -587), 410);
const uncommon = new FourRegionWorld(-88, fourRegionProfile(-88, current));
assert.equal(uncommon.get(-137, 7, -757), 408);
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), previous, current,
  seed, origin: plan.origin, layoutSha256, voxels: plan.cells.length, walk, coldLookupMs, resident: resident.length,
  upper, roof, roofOwner, minedAndRestored: true, previousSavePreserved: true,
  retainedWilds: [[19777, -44, 42, -587, 410], [-88, -137, 7, -757, 408]] }, null, 2));
