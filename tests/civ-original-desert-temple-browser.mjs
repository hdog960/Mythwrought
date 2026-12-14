import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { desertTempleServices } from '../src/civilization/settlement-temple.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const [terrainPath, canonicalId, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.ok(terrainPath && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const terrain = JSON.parse(await readFile(terrainPath));
const site = terrain.results.find(row => row.canonicalId === canonicalId);
const contract = desertTempleServices.find(row => row.canonicalId === canonicalId);
assert.equal(site?.state, 'native-placement');
assert.equal(contract?.sourceVersion, site.sourceVersion);
const record = await readFile(terrainPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
assert.equal(createHash('sha256').update(record).digest('hex'), site.accepted.stageSha256);
const identity = villagePlacementStageScope(record), { stage } = openVillagePlacementStage(record, identity);
const storage = storageForVillageImage(identity.seed, stage.before);
const entries = Array.from({ length: storage.length }, (_, index) => {
  const key = storage.key(index);
  return [key, storage.getItem(key)];
});
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.setDefaultTimeout(120000);
const report = { stage: 'install the original temple candidate', canonicalId, sourceVersion: site.sourceVersion, identity,
  stageSha256: site.accepted.stageSha256, errors: [] };
const write = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
page.on('pageerror', error => report.errors.push(error.message));

async function readReligion(key) {
  return page.evaluate(async key => {
    const [{ V8_STORAGE_PREFIX }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onsuccess = () => {
        const db = request.result, transaction = db.transaction(GAMEPLAY_STORE);
        const row = transaction.objectStore(GAMEPLAY_STORE).get(key);
        transaction.oncomplete = () => { db.close(); resolve(row.result); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
      request.onerror = () => reject(request.error);
    });
  }, key);
}

try {
  await write();
  const bootstrap = origin + 'native-stage-start';
  await page.route(bootstrap, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(bootstrap);
  await page.unroute(bootstrap);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'use the mounted original altar through the canonical Religion owner';
  await write();
  report.temple = await page.evaluate(async ({ entries, record, identity, canonicalId, stageSha256 }) => {
    const [owner, repair, stageOps, service, mountain, runtime, materializer, temples] = await Promise.all([
      'civilization/placement-owner', 'civilization/placement-save-repair', 'civilization/placement-stage',
      'civilization/service-placement', 'manual-biomes/mountain-v8-isolated-storage', 'manual-biomes/m2-runtime-bridge',
      'civilization/settlement-materializer', 'civilization/settlement-temple',
    ].map(path => import('/src/' + path + '.mjs')));
    const require = (ok, reason) => { if (!ok) throw Error(reason); };
    const storage = mountain.mountainV8Storage(localStorage);
    for (const [key, value] of entries) storage.setItem(key, value);
    const scope = { ...identity, isolated: true };
    const options = { storage: localStorage, scope, isolated: true, verifyWriteAuthority: () => true };
    const native = stageOps.openVillagePlacementStage(record, scope).stage;
    const staged = await owner.withVillagePlacementOwner(options, async lease => {
      const pending = await lease.prepare(record);
      if (pending.state !== 'prior') return pending;
      return lease.apply(port => repair.writeReviewedVillageSave(port, native), { resumeReviewed: true });
    });
    require(staged.state === 'staged', 'Original temple did not stage: ' + staged.state);
    const committed = await service.resumeGeneratedVillageCohort({ ...options, record,
      indexedDB: mountain.mountainV8DatabaseFactory(indexedDB), transactionScope: service.combinedVillagePlacementScope(scope) });
    require(committed.ok, 'Original temple placement receipt refused: ' + committed.reason);
    const { world } = runtime.openM2World(storage, runtime.planM2WorldChoice(String(scope.seed)));
    materializer.mountSettlementConstruction(world, storage, { allowCompactPack1: true });
    const contract = temples.desertTempleServices.find(row => row.canonicalId === canonicalId);
    const altar = temples.inspectPlacedSettlementTemple(world, native.plots, contract);
    require(altar, 'The exact original altar fixture or standing surface is missing');
    const [x, feet, z] = altar;
    const atAltar = { x: x + .5, feet, z: z + .5, onGround: true };
    let pose = { ...atAltar, x: atAltar.x + 2 };
    const venue = temples.openOriginalDesertTemple({ indexedDB, getWorld: () => world, isCurrent: () => true,
      readPlayer: () => pose }, { scope: identity, placement: committed.receipt, placementSha256: stageSha256 }, native.plots);
    require(venue && !venue.read(), 'Temple discovery opened away from its original altar');
    pose = atAltar;
    const visit = venue.read();
    require(visit?.point.join(',') === altar.join(','), 'The original altar stance did not open');
    const religion = await venue.connect(() => true);
    try {
      require((await religion.discover()).ok, 'The canonical altar discovery did not commit');
      await religion.changeAffiliation('join');
      const joined = await religion.read();
      require(joined.ok && JSON.parse(joined.state).divinity.core.active === contract.temple.covenant,
        'The original temple could not join its canonical covenant');
      require((await religion.discover()).ok && (await religion.read()).revision === joined.revision,
        'The repeated altar discovery changed the committed result');
      pose = { ...atAltar, onGround: false };
      require(!venue.read() && !(await religion.changeAffiliation('leave')).ok, 'An airborne visit retained affiliation authority');
      const worldExact = JSON.stringify(repair.readVillagePlacementSave(storage, scope.seed,
        { includePack3: Object.hasOwn(native.staged, 'pack3') })) === JSON.stringify(native.staged);
      return { visit, covenant: religion.covenant, key: religion.discoveryKey, joined, worldExact };
    } finally { religion.close(); }
  }, { entries, record, identity, canonicalId, stageSha256: report.stageSha256 });
  const { temple } = report;
  assert.ok(temple.worldExact);
  const key = JSON.stringify(['world:' + identity.seed, identity.generator, 'divinity-v1']);
  const raw = await readReligion(key);
  const ledger = JSON.parse(raw);
  assert.deepEqual(JSON.parse(ledger.state)[temple.key], { known: true, revision: 1 });
  assert.equal(ledger.receipts.find(row => row.request.source === 'divinity-discovery').claim, contract.temple.claim);
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(response?.fromServiceWorker(), true);
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  assert.ok(report.release);
  assert.equal(await readReligion(key), raw);
  report.cold = { offline: await page.evaluate(() => !navigator.onLine), exactLedger: true };
  assert.ok(report.cold.offline);
  assert.deepEqual(report.errors, []);
  report.stage = 'original temple discovery and covenant recovered byte for byte offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await browser.close();
}
