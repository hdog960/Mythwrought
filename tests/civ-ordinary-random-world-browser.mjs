import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const origin = process.env.VEILREACH_ORIGIN;
const output = process.env.CIV_ORDINARY_RANDOM_REPORT;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const { chromium } = createRequire(import.meta.url)('playwright');
const { CIV_ORDINARY_CHROMIUM_PROFILE: directory, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
const viewport = { viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true };
const browser = directory ? null : await chromium.launch({ executablePath });
const context = directory ? await chromium.launchPersistentContext(directory, { executablePath, ...viewport }) : await browser.newContext(viewport);
const open = context.pages();
const page = await context.newPage();
await Promise.all(open.map(tab => tab.close()));
const historical = [179, 180, -743, 19, -88, 27051, 27193].map(seed =>
  [worldSlotKey(seed), JSON.stringify({ schema: 1, seed, edits: [] })]);
const report = { stage: 'install', errors: [] };
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());

try {
  await page.addInitScript(({ historical, selected }) => {
    if (localStorage.getItem(selected) !== null) return;
    localStorage.setItem(selected, '179');
    for (const [key, value] of historical) localStorage.setItem(key, value);
  }, { historical, selected: SELECTED_SEED_KEY });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'ordinary New World with the browser random generator';
  await save();
  const started = performance.now();
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  const created = await page.waitForFunction(occupied => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    if (!profile || occupied.includes(profile.seed) || status?.enabled !== true || !status.saveLease) return false;
    if (document.querySelector('#scene').dataset.mobWriter !== 'active') return false;
    return { seed: profile.seed, generator: profile.generator, status, spawn: game.m5ObservedPose(),
      village: game.ordinaryVillageAcceptance(), offline: !navigator.onLine };
  }, [179, 180, -743, 19, -88, 27051, 27193], { timeout: 480000 }).then(handle => handle.jsonValue());
  report.creationMilliseconds = Math.round(performance.now() - started);
  assert.ok(created.offline && created.spawn.onGround && !created.spawn.creative);
  assert.deepEqual([created.village.site, created.village.citizens, created.village.tradeAvailable], [null, [], false]);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => [key, localStorage.getItem(key)]),
    historical.map(([key]) => key)), historical);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'stock random Survival world created offline', created });
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
  await browser?.close();
}
