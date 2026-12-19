import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_OASIS_GENERATOR, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { surveyLostOasis } from '../../src/world-ascension/lost-oasis.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { BLOCK, chunkCoord, meshChunk, worldKey } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Forgotten Sands checkout');
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { surveyDesertDiscoveryTile } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/forgotten-sands-discovery-distribution.mjs')));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const cases = [
  { seed: 10301, tile: [4, 0], origin: [566, 4, 34], probes: 2, turn: 1, arch: [1484, 17, 1643, 262],
    hash: '3b4d9850af38b15a232a84de4d96c2bfa04830d2f051bba7d45bb5af588be238' },
  { seed: -743, tile: [-16, 20], origin: [-2023, 7, 2625], probes: 4, turn: 3, arch: [1732, 19, 1059, 262],
    hash: '7419a079e22f05b235ecdddd108a510f12d13a65c00b7d2edc17a951da369afa' },
];

function scan(world, tile, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'oases', limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes };
}

const sites = cases.map(({ seed, tile, origin, probes, turn, arch, hash }) => {
  const previous = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR));
  const reference = Object.create(previous, {
    get: { value: previous.get.bind(previous) },
    _columnPlan: { value: previous._columnPlan.bind(previous) },
    _oasisNear: { value: previous._oasisNear.bind(previous) },
    desertGroundSourceVersion: { value: 'receiving-world-ascension-v8' },
  });
  const found = scan(reference, tile, 64);
  assert.equal(found.state, 'admitted');
  assert.deepEqual(scan(reference, tile, 1), found);
  const { plan } = found;
  assert.equal(plan.name, 'Lost Oasis');
  assert.equal(found.probes, probes);
  assert.deepEqual(found.walk, { forward: 143, reverse: 143 });
  assert.deepEqual(plan.origin, origin);
  assert.equal(plan.cells.length, 12);
  assert.equal(plan.footings.length, 6);
  assert.equal(plan.water.length, 49);
  assert.equal(sha256(JSON.stringify(plan)), hash);

  const profile = fourRegionProfile(seed, WORLD_ASCENSION_OASIS_GENERATOR);
  const world = new FourRegionWorld(seed, profile);
  const beforeWorld = new Pack2LiveWorld(previous), afterWorld = new Pack2LiveWorld(world);
  const oldSave = previous.save(), natural = world.save();
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(previous.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id, `Seed ${seed} missing waystone cell ${x},${y},${z}`);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const cell of plan.footings) assert.equal(world.get(...cell), previous.get(...cell));
  for (const cell of plan.water) {
    assert.equal(afterWorld.get(...cell), 76);
    assert.deepEqual(afterWorld.getPack2State(...cell), beforeWorld.getPack2State(...cell));
  }
  assert.equal(afterWorld.pack2Snapshot().cells.length, 0);
  const [x, , z] = origin;
  const waterOwners = new Set(plan.water.map(([x, , z]) => `${chunkCoord(x)},${chunkCoord(z)}`));
  let waterBytes = 0;
  for (const key of waterOwners) {
    const owner = key.split(',').map(Number);
    const prior = pack2WaterSectionVertices(beforeWorld, ...owner, 0);
    const current = pack2WaterSectionVertices(afterWorld, ...owner, 0);
    assert.deepEqual(current, prior);
    waterBytes += current.byteLength;
  }
  assert.ok(waterBytes > 0);
  const route = plan.approach.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(afterWorld, route), reverse = traverseRetainedDescent(afterWorld, route.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, 11);
  assert.equal(reverse.reached, 11);

  const [a, b, c, id] = plan.cells[2], marker = worldKey(a, b, c);
  assert.equal(surveyLostOasis(previous, { x, z, turn, reservedAt: (...cell) => worldKey(...cell) === marker }), null);
  const groundOwners = [...new Set(plan.cells.map(([x, , z]) => `${chunkCoord(x)},${chunkCoord(z)}`))];
  const groundMeshes = groundOwners.map(key => {
    const owner = key.split(',').map(Number);
    const original = meshChunk(beforeWorld, ...owner), current = meshChunk(afterWorld, ...owner);
    assert.notEqual(sha256(current), sha256(original));
    return { owner, bytes: current.byteLength, sha256: sha256(current) };
  });
  assert.equal(world.get(...arch.slice(0, 3)), arch[3]);
  assert.equal(world.set(a, b, c, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(a, b, c), BLOCK.AIR);
  assert.deepEqual(reopened.save().edits, [[a, b, c, BLOCK.AIR]]);
  assert.equal(reopened.set(a, b, c, id), true);
  assert.deepEqual(reopened.save(), natural);
  assert.deepEqual(previous.save(), oldSave);
  return { seed, tile, origin, probes, waystoneCells: plan.cells.length, footings: plan.footings.length,
    nativeWaterCells: plan.water.length, unchangedWaterMeshBytes: waterBytes, layoutSha256: hash, forward, reverse,
    restoredVoxel: [a, b, c, id], preservedArch: arch, groundMeshes };
});
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'),
  generator: WORLD_ASCENSION_OASIS_GENERATOR, sites }, null, 2));
