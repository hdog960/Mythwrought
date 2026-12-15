import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { frontierScenarioGeneration } from '../src/age-of-integration/frontier-timed-scenario.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { BIOME_PROFILE_SUFFIX } from '../src/manual-biomes/profile-storage.mjs';
import { pack2StorageKey } from '../src/pack2-world.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { FRONTIER_SCENARIO_SEED, worldGeneratorForFrontierScenario } from '../src/veilreach-expansion/frontier-scenario-profiles.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [output, option, previous, ...extra] = process.argv.slice(2);
const prepareOnly = option === '--prepare';
const verifyStageOnly = option === '--verify-stage';
const coldFrom = option === '--cold-from' ? previous : null;
assert.ok(output && !extra.length && ((!option || prepareOnly || verifyStageOnly) && !previous || coldFrom));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const slug = 'springhare-dusk', seed = FRONTIER_SCENARIO_SEED, generator = worldGeneratorForFrontierScenario(slug);
assert.deepEqual([seed, generator], [27206, 'mythwrought-world-ascension-v118-springhare-dusk']);
const source = 'harvest:foraging:springhare-fleece', species = 'frontier-skyroot-springhare';
const item = 'artifice:material:frontier-springhare-fleece', gathering = 'frontier-survival-v1';
const target = [546.5, 156, 526.5];
const worldKey = worldSlotKey(seed);
const historical = { key: worldSlotKey(179), bytes: JSON.stringify({ schema: 1, seed: 179, edits: [[42,64,-42,3]] }) };
const files = [
  ['2026-12-12/v843-native-final-frontier-watch-sites.json', 'dc9749d4f55bb4933e0dc8d3620ec0d4f7e744b351897f3cefeea8e5f4cfc4a1'],
  ['2026-12-12/v843-final-frontier-watch-stock/springhare-dusk.json', '5533beabd4d90eb4250c954e927cdb0c4a471f9eedcf7fba5793b13b5b1e1279'],
];
const [routes, priorWatch] = await Promise.all(files.map(async ([path, expected]) => {
  const bytes = await readFile(new URL('../docs/developer-checkpoints/evidence/' + path, import.meta.url));
  assert.equal(digest(bytes), expected);
  return JSON.parse(bytes);
}));
const plan = routes.output.find(row => row.id === slug);
const perch = plan.hare.perch, observer = plan.hare.stances[0].at;
assert.deepEqual([plan.seed, plan.generator, priorWatch.seed, priorWatch.generator], [seed, generator, seed, generator]);
assert.deepEqual([plan.goal, observer, perch, priorWatch.proof.perch],
  [species, [546.5,156,523.5], [546.5,156,527.5], [546.5,156,527.5]]);
assert.ok(priorWatch.pass && priorWatch.exactOfflineRecovery && priorWatch.proof.grounded && !priorWatch.proof.airborne);
const watchStart = plan.start.map((value, axis) => value + (axis === 1 ? 0 : .5));

const expectedSpawn = [.5, 6, .5];
const report = { seed, generator, scope: 'stock RPG New World on the archived v118 qualification profile, staged watch and observation stances, local grounded collection and cold recovery',
  source, item, expectedSpawn, watchStart, observer, perch, target, provenance: Object.fromEntries(files),
  stage: 'native stock admission verified', errors: [], confirmations: [], pass: false };
