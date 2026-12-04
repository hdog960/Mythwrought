import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR, WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR,
  WORLD_ASCENSION_LOST_TEMPLE_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { walkDesertDiscoveryApproach } from '../../src/world-ascension/lost-oasis.mjs';
import { BLOCK, chunkCoord, meshChunk, raycast } from '../../src/voxel.mjs';

const [source, mode, ...extra] = process.argv.slice(2);
assert.ok(source && (mode === undefined || mode === '--monuments') && !extra.length,
  'Pass a clean detached Forgotten Sands checkout and optional --monuments');
const monuments = mode === '--monuments';
const current = monuments ? WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR : WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR;
const previous = monuments ? WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR : WORLD_ASCENSION_LOST_TEMPLE_GENERATOR;
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { surveyDesertDiscoveryTile } = await import(pathToFileURL(resolve(source,
  'src/manual-biomes/forgotten-sands-discovery-distribution.mjs')));
const hash = value => createHash('sha256').update(value).digest('hex');

function scan(world, tile) {
  let cursor = null, found, probes = 0;
  do {
    found = surveyDesertDiscoveryTile(world, ...tile, { cursor, limit: 64, catalog: 'terrain' });
    probes += found.probes;
    cursor = found.cursor;
  } while (cursor);
  return { ...found, probes };
}

function verifySkyAndPassages(world, plan) {
  const [x, y, z] = plan.origin;
  if (plan.apertures) {
    const eye = [x + .5, y + 3.5, z + .5];
    assert.equal(raycast(world, eye, [0, 1, 0], 32), null);
    for (const [a, b, c] of plan.apertures) {
      assert.equal(world.get(a, b, c), BLOCK.AIR);
      assert.equal(raycast(world, eye, [a - x, 0, c - z], 7), null);
    }
    return { sightingBays: plan.apertures };
  }
  if (plan.center) {
    const [, middle] = plan.center;
    const alongX = plan.axis === 'x';
    const eye = alongX ? [x - 6.5, middle + .5, z + .5] : [x + .5, middle + .5, z - 6.5];
    assert.equal(raycast(world, eye, alongX ? [1, 0, 0] : [0, 0, 1], 14), null);
    const ringCrown = [x, middle + 5, z];
    assert.deepEqual(raycast(world, [x + .5, middle + 8, z + .5], [0, -1, 0], 7)?.hit, ringCrown);
    return { clearRing: plan.center, ringCrown };
  }
  const crests = plan.crests ?? (plan.crest ? [plan.crest] : []);
  for (const [a, b, c] of crests) {
    assert.deepEqual(raycast(world, [a + .5, b + 3, c + .5], [0, -1, 0], 5)?.hit, [a, b, c]);
  }
  return plan.crests ? { crests } : plan.crest ? { crest: plan.crest } : {};
}

