import assert from 'node:assert/strict';
import test from 'node:test';
import { createManual14SavedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { MANUAL_FIVE_PACK_CATALOG } from '../src/builder-assets/manual-five-pack.mjs';
import { pack3OverlayKey } from '../src/builder-assets/pack3-live.mjs';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { pack5SidecarKey, savePack5SidecarSafe } from '../src/pack5-integration/sidecar-storage.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('native shaped construction and the signed Forgotten Depths keep separate terrain ownership', () => {
  const seed = -743;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const bytes = new Map();
  const view = { getItem: key => bytes.get(key) ?? null };
  const store = { ...view, setItem: (key, value) => bytes.set(key, value), removeItem: key => bytes.delete(key) };
  const first = mountClosedV41Entrance(world, view);
  const underground = first.forgottenDepthsLayout.nativeApproach.at(-1);
  const sheltered = [underground[0] + 1, underground[1], underground[2] + 1];
  assert.equal(world.get(...sheltered), BLOCK.AIR);
  assert.equal(first.ownsForgottenDepthsConstructionCell(...sheltered), true);
  const surface = x => {
    for (let y = 18; y >= -10; y--) if (world.get(x, y, -14) === BLOCK.AIR) return [x, y, -14];
    throw Error('Surface fixture has no air');
  };
  const makePack3 = host => createPack3RuntimeStage(host, { worldId: 'seed-' + seed });
  const pack3 = makePack3(world);
  assert.equal(pack3.placeMany([{ at: surface(-35), asset: 'pack3:069' }]), 1);
  const roof = pack3OverlayKey(seed);
  bytes.set(roof, pack3.serialize());
  const masonry = MANUAL_FIVE_PACK_CATALOG.find(row => row.numericId === 9);
  const manual = createManual14SavedBridge(world, store);
  assert.equal(manual.placeMany([{ at: surface(-33), asset: masonry.symbol, numericId: 9 }]).ok, true);
  const furnishing = createPack5ConstructionLayer(world);
  assert.equal(furnishing.place('pack5:080', surface(-31)).ok, true);
  savePack5SidecarSafe(store, furnishing);

  const snapshot = [...bytes];
  const mounted = mountClosedV41Entrance(world, view);
  assert.deepEqual(mounted.forgottenDepthsSource, first.forgottenDepthsSource);
  assert.deepEqual(mounted.save(), world.save());
  assert.deepEqual(mounted.pack2Snapshot(), world.pack2Snapshot());
  assert.deepEqual([...bytes], snapshot);
  assert.throws(() => makePack3(mounted).placeMany([{ at: sheltered, asset: 'pack3:069' }]), /Occupied/);
  assert.equal(createManual14SavedBridge(mounted, store)
    .placeMany([{ at: sheltered, asset: masonry.symbol, numericId: 9 }]).ok, false);
  assert.equal(createPack5ConstructionLayer(mounted).place('pack5:080', sheltered).ok, false);
  assert.deepEqual([...bytes], snapshot);

  // A valid saved shape in original air keeps its ownership on reopen.
  assert.equal(pack3.placeMany([{ at: sheltered, asset: 'pack3:069' }]), 1);
  bytes.set(roof, pack3.serialize());
  const conflicts = [...bytes];
  assert.equal(mountClosedV41Entrance(world, view), world);
  assert.deepEqual([...bytes], conflicts);

  bytes.set(roof, snapshot.find(([key]) => key === roof)[1]);
  const pack5 = pack5SidecarKey(seed);
  const journal = pack5 + '.journal';
  const primary = bytes.get(pack5);
  assert.equal(furnishing.place('pack5:080', sheltered).ok, true);
  savePack5SidecarSafe(store, furnishing);
  bytes.set(pack5, primary);
  assert.equal(mountClosedV41Entrance(world, view), world);

  bytes.set(journal, '{interrupted');
  assert.deepEqual(mountClosedV41Entrance(world, view).forgottenDepthsSource, first.forgottenDepthsSource);
  assert.equal(bytes.get(journal), '{interrupted');
  bytes.set(pack5, '{bad primary');
  bytes.delete(pack5 + '.backup');
  assert.equal(mountClosedV41Entrance(world, view), world);
  assert.equal(bytes.get(pack5), '{bad primary');
});
