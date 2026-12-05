import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { SAVE_BACKUP_SUFFIX, SAVE_JOURNAL_SUFFIX } from '../../src/persistence.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [wallStage, ...extra] = process.argv.slice(2);
assert.ok(wallStage && !extra.length, 'Pass the exact native city wall snapshot.');
const original = JSON.parse(await readFile(wallStage, 'utf8'));
const { seed } = original.scope;
const key = worldSlotKey(seed);
const maxBytes = 5 * 1024 * 1024;
const entries = new Map();
const sizeOf = (key, value) => Buffer.byteLength(key) + Buffer.byteLength(value);
let bytes = 0, highWater = 0, interruptPrimary = false;
const raw = {
  getItem: key => entries.get(key) ?? null,
  key: index => [...entries.keys()][index] ?? null,
  get length() { return entries.size; },
  setItem(key, value) {
    if (interruptPrimary && key === V8_STORAGE_PREFIX + worldSlotKey(seed)) throw Error('Interrupted native primary write');
    const previous = entries.get(key);
    const next = bytes + sizeOf(key, value) - (previous === undefined ? 0 : sizeOf(key, previous));
    if (next > maxBytes) throw Error('Terrain storage quota exceeded');
    entries.set(key, value);
    bytes = next;
    highWater = Math.max(highWater, bytes);
  },
  removeItem(key) {
    if (!entries.has(key)) return;
    bytes -= sizeOf(key, entries.get(key));
    entries.delete(key);
  },
};
const sentinel = 'historical-slot-bytes';
raw.setItem(key, sentinel);
const storage = mountainV8Storage(raw);
storageForVillageImage(seed, original.staged, storage);
const choice = planM2WorldChoice(String(seed));
const { world } = openM2World(storage, choice);
assert.equal(storage.getItem(key), original.staged.base[0]);
const marker = [450, 256, 450];
assert.equal(world.get(...marker), BLOCK.AIR);
assert.ok(world.set(...marker, BLOCK.STONE));
assert.equal(saveM2World(storage, world).ok, true);
const committed = storage.getItem(key);
assert.equal(storage.getItem(key + SAVE_BACKUP_SUFFIX), original.staged.base[0]);

assert.ok(world.set(...marker, BLOCK.WOOD));
interruptPrimary = true;
assert.equal(saveM2World(storage, world).ok, false);
assert.equal(storage.getItem(key), committed);
assert.equal(storage.getItem(key + SAVE_BACKUP_SUFFIX), committed);
const interrupted = openM2World(storage, choice);
assert.equal(interrupted.source, 'journal');
assert.equal(interrupted.world.get(...marker), BLOCK.WOOD);
assert.equal(JSON.parse(storage.getItem(key + SAVE_JOURNAL_SUFFIX)).raw, JSON.stringify(interrupted.world.save()));
interruptPrimary = false;
assert.equal(saveM2World(storage, interrupted.world).ok, true);

const cold = openM2World(storage, choice);
assert.equal(cold.source, 'primary');
assert.equal(cold.world.get(...marker), BLOCK.WOOD);
assert.equal(raw.getItem(key), sentinel);
console.log(JSON.stringify({ seed, quotaBytes: maxBytes, maximumBytes: highWater, interruptedPrimaryRecovered: true,
  exactBackupAcrossEdits: true, cleanNativeReopen: true, historicalSlotIntact: true }, null, 2));