const fixtures = monuments ? [
  { seed: -743, tile: [13, -18], name: 'Twin-Maw Sentinel', origin: [1691, 9, -2208], cells: 118, probes: 7, ticks: 172,
    digest: '86f072b2fbde3e36e86a4d04f07e8f5c7d583ca57ab25e08a7a138804bdc8dab' },
  { seed: 42, tile: [5, 1], name: 'Twin-Maw Sentinel', origin: [707, 8, 162], cells: 119, probes: 5, ticks: 172,
    digest: '37544ea85121935af0c17a635474b1f1c5746170daa0085bbd18ab4f50d9ecdd' },
  { seed: -743, tile: [11, 6], name: 'Fallen Stone Giant', origin: [1429, 9, 859], cells: 1364, probes: 76, ticks: 341,
    tier: 'colossal', digest: '07aa21495fc10abfbefc5f96f089caea09eb3bab270130fcbae740c05b043148' },
  { seed: 10301, tile: [19, 14], name: 'Fallen Stone Giant', origin: [2501, 8, 1883], cells: 1364, probes: 17, ticks: 341,
    tier: 'colossal', digest: 'be281469cf9d45e49ba8b3c809e46607c9b9459e5f635eedb469f900056c41d4' },
  { seed: 10301, tile: [2, -3], name: 'Fossilized Worldwyrm', origin: [343, 9, -280], cells: 155, probes: 11, ticks: 341,
    tier: 'colossal', digest: '45df17fe4a5cbc81328214b7b084686f3e30b67c164debd822c613fda6e0682c' },
] : [
  { seed: -743, tile: [14, -8], name: 'Three-Moon Observatory', origin: [1899, 8, -973], cells: 56, probes: 15, ticks: 143,
    digest: '4a91fcdf9b2c2c95d325cf1943602a31affc45fdbf630cdd6f63dfb11316a409' },
  { seed: 42, tile: [3, -2], name: 'Hollow Sun', origin: [427, 6, -150], cells: 119, probes: 459, ticks: 172,
    digest: '7e747d519ecabb0c23b466c894e12c3f04a42ea9de1c1cac74a6ad2a7b39dbc6' },
  { seed: 42, tile: [16, -3], name: 'Singing Spires', origin: [2068, 6, -322], cells: 71, probes: 2, ticks: 172,
    digest: 'e4051bbf5f0ecb6f125bdcbfbbc8e8c3d5b92d9a83f3074c9831cbcddfecfe11' },
  { seed: 42, tile: [-26, 15], name: 'Serpent Altars', origin: [-3258, 4, 1942], cells: 53, probes: 8, ticks: 172,
    digest: 'abd9b32389ad25e0d066ff61d6661d168a0f619b656de3a95dc1b25183dab68f' },
];
const worlds = new Map();
function loadWorlds(seed) {
  if (!worlds.has(seed)) {
    const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
    const profile = fourRegionProfile(seed, current);
    worlds.set(seed, { old, profile, world: new FourRegionWorld(seed, profile) });
  }
  return worlds.get(seed);
}
const sites = fixtures.map(({ seed, tile, name, origin, cells, probes, ticks, digest, tier = 'medium' }) => {
  const { old, world, profile } = loadWorlds(seed);
  const archiveView = Object.create(old, {
    get: { value: old.get.bind(old) }, _columnPlan: { value: old._columnPlan.bind(old) },
    _oasisNear: { value: old._oasisNear.bind(old) }, desertGroundSourceVersion: { value: previous },
  });
  const found = scan(archiveView, tile);
  const { plan } = found;
  assert.equal(found.state, 'admitted');
  assert.equal(found.tier, tier);
  assert.equal(found.probes, probes);
  assert.equal(plan.name, name);
  assert.deepEqual(plan.origin, origin);
  assert.equal(plan.cells.length, cells);
  assert.equal(hash(JSON.stringify(plan)), digest);
  const walk = { forward: ticks, reverse: ticks };
  assert.deepEqual(found.walk, plan.routes ? { passages: [walk, walk] } : walk);
  const naturalSave = world.save(), priorSave = old.save();
  const owners = new Map();
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
    const owner = [chunkCoord(x), chunkCoord(z)];
    owners.set(owner.join(','), owner);
  }
  const supports = plan.supports ?? plan.footings;
  for (const at of supports) assert.equal(world.get(...at), old.get(...at));
  for (const route of plan.routes ?? [plan.route]) {
    assert.equal(walkDesertDiscoveryApproach(world, route, plan.axis ?? 'z'), true);
    assert.equal(walkDesertDiscoveryApproach(world, route.toReversed(), plan.axis ?? 'z'), true);
  }
  const visible = verifySkyAndPassages(world, plan);
  const meshes = [...owners.values()].map(owner => {
    const mesh = meshChunk(world, ...owner), sha256 = hash(mesh);
    assert.notEqual(sha256, hash(meshChunk(old, ...owner)));
    return { owner, bytes: mesh.byteLength, sha256 };
  });
  const [a, b, c, id] = plan.cells[0];
  assert.equal(world.set(a, b, c, BLOCK.AIR), true);
  const restored = restoreFourRegionWorld(world.save(), profile);
  assert.equal(restored.get(a, b, c), BLOCK.AIR);
  assert.deepEqual(restored.save().edits, [[a, b, c, BLOCK.AIR]]);
  assert.equal(restored.set(a, b, c, id), true);
  assert.equal(world.set(a, b, c, id), true);
  assert.deepEqual(restored.save(), naturalSave);
  assert.deepEqual(world.save(), naturalSave);
  assert.deepEqual(old.save(), priorSave);
  return { seed, tile, origin, cells, probes, name, supports: supports.length, layoutSha256: digest, walks: found.walk,
    receivingWalkBothWays: true, meshes, editedAndRestored: [a, b, c, id], ...visible };
});

const retained = [[-743, 1734, 6, 1185, 0], [-743, 1734, 8, 1185, 261], [42, 544, 5, -188, 264],
  [42, 685, 11, 60, 262], [42, -359, 12, 674, 278], [10301, 566, 4, 34, 76]];
if (monuments) retained.push([-743, 1901, 9, -979, 261], [42, 427, 19, -150, 261],
  [42, 2064, 7, -327, 261], [42, -3264, 5, 1938, 262]);
for (const [seed, x, y, z, material] of retained) {
  const { old, world } = loadWorlds(seed);
  assert.equal(old.get(x, y, z), material);
  assert.equal(world.get(x, y, z), material);
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'),
  generator: current, sites, retained }, null, 2));
