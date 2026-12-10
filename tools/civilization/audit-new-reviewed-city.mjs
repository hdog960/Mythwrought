import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { reviewedSettlementReservationKey, villagePlacementWitnessKey } from '../../src/civilization/placement-owner.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { SELECTED_SEED_KEY } from '../../src/seeds.mjs';

const root = resolve(import.meta.dirname, '../..');
const offline = process.argv.includes('--offline');
const temperate = process.argv.includes('--temperate');
const woodland = process.argv.includes('--woodland');
const town = process.argv.includes('--town');
const historical = process.argv.includes('--historical');
const retrySetup = process.argv.includes('--retry-setup');
const initialFallback = process.argv.includes('--initial-fallback');
assert.ok([offline, historical, retrySetup, initialFallback].filter(Boolean).length <= 1);
assert.ok(!initialFallback || woodland || town);
assert.ok([temperate, woodland, town].filter(Boolean).length <= 1);
assert.ok(process.argv.slice(2).every(argument => ['--offline', '--temperate', '--woodland', '--town', '--historical',
  '--retry-setup', '--initial-fallback'].includes(argument)));
const { review } = await (town ? import('../../assets/civilization/seed19-town/review.mjs') :
  woodland ? import('../../assets/civilization/negative743-woodland/review.mjs') :
  temperate ? import('../../assets/civilization/negative88-temperate/review.mjs') :
  import('../../assets/civilization/seed42/review.mjs'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { scope, placementSha256, pavedStageSha256 } = review;
const archive = resolve(root, 'docs/developer-checkpoints/evidence', town ? '2026-12-10/v396-seed19-town.stage.json.gz' :
  woodland ? '2026-12-10/v395-woodland.stage.json.gz' :
  temperate ? '2026-12-10/v392-negative88-temperate-city.stage.json.gz' : '2026-12-05/v362-seed42-terrain-planned-city.stage.json.gz');
const { placement, paved } = JSON.parse(gunzipSync(await readFile(archive)));
assert.equal(sha256(placement), placementSha256);
assert.equal(sha256(paved), pavedStageSha256);
const city = openVillagePlacementStage(placement, scope).stage;
const road = openVillagePlacementStage(paved, scope).stage;
const keys = villagePlacementSaveKeys(scope.seed, review);
const witness = V8_STORAGE_PREFIX + villagePlacementWitnessKey(scope.seed);
const interruption = V8_STORAGE_PREFIX + keys.pack2[0];
const base = V8_STORAGE_PREFIX + keys.base[0];
const priorSeeds = initialFallback && town ? [180, -743] : [180];
const prior = priorSeeds.map(seed => V8_STORAGE_PREFIX + villagePlacementSaveKeys(seed).base[0]);
const expected = { scope, includePack3: review.includePack3, witness,
  exact: sha256(JSON.stringify(road.staged)), refs: [villagePlacementReceiptReference(scope, placementSha256),
    villagePlacementReceiptReference(scope, pavedStageSha256, 'road')] };

const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if ((historical || initialFallback) && pathname === '/rehearse')
    return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>World save rehearsal</title>');
  const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
const timeout = 240_000;

async function enterSeed(page, seed) {
  return page.waitForFunction(seed => window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed ||
    document.querySelector('#notice')?.textContent.includes('World creation refused'), seed, { timeout, polling: 200 });
}

async function readCity(page) {
  return page.evaluate(async ({ scope, includePack3, witness, refs }) => {
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const native = readVillagePlacementSave(mountainV8Storage(localStorage), scope.seed, { includePack3 });
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(native)));
    const receipts = await Promise.all(refs.map(reference => readCombinedVillagePlacementReceipt({
      reference, indexedDB, isCurrent: () => true })));
    return { seed: window.__mythwroughtTest?.fourBiomeProfile()?.seed,
      generator: window.__mythwroughtTest?.fourBiomeProfile()?.generator,
      digest: [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join(''),
      receipts: receipts.map(row => row?.replayed ? row.receipt.revision : null),
      buildings: receipts[0]?.receipt && JSON.parse(receipts[0].receipt.outcome).placements?.length,
      witnessRetired: localStorage.getItem(witness) === null };
  }, expected);
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = { browser: browser.version(), scope, placementSha256, pavedStageSha256, runs: {} };
  if (historical) {
    const context = await browser.newContext({ viewport: { width: 800, height: 460 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(origin + '/rehearse');
    const { saved, cell, material } = await page.evaluate(async ({ seed, generator }) => {
      const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
      const { mountainV8Storage, setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
      const { BLOCK } = await import('/src/voxel.mjs');
      const { world } = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      const cell = [0, 64, 0], material = BLOCK.STONE;
      if (world.get(...cell) !== BLOCK.AIR || !world.set(...cell, material) || !saveM2World(mountainV8Storage(localStorage), world).ok)
        throw Error('Could not save the historical player edit');
      setMountainV8Active(localStorage, true);
      const saved = Object.fromEntries(Object.entries(localStorage));
      return { saved, cell, material };
    }, scope);
    await page.goto(origin + '/?alpha-preview=1', { waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    const result = await readCity(page);
    assert.equal(result.seed, scope.seed);
    assert.equal(result.generator, scope.generator);
    assert.deepEqual(result.receipts, [null, null]);
    assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), material);
    assert.ok(await page.evaluate(saved => Object.entries(saved).every(([key, value]) => localStorage.getItem(key) === value), saved));
    report.runs.historical = { seed: result.seed, generator: result.generator, existingSaveExact: true,
      playerEditPreserved: true, cityReceiptsCreated: 0 };
    await context.close();
  }
  for (const interrupt of historical ? [] : offline || retrySetup || initialFallback ? [false] : [false, true]) {
    const context = await browser.newContext({ viewport: { width: 800, height: 460 },
      serviceWorkers: offline ? 'allow' : 'block' });
    if (interrupt) await context.addInitScript(({ interruption, witness }) => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage && key === interruption && this.getItem(witness) && !sessionStorage.getItem('permit-recovery')) {
          sessionStorage.setItem('interrupted-placement', 'yes');
          throw new DOMException('Simulated storage interruption', 'QuotaExceededError');
        }
        return write.call(this, key, value);
      };
    }, { interruption, witness });
    const page = await context.newPage();
    if (retrySetup) await page.route('**/catalog.json.gz', route => route.abort());
    if (retrySetup || initialFallback) {
      await page.addInitScript(({ selection, reservation, seed, generator }) => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && key === selection && value === String(seed)) {
            if (this.getItem(reservation) === generator) sessionStorage.setItem('reserved-before-select', 'yes');
          }
          return write.call(this, key, value);
        };
      }, { selection: V8_STORAGE_PREFIX + SELECTED_SEED_KEY,
        reservation: V8_STORAGE_PREFIX + reviewedSettlementReservationKey(scope.seed), seed: scope.seed, generator: scope.generator });
    }
    const warnings = [];
    const requestedGeometry = new Set();
    let geometryRequests = 0;
    page.on('pageerror', error => warnings.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    page.on('request', request => {
      const path = new URL(request.url()).pathname;
      if (path.endsWith('.json.gz')) {
        requestedGeometry.add(path);
        geometryRequests++;
      }
    });
    page.on('dialog', dialog => dialog.accept());
    const launch = origin + '/?alpha-preview=1';
    const getPriorSave = () => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), prior);
    let original;
    if (initialFallback) {
      await page.goto(origin + '/rehearse');
      await page.evaluate(async ({ generator, priorSeeds }) => {
        const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
        for (const seed of priorSeeds) await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      }, { generator: scope.generator, priorSeeds });
      original = await getPriorSave();
      await page.goto(launch, { waitUntil: 'domcontentloaded' });
    } else {
      await page.goto(launch, { waitUntil: 'domcontentloaded' });
      await enterSeed(page, 180);
      assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), 180, warnings.join('\n'));
      if (offline) {
        await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout, polling: 250 });
        await context.setOffline(true);
      }
      original = await getPriorSave();
      await page.locator('#menu').click();
      await page.locator('#seedInput').fill(String(scope.seed));
      const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame(), timeout }).catch(async error => {
        const message = await page.locator('#seedMessage').textContent();
        throw Error(message + '\nCatalog and geometry files requested ' + requestedGeometry.size + '\n' + warnings.join('\n'), { cause: error });
      });
      await Promise.all([navigation, page.locator('#switchWorld').click()]);
    }
    assert.ok(original.every(Boolean), 'A prior seed is missing');
    await enterSeed(page, scope.seed);
    if (retrySetup || initialFallback) assert.equal(await page.evaluate(() => sessionStorage.getItem('reserved-before-select')), 'yes');
    if (retrySetup) {
      const refused = await readCity(page);
      assert.equal(refused.seed, undefined);
      assert.equal(refused.digest, review.priorSaveSha256);
      assert.deepEqual(refused.receipts, [null, null]);
      assert.ok(refused.witnessRetired);
      const held = await page.evaluate(async seed => {
        const { openCombinedVillagePlayLease } = await import('/src/civilization/placement-owner.mjs');
        const unrelated = await openCombinedVillagePlayLease({ storage: localStorage, seed: 180 });
        unrelated.close();
        try {
          const premature = await openCombinedVillagePlayLease({ storage: localStorage, seed });
          premature.close();
          return false;
        } catch (error) { return error.message.includes('New settlement preparation is pending'); }
      }, scope.seed);
      assert.ok(held, 'The pending slot admitted a competing reader before placement');
      await page.unroute('**/catalog.json.gz');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
    }
    let foreignBytesPreserved;
    if (interrupt) {
      const torn = await page.evaluate(({ interruption, witness, base }) => {
        const previous = localStorage.getItem(interruption);
        sessionStorage.setItem('permit-recovery', 'yes');
        localStorage.setItem(interruption, 'foreign bytes');
        return { previous, base: localStorage.getItem(base), witness: localStorage.getItem(witness),
          interrupted: sessionStorage.getItem('interrupted-placement') === 'yes' };
      }, { interruption, witness, base });
      assert.ok(torn.interrupted && torn.witness && torn.base, warnings.join('\n'));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
      foreignBytesPreserved = await page.evaluate(({ interruption, witness, base, torn }) =>
        !window.__mythwroughtTest && localStorage.getItem(interruption) === 'foreign bytes' &&
        localStorage.getItem(witness) === torn.witness && localStorage.getItem(base) === torn.base,
      { interruption, witness, base, torn });
      assert.ok(foreignBytesPreserved, 'Stock startup modified a save with foreign bytes');
      await page.evaluate(({ interruption, previous }) => {
        if (previous === null) localStorage.removeItem(interruption);
        else localStorage.setItem(interruption, previous);
      }, { interruption, previous: torn.previous });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
    }
    const result = await readCity(page);
    assert.deepEqual(result, { seed: scope.seed, generator: scope.generator, digest: expected.exact,
      receipts: [1, 2], buildings: city.plots.length, witnessRetired: true }, warnings.join('\n'));
    const completedRequests = geometryRequests;
    if (retrySetup) await page.evaluate(async ({ seed, generator }) => {
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { reviewedSettlementReservationKey } = await import('/src/civilization/placement-owner.mjs');
      // Rehearse a document closed after both receipts committed but before reservation retirement.
      mountainV8Storage(localStorage).setItem(reviewedSettlementReservationKey(seed), generator);
    }, scope);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    assert.deepEqual(await readCity(page), result);
    if (retrySetup) assert.equal(geometryRequests, completedRequests, 'Receipt replay reopened geometry');
    assert.deepEqual(await getPriorSave(), original);
    const name = interrupt ? 'tornWrite' : offline ? 'installedOffline' : retrySetup ? 'startupRetry' :
      initialFallback ? 'initialFallback' : 'normal';
    report.runs[name] = {
      ...result, ...(interrupt ? { foreignBytesPreserved } : {}),
      ...(initialFallback || retrySetup ? { reservedBeforeSelection: true } : {}),
      ...(retrySetup ? { unverifiedStartupKeptPristineSave: true, pendingSlotReaderRefused: true,
        completedReceiptsRetiredReservationWithoutGeometry: true } : {}),
      coldReopenExact: true, priorSeedPreserved: true };
    await context.close();
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser?.close();
  server.close();
}