if (prepareOnly) {
  const began = performance.now();
  const [{ FourRegionWorld, canAdmitCombinedRandomSeed, fourRegionProfile }, { Pack2LiveWorld },
    { newPlayer, stepPlayer }, { collides }, { hasFrontierFieldVial }, { frontierInventoryCatalog }] = await Promise.all([
    import('../src/manual-biomes/profile-world.mjs'), import('../src/pack2-world.mjs'), import('../src/physics.mjs'),
    import('../src/voxel.mjs'), import('../src/veilreach-expansion/frontier-field-vial.mjs'),
    import('../src/veilreach-expansion/gleamstep-harvest.mjs'),
  ]);
  assert.ok(canAdmitCombinedRandomSeed(seed, generator), 'Stock New World refuses the exact archived profile');
  const native = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { x, feet, z } = newPlayer(native);
  assert.deepEqual([x, feet, z], expectedSpawn);
  const original = JSON.stringify([native.save(), native.pack2Snapshot()]);
  for (const [sx, sy, sz] of [watchStart, observer, target]) {
    assert.ok(!collides(native, sx, sy, sz) && collides(native, sx, sy - .025, sz));
  }
  const player = { x: observer[0], feet: observer[1], z: observer[2], yaw: 0, onGround: true, vX: 0, vY: 0, vZ: 0 };
  let frames = 0;
  for (; frames < 120 && player.z < target[2] - .13; frames++) {
    stepPlayer(native, player, { forward: 1 }, 1 / 60);
    assert.ok(player.onGround && !collides(native, player.x, player.feet, player.z));
  }
  assert.ok(frames > 0 && frames < 120);
  for (let i = 0; i < 12; i++) stepPlayer(native, player, {}, 1 / 60);
  assert.ok(player.onGround && Math.abs(player.z - target[2]) < .14);
  assert.equal(JSON.stringify([native.save(), native.pack2Snapshot()]), original);
  const { items, recipes } = frontierInventoryCatalog(native);
  assert.equal(hasFrontierFieldVial(native), false);
  assert.ok(!recipes.some(recipe => /padded-sleeve|seep-case|sight-caddy/.test(recipe.id)));
  assert.ok(items.some(row => row.id === item));
  Object.assign(report, { native: { frames, settled: [player.x, player.feet, player.z], terrainUnchanged: true,
    milliseconds: Math.round(performance.now() - began) }, stage: 'native-only readiness verified' });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
  process.exit(0);
}

