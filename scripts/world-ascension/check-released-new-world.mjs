// Released New World and cold-reopen controls for later World Ascension admission.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const release = 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7';
assert.ok(process.argv[2], 'Pass the pinned release checkout');
const root = resolve(process.argv[2]);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [{ VoxelWorld, BLOCK }, seeds, { V8_STORAGE_PREFIX, V8_ACTIVE_KEY }, { VEILREACH_GENERATOR }] = await Promise.all([
  'voxel.mjs', 'seeds.mjs', 'manual-biomes/mountain-v8-isolated-storage.mjs', 'environment-ground.mjs'
].map(load));
const oldSeed = seeds.DEFAULT_WORLD_SEED, key = seeds.worldSlotKey(oldSeed), point = [4, 17, 5];
const legacy = new VoxelWorld(oldSeed);
assert.equal(legacy.set(...point, BLOCK.WOOD), true);
const oldBytes = JSON.stringify(legacy.save()), digest = value => createHash('sha256').update(value).digest('hex');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('Outside pinned release');
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'released-new-world');
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(resolve(root, 'package.json'))('playwright');
const url = 'http://127.0.0.1:' + server.address().port + '/?production-ui=1';
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [];
  for (const scenario of ['blank-install', 'historical-install']) {
    const context = await browser.newContext({ viewport: { width: 824, height: 392 }, serviceWorkers: 'block' });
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
    await page.reload();
    await ready(true);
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
    rows.push({ scenario, first, reopened, historicalReopened, saveSha256: digest(bytes) });
    await context.close();
  }
  assert.deepEqual(errors, []);
  const report = { release, chromium: browser.version(), rows, historicalSha256: digest(oldBytes) };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
