// Released New World and cold-reopen controls for later World Ascension admission.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const physicsRelease = process.argv.includes('--physics-release');
const minimapRelease = 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7', minimapTag = '20261128-minimap-flight-v1';
const release = physicsRelease ? 'e237994d21538461584ce29cffd3ba770f8c71a4' : minimapRelease;
const currentTag = physicsRelease ? '20261128-physics-v1' : minimapTag;
const previousRelease = physicsRelease ? minimapRelease : '0dbecd924629973412dfd4965db13ada4b3959af';
const previousTag = physicsRelease ? minimapTag : '20261128-unified-veilreach-v2';
assert.ok(process.argv[2], 'Pass the pinned release checkout');
const root = resolve(process.argv[2]);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [{ VoxelWorld, BLOCK, terrainHeight }, seeds, { V8_STORAGE_PREFIX, V8_ACTIVE_KEY },
  { VEILREACH_GENERATOR, usesMountainV8Terrain }, profiles, { Pack2LiveWorld }, { saveM2World },
  { BIOME_PROFILE_SUFFIX }, { saveFingerprint }] = await Promise.all([
  'voxel.mjs', 'seeds.mjs', 'manual-biomes/mountain-v8-isolated-storage.mjs', 'environment-ground.mjs',
  'manual-biomes/profile-world.mjs', 'pack2-world.mjs', 'manual-biomes/m2-runtime-bridge.mjs',
  'manual-biomes/profile-storage.mjs', 'persistence.mjs'
].map(load));
const oldSeed = seeds.DEFAULT_WORLD_SEED, key = seeds.worldSlotKey(oldSeed), point = [4, 17, 5];
const legacy = new VoxelWorld(oldSeed);
assert.equal(legacy.set(...point, BLOCK.WOOD), true);
const oldBytes = JSON.stringify(legacy.save()), digest = value => createHash('sha256').update(value).digest('hex');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const upgradeIndex = process.argv.indexOf('--upgrade-from');
const matrix = process.argv.includes('--historical-matrix');
const offline = process.argv.includes('--installed-offline') || upgradeIndex >= 0;
assert.ok(!matrix || !offline, 'Choose one released-world control');
let assetRoot = root;
if (upgradeIndex >= 0) {
  assert.ok(process.argv[upgradeIndex + 1], 'Pass the pinned previous release checkout');
  assetRoot = resolve(process.argv[upgradeIndex + 1]);
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: assetRoot, encoding: 'utf8' }).trim(), previousRelease);
}
let severNetwork = false;
const blockedOriginRequests = [];
const server = createServer(async (req, res) => {
  if (severNetwork) {
    blockedOriginRequests.push(req.url);
    req.socket.destroy();
    return;
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const source = assetRoot, file = resolve(source, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(source + sep)) throw Error('Outside pinned release');
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': offline && path === '/sw-m5.js' ? 'public, max-age=300' : 'no-store' });
    res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', matrix ? 'released-historical-profiles' :
  upgradeIndex >= 0 ? 'released-same-install-update' : offline ? 'released-installed-offline' : 'released-new-world');
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(resolve(root, 'package.json'))('playwright');
const url = 'http://127.0.0.1:' + server.address().port + '/?production-ui=1';

async function inspectInstalledShell(page, expectedRelease) {
  const installed = await page.waitForFunction(async release => {
    const bank = 'mythwrought-m5-shell-' + release;
    return document.querySelector('meta[name="mythwrought-release"]')?.content === release &&
      navigator.serviceWorker.controller?.scriptURL.endsWith('/sw-m5.js') && (await caches.keys()).includes(bank);
  }, expectedRelease, { timeout: 120000 });
  await installed.dispose();
  const installation = await page.evaluate(async release => {
    const bank = 'mythwrought-m5-shell-' + release;
    const cache = await caches.open(bank), inventory = await cache.keys();
    const manifest = await (await fetch('/manifest.webmanifest')).json();
    const coreAssets = ['/index.html', '/src/main.mjs', '/src/voxel.mjs', '/src/manual-biomes/profile-world.mjs'];
    return { release, bank, cachedAssets: inventory.length, manifest: { display: manifest.display, scope: manifest.scope },
      worker: new URL(navigator.serviceWorker.controller.scriptURL).pathname,
      coreAssetsPresent: coreAssets.every(path => inventory.some(entry => new URL(entry.url).pathname === path)) };
  }, expectedRelease);
  assert.equal(installation.manifest.display, 'standalone');
  assert.equal(installation.manifest.scope, './');
  assert.ok(installation.coreAssetsPresent);
  return installation;
}

async function checkHistoricalProfiles(browser, errors) {
  const generators = [profiles.M2_FOUR_REGION_GENERATOR, profiles.M3_FOUR_REGION_GENERATOR,
    profiles.FOUR_REGION_GENERATOR, profiles.M5_EXPERIMENTAL_GENERATOR, profiles.M6_BALANCED_GENERATOR,
    profiles.M7_ENVIRONMENT_GENERATOR, profiles.ENCHANTED_P2_GENERATOR, profiles.SNOW_P1_GENERATOR,
    profiles.M8_MOUNTAIN_GENERATOR, VEILREACH_GENERATOR];
  assert.equal(new Set(generators).size, 10);
  const rows = [];
  for (const [index, generator] of generators.entries()) {
    const seed = [42, 10301, -743][index % 3], qualified = usesMountainV8Terrain(generator);
    const profile = profiles.fourRegionProfile(seed, generator), world = new Pack2LiveWorld(new profiles.FourRegionWorld(seed, profile));
    assert.ok(world.set(...point, BLOCK.WOOD));
    const profileRaw = JSON.stringify(profile), slot = seeds.worldSlotKey(seed);
    const profileSlot = slot + BIOME_PROFILE_SUFFIX;
    const metadata = JSON.stringify({ version: 1, checksum: saveFingerprint(profileRaw), raw: profileRaw });
    const entries = new Map([[profileSlot, metadata], [profileSlot + '-journal', metadata]]);
    const storage = { get length() { return entries.size; }, key: i => [...entries.keys()][i] ?? null,
      getItem: k => entries.get(k) ?? null, setItem: (k, v) => entries.set(k, String(v)), removeItem: k => entries.delete(k) };
    assert.ok(saveM2World(storage, world).ok, generator);
    const prefix = qualified ? V8_STORAGE_PREFIX : '';
    const input = [...entries].map(([k, v]) => [prefix + k, v]);
    if (qualified) input.push([V8_ACTIVE_KEY, '1']);
    const checkedSlots = input.filter(([k]) => k.startsWith(prefix + slot));
    const terrain = [[512, 0], [0, 512], [-512, 0], [0, -512]].flatMap(([x, z]) => {
      const y = terrainHeight(x, z, seed);
      return [y - 1, y, y + 1].map(level => ({ cell: [x, level, z], id: world.get(x, level, z) }));
    });
    const context = await browser.newContext({ viewport: { width: 640, height: 300 }, serviceWorkers: 'block' });
    await context.addInitScript(entries => {
      if (sessionStorage.getItem('wa-profile-control-initialized') === '1') return;
      for (const [key, value] of entries) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
      sessionStorage.setItem('wa-profile-control-initialized', '1');
    }, input);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const opens = [];
    for (const cold of [false, true]) {
      if (cold) await page.reload();
      else await page.goto(url);
      const ready = await page.waitForFunction(() => {
        const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
        return api?.snapshot()?.graphics?.shaderReady && Number(d.loadedChunks) === 25 && Number(d.pendingChunks) === 0;
      }, null, { timeout: 45000 });
      await ready.dispose();
      const result = await page.evaluate(({ point, terrain, checkedSlots }) => {
        const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
        return { profile: api.fourBiomeProfile(), edit: api.block(...point),
          terrain: terrain.map(({ cell }) => api.block(...cell)), owners: Number(canvas.dataset.loadedChunks),
          error: canvas.getContext('webgl2').getError(), exact: checkedSlots.every(([k, v]) => localStorage.getItem(k) === v) };
      }, { point, terrain, checkedSlots });
      assert.deepEqual(result.profile, profile, generator);
      assert.deepEqual(result.terrain, terrain.map(({ id }) => id), generator);
      assert.equal(result.edit, BLOCK.WOOD, generator);
      assert.equal(result.error, 0, generator);
      assert.equal(result.exact, true, generator);
      opens.push(result);
    }
    rows.push({ generator, seed, opens, saveSha256: digest(entries.get(slot)), profileSha256: digest(metadata) });
    await context.close();
  }
  return rows;
}

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [];
  if (matrix) rows.push(...await checkHistoricalProfiles(browser, errors));
  for (const scenario of matrix ? [] : offline ? ['historical-install'] : ['blank-install', 'historical-install']) {
    const context = await browser.newContext({ viewport: { width: 824, height: 392 }, serviceWorkers: offline ? 'allow' : 'block' });
    if (scenario === 'historical-install') await context.addInitScript(({ key, oldBytes, selected, oldSeed }) => {
      if (localStorage.getItem(selected) === null) {
        localStorage.setItem(key, oldBytes);
        localStorage.setItem(selected, String(oldSeed));
      }
    }, { key, oldBytes, selected: seeds.SELECTED_SEED_KEY, oldSeed });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const dialogMessages = [];
    page.on('dialog', async dialog => { dialogMessages.push(dialog.message()); await dialog.accept(); });
    async function ready(newWorld) {
      const state = await page.waitForFunction(({ newWorld, generator }) => {
        const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
        if (!api?.snapshot()?.graphics?.shaderReady || Number(d.loadedChunks) < 1 || Number(d.pendingChunks) !== 0) return false;
        return !newWorld || api.fourBiomeProfile()?.generator === generator;
      }, { newWorld, generator: VEILREACH_GENERATOR }, { timeout: 45000 });
      await state.dispose();
    }
    await page.goto(url);
    await ready(scenario === 'blank-install');
    if (scenario === 'historical-install') {
      assert.equal(await page.evaluate(point => window.__mythwroughtTest.block(...point), point), BLOCK.WOOD);
      assert.equal(await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose().seed), oldSeed);
      const button = page.locator('#newWorld');
      assert.equal(await button.count(), 1);
      if (!await button.isVisible()) await page.locator('#menu').click();
      await page.locator('#newWorld').click();
      await ready(true);
      assert.ok(dialogMessages.some(value => value.startsWith('CREATE NEW WORLD')));
    }
    const cover = () => page.evaluate(() => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
      return { profile: api.fourBiomeProfile(), seed: api.m5ObservedPose().seed, owners: Number(canvas.dataset.loadedChunks),
        error: canvas.getContext('webgl2').getError() };
    });
    const first = await cover();
    assert.notEqual(first.seed, oldSeed);
    assert.equal(first.profile?.generator, VEILREACH_GENERATOR);
    assert.equal(first.error, 0);
    const slot = V8_STORAGE_PREFIX + seeds.worldSlotKey(first.seed);
    const bytes = await page.evaluate(slot => localStorage.getItem(slot), slot);
    assert.ok(bytes);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), V8_ACTIVE_KEY), '1');
    let installation, priorInstallation;
    if (offline) {
      if (upgradeIndex >= 0) {
        priorInstallation = await inspectInstalledShell(page, previousTag);
        await page.evaluate(() => {
          navigator.serviceWorker.addEventListener('controllerchange', () => { window.__releasedShellUpdated = true; }, { once: true });
        });
        assetRoot = root;
        await page.evaluate(async () => {
          const registration = await navigator.serviceWorker.getRegistration();
          if (!registration) throw Error('Missing released service worker');
          await registration.update();
        });
        const updated = await page.waitForFunction(() => window.__releasedShellUpdated === true, null, { timeout: 120000 });
        await updated.dispose();
        await page.reload();
        await ready(true);
        assert.deepEqual(await cover(), first);
        assert.equal(await page.evaluate(slot => localStorage.getItem(slot), slot), bytes);
        assert.equal(await page.evaluate(key => localStorage.getItem(key), key), oldBytes);
      }
      installation = await inspectInstalledShell(page, currentTag);
      severNetwork = true;
      await context.setOffline(true);
    }
    await page.reload();
    await ready(true);
    if (offline) assert.equal(await page.evaluate(() => navigator.onLine), false);
    const reopened = await cover();
    assert.deepEqual(reopened.profile, first.profile);
    assert.equal(reopened.seed, first.seed);
    assert.equal(reopened.error, 0);
    assert.equal(await page.evaluate(slot => localStorage.getItem(slot), slot), bytes);
    let historicalReopened;
    if (scenario === 'historical-install') {
      assert.equal(await page.evaluate(key => localStorage.getItem(key), key), oldBytes);
      if (!await page.locator('#seedInput').isVisible()) await page.locator('#menu').click();
      await page.locator('#seedInput').fill(String(oldSeed));
      await page.locator('#switchWorld').click();
      const switched = await page.waitForFunction(seed => window.__mythwroughtTest?.m5ObservedPose()?.seed === seed,
        oldSeed, { timeout: 45000 });
      await switched.dispose();
      await ready(false);
      historicalReopened = await cover();
      assert.equal(historicalReopened.seed, oldSeed);
      assert.equal(historicalReopened.error, 0);
      assert.equal(await page.evaluate(point => window.__mythwroughtTest.block(...point), point), BLOCK.WOOD);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), key), oldBytes);
      assert.equal(await page.evaluate(slot => localStorage.getItem(slot), slot), bytes);
    }
    rows.push({ scenario, first, reopened, historicalReopened, priorInstallation, installation, saveSha256: digest(bytes) });
    await context.close();
  }
  assert.deepEqual(errors, []);
  if (offline) assert.ok(blockedOriginRequests.every(path => path === '/sw-m5.js'));
  const report = { release, chromium: browser.version(), rows, historicalSha256: digest(oldBytes),
    ...(upgradeIndex >= 0 ? { previousRelease } : {}),
    ...(offline ? { originResponsesSevered: true, blockedOriginRequests } : {}) };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