const { VEILREACH_ORIGIN: origin, FRONTIER_FLEECE_RELEASE: release, FRONTIER_FLEECE_MANIFEST: manifestSha256,
  FRONTIER_FLEECE_BUILD: build = '20261214-v1273', FRONTIER_FLEECE_PROFILE: directory, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.match(origin ?? '', /^http:\/\/(127\.0\.0\.1|localhost):\d+\/$/);
assert.match(manifestSha256 ?? '', /^[a-f0-9]{64}$/);
assert.ok(release && (verifyStageOnly || directory));
async function asset(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.ok(response.ok, path + ' HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}
const manifestBytes = await asset('nonblock-stage-assets.json');
assert.equal(digest(manifestBytes), manifestSha256);
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.version, build);
const checkedAssets = ['./src/main.mjs', './src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs',
  './src/veilreach-expansion/gleamstep-harvest.mjs', './src/age-of-integration/private-inventory-ports.mjs'];
await Promise.all(checkedAssets.map(async path => assert.equal(digest(await asset(path)), manifest.assets[path], path)));
const [shell, worker] = await Promise.all(['index.html', 'sw-m5.js'].map(asset));
assert.ok(shell.toString().includes(`name="mythwrought-release" data-mw-release="${release}" content="${release}"`));
assert.ok(worker.toString().includes(`const CACHE_NAME=CACHE_PREFIX+'${release}'`));
Object.assign(report, { origin, build, release, manifestSha256, checkedAssets, stage: 'exact immutable package verified' });
if (verifyStageOnly) {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
  process.exit(0);
}
let completed;
if (coldFrom) {
  const receiptBytes = await readFile(coldFrom);
  const prior = JSON.parse(receiptBytes);
  assert.deepEqual([prior.seed, prior.generator, prior.origin, prior.build, prior.release, prior.manifestSha256],
    [seed, generator, origin, build, release, manifestSha256]);
  assert.ok(prior.completed?.bytes?.ledger && prior.completed?.bytes?.watch && prior.completed?.proof);
  completed = report.completed = prior.completed;
  report.resumedFromSha256 = digest(receiptBytes);
} else {
  assert.deepEqual(await readdir(directory).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  }), [], 'Use a new empty dedicated Chromium profile');
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
const save = async stage => {
  if (stage) report.stage = stage;
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};

const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL('?alpha-preview&frontier-scenario=' + slug, origin).href;
const watchedScope = JSON.stringify(['world:' + seed, generator, frontierScenarioGeneration]);
const gatheredScope = JSON.stringify(['world:' + seed, generator, gathering]);
const cacheName = 'mythwrought-m5-shell-' + release;
let context, page;
const wait = (predicate, arg, timeout = 60000) => page.waitForFunction(predicate, arg, { timeout, polling: 90 })
  .then(handle => handle.jsonValue());
const collect = () => page.getByRole('button', { name: 'Collect Springhare Fleece', exact: true });
const view = id => page.evaluate(speciesId => {
  const game = window.__mythwroughtTest;
  return { pose: game?.m5ObservedPose(), profile: game?.fourBiomeProfile(), wildlife: game?.frontierWildlife(speciesId),
    sky: document.querySelector('#scene')?.dataset.skyClockTime, faults: game?.gpuUploadFaults(),
    gameMode: document.querySelector('#scene')?.dataset.gameMode };
}, id ?? species);
const unhideWorld = async () => {
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
};
async function openProcess(offline, clockTime) {
  context = await chromium.launchPersistentContext(directory, { executablePath, offline, isMobile: true, hasTouch: true,
    viewport: { width: 932, height: 430 } });
  page = context.pages()[0] ?? await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  page.on('console', message => {
    if (message.type() === 'error' && /webgl/i.test(message.text())) report.errors.push(message.text());
  });
  page.on('dialog', dialog => {
    report.confirmations.push(dialog.message());
    void dialog.accept();
  });
  if (!offline) await page.addInitScript(({ historical, selection }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(historical.key, historical.bytes);
    localStorage.setItem(selection, '179');
  }, { historical, selection: SELECTED_SEED_KEY });
  await page.clock.install(clockTime ? { time: new Date(clockTime) } : {});
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (offline) assert.ok(response?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  await wait(() => Boolean(window.__mythwroughtTest));
}
function readback() {
  return page.evaluate(async ({ prefix, database, table, watchedScope, gatheredScope, keys, historicalKey, cacheName }) => {
    const [watch, ledger] = await new Promise((resolve, reject) => {
      const pending = indexedDB.open(database);
      pending.onupgradeneeded = () => pending.transaction.abort();
      pending.onerror = () => reject(pending.error);
      pending.onsuccess = () => {
        const db = pending.result;
        if (!db.objectStoreNames.contains(table)) { db.close(); resolve([null, null]); return; }
        const tx = db.transaction(table), store = tx.objectStore(table);
        const readWatch = store.get(watchedScope), readLedger = store.get(gatheredScope);
        tx.oncomplete = () => { db.close(); resolve([readWatch.result ?? null, readLedger.result ?? null]); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
    return { watch, ledger, banks: Object.fromEntries(keys.map(key => [key, localStorage.getItem(prefix + key)])),
      historical: localStorage.getItem(historicalKey), worker: Boolean(navigator.serviceWorker.controller),
      cached: await caches.has(cacheName), offline: !navigator.onLine };
  }, { prefix: V8_STORAGE_PREFIX, database: V8_STORAGE_PREFIX + GAMEPLAY_DB, table: GAMEPLAY_STORE,
    watchedScope, gatheredScope, historicalKey: historical.key, cacheName,
    keys: [worldKey, worldKey + BIOME_PROFILE_SUFFIX, pack2StorageKey(seed)] });
}
async function receipt(field, predicate) {
  const end = performance.now() + 50000;
  do {
    const row = JSON.parse((await readback())[field])?.receipts.find(predicate);
    if (row) return row;
    await page.waitForTimeout(120);
  } while (performance.now() < end);
  assert.fail('Missing original ' + field + ' receipt');
}
async function ready(offline) {
  await wait(({ seed, generator, offline }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && navigator.onLine !== offline &&
      document.querySelector('#scene')?.dataset.gameMode === 'rpg' &&
      document.querySelector('#scene')?.dataset.mobWriter === 'active' && game.m5ObservedPose().onGround;
  }, { seed, generator, offline }, 160000);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await page.locator('#frontierInventory').waitFor({ state: 'attached' });
}
async function place([x, y, z]) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), [x,y,z]);
  return wait(([x, y, z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      Math.abs(pose.feet - y) < .045 && Math.hypot(pose.x - x, pose.z - z) < .13 && pose;
  }, [x,y,z]);
}
async function setDay() {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  await page.locator('#skySetDay').tap();
  await unhideWorld();
}
async function setDusk() {
  await setDay();
  await page.clock.fastForward(Math.round((17.45 - 12) * 60000));
}
async function checkVisibleStock() {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  const line = page.locator('#frontierInventory').getByText('1 \u00d7 Springhare Fleece', { exact: true });
  await line.waitFor({ state: 'visible' });
  assert.equal(await line.count(), 1);
  await unhideWorld();
}
async function stockApproach() {
  const movement = await walkStockStopBatch(page, [target], 0, 25000);
  assert.ok(!movement.blocked && movement.completed.length === 1, JSON.stringify(movement));
  return movement;
}

try {
  if (!coldFrom) {
    await openProcess(false);
    assert.ok(await page.evaluate(async () =>
      (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported));
    await wait(() => Boolean(navigator.serviceWorker.controller));
    assert.equal(await page.evaluate(name => caches.has(name), cacheName), true);
    assert.ok(await page.evaluate(async seed => {
      const [{ mountainV8Storage }, { isUnclaimedWorldSeed }] = await Promise.all([
        import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/manual-biomes/profile-storage.mjs')]);
      return isUnclaimedWorldSeed(localStorage, seed) && isUnclaimedWorldSeed(mountainV8Storage(localStorage), seed);
    }, seed));
    await save('create exact v118 through stock New World RPG');
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    await page.getByLabel('New world mode').selectOption('rpg');
    await page.locator('#newWorld').tap();
    await ready(false);
    const created = await view();
    const [x, feet, z] = expectedSpawn;
    assert.ok(!created.pose.creative && Math.abs(created.pose.feet - feet) < .045 &&
      Math.hypot(created.pose.x - x, created.pose.z - z) < .14);
    assert.equal(report.confirmations.length, 1);
    assert.match(report.confirmations[0], /unused seed 27206 in RPG/);
    report.created = created;
    const starting = await readback();
    assert.ok(!starting.offline && starting.worker && starting.cached && starting.banks[worldKey]);
    assert.equal(starting.historical, historical.bytes);
    assert.equal(JSON.parse(starting.ledger).revision, 0);
    await setDay();
    await place(target);
    assert.equal(await collect().isVisible(), false);
    assert.equal((await readback()).ledger, starting.ledger);
    report.dayRefused = true;

    await save('open and finish the original dusk watch');
    await setDusk();
    await place(watchStart);
    const opening = await receipt('watch', row => row.request.source === 'frontier-scenario-opened');
    await place(observer);
    await page.evaluate(id => {
      const tracking = new AbortController();
      window.__springhareFleeceAim = tracking;
      function follow() {
        if (tracking.signal.aborted) return;
        const game = window.__mythwroughtTest, hare = game.frontierWildlife(id).find(row => row.grounded);
        if (hare) game.aimAtStagedPoint(hare.position[0], hare.position[1] + .38, hare.position[2]);
        if (!tracking.signal.aborted) requestAnimationFrame(follow);
      }
      requestAnimationFrame(follow);
    }, species);
    const finished = await receipt('watch', row => row.request.source === 'frontier-scenario-completed');
    await page.evaluate(() => window.__springhareFleeceAim.abort());
    const owner = JSON.parse(finished.request.evidence).proof;
    assert.ok(owner.grounded && !owner.airborne);
    assert.deepEqual(owner.perch, perch);
    assert.equal(JSON.parse(finished.outcome).completed.open.revision, opening.revision);
    report.witness = { opening, finished, owner };
    assert.equal(await collect().isVisible(), false);
    await save('walk into collection range and take the original fleece');
    report.approach = await stockApproach();
    await collect().tap();
    const fleece = await receipt('ledger', row => row.request.source === source);
    const proof = JSON.parse(fleece.request.evidence), outcome = JSON.parse(fleece.outcome);
    assert.deepEqual([fleece.revision, fleece.claim, fleece.request.attemptId],
      [1, 'springhare-fleece:546:156:527:1', 'springhare-fleece:546:156:527:1']);
    assert.deepEqual([proof.origin, proof.creature, outcome.origin, outcome.itemId, outcome.quantity],
      [perch, owner.actorId, perch, item, 1]);
    assert.ok(proof.walkedAt < proof.shedAt && proof.shedAt <= proof.takenAt && proof.takenAt < outcome.readyAt);
    await collect().waitFor({ state: 'hidden' });
    await checkVisibleStock();
    const bytes = await readback();
    assert.deepEqual(bytes.banks, starting.banks);
    assert.equal(bytes.historical, historical.bytes);
    assert.deepEqual(JSON.parse(JSON.parse(bytes.ledger).state).inventory.stock, { [item]: 1 });
    assert.deepEqual((await view()).faults, []);
    completed = report.completed = { fleece, proof, outcome, bytes, daylightRefused: true, immediateRepeatRefused: true };
    await save('fresh original claim persisted before cold launch');
    await context.close();
    context = undefined;
  }

  await save('reopen exact inventory and watch in a separately disconnected process');
  await openProcess(true, completed.proof.takenAt + 1000);
  await ready(true);
  let restored = await readback();
  assert.equal(restored.offline, true);
  assert.equal(restored.cached, true);
  assert.equal(restored.worker, true);
  for (const field of ['ledger', 'watch', 'banks', 'historical']) assert.deepEqual(restored[field], completed.bytes[field], field);
  await checkVisibleStock();
  await setDusk();
  await place(observer);
  report.coldAnimal = await wait(({ species, perch }) => {
    const actor = window.__mythwroughtTest.frontierWildlife(species).find(row => row.grounded && row.origin.every((v, i) => v === perch[i]));
    if (actor && actor.position.every((v, i) => Math.floor(v) === Math.floor(perch[i])) &&
        Math.hypot(...actor.position.map((v,i) => v - perch[i])) > .25)
      return { id: actor.id, position: actor.position, origin: actor.origin };
    return null;
  }, { species, perch });
  report.coldApproach = await stockApproach();
  await page.waitForTimeout(600);
  const coldTime = await page.evaluate(() => Date.now());
  assert.ok(coldTime >= completed.proof.takenAt && coldTime < completed.outcome.readyAt);
  assert.equal(await collect().isVisible(), false);
  restored = await readback();
  assert.deepEqual([restored.ledger, restored.watch, restored.banks, restored.historical],
    [completed.bytes.ledger, completed.bytes.watch, completed.bytes.banks, historical.bytes]);
  assert.deepEqual((await view()).faults, []);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { coldTime, exactOfflineRecovery: true, coldRepeatRefused: true, pass: true });
  await save('complete');
} catch (error) {
  report.failure = error.message;
  report.observed = await view().catch(() => null);
  await save();
  throw error;
} finally {
  await context?.close();
}
