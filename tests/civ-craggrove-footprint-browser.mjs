const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [fixturePath, output, mode, ...extra] = process.argv.slice(2);
assert.ok(fixturePath && output && !extra.length && (!mode || mode === '--prepare'));
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_CRAGGROVE_PROFILE: directory, CIV_CRAGGROVE_RELEASE: release, CIV_CRAGGROVE_MANIFEST: manifest } = process.env;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = await readFile(fixturePath);
const { identity, house, placement, paving, expected, cuts, outside, portal, journal, originalCourse, originalShapes,
  historical: fixtureHistory } = JSON.parse(gunzipSync(bytes));
assert.deepEqual(identity, { seed: 167826651, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:167826651:9:8' });
assert.deepEqual(expected, [sha(placement), sha(paving)]);
if (journal) {
  assert.equal(sha(bytes), 'cf8a80a1fb6a18767cfabc7ca3305620c9e590daef428b30b94bbb46846d54cf');
  assert.deepEqual(expected, ['33d46fb5f0ce04d4b307bba464e71dd11b7868e1dccd57c838c19a29d94f5781',
    '8f713e7c05fd9c61d9393f0dc888bf4564fc5afed4df96994c3aaccbc116cf31']);
  assert.equal(journal.writes.length, 8);
  assert.ok(originalShapes.roof && originalShapes.fitting && originalShapes.doors.length === 4);
  assert.equal(originalCourse.walk.doorPairsChecked, 2);
  assert.deepEqual(cuts.map(({ original, cold }) => [original, cold]), [[507, 3], [508, 3]]);
} else assert.deepEqual(expected, ['970230cc1ab56fbf2cf8abdd5145cec770b241e729b9f56e404239c20f5055c6',
  'e4b25931da60a390d36b3086076d92c0607b090c243601ed577e050cc993c10f']);
assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
const { stage } = openVillagePlacementStage(paving, identity);
assert.deepEqual(stage.plots, [house]);
assert.equal(stage.road.length, 5);
assert.equal(cuts.length, journal ? 2 : 22);
const name = describeProceduralSettlement({ id: identity.site, biome: 'mountain', classification: 'village' }).name;
const report = { identity, name, house, fixtureSha256: sha(bytes), receipts: expected, stage: 'exact prepared original house fixture',
  knownScope: 'One original receiving and terrain proof', ordinaryVillageQualified: false, errors: [],
  ...(journal && { native: originalCourse, detachedJournal: { writes: journal.writes.length, status: 'authenticated fixture' } }) };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
await save();
if (mode === '--prepare') process.exit(0);

assert.ok(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin) && directory && release && /^[a-f0-9]{64}$/.test(manifest));
const { status, bytes: served } = await fetch(new URL('nonblock-stage-assets.json', origin)).then(async response =>
  ({ status: response.status, bytes: Buffer.from(await response.arrayBuffer()) }));
assert.deepEqual([status, sha(served)], [200, manifest]);
assert.deepEqual(await readdir(directory).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
}), [], 'Use a fresh disposable Craggrove profile');
const { chromium } = __prestigeInstalledDependency;
const historical = fixtureHistory ?? { key: worldSlotKey(179), bytes: JSON.stringify({ seed: 179, schema: 1, edits: [] }) };
assert.equal(historical.key, worldSlotKey(179));
let context;
async function openProcess(offline) {
  context = await chromium.launchPersistentContext(directory, { executablePath, viewport: { width: 732,height: 414 },
    isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  if (offline) await context.setOffline(true);
  else await page.addInitScript(({ historical, selected }) => {
    if (localStorage.getItem(selected) !== null) return;
    localStorage.setItem(historical.key, historical.bytes);
    localStorage.setItem(selected, '179');
  }, { historical, selected: SELECTED_SEED_KEY });
  return page;
}
async function verifyColdTerrain(page) {
  const ready = await page.waitForFunction(({ seed, generator }) => {
    const notice = document.getElementById('notice');
    if (!notice?.hidden && /^World creation refused:/.test(notice?.textContent ?? '')) return notice.textContent;
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, identity, { timeout: 180000 });
  const result = await ready.jsonValue();
  assert.equal(result, true, typeof result === 'string' ? result : 'Stock world did not open');
  const observed = await page.evaluate(async ({ identity, cuts, historical, includePack3, originalShapes }) => {
    const [{ inspectCombinedVillagePlacement }, { readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-save-repair.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const receipt = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
    const game = window.__mythwroughtTest;
    const shapes = originalShapes && {
      roof: game.pack3Block(...originalShapes.roof.at),
      fitting: game.manual14Block(...originalShapes.fitting.at),
      doors: originalShapes.doors.map(({ at }) => ({ at, value: game.block(...at) })),
      ground: { at: originalShapes.ground.at, value: game.block(...originalShapes.ground.at) },
    };
    return { offline: !navigator.onLine, cuts: cuts.map(({ at }) => game.block(...at)), errors: game.gpuUploadFaults(),
      worker: navigator.serviceWorker.controller?.scriptURL, ...(shapes && { shapes }),
      receipts: [receipt.placementSha256, receipt.pavedStageSha256], historical: localStorage.getItem(historical.key),
      image: readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, { includePack3 }) };
  }, { identity, cuts, historical, originalShapes, includePack3: Object.hasOwn(stage.staged, 'pack3') });
  assert.equal(observed.offline, true);
  assert.deepEqual(observed.cuts, cuts.map(row => row.cold));
  assert.deepEqual(observed.receipts, expected);
  assert.deepEqual(observed.errors, []);
  assert.equal(observed.historical, historical.bytes);
  assert.deepEqual(observed.image, stage.staged);
  if (originalShapes) {
    assert.ok(observed.worker?.startsWith(origin));
    assert.deepEqual(observed.shapes, originalShapes);
  }
  return { offline: observed.offline, cuts: observed.cuts, receipts: observed.receipts,
    exactOwners: Object.keys(observed.image), historicalUnchanged: true, gpuErrors: [],
    ...(journal && { worker: observed.worker, shapes: observed.shapes }) };
}
const paths = journal ? outside : outside.map(([, y, z]) => [portal[0][0], y, z]);
try {
  report.release = release;
  report.manifest = manifest;
  let page = await openProcess(false);
  report.stage = 'stage cache and exact signed placement and paving';
  await save();
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__mythwroughtTest));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  assert.equal(await page.evaluate(async () => (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 180000 });
  const setup = await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name, detachedJournal: journal });
  await context.setOffline(true);
  if (journal) {
    assert.deepEqual(setup, { state: 'journal-recoverable', exactBefore: true, writes: 8 });
    report.detachedJournal = setup;
    report.stage = 'disconnected stock startup reconciles the exact interrupted native pair';
    await save();
    await page.close();
    page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('crash', () => report.errors.push('Browser renderer crashed'));
    assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  } else {
    assert.equal(setup, true);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  }
  report.first = await verifyColdTerrain(page);
  report.stage = 'walk the original paved approach and house portal';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x,y,z]) => {
    window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x % 1, offsetZ: z % 1 });
  }, paths[0]);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround && window.__mythwroughtTest.flightInfo().resident);
  const stops = [...paths.slice(1), ...portal];
  report.walk = await walkStockStopBatch(page, stops);
  assert.equal(report.walk.blocked, undefined, JSON.stringify(report.walk.blocked));
  assert.equal(report.walk.completed.length, stops.length);
  if (journal) {
    const returnStops = [paths[0], ...stops.slice(0, -1)].reverse();
    report.returnWalk = await walkStockStopBatch(page, returnStops);
    assert.equal(report.returnWalk.blocked, undefined, JSON.stringify(report.returnWalk.blocked));
    assert.equal(report.returnWalk.completed.length, returnStops.length);
  }
  assert.deepEqual(await page.evaluate(() => window.__mythwroughtTest.gpuUploadFaults()), []);
  await context.close();
  context = undefined;
  report.stage = 'read the exact cut locations in an independent disconnected browser process';
  await save();
  const cold = await openProcess(true);
  assert.ok((await cold.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.cold = await verifyColdTerrain(cold);
  assert.deepEqual(report.cold, report.first);
  assert.deepEqual(report.errors, []);
  report.stage = 'original Craggrove house approach and disconnected terrain passed';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context?.close();
}
