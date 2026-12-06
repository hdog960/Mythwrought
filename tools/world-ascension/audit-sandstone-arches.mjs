import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { surveySandstoneArch } from '../../src/world-ascension/sandstone-arch.mjs';
import { BLOCK, chunkCoord, meshChunk, worldKey } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Forgotten Sands checkout');
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { surveyDesertDiscoveryTile } = await import(pathToFileURL(resolve(source, 'src/manual-biomes/forgotten-sands-discovery-distribution.mjs')));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const layoutHash = plan => sha256(JSON.stringify(plan));
const cases = [
  { seed: -743, tile: [13, 8], origin: [1732, 10, 1059], probes: 8, cells: 136, basin: [619, 6, -108],
    hash: 'b7374ec26deff30d419803e759f83bbbae9d511b5c2b748697fb698ea7f5a61c' },
  { seed: 10301, tile: [11, 12], origin: [1484, 8, 1643], probes: 1, cells: 140, basin: [454, 5, -149],
    hash: '1b23379a97f24ce8a702369f1ecf6e03fc88a0ae440df560447efb0a95a8d10d' },
];

function scan(world, tile, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'landforms', limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes };
}

const sites = cases.map(({ seed, tile, origin, probes, cells, basin, hash }) => {
  const previous = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR));
  const source = Object.create(previous, {
    get: { value: previous.get.bind(previous) },
    _columnPlan: { value: previous._columnPlan.bind(previous) },
    _oasisNear: { value: previous._oasisNear.bind(previous) },
    desertGroundSourceVersion: { value: 'receiving-world-ascension-v7' },
  });
  const found = scan(source, tile, 64);
  assert.equal(found.state, 'admitted');
  assert.deepEqual(scan(source, tile, 7), found);
  const { plan } = found;
  assert.equal(plan.name, 'Sandstone Arch');
  assert.equal(found.probes, probes);
  assert.deepEqual(found.walk, { forward: 228, reverse: 228 });
  assert.deepEqual(plan.origin, origin);
  assert.equal(plan.cells.length, cells);
  assert.equal(plan.footings.length, 12);
  assert.equal(layoutHash(plan), hash);

  const profile = fourRegionProfile(seed, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR);
  const world = new FourRegionWorld(seed, profile);
  const untouched = previous.save(), mounted = world.save();
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(previous.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const at of plan.footings) assert.equal(world.get(...at), previous.get(...at));
  assert.equal(world.get(...basin), previous.get(...basin));
  assert.equal(world.get(...basin), BLOCK.AIR);
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.reached, 17);
  assert.equal(reverse.reached, 17);
  assert.ok(forward.ok && reverse.ok);
  const [x, , z] = plan.origin;
  const footing = worldKey(...plan.footings[0]);
  assert.equal(surveySandstoneArch(previous, { x, z, axis: plan.axis, reservedAt: (...point) => worldKey(...point) === footing }), null);
  const meshOwners = [...new Set(plan.cells.map(([x, , z]) => `${chunkCoord(x)},${chunkCoord(z)}`))];
  const meshes = meshOwners.map(key => {
    const owner = key.split(',').map(Number);
    const prior = meshChunk(previous, ...owner), current = meshChunk(world, ...owner);
    assert.notEqual(sha256(prior), sha256(current));
    return { owner, priorBytes: prior.byteLength, currentBytes: current.byteLength, currentSha256: sha256(current) };
  });
  assert.ok(plan.cells.every(([, y]) => y <= 19));
  const cell = plan.cells.find(([x, y, z]) => worldKey(x, y, z) === worldKey(...plan.crest));
  assert.ok(cell);
  const [a, b, c, id] = cell;
  assert.equal(world.set(a, b, c, BLOCK.AIR), true);
  const restored = restoreFourRegionWorld(world.save(), profile);
  assert.equal(restored.get(a, b, c), BLOCK.AIR);
  assert.deepEqual(restored.save().edits, [[a, b, c, BLOCK.AIR]]);
  assert.equal(restored.set(a, b, c, id), true);
  assert.deepEqual(restored.save(), mounted);
  assert.deepEqual(previous.save(), untouched);
  return { seed, tile, origin, probes, cells, axis: plan.axis, layoutSha256: hash, forward, reverse, meshes,
    restoredVoxel: cell, preservedBasin: [...basin, BLOCK.AIR], originalFootings: plan.footings.length,
    earlierSavePreserved: true, protectedFootingRefused: true };
});

const frostbound = [
  { seed: 42, cell: [-359, 12, 674, 278] },
  { seed: 42, cell: [-365, 12, 675, 273] },
  { seed: 179, cell: [1428, 9, 1634, 276] },
];
for (const { seed, cell: [x, y, z, id] } of frostbound) {
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR));
  assert.equal(world.get(x, y, z), id);
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'),
  generator: WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR, sites, preservedFrostbound: frostbound }, null, 2));
