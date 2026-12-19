import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { aimStockVoxel, overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { readStockFrontierReceipts } from './helpers/duplicative-rpg-stock-receipts.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_HANDCRAFT_PROFILE: directory, DUPLICATIVE_HANDCRAFT_WITNESS: witnessPath,
  DUPLICATIVE_HANDCRAFT_ROUTE: routePath, DUPLICATIVE_HANDCRAFT_REPORT: output,
  DUPLICATIVE_HANDCRAFT_RELEASE: release } = process.env;
assert.ok(directory && witnessPath && routePath && output && release && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [witness, course] = await Promise.all([witnessPath, routePath].map(async path => JSON.parse(await readFile(path))));
assert.equal(witness.stage, 'stock original gathering, health death, duplicate owner outcomes and offline recovery verified');
assert.deepEqual([course.seed, course.generator], [witness.seed, witness.saved.original.generator]);
for (const leg of course.legs) {
  assert.equal(createHash('sha256').update(JSON.stringify(leg.route)).digest('hex'), leg.routeSha256);
  assert.ok(leg.forward.ok && leg.reverse.ok);
}
const fiber = 'artifice:material:plant-fiber', cordage = 'artifice:material:cordage', recipe = 'artifice:recipe:cordage';
assert.equal(witness.recoveredAcquisitions.current.inventory[fiber].count, 1);

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const report = { release, seed: course.seed, stage: 'upgrade a copy of the completed duplicate-acquisition install', errors: [], harvests: [] };
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
let page;
try {
  const tracks = context.pages();
  page = await context.newPage();
  await Promise.all(tracks.map(tab => tab.close()));
  page.setDefaultTimeout(240000);
  page.on('pageerror', error => report.errors.push(error.message));
  await save();

  const wait = (predicate, data) => page.waitForFunction(predicate, data, { timeout: 240000, polling: 120 }).then(handle => handle.jsonValue());
  const stock = (item, expected) => wait(({ item, expected, seed }) => {
    const game = window.__mythwroughtTest;
    const state = game?.duplicativeStatus();
    const actor = state && game.duplicativeActor(state.player.id);
    const pose = game?.m5ObservedPose();
    return state?.original.seed === seed && actor?.inventory[item]?.count === expected && state.inventory[item] === expected &&
      pose?.onGround && { state, actor, pose };
  }, { item, expected, seed: course.seed });
  const openAdvanced = async () => {
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  };
  await context.setOffline(true);
  assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), witness.release);
  assert.equal((await stock(fiber, 1)).state.revision, witness.saved.revision);
  const originalClaims = () => Promise.all([1, 2].map(lifetime => readStockFrontierReceipts(page, course.seed, lifetime)));
  report.originalClaims = await originalClaims();
  for (const rows of report.originalClaims) {
    assert.equal(rows.length, 1);
    assert.equal(rows[0].source, 'harvest:foraging:gleamstep-rush');
    assert.deepEqual(rows[0].outcome.cell, [421, 167, 275]);
    assert.equal(rows[0].outcome.itemId, fiber);
    assert.equal(rows[0].outcome.quantity, 1);
  }
  await context.setOffline(false);
  await openAdvanced();
  await page.locator('#checkGameUpdate').tap();
  await page.waitForURL(url => url.searchParams.has('mw-refresh'), { waitUntil: 'domcontentloaded' });
  await wait(async expected => {
    const controller = navigator.serviceWorker.controller;
    if (!controller) return false;
    const message = new MessageChannel();
    return new Promise(resolve => {
      const timer = setTimeout(() => { message.port1.close(); resolve(false); }, 1000);
      message.port1.onmessage = event => {
        clearTimeout(timer);
        message.port1.close();
        resolve(event.data === expected);
      };
      controller.postMessage('mythwrought-worker-release', [message.port2]);
    });
  }, release);
  await wait(async expected => {
    const cache = await caches.open('mythwrought-m5-shell-' + expected);
    const html = await cache.match(new URL('/', location.href));
    return html?.ok && (await html.text()).includes(`data-mw-release="${expected}"`);
  }, release);
  const online = new URL(origin);
  online.searchParams.set('alpha-preview', '');
  online.searchParams.set('mw-refresh', release);
  await page.goto(online.href, { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  assert.equal((await stock(fiber, 1)).state.revision, witness.saved.revision);
  await context.setOffline(true);
  const previous = page;
  page = await context.newPage();
  await previous.close();
  page.setDefaultTimeout(240000);
  page.on('pageerror', error => report.errors.push(error.message));
  assert.ok((await page.goto(origin + '?alpha-preview&offline-check=craft', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  report.upgraded = await stock(fiber, 1);
  assert.equal(report.upgraded.state.revision, witness.saved.revision);
  assert.deepEqual(await originalClaims(), report.originalClaims);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();

  report.stage = 'gather two additional original rushes through stock Mine';
  await save();
  for (const [index, leg] of course.legs.entries()) {
    const stops = [];
    for (const point of overlandStops(leg.route, [])) stops.push({ point, reached: await walkStockStop(page, point) });
    await aimStockVoxel(page, leg.cell, .32);
    await page.locator('#dig').tap();
    report.harvests.push({ cell: leg.cell, stops, ...await stock(fiber, index + 2) });
    await save();
  }
  report.stage = 'craft and confirm the original Cordage recipe';
  await save();
  await openAdvanced();
  const inventory = page.locator('#frontierInventory');
  await inventory.getByRole('button', { name: 'Craft Cordage', exact: true }).tap();
  await inventory.getByText('Crafted Cordage.', { exact: true }).waitFor();
  report.crafted = await stock(cordage, 1);
  assert.equal(report.crafted.actor.inventory[fiber], undefined);
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.reopened = await stock(cordage, 1);
  assert.deepEqual(report.reopened.actor.inventory, report.crafted.actor.inventory);

  report.recorded = await page.evaluate(async ({ seed, recipe }) => {
    const [{ openCheckpointStore }, { LifetimeRecording }] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
    try {
      const saved = await store.load(String(seed));
      const cursor = new LifetimeRecording(saved.state.active, false).cursor();
      for (let row; (row = cursor.read());) {
        if (row.receipt?.provenance?.source === recipe) return row;
      }
      return null;
    } finally { store.close(); }
  }, { seed: course.seed, recipe });
  assert.equal(report.recorded.receipt.operation, 'frontier-handcraft');
  assert.equal(report.recorded.receipt.provenance.ledger, 'gi2:frontier-gathering');
  assert.deepEqual(report.recorded.receipt.inventory, [[fiber, null], [cordage, { count: 1 }]]);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(report.errors, []);
  report.stage = 'original handcraft receipt and item consumption recovered offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
