import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openForgottenDepthsDiscovery } from '../../src/age-of-integration/forgotten-depths-discovery.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { prepareBrowserExpedition } from './prepare-browser-expedition.mjs';
import { createNativeDungeonDatabase } from './native-dungeon-database.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && (extra.length === 0 || extra.length === 1 && extra[0] === '--course'),
  'Pass a fresh native report path and optionally --course');
const recordCourse = extra.includes('--course');
const fixture = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-underworld-30248-v56-v1237-stock-installed.json.gz', import.meta.url);
const sha = raw => createHash('sha256').update(raw).digest('hex');
const bytes = await readFile(fixture);
assert.equal(sha(bytes), '776b6baebccebaacce34d1c79e1cabfcd9032b548e03895c3ac498cab2defc0d');
const prior = JSON.parse(gunzipSync(bytes));
const { seed, generator, hub } = prior;
assert.deepEqual([seed, generator, prior.stage, prior.coldReceiptsExact, prior.historicalPreserved],
  [30248, 'mythwrought-world-ascension-v56', 'complete', true, true]);
assert.deepEqual(hub.rooms, ['r0.0', 'r0.1']);
const starting = JSON.parse(hub.receiptBytes);
assert.deepEqual(JSON.parse(starting.scope), ['world:30248', generator, 'fd-v48-generated-site-r1']);
assert.equal(starting.revision, 2);

const profile = fourRegionProfile(seed, generator);
const nativeTerrain = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
const terrainBytes = JSON.stringify(nativeTerrain.save());
const storage = { getItem: () => null };
const mount = () => mountClosedV41Entrance(new Pack2LiveWorld(restoreFourRegionWorld(JSON.parse(terrainBytes), profile)), storage);
const world = mount();
assert.deepEqual(world.forgottenDepthsSource, hub.dungeon);
const installedStance = hub.visited.at(-1).stance;
assert.deepEqual(hub.visited.at(-1).point, hub.dungeon.hub);
const rows = new Map([[starting.scope, hub.receiptBytes]]);
const result = await prepareBrowserExpedition(seed, 'r1.15', {
  selectBridge: true, recordCourse, native: { world, storage, indexedDB: createNativeDungeonDatabase(rows) },
  resume: { room: 'r0.1', pose: installedStance, revision: starting.revision },
});
const verified = JSON.parse(rows.get(starting.scope));
assert.deepEqual(verified.receipts.slice(0, starting.revision), starting.receipts);
const addedReceipts = verified.receipts.slice(starting.revision);
assert.deepEqual(addedReceipts.filter(row => row.request.source !== 'adventure:dungeon-room:observe')
  .map(row => [row.request.source, row.claim.split('/').at(-1)]),
[['dungeon:key:claim', 'k0'], ['dungeon:stair-hatch:open', 'e54']]);
assert.equal(result.bridge.roomId, 'r1.15');
assert.deepEqual(result.bridge.socket, [818.5, -158, 123.5]);
assert.equal(result.bridge.walkway.deck.length, 6);
assert.equal(result.groundedPose.onGround, true);
assert.ok(result.openDoors.includes('e54'));
assert.deepEqual(result.rooms.filter(room => room.startsWith('r1.')), ['r1.0', 'r1.15', 'r1.4', 'r1.6', 'r1.7']);
assert.equal(JSON.stringify(world.save()), terrainBytes);
const coldWorld = mount();
const coldRows = new Map(rows);
const cold = await openForgottenDepthsDiscovery({
  indexedDB: createNativeDungeonDatabase(coldRows), world: coldWorld, readPlayer: () => result.groundedPose,
  isCurrent: () => true, resident: () => true, canAccept: () => false, readGate: () => null, notify: () => {},
  onProgress(doors, walkways) {
    coldWorld.forgottenDepthsLayout.projectOpenDoors(doors);
    coldWorld.forgottenDepthsLayout.projectWalkways(walkways);
  },
});
try {
  assert.deepEqual(cold.read().dungeon.discovered, result.rooms);
  assert.deepEqual(cold.read().dungeon.openDoors, result.openDoors);
  assert.deepEqual(coldRows, rows);
  assert.equal(JSON.stringify(coldWorld.save()), terrainBytes);
} finally { cold.dispose(); }
const deckBlocks = result.bridge.walkway.deck.map(cell => coldWorld.get(...cell));
assert.ok(deckBlocks.every(block => [3, 4, 5, 6, 8].includes(block)));
const report = {
  seed, generator, dungeon: hub.dungeon, installedFixtureSha256: sha(bytes),
  inheritedReceiptSha256: sha(hub.receiptBytes), inheritedRevision: starting.revision,
  inheritedGroundedStance: installedStance, originalRoom: 'r1.15', result,
  addedReceipts, receiptSha256: sha(rows.get(starting.scope)),
  ...(recordCourse && { courseSha256: sha(JSON.stringify(result.course)) }),
  unchangedTerrainSha256: sha(terrainBytes), nativeColdExact: true, deckBlocks, installedBridge: false,
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ frames: result.frames, revision: result.revision, rooms: result.rooms,
  originalRoom: result.bridge.roomId, receiptSha256: report.receiptSha256 }));
