import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR as previous, WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR as current } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, chunkCoord, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Enchanted Wilds checkout');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { WildsFamilyResearchWorld } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/enchanted-wilds-family-source.mjs')));
const sha = value => createHash('sha256').update(value).digest('hex');
const seed = 19777;
const archive = new WildsFamilyResearchWorld(seed);
const profile = fourRegionProfile(seed, current);
const world = new FourRegionWorld(seed, profile), old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
const naturalSave = world.save(), previousSave = old.save();
const fixtures = [
  ["Starspire", [12, -48], [202, 6, -760], 488, 39, "caefd26369801ced68fd09855d8a014b2f0377dae298e4d8cc47410c207e1fec"],
  ["Moonwillow", [5, -43], [85, 8, -682], 360, 32, "50c38f40b8a0ea68735dc55fc1bc0defb7e949a65800d77cd94d6cd1810cc1d7"],
  ["Ancient Heartwood", [10, -46], [175, 4, -726], 1266, 52, "4e8f89b9f69722c96c937713141ef781e04f430d0d0f8a147dc6458ec4e409d6"],
  ["Amethyst Crown", [4, -48], [76, 6, -747], 295, 39, "3b1812342deb2463b4551f165e315d8eb0bda06b1e133e0b3de27e147e007041"],
  ["Dawnheart", [-6, -48], [-77, 9, -750], 457, 48, "06b39a43056a4e4f179a8c8387746af9bb10ed35462bf0775af6c75b35e26082"],
  ["Lumenspire", [8, -47], [137, 11, -745], 314, 35, "5133f0f6b8c53dfff9e06babad547b291d401ac15708df475617c84a7997d58f"],
  ["Velvet Umbrella", [-8, -44], [-117, 9, -685], 532, 31, "b9456b8e0c9e4f1921e67b1e08e850d31e4a32aaece3bcbce4e1c530349987ec"],
  ["Sporecrown", [-10, -48], [-145, 8, -755], 433, 39, "6efc37d6d224f45725f12eae4c36fb2ab8f9e78e9efd1de20e6f20b7e1787746"],
  ["Ivory Spiral", [-8, -48], [-116, 10, -748], 424, 39, "523784b97abaed33b22907ad665362aec763c898bba92b59b6ea88979f290bde"],
  ["Titanveil", [-3, -38], [-44, 6, -587], 780, 42, "7c778b6ae2608b56ccdb163dabda056d22b405f3cc523711bf6101357ad6dbdb"],
];

const families = fixtures.map(([name, chunk, origin, cells, top, layoutSha256]) => {
  const plan = archive.wildsSource.plans(...chunk).find(entry => entry.family === name && entry.origin.join(',') === origin.join(','));
  assert.ok(plan);
  assert.equal(plan.cells.length, cells);
  assert.equal(Math.max(...plan.cells.map(row => row[1])), top);
  assert.equal(sha(JSON.stringify(plan)), layoutSha256);
  const owners = new Map();
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
    const section = runtimeSectionForY(y);
    if (section > 0) {
      const owner = [chunkCoord(x), chunkCoord(z), section];
      owners.set(runtimeMeshKey(...owner), owner);
    }
  }
  const [ , floor] = origin;
  for (const [x, z] of plan.footprint) assert.equal(world.get(x, floor, z), old.get(x, floor, z));
  for (const key of owners.keys()) {
    assert.equal(world.upperNaturalOccupied(key), true);
    assert.equal(world.surfaceApproachUpperOccupied(key), true);
  }
  let representativeMeshes;
  if (name === 'Ancient Heartwood' || name === 'Titanveil') {
    representativeMeshes = [...owners.values()].map(owner => {
      const vertices = meshChunk(world, ...owner), bytes = validateUpperSectionGeometry(vertices, new Float32Array());
      assert.notEqual(sha(vertices), sha(meshChunk(old, ...owner)));
      return { owner, bytes, sha256: sha(vertices) };
    });
  }
  return { name, origin, cells, top, layoutSha256, upperOwners: [...owners.keys()],
    ...(representativeMeshes ? { representativeMeshes } : {}) };
});

const route = [[-51, 6, -590], [-50, 7, -590], [-49, 7, -590], [-48, 7, -590], [-47, 7, -590]];
const poses = route.map(([x, feet, z]) => ({ x, feet, z }));
const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
assert.equal(forward.reached, route.length);
assert.equal(reverse.reached, route.length);
const trunk = [-44, 8, -587, 402], crown = [-44, 42, -587, 410];
const [x, feet, z] = route.at(-1), eye = [x + .5, feet + 1.55, z + .5];
const trunkPosition = trunk.slice(0, 3), direction = trunkPosition.map((value, i) => value + .5 - eye[i]);
assert.deepEqual(raycast(world, eye, direction, 6)?.hit, trunkPosition);
const [a, b, c, original] = crown;
assert.equal(world.get(a, b, c), original);
assert.equal(world.set(a, b, c, BLOCK.AIR), true);
const restored = restoreFourRegionWorld(world.save(), profile);
assert.deepEqual(restored.save().edits, [[a, b, c, BLOCK.AIR]]);
assert.equal(restored.get(a, b, c), BLOCK.AIR);
assert.equal(restored.set(a, b, c, original), true);
assert.equal(world.set(a, b, c, original), true);
assert.deepEqual(restored.save(), naturalSave);
assert.deepEqual(world.save(), naturalSave);
assert.deepEqual(old.save(), previousSave);

const legacySeed = 179, retained = [19, 11, -374, 410];
for (const generator of [previous, current]) {
  const world = new FourRegionWorld(legacySeed, fourRegionProfile(legacySeed, generator));
  assert.equal(world.get(...retained.slice(0, 3)), retained[3]);
}

console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), generator: current, seed, families,
  titanveilApproach: { route, forward, reverse, trunk, crown }, oldCanopyConflictPreserved: { seed: legacySeed, retained } }, null, 2));
