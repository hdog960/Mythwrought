import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/manual-biomes/m2-runtime-bridge.mjs';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { exportPack3Portable, inspectPack3Portable } from '../src/builder-assets/pack3-portable.mjs';
import { placeHouses } from '../src/civilization/hearth-materializer.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK } from '../src/voxel.mjs';

// A real Pinewick conifer, cleared whole, and a real roof block on one of its needle cells.
const seed = 1775983142, profile = fourRegionProfile(seed, 'mythwrought-world-ascension-v120'), needle = [-1940, 14, 2803];
const row = { at: needle, asset: 'pack3:023', orientation: 1, authoredRoof: true }, trusted = { allowAuthoredRoofs: true, allowCleared: true };
const occupied = /Occupied or player-edited voxel cannot be replaced/;
function site({ clear = true } = {}) {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, profile)), saved = new Map(), cells = [];
  world.base.inspectWholeSnowS17Candidates(-122, 175, tree => { if (tree.root.join() === '-1941,11,2804') cells.push(...tree.cells); });
  assert.equal(cells.length, 33);
  if (clear) for (const [x, y, z] of cells) world.set(x, y, z, BLOCK.AIR);
  const storage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value), removeItem: key => void saved.delete(key) };
  return { world, storage, cells, bridge: createPack3LiveBridge(world, storage) };
}
const reopen = (save, storage) => {
  const cold = new Pack2LiveWorld(restoreFourRegionWorld(JSON.parse(JSON.stringify(save)), profile));
  return { cold, bridge: createPack3LiveBridge(cold, storage) };
};

test('a proven roof cell survives saving, a cold load, a backup and a failed player edit', () => {
  const { world, storage, bridge } = site();
  assert.match(bridge.placeMany([row], { allowAuthoredRoofs: true }).reason, occupied);
  assert.deepEqual(bridge.placeMany([{ ...row, cleared: 406 }], trusted), { ok: true, added: 1 });
  const raw = bridge.runtime.serialize(), { cold, bridge: loaded } = reopen(world.save(), storage);
  assert.equal(loaded.blocked, null);
  assert.equal(loaded.runtime.serialize(), raw);
  assert.equal(inspectPack3Portable(exportPack3Portable(loaded, cold, storage), cold).count, 1);
  assert.equal(loaded.mutate({ mode: 'mine', cell: needle, rebuild() { throw Error('upload refused'); } }).ok, false);
  assert.equal(loaded.blocked, null);
  assert.equal(loaded.runtime.serialize(), raw);
});

test('air alone, a wrong block, another edit or no edit is still refused', () => {
  const { world, storage, bridge } = site(), proven = { ...row, cleared: 406 };
  assert.match(bridge.placeMany([{ ...row, cleared: 407 }], trusted).reason, occupied);
  assert.match(bridge.placeMany([proven], { allowAuthoredRoofs: true }).reason, /Invalid cleared terrain record/);
  assert.match(site({ clear: false }).bridge.placeMany([proven], trusted).reason, occupied);
  assert.equal(bridge.placeMany([proven], trusted).ok, true);
  // Saves that no longer agree stay protected: another block in the cell, no edit there, or the same roof without its proof.
  const save = world.save(), here = edit => edit.slice(0, 3).join() === needle.join();
  for (const edits of [save.edits.map(edit => here(edit) ? [...needle, BLOCK.STONE] : edit), save.edits.filter(edit => !here(edit))])
    assert.match(reopen({ ...save, edits }, storage).bridge.blocked, occupied);
  const bare = JSON.parse(storage.getItem(bridge.key));
  delete bare.entries[0].cleared;
  storage.setItem(bridge.key, JSON.stringify(bare));
  assert.match(reopen(save, storage).bridge.blocked, occupied);
});

test('the house writer names only cells its own transaction cleared', () => {
  const house = (bridge, world, cleared) => placeHouses(world, { pack3: bridge }, [{ writePack5: false, at: () => needle,
    plan: { foundation: [], foundationCells: 0, turns: 1 },
    overlay: { authoredRoofOrientations: true, doors: [], staticPlacements: [{ at: [0, 0, 0], asset: 'pack3:023', orientation: 0 }] } }], undefined, cleared);
  const own = site(), other = site();
  house(own.bridge, own.world, new Map(own.cells.map(([x, y, z, id]) => [[x, y, z].join(), id])));
  assert.equal(own.bridge.runtime.get(needle).cleared, 406);
  assert.throws(() => house(other.bridge, other.world, new Map([['0,0,0', 406]])), occupied);
});
