import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createFrontierSpanWitness } from '../src/age-of-integration/frontier-route-owner.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { newPlayer } from '../src/physics.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { cloudwellRimCircuit, hasCloudwellRimCircuit } from '../src/veilreach-expansion/frontier-commissions.mjs';
import { overlandStops, walkStockStop, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { observeCloudwellSettlementInput } from './helpers/cloudwell-settlement-input.mjs';

const args = process.argv.slice(2);
const checkPlan = args[0] === '--check-plan';
const [input, output, ...extra] = checkPlan ? args.slice(1) : args;
assert.ok(input && !extra.length && (checkPlan ? !output : output),
  'Pass --check-plan NATIVE_ROUTE or NATIVE_ROUTE BROWSER_REPORT');
const digest = raw => createHash('sha256').update(raw).digest('hex');
const inputBytes = await readFile(input);
const plan = JSON.parse(input.endsWith('.gz') ? gunzipSync(inputBytes) : inputBytes);
const { seed, generator, sourceVersion, spawn, approach, route } = plan;
assert.equal(plan.layout, cloudwellRimCircuit.scope);
assert.ok(plan.forward?.ok && plan.reverse?.ok && plan.terrainAndPack2Exact && route.length > 1 &&
  plan.forward.reached === route.length && plan.reverse.reached === route.length);
assert.ok(route.every(point => point.length === 3 && point.every(Number.isSafeInteger)));
assert.equal(digest(JSON.stringify(route)), plan.routeSha256);
assert.deepEqual(route[0], [Math.floor(spawn.x), spawn.feet, Math.floor(spawn.z)]);
assert.deepEqual(route.at(-1), [Math.floor(approach.x), approach.lower, Math.floor(approach.z)]);
assert.ok(route.slice(1).every(([x, feet, z], index) => {
  const [lastX, lastFeet, lastZ] = route[index];
  return Math.max(Math.abs(x - lastX), Math.abs(z - lastZ)) === 1 && Math.abs(feet - lastFeet) <= 1;
}), 'Native route must contain contiguous ground positions');
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
assert.ok(hasCloudwellRimCircuit(base), 'The route must use the original seed-27206 v85 Cloudwell Rim Circuit profile');
assert.equal(sourceVersion, base.upperSourceProfile.sourceVersion);
assert.deepEqual(spawn, newPlayer(world));
assert.deepEqual(approach, base.celestialFrontierArchipelago.approach);
const { islands } = base.celestialFrontierArchipelago;
const objectives = cloudwellRimCircuit.stages.flat();
const legs = objectives.map(objective => {
  const [, to] = objective.sourceRef.split(':');
  const island = islands.find(({ id }) => id === to);
  const witness = createFrontierSpanWitness(world, objective.sourceRef, () => true);
  assert.ok(island && witness);
  return { objective, island, proof: witness.proof };
});
assert.deepEqual(legs.map(({ proof }) => proof.source), [
  'cloudwell-shelf:cloudwell-terraces', 'cloudwell-terraces:cloudwell-crown',
  'cloudwell-crown:cloudwell-hook', 'cloudwell-hook:cloudwell-shelf',
]);
const target = island => [island.x + .5, island.floor + 1, island.z + .5];
assert.equal(plan.ascent?.landing?.grounded, true);
assert.ok(Math.abs(plan.ascent.upper.feet - approach.upper) < .015);
const prepared = target(islands[0]);
assert.ok(Math.hypot(plan.ascent.landing.x - prepared[0], plan.ascent.landing.feet - prepared[1],
  plan.ascent.landing.z - prepared[2]) < .15);
const stops = overlandStops(route, [], true);
if (checkPlan) {
  console.log(JSON.stringify({ seed, generator, sourceVersion, points: route.length, stops: stops.length,
    routeSha256: plan.routeSha256, directedSpans: legs.map(({ proof }) => proof) }));
} else {
  const { VEILREACH_ORIGIN: origin, CLOUDWELL_RIM_RELEASE: release, CLOUDWELL_RIM_MANIFEST_SHA256: manifestSha256 } = process.env;
  assert.match(origin ?? '', /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/$/);
  assert.ok(release && /^[a-f0-9]{64}$/.test(manifestSha256 ?? ''), 'Supply exact release and manifest SHA-256');
  const response = await fetch(new URL('nonblock-stage-assets.json', origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, 'The exact package must be served before launching Chromium');
  assert.equal(digest(Buffer.from(await response.arrayBuffer())), manifestSha256);
  const report = { seed, generator, sourceVersion, release, manifestSha256, routeSha256: plan.routeSha256,
    planSha256: digest(inputBytes), stage: 'launch', errors: [], surfaceStops: [], settlementTransitions: [], directedSpans: [] };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  const save = async () => {
    await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
    await rename(output + '.writing', output);
  };
  const { chromium } = createRequire(import.meta.url)('playwright');
  let browser, page;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
    const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
    page = await context.newPage();
    report.browser = browser.version();
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('crash', () => report.errors.push('Browser renderer crashed'));
    page.on('dialog', dialog => dialog.accept());
    const wait = (callback, arg, timeout = 60000) => page.waitForFunction(callback, arg, { timeout, polling: 80 });
    const tap = (text, root = page) => root.getByRole('button', { name: text, exact: true }).tap();
    const ready = () => wait(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator &&
        document.querySelector('#scene')?.dataset.mobWriter === 'active';
    }, { seed, generator });
    const closeHelp = async () => {
      if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    };
    const generation = 'adventure:frontier-challenge-cloudwell-complete-ring';
    const key = JSON.stringify(['world:' + seed, generator, generation]);
    const records = () => page.evaluate(({ dbName, store, key }) => new Promise((resolve, reject) => {
      const opened = indexedDB.open(dbName);
      opened.onerror = () => reject(opened.error);
      opened.onsuccess = () => {
        const db = opened.result, transaction = db.transaction(store), get = transaction.objectStore(store).get(key);
        transaction.oncomplete = () => { db.close(); resolve(get.result ?? null); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
    }), { dbName: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE, key });
    const receipt = async claim => {
      for (let attempt = 0; attempt < 95; attempt++) {
        const found = JSON.parse(await records())?.receipts.find(row => row.claim === claim);
        if (found) return found;
        await page.waitForTimeout(100);
      }
      assert.fail('Missing Cloudwell Rim Circuit receipt ' + claim);
    };
    const journal = page.locator('dialog.adventure-fixture-dialog');
    const prior = { key: worldSlotKey(179), value: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
    await page.addInitScript(({ selection, key, value }) => {
      if (localStorage.getItem(selection) !== null) return;
      localStorage.setItem(selection, '179');
      localStorage.setItem(key, value);
    }, { selection: SELECTED_SEED_KEY, ...prior });
    await page.goto(origin + '?alpha-preview&frontier-archipelago=cloudwell-ring', { waitUntil: 'domcontentloaded' });
    await wait(() => Boolean(window.__mythwroughtTest));
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
    await page.locator('#menu').tap();
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').tap();
    await ready();
    await wait(() => !!navigator.serviceWorker.controller);
    await closeHelp();
    report.stockSpawn = await wait(({ x, feet, z }) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      return pose.onGround && !pose.creative && game.flightInfo().resident &&
        Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .12 && pose;
    }, spawn).then(handle => handle.jsonValue());
    assert.equal(JSON.parse(await records())?.revision ?? 0, 0);
    await tap('Adventure Journal');
    await tap('Begin ' + cloudwellRimCircuit.name, journal);
    assert.equal((await receipt(cloudwellRimCircuit.id)).revision, 1);
    await tap('Close', journal);
    report.stage = 'walk from the stock spawn to the original Cloudwell updraft';
    await save();
    const settlementInput = await page.evaluateHandle(observeCloudwellSettlementInput, {
      seed, site: 'civ:surface-v1:27206:0:0', name: 'Willowfield',
    });
    try {
      for (let i = 0; i < stops.length; i += 32) {
        const walked = await walkStockStopBatch(page, stops.slice(i, i + 32));
        report.surfaceStops.push(...walked.completed);
        report.settlementTransitions = await settlementInput.evaluate(observer => observer.transitions);
        assert.ok(report.settlementTransitions.every(transition => transition.posePreserved),
          JSON.stringify({ blocked: walked.blocked, settlementTransitions: report.settlementTransitions }));
        assert.equal(walked.blocked, undefined, JSON.stringify(walked.blocked));
        await save();
      }
    } finally {
      await settlementInput.evaluate(observer => observer.close()).catch(() => {});
      await settlementInput.dispose();
    }
    const { x, z, lower, upper } = approach;
    report.updraft = await walkStockStop(page, [x, lower, z]);
    await wait(() => document.querySelector('#status').textContent === 'Archipelago Updraft · Jump to ascend');
    await page.locator('#jump').tap();
    await wait(height => Math.abs(window.__mythwroughtTest.m5ObservedPose().feet - height) < .015, upper);
    report.shelf = await walkStockStop(page, prepared);
    report.stage = 'walk the four original directed Cloudwell spans';
    for (const [index, { objective, island, proof }] of legs.entries()) {
      const reached = await walkStockStop(page, target(island));
      const saved = await receipt(objective.id);
      assert.equal(saved.revision, index + 2);
      assert.equal(saved.request.actorId, 'player:veilreach');
      assert.equal(saved.request.sourceRevision, sourceVersion);
      assert.equal(saved.request.source, objective.kind);
      assert.deepEqual(JSON.parse(saved.outcome), { quest: cloudwellRimCircuit.id, proof });
      report.directedSpans.push({ reached, receipt: saved });
      await save();
    }
    const readyRaw = await records();
    assert.equal(JSON.parse(JSON.parse(readyRaw).state)[cloudwellRimCircuit.id].status, 'ready');
    report.stage = 'recover the earned circuit offline and complete it in the Adventure Journal';
    const reopen = async () => {
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await ready();
      assert.equal(await page.evaluate(() => navigator.onLine), false);
      await closeHelp();
    };
    await context.setOffline(true);
    await reopen();
    assert.equal(await records(), readyRaw);
    report.exactReadyRecovery = true;
    await tap('Adventure Journal');
    await tap('Complete ' + cloudwellRimCircuit.name, journal);
    assert.equal((await receipt(cloudwellRimCircuit.id + ':complete')).revision, 6);
    const completed = await records();
    assert.equal(JSON.parse(JSON.parse(completed).state)[cloudwellRimCircuit.id].status, 'completed');
    await reopen();
    await tap('Adventure Journal');
    await journal.getByRole('heading', { name: cloudwellRimCircuit.name, exact: true }).waitFor();
    assert.equal(await records(), completed);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), prior.key), prior.value);
    assert.deepEqual(report.errors, []);
    Object.assign(report, { stage: 'complete', pass: true, offline: true, exactCompletedRecovery: true,
      priorSavePreserved: true, ledger: JSON.parse(completed) });
  } catch (error) {
    report.failure = error.message;
    if (page) report.observed = await page.evaluate(() => ({
      pose: window.__mythwroughtTest?.m5ObservedPose(), status: document.querySelector('#status')?.textContent,
      journal: document.querySelector('dialog.adventure-fixture-dialog')?.textContent,
    })).catch(() => null);
    throw error;
  } finally {
    try { await save(); } finally { await browser?.close(); }
  }
}
