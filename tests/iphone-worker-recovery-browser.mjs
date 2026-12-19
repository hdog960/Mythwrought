import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { GAME_RELEASE } from '../src/app-update.mjs';
import { worldSlotKey } from '../src/seeds.mjs';

const { webkit } = createRequire(import.meta.url)('playwright');
const previous = process.env.MYTHWROUGHT_PREVIOUS_INSTALL;
const publicPredecessor = process.argv.includes('--public-predecessor');
const previousPoisoned = !process.argv.includes('--clean-predecessor');
const manifest = JSON.parse(await readFile('nonblock-stage-assets.json', 'utf8'));
const candidateAssetCount = Object.keys(manifest.assets).filter(path =>
  path !== './src/nonblock/stage-offline.mjs' && path !== './sw-nonblock-stage.js').length;
assert.ok(previous, 'Pass the exact predecessor folder with MYTHWROUGHT_PREVIOUS_INSTALL');
const before = publicPredecessor ?
  (await readFile(resolve(previous, 'index.html'), 'utf8')).match(/data-mw-release="([^"]+)"/)?.[1] :
  JSON.parse(await readFile(resolve(previous, 'build.json'), 'utf8')).release;
if (publicPredecessor) {
  assert.equal(before, '20261129-veilreach-corrective-v2');
  assert.equal(previousPoisoned, false, 'The public predecessor uses its original unmodified install responses');
}
const mime = {
  '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};
let deployed = false, originDisconnected = false;
const requests = [];
const probe = '/_recovery_test';
const cookie = 'recovery-test-signed-in';
const server = createServer(async (request, response) => {
  if (originDisconnected) return request.socket.destroy();
  const url = new URL(request.url, 'http://localhost');
  requests.push(url.pathname + url.search);
  const sendHtml = content => response.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(content);
  if (url.pathname === probe) return sendHtml('<title>Installed save fixture</title>');
  if (url.pathname === '/_sign-in') return sendHtml('<title>Sign in</title><a href="/_finish-sign-in">Sign in</a>');
  if (url.pathname === '/_finish-sign-in') {
    return response.writeHead(303, { Location: '/recover.html', 'Set-Cookie': cookie + '=1; Path=/; SameSite=Lax' }).end();
  }
  if (deployed && !request.headers.cookie?.includes(cookie + '=1')) {
    return response.writeHead(302, { Location: '/_sign-in', 'Cache-Control': 'no-store' }).end();
  }
  if (deployed && url.pathname === '/index.html') {
    return response.writeHead(307, { Location: '/' + url.search, 'Cache-Control': 'no-store' }).end();
  }
  if (previousPoisoned && !deployed && url.searchParams.get('mw-cache-install') === 'mythwrought-m5-shell-' + before &&
      ['/', '/index.html'].includes(url.pathname)) {
    return response.writeHead(302, { Location: '/_old-redirected-shell', 'Cache-Control': 'no-store' }).end();
  }
  const directory = resolve(deployed ? process.cwd() : previous);
  const relative = ['/', '/_old-redirected-shell'].includes(url.pathname) ? 'index.html' : url.pathname.slice(1);
  const file = resolve(directory, relative);
  if (!file.startsWith(directory + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const cacheName = release => 'mythwrought-m5-shell-' + release;
const seedKey = worldSlotKey(179);
const save = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
const idb = JSON.stringify({ revision: 9, actor: 'player:forgotten-depths' });

async function inspectCache(release) {
  return page.evaluate(async name => {
    if (!await caches.has(name)) return null;
    const cache = await caches.open(name);
    const root = await cache.match(new URL('/', location.href));
    const index = await cache.match(new URL('/index.html', location.href));
    return root && index ? { count: (await cache.keys()).length, root: root.redirected, index: index.redirected } : null;
  }, cacheName(release));
}

async function saveSnapshot(initialize) {
  return page.evaluate(async ({ initialize, seedKey, save, idb }) => {
    if (initialize) localStorage.setItem(seedKey, save);
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('mythwrought-recovery-witness', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('committed-world');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const txn = database.transaction('committed-world', initialize ? 'readwrite' : 'readonly');
      const done = new Promise((resolve, reject) => {
        txn.oncomplete = resolve;
        txn.onerror = () => reject(txn.error);
      });
      const store = txn.objectStore('committed-world');
      if (initialize) store.put(idb, 'owner');
      const result = store.get('owner');
      await done;
      return [localStorage.getItem(seedKey), result.result];
    } finally { database.close(); }
  }, { initialize, seedKey, save, idb });
}

try {
  await page.goto(origin + probe);
  assert.deepEqual(await saveSnapshot(true), [save, idb]);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 120000 });
  const legacy = await inspectCache(before);
  if (publicPredecessor) assert.equal(legacy?.count, 371);
  else assert.ok(legacy?.count > 970);
  assert.equal(legacy.root, previousPoisoned);
  assert.equal(legacy.index, previousPoisoned);
  console.error('Installed previous worker', before, legacy);
  const failedNavigation = await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 })
    .then(() => null, error => error.message.split('\n')[0]);
  if (previousPoisoned) assert.match(failedNavigation, /Response served by service worker has redirections/);
  else assert.equal(failedNavigation, null);

  deployed = true;
  const login = await page.goto(origin + '/recover.html', { waitUntil: 'domcontentloaded' });
  assert.equal(new URL(login.url()).pathname, '/_sign-in');
  assert.equal(login.fromServiceWorker(), false);
  assert.equal(login.request().redirectedFrom().url(), origin + '/recover.html');
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Open Mythwrought' }).waitFor({ timeout: 120000 });
  assert.match(await page.locator('#recoveryStatus').textContent(), /game is repaired/);
  const corrected = await inspectCache(GAME_RELEASE);
  assert.equal(corrected?.count, candidateAssetCount);
  assert.equal(corrected.root, false);
  assert.equal(corrected.index, false);
  assert.deepEqual(await inspectCache(before), legacy);
  console.error('Authenticated recovery activated the new worker in the existing installation', corrected.count);

  const [game] = await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 90000 }),
    page.getByRole('link', { name: 'Open Mythwrought' }).click(),
  ]);
  assert.equal(game.fromServiceWorker(), true);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), GAME_RELEASE);
  assert.deepEqual(await saveSnapshot(false), [save, idb]);
  await page.waitForFunction(() => document.querySelector('#gameBuild')?.textContent === 'Build ' +
    document.querySelector('meta[name="mythwrought-release"]')?.content, null, { timeout: 60000 });
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  const [explicit] = await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }),
    page.locator('#checkGameUpdate').click(),
  ]);
  assert.equal(explicit.fromServiceWorker(), false);
  assert.equal(explicit.url(), origin + '/?mw-refresh=' + GAME_RELEASE);
  assert.equal(requests.some(path => path === '/index.html?mw-refresh=' + GAME_RELEASE), false);
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });

  // Playwright's WPE offline emulation also blocks service-worker navigation.
  // Disconnect the origin itself while leaving the installed worker reachable.
  originDisconnected = true;
  assert.equal(await page.evaluate(async () => {
    try { await fetch('/_network-probe', { cache: 'no-store' }); return false; }
    catch { return true; }
  }), true);
  const offline = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(offline.fromServiceWorker(), true);
  assert.equal(await page.locator('#captureToggle').count(), 1);
  assert.deepEqual(await saveSnapshot(false), [save, idb]);
  originDisconnected = false;

  await context.clearCookies();
  const refresh = await page.goto(origin + '/?mw-refresh=' + GAME_RELEASE);
  assert.equal(refresh.fromServiceWorker(), false);
  assert.equal(new URL(refresh.url()).pathname, '/_sign-in');
  assert.equal(refresh.request().redirectedFrom().url(), origin + '/?mw-refresh=' + GAME_RELEASE);
  assert.deepEqual(await inspectCache(GAME_RELEASE), corrected);
  assert.deepEqual(await saveSnapshot(false), [save, idb]);
  assert.equal(requests.some(path => path === '/_old-redirected-shell'), previousPoisoned);
  console.log(JSON.stringify({ webkit: browser.version(), previousRelease: before, release: GAME_RELEASE,
    realLegacyRedirects: legacy, legacyNavigationError: failedNavigation, authenticatedRecoveryWithoutReinstall: true,
    newCache: corrected, authenticationWasNativeNavigation: true, verifiedCanonicalUpdateAction: true,
    indexedDBAndWorldSaveExact: true, exactOfflineLaunch: true }, null, 2));
} catch (error) {
  console.error('Recovery status', await page.locator('#recoveryStatus').textContent({ timeout: 1500 }).catch(() => null));
  throw error;
} finally {
  await browser.close();
  await new Promise(closed => server.close(closed));
}
