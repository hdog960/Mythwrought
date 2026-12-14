import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_CRAFT_REPLAY_PROFILE: profile, DUPLICATIVE_CRAFT_REPLAY_WITNESS: witnessPath,
  DUPLICATIVE_CRAFT_REPLAY_REPORT: output } = process.env;
assert.ok(profile && witnessPath && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const witness = JSON.parse(await readFile(witnessPath));
assert.equal(witness.stage, 'original handcraft receipt and item consumption recovered offline');
const item = 'artifice:material:cordage';
const fiber = 'artifice:material:plant-fiber';
assert.equal(witness.recorded.receipt.operation, 'frontier-handcraft');
assert.deepEqual(witness.recorded.receipt.inventory, [[fiber, null], [item, { count: 1 }]]);
const target = witness.recorded.at;
const context = await chromium.launchPersistentContext(profile, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
let page = await context.newPage();
await Promise.all(context.pages().filter(other => other !== page).map(other => other.close()));
const report = { release: witness.release, seed: witness.seed, stage: 'cold reopen the original Cordage receipt', errors: [] };
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const setup = () => {
  page.on('pageerror', error => report.errors.push(error.message));
  page.setDefaultTimeout(360000);
};
setup();
const wait = (predicate, arg, timeout = 360000) => page.waitForFunction(predicate, arg, { timeout, polling: 150 }).then(handle => handle.jsonValue());
const open = async () => {
  assert.ok((await page.goto(origin + '?alpha-preview&offline-check=history-craft', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), witness.release);
};
const temporal = life => wait(life => {
  const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
  return state?.player.id === life && game?.m5ObservedPose()?.onGround && state;
}, life);
const both = () => wait(({at,item}) => {
  const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
  const prior = game?.duplicativeActor(2), current = game?.duplicativeActor(3);
  return state?.statistics.currentTime >= at && prior?.inventory[item]?.count === 1 && current && { state, prior, current };
}, { at: target, item }, 1800000);
await context.setOffline(true);
try {
  await open();
  report.original = await wait(item => {
    const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
    return state?.player.id === 2 && state.inventory[item] === 1 && game.duplicativeActor(2)?.inventory[item]?.count === 1 &&
      game.m5ObservedPose().onGround && state;
  }, item);
  assert.equal(report.original.revision, witness.reopened.state.revision);
  assert.equal(report.original.inventory[item], 1);
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  report.stage = 'end the crafting lifetime through original stock combat';
  report.hostile = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('goblin', { freeze: false }));
  await save();
  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 360000 });
  await page.locator('#closeHelp').tap();
  assert.ok((await navigation)?.fromServiceWorker());
  report.afterDeath = await temporal(3);
  assert.equal(report.afterDeath.statistics.historicalLives, 2);
  assert.deepEqual(report.afterDeath.inventory, {});
  assert.deepEqual(report.afterDeath.original, report.original.original);
  assert.ok(report.afterDeath.statistics.discoveredColumns >= report.original.statistics.discoveredColumns);
  report.stage = 'play the sealed original handcraft outcome in the next lifetime';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.projected = await both();
  assert.equal(report.projected.prior.inventory[fiber], undefined);
  assert.deepEqual(report.projected.current.inventory, {});
  assert.deepEqual(report.projected.state.inventory, {});
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  report.saved = await temporal(3);
  const oldPage = page;
  page = await context.newPage();
  await oldPage.close();
  setup();
  await open();
  report.recovered = await both();
  assert.equal(report.recovered.state.revision, report.saved.revision);
  assert.deepEqual(report.recovered.prior.inventory, report.projected.prior.inventory);
  assert.deepEqual(report.recovered.current.inventory, {});
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(report.errors, []);
  report.stage = 'historical original Cordage restored only to the recorded actor after offline reload';
} catch (error) {
  report.failure = String(error.message ?? error);
  throw error;
} finally {
  await save();
  await context.close();
}
