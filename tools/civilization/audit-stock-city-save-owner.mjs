import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { GAME_RELEASE } from '../../src/app-update.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';

const root = resolve(import.meta.dirname, '../..');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/audit') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Save owner audit</title>');
  const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
  if (!file.startsWith(root + sep) || !Object.hasOwn(mime, extname(file))) return response.writeHead(404).end();
  try { response.writeHead(200, { 'Content-Type': mime[extname(file)] }).end(await readFile(file)); }
  catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port;
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  const owner = await context.newPage();
  await owner.goto(url + '/audit');
  const oldSeed = 2026;
  const original = await owner.evaluate(async seed => {
    const [{ VoxelWorld }, { saveWorldSafe }, { villagePlacementSaveKeys }] = await Promise.all([
      import('/src/voxel.mjs'), import('/src/persistence.mjs'), import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const world = new VoxelWorld(seed);
    world.set(16, 200, 16, 3);
    const saved = saveWorldSafe(localStorage, world);
    if (!saved.ok) throw Error(JSON.stringify(saved));
    return villagePlacementSaveKeys(seed).base.map(key => [key, localStorage.getItem(key)]);
  }, oldSeed);
  assert.ok(original[0][1]?.includes('[16,200,16,3]'));
  const stock = await context.newPage();
  const errors = [];
  stock.on('pageerror', error => errors.push(error.message));
  stock.on('dialog', dialog => dialog.accept());
  await stock.goto(url + '/?production-ui=1', { waitUntil: 'domcontentloaded' });
  const waitForWorld = (seed, profile) => stock.waitForFunction(({ seed, profile }) => {
    const query = window.__mythwroughtTest;
    return query && (seed === null || query.caveMode().seed === seed) &&
      (profile === null || query.fourBiomeProfile()?.generator === profile) &&
      Number(document.querySelector('#scene').dataset.loadedChunks) > 0;
  }, { seed, profile }, { timeout: 90000 });
  await waitForWorld(oldSeed, null);
  await stock.locator('#menu').click();
  await stock.locator('#newWorld').click();
  await waitForWorld(null, generator);
  const profile = await stock.evaluate(() => window.__mythwroughtTest.fourBiomeProfile());
  assert.notEqual(profile.seed, oldSeed);
  const openSettlementOwner = target => owner.evaluate(async ({ seed, generator }) => {
    const [{ withVillagePlacementOwner }, { mountainV8Storage, V8_ACTIVE_KEY }, { worldSlotKey }] = await Promise.all([
      import('/src/civilization/placement-owner.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/seeds.mjs'),
    ]);
    if (!mountainV8Storage(localStorage).getItem(worldSlotKey(seed)) || localStorage.getItem(worldSlotKey(seed)) !== null)
      throw Error('The stock world must have its own combined storage slot');
    return new Promise((resolve, reject) => {
      const options = { storage: localStorage, isolated: true, scope: { seed, generator },
        verifyWriteAuthority: () => localStorage.getItem(V8_ACTIVE_KEY) === '1' };
      const finished = withVillagePlacementOwner(options, writer => {
        const state = writer.read().state;
        return new Promise(release => {
          window.releasePlacementAudit = () => { release(); return finished; };
          resolve({ state });
        });
      });
      finished.then(resolve, reject);
    });
  }, target);
  const releaseOwner = () => owner.evaluate(() => window.releasePlacementAudit());
  const concurrent = await openSettlementOwner(profile);
  if (concurrent.state === 'empty') await releaseOwner();
  assert.equal(concurrent.state, 'busy', 'An open stock slot must refuse the exclusive settlement writer');
  await stock.locator('#menu').click();
  await stock.locator('#advancedMenu summary').click();
  await stock.locator('#save').click();
  assert.match(await stock.locator('#saveHealth').textContent(), /^Verified biome-generation profile/);
  const destination = { seed: profile.seed === 42 ? 180 : 42, generator };
  await owner.evaluate(async ({ seed, generator }) => {
    const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
    await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
  }, destination);
  assert.equal((await openSettlementOwner(destination)).state, 'empty');
  await stock.locator('#seedInput').fill(String(destination.seed));
  await stock.locator('#switchWorld').click();
  await stock.waitForFunction(() => document.querySelector('#seedMessage').textContent.includes('World placement is busy'));
  assert.equal(await stock.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), profile.seed);
  await releaseOwner();
  await stock.locator('#switchWorld').click();
  await waitForWorld(destination.seed, generator);
  assert.equal((await openSettlementOwner(destination)).state, 'busy');
  assert.equal((await openSettlementOwner(profile)).state, 'empty');
  await releaseOwner();
  await stock.close();
  const retired = await openSettlementOwner(destination);
  assert.equal(retired.state, 'empty', 'The settlement writer must open after the stock tab retires');
  const blocked = await context.newPage();
  await blocked.goto(url + '/?production-ui=1', { waitUntil: 'domcontentloaded' });
  await blocked.waitForFunction(() => !document.querySelector('#notice').hidden &&
    document.querySelector('#notice').textContent.includes('World placement is busy'), undefined, { timeout: 90000 });
  assert.equal(await blocked.evaluate(() => typeof window.__mythwroughtTest), 'undefined');
  await releaseOwner();
  await blocked.close();
  const reopened = await owner.evaluate(entries => entries.map(([key]) => [key, localStorage.getItem(key)]), original);
  assert.deepEqual(reopened, original);
  assert.deepEqual(errors, []);
  const hash = createHash('sha256').update(JSON.stringify(original)).digest('hex');
  console.log(JSON.stringify({ candidate: GAME_RELEASE, chromium: browser.version(), stockNewWorld: profile,
    originalWorld: { seed: oldSeed, exactSaveHash: hash }, settlementOwnerWhileStockOpen: concurrent.state,
    stockSharesSettlementLock: true, normalStockSaveWhileShared: true, settlementOwnerAfterStockCloses: retired.state,
    competingStockStartupRefused: true, busyDestinationRefused: true, stockSlotOwnershipTransferred: destination.seed }, null, 2));
} finally {
  await browser?.close();
  server.close();
}
