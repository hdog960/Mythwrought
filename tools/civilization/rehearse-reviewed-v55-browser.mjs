import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [checkout, stagePath, ...flags] = process.argv.slice(2);
const offline = flags[0] === '--offline';
assert.ok(checkout && stagePath && flags.length === Number(offline),
  'Pass the disposable receiving checkout and exact v55 stage archive. Add --offline to check the installed worker.');
const root = resolve(checkout);
const { chromium } = createRequire(import.meta.url)('playwright');
const { openVillagePlacementStage } = await import(pathToFileURL(resolve(root, 'src/civilization/placement-stage.mjs')));
const { SELECTED_SEED_KEY, worldSlotKey } = await import(pathToFileURL(resolve(root, 'src/seeds.mjs')));
const { review } = await import(pathToFileURL(resolve(root, 'assets/civilization/seed27206-v55-desert-village/review.mjs')));
const { desertVillageHomes } = await import(pathToFileURL(resolve(root, 'assets/civilization/seed27206-v55-desert-village/residents.mjs')));
const identity = review.scope;
const archive = await readFile(stagePath);
const bundle = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(archive) : archive);
const staged = openVillagePlacementStage(bundle.paved, identity).stage;
const scope = '/Mythwrought/';
const mimetypes = {'.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml', '.css':'text/css'};
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(scope)) throw Error('Out of local scope');
    const relative = path.slice(scope.length) || 'index.html';
    const file = resolve(root, relative);
    if (!file.startsWith(root + sep)) throw Error('Out of checkout');
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mimetypes[extname(file)] || 'application/octet-stream' }).end(bytes);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report = { identity, chromium: browser.version(), approvedReview: review.placementSha256, errors: [] };
const context = await browser.newContext({ viewport: {width: 720,height: 390}, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => { report.confirm = dialog.message(); return dialog.accept(); });
const historical = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179),
  bytes: JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]}) };
const wait = (fn, arg) => page.waitForFunction(fn, arg, {timeout: 110000, polling: 125});
const url = 'http://127.0.0.1:' + server.address().port + scope + '?alpha-preview&frontier-qualification=gleamstep-ecology';
const readVillage = () => page.evaluate(async ({ scope, identity }) => {
  const [{ readReviewedSettlementReceipts }, { readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import(scope + 'src/civilization/reviewed-settlement-startup.mjs'),
    import(scope + 'src/civilization/placement-save-repair.mjs'),
    import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const receipts = await readReviewedSettlementReceipts({ ...identity, indexedDB, verifyCurrent: () => true });
  const bytes = readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed);
  return { receipts, bytes };
}, { scope, identity });
const approvedPaving = staged.road[0].at;
const waitGame = () => wait(({ generator, paving }) => window.__mythwroughtTest?.fourBiomeProfile()?.generator === generator &&
  window.__mythwroughtTest.block(...paving) === 71, { generator: identity.generator, paving: approvedPaving });
const readResident = () => page.evaluate(() => window.__mythwroughtTest.stockGeneratedVillageResidents?.() ?? []);
try {
  await page.addInitScript(({ selection, key, bytes }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(key, bytes);
    }
  }, historical);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await wait(() => window.__mythwroughtTest && Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.bytes);
  if (offline) {
    await page.evaluate(async scope => {
      const { ensureM5OfflineCache } = await import(scope + 'src/manual-biomes/m5-offline-registration.mjs');
      const installed = await ensureM5OfflineCache();
      if (!installed.supported) throw Error(installed.reason);
    }, scope);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 240000 });
    report.worker = await page.evaluate(() => new URL(navigator.serviceWorker.controller.scriptURL).pathname);
    await context.setOffline(true);
  }
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(identity.seed));
  await page.locator('#switchWorld').click();
  await waitGame();
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const opened = await readVillage();
  assert.equal(opened.receipts.placement.revision, 1);
  assert.equal(opened.receipts.paving.revision, 2);
  assert.deepEqual(opened.bytes, staged.staged);
  report.stockCreation = { buildings: staged.plots.length, pavingCells: staged.road.length, revisions: [1, 2], exactStageBytes: true };
  await wait(() => Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) {
    assert.equal(reload.fromServiceWorker(), true);
    report.offlineWorkerReload = true;
  }
  await waitGame();
  assert.deepEqual(await readVillage(), opened);
  report.stockColdRecovery = true;
  const ids = desertVillageHomes.map(({ id }) => id);
  await wait(ids => (window.__mythwroughtTest.stockGeneratedVillageResidents?.() ?? []).length === ids.length, ids);
  const registered = await readResident();
  assert.deepEqual(registered.map(({ id }) => id).sort(), ids.toSorted());
  assert.ok(registered.every(row => row.registrationRevision === 1 && row.placementRevision === 1));
  report.stockResidents = registered.map(({ id, registrationRevision, placementRevision }) => ({id, registrationRevision, placementRevision}));
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.bytes);
  assert.deepEqual(report.errors, []);
  report.historicalSavePreserved = true;
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  report.current = await page.evaluate(() => ({
    generator: window.__mythwroughtTest?.fourBiomeProfile()?.generator,
    writer: document.querySelector('#scene')?.dataset.mobWriter,
    furnishings: document.querySelector('#pack5Status')?.textContent,
    status: document.querySelector('#status')?.textContent,
    residents: window.__mythwroughtTest?.stockGeneratedVillageResidents?.(),
  })).catch(() => null);
  process.exitCode = 1;
} finally {
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  await new Promise(ready => server.close(ready));
}
