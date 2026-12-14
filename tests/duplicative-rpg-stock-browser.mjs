import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { GLEAMSTEP_RUSH_ID } from '../src/veilreach/flora.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_STOCK_REPORT: output, DUPLICATIVE_STOCK_PROFILE: directory,
  DUPLICATIVE_STOCK_MODE: mode = 'duplicative-rpg', DUPLICATIVE_STOCK_SEED: seedText = '1775983142',
  DUPLICATIVE_STOCK_DAMAGE_FIXTURE: damageFixture, DUPLICATIVE_STOCK_GROUND: groundFile,
  DUPLICATIVE_STOCK_UPPER: upperFile, DUPLICATIVE_STOCK_RESUME: resumeFile,
  DUPLICATIVE_STOCK_BUILD: verifyBuild } = process.env;
const seed = Number(seedText);
assert.ok(directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(['freeplay', 'rpg', 'duplicative-rpg'].includes(mode) && seed === (seed | 0));
assert.equal(Boolean(groundFile), Boolean(upperFile));
assert.ok(!verifyBuild || verifyBuild === '1' && mode === 'duplicative-rpg' && !groundFile && !damageFixture);
const journey = groundFile && await Promise.all([groundFile, upperFile].map(async file => JSON.parse(await readFile(file))));
const resume = resumeFile && JSON.parse(await readFile(resumeFile));
if (resume) {
  assert.ok(journey && resume.seed === seed && resume.mode === mode && resume.firstGather && resume.healthBeforeReset);
  assert.deepEqual(resume.errors, []);
}
if (journey) {
  assert.equal(mode, 'duplicative-rpg');
  for (const stage of journey) {
    assert.equal(stage.seed, seed);
    assert.equal(createHash('sha256').update(JSON.stringify(stage.route)).digest('hex'), stage.routeSha256);
    assert.ok(stage.forward.ok && stage.reverse.ok);
  }
}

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

const plantFiber = 'artifice:material:plant-fiber';
async function walkToResource(index) {
  const [ground, upper] = journey;
  const field = index === 1 ? 'firstWalk' : 'secondWalk';
  report.stage = `stock walk and original updraft for lifetime ${index}`;
  report[field] = [];
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  if (index === 1) await wait(() => window.__mythwroughtTest.duplicativeStatus().statistics.currentTime >= 25000000);
  await save();
  const recordStop = async point => {
    report[field].push({ point, reached: await walkStockStop(page, point, -1.15) });
    if (report[field].length % 20 === 0) await save();
  };
  for (const point of overlandStops(ground.route, [])) await recordStop(point);
  const { x, z, lower, upper: crown } = upper.lift;
  await recordStop([x, lower, z]);
  await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.22));
  await page.keyboard.press('Space');
  await wait(crown => window.__mythwroughtTest.m5ObservedPose().feet >= crown - .04, crown);
  await recordStop(upper.exit);
  for (const point of overlandStops(upper.route, [])) await recordStop(point);
  const block = await page.evaluate(([x, y, z]) => window.__mythwroughtTest.block(x, y, z), upper.resource);
  assert.equal(block, GLEAMSTEP_RUSH_ID);
  await aimAtBlock(upper.resource, .32);
  report.stage = `gather through the canonical owner in lifetime ${index}`;
  await save();
  await page.locator('#dig').tap();
  return wait(item => {
    const game = window.__mythwroughtTest;
    const state = game.duplicativeStatus();
    const actor = game.duplicativeActor(state.player.id);
    return actor?.inventory[item]?.count === 1 && state.inventory[item] === 1 && state;
  }, plantFiber);
}

function aimAtBlock([x, y, z], height = .5) {
  return page.evaluate(({ x, y, z, height }) => {
    const game = window.__mythwroughtTest;
    const pose = game.m5ObservedPose();
    const dx = x + .5 - pose.x, dz = z + .5 - pose.z;
    game.setOrientation(Math.atan2(dx, dz), Math.atan2(y + height - pose.feet - 1.55, Math.hypot(dx, dz)));
  }, { x, y, z, height });
}

