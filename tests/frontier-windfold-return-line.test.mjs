import assert from 'node:assert/strict';
import test from 'node:test';
import { openFrontierExpedition } from '../src/age-of-integration/frontier-expedition-adventure.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { worldGeneratorForArchipelago } from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import { cloudwellRimCircuit, windfoldReturnLine, windfoldShouldersCommission } from '../src/veilreach-expansion/frontier-commissions.mjs';

function memoryDatabase() {
  let rows = new Map();
  return {
    row: key => rows.get(key),
    indexedDB: {
      open() {
        const request = { result: {
          close() {},
          transaction(_store, mode, options) {
            const writing = mode === 'readwrite';
            const working = writing ? new Map(rows) : rows;
            const tx = {
              durability: options?.durability,
              objectStore: () => ({
                get(key) {
                  const read = { result: working.get(key) };
                  queueMicrotask(() => read.onsuccess());
                  return read;
                },
                put(value, key) {
                  assert.ok(writing);
                  working.set(key, value);
                },
              }),
              abort() {
                clearImmediate(completion);
                queueMicrotask(() => tx.onabort());
              },
            };
            const completion = setImmediate(() => {
              if (writing) rows = working;
              tx.oncomplete();
            });
            return tx;
          },
        } };
        queueMicrotask(() => request.onsuccess());
        return request;
      },
    },
  };
}

test('the original Windfold Return Line needs four ordered native spans and recovers alongside the outbound commission', async () => {
  const seed = 27206, generator = worldGeneratorForArchipelago('windfold-chain');
  const profile = fourRegionProfile(seed, generator);
  let world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const original = world.save();
  const [verge, spurs, headland] = world.base.celestialFrontierArchipelago.islands;
  const db = memoryDatabase();
  const key = JSON.stringify(['world:' + seed, generator, 'adventure:frontier-commission-windfold-shoulders']);
  const pose = island => ({ x: island.x + .5, z: island.z + .5, feet: island.floor + 1,
    onGround: true, vX: 0, vY: 0, vZ: 0, yaw: Math.PI / 2 });
  let player = pose(verge);
  const open = () => openFrontierExpedition({ indexedDB: db.indexedDB, world,
    readPlayer: () => player, resident: () => true, isCurrent: () => true });
  let expedition = await open();
  const chapter = definition => expedition.chapters.find(row => row.definition === definition).owner;
  const shoulders = () => chapter(windfoldShouldersCommission);
  const returnLine = () => chapter(windfoldReturnLine);
  const walk = island => {
    const target = island.x + .5, direction = Math.sign(target - player.x);
    player.yaw = direction * Math.PI / 2;
    const dt = 1 / 60;
    for (let frame = 0; frame < 1800 && direction * (target - player.x) > .04; frame++) {
      const before = { ...player };
      const result = stepPlayer(world, player, { forward: 1 }, dt);
      assert.equal(result.ceiling, false);
      expedition.sampleMovement(before, player, result, dt);
    }
    assert.ok(player.onGround && Math.abs(player.x - target) < .15 && Math.abs(player.feet - island.floor - 1) < .04);
  };

  assert.equal(await shoulders().accept(), true);
  assert.equal(await returnLine().accept(), true);
  assert.equal(await shoulders().advance(), true);
  const begun = db.row(key);
  expedition.resetMovement();
  player = pose(headland);
  assert.equal(await returnLine().advance(), null);
  walk(spurs);
  walk(verge);
  assert.equal(await returnLine().advance(), null);
  assert.equal(await shoulders().advance(), null);
  assert.equal(db.row(key), begun);

  walk(spurs);
  assert.equal(await shoulders().advance(), true);
  assert.equal(await returnLine().advance(), true);
  const midway = db.row(key);
  expedition.dispose();
  world = restoreFourRegionWorld(original, profile);
  expedition = await open();
  assert.equal(db.row(key), midway);
  assert.equal(returnLine().nextLandmark(), 'paired-spurs');
  assert.equal(await returnLine().complete(), false);
  assert.equal(await returnLine().advance(), null);

  walk(headland);
  assert.equal(await shoulders().advance(), true);
  assert.equal(await returnLine().advance(), true);
  assert.equal(await shoulders().complete(), true);
  assert.equal(returnLine().status(), 'active');
  walk(spurs);
  assert.equal(await returnLine().advance(), true);
  walk(verge);
  assert.equal(await returnLine().advance(), true);
  assert.equal(await returnLine().complete(), true);
  assert.equal(await returnLine().complete(), false);

  const completed = db.row(key);
  assert.deepEqual(JSON.parse(completed).receipts.filter(row => JSON.parse(row.outcome).quest === windfoldReturnLine.id)
    .slice(1, -1).map(row => JSON.parse(row.outcome).proof.source), [
    'windfold-verge:paired-spurs', 'paired-spurs:windfold-headland',
    'windfold-headland:paired-spurs', 'paired-spurs:windfold-verge',
  ]);
  expedition.dispose();
  expedition = await open();
  assert.equal(returnLine().status(), 'completed');
  assert.equal(shoulders().status(), 'completed');
  assert.equal(db.row(key), completed);
  assert.deepEqual(world.save(), original);
  expedition.dispose();
});

