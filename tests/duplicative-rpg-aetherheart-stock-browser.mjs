import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const { AETHERHEART_STAGE: root, AETHERHEART_PROFILE: profile, AETHERHEART_REPORT: output,
  AETHERHEART_PORT: port, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.ok(root && profile && output && Number(port) > 1024);
const natural = process.argv.includes('--natural');
const origin = 'http://127.0.0.1:' + port + '/';
const url = origin + '?alpha-preview' + (natural ? '&aetherwilds-qualification=verdant-gateway' : '');
const manifestSha256 = '3e21a7420ba6cc254fc310f9ecb55cdc7352c84d6727dbb4414ebf67e8aab218';
const manifest = await readFile(join(root, 'nonblock-stage-assets.json'));
assert.equal(createHash('sha256').update(manifest).digest('hex'), manifestSha256);
const seed = natural ? 39092 : 19;
const generator = natural ? 'mythwrought-world-ascension-v98' : 'mythwrought-world-ascension-v45';
const site = natural ? 'aw:gateway:v2:39092:136:-26:121' : 'aw:gateway:v2:19:122:-27:146';
const pedestal = natural ? [136, -23, 121] : [122, -24, 146];
const historical = JSON.stringify({ schema: 1, seed: 179, edits: [] });
const exact = natural ? null : JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/v257-seed19-expedition-crossing-browser.json', import.meta.url))).canonical.receipts[0];
const report = { manifestSha256, seed, generator, site, stage: 'start the sealed stage', errors: [], confirmations: [],
  scope: natural ? 'Stock New World, natural grounded Verdant exploration, claim, Save and independent cold.' :
    'Stock New World and pedestal use from an exact grounded checkpoint fixture.' };
const { chromium } = createRequire(import.meta.url)('playwright');
const preview = fileURLToPath(new URL('../tools/devkit/preview.mjs', import.meta.url));
const host = spawn(process.execPath, [preview, port], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
const always = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const contextOptions = { executablePath, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true };
let context;
const phase = async stage => { report.stage = stage; await always(); };
async function pageFor(active) {
  const page = await active.newPage();
  await Promise.all(active.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.setDefaultTimeout(55000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Renderer crashed'));
  return page;
}
const readState = page => page.evaluate(() => {
  const game = window.__mythwroughtTest, status = game.duplicativeStatus();
  return { status, actor: game.duplicativeActor(status.player.id), pose: game.m5ObservedPose() };
});
const ready = page => page.waitForFunction(seed => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  return profile?.seed === seed && game.duplicativeStatus()?.player.id === 1 && game.m5ObservedPose()?.onGround;
}, seed);
async function openSettings(page) {
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
}
try {
  await Promise.race([once(host.stdout, 'data'), once(host, 'exit').then(() => { throw Error('Preview exited'); })]);
  context = await chromium.launchPersistentContext(profile, contextOptions);
  let page = await pageFor(context);
  page.on('dialog', dialog => { report.confirmations.push(dialog.message()); void dialog.accept(); });
  const occupied = [180, -743].map(value => [worldSlotKey(value), JSON.stringify({ schema: 1, seed: value, edits: [] })]);
  await page.addInitScript(({ selection, old, historical, occupied }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(old, historical);
    for (const [key, bytes] of occupied) localStorage.setItem(key, bytes);
  }, { selection: SELECTED_SEED_KEY, old: worldSlotKey(179), historical, occupied });

  await phase('install and create the fresh signed seed through stock Duplicative RPG');
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__mythwroughtTest && navigator.serviceWorker.controller));
  await page.locator('#menu').tap();
  const mode = page.getByLabel('New world mode');
  assert.deepEqual(await mode.locator('option').allTextContents(), ['Freeplay', 'RPG', 'Duplicative RPG']);
  await mode.selectOption('duplicative-rpg');
  await page.locator('#newWorld').tap();
  await ready(page);
  report.newWorld = await readState(page);
  assert.equal(report.newWorld.status.original.generator, generator);
  assert.equal(report.confirmations.length, 1);
  await page.getByRole('button', { name: 'Claim Aetherheart', exact: true }).waitFor({ state: 'hidden' });

  if (natural) {
    const bytes = await readFile(new URL(
      '../docs/developer-checkpoints/evidence/2026-12-13/v929-business-primary-verdant-stock-gateway-native.json.gz', import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),
      'dbd2ac244154ccf4573b91cfce777cf07bb8f8ea1ac292c3b85d0f4c7872eaf7');
    const original = JSON.parse(gunzipSync(bytes));
    assert.deepEqual([original.seed, original.generator, original.gateway], [seed, generator, site]);
    assert.deepEqual(original.route.at(-1), [136, -25, 123]);
    const targets = [...original.route.slice(1), [136, -25, 122]].map(([x, y, z]) => [x + .5, y, z + .5]);
    report.groundStops = [];
    await phase('walk the original Verdant approach through the stock motion driver');
    for (let start = 0; start < targets.length; start += 16) {
      const leg = targets.slice(start, start + 16);
      const reached = await walkStockStopBatch(page, leg, 0, 180000);
      report.groundStops.push(...reached.completed);
      await always();
      assert.equal(reached.completed.length, leg.length, JSON.stringify(reached.blocked));
    }
    report.stance = await readState(page);
  } else {
    await phase('prepare an exact grounded checkpoint before the pedestal use');
    await page.goto(origin + 'nonblock-stage-assets.json');
    report.stance = await page.evaluate(async seed => {
      const { openSelectedDuplicativeSlot } = await import('/src/duplicative-rpg/stock-world-slots.mjs');
      const { collides } = await import('/src/voxel.mjs');
      const { slot, release } = await openSelectedDuplicativeSlot({ rawStorage: localStorage, indexedDB });
      try {
        const site = slot.world.base.aetherwildsGatewaySite;
        if (slot.world.seed !== seed || site.id !== 'aw:gateway:v2:19:122:-27:146')
          throw Error('The stock checkpoint has the wrong original pedestal');
        const pose = { x: site.origin.x + .5, y: site.origin.y + 1, z: site.origin.z + 1.5, yaw: 0, pitch: 0 };
        slot.session.arrive(slot.session.clock, 'overworld', pose);
        if (collides(slot.world, pose.x, pose.y, pose.z) || !collides(slot.world, pose.x, pose.y - .05, pose.z))
          throw Error('The grounded fixture lost its footing');
        await slot.save();
        return { pose, site: site.id, pedestal: Object.values(site.pedestal) };
      } finally { release(); }
    }, seed);
    assert.deepEqual(report.stance.pedestal, [122, -24, 146]);

    await phase('open the stock game, face the pedestal and claim with the visible button');
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await ready(page);
  }
  await aimStockVoxel(page, pedestal);
  const claim = page.getByRole('button', { name: 'Claim Aetherheart', exact: true });
  await claim.tap({ timeout: 55000 });
  await page.getByText('Collected Aetherheart', { exact: true }).waitFor();
  report.claimed = await readState(page);
  assert.equal(report.claimed.actor.inventory.aetherheart, 1);
  const rows = () => page.evaluate(async ({ seed, generator }) => {
    const [{ duplicativeLifePorts }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const factory = duplicativeLifePorts(localStorage, indexedDB, seed, 1).indexedDB;
    const database = await new Promise((resolve, reject) => {
      const request = factory.open(GAMEPLAY_DB);
      request.onupgradeneeded = () => request.transaction.abort();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      const transaction = database.transaction(GAMEPLAY_STORE, 'readonly');
      const query = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:' + seed, 'private-aetherwilds', generator]));
      return await new Promise((resolve, reject) => {
        transaction.onabort = () => reject(transaction.error);
        transaction.oncomplete = () => query.result ? resolve(JSON.parse(query.result).receipts) : reject(Error('Missing Aetherheart owner'));
      });
    } finally { database.close(); }
  }, { seed, generator });
  report.receipts = await rows();
  assert.equal(report.receipts.length, 1);
  const [receipt] = report.receipts;
  if (exact) {
    assert.deepEqual({ ...receipt.request, sourceRevision: exact.request.sourceRevision, evidence: exact.request.evidence }, exact.request);
  }
  const observed = JSON.parse(receipt.request.evidence);
  assert.equal(receipt.request.sourceRevision, 'terrain:' + observed.revision);
  assert.deepEqual([observed.siteId, Object.values(observed.pedestal)], [site, pedestal]);
  assert.deepEqual(JSON.parse(receipt.outcome), { item: 'aetherheart', quantity: 1 });
  assert.deepEqual([receipt.revision, receipt.claim, receipt.request.source], [1, site, 'aetherwilds:gateway-relic']);

  await phase('save from Settings and close the original Chromium process');
  await openSettings(page);
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  report.saved = await readState(page);
  await context.close();
  context = null;
  const stopped = once(host, 'exit');
  host.kill();
  await stopped;
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(5000) }));

  await phase('reopen in separate Chromium with the origin stopped');
  context = await chromium.launchPersistentContext(profile, contextOptions);
  await context.setOffline(true);
  page = await pageFor(context);
  assert.ok((await page.goto(url, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await ready(page);
  report.reopened = await readState(page);
  assert.deepEqual(report.reopened.actor.inventory, report.saved.actor.inventory);
  assert.equal(report.reopened.status.revision, report.saved.status.revision);
  assert.deepEqual(await rows(), report.receipts);
  assert.equal(await page.evaluate(({ key, old }) => !navigator.onLine && localStorage.getItem(key) === old,
    { key: worldSlotKey(179), old: historical }), true);
  assert.deepEqual(report.errors, []);
  report.independentStoppedOrigin = true;
  await phase(natural ? 'natural discovery, stock claim, normal Save and independent cold verified' :
    'stock claim, normal Save and independent cold verified on a grounded fixture');
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await always();
  await context?.close();
  if (host.exitCode === null && host.signalCode === null) host.kill();
}
