import assert from 'node:assert/strict';
import test from 'node:test';
import { trailRationRecipe } from '../src/age-of-endurance/approved-starter-recipes.mjs';
import { buttonMushroomGeneration, buttonMushroomScene, readOriginalButtonMushroom } from '../src/age-of-harvest/button-mushroom-sites.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { openButtonMushroomForaging } from '../src/age-of-integration/private-button-mushroom-foraging.mjs';
import { fieldMetabolismSource } from '../src/age-of-integration/private-field-endurance.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createCandidateScene, describeCandidateObject } from '../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, raycast } from '../src/voxel.mjs';

function fieldStorage() {
  // Keep GI2 planning and receipts real. Model only IndexedDB completion and a
  // refused read transaction after the metabolism write finished.
  const durable = new Map();
  let arm = false, refuseRead = false;
  return { durable, interruptMetabolismReadback() { arm = true; }, indexedDB: { open(name, version) {
    assert.equal(name, GAMEPLAY_DB);
    assert.equal(version, 1);
    const request = {result: {close() {}, transaction(store, mode, options) {
      assert.equal(store, GAMEPLAY_STORE);
      let aborted = mode === 'readonly' && refuseRead;
      if (aborted) refuseRead = false;
      const writes = new Map();
      const transaction = {durability: options?.durability, error: Error('Field readback interrupted'),
        abort() { aborted = true; }, objectStore() { return {
          get(key) {
            const lookup = {result: durable.get(key)};
            queueMicrotask(() => { if (!aborted) lookup.onsuccess(); });
            return lookup;
          },
          put(value, key) { writes.set(key, value); },
        }; }};
      setImmediate(() => {
        if (aborted) { transaction.onabort(); return; }
        for (const [key, value] of writes) {
          durable.set(key, value);
          if (arm && JSON.parse(value).receipts.at(-1)?.request.source === fieldMetabolismSource) {
            arm = false;
            refuseRead = true;
          }
        }
        transaction.oncomplete();
      });
      return transaction;
    }}};
    queueMicrotask(() => request.onsuccess());
    return request;
  }}};
}

test('the original Trail Ration owner never charges an accepted metabolism interval twice after a lost readback', async () => {
  const seed = 180, base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base), {durable, indexedDB, interruptMetabolismReadback} = fieldStorage();
  const key = JSON.stringify(['world:' + seed, generator, buttonMushroomGeneration]);
  const ledger = () => JSON.parse(durable.get(key));
  const [ration] = trailRationRecipe.outputs;
  let target, craftPose, reopened;
  const inputs = {indexedDB, world, readHit: () => target, readCraftPose: () => craftPose,
    readRevision: () => 0, isCurrent: () => true};
  let field = await openButtonMushroomForaging(inputs);
  try {
    const approaches = [[[-10, 8, -21], [-11.5, 8, -20.5]], [[29, 7, -27], [31.5, 7, -26.5]]];
    for (const [cell, stance] of approaches) {
      const site = readOriginalButtonMushroom(world, `harvest:button-mushroom:${seed}:${cell.join(':')}:3`);
      const [x, , z] = cell, layout = planEnvironmentalScenery(base, Math.floor(x / 16), Math.floor(z / 16));
      const candidate = layout.find(row => describeCandidateObject(seed, row).instanceKey === site.instanceKey);
      const object = describeCandidateObject(seed, candidate);
      const scene = createCandidateScene(seed, generator, layout, {storage: {getItem: () => null},
        blockAt: (...point) => world.get(...point) !== BLOCK.AIR,
        voxelPick: (eye, direction, limit) => raycast(world, eye, direction, limit)});
      const eye = [stance[0], stance[1] + 1.55, stance[2]];
      target = scene.pick(eye, object.min.map((value, axis) => (value + object.max[axis]) / 2 - eye[axis]));
      assert.equal(target?.instanceKey, site.instanceKey);
      assert.equal(target.sceneId, buttonMushroomScene);
      assert.equal(field.start(target, 0), true);
      assert.equal((await field.advance(500)).ok, true);
    }
    craftPose = approaches[1][1];
    const originalFrame = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
    Object.defineProperty(globalThis, 'requestAnimationFrame', {configurable: true, value: queueMicrotask});
    try { assert.ok(await field.craft(trailRationRecipe.id)); }
    finally {
      if (originalFrame) Object.defineProperty(globalThis, 'requestAnimationFrame', originalFrame);
      else delete globalThis.requestAnimationFrame;
    }

    field.recordActivity(25000, true);
    interruptMetabolismReadback();
    assert.equal(await field.eat(), false);
    assert.equal(JSON.parse(ledger().state).survival.lastEndMs, 25000);
    assert.equal(field.inventory().stock[ration.itemId], 1);

    field.recordActivity(17000, false);
    assert.ok(await field.flushActivity());
    const saved = ledger();
    const {lastEndMs, food, water} = JSON.parse(saved.state).survival;
    assert.deepEqual({lastEndMs, food, water}, {lastEndMs: 42000, food: 99330, water: 98995});
    assert.deepEqual(saved.receipts.filter(row => row.request.source === fieldMetabolismSource)
      .map(row => JSON.parse(row.request.evidence)), [{idleMs: 0, walkMs: 25000}, {idleMs: 17000, walkMs: 0}]);
    assert.ok(await field.flushActivity());
    assert.deepEqual(ledger(), saved);
    assert.ok(await field.eat());
    assert.equal(field.inventory().stock[ration.itemId], undefined);
    const consumed = durable.get(key);
    field.dispose();
    field = null;
    reopened = await openButtonMushroomForaging(inputs);
    assert.deepEqual(reopened.endurance(), JSON.parse(JSON.parse(consumed).state).survival);
    assert.equal(reopened.inventory().stock[ration.itemId], undefined);
    assert.equal(durable.get(key), consumed);
  } finally {
    reopened?.dispose();
    field?.dispose();
  }
});
