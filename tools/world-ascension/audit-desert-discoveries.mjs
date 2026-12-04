import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR, WORLD_ASCENSION_OASIS_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { surveyDesertDiscovery } from '../../src/world-ascension/desert-discoveries.mjs';
import { BLOCK, chunkCoord, meshChunk, worldKey } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Forgotten Sands checkout');
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { surveyDesertDiscoveryTile } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/forgotten-sands-discovery-distribution.mjs')));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const seed = 42;
const fixtures = [
  { tile: [4, -2], name: 'Exposed Fossil', origin: [544, 5, -188], probes: 2, cells: 8,
    hash: 'd1791d8cbc4180afcb3ec7bd9bba3734b511c18456e7b947104b617bfd680070' },
  { tile: [5, 0], name: 'Buried Fragment', origin: [685, 8, 61], probes: 3, cells: 10,
    hash: '88760e035a50eb4085d8681fa2b80452915619e7beb2bdb57d3a7524bd59287d' },
];

function scan(world, tile, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'terrain', limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes };
}

const previous = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_OASIS_GENERATOR));
const profile = fourRegionProfile(seed, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR);
const world = new FourRegionWorld(seed, profile);
const reference = Object.create(previous, {
  get: { value: previous.get.bind(previous) },
  _columnPlan: { value: previous._columnPlan.bind(previous) },
  _oasisNear: { value: previous._oasisNear.bind(previous) },
  desertGroundSourceVersion: { value: 'receiving-world-ascension-v9' },
});
const previousSave = previous.save(), naturalSave = world.save();
const sites = fixtures.map(({ tile, name, origin, probes, cells, hash }) => {
  const found = scan(reference, tile, 64);
  assert.deepEqual(scan(reference, tile, 1), found);
  const { plan } = found;
  assert.equal(found.state, 'admitted');
  assert.equal(found.probes, probes);
  assert.deepEqual(found.walk, { forward: 87, reverse: 87 });
  assert.equal(plan.name, name);
  assert.deepEqual(plan.origin, origin);
  assert.equal(plan.cells.length, cells);
  assert.equal(sha256(JSON.stringify(plan)), hash);
  for (const [x, y, z, id] of plan.cells) {
    assert.notEqual(previous.get(x, y, z), id);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const at of plan.footings) assert.equal(world.get(...at), previous.get(...at));
  for (const [x, y, z] of plan.approach) for (let dy = -1; dy <= 2; dy++)
    assert.equal(world.get(x, y + dy, z), previous.get(x, y + dy, z));
  const route = plan.approach.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, 7);
  assert.equal(reverse.reached, 7);
  const [x, , z] = plan.origin, footing = worldKey(...plan.footings[0]);
  assert.equal(surveyDesertDiscovery(previous, { x, z, axis: plan.axis, family: plan.family,
    reservedAt: (...point) => worldKey(...point) === footing }), null);
  const groundOwners = [...new Set(plan.cells.map(([x, , z]) => `${chunkCoord(x)},${chunkCoord(z)}`))];
  const meshes = groundOwners.map(key => {
    const owner = key.split(',').map(Number), original = meshChunk(previous, ...owner), current = meshChunk(world, ...owner);
    assert.notEqual(sha256(current), sha256(original));
    return { owner, bytes: current.byteLength, sha256: sha256(current) };
  });
  const [a, b, c, id] = plan.cells[0];
  assert.equal(world.set(a, b, c, BLOCK.AIR), true);
  const restored = restoreFourRegionWorld(world.save(), profile);
  assert.equal(restored.get(a, b, c), BLOCK.AIR);
  assert.deepEqual(restored.save().edits, [[a, b, c, BLOCK.AIR]]);
  assert.equal(world.set(a, b, c, id), true);
  assert.equal(restored.set(a, b, c, id), true);
  assert.deepEqual(world.save(), naturalSave);
  assert.deepEqual(restored.save(), naturalSave);
  assert.deepEqual(previous.save(), previousSave);
  return { tile, name, origin, probes, cells, layoutSha256: hash, forward, reverse, meshes, restoredVoxel: [a, b, c, id] };
});
const retained = [
  { seed: 10301, cell: [559, 9, 30, 262] },
  { seed: 10301, cell: [566, 4, 34, 76] },
  { seed: -743, cell: [1732, 19, 1059, 262] },
  { seed: 42, cell: [-359, 12, 674, 278] },
];
for (const { seed, cell: [x, y, z, id] } of retained) {
  const current = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR));
  assert.equal(current.get(x, y, z), id);
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'),
  generator: WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR, seed, sites, retained }, null, 2));
