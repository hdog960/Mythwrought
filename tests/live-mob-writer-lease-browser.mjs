import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..');
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html>');
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + sep) || !path.startsWith('/src/') || !path.endsWith('.mjs'))
      return response.writeHead(404).end();
    const code = await readFile(file);
    response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(code);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port;
let browser;

async function prepareTab(page) {
  await page.goto(url);
  await page.evaluate(async () => {
    const { openLeasedLiveMobSession } = await import('/src/mobs/leased-live-game.mjs');
    const { mobSaveKey } = await import('/src/mobs/live-game.mjs');
    const { findSafeSpawn } = await import('/src/physics.mjs');
    const { VoxelWorld } = await import('/src/voxel.mjs');
    const { FourRegionWorld, fourRegionProfile } = await import('/src/manual-biomes/profile-world.mjs');
    const { WORLD_ASCENSION_PEAKS_GENERATOR } = await import('/src/environment-ground.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { Pack2LiveWorld } = await import('/src/pack2-world.mjs');
    const { createMobSourceRevision } = await import('/src/mobs/source-edit-epoch.mjs');
    const handles = {};
    window.leaseFixture = {
      async open(id, { seed = 180, isolated = true, worldKind = 'normal' } = {}) {
        const base = isolated && worldKind === 'normal'
          ? new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_PEAKS_GENERATOR)) : new VoxelWorld(seed);
        const world = new Pack2LiveWorld(base);
        const { x, feet, z } = findSafeSpawn(world);
        const point = [x, feet, z];
        const handle = await openLeasedLiveMobSession({ locks: navigator.locks, storage: localStorage,
          isolated, world, seed, worldKind, sourceRevision: createMobSourceRevision(world), resident: () => true,
          biomeAt: () => 'plains', caveAt: () => ({ underground: false }), skyAt: () => ({ light: .8, dayPhase: 'day' }),
          playerAt: () => point });
        if (handle === null) return false;
        handles[id] = { ...handle, point, key: mobSaveKey(seed, worldKind), isolated };
        return true;
      },
      spawn(id) { return handles[id].session.engine.spawn('glownewt', handles[id].point); },
      save(id) { return handles[id].session.save(); },
      close(id, save) { return handles[id].close({ save }); },
      current(id) { return handles[id].isCurrent(); },
      bytes(id) {
        const { isolated, key } = handles[id];
        const scope = isolated ? mountainV8Storage(localStorage) : localStorage;
        return [scope.getItem(key), scope.getItem(key + '.backup')];
      },
      roster(id) { return handles[id].session.engine.checkpoint().entities.map(row => row.id); },
    };
  });
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const context = await browser.newContext();
  const first = await context.newPage(), second = await context.newPage();
  await Promise.all([prepareTab(first), prepareTab(second)]);
  const call = (tab, method, ...args) => tab.evaluate(({ method, args }) => window.leaseFixture[method](...args), { method, args });
  assert.equal(await call(first, 'open', 'original'), true);
  assert.equal(await call(first, 'save', 'original'), true);
  const [original] = await call(first, 'bytes', 'original');
  const actor = await call(first, 'spawn', 'original');
  assert.equal(typeof actor, 'string');
  assert.equal(await call(second, 'open', 'contended'), false);
  assert.equal(await call(second, 'open', 'ordinary', { isolated: false }), true);
  assert.equal(await call(second, 'save', 'ordinary'), true);
  const ordinary = await call(second, 'bytes', 'ordinary');
  assert.equal(await call(second, 'open', 'cave', { worldKind: 'cave' }), true);
  assert.equal(await call(second, 'save', 'cave'), true);
  const cave = await call(second, 'bytes', 'cave');
  assert.equal(await call(second, 'open', 'other-seed', { seed: -743 }), true);
  assert.deepEqual(await call(first, 'close', 'original', true), { saved: true });
  assert.equal(await call(first, 'current', 'original'), false);
  assert.equal(await call(first, 'save', 'original'), false);
  assert.equal(await call(first, 'spawn', 'original'), null);
  const saved = await call(first, 'bytes', 'original');
  assert.notEqual(saved[0], original);
  assert.equal(saved[1], original);
  assert.equal(await call(second, 'open', 'reloaded'), true);
  assert.deepEqual(await call(second, 'roster', 'reloaded'), [actor]);
  assert.deepEqual(await call(second, 'bytes', 'reloaded'), saved);
  assert.equal(await call(first, 'open', 'contended-again'), false);
  assert.deepEqual(await call(second, 'bytes', 'ordinary'), ordinary);
  assert.deepEqual(await call(second, 'bytes', 'cave'), cave);
  await second.close();
  assert.equal(await call(first, 'open', 'recovered'), true);
  assert.deepEqual(await call(first, 'roster', 'recovered'), [actor]);
  assert.deepEqual(await call(first, 'close', 'recovered', false), { saved: null });
  assert.deepEqual(await call(first, 'bytes', 'recovered'), saved);
  console.log(JSON.stringify({ chromium: browser.version(), contendingSameScopeDenied: true,
    differentSeedAndNamespacesAllowed: true, finalRosterAndBackupExact: true, staleWriterRefused: true,
    tabClosureReleasedLease: true, ordinaryAndCaveBytesPreserved: true }, null, 2));
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
