import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { WINDFOLD_FRAME_GENERATOR as generator } from '../src/veilreach-expansion/frontier-structure-catalog.mjs';

const native = JSON.parse(await readFile(process.env.FRONTIER_FRAME_PLAN, 'utf8'));
const { twig, shards, fiber } = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json', import.meta.url), 'utf8'));
const { seed, ancient } = native;
const slot = { key: worldSlotKey(179), save: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const report = { seed, generator, ancientCell: ancient.target, errors: [] };
const gathering = 'frontier-survival-v1', achievements = 'adventure:frontier-achievements';
const award = 'veilreach:achievement:from-the-original-frame';
const expectedItem = 'artifice:material:frontier-windfold-beam-tenon';
const wait = (predicate, arg, timeout = 90000) => page.waitForFunction(predicate, arg, { timeout, polling: 120 });
const active = () => wait(generator => window.__mythwroughtTest?.fourBiomeProfile()?.generator === generator &&
  document.querySelector('#notice')?.hidden && Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, generator);
const menu = () => page.locator('#menu').tap();
const closeHelp = () => page.locator('#closeHelp').tap();
const dig = () => page.locator('#dig').tap();
const block = cell => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);

const read = generation => page.evaluate(({ database, store, key }) => new Promise((resolve, reject) => {
  const open = indexedDB.open(database);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains(store)) { db.close(); resolve(null); return; }
    const tx = db.transaction(store), request = tx.objectStore(store).get(key);
    tx.oncomplete = () => { db.close(); resolve(request.result ?? null); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  };
}), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
  key: JSON.stringify(['world:' + seed, generator, generation]) });

async function receipt(generation, match) {
  const expires = Date.now() + 45000;
  do {
    const saved = JSON.parse(await read(generation))?.receipts.find(match);
    if (saved) return saved;
    await page.waitForTimeout(120);
  } while (Date.now() < expires);
  assert.fail('Expected a committed source receipt for ' + generation);
}

async function position({ stance, body, pose, aim, cell }) {
  const at = stance ?? pose ?? [body.x, body.feet, body.z];
  await page.evaluate(({ at: [x, y, z], aim }) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.aimAtStagedPoint(...aim);
  }, { at, aim });
  await wait(({ at: [x, y, z], cell }) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    const scene = document.querySelector('#scene');
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      scene.dataset.targetBlock === cell.join(',') && scene.dataset.pendingChunks === '0' &&
      Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .05;
  }, { at, cell });
}

let harvestRevision = 0;
async function gather(witness) {
  report.stage = 'gather original cell ' + witness.cell.join(',');
  await position(witness);
  for (let attempt = 0; attempt < 6; attempt++) {
    await dig();
    if (await wait(cell => window.__mythwroughtTest.block(...cell) === 0, witness.cell, 7000)
      .then(() => true, error => { if (error.name !== 'TimeoutError') throw error; return false; })) break;
  }
  const recovered = await receipt(gathering, record => record.revision === harvestRevision + 1);
  harvestRevision++;
  assert.deepEqual(JSON.parse(recovered.outcome).cell, witness.cell);
  return recovered;
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(key, save);
    }
  }, { ...slot, selection: SELECTED_SEED_KEY });
  report.stage = 'start the original Windfold Frame on a fresh stock seed';
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4327/') + '?alpha-preview&frontier-material=windfold-frame',
    { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const frame = { ...ancient.stances[0], cell: ancient.target };
  await position(frame);
  await dig();
  await wait(() => document.querySelector('#status').textContent.includes('Equip the Bound Wedge'));
  assert.equal(await block(frame.cell), ancient.block);
  assert.equal(JSON.parse(await read(gathering)).revision, 0);
  for (const witness of [twig, ...shards]) await gather(witness);
  const firstFiber = await gather(fiber), renewAt = JSON.parse(firstFiber.outcome).readyAt;
  await page.clock.setFixedTime(new Date(renewAt));
  await wait(({ cell, block }) => window.__mythwroughtTest.block(...cell) === block, fiber);
  await gather(fiber);

  report.stage = 'craft and equip the original Bound Wedge';
  await menu();
  const advanced = page.locator('#advancedMenu'), inventory = page.locator('#frontierInventory');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await inventory.getByRole('button', { name: 'Craft Bound Wedge', exact: true }).tap();
  await inventory.getByText('1 × Bound Wedge', { exact: true }).waitFor();
  const wedge = await receipt(gathering, row => row.request.source === 'artifice:recipe:bound-wedge');
  assert.equal(wedge.revision, harvestRevision + 1);
  await inventory.getByRole('button', { name: 'Equip Bound Wedge', exact: true }).tap();
  await closeHelp();

  report.stage = 'recover the original tenon and authenticate the achievement';
  await position(frame);
  await dig();
  const sample = await receipt(gathering, row => row.request.source === 'harvest:mining:windfold-beam-tenon');
  assert.deepEqual(JSON.parse(sample.outcome), { kind: 'harvest-collected', cell: ancient.target, itemId: expectedItem, quantity: 1 });
  assert.equal(await block(frame.cell), ancient.block);
  const awarded = await receipt(achievements, row => row.claim === award);
  assert.deepEqual(JSON.parse(awarded.outcome).resources, [
    { resourceId: 'veilreach:resource:windfold-beam-tenon', revision: sample.revision, claim: sample.claim },
  ]);
  const saves = await Promise.all([read(gathering), read(achievements)]);
  await dig();
  assert.equal(await read(gathering), saves[0]);

  report.stage = 'reopen the exact receipts and cutstone without network';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  await page.getByRole('heading', { name: 'From the Original Frame', exact: true }).waitFor();
  assert.deepEqual(await Promise.all([read(gathering), read(achievements)]), saves);
  assert.equal(await block(frame.cell), ancient.block);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), slot.key), slot.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, bareHandRefused: true, cutstonePreserved: true, wedge, sample,
    awarded, digest: saves.map(raw => createHash('sha256').update(raw).digest('hex')), exactOfflineRecovery: true });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ status: document.querySelector('#status')?.textContent,
    notice: document.querySelector('#notice')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose() })).catch(() => null);
  throw error;
} finally {
  await writeFile(process.env.FRONTIER_FRAME_REPORT, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
