import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR } from '../../src/environment-ground.mjs';
import { prepareFrostfireShrineEffects } from '../../src/frostbound/frostfire-effects.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Frostbound checkout');
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { prepareFrostfireShrineEffects: inherited } = await import(pathToFileURL(resolve(source, 'src/frostbound/s7-frostfire-shrine.mjs')));
const sites = [
  { seed: 179, viewer: [1426.5, 10.55, 1632.5], anchor: [1428, 13, 1634] },
  { seed: 19777, viewer: [576.5, 9.55, 1237.5], anchor: [575, 12, 1235] },
];
function audit({ seed, viewer, anchor }, generator) {
  const [x, y, z] = anchor, support = [x, y - 1, z];
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const previous = world.save();
  assert.equal(world.frostfireNear(viewer[0], viewer[2]), null);
  assert.equal(world.get(...support), 275);
  assert.deepEqual(world.frostfireNear(viewer[0], viewer[2]), anchor);
  assert.equal(world.frostfireNear(x + 128, z + 128), null);
  const sample = prepareFrostfireShrineEffects(world, { anchor });
  const baseline = inherited(world, { anchor });
  const frames = [0, .43, 1.8].map(seconds => {
    const state = { seconds, seed, viewer, parents: new Set() };
    const current = sample(state);
    assert.deepEqual(current, baseline(state));
    assert.equal(current.instances, 2);
    assert.equal(current.vertices.length, 96 * 9);
    return { seconds, instances: current.instances, vertices: current.vertices.length / 9,
      sha256: createHash('sha256').update(current.vertices).digest('hex') };
  });
  const state = { seconds: 0, seed, viewer, parents: new Set() };
  assert.equal(world.set(...support, BLOCK.AIR), true);
  assert.equal(sample(state).instances, 0);
  assert.equal(world.set(...support, 275), true);
  assert.equal(sample(state).instances, 2);
  assert.equal(world.set(...anchor, BLOCK.STONE), true);
  assert.equal(sample(state).instances, 0);
  assert.equal(world.set(...anchor, BLOCK.AIR), true);
  assert.deepEqual(sample(state), baseline(state));
  assert.deepEqual(world.save(), previous);
  return { seed, generator, anchor, support: [...support, 275], frames, sourceSupportRequired: true,
    blockedAnchorRefused: true, restoredSaveExact: true };
}
const cases = sites.flatMap(site => [WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR]
  .map(generator => audit(site, generator)));
console.log(JSON.stringify({ sourceHead, cases }, null, 2));
