import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR, WORLD_ASCENSION_LOST_TEMPLE_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { walkDesertDiscoveryApproach } from '../../src/world-ascension/lost-oasis.mjs';
import { surveyLostTemple } from '../../src/world-ascension/lost-temple.mjs';
import { BLOCK, chunkCoord, collides, meshChunk, worldKey } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Forgotten Sands checkout');
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { surveyDesertDiscoveryTile } = await import(pathToFileURL(resolve(source,
  'src/manual-biomes/forgotten-sands-discovery-distribution.mjs')));
const sha256 = value => createHash('sha256').update(value).digest('hex');

function scan(world, tile, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'buried', limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes };
}

const fixtures = [
  { seed: -743, tile: [13, 9], origin: [1734, 8, 1184], cells: 261, probes: 19,
    hash: 'f4c693b2debe4140311ebac8c838edca5b7f3170b7ceef4b1385791567af2955' },
  { seed: 10301, tile: [12, 10], origin: [1559, 8, 1336], cells: 249, probes: 33,
    hash: '483559284bc9f5a8a38638173ab6751ffe6eb0a3ebd8245200afdbcca3cd0d66' },
];
const sites = fixtures.map(({ seed, tile, origin, cells, probes, hash }) => {
  const previousProfile = fourRegionProfile(seed, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR);
  const previous = new FourRegionWorld(seed, previousProfile);
  const reference = Object.create(previous, {
    get: { value: previous.get.bind(previous) },
    _columnPlan: { value: previous._columnPlan.bind(previous) },
    _oasisNear: { value: previous._oasisNear.bind(previous) },
    desertGroundSourceVersion: { value: 'receiving-world-ascension-v10' },
  });
  const found = scan(reference, tile, 64);
  assert.deepEqual(scan(reference, tile, 7), found);
  const { plan } = found;
  assert.equal(found.state, 'admitted');
  assert.equal(found.probes, probes);
  assert.equal(plan.name, 'Lost Temple');
  assert.deepEqual(plan.origin, origin);
  assert.equal(plan.cells.length, cells);
  assert.equal(plan.roof.length, 59);
  assert.equal(plan.footings.length, 83);
  assert.equal(plan.route.length, 17);
  assert.equal(sha256(JSON.stringify(plan)), hash);
  assert.deepEqual(surveyLostTemple(previous, { x: origin[0], z: origin[2], axis: plan.axis }), plan);

  const profile = fourRegionProfile(seed, WORLD_ASCENSION_LOST_TEMPLE_GENERATOR);
  const world = new FourRegionWorld(seed, profile);
  const naturalSave = world.save(), oldSave = previous.save();
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const cell of [...plan.footings, ...plan.roof]) assert.equal(world.get(...cell), previous.get(...cell));
  for (const [x, feet, z] of plan.route) {
    assert.equal(collides(world, x + .5, feet + .004, z + .5), false);
    assert.equal(collides(world, x + .5, feet - .004, z + .5), true);
  }
  for (const cell of [plan.roof[0], plan.footings[0]]) {
    assert.equal(surveyLostTemple(previous, { x: origin[0], z: origin[2], axis: plan.axis,
      reservedAt: (...point) => worldKey(...point) === worldKey(...cell) }), null);
  }
  assert.equal(walkDesertDiscoveryApproach(world, plan.route, plan.axis), true);
  assert.equal(walkDesertDiscoveryApproach(world, plan.route.toReversed(), plan.axis), true);
  assert.deepEqual(found.walk, { forward: 228, reverse: 228 });

  const airCut = plan.cells.find(([x, y, z, id]) => id === BLOCK.AIR && previous.get(x, y, z) !== id);
  const pillar = plan.cells.find(([, , , id]) => id !== BLOCK.AIR);
  const [a, b, c, material] = pillar;
  assert.equal(world.set(a, b, c, BLOCK.AIR), true);
  const restored = restoreFourRegionWorld(world.save(), profile);
  assert.equal(restored.get(a, b, c), BLOCK.AIR);
  assert.deepEqual(restored.save().edits, [[a, b, c, BLOCK.AIR]]);
  assert.equal(restored.set(a, b, c, material), true);
  assert.equal(world.set(a, b, c, material), true);
  assert.deepEqual(restored.save(), naturalSave);
  assert.deepEqual(world.save(), naturalSave);
  assert.deepEqual(previous.save(), oldSave);
  assert.equal(restoreFourRegionWorld(oldSave, previousProfile).get(...airCut.slice(0, 3)), previous.get(...airCut.slice(0, 3)));

  const owners = new Map(plan.cells.map(([x, , z]) => {
    const owner = [chunkCoord(x), chunkCoord(z)];
    return [owner.join(','), owner];
  }));
  const meshes = [...owners.values()].map(owner => {
    const mesh = meshChunk(world, ...owner);
    return { owner, bytes: mesh.byteLength, sha256: sha256(mesh) };
  });
  assert.ok(meshes.some(({ owner, sha256: digest }) => sha256(meshChunk(previous, ...owner)) !== digest));
  return { seed, tile, origin, cells, probes, layoutSha256: hash, roof: plan.roof.length, footings: plan.footings.length,
    route: plan.route, originalWalkTicks: found.walk, receivingWalkBothWays: true, airCut, pillar, meshes };
});

const retained = [[42, 544, 5, -188, 264], [42, 685, 11, 60, 262], [42, -359, 12, 674, 278],
  [-743, 1729, 15, 1059, 262], [10301, 566, 4, 34, 76]];
for (const [seed, x, y, z, material] of retained) {
  for (const generator of [WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR, WORLD_ASCENSION_LOST_TEMPLE_GENERATOR]) {
    const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
    assert.equal(world.get(x, y, z), material);
  }
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'),
  generator: WORLD_ASCENSION_LOST_TEMPLE_GENERATOR, sites, retained }, null, 2));
