import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { review } from '../../assets/civilization/seed42/review.mjs';
import { V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { villagePlacementWitnessKey } from '../../src/civilization/placement-owner.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';

const root = resolve(import.meta.dirname, '../..');
const offline = process.argv.includes('--offline');
assert.ok(process.argv.slice(2).every(argument => argument === '--offline'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { scope, placementSha256, pavedStageSha256 } = review;
const archive = resolve(root, 'docs/developer-checkpoints/evidence/2026-12-05/v362-seed42-terrain-planned-city.stage.json.gz');
const { placement, paved } = JSON.parse(gunzipSync(await readFile(archive)));
assert.equal(sha256(placement), placementSha256);
assert.equal(sha256(paved), pavedStageSha256);
const city = openVillagePlacementStage(placement, scope).stage;
const road = openVillagePlacementStage(paved, scope).stage;
const keys = villagePlacementSaveKeys(scope.seed, review);
const witness = V8_STORAGE_PREFIX + villagePlacementWitnessKey(scope.seed);
const interruption = V8_STORAGE_PREFIX + keys.pack2[0];
const base = V8_STORAGE_PREFIX + keys.base[0];
const prior = V8_STORAGE_PREFIX + villagePlacementSaveKeys(180).base[0];
const expected = { scope, includePack3: review.includePack3, witness,
  exact: sha256(JSON.stringify(road.staged)), refs: [villagePlacementReceiptReference(scope, placementSha256),
    villagePlacementReceiptReference(scope, pavedStageSha256, 'road')] };

const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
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
const timeout = 120_000;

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
  for (const interrupt of offline ? [false] : [false, true]) {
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
    const warnings = [];
    page.on('pageerror', error => warnings.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(origin + '/?alpha-preview=1', { waitUntil: 'domcontentloaded' });
    await enterSeed(page, 180);
    assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), 180, warnings.join('\n'));
    if (offline) {
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout, polling: 250 });
      await context.setOffline(true);
    }
    const original = await page.evaluate(key => localStorage.getItem(key), prior);
    assert.ok(original, 'The prior seed is missing');
    await page.locator('#menu').click();
    await page.locator('#seedInput').fill(String(scope.seed));
    const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame(), timeout }).catch(async error => {
      const message = await page.locator('#seedMessage').textContent();
      throw Error(message + '\n' + warnings.join('\n'), { cause: error });
    });
    await Promise.all([navigation, page.locator('#switchWorld').click()]);
    await enterSeed(page, scope.seed);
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
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    assert.deepEqual(await readCity(page), result);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), prior), original);
    report.runs[interrupt ? 'tornWrite' : offline ? 'installedOffline' : 'normal'] = {
      ...result, ...(interrupt ? { foreignBytesPreserved } : {}),
      coldReopenExact: true, priorSeedPreserved: true };
    await context.close();
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser?.close();
  server.close();
}
