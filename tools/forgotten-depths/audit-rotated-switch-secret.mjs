import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { openForgottenDepthsDiscovery } from '../../src/age-of-integration/forgotten-depths-discovery.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { puzzleCatalog } from '../../src/forgotten-depths/puzzles.mjs';
import { secretCatalog } from '../../src/forgotten-depths/secrets.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass a fresh native report path');
const fixture = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-13/v923-business-seed-181-native.json', import.meta.url));
const witness = JSON.parse(fixture);
const { seed, generator, dungeon } = witness;
assert.deepEqual([seed, generator], [181, 'mythwrought-world-ascension-v120']);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const profile = fourRegionProfile(seed, generator);

// Supply the storage callbacks used by GI2. This native audit does not
// certify a browser's IndexedDB implementation or offline installation.
function memoryDatabase(rows) {
  return { open(name, version) {
    assert.deepEqual([name, version], [GAMEPLAY_DB, 1]);
    const request = { result: { close() {}, transaction(store, mode, options) {
      assert.equal(store, GAMEPLAY_STORE);
      let work = 0, aborted = false;
      const writes = new Map();
      const transaction = { durability: options?.durability, abort() {
        aborted = true;
        queueMicrotask(() => transaction.onabort());
      }, objectStore: () => ({
        get(key) {
          const row = {};
          work++;
          queueMicrotask(() => {
            if (aborted) return;
            row.result = rows.get(key);
            row.onsuccess();
            if (--work || aborted) return;
            for (const [key, value] of writes) rows.set(key, value);
            transaction.oncomplete();
          });
          return row;
        },
        put(value, key) { assert.equal(mode, 'readwrite'); writes.set(key, value); },
      }) };
      return transaction;
    } } };
    queueMicrotask(() => request.onsuccess());
    return request;
  } };
}

