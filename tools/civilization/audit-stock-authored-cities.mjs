import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { reviewedAuthoredReceiptPins } from '../../src/civilization/reviewed-authored-source.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '../..');
const seed = -88, oldSeed = 180, cell = [-2018, 5, -286];
const references = reviewedAuthoredReceiptPins(seed, generator, 2).map(
  ({ site, sha256, placementSha256, roadSha256 = sha256, extensionPins = [] }) => {
    const scope = { site, seed, generator };
    return [villagePlacementReceiptReference(scope, placementSha256, 'placement'),
      villagePlacementReceiptReference(scope, roadSha256, 'road'),
      ...extensionPins.map(({ sha256, extension }) => villagePlacementReceiptReference(scope, sha256, 'extension', extension))];
  });
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/prepare') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Prepare stock audit</title>');
  const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : decodeURIComponent(pathname)));
  if (!path.startsWith(root + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(path);
    response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

const timeout = 180_000;
let browser, page, phase = 'historical world and service worker';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext({ viewport: { width: 900, height: 500 }, acceptDownloads: true });
  page = await context.newPage();
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.goto(origin + '/prepare');
  const old = await page.evaluate(async ({ oldSeed, generator }) => {
    const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
    const { mountainV8Storage, setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
    const { worldSlotKey } = await import('/src/seeds.mjs');
    const { BLOCK } = await import('/src/voxel.mjs');
    const storage = mountainV8Storage(localStorage);
    const { world } = await createMountainV8IsolatedWorld(String(oldSeed), { confirmed: true, generator });
    if (!world.set(0, 200, 0, BLOCK.WOOD) || !saveM2World(storage, world).ok) throw Error('Historical test edit could not save');
    setMountainV8Active(localStorage, true);
    const key = worldSlotKey(oldSeed);
    return { key, bytes: storage.getItem(key) };
  }, { oldSeed, generator });
  const launch = origin + '/?alpha-preview=1';
  const ready = async expected => {
    await page.waitForFunction(seed => window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed ||
      document.querySelector('#notice')?.textContent.includes('World creation refused') ||
      /^(?:World not changed|New world refused)/.test(document.querySelector('#seedMessage')?.textContent), expected,
    { timeout, polling: 200 });
    assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), expected,
      (await page.locator('#notice').textContent()) + '\n' + failures.join('\n'));
  };
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  await ready(oldSeed);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout, polling: 250 });
  await context.setOffline(true);
  phase = 'offline world creation';
  const creationStart = performance.now();
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await ready(seed);
  const creationMs = Math.round(performance.now() - creationStart);
  const read = () => page.evaluate(async ({ references, seed, old }) => {
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const { reviewedSettlementReservationKey } = await import('/src/civilization/placement-owner.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { authoredTerrainSlotKey } = await import('/src/persistence.mjs');
    const scoped = mountainV8Storage(localStorage);
    const { pack2, manual14, pack5, base } = readVillagePlacementSave(scoped, seed);
    const receipts = await Promise.all(references.map(chain => Promise.all(chain.map(reference =>
      readCombinedVillagePlacementReceipt({ reference, indexedDB, isCurrent: () => true })))));
    const finalBuildings = chain => JSON.parse(chain[chain.length === 2 ? 0 : chain.length - 1].receipt.outcome).placements.length;
    return { build: document.querySelector('meta[name="mythwrought-release"]').content,
      buildings: receipts.reduce((count, chain) => count + finalBuildings(chain), 0),
      receipts: receipts.map(chain => chain.map(({ receipt }) => ({ revision: receipt.revision, reference: JSON.parse(receipt.request.evidence) }))),
      descriptor: JSON.parse(scoped.getItem(authoredTerrainSlotKey(seed))), pack2: JSON.parse(pack2[0]).cells.length,
      manual14: JSON.parse(manual14[0]).entries.length, pack5: JSON.parse(pack5[0]).entries.length,
      retired: scoped.getItem(reviewedSettlementReservationKey(seed)) === null, historicalExact: scoped.getItem(old.key) === old.bytes,
      edits: JSON.parse(base[0]).edits, controller: Boolean(navigator.serviceWorker.controller), offline: !navigator.onLine };
  }, { references, seed, old });
  const pristine = await read();
  assert.deepEqual([pristine.buildings, pristine.pack2, pristine.manual14, pristine.pack5], [51, 6258, 1362, 119]);
  assert.deepEqual(pristine.receipts.map(chain => chain.map(({ revision }) => revision)), [[1, 2], [1, 2], [1, 2, 3, 4]]);
  assert.deepEqual(pristine.receipts.map(chain => chain.map(({ reference }) => JSON.stringify(reference))), references);
  assert.equal(pristine.descriptor.version, 2);
  assert.deepEqual(pristine.edits, []);
  assert.ok(pristine.historicalExact && pristine.retired && pristine.controller && pristine.offline);
  phase = 'stock roles and native mining controls';
  await page.waitForFunction(() => document.querySelector('#scene').dataset.mobWriter === 'active', null, { timeout });
  const roles = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const { marketWorker, guard, awake } = game.stockDesertCityRoles();
    return { librarian: Boolean(game.stockAthenaeumLibrarian()), publican: Boolean(game.stockDesertCityPublican()?.citizen),
      households: game.stockDesertCityResidents().length, marketWorker: Boolean(marketWorker), guard: Boolean(guard), awake };
  });
  assert.ok(roles.librarian && roles.publican && roles.households === 32 && roles.marketWorker && roles.guard && roles.awake <= 8,
    JSON.stringify(roles));
  await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(-2019, 6, -287);
    if (game.block(x, y, z) !== 71) throw Error('The original paving cell is absent');
    game.aimAtStagedPoint(x + .5, y + .86, z + .5);
  }, cell);
  await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key, cell.join(','), { timeout: 20000 });
  await page.locator('#dig').click();
  await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, cell, { timeout: 20000 });
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  phase = 'vault, mirror and portable export';
  await page.locator('#vaultBackup').click();
  await page.waitForFunction(() => document.querySelector('#vaultStatus').textContent.includes('Verified device backup for seed -88'), null, { timeout });
  await page.locator('#mirrorSync').click();
  await page.waitForFunction(() => document.querySelector('#mirrorStatus').textContent.includes('Verified mirror synced for seed -88'), null, { timeout });
  const download = page.waitForEvent('download');
  await page.locator('#export').click();
  const portable = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  assert.equal(portable.version, 2);
  assert.deepEqual(JSON.parse(portable.authoredTerrain), pristine.descriptor);
  const save = await read();
  assert.deepEqual(save.edits, pristine.edits);
  assert.equal(save.pack2, pristine.pack2 - 1);
  phase = 'disconnected cold reopen';
  const reopenStart = performance.now();
  const response = await page.reload({ waitUntil: 'domcontentloaded' });
  await ready(seed);
  const reopenMs = Math.round(performance.now() - reopenStart);
  assert.equal(response.fromServiceWorker(), true);
  assert.deepEqual(await read(), save);
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
  assert.deepEqual(failures, []);
  process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), seed, generator, save, roles, creationMs, reopenMs,
    normalMenuCreatedWhileOffline: true, normalMineAndSave: { removedPack2Cell: cell }, coldOfflineExact: true,
    correctVaultAndMirror: true, verifiedPortableVersion: portable.version }, null, 2) + '\n');
} catch (error) {
  const state = await page?.evaluate(() => Object.fromEntries(['seed', 'notice', 'seedMessage', 'status', 'vaultStatus', 'mirrorStatus']
    .map(id => [id, document.getElementById(id)?.textContent]))).catch(() => null);
  throw Error(`Stock authored-city audit failed during ${phase}. ${JSON.stringify(state)}`, { cause: error });
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
