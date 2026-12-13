import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { pack3OverlayKey } from '../src/builder-assets/pack3-live.mjs';
import { chunkCoord } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_INDEXED_ROOF_FIXTURE: input, CIV_INDEXED_ROOF_REPORT: output } = process.env;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const fixture = await readOriginalRoof();
assert.equal(fixture.geometry.length, 56);
assert.equal(new Set(fixture.geometry.map(row => row.at.join(','))).size, 56);
const { chromium } = createRequire(import.meta.url)('playwright');
async function readOriginalRoof() {
  const sourceVersion = '36de683cb4b88c7fed96e38ac076088bed54a76eb69e2da0035304b86fee7d8d';
  const payload = gunzipSync(await readFile(input ?? new URL('../assets/civilization/ordinary-desert-production/housing/' +
    sourceVersion + '.json.gz', import.meta.url)));
  assert.equal(createHash('sha256').update(payload).digest('hex'), sourceVersion);
  const blueprint = JSON.parse(payload);
  assert.equal(blueprint.id, 'r1:house:snow:small:003');
  const alignment = [5, 14, 6];
  const geometry = blueprint.placements.filter(cell => cell.asset === 'pack3:025' && cell.orientation === 'north')
    .map(({ at, asset, orientation }) => ({ at: at.map((value, axis) => value + alignment[axis]), asset, orientation }))
    .filter(({ at: [x, y, z] }) => chunkCoord(x) === 0 && chunkCoord(z) === 0 && runtimeSectionForY(y) === 1);
  return { canonicalId: blueprint.id, sourceVersion, geometry, blockId: 111 };
}
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { source: fixture.canonicalId, sourceVersion: fixture.sourceVersion,
  asset: 'pack3:025', yaw: 0, stage: 'install original indexed roof candidate', errors: [] };
const wait = (fn, value, timeout = 120000) => page.waitForFunction(fn, value, { timeout, polling: 90 });
const readRoof = ({ seed, geometry }) => page.evaluate(async ({ key, geometry }) => {
  const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const test = window.__mythwroughtTest;
  return { raw: mountainV8Storage(localStorage).getItem(key), cells: geometry.map(({ at }) => test.pack3Block(...at)),
    indexedSections: Number(document.querySelector('#scene').dataset.pack3IndexedSections) };
}, { key: pack3OverlayKey(seed), geometry });
page.on('pageerror', error => report.errors.push(error.message));

try {
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const seed = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose().seed);
  report.stage = 'mount exact roof cells through the live Pack 3 builder';
  for (const row of fixture.geometry) {
    const placed = await page.evaluate(row => window.__mythwroughtTest.placeBuilderAsset(row), row);
    assert.ok(placed.ok, JSON.stringify({ row, placed }));
  }
  await wait(() => Number(document.querySelector('#scene').dataset.pack3IndexedSections) > 0);
  const before = await readRoof({ seed, geometry: fixture.geometry });
  assert.ok(before.raw, 'Canonical Pack 3 roof overlay is missing');
  assert.ok(before.cells.every(cell => cell?.id === fixture.blockId && cell?.yaw === 0),
    'Live roof changed one or more original Pack 3 cells');
  const keptBaseline = await page.evaluate(() => window.__mythwroughtTest.gpuUploadFaults());
  assert.deepEqual(keptBaseline, []);
  report.stage = 'restore the indexed original roof offline';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(() => Number(document.querySelector('#scene').dataset.pack3IndexedSections) > 0);
  const after = await readRoof({ seed, geometry: fixture.geometry });
  assert.equal(after.raw, before.raw);
  assert.deepEqual(after.cells, before.cells);
  assert.deepEqual(report.errors, []);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  Object.assign(report, { stage: 'indexed original roof rendered and recovered exactly offline', seed,
    exactOriginalCells: before.cells.length, indexedSections: after.indexedSections,
    overlaySha256: createHash('sha256').update(after.raw).digest('hex') });
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
  await browser.close();
}
