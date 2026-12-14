import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_STOCK_REPORT: output, DUPLICATIVE_STOCK_PROFILE: directory,
  DUPLICATIVE_STOCK_MODE: mode = 'duplicative-rpg', DUPLICATIVE_STOCK_SEED: seedText = '1775983142' } = process.env;
const seed = Number(seedText);
assert.ok(directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(['freeplay', 'rpg', 'duplicative-rpg'].includes(mode) && seed === (seed | 0));

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const previousTabs = context.pages();
const page = await context.newPage();
await Promise.all(previousTabs.map(tab => tab.close()));
page.setDefaultTimeout(180000);
const report = { stage: 'install exact Alpha package', mode, seed, errors: [], confirmations: [] };
const historical = JSON.stringify({ schema: 1, seed: 179, edits: [] });
const occupied = [180, -743, 19, -88, 27051, 27193].filter(value => value !== seed).map(value =>
  [worldSlotKey(value), JSON.stringify({ schema: 1, seed: value, edits: [] })]);
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (test, arg) => page.waitForFunction(test, arg, { timeout: 240000, polling: 90 }).then(handle => handle.jsonValue());
const modeReady = () => wait(mode => {
  const game = window.__mythwroughtTest;
  const pose = game?.m5ObservedPose();
  const selected = document.querySelector('#scene')?.dataset.gameMode;
  const profile = game?.fourBiomeProfile();
  return selected === mode && pose?.onGround && profile && { pose, profile, mode: selected, flight: game.flightInfo(),
    temporal: game.duplicativeStatus() };
}, mode);
const historicalBytes = () => page.evaluate(key => localStorage.getItem(key), worldSlotKey(179));
page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
page.on('dialog', dialog => {
  report.confirmations.push(dialog.message());
  void dialog.accept();
});

try {
  await page.addInitScript(({ selection, oldSlot, historical, occupied, seed }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(oldSlot, historical);
    for (const [key, bytes] of occupied) localStorage.setItem(key, bytes);
    const draw = crypto.getRandomValues.bind(crypto);
    let sampled = false;
    crypto.getRandomValues = values => {
      if (sampled || !(values instanceof Int32Array) || values.length !== 1) return draw(values);
      sampled = true;
      values[0] = seed;
      return values;
    };
  }, { selection: SELECTED_SEED_KEY, oldSlot: worldSlotKey(179), historical, occupied, seed });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  assert.equal(await historicalBytes(), historical);
  report.stage = 'create through the stock New World menu while offline';
  await save();
  await page.locator('#menu').tap();
  const selection = page.getByLabel('New world mode');
  assert.deepEqual(await selection.locator('option').allTextContents(), ['Freeplay', 'RPG', 'Duplicative RPG']);
  assert.equal(await selection.inputValue(), 'rpg');
  await selection.selectOption(mode);
  await page.locator('#newWorld').tap();
  report.created = await modeReady();
  assert.equal(report.created.profile.seed, seed);
  assert.equal(report.confirmations.length, 1);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await historicalBytes(), historical);
  assert.equal(report.created.flight.creativeEnabled, mode === 'freeplay');
  assert.equal(report.created.flight.active, false);

  if (mode === 'duplicative-rpg') {
    report.stage = 'verify stock temporal admission, movement and offline recovery';
    await save();
    const initial = report.created.temporal;
    assert.equal(initial.statistics.materializedColumns, 9);
    assert.equal(initial.statistics.historicalLives, 0);
    assert.equal(await page.evaluate(({ x, y, z }) => window.__mythwroughtTest.block(Math.floor(x) + 2, Math.floor(y) - 1, Math.floor(z)),
      initial.player.pose), 0);
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await page.locator('#miniMapButton').tap();
    await page.getByText('DISCOVERED COLUMNS', { exact: true }).waitFor();
    await page.locator('#closeExploration').tap();
    await page.keyboard.down('w');
    try {
      await wait(x => window.__mythwroughtTest?.duplicativeStatus()?.statistics.materializedColumns > 9 &&
        window.__mythwroughtTest.m5ObservedPose().z < x -.75, initial.player.pose.z);
    } finally { await page.keyboard.up('w'); }
    await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
    report.saved = await page.evaluate(() => window.__mythwroughtTest.duplicativeStatus());
    assert.ok(report.saved.revision > initial.revision);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.temporal.revision, report.saved.revision);
    assert.deepEqual(report.reopened.temporal.original, report.saved.original);
    assert.ok(report.reopened.temporal.statistics.discoveredColumns >= report.saved.statistics.discoveredColumns);
    assert.equal(await historicalBytes(), historical);
  } else {
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.profile.seed, seed);
    assert.equal(report.reopened.flight.creativeEnabled, mode === 'freeplay');
    assert.equal(await historicalBytes(), historical);
  }
  assert.deepEqual(report.errors, []);
  report.stage = 'stock mode creation, installed cold reload and original save preservation verified';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
