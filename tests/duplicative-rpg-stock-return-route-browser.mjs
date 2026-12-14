import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { worldSlotKey } from '../src/seeds.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { readRecordedQuestRows, readStockFrontierReceipts } from './helpers/duplicative-rpg-stock-receipts.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_RETURN_PROFILE: directory, DUPLICATIVE_RETURN_REPORT: output } = process.env;
const files = process.argv.slice(2);
assert.ok(directory && output && [4, 5].includes(files.length) && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [installed, hollow, upper, approach, resume] = await Promise.all(files.map(async file => JSON.parse(await readFile(file))));
assert.equal(installed.stage, 'stock Under the Crown progression and offline recovery verified');
const seed = installed.seed, generator = installed.reopened.profile.generator;
const release = resume?.release ?? installed.release;
for (const stage of [...hollow.tracks, upper, approach]) {
  assert.deepEqual([stage.seed, stage.generator], [seed, generator]);
  assert.equal(createHash('sha256').update(JSON.stringify(stage.route)).digest('hex'), stage.routeSha256);
  assert.ok(stage.forward.ok && stage.reverse.ok);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
page.setDefaultTimeout(420000);
const report = { seed, generator, release, hollowRelease: installed.release, stage: 'restore the completed stock Hollow quest', errors: [] };
const questId = 'discovery:quest:frontier-survey-return-route';
const readReceipts = lifetime => readStockFrontierReceipts(page, seed, lifetime, 'adventure:gleamstep-return-route');
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (test, arg, timeout = 420000) => page.waitForFunction(test, arg, { timeout, polling: 120 }).then(value => value.jsonValue());
const liveQuest = (status, stage) => wait(({ questId, status, stage }) => {
  const game = window.__mythwroughtTest, temporal = game?.duplicativeStatus();
  const value = game?.duplicativeActor(temporal?.player.id)?.quests?.[questId];
  return value?.status === status && value.stage === stage && value;
}, { questId, status, stage });
const pose = () => page.evaluate(() => window.__mythwroughtTest?.m5ObservedPose());
const state = () => page.evaluate(() => window.__mythwroughtTest?.duplicativeStatus());
const journal = page.getByRole('dialog', { name: 'Adventure Journal' });
const openJournal = () => page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
const closeJournal = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
async function verifyLiveJournal() {
  await openJournal();
  await journal.getByText('The Return Route', { exact: true }).waitFor();
  await closeJournal();
}
const openHelp = async () => {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
};
const closeHelp = async () => {
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
};
async function walk(route) {
  for (const point of overlandStops(route, [])) {
    report.groundStops.push({ point, reached: await walkStockStop(page, point, -1.15) });
    if (report.groundStops.length % 20 === 0) await saveReport();
  }
}
async function rideToLower({ x, z, lower, upper }, descendAtRim = false) {
  // The upper wind column is approached over open air. Release forward at the actual column.
  await page.evaluate(({ x, z }) => {
    document.activeElement?.blur();
    const game = window.__mythwroughtTest, p = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x - p.x, z - p.z), -.22);
  }, { x, z });
  await page.keyboard.down('w');
  try {
    const present = await page.evaluate(({ x, z, upper, descendAtRim }) => new Promise(resolve => {
      const until = performance.now() + 180000;
      function watch() {
        const p = window.__mythwroughtTest.m5ObservedPose(), arrived = Math.hypot(p.x - x, p.z - z) < .16;
        if (arrived || performance.now() > until) {
          document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
          // The stock descent input belongs to the frame in which the player
          // reaches the open lip. Later browser round trips can let gravity
          // carry the player below the original witnessed crossing first.
          const atRim = arrived && Math.abs(p.feet - upper) < .4;
          if (descendAtRim && atRim) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
            document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true }));
          }
          resolve({ arrived, atRim, pose: p });
          return;
        }
        requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    }), { x, z, upper, descendAtRim });
    assert.ok(present.arrived && (!descendAtRim || present.atRim), JSON.stringify({ x, z, at: present.pose }));
  } finally { await page.keyboard.up('w'); }
  const before = await pose();
  if (!descendAtRim && before.feet < upper - .4) {
    await page.keyboard.press('Space');
    await wait(upper => window.__mythwroughtTest.m5ObservedPose().feet > upper - .04, upper);
  }
  // Confirm an accepted downward step before waiting for the complete descent.
  // With software rendering the first press can be sampled before the ride reaches its upper stop.
  let descending = descendAtRim;
  for (let attempt = 0; attempt < 3 && !descending; attempt++) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Space');
    try {
      await wait(height => window.__mythwroughtTest.m5ObservedPose().feet < height - .5, upper, 12000);
      descending = true;
    } catch (error) {
      if (error.name !== 'TimeoutError' || attempt === 2) throw error;
    }
  }
  return wait(({ x, z, lower }) => {
    const p = window.__mythwroughtTest.m5ObservedPose();
    return p.onGround && Math.abs(p.feet - lower) < .03 && Math.hypot(p.x - x, p.z - z) < .32 && p;
  }, { x, z, lower });
}
page.on('pageerror', error => report.errors.push(error.message));
try {
  const stockUrl = origin + '?alpha-preview&frontier-qualification=hollow-lanterncap';
  await context.setOffline(true);
  assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  const original = await wait(({ seed, generator, revision }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile(), current = game?.duplicativeStatus();
    return profile?.seed === seed && profile.generator === generator && current?.revision === revision &&
      game.m5ObservedPose()?.onGround && current;
  }, { seed, generator, revision: resume?.revision ?? installed.reopened.temporal.revision });
  assert.deepEqual(original.original, installed.reopened.temporal.original);
  const oldSlot = worldSlotKey(179), historical = await page.evaluate(key => localStorage.getItem(key), oldSlot);
  assert.ok(historical);
  const vents = await page.evaluate(async ({ generator, seed }) => {
    const { FourRegionWorld, fourRegionProfile } = await import('/src/manual-biomes/profile-world.mjs');
    const { gleamstepVent } = await import('/src/veilreach-expansion/windcut-lift.mjs');
    const ravine = new FourRegionWorld(seed, fourRegionProfile(seed, generator)).celestialFrontierRavine;
    return [-1, 1].map((side, index) => ({ ...gleamstepVent(ravine, side), lower: ravine.launches[index] }));
  }, { seed, generator });
  await openHelp();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await closeHelp();
  report.groundStops = [];
  if (resume) {
    assert.deepEqual([resume.seed, resume.quests[questId]], [seed, await liveQuest('active', 1)]);
    const south = await pose();
    assert.ok(south.onGround && Math.abs(south.feet - vents[1].lower) < .025 &&
      Math.hypot(south.x - vents[1].x, south.z - vents[1].z) < .32);
    const receipts = await readReceipts(original.player.id);
    assert.equal(receipts.length, 2);
    assert.equal(receipts[1].claim, 'gleamstep-north-to-south');
    report.resume = { revision: original.revision, south, receipts };
  } else {
    await openJournal();
    await journal.getByRole('button', { name: 'Begin The Return Route', exact: true }).tap();
    await liveQuest('active', 0);
    await closeJournal();
    report.stage = 'return through the original Hollow passage and Windcut lift';
    await saveReport();
    for (const track of hollow.tracks.toReversed()) await walk(track.route.toReversed());
    await walk(upper.route.toReversed());
    report.stage = 'descend the original Windcut lift';
    await saveReport();
    report.windcutLanding = await rideToLower(upper.lift);
    await walkStockStop(page, approach.route[0].map((value, axis) => value + (axis === 1 ? 0 : .5)), -1.15);
    report.stage = 'walk the original surface to the north Gleamstep vent';
    await saveReport();
    await walk(approach.route);
    await walkStockStop(page, [vents[0].x, vents[0].lower, vents[0].z], -.22);
  }
  report.landings = [];
  for (const [index, from] of vents.entries()) {
    if (resume && index === 0) continue;
    report.stage = index === 0 ? 'cross from the original north vent' : 'cross from the original south vent';
    await verifyLiveJournal();
    await saveReport();
    const to = vents[1 - index];
    await page.evaluate(yaw => {
      document.activeElement?.blur();
      window.__mythwroughtTest.setOrientation(yaw, -.22);
    }, index === 0 ? 0 : Math.PI);
    await page.keyboard.press('Space');
    await wait(upper => window.__mythwroughtTest.m5ObservedPose().feet >= upper - .002, from.upper);
    report.stage = 'descend at the opposite original vent';
    await saveReport();
    report.landings.push(await rideToLower(to, true));
    report.stage = 'verify the original crossing receipt';
    await saveReport();
    await liveQuest(index === 0 ? 'active' : 'ready', 1);
  }
  await openJournal();
  await journal.getByRole('button', { name: 'Complete The Return Route', exact: true }).tap();
  report.completed = await liveQuest('completed', 1);
  await closeJournal();
  await openHelp();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  report.saved = await state();
  report.receipts = await readReceipts(original.player.id);
  assert.deepEqual(report.receipts.map(row => row.claim),
    [questId, 'gleamstep-north-to-south', 'gleamstep-south-to-north', questId + ':complete']);
  report.completedReturn = report.completed;
  report.returnReceipts = (await readRecordedQuestRows(page, seed, questId)).map(row => row.receipt);
  assert.deepEqual(report.returnReceipts.map(({ provenance: { source, claim, revision } }) => [source, claim, revision]),
    report.receipts.map(({ source, claim, revision }) => [source, claim, revision]));
  assert.ok(report.returnReceipts.every(({ provenance }) => provenance.ledger === 'gi2:adventure:gleamstep-return-route'));
  assert.deepEqual(report.returnReceipts[2].outcome.evidence, report.receipts[2].outcome);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  assert.deepEqual(await liveQuest('completed', 1), report.completed);
  assert.equal((await state()).revision, report.saved.revision);
  report.reopened = await page.evaluate(() => ({ temporal: window.__mythwroughtTest.duplicativeStatus(),
    profile: window.__mythwroughtTest.fourBiomeProfile(), offline: !navigator.onLine }));
  assert.deepEqual(await readReceipts(original.player.id), report.receipts);
  assert.deepEqual((await readRecordedQuestRows(page, seed, questId)).map(row => row.receipt), report.returnReceipts);
  assert.equal(report.reopened.offline, true);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), oldSlot), historical);
  assert.deepEqual(report.errors, []);
  report.stage = resume ? 'stock Return Route resumed at the original south landing and recovered offline' :
    'stock Return Route completed on both original crossings and recovered offline';
} catch (error) {
  report.failure = error.message;
  report.pose = await pose().catch(() => null);
  throw error;
} finally {
  await saveReport();
  await context.close();
}
