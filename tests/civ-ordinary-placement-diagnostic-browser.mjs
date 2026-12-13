import assert from 'node:assert/strict';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { worldSlotKey } from '../src/seeds.mjs';

const origin = process.env.VEILREACH_ORIGIN;
const [nativePath, siteId, output, ...coordinates] = process.argv.slice(2);
assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && nativePath && siteId && output &&
  coordinates.length === 3 && coordinates.every(value => /^-?\d+$/.test(value)),
'Pass a loopback origin, native production report, exact site ID, output path and prepared x, feet, z.');
const bytes = await readFile(nativePath);
const native = JSON.parse(nativePath.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const row = native.rows.find(candidate => candidate.site.id === siteId);
assert.ok(native.qualifiedVersions > 0 && row?.state === 'native-draft' && row.verifiedHomes.length >= 8);
const scope = { site: siteId, seed: row.seed, generator: row.generator };
const expected = { placement: row.placementSha256, paving: row.pavingSha256 };
const roomIds = row.verifiedHomes.map(home => home.id);
const occupied = [180, -743, 19, -88, 27051, 27193].map(seed =>
  [worldSlotKey(seed), JSON.stringify({ schema: 1, seed, edits: [] })]);
const report = { scope, evidenceKind: 'Installed placement and recovery from a prepared approach', errors: [], phases: [] };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 580, height: 330 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
page.on('pageerror', error => report.errors.push(error.message));
const wait = (observe, argument, timeout = 180000) => page.waitForFunction(observe, argument, { timeout, polling: 250 });
const announce = () => page.evaluate(() => ({
  status: window.__mythwroughtTest.ordinarySettlementStatus(),
  live: window.__mythwroughtTest.ordinaryVillageAcceptance(),
  failure: document.querySelector('#scene').dataset.ordinaryVillageFailure,
}));
const readReceipts = () => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  const receipts = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
  return { placement: receipts.placementSha256, paving: receipts.pavedStageSha256 };
}, scope);

try {
  await page.addInitScript(({ occupied, seed }) => {
    for (const [key, value] of occupied) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    const generate = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = buffer => {
      if (!(buffer instanceof Int32Array) || buffer.length !== 1) return generate(buffer);
      buffer[0] = seed;
      return buffer;
    };
  }, { occupied, seed: scope.seed });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => window.__mythwroughtTest?.ordinarySettlementStatus()?.enabled);
  assert.deepEqual(await page.evaluate(() => window.__mythwroughtTest.fourBiomeProfile()), {
    kind: 'mythwrought-generation-profile', version: 1, seed: scope.seed, generator: scope.generator,
  });
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.initial = await announce();
  assert.equal(report.initial.live.site, null);
  assert.equal(report.initial.status.pack5Ready, false);
  const offline = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  });
  assert.equal(offline, true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.preparedApproach = await page.evaluate(point => {
    const game = window.__mythwroughtTest;
    const result = game.teleportCave(...point);
    game.setOrientation(0, -1.12);
    return result;
  }, coordinates.map(Number));
  await save();
  const started = performance.now();
  let observed;
  do {
    observed = await announce();
    const { phase } = observed.status;
    if (phase && report.phases.at(-1)?.phase !== phase)
      report.phases.push({ phase, wallMilliseconds: Math.round(performance.now() - started) });
    report.observed = observed;
    await save();
    assert.ok(!phase || ['surveying', 'building', 'placed'].includes(phase), JSON.stringify(observed));
    if (observed.live.site?.site === siteId && roomIds.every(id => observed.live.citizens.includes(id))) break;
    await new Promise(resolve => setTimeout(resolve, 1000));
  } while (performance.now() - started < 240000);
  assert.equal(observed.live.site?.site, siteId);
  assert.ok(roomIds.every(id => observed.live.citizens.includes(id)));
  report.receipts = await readReceipts();
  assert.deepEqual(report.receipts, expected);
  await save();
  const reopened = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(reopened?.fromServiceWorker());
  await wait(({ siteId, roomIds }) => {
    const state = window.__mythwroughtTest?.ordinaryVillageAcceptance();
    return state?.site?.site === siteId && state.phase === 'reopened' && roomIds.every(id => state.citizens.includes(id));
  }, { siteId, roomIds });
  assert.deepEqual(await readReceipts(), expected);
  report.cold = await announce();
  report.offline = !await page.evaluate(() => navigator.onLine);
  assert.equal(report.offline, true);
  assert.equal(report.cold.live.citizens.length, observed.live.citizens.length);
  assert.deepEqual(report.errors, []);
  await save();
} catch (error) {
  report.failure = String(error);
  await save();
  throw error;
} finally {
  await browser.close();
}
