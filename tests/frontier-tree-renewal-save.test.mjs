import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyBlockAction } from '../src/blocks.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { WINDFOLD_FOREST_RENEWAL_GENERATOR } from '../src/veilreach-expansion/frontier-forest-catalog.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v754-original-green-return-sites.json', import.meta.url);
const { seed, source, found } = JSON.parse(readFileSync(evidence, 'utf8'));

test('the original three Frontier trees keep exact cut and renewal evidence in their saved world', () => {
  const profile = fourRegionProfile(seed, WINDFOLD_FOREST_RENEWAL_GENERATOR);
  const previous = fourRegionProfile(seed, 'mythwrought-world-ascension-v88-windfold-chain');
  const original = new FourRegionWorld(seed, previous);
  let world = new FourRegionWorld(seed, profile);
  assert.deepEqual(world.celestialFrontierTrees, original.celestialFrontierTrees);
  assert.equal(world.upperSourceProfile.sourceVersion, source);
  const harvestedAt = 100000;

  for (const { id, target, view } of found) {
    const tree = world.celestialFrontierTrees.find(tree => tree.id === id);
    const [x, feet, z] = view.stance, eye = [x, feet + 1.55, z];
    const direction = view.aim.map((value, index) => value - eye[index]);
    assert.ok(!collides(world, x, feet, z) && collides(world, x, feet - .025, z));
    const witness = world.observeFrontierTreeHarvest(world, target, harvestedAt);
    assert.ok(witness);
    assert.equal(world.recordFrontierTreeHarvest({ ...witness }), false);
    const action = applyBlockAction(world, eye, direction, 'mine', BLOCK.STONE, { x, feet, z, onGround: true });
    assert.ok(action.ok, action.reason);
    assert.deepEqual(action.cell, target);
    assert.equal(action.affectedCells.length, tree.cells.length);
    assert.equal(world.recordFrontierTreeHarvest(witness), true);
    assert.equal(world.recordFrontierTreeHarvest(witness), false);
  }

  const cut = world.save();
  assert.equal(cut.frontierTreeHarvests.length, 3);
  assert.equal(cut.frontierTreeRenewals, undefined);
  world = restoreFourRegionWorld(cut, profile);
  assert.deepEqual(world.save(), cut);
  for (const [index, { id, renewDays }] of found.entries()) {
    const tree = world.celestialFrontierTrees.find(tree => tree.id === id);
    const due = harvestedAt + renewDays * SKY_DAY_MS;
    assert.equal(world.renewFrontierTree(world, due - 1, () => true), null);
    assert.equal(world.renewFrontierTree(world, due, () => false), null);
    assert.throws(() => world.renewFrontierTree(world, due, () => true, () => {
      throw Error('stale mesh');
    }), /stale mesh/);
    assert.ok(tree.cells.every(([x, y, z]) => world.get(x, y, z) === BLOCK.AIR));
    assert.equal(world.save().frontierTreeRenewals?.length ?? 0, index);
    assert.equal(world.renewFrontierTree(world, due, () => true).length, tree.cells.length);
    assert.ok(tree.cells.every(([x, y, z, block]) => world.get(x, y, z) === block));
    const saved = world.save();
    assert.equal(saved.frontierTreeRenewals.length, index + 1);
    world = restoreFourRegionWorld(saved, profile);
    assert.deepEqual(world.save(), saved);
  }

  const final = world.save();
  assert.equal(final.frontierTreeHarvests, undefined);
  assert.equal(final.frontierTreeRenewals.length, 3);
  const first = final.frontierTreeRenewals[0];
  const reject = row => assert.throws(() => restoreFourRegionWorld({ ...final, frontierTreeRenewals: [row] }, profile),
    /Invalid Frontier tree renewal/);
  reject({ ...first, renewedAt: first.renewedAt - 1 });
  reject({ ...first, sourceVersion: 'different-source' });
  reject({ ...first, root: [0, 0, 0] });
  assert.throws(() => restoreFourRegionWorld(final, previous), /Invalid Frontier tree renewal/);
  assert.equal(original.save().frontierTreeRenewals, undefined);
  assert.deepEqual(final.edits, original.save().edits);
});
