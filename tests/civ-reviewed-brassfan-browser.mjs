import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';

const seed = Number(process.env.BRASSFAN_SEED);
const output = process.env.BRASSFAN_STOCK_REPORT;
assert.ok(Number.isSafeInteger(seed) && output, 'Set BRASSFAN_SEED and BRASSFAN_STOCK_REPORT');
const root = new URL('../', import.meta.url);
const directory = new URL('assets/civilization/seed' + seed + '-v55-brassfan/', root);
const evidence = new URL('docs/developer-checkpoints/evidence/2026-12-12/', root);
const [
  { review }, roomsBySeed, { openVillagePlacementStage, villagePlacementReceiptReference },
  { SELECTED_SEED_KEY, worldSlotKey },
] = await Promise.all([
  import(new URL('review.mjs', directory)),
  readFile(new URL('v855-brassfan-room-stances.json', evidence), 'utf8').then(JSON.parse),
  import(new URL('src/civilization/placement-stage.mjs', root)), import(new URL('src/seeds.mjs', root)),
]);
const rooms = roomsBySeed.find(row => row.seed === seed).rooms;
const { scope, placementSha256, pavedStageSha256 } = review;
const record = gunzipSync(await readFile(new URL('paving.json.gz', directory))).toString('utf8');
assert.equal(createHash('sha256').update(record).digest('hex'), pavedStageSha256);
const { stage } = openVillagePlacementStage(record, scope);
const source = JSON.parse(await readFile(new URL('v855-native-brassfan-approaches.json', evidence), 'utf8')).results.find(row => row.scope.seed === seed);
assert.equal(source.pavingSha256, pavedStageSha256);
const expectedPlacement = villagePlacementReceiptReference(scope, placementSha256);
const expectedPaving = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
const historical = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), save: JSON.stringify({
  schema: 1, seed: 179, edits: [[42, 64, -42, 3]],
}) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 720, height: 360 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { scope, stage: 'install and cache exact Alpha candidate', errors: [], rooms: [] };
const wait = (predicate, values, timeout = 90000) => page.waitForFunction(predicate, values, { timeout, polling: 100 });
const active = async () => {
  const result = await wait(({ seed, generator }) => {
    const notice = document.querySelector('#notice');
    if (!notice.hidden && /refused|paused/.test(notice.textContent)) return notice.textContent;
    const session = window.__mythwroughtTest?.fourBiomeProfile();
    const scene = document.querySelector('#scene');
    return session?.seed === seed && session.generator === generator && notice.hidden &&
      scene.dataset.mobWriter === 'active';
  }, scope, 150000);
  assert.equal(await result.jsonValue(), true);
};
const readReceipts = () => page.evaluate(async scope => {
  const { readReviewedSettlementReceipts } = await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({ ...scope, indexedDB, verifyCurrent: () => true });
}, scope);
const readTerrain = () => page.evaluate(async ({ seed, includePack3 }) => {
  const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  return readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3 });
}, { seed, includePack3: review.includePack3 });

async function observeRoom(room) {
  const { standing, anchor, floor, variant, rotation } = room;
  await page.evaluate(({ standing, anchor }) => {
    window.__mythwroughtTest.teleportCave(...standing);
    window.__mythwroughtTest.aimAtStagedPoint(anchor[0] + .5, anchor[1] + .35, anchor[2] + .5);
  }, room);
  return (await wait(({ standing: [x, feet, z], anchor, floor, variant, rotation }) => {
    const game = window.__mythwroughtTest, current = game.m5ObservedPose(), scene = document.querySelector('#scene');
    const bed = game.pack5Block(...anchor);
    if (!current.onGround || current.creative || Math.abs(current.feet - feet) >= .04 ||
       Math.hypot(current.x - x - .5, current.z - z - .5) >= .09 || scene.dataset.pendingChunks !== '0' ||
       game.block(x, feet - 1, z) !== floor || bed?.symbolicId !== 'pack5:082' ||
       bed.variant !== variant || bed.rotation !== rotation) return null;
    return { pose: current, anchor: bed.anchor, variant: bed.variant, rotation: bed.rotation };
  }, { standing, anchor, floor, variant, rotation })).jsonValue();
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, save);
  }, historical);
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4331/') + '?alpha-preview');
  await wait(() => Boolean(window.__mythwroughtTest));
  const supported = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  });
  assert.equal(supported, true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  report.stage = 'start an ordinary new seed with the origin disconnected';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const receipts = await readReceipts();
  assert.deepEqual(receipts.scope, scope);
  assert.deepEqual([receipts.placement.revision, receipts.paving.revision], [1, 2]);
  assert.equal(receipts.placement.request.evidence, expectedPlacement);
  assert.equal(receipts.paving.request.evidence, expectedPaving);
  assert.equal(receipts.paving.outcome, expectedPaving);
  assert.deepEqual(await readTerrain(), stage.staged);
  const paved = await page.evaluate(road => road.filter(row => window.__mythwroughtTest.block(...row.at) === row.state.id).length, stage.road);
  assert.equal(paved, stage.road.length);
  report.paved = paved;

  report.stage = 'verify every original guest bed from grounded Survival';
  for (const room of rooms) report.rooms.push({ id: room.room, ...await observeRoom(room) });

  report.stage = 'reopen exact construction, roads and rooms offline';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  assert.deepEqual(await readReceipts(), receipts);
  assert.deepEqual(await readTerrain(), stage.staged);
  for (const room of rooms) assert.equal((await observeRoom(room)).variant, room.variant);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, exactOfflineRecovery: true,
    placementSha256, pavedStageSha256, nativeApproachPositions: source.road.length, oldSavePreserved: true });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose() })).catch(() => null);
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
