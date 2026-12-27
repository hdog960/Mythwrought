import assert from 'node:assert/strict';
import test from 'node:test';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { exportPack3Portable, inspectPack3Portable } from '../src/builder-assets/pack3-portable.mjs';
import { VoxelWorld, BLOCK } from '../src/voxel.mjs';

const seed = 1775983142, limit = 400000;
const trusted = { allowAuthoredRoofs: true, allowCleared: true };
const roof = i => ({ at: [12000 + i, 256, 12000], asset: 'pack3:023', orientation: 0, authoredRoof: true });
const v1 = (worldId, entries) => JSON.stringify({ format: 'mythwrought.pack3-construction-overlay.v1', seed, worldId, entries });
function memoryStorage() {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
}

// Constant-width coordinates let a short, valid world ID tune the wire length to exactly the limit.
function boundary(compact) {
  const sample = roof(0);
  if (compact) delete sample.orientation;
  const cost = JSON.stringify(sample).length + 1;
  const count = Math.floor((limit - v1('', []).length) / cost);
  const worldId = 'w'.repeat(limit - v1('', []).length - count * cost + 1);
  return { worldId, rows: Array.from({ length: count }, (_, i) => roof(i)) };
}

test('fitting v1 retains explicit authored north and identical bytes through 400000', () => {
  const { worldId, rows } = boundary(false);
  const expected = v1(worldId, rows);
  assert.equal(expected.length, limit);
  const stage = createPack3RuntimeStage(new VoxelWorld(seed), { worldId });
  stage.placeMany(rows, trusted);
  assert.ok(stage.serialize() === expected);
});

test('even compact authored roofs cannot exceed 400000, and overflow leaves both save slots intact', () => {
  const { worldId, rows } = boundary(true);
  const storage = memoryStorage(), live = createPack3LiveBridge(new VoxelWorld(seed), storage, { worldId });
  assert.deepEqual(live.placeMany(rows, trusted), { ok: true, added: rows.length });
  const raw = storage.getItem(live.key), backup = storage.getItem(live.backupKey);
  assert.equal(raw.length, limit);
  const empty = createPack3RuntimeStage(new VoxelWorld(seed), { worldId });
  assert.throws(() => empty.restore(raw + ' '), /Invalid physical overlay JSON/);
  assert.equal(empty.size(), 0);
  const extra = roof(rows.length);
  assert.match(live.placeMany([extra], trusted).reason, /overlay exceeds storage limit/);
  assert.equal(live.runtime.get(extra.at), null);
  assert.ok(live.verifiedSnapshot() === raw && storage.getItem(live.key) === raw);
  assert.equal(storage.getItem(live.backupKey), backup);
});

test('overflow omits only authored north and preserves verified clearance through cold restore and rollback', () => {
  const world = new VoxelWorld(seed), clearedCell = [0, 8, 0];
  assert.equal(world.get(...clearedCell), BLOCK.GRASS);
  assert.equal(world.set(...clearedCell, BLOCK.AIR), true);
  const marker = { ...roof(0), at: clearedCell, cleared: BLOCK.GRASS };
  const rows = [marker, ...Array.from({ length: 5300 }, (_, i) => roof(i)),
    ...[1, 2, 3].map(orientation => ({ ...roof(5300 + orientation), orientation })),
    { at: roof(5304).at, asset: 'pack3:069', orientation: 0 }];
  const worldId = 'seed-' + seed, storage = memoryStorage(), live = createPack3LiveBridge(world, storage);
  assert.ok(v1(worldId, rows).length > limit);
  assert.deepEqual(live.placeMany(rows, trusted), { ok: true, added: rows.length });
  const raw = storage.getItem(live.key), doc = JSON.parse(raw);
  assert.ok(raw.length <= limit);
  assert.deepEqual(doc.entries[0], { at: clearedCell, asset: marker.asset, authoredRoof: true, cleared: BLOCK.GRASS });
  assert.deepEqual(doc.entries.slice(-4), rows.slice(-4));
  assert.ok(doc.entries.slice(0, -4).every(e => e.authoredRoof && !('orientation' in e)));

  const cold = VoxelWorld.restore(JSON.parse(JSON.stringify(world.save())));
  const loaded = createPack3LiveBridge(cold, storage);
  assert.equal(loaded.blocked, null);
  assert.deepEqual(loaded.runtime.entries(), live.runtime.entries());
  assert.ok(loaded.verifiedSnapshot() === raw);
  assert.ok(inspectPack3Portable(exportPack3Portable(loaded, cold, storage), cold).overlay === raw);

  const probe = createPack3RuntimeStage(cold, { worldId });
  assert.throws(() => probe.restore(JSON.stringify({ ...doc, worldId: 'foreign' })), /Foreign or invalid/);
  doc.entries[0].cleared++;
  assert.throws(() => probe.restore(JSON.stringify(doc)), /Occupied or player-edited/);
  assert.equal(probe.size(), 0);

  const rolledBack = loaded.mutate({ mode: 'mine', cell: clearedCell, rebuild() { throw Error('upload refused'); } });
  assert.match(rolledBack.reason, /upload refused/);
  assert.equal(loaded.blocked, null);
  assert.deepEqual(loaded.runtime.get(clearedCell), live.runtime.get(clearedCell));
  assert.ok(loaded.verifiedSnapshot() === raw && storage.getItem(live.key) === raw);

  assert.equal(live.placeMany([roof(5305)], trusted).ok, true);
  assert.match(loaded.placeMany([roof(5306)], trusted).reason, /outside this session/);
  assert.ok(loaded.verifiedSnapshot() === raw && storage.getItem(live.key) === live.verifiedSnapshot());
  assert.ok(storage.getItem(live.backupKey) === raw);
});
