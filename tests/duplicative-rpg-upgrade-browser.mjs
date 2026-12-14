import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { worldSlotKey } from '../src/seeds.mjs';

const { DUPLICATIVE_UPGRADE_PREVIOUS: previousRoot, DUPLICATIVE_UPGRADE_NEXT: nextRoot,
  DUPLICATIVE_UPGRADE_PROFILE: directory, DUPLICATIVE_UPGRADE_REPORT: output,
  DUPLICATIVE_UPGRADE_WITNESS: witnessPath, DUPLICATIVE_UPGRADE_PORT: portText,
  DUPLICATIVE_UPGRADE_TARGET_NAVIGATION_FROM: requireTargetNavigationFrom,
  CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
const port = Number(portText);
assert.ok(previousRoot && nextRoot && directory && output && witnessPath && Number.isInteger(port) && port > 1024);
const origin = `http://127.0.0.1:${port}/`;
const witness = JSON.parse(await readFile(witnessPath));
assert.ok(['stock construction and removal recovered offline',
  'stock mode creation, installed cold reload and original save preservation verified'].includes(witness.stage));
assert.equal(witness.mode, 'duplicative-rpg');
const expectedRevision = witness.construction?.removed ?? witness.reopened.temporal.revision;
const original = witness.reopened?.temporal?.original ?? witness.created.temporal.original;
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

async function readPackage(root) {
  const manifest = JSON.parse(await readFile(resolve(root, 'nonblock-stage-assets.json')));
  const worker = await readFile(resolve(root, 'sw-m5.js'), 'utf8');
  const release = worker.match(/const ASSET_RELEASE='([^']+)'/)?.[1];
  const paths = worker.match(/const SOURCE_ASSETS=\[([\s\S]*?)\];/)?.[1];
  assert.ok(release && paths);
  const assets = Object.fromEntries([...paths.matchAll(/^\s*"([.]\/[^ "]*)",?$/gm)].map(([, path]) => {
    const hash = manifest.assets[path];
    assert.ok(hash, path);
    return [path, hash];
  }));
  assert.ok(assets['./'] && assets['./index.html'] === assets['./']);
  const served = new Set([...Object.keys(manifest.assets), './nonblock-stage-assets.json']);
  return { root, release, assets, served };
}

