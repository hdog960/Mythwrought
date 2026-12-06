import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENVIRONMENT_GROUND as G, WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR as previous,
  WORLD_ASCENSION_FROSTBOUND_ROSTER_GENERATOR as current } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { BLOCK, chunkCoord } from '../../src/voxel.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/frostbound', path)).href);
const [{ GROUND_FAMILIES }, { SNOW_SCENERY }] = await Promise.all([load('s3-ground.mjs'), load('s3-scenery.mjs')]);
const original = new Set(Object.values(SNOW_SCENERY)), scenes = new Map();
assert.equal(original.size, 17);
assert.equal(Object.keys(GROUND_FAMILIES).length, 7);

const worlds = new Map();
function pair(seed) {
  if (!worlds.has(seed)) worlds.set(seed, [
    new FourRegionWorld(seed, fourRegionProfile(seed, current)),
    new FourRegionWorld(seed, fourRegionProfile(seed, previous)),
  ]);
  return worlds.get(seed);
}

const placements = [];
for (const [seed, cx, cz] of [
  [-28480, 89, 105], [-28480, 92, 108], [-28480, 86, 102], [-28480, 98, 105],
  [-84, -6, 23], [-84, -3, 29], [5, -10, 19], [5, -7, 22],
  [86, 0, 19], [86, 9, 25], [195, -11, 30], [195, -11, 33],
]) {
  const [world, old] = pair(seed);
  const previousLayout = planEnvironmentalScenery(old, cx, cz);
  const layout = planEnvironmentalScenery(world, cx, cz);
  assert.deepEqual(layout.slice(0, previousLayout.length), previousLayout);
  assert.ok(layout.length <= 27);
  const chunks = new Map();
  const objects = createCandidateScene(seed, current, layout, {
    storage: { getItem: () => null }, blockAt: (...cell) => world.get(...cell) !== BLOCK.AIR, voxelPick: () => null,
  }).visible();
  for (const object of objects) {
    const [x, , z] = object.anchor, chunk = chunkCoord(x) + ',' + chunkCoord(z);
    chunks.set(chunk, (chunks.get(chunk) ?? 0) + 1);
    const region = v6BiomeAt(x, z, seed);
    if (region?.name !== 'snow' || region.weight < .72 || !original.has(object.sceneId) || scenes.has(object.sceneId)) continue;
    const sha256 = createHash('sha256').update(new Uint8Array(object.positions.buffer)).update(Uint8Array.from(object.materials)).digest('hex');
    scenes.set(object.sceneId, { seed, anchor: object.anchor, variant: object.variant, supports: object.supports, sha256 });
  }
  assert.ok([...chunks.values()].every(count => count <= 3));
  const additions = layout.slice(previousLayout.length);
  for (const { sceneId, anchor } of additions) {
    if (sceneId !== 'nonblock:d:icicle-spear') continue;
    const [x, y, z] = anchor, object = objects.find(row => row.anchor.join(',') === anchor.join(','));
    assert.ok(object);
    assert.ok([G.coldNeedles, G.snowyNeedles].includes(world.get(x, y + 1, z)));
    const floor = Math.max(...world._columnPlan(x, z).keys());
    assert.ok(object.min[1] - floor - 1 >= 2.2);
  }
  placements.push({ seed, center: [cx, cz], prior: previousLayout.length, total: layout.length, additions });
}
assert.deepEqual([...scenes.keys()].sort(), [...original].sort());
assert.ok(placements.some(window => window.additions.some(place => place.sceneId === 'nonblock:d:icicle-spear')));
for (const sceneId of ['scene48:button-mushroom', 'scene48:cavecap', 'scene48:clustered-toadstools', 'scene48:woodland-shrub'])
  assert.ok(placements.some(window => window.additions.some(place => place.sceneId === sceneId)));

const physical = [
  [-28480, 1459, 7, 1715, 274], [-28480, 1468, 8, 1747, 306], [-28480, 1500, 9, 1715, 273],
  [5, -125, 9, 364, 281], [5, -100, 12, 344, 370], [5, -84, 13, 339, 283], [86, 83, 9, 396, 271],
];
assert.deepEqual(physical.map(row => row[4]).sort(), Object.values(GROUND_FAMILIES).sort());
for (const [seed, x, y, z, id] of physical) {
  const [world, previous] = pair(seed);
  assert.equal(world.get(x, y, z), id);
  assert.equal(previous.get(x, y, z), id);
  assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
}
for (const [world, old] of worlds.values()) assert.deepEqual(world.save(), old.save());
console.log(JSON.stringify({ sourceHead, generator: current, previous, physical, scenery: Object.fromEntries(scenes),
  windows: placements, exactTerrainBytesPreserved: true }, null, 2));
