import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const plan = JSON.parse(await readFile(process.env.FRONTIER_FEATHER_PLAN, 'utf8'));
const { seed, generator, species, perch, approach, candidates } = plan;
const collection = plan.collectFrom ?? candidates[1];
const prior = { key: worldSlotKey(179), save: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const gathering = 'frontier-survival-v1', achievements = 'adventure:frontier-achievements';
const award = 'veilreach:achievement:a-natural-feather';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const report = { seed, generator, species, perch, collection, errors: [] };
const wait = (predicate, arg, timeout = 85000) => page.waitForFunction(predicate, arg, { timeout, polling: 90 });
const ready = () => wait(expected => window.__mythwroughtTest?.fourBiomeProfile()?.generator === expected &&
  document.querySelector('#scene')?.dataset.mobWriter === 'active', generator);
const collect = page.getByRole('button', { name: 'Collect Flight Feather', exact: true });

function records(generation) {
  return page.evaluate(({ database, store, key }) => new Promise((resolve, reject) => {
    const open = indexedDB.open(database);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(store)) { db.close(); resolve(null); return; }
      const transaction = db.transaction(store), read = transaction.objectStore(store).get(key);
      transaction.oncomplete = () => { db.close(); resolve(read.result ?? null); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  }), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
    key: JSON.stringify(['world:' + seed, generator, generation]) });
}

async function receipt(generation, predicate) {
  const before = Date.now() + 45000;
  do {
    const entry = JSON.parse(await records(generation))?.receipts.find(predicate);
    if (entry) return entry;
    await page.waitForTimeout(120);
  } while (Date.now() < before);
  assert.fail('Missing verified receipt from ' + generation);
}

async function place(at) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), at);
  await wait(([x, y, z]) => {
    const game = window.__mythwroughtTest, stance = game.m5ObservedPose();
    return stance.onGround && !stance.creative && game.flightInfo().resident &&
      Math.hypot(stance.x - x, stance.feet - y, stance.z - z) < .06;
  }, at);
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, save);
  }, { ...prior, selection: SELECTED_SEED_KEY });
  report.stage = 'install the original Cloudveil profile';
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4328/') + '?alpha-preview&frontier-fauna=windfold-chain',
    { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await page.locator('#menu').tap();
  await page.locator('#skySetDay').tap();
  await page.locator('#closeHelp').tap();

  report.stage = 'stand near the original perch before the bird has flown';
  await place(collection);
  assert.equal(await collect.isVisible(), false);
  report.stage = 'observe a native flying Needlebeak and its grounded return';
  await place(approach);
  const first = await wait(({ species, perch }) => {
    const row = window.__mythwroughtTest.frontierWildlife(species).find(mob =>
      mob.motionMode === 'fly' && !mob.grounded && mob.position[1] > perch[1] + 1.45);
    return row ? { id: row.id, position: row.position, origin: row.origin } : null;
  }, { species, perch }).then(handle => handle.jsonValue());
  assert.deepEqual(first.origin, perch);
  const last = await wait(({ species, perch, id }) => {
    const row = window.__mythwroughtTest.frontierWildlife(species).find(mob => mob.id === id);
    return row?.grounded && Math.hypot(...row.position.map((n, i) => n - perch[i])) < .16
      ? { id: row.id, position: row.position } : null;
  }, { species, perch, id: first.id }).then(handle => handle.jsonValue());
  assert.equal(await collect.isVisible(), false);
  report.first = first;
  report.landing = last;

  report.stage = 'collect the stock action and the authenticated Adventure award';
  await place(collection);
  await collect.tap();
  const molt = await receipt(gathering, row => row.request.source === 'harvest:foraging:needlebeak-flight-feather');
  const proof = JSON.parse(molt.request.evidence), picked = JSON.parse(molt.outcome);
  assert.equal(proof.bird, first.id);
  assert.deepEqual(proof.origin, perch);
  assert.ok(proof.airborneAt < proof.landedAt && proof.landedAt <= proof.takenAt);
  assert.deepEqual([picked.itemId, picked.quantity], ['artifice:material:frontier-needlebeak-flight-feather', 1]);
  await collect.waitFor({ state: 'hidden' });
  const won = await receipt(achievements, row => row.claim === award);
  assert.deepEqual(JSON.parse(won.outcome).resources, [
    { resourceId: 'veilreach:resource:needlebeak-flight-feather', revision: molt.revision, claim: molt.claim },
  ]);
  const before = await Promise.all([records(gathering), records(achievements)]);
  report.stage = 'reopen the exact feather inventory and Adventure receipts while offline';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  await ready();
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  await page.getByRole('heading', { name: 'A Natural Feather', exact: true }).waitFor();
  assert.deepEqual(await Promise.all([records(gathering), records(achievements)]), before);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), prior.key), prior.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, proof, molt, won, preflightRefused: true,
    distantRefused: true, duplicateRefused: true, digest: before.map(bytes => createHash('sha256').update(bytes).digest('hex')),
    exactOfflineRecovery: true });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(species => ({ status: document.querySelector('#status')?.textContent,
    pose: window.__mythwroughtTest?.m5ObservedPose(), birds: window.__mythwroughtTest?.frontierWildlife(species),
  }), species).catch(() => null);
  throw error;
} finally {
  await writeFile(process.env.FRONTIER_FEATHER_REPORT, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
