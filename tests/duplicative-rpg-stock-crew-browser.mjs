import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { worldSlotKey } from '../src/seeds.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { readRecordedQuestRows, readStockFrontierReceipts } from './helpers/duplicative-rpg-stock-receipts.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_CREW_PROFILE: directory, DUPLICATIVE_CREW_REPORT: output } = process.env;
const [returnPath, coursePath] = process.argv.slice(2);
assert.ok(returnPath && coursePath && directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [prior, course] = await Promise.all([returnPath, coursePath].map(path => readFile(path).then(JSON.parse)));
const { seed, generator, vent } = course;
assert.ok(course.unchanged && course.legs.length === 3 && prior.completedReturn.status === 'completed');
assert.deepEqual([prior.seed, prior.reopened.profile.generator], [seed, generator]);
for (const { route, routeSha256, forward, reverse } of course.legs) {
  assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
  assert.ok(forward.ok && reverse.ok);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
page.setDefaultTimeout(300000);
const release = prior.release;
const questId = 'discovery:quest:frontier-survey-crew-cordage';
const returnQuest = 'discovery:quest:frontier-survey-return-route';
const fiber = 'artifice:material:plant-fiber', cordage = 'artifice:material:cordage';
const report = { seed, generator, release, stage: 'recover the original completed Return Route', arrivals: [], harvests: [], errors: [] };
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 300000, polling: 120 }).then(value => value.jsonValue());
const journal = page.getByRole('dialog', { name: 'Adventure Journal' });
const openJournal = () => page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
const closeJournal = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
const history = () => page.evaluate(key => localStorage.getItem(key), worldSlotKey(179));
const state = (id, count, quest, progress) => wait(({ seed, id, count, quest, progress }) => {
  const game = window.__mythwroughtTest, temporal = game?.duplicativeStatus();
  if (temporal?.original.seed !== seed || temporal.paused) return false;
  const actor = game.duplicativeActor(temporal.player.id), pose = game.m5ObservedPose();
  const recorded = quest && actor?.quests?.[quest];
  return pose?.onGround && (!id || actor?.inventory?.[id]?.count === count) && (!quest || recorded?.status === progress) &&
    { temporal, actor, pose, offline: !navigator.onLine };
}, { seed, id, count, quest, progress });
page.on('pageerror', error => report.errors.push(error.message));

try {
  await saveReport();
  await context.setOffline(true);
  const url = origin + '?alpha-preview&frontier-qualification=hollow-lanterncap';
  assert.ok((await page.goto(url, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  const oldWorld = await history();
  assert.ok(oldWorld);
  report.start = await state(null, null, returnQuest, 'completed');
  assert.deepEqual(report.start.temporal.original, prior.reopened.temporal.original);
  assert.equal(report.start.temporal.revision, prior.reopened.temporal.revision);
  assert.ok(Math.hypot(report.start.pose.x - vent.x, report.start.pose.z - vent.z) < .32 && report.start.pose.feet === vent.lower);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await openJournal();
  await journal.getByRole('button', { name: 'Begin A Line for the Next Crew', exact: true }).tap();
  await state(null, null, questId, 'active');
  await closeJournal();

  report.stage = 'ride the original north updraft and step onto its upper bank';
  await saveReport();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Space');
  report.updraft = await wait(({ vent }) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.feet >= vent.upper - .025 && Math.hypot(pose.x - vent.x, pose.z - vent.z) < .32 && pose;
  }, { vent });
  const [liftX, liftY, liftZ] = course.exit;
  report.arrivals.push(await walkStockStop(page, [liftX + .5, liftY, liftZ + .5], -.12));

  report.stage = 'harvest three original crew rush plants through stock Mine';
  await saveReport();
  for (const [index, { route, cell, aim }] of course.legs.entries()) {
    const stops = [];
    for (const point of overlandStops(route, [])) stops.push({ point, reached: await walkStockStop(page, point) });
    await page.evaluate(([x, y, z]) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      const dx = x - pose.x, dz = z - pose.z;
      game.setOrientation(Math.atan2(dx, dz), Math.atan2(y - pose.feet - 1.55, Math.hypot(dx, dz)));
    }, aim);
    await page.locator('#dig').tap();
    const gathered = await state(fiber, index + 1, questId, 'active');
    assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
    report.harvests.push({ cell, stops, gathered });
    await saveReport();
  }

  report.stage = 'craft original Cordage and complete the stock Journal quest';
  await saveReport();
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  const inventory = page.locator('#frontierInventory');
  await inventory.getByRole('button', { name: 'Craft Cordage', exact: true }).tap();
  await inventory.getByText('Crafted Cordage.', { exact: true }).waitFor();
  assert.equal((await state(cordage, 1)).actor.inventory[fiber], undefined);
  await page.locator('#closeHelp').tap();
  await state(cordage, 1, questId, 'ready');
  await openJournal();
  await journal.getByRole('button', { name: 'Complete A Line for the Next Crew', exact: true }).tap();
  await state(cordage, 1, questId, 'completed');
  await closeJournal();
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  report.saved = await state(cordage, 1, questId, 'completed');
  const generation = 'adventure:gleamstep-crew-cordage';
  report.ownerReceipts = await readStockFrontierReceipts(page, seed, report.saved.temporal.player.id, generation);
  report.recorded = await readRecordedQuestRows(page, seed, questId);
  assert.deepEqual(report.ownerReceipts.map(row => row.revision), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(report.recorded.map(({ receipt }) => [receipt.provenance.source, receipt.provenance.claim, receipt.provenance.revision]),
    report.ownerReceipts.map(({ source, claim, revision }) => [source, claim, revision]));
  assert.ok(report.recorded.every(({ receipt }) => receipt.provenance.ledger === 'gi2:' + generation));
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.reopened = await state(cordage, 1, questId, 'completed');
  assert.ok(report.reopened.offline);
  assert.deepEqual(report.reopened.actor.quests, report.saved.actor.quests);
  assert.deepEqual(report.reopened.actor.inventory, report.saved.actor.inventory);
  assert.deepEqual(report.reopened.temporal.original, report.saved.temporal.original);
  assert.equal(report.reopened.temporal.revision, report.saved.temporal.revision);
  assert.deepEqual(await readStockFrontierReceipts(page, seed, report.saved.temporal.player.id, generation), report.ownerReceipts);
  assert.deepEqual(await readRecordedQuestRows(page, seed, questId), report.recorded);
  assert.equal(await history(), oldWorld);
  assert.deepEqual(report.errors, []);
  report.stage = 'stock Crew Cordage progression and offline recovery verified';
} catch (error) {
  report.failure = error.message;
  report.diagnostic = await page.evaluate(() => ({ pose: window.__mythwroughtTest?.m5ObservedPose(),
    temporal: window.__mythwroughtTest?.duplicativeStatus(), notice: document.querySelector('#notice')?.textContent })).catch(() => null);
  throw error;
} finally {
  await saveReport();
  await context.close();
}