let terrain, world, layout, owner, rows, gateCell, resident = true;
let time = 0, steps = 0;
const storage = { getItem: () => null };
function mount(base) {
  terrain = new Pack2LiveWorld(base);
  world = mountClosedV41Entrance(terrain, storage);
  layout = world.forgottenDepthsLayout;
  assert.deepEqual(world.forgottenDepthsSource, dungeon);
  assert.deepEqual(base.generatedDungeonSite, witness.site);
  const cuts = [...base.generatedUnderworldCutKeys()].sort();
  assert.equal(cuts.length, witness.cuts);
  assert.equal(sha(cuts.join(';')), witness.cutDigest);
}
mount(new FourRegionWorld(seed, profile));
const savedTerrain = JSON.stringify(terrain.save());
assert.equal(JSON.parse(savedTerrain).schema, 1);
const { graph, geometry, furnishing, binding, nativeApproach } = layout;
const puzzle = puzzleCatalog(geometry, furnishing).find(row => row.roomId === 'r0.13');
const secret = secretCatalog(graph, geometry, furnishing).find(row => row.id === 'e26');
assert.deepEqual([puzzle.kind, puzzle.target, secret.requiredPuzzle], ['paired-switches', [0, 1, 0, 1], puzzle.id]);
const centre = id => {
  const room = geometry.rooms.find(room => room.id === id);
  return [room.x, room.y + 1, room.z];
};
const [x, feet, z] = nativeApproach[0];
const player = { x: x + .5, feet, z: z + .5, yaw: 0, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
const ledgerKey = JSON.stringify(['world:' + seed, generator, binding.identity.sourceVersion]);
const connect = rows => openForgottenDepthsDiscovery({ indexedDB: memoryDatabase(rows), world,
  readPlayer: () => player, resident: () => resident, isCurrent: () => true, canAccept: () => false,
  readGate: () => layout.gateAt(gateCell), onProgress: doors => layout.projectOpenDoors(doors), notify() {} });
rows = new Map();
owner = await connect(rows);

function walkTo(x, z, feet) {
  for (let frame = 0; frame < 2400; frame++) {
    const dx = x - player.x, dz = z - player.z, distance = Math.hypot(dx, dz);
    owner.sampleRoute(time);
    if (distance < .095 && player.onGround && (feet === undefined || Math.abs(player.feet - feet) < .04)) return;
    player.yaw = Math.atan2(dx, dz);
    stepPlayer(world, player, { forward: Math.min(1, distance * 2.8) }, 1 / 60);
    time += 1000 / 60;
    steps++;
  }
  throw Error('Original route refused at ' + JSON.stringify({ x, feet, z, player }));
}
const stand = ([x, feet, z]) => walkTo(x + .5, z + .5, feet);
async function sampleRoom(id) {
  assert.equal(layout.roomAt(player)?.id, id);
  if (!owner.read().dungeon.discovered.includes(id)) assert.equal(await owner.recordRoom(), true, id);
  time += 100;
  owner.sampleRoute(time);
}
const edges = [];
async function travel(from, to) {
  const route = physicalRoute(graph, geometry, furnishing, from, to, owner.read().dungeon.openDoors);
  assert.ok(route, `${from} → ${to}`);
  for (const leg of route.legs) {
    const [fromX, , fromZ] = centre(leg.from);
    let x = fromX + .5, z = fromZ + .5;
    for (const [index, [axis, coordinate]] of leg.points.entries()) {
      if (axis === 'x') x = coordinate;
      else z = coordinate;
      walkTo(x, z, index === leg.points.length - 1 ? leg.feet : undefined);
    }
    await sampleRoom(leg.to);
    edges.push(leg.id);
  }
}
const gateIs = open => assert.ok(secret.gate.cells.every(cell => open ? world.get(...cell) === 0 : [3, 8].includes(world.get(...cell))));
async function coldReopen() {
  const before = rows.get(ledgerKey);
  const snapshot = owner.read();
  assert.equal(JSON.stringify(terrain.save()), savedTerrain);
  owner.dispose();
  rows = new Map(JSON.parse(JSON.stringify([...rows])));
  mount(restoreFourRegionWorld(JSON.parse(savedTerrain), profile));
  owner = await connect(rows);
  assert.deepEqual(owner.read(), snapshot);
  assert.equal(rows.get(ledgerKey), before);
  assert.equal(JSON.stringify(terrain.save()), savedTerrain);
  return sha(before);
}

for (const point of nativeApproach.slice(1)) stand(point);
stand(dungeon.entrance);
await sampleRoom(graph.entrance);
await travel(graph.entrance, puzzle.roomId);
assert.deepEqual(edges, ['e0', 'e10', 'e13']);
gateCell = secret.gate.cells[0];
stand(secret.anchor);
const locked = owner.secretInteraction();
assert.deepEqual(locked, { id: secret.id, locked: true });
assert.equal(await owner.revealConcealedGate(locked), false);
gateIs(false);
stand(centre(puzzle.roomId));
stand(puzzle.stations[0].cell);
assert.equal(owner.puzzleClue()?.station, 's0');
const action = owner.puzzleInteraction();
resident = false;
assert.equal(owner.puzzleInteraction(), null);
assert.equal(await owner.usePuzzleInteraction(action), false);
resident = true;
assert.equal(await owner.usePuzzleInteraction(action), true);
assert.deepEqual(owner.read().puzzleProgress[0].dials, [1, 1, 0, 0]);
const partialDigest = await coldReopen();
assert.equal(await owner.usePuzzleInteraction(action), false);
gateIs(false);
stand(centre(puzzle.roomId));
stand(puzzle.stations[3].cell);
assert.equal(owner.puzzleClue()?.station, 's3');
assert.equal(await owner.usePuzzleInteraction(owner.puzzleInteraction()), true);
assert.deepEqual(owner.read().puzzleProgress[0].dials, puzzle.target);
stand(centre(puzzle.roomId));
stand(secret.anchor);
const unlocked = owner.secretInteraction();
assert.deepEqual(unlocked, { id: secret.id, locked: false });
assert.equal(await owner.revealConcealedGate(unlocked), true);
assert.equal(await owner.revealConcealedGate(unlocked), false);
gateIs(true);
stand(centre(puzzle.roomId));
await travel(secret.from, secret.to);
const finalDigest = await coldReopen();
gateIs(true);
await travel(secret.to, secret.from);
assert.equal(sha(rows.get(ledgerKey)), finalDigest);
const final = JSON.parse(rows.get(ledgerKey));
const progression = JSON.parse(final.state);
assert.deepEqual(final.receipts.map(row => [row.request.attemptId, JSON.parse(row.outcome).kind]), [
  ['r0.0', 'dungeon-room-observed'], ['r0.1', 'dungeon-room-observed'],
  ['r0.10', 'dungeon-room-observed'], ['r0.13', 'dungeon-room-observed'],
  ['puzzle:r0.13/1', 'dungeon-puzzle-progress'], ['puzzle:r0.13/2', 'dungeon-puzzle-solved'],
  ['e26', 'dungeon-concealed-door-revealed'], ['r0.21', 'dungeon-room-observed'],
]);
assert.deepEqual([progression.dungeon.solvedPuzzles, progression.dungeon.openDoors], [[puzzle.id], [secret.id]]);
const altered = structuredClone(final);
const solve = altered.receipts.find(row => JSON.parse(row.outcome).kind === 'dungeon-puzzle-solved');
const outcome = JSON.parse(solve.outcome);
outcome.receipt.identity.layoutDigest = 'fd1:foreign';
solve.outcome = JSON.stringify(outcome);
owner.dispose();
world = mountClosedV41Entrance(terrain, storage);
layout = world.forgottenDepthsLayout;
await assert.rejects(connect(new Map([[ledgerKey, JSON.stringify(altered)]])), /unverified puzzle outcome/);
gateIs(false);
assert.equal(JSON.stringify(terrain.save()), savedTerrain);
const report = { seed, generator, sourceRevision: graph.digest, fixtureSha256: sha(fixture), dungeon, puzzle, secret,
  edges, physicsSteps: steps, partialDigest, finalDigest, terrainSha256: sha(savedTerrain),
  receipts: final.receipts, progression,
  refused: ['locked secret', 'unloaded station', 'replayed switch', 'replayed reveal', 'foreign-layout solution receipt'],
  scope: 'Native continuous mounted movement and cold owner snapshots through simulated storage callbacks' };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ puzzle: puzzle.id, secret: secret.id, receipts: final.revision, steps, finalDigest }));
