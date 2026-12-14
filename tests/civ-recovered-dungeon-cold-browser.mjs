import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { worldSlotKey } from '../src/seeds.mjs';

const [creationPath, graph, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_ORDINARY_CHROMIUM_PROFILE: directory } = process.env;
assert.ok(creationPath && /^fd1:[a-f0-9]{16}$/.test(graph) && output && directory && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const creation = JSON.parse(await readFile(creationPath));
const { seed, generator } = creation.created;
assert.equal(creation.stage, 'stock Survival world created offline after a controlled random draw');
assert.equal(creation.replayedDraws, 1);
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
const report = { stage: 'open the accepted stock world offline', seed, generator, graph, errors: [] };
page.on('pageerror', error => report.errors.push(error.message));
const write = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
async function observe(response) {
  assert.ok(response?.fromServiceWorker());
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('content'), creation.release);
  return page.waitForFunction(({ seed, generator, graph, save, historical }) => {
    const test = window.__mythwroughtTest, profile = test?.fourBiomeProfile();
    const source = test?.forgottenDepthsSource?.(), pose = test?.m5ObservedPose();
    if (profile?.seed !== seed || profile.generator !== generator || source?.graph !== graph ||
        !pose?.onGround || pose.creative || document.querySelector('#scene').dataset.mobWriter !== 'active') return false;
    return { source, pose, save: localStorage.getItem(save), historical: localStorage.getItem(historical), offline: !navigator.onLine };
  }, { seed, generator, graph, save: V8_STORAGE_PREFIX + worldSlotKey(seed), historical: worldSlotKey(179) }, { timeout: 240000 })
    .then(handle => handle.jsonValue());
}
try {
  await write();
  await context.setOffline(true);
  const before = await observe(await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }));
  assert.deepEqual(JSON.parse(before.save), { schema: 1, seed, edits: [] });
  assert.deepEqual(JSON.parse(before.historical), { schema: 1, seed: 179, edits: [] });
  assert.ok(before.offline);
  assert.deepEqual(await observe(await page.reload({ waitUntil: 'domcontentloaded' })), before);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'exact dungeon source and stock world recovered offline', release: creation.release, before });
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await context.close();
}