const [previous, next] = await Promise.all([previousRoot, nextRoot].map(readPackage));
assert.equal(previous.release, witness.release);
assert.notEqual(previous.release, next.release);
let active = previous;
const server = createServer(async (request, response) => {
  const selected = active;
  const pathname = new URL(request.url, origin).pathname;
  const path = '.' + pathname;
  if (!selected.served.has(path)) return response.writeHead(404).end();
  const file = path === './' ? 'index.html' : path;
  try {
    response.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': types[extname(file)] ?? 'application/octet-stream' })
      .end(await readFile(resolve(selected.root, file)));
  } catch (error) { response.destroy(error); }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let context;
const report = { stage: 'open the verified previous installation', seed: witness.seed, errors: [] };
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');

try {
  await save();
  context = await chromium.launchPersistentContext(directory, { executablePath,
    viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  let page, coldBoot = 0;
  const wait = (predicate, argument) => page.waitForFunction(predicate, argument, { timeout: 300000, polling: 150 })
    .then(handle => handle.jsonValue());

  async function coldRead(release) {
    await context.setOffline(true);
    const tabs = context.pages();
    page = await context.newPage();
    await Promise.all(tabs.map(tab => tab.close()));
    page.setDefaultTimeout(240000);
    page.on('pageerror', error => report.errors.push(error.message));
    const navigation = await page.goto(`${origin}?alpha-preview&offline-check=${++coldBoot}`, { waitUntil: 'domcontentloaded' });
    assert.ok(navigation?.fromServiceWorker());
    const installed = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(installed, release);
    report.coldBoot = { release, stage: 'recover the saved lifetime' };
    await save();
    await wait(seed => {
      const state = window.__mythwroughtTest?.duplicativeStatus();
      return state?.original.seed === seed && !state.paused;
    }, witness.seed);
    const state = await page.evaluate(({ cell, history }) => {
      const game = window.__mythwroughtTest;
      const state = game.duplicativeStatus();
      return {
        original: state.original, player: state.player, revision: state.revision, discoveries: state.statistics.discoveredColumns,
        ...(cell && { block: game.block(...cell) }), historical: localStorage.getItem(history), offline: !navigator.onLine,
      };
    }, { cell: witness.construction?.cell ?? null, history: worldSlotKey(179) });
    assert.equal(state.revision, expectedRevision);
    assert.deepEqual(state.original, original);
    if (!witness.construction) assert.deepEqual(state.player, witness.reopened.temporal.player);
    if (witness.construction) assert.equal(state.block, 0);
    assert.ok(state.offline);
    assert.equal(state.historical, JSON.stringify({ schema: 1, seed: 179, edits: [] }));
    return state;
  }

  async function verifyInstalledAssets(candidate) {
    return page.evaluate(({ release, assets }) => {
      const source = `onmessage = async ({ data: { release, origin, assets } }) => {
        try {
          const cache = await caches.open('mythwrought-m5-shell-' + release);
          const keys = await cache.keys();
          const entries = Object.entries(assets);
          if (keys.length !== entries.length) throw Error('Installed asset count differs');
          for (let offset = 0; offset < entries.length; offset += 24) {
            await Promise.all(entries.slice(offset, offset + 24).map(async ([path, expected]) => {
              const response = await cache.match(new URL(path, origin));
              if (!response) throw Error('Missing installed asset ' + path);
              const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
              const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
              if (actual !== expected) throw Error('Installed asset differs ' + path);
            }));
          }
          postMessage({ count: entries.length });
        } catch (error) { postMessage({ error: error.message }); }
      };`;
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      const worker = new Worker(url);
      return new Promise((resolve, reject) => {
        const cleanup = () => { worker.terminate(); URL.revokeObjectURL(url); clearTimeout(timer); };
        const timer = setTimeout(() => { cleanup(); reject(Error('Installed asset verification timed out')); }, 180000);
        worker.onmessage = ({ data }) => { cleanup(); data.error ? reject(Error(data.error)) : resolve(data.count); };
        worker.onerror = error => { cleanup(); reject(Error(error.message)); };
        worker.postMessage({ release, assets, origin: location.origin + '/' });
      });
    }, { release: candidate.release, assets: candidate.assets });
  }

  async function changeRelease(candidate) {
    const from = active.release;
    active = candidate;
    await context.setOffline(false);
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#checkGameUpdate').tap();
    await page.waitForURL(url => url.searchParams.has('mw-refresh'), { waitUntil: 'domcontentloaded' });
    const token = new URL(page.url()).searchParams.get('mw-refresh');
    const shell = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    if (from === requireTargetNavigationFrom) assert.deepEqual([token, shell], [candidate.release, candidate.release]);
    await wait(async release => {
      const controller = navigator.serviceWorker.controller;
      if (!controller) return false;
      const message = new MessageChannel();
      return new Promise(resolve => {
        const timer = setTimeout(() => { message.port1.close(); resolve(false); }, 1500);
        message.port1.onmessage = event => {
          clearTimeout(timer);
          message.port1.close();
          resolve(event.data === release);
        };
        controller.postMessage('mythwrought-worker-release', [message.port2]);
      });
    }, candidate.release);
    report.checkedCandidateAssets = await verifyInstalledAssets(candidate);
    await save();
    const state = await coldRead(candidate.release);
    return { release: candidate.release, navigation: { token, shell }, state, assets: report.checkedCandidateAssets };
  }

  report.before = { release: previous.release, state: await coldRead(previous.release) };
  report.stage = 'verify the previous installed cache assets';
  await save();
  report.before.assets = await verifyInstalledAssets(previous);
  report.stage = 'upgrade the same installed world';
  await save();
  report.upgrade = await changeRelease(next);
  assert.deepEqual(report.upgrade.state, report.before.state);
  report.stage = 'restore the previous verified package';
  await save();
  report.rollback = await changeRelease(previous);
  assert.deepEqual(report.rollback.state, report.before.state);
  assert.deepEqual(report.errors, []);
  report.stage = 'same-install stock upgrade and rollback verified offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context?.close();
  await new Promise(resolve => server.close(resolve));
}