async function acceptedRush(lifetime) {
  const witness = await page.evaluate(async ({ seed, lifetime }) => {
    const [{ duplicativeLifePorts }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const profile = window.__mythwroughtTest.fourBiomeProfile();
    const ports = duplicativeLifePorts(localStorage, indexedDB, seed, lifetime);
    const request = ports.indexedDB.open(GAMEPLAY_DB);
    const database = await new Promise((resolve, reject) => {
      request.onupgradeneeded = () => request.transaction.abort();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      const transaction = database.transaction(GAMEPLAY_STORE, 'readonly');
      const key = JSON.stringify(['world:' + seed, profile.generator, 'frontier-survival-v1']);
      const query = transaction.objectStore(GAMEPLAY_STORE).get(key);
      const stored = await new Promise((resolve, reject) => {
        transaction.onabort = () => reject(transaction.error);
        transaction.oncomplete = () => resolve(query.result);
      });
      const row = JSON.parse(stored).receipts.find(entry => entry.request.source === 'harvest:foraging:gleamstep-rush');
      return { source: row.request.source, claim: row.claim, revision: row.revision, outcome: JSON.parse(row.outcome) };
    } finally { database.close(); }
  }, { seed, lifetime });
  assert.equal(witness.revision, 1);
  assert.equal(witness.outcome.kind, 'harvest-collected');
  assert.equal(witness.outcome.itemId, plantFiber);
  assert.equal(witness.outcome.quantity, 1);
  assert.deepEqual(witness.outcome.cell, journey[1].resource);
  return witness;
}

async function combatDeath() {
  report.stage = 'die through stock creature combat';
  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 240000 });
  if (damageFixture === 'goblin') {
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    report.hostile = await page.evaluate(species => window.__mythwroughtTest.mobAcceptanceFixture(species, { freeze: false }), damageFixture);
    await page.locator('#closeHelp').tap();
  }
  report.healthBeforeReset = await wait(() => {
    const health = Number(document.querySelector('#scene').dataset.mobHealth);
    return health > 0 && health < 100 && health;
  });
  await save();
  assert.ok((await navigation)?.fromServiceWorker());
  report.afterDeath = await modeReady();
  const next = report.afterDeath.temporal;
  assert.deepEqual(next.original, report.created.temporal.original);
  assert.equal(next.statistics.lifetime, 2);
  assert.equal(next.statistics.historicalLives, 1);
  assert.equal(next.statistics.materializedColumns, 9);
  await wait(() => document.querySelector('#scene')?.dataset.mobHealth === '100');
  assert.ok(await page.evaluate(() => Boolean(window.__mythwroughtTest.duplicativeActor(1))));
  assert.equal(await page.evaluate(() => navigator.onLine), false);
}

async function saveActiveLifetime() {
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  return page.evaluate(() => window.__mythwroughtTest.duplicativeStatus());
}

async function verifyConstruction() {
  report.stage = 'place and remove a block with stock controls and cold reopens';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const support = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const { x, feet, z } = game.m5ObservedPose();
    const y = Math.floor(feet - .1);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [Math.floor(x) + dx, y, Math.floor(z) + dz])
      .find(([x, y, z]) => game.block(x, y, z) === 1 && game.block(x, y + 1, z) === 0);
  });
  assert.ok(support);
  const cell = [support[0], support[1] + 1, support[2]];
  const waitForSavedBlock = (block, previous) => wait(({ cell, block, previous }) => {
    const game = window.__mythwroughtTest;
    const state = game?.duplicativeStatus();
    return state?.revision > previous && !state.paused && game.block(...cell) === block && state.revision;
  }, { cell, block, previous });
  const block = () => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);
  await aimAtBlock(support, .95);
  await page.locator('#place').tap();
  const placed = await waitForSavedBlock(3, report.created.temporal.revision);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await modeReady();
  assert.equal(await block(), 3);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await aimAtBlock(cell);
  await page.locator('#dig').tap();
  const removed = await waitForSavedBlock(0, placed);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await modeReady();
  assert.equal(await block(), 0);
  report.construction = { cell, support, placed, removed, offline: !await page.evaluate(() => navigator.onLine) };
  assert.equal(report.construction.offline, true);
  assert.equal(await historicalBytes(), historical);
}