test('the original Cloudwell Rim Circuit requires the resident four-span ring and reopens its own Adventure ledger', async () => {
  const seed = 27206, generator = worldGeneratorForArchipelago(cloudwellRimCircuit.scope);
  const profile = fourRegionProfile(seed, generator);
  let world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const original = world.save();
  const [shelf, terraces, crown, hook] = world.base.celestialFrontierArchipelago.islands;
  const start = { x: shelf.x + .5, z: shelf.z + .5, feet: shelf.floor + 1,
    onGround: true, vX: 0, vY: 0, vZ: 0, yaw: Math.PI / 2 };
  const db = memoryDatabase();
  const key = JSON.stringify(['world:' + seed, generator, 'adventure:frontier-challenge-cloudwell-complete-ring']);
  let player = { ...start }, resident = true;
  const open = () => openFrontierExpedition({ indexedDB: db.indexedDB, world,
    readPlayer: () => player, resident: () => resident, isCurrent: () => true });
  let expedition = await open();
  const circuit = () => expedition.chapters.find(row => row.definition === cloudwellRimCircuit).owner;
  const walk = island => {
    const x = island.x + .5, z = island.z + .5, dt = 1 / 60;
    const distance = () => Math.hypot(x - player.x, z - player.z);
    for (let frame = 0; frame < 1800 && distance() > .13; frame++) {
      player.yaw = Math.atan2(x - player.x, z - player.z);
      const before = { ...player };
      const result = stepPlayer(world, player, { forward: 1 }, dt);
      assert.equal(result.ceiling, false);
      expedition.sampleMovement(before, player, result, dt);
    }
    assert.ok(player.onGround && distance() < .2 && Math.abs(player.feet - island.floor - 1) < .04,
      'Native Survival did not reach ' + island.id);
  };

  assert.equal(circuit().nextLandmark(), 'cloudwell-shelf');
  assert.equal(await circuit().accept(), true);
  const accepted = db.row(key);
  resident = false;
  walk(terraces);
  assert.equal(await circuit().advance(), null);
  assert.equal(db.row(key), accepted);
  resident = true;
  expedition.resetMovement();
  player = { ...start };
  walk(terraces);
  assert.equal(await circuit().advance(), true);
  walk(crown);
  assert.equal(await circuit().advance(), true);
  const halfway = db.row(key);
  expedition.dispose();
  world = restoreFourRegionWorld(original, profile);
  expedition = await open();
  assert.equal(circuit().nextLandmark(), 'cloudwell-crown');
  assert.equal(await circuit().complete(), false);
  assert.equal(db.row(key), halfway);
  walk(hook);
  assert.equal(await circuit().advance(), true);
  walk(shelf);
  assert.equal(await circuit().advance(), true);
  assert.equal(await circuit().complete(), true);
  const completed = db.row(key);
  assert.deepEqual(JSON.parse(completed).receipts.slice(1, -1).map(row => JSON.parse(row.outcome).proof.source), [
    'cloudwell-shelf:cloudwell-terraces', 'cloudwell-terraces:cloudwell-crown',
    'cloudwell-crown:cloudwell-hook', 'cloudwell-hook:cloudwell-shelf',
  ]);
  expedition.dispose();
  expedition = await open();
  assert.equal(circuit().status(), 'completed');
  assert.equal(await circuit().complete(), false);
  assert.equal(db.row(key), completed);
  assert.deepEqual(world.save(), original);
  expedition.dispose();
});
