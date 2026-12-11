import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const { chromium } = createRequire(resolve(root, 'package.json'))('playwright');
const missingReference = process.argv.includes('--missing-reference');
const compactReadback = process.argv.includes('--compact-readback');
const stock = missingReference || compactReadback || process.argv.includes('--stock');
const { assets } = JSON.parse(await readFile(resolve(root, 'nonblock-stage-assets.json'), 'utf8'));
const publicPaths = new Set(Object.keys(assets).map(path => path.slice(1)));
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/prepare') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Authored import audit</title>');
  const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  const module = file.startsWith(resolve(root, 'src') + sep) && file.endsWith('.mjs');
  const archive = /^\/assets\/civilization\/negative88-authored\/(desert|temperate)\.stage\.json\.gz$/.test(pathname);
  const shell = stock && file.startsWith(root + sep) && publicPaths.has(pathname);
  if (!module && !archive && !shell) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext({ viewport: { width: 900, height: 500 }, serviceWorkers: 'block' });
  const url = 'http://127.0.0.1:' + server.address().port;
  const page = await context.newPage();
  await page.goto(url + '/prepare');
  const result = await page.evaluate(async stock => {
    const { importReviewedAuthoredWorld } = await import('/src/civilization/reviewed-authored-import.mjs');
    const { openReviewedAuthoredSource } = await import('/src/civilization/reviewed-authored-source.mjs');
    const { openReadyReviewedAuthoredSlot } = await import('/src/civilization/reviewed-authored-startup.mjs');
    const { prepareReviewedAuthoredConstruction } = await import('/src/civilization/reviewed-authored-construction.mjs');
    const { openCombinedVillagePlayLease } = await import('/src/civilization/placement-owner.mjs');
    const { mountSettlementConstruction } = await import('/src/civilization/settlement-materializer.mjs');
    const { exportM2World, openM2World, planM2WorldChoice } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR: generator } = await import('/src/environment-ground.mjs');
    const { SELECTED_SEED_KEY, worldSlotKey } = await import('/src/seeds.mjs');
    const { BLOCK } = await import('/src/voxel.mjs');
    const seed = -88;
    const storage = mountainV8Storage(localStorage);
    const old = worldSlotKey(151);
    const preserved = 'Historical ordinary record';
    localStorage.setItem(old, preserved);
    const source = await openReviewedAuthoredSource(seed, generator);
    const { world } = await prepareReviewedAuthoredConstruction(source.authoredTerrain, source.sources);
    const overlay = [-2018, 5, -286];
    const edit = [6000, 200, 7000];
    if (!world.set(...overlay, BLOCK.AIR) || !world.set(...edit, BLOCK.WOOD)) throw Error('Exact backup fixture edits failed');
    const original = exportM2World(world);
    if (stock) {
      const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
      const { setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
      const historical = await createMountainV8IsolatedWorld('180', { confirmed: true, generator });
      if (!historical.world.set(0, 200, 0, BLOCK.WOOD) || !saveM2World(storage, historical.world).ok)
        throw Error('The historical starting world could not save');
      setMountainV8Active(localStorage, true);
      const historicalKey = worldSlotKey(180);
      return { original, historicalKey, historicalBytes: storage.getItem(historicalKey), edit, overlay };
    }
    const changed = JSON.parse(original);
    changed.authoredTerrain = changed.authoredTerrain.replace(/[\da-f]{64}/, '0'.repeat(64));
    const importFile = raw => importReviewedAuthoredWorld(raw, { confirmed: true, storage: localStorage, indexedDB, verifyCurrent: () => true });
    let wrongSource;
    try { await importFile(JSON.stringify(changed)); } catch (error) { wrongSource = error.message; }
    const untouchedAfterRefusal = storage.length === 0 && localStorage.length === 1 && localStorage.getItem(old) === preserved;
    const imported = await importFile(original);
    let sameSeed;
    try { await importFile(original); } catch (error) { sameSeed = error.message; }
    const lease = await openCombinedVillagePlayLease({ storage: localStorage, seed });
    try {
      const ready = await openReadyReviewedAuthoredSlot({ storage: localStorage, indexedDB, seed, generator, isCurrent: lease.isCurrent });
      if (!ready) throw Error('Imported world could not verify its original receipts');
      const cold = openM2World(storage, planM2WorldChoice(String(seed)), { authoredTerrain: ready.authoredTerrain }).world;
      const layers = mountSettlementConstruction(cold, storage);
      return { wrongSource, sameSeed, untouchedAfterRefusal,
        historicalExact: localStorage.getItem(old) === preserved, selectedByOwner: storage.getItem(SELECTED_SEED_KEY),
        authoredTerrainEdit: cold.get(...edit) === BLOCK.WOOD, removedPack2: cold.get(...overlay) === BLOCK.AIR,
        bytesExact: exportM2World(imported) === original && exportM2World(cold) === original,
        receipts: ready.pairs.flatMap(pair => [pair.placement.revision, pair.paving.revision]),
        counts: [cold.pack2Snapshot().cells.length, layers.manual14.snapshot().entries.length, layers.pack5.snapshot().entries.length] };
    } finally { lease.close(); }
  }, stock);
  if (stock) {
    const launch = url + '/?alpha-preview=1';
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failures.push(response.status() + ' ' + response.url()); });
    const ready = async seed => {
      await page.waitForFunction(seed => window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed ||
        /^(?:World creation refused|Import rejected)/.test(document.querySelector('#notice').textContent) ||
        document.querySelector('#status').textContent.startsWith('Import rejected'), seed, { timeout: 120000, polling: 200 })
        .catch(error => { throw Error('Stock world '+seed+' did not open. '+failures.join('\n'), { cause: error }); });
      assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), seed,
        await page.locator('#status').textContent() + '\n' + await page.locator('#notice').textContent());
    };
    page.on('dialog', dialog => dialog.accept());
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    await ready(180);
    await page.locator('#menu').click();
    await page.locator('#advancedMenu summary').click();
    await page.locator('#importFile').setInputFiles({ name: 'mythwrought-seed--88.json', mimeType: 'application/json', buffer: Buffer.from(result.original) });
    await ready(-88);
    let compactResult;
    if (compactReadback) {
      const archiveRequests = [];
      const recordArchive = request => {
        const file = new URL(request.url()).pathname;
        if (file.startsWith('/assets/civilization/negative88-authored/') && file.endsWith('.gz'))
          archiveRequests.push(file.split('/').at(-1));
      };
      page.on('request', recordArchive);
      const start = performance.now();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(-88);
      page.off('request', recordArchive);
      assert.deepEqual(archiveRequests, ['terrain-runs.json.gz']);
      compactResult = { requests: archiveRequests, reopenMs: Math.round(performance.now() - start) };
    }
    let missingReferenceResult;
    if (missingReference) {
      const readSlot = (phase, descriptor) => page.evaluate(async ({ phase, descriptor }) => {
        const [{ mountainV8Storage }, { authoredTerrainSlotKey }, { readVillagePlacementSave }] = await Promise.all([
          import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/persistence.mjs'),
          import('/src/civilization/placement-save-repair.mjs'),
        ]);
        const storage = mountainV8Storage(localStorage);
        const key = authoredTerrainSlotKey(-88);
        const observed = storage.getItem(key);
        const bytes = new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(storage, -88, { includePack3: true })));
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(byte => byte.toString(16).padStart(2, '0')).join('');
        if (phase === 'remove') storage.removeItem(key);
        else if (phase === 'restore') storage.setItem(key, descriptor);
        return { descriptor: observed, hash, gameStarted: Boolean(window.__mythwroughtTest) };
      }, { phase, descriptor });
      const original = await readSlot('remove');
      assert.ok(original.descriptor);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#notice')?.textContent.includes('World requires its saved authored terrain reference'),
        null, { timeout: 45000, polling: 200 });
      const refused = await readSlot('restore', original.descriptor);
      assert.deepEqual(refused, { descriptor: null, hash: original.hash, gameStarted: false });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(-88);
      const restored = await readSlot('read');
      assert.deepEqual(restored, original);
      missingReferenceResult = { startupRefused: true, preservedPhysicalSaveSha256: original.hash, exactReopenOnceReferenceReturned: true };
    }
    const cold = await page.evaluate(async ({ historicalKey, historicalBytes, edit, overlay, original }) => {
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { openM2World, planM2WorldChoice, exportM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
      const { openReadyReviewedAuthoredSlot } = await import('/src/civilization/reviewed-authored-startup.mjs');
      const { seed, generator } = window.__mythwroughtTest.fourBiomeProfile();
      const saved = mountainV8Storage(localStorage);
      const ready = await openReadyReviewedAuthoredSlot({ storage: localStorage, indexedDB, seed, generator, isCurrent: () => true });
      const { world } = openM2World(saved, planM2WorldChoice(String(seed)), { authoredTerrain: ready.authoredTerrain });
      const game = window.__mythwroughtTest;
      return { build: document.querySelector('meta[name="mythwrought-release"]').content, seed,
        originalSelectedThroughGameImport: true, exactImportedBytes: exportM2World(world) === original,
        historicalExact: saved.getItem(historicalKey) === historicalBytes,
        playerEditVisible: game.block(...edit) === 4, pavingEditVisible: game.block(...overlay) === 0,
        receipts: ready.pairs.flatMap(pair => [pair.placement.revision, pair.paving.revision]) };
    }, result);
    assert.equal(cold.seed, -88);
    assert.ok(cold.exactImportedBytes && cold.historicalExact && cold.playerEditVisible && cold.pavingEditVisible);
    assert.deepEqual(cold.receipts, [1, 2, 1, 2]);
    process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), ...cold,
      ...(missingReferenceResult ? { missingReference: missingReferenceResult } : {}),
      ...(compactResult ? { compactReadback: compactResult } : {}),
    }, null, 2) + '\n');
  } else {
    assert.match(result.wrongSource, /No reviewed authored terrain is available for this backup/);
    assert.match(result.sameSeed, /Existing local world or sidecar/);
    assert.equal(result.selectedByOwner, null);
    assert.deepEqual(result.receipts, [1, 2, 1, 2]);
    assert.deepEqual(result.counts, [5122, 1214, 97]);
    assert.ok(result.untouchedAfterRefusal && result.historicalExact && result.authoredTerrainEdit &&
      result.removedPack2 && result.bytesExact);
    process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), ...result }, null, 2) + '\n');
  }
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
