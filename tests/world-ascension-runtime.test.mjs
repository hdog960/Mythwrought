import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { VEILREACH_GENERATOR, VEILREACH_V1_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';

const ascension = 'mythwrought-world-ascension-v1';

test('World Ascension keeps a distinct canonical profile and reopens edits against it', () => {
  const seed = -743, point = [120, 7, 45];
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const historicBytes = JSON.stringify(old.save());
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, ascension));
  assert.equal(world.generationProfile.generator, ascension);
  assert.deepEqual(world.upperSourceProfile, old.upperSourceProfile);
  assert.ok(world.set(...point, BLOCK.WOOD));
  const saved = JSON.stringify(world.save());
  const reopened = restoreFourRegionWorld(JSON.parse(saved), world.generationProfile);
  assert.equal(reopened.get(...point), BLOCK.WOOD);
  assert.equal(JSON.stringify(reopened.save()), saved);
  assert.equal(JSON.stringify(old.save()), historicBytes);
});

test('restored desert caps participate in the actual profile edit baseline', () => {
  const seed = -743, cap = [400, 8, -150];
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  assert.equal(old.get(...cap), 256);
  assert.equal(world.get(...cap), 261);
  assert.equal(world.set(...cap, 256), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[...cap, 256]]);
  assert.equal(reopened.get(...cap), 256);
  assert.equal(reopened.set(...cap, 261), true);
  assert.deepEqual(reopened.save().edits, []);
});

test('historical Veilreach profiles keep their own baseline and source identity', () => {
  const seed = 10301;
  for (const generator of [VEILREACH_V1_GENERATOR, VEILREACH_GENERATOR]) {
    const profile = fourRegionProfile(seed, generator), world = new FourRegionWorld(seed, profile);
    assert.ok(world.set(22, 12, 11, BLOCK.WOOD));
    const saved = world.save();
    const reopened = restoreFourRegionWorld(saved, profile);
    assert.deepEqual(reopened.generationProfile, profile);
    assert.deepEqual(reopened.save(), saved);
    assert.equal(reopened.get(22, 12, 11), BLOCK.WOOD);
  }
});
