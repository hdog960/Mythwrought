import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { createMountainV8IsolatedWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession, mobSaveKey } from '../../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { findSafeSpawn } from '../../src/physics.mjs';
import { VoxelWorld } from '../../src/voxel.mjs';

const exactSource = '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d';
const retirementPath = 'src/age-of-integration/original-mob-writer-retirement.mjs';
const retirementBlob = '50d770f472e2d72d09bc6209c8040934286dd255';
const source = process.argv[2];
assert.ok(source, 'Pass the exact detached UNI checkout');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
assert.equal(git(source, 'rev-parse', 'HEAD'), exactSource);
assert.equal(git(source, 'status', '--porcelain'), '');
assert.equal(git(source, 'hash-object', retirementPath), retirementBlob);
const { retireOriginalMobWriter } = await import(pathToFileURL(resolve(source, retirementPath)));
const root = resolve(import.meta.dirname, '../..');
const receivingMobWriter = git(root, 'hash-object', 'src/mobs/live-game.mjs');
const sourceMobWriter = git(source, 'rev-parse', 'HEAD:src/mobs/live-game.mjs');
const revisionPath = 'src/mobs/source-edit-epoch.mjs';
const revisionBlob = git(root, 'hash-object', revisionPath);
assert.equal(revisionBlob, git(source, 'rev-parse', 'HEAD:' + revisionPath));

const seed = 180;
const slots = new Map();
const raw = {
  getItem: key => slots.get(key) ?? null,
  setItem: (key, bytes) => slots.set(key, String(bytes)),
  removeItem: key => slots.delete(key),
  key: index => [...slots.keys()][index] ?? null,
  get length() { return slots.size; },
};
const { world } = await createMountainV8IsolatedWorld(String(seed), {
  confirmed: true, generator: WORLD_ASCENSION_PEAKS_GENERATOR, storage: raw,
  factory: { databases: async () => [], open: () => assert.fail('Unexpected database access') },
});
const storage = mountainV8Storage(raw);
const key = mobSaveKey(seed), backup = key + '.backup';
const scope = { worldId: 'mountain-v8-isolated:' + seed, profileId: world.base.generationProfile.generator, generation: 'fixture-1' };
const terrain = JSON.stringify(world.save());
const sessions = [];
function start(terrainWorld, store, canWrite = () => true) {
  const { x, feet, z } = findSafeSpawn(terrainWorld);
  const point = [x, feet, z];
  const session = createLiveMobSession({ world: terrainWorld, seed, storage: store, resident: () => true,
    biomeAt: () => 'plains', caveAt: () => ({ underground: false }), skyAt: () => ({ light: .8, dayPhase: 'day' }),
    playerAt: () => point, sourceRevision: createMobSourceRevision(terrainWorld), allowWrites: canWrite });
  sessions.push(session);
  return { session, point };
}
const read = () => [storage.getItem(key), storage.getItem(backup)];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

try {
  const ordinary = start(new VoxelWorld(seed), raw).session;
  assert.equal(ordinary.save(), true);
  const ordinaryBefore = [raw.getItem(key), raw.getItem(backup)];
  const { session, point } = start(world, storage);
  assert.equal(session.save(), true);
  const prior = storage.getItem(key);
  const actor = session.engine.spawn('glownewt', point);
  assert.equal(typeof actor, 'string');
  const alternate = start(world, storage).session;
  let canRetire = false;
  const opts = { session, storage, scope, seed,
    authorizeFlush: facts => canRetire && facts.primary === prior,
    verifyOtherWriters: () => alternate.status().enabled === false };

  assert.throws(() => retireOriginalMobWriter(opts), /Legacy flush denied/);
  assert.equal(session.status().enabled, true);
  assert.deepEqual(read(), [prior, null]);
  alternate.dispose();
  assert.throws(() => retireOriginalMobWriter(opts), /Legacy flush denied/);
  assert.deepEqual(read(), [prior, null]);
  canRetire = true;
  const retired = retireOriginalMobWriter(opts);
  const final = read();
  assert.equal(retired.isCurrent(), true);
  assert.equal(retired.readLegacy(scope), final[0]);
  assert.equal(retired.readLegacy({ ...scope, generation: 'different' }), null);
  assert.equal(final[1], prior);
  assert.equal(raw.getItem(V8_STORAGE_PREFIX + key), final[0]);
  assert.equal(JSON.parse(JSON.parse(final[0]).payload).engine.entities[0].id, actor);
  assert.equal(session.status().enabled, false);
  assert.equal(session.save(), false);
  assert.equal(session.engine.spawn('goblin', point), null);
  assert.deepEqual(session.drawEntities(), []);
  assert.deepEqual(read(), final);
  assert.deepEqual([raw.getItem(key), raw.getItem(backup)], ordinaryBefore);
  assert.equal(JSON.stringify(world.save()), terrain);

  // A genuine legacy writer opened after the witness was issued. Disposing
  // the original session alone cannot establish permanent ownership.
  const incoming = start(world, storage).session;
  assert.equal(typeof incoming.engine.spawn('glownewt', [point[0] + 1, point[1], point[2]]), 'string');
  assert.equal(incoming.save(), true);
  const intervening = read();
  assert.notEqual(intervening[0], final[0]);
  assert.equal(retired.isCurrent(), false);
  assert.equal(retired.readLegacy(scope), null);
  assert.equal(session.save(), false);
  assert.deepEqual(read(), intervening);

  const refused = start(world, storage, () => false).session;
  assert.throws(() => retireOriginalMobWriter({ ...opts, session: refused, authorizeFlush: () => true }), /Legacy final save failed/);
  assert.equal(refused.status().enabled, false);
  assert.deepEqual(read(), intervening);
  console.log(JSON.stringify({ exactSource, retirementBlob, sourceMobWriter, receivingMobWriter, revisionBlob, scope,
    refusedWhileAnotherWriterActive: true, refusedWithoutFlushAuthority: true, originalWriterRetired: true,
    finalPrimarySha256: digest(final[0]), backupSha256: digest(final[1]), ordinaryNamespacePreserved: true,
    terrainPreserved: true, incomingWriterRevokedWitness: true, refusedSaveRetiredWriterInFinally: true }, null, 2));
} finally {
  for (const session of sessions) session.dispose();
}
