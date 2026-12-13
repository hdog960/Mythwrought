import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const input = process.env.CIV_ORDINARY_STOCK_APPROACH;
const output = process.env.CIV_ORDINARY_VILLAGE_REPORT;
const origin = process.env.VEILREACH_ORIGIN;
assert.ok(input && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const route = JSON.parse(await readFile(input, 'utf8'));
const { seed, generator } = route;
assert.equal(createHash('sha256').update(JSON.stringify(route.route)).digest('hex'), route.routeSha256);
assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
const prior = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), bytes: JSON.stringify({ schema: 1, seed: 179, edits: [[42,64,-42,3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { seed, generator, approach: route.approach, routeSha256: route.routeSha256, stage: 'install', errors: [], groundStops: [] };
const wait = (fn, arg, timeout = 120000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
const village = () => page.evaluate(() => window.__mythwroughtTest.ordinaryVillageAcceptance());
const phase = () => page.locator('#scene').getAttribute('data-ordinary-village-phase');
const save = async () => {
  const temporary = output + '.writing';
  await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
  await rename(temporary, output);
};
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ prior, seed }) => {
    if (localStorage.getItem(prior.selection) === null) {
      localStorage.setItem(prior.selection, '179');
      localStorage.setItem(prior.key, prior.bytes);
    }
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = value => {
      if (value instanceof Int32Array && value.length === 1) {
        value[0] = seed;
        sessionStorage.setItem('civ-ordinary-random-requests', String(1 + Number(sessionStorage.getItem('civ-ordinary-random-requests'))));
        return value;
      }
      return original(value);
    };
  }, { prior, seed });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => !!window.__mythwroughtTest);
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await save();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  report.stage = 'ordinary New World';
  await save();
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await wait(({ seed, generator }) => {
    const profile = window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, { seed, generator }, 240000);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.ok(Number(await page.evaluate(() => sessionStorage.getItem('civ-ordinary-random-requests'))) > 0);
  assert.deepEqual(await village(), { site: null, citizens: [], tradeAvailable: false });
  const start = await pose();
  assert.ok(start.onGround && !start.creative && Math.hypot(start.x-route.spawn.x, start.feet-route.spawn.feet, start.z-route.spawn.z) < .07);
  report.stockSpawn = start;
  report.stage = 'ordinary Survival exploration';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  for (const point of overlandStops(route.route, [])) {
    const reached = await walkStockStop(page, point);
    report.groundStops.push({ point, reached });
    if (report.groundStops.length % 20 === 0) await save();
  }
  report.stage = 'verify generated placement and residents';
  await save();
  const finalState = await wait(() => {
    const scene = document.querySelector('#scene');
    const { ordinaryVillagePhase: phase, ordinaryVillageFailure: failure } = scene.dataset;
    return phase === 'placed' || phase === 'refused' ? { phase, failure } : false;
  }, undefined, 240000).then(handle => handle.jsonValue());
  assert.equal(finalState.phase, 'placed', JSON.stringify(finalState));
  const expectedSite = 'civ:surface-v1:' + seed + ':-1:-1';
  const identity = { site: expectedSite, seed, generator };
  assert.equal((await village()).site.site, expectedSite);
  const receipts = await page.evaluate(async identity => {
    const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
    return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
  }, identity);
  const placements = JSON.parse(receipts.receipt.outcome).placements;
  assert.equal(placements.length, 7);
  assert.equal(placements.filter(plot => plot.canonicalId.includes(':house:')).length, 4);
  assert.equal(receipts.paving.revision, 2);
  report.receipts = { placement: receipts.placementSha256, paving: receipts.pavedStageSha256, plots: placements };
  await wait(() => window.__mythwroughtTest?.ordinaryVillageAcceptance().citizens.length >= 9, undefined, 180000);
  report.liveVillage = await village();
  assert.ok(report.liveVillage.citizens.some(id => id.includes('redwash')));
  assert.equal(await page.evaluate(key => localStorage.getItem(key), prior.key), prior.bytes);
  assert.deepEqual(report.errors, []);
  report.stage = 'ordinary placement and resident registration verified';
  report.offline = true;
  await save();
  console.log(JSON.stringify({ seed, placed: placements.length, stops: report.groundStops.length, citizens: report.liveVillage.citizens.length }));
} catch (error) {
  report.failure = String(error);
  report.observed = await village().catch(() => null);
  report.observedPhase = await phase().catch(() => null);
  report.lastPose = await pose().catch(() => null);
  const detail = await page.locator('#scene').getAttribute('data-ordinary-village-failure').catch(() => null);
  if (detail) report.runtimeFailure = detail;
  throw error;
} finally {
  await save();
  await browser.close();
}