try {
  if (resume) {
    await context.setOffline(true);
    assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), resume.release);
    Object.assign(report, { release: resume.release, created: resume.created, firstWalk: resume.firstWalk,
      firstGather: resume.firstGather, hostile: resume.hostile, healthBeforeReset: resume.healthBeforeReset,
      confirmations: resume.confirmations });
    report.afterDeath = await modeReady();
    assert.equal(report.afterDeath.temporal.statistics.lifetime, 2);
    assert.equal(report.afterDeath.temporal.statistics.historicalLives, 1);
    assert.ok(await page.evaluate(() => Boolean(window.__mythwroughtTest.duplicativeActor(1))));
  } else {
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
  }

  if (journey) {
    if (!resume) {
      report.firstGather = await walkToResource(1);
      await combatDeath();
    }
    assert.ok(report.afterDeath.temporal.statistics.discoveredColumns >= report.firstGather.statistics.discoveredColumns);
    assert.deepEqual(report.afterDeath.temporal.inventory, {});
    report.secondGather = await walkToResource(2);
    assert.ok(report.secondGather.statistics.currentTime < report.firstGather.statistics.currentTime);
    const bothAcquisitions = () => wait(item => {
      const game = window.__mythwroughtTest;
      const past = game?.duplicativeActor(1), current = game?.duplicativeActor(2);
      return past?.inventory[item]?.count === 1 && current?.inventory[item]?.count === 1 && { past, current };
    }, plantFiber);
    report.both = await bothAcquisitions();
    report.acceptedReceipts = await Promise.all([1, 2].map(acceptedRush));
    report.stage = 'save and reopen both accepted original acquisitions';
    report.saved = await saveActiveLifetime();
    await save();
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.temporal.revision, report.saved.revision);
    assert.deepEqual(report.reopened.temporal.original, report.saved.original);
    report.recoveredAcquisitions = await bothAcquisitions();
    assert.deepEqual(await Promise.all([1, 2].map(acceptedRush)), report.acceptedReceipts);
    for (const actor of ['past','current'])
      assert.deepEqual(report.recoveredAcquisitions[actor].inventory, report.both[actor].inventory);
    assert.equal(await historicalBytes(), historical);
  } else if (verifyBuild) {
    await verifyConstruction();
  } else if (mode === 'duplicative-rpg') {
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
    report.saved = await saveActiveLifetime();
    assert.ok(report.saved.revision > initial.revision);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.temporal.revision, report.saved.revision);
    assert.deepEqual(report.reopened.temporal.original, report.saved.original);
    assert.ok(report.reopened.temporal.statistics.discoveredColumns >= report.saved.statistics.discoveredColumns);
    assert.equal(await historicalBytes(), historical);
    if (damageFixture === 'goblin') {
      await combatDeath();
      assert.equal(report.afterDeath.temporal.statistics.discoveredColumns, report.saved.statistics.discoveredColumns);
    }
  } else {
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.profile.seed, seed);
    assert.equal(report.reopened.flight.creativeEnabled, mode === 'freeplay');
    assert.equal(await historicalBytes(), historical);
  }
  assert.deepEqual(report.errors, []);
  report.stage = journey ? 'stock original gathering, health death, duplicate owner outcomes and offline recovery verified' :
    verifyBuild ? 'stock construction and removal recovered offline' : 'stock mode creation, installed cold reload and original save preservation verified';
} catch (error) {
  report.failure = error.message;
  report.status = await page.locator('#status').textContent({ timeout: 1000 }).catch(() => null);
  throw error;
} finally {
  await save();
  await context.close();
}
