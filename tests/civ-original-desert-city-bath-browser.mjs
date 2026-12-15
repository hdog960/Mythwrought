import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { fixtureOverlays } from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_CITY_BATH_PROFILE: directory,
  CIV_CITY_BATH_REPORT: output, CIV_CITY_BATH_RELEASE: release, CIV_CITY_BATH_STOCK_PROOF: stockProof } = process.env;
const [mode, ...extra] = process.argv.slice(2);
const preflight = mode === '--native-preflight';
const independentCold = mode === '--independent-cold';
assert.ok(!extra.length && (!mode || preflight || independentCold));
assert.ok(Boolean(stockProof) === independentCold && (!stockProof || stockProof !== output));
assert.ok(preflight || directory && output && release && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin));
const canonicalId = 'r1:bathhouse:desert:large:002';
const sourceVersion = '603cce996b46dd0a7726872d5c9140f0d9c625e87fe61c29a573e3e0e0088fce';
const scope = { site: 'civ:surface-v1:1775983142:1:2', seed: 1775983142, generator: 'mythwrought-world-ascension-v120' };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [fixture, witness] = await Promise.all([
  readFile(new URL('original-large-desert-hearth-1775983142-city.r1-bathhouse-desert-large-002.stage-pair.json.gz', evidence)),
  readFile(new URL('original-sirocco-city-native-workplace-binding.json', evidence)).then(JSON.parse),
]);
const native = witness.sites.find(row => row.scope.site === scope.site);
const { placement, paving } = JSON.parse(gunzipSync(fixture));
const expected = [sha(placement), sha(paving)];
assert.deepEqual([sha(fixture), ...expected], [native.pairSha256, native.placementSha256, native.pavingSha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots, [native.plot]);
const contract = originalDesertHearthWorkplaces.find(row => row.canonicalId === canonicalId);
const building = describeProceduralSettlement({ id: scope.site, biome: 'desert', classification: 'city' });
const landmarkId = settlementLandmarkId(scope.site, contract.key);
assert.ok(landmarkId);
assert.deepEqual([building.name, native.plot.canonicalId, native.plot.sourceVersion, native.plot.turns, stage.road.length,
  contract.sourceVersion, contract.turns, contract.publicService, contract.routeOffset.length, native.visitor],
['Ochrekeep', canonicalId, sourceVersion, 0, 5, sourceVersion, 0, 'bathhouse', 71, [1162, 13, 1898]]);
assert.deepEqual(fixtureOverlays[canonicalId], { sourceVersion, overrides: [[4045, { variant: 'hearth-running-bond' }]] });
const report = { stage: 'exact Sirocco signed native scope verified', scope, settlement: building.name, original: native.plot,
  fixtureSha256: sha(fixture), receipts: { placementSha256: expected[0], pavedStageSha256: expected[1] },
  privateSiteOnly: true, productionQualified: false, errors: [] };
if (preflight) {
  console.log(JSON.stringify({ ...report, publicCell: native.visitor, mountedFixture: native.mountedFixture, paidStockActions: 0 }));
  process.exit(0);
}
const terminalStockStage = 'original Sirocco stock bathing court served and recovered offline at scoped Ochrekeep City';
const stockBytes = independentCold && await readFile(stockProof);
const stock = stockBytes && JSON.parse(stockProof.endsWith('.gz') ? gunzipSync(stockBytes) : stockBytes);
if (stock) {
  assert.deepEqual([stock.stage, stock.scope, stock.original, stock.receipts, stock.release, stock.errors],
    [terminalStockStage, scope, native.plot, report.receipts, release, []]);
  assert.ok(stock.action.once && stock.landmark && stock.cold.offline && stock.cold.exactLandmark && stock.cold.exactReceipts);
  assert.equal(stock.cold.commerceActions, 0);
}
const remnant = await readdir(directory).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
if (independentCold) assert.ok(remnant.length, 'Cold readback requires the installed Sirocco profile');
else assert.deepEqual(remnant, [], 'Use a fresh disposable Sirocco profile for the first stock action');
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath, viewport: { width: 668, height: 375 },
  isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 240000 }).then(handle => handle.jsonValue());
async function readSaved() {
  return page.evaluate(async ({ scope, key }) => {
    const [{ combinedVillagePlacementScope, inspectCombinedVillagePlacement }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { V8_STORAGE_PREFIX, mountainV8Storage }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/navigation00/navigation-observation-catalog.mjs'),
    ]);
    const receipt = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
    const { worldId, profileId, generation } = combinedVillagePlacementScope(scope);
    const ledger = await new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result, txn = database.transaction(GAMEPLAY_STORE);
        const row = txn.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
        txn.oncomplete = () => { database.close(); resolve(row.result); };
        txn.onabort = () => { database.close(); reject(txn.error); };
      };
    });
    const map = mountainV8Storage(localStorage).getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + scope.seed);
    return { receipts: { placementSha256: receipt.placementSha256, pavedStageSha256: receipt.pavedStageSha256 }, ledger,
      landmark: map ? JSON.parse(map).marks.find(row => row.id === key) ?? null : null };
  }, { scope, key: landmarkId });
}
async function assertCold(used, worker) {
  await wait(() => !navigator.onLine && document.querySelector('#scene').dataset.mobWriter === 'active');
  assert.deepEqual(await readSaved(), used);
  await wait(({ site, id, registrationRevision, placementRevision }) => {
    const current = window.__mythwroughtTest?.ordinaryVillageWorkday('bath-attendant', site);
    return current?.id === id && current.registrationRevision === registrationRevision && current.placementRevision === placementRevision;
  }, { site: scope.site, id: worker.id, registrationRevision: worker.registrationRevision, placementRevision: worker.placementRevision });
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.cold = { offline: true, exactLandmark: true, exactReceipts: true, ledgerSha256: sha(used.ledger),
    commerceActions: 0, glError, contextLost };
}
async function readIndependentCold() {
  report.stage = 'read the original Sirocco landmark and staffed service in a separate offline context';
  await save();
  const launch = new URL('?alpha-preview&civ-sirocco-independent-cold=1', origin);
  await context.setOffline(true);
  assert.ok((await page.goto(launch.href, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, release);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, scope);
  const used = await readSaved();
  assert.deepEqual([used.receipts, used.landmark, sha(used.ledger)], [stock.receipts, stock.landmark, stock.cold.ledgerSha256]);
  await assertCold(used, stock.worker);
  report.landmark = used.landmark;
  report.independentCold = { stockProofSha256: sha(stockBytes), bathReplayed: false, commerceReplayed: false, exactWorker: stock.worker.id };
  report.stage = 'original Sirocco bathing landmark and attendant recovered in a separate offline context';
}
async function runStock() {
  report.stage = 'install the exact private Sirocco release';
  await save();
  const blank = new URL('native-stage-start', origin).href;
  await page.route(blank, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(blank);
  await page.unroute(blank);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name: building.name }));
  await page.evaluate(async () => {
    const { RENDER_PREF } = await import('/src/render-budget.mjs');
    localStorage.setItem(RENDER_PREF, 'battery');
  });
  const launch = new URL('?alpha-preview', origin).href;
  assert.ok((await page.goto(launch, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, release);
  report.worldLease = await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator && status?.enabled && status.saveLease &&
      document.querySelector('#scene').dataset.mobWriter === 'active' && { seed, generator, saveLease: status.saveLease, offline: true };
  }, scope);
  const start = await readSaved();
  assert.deepEqual([start.receipts, start.landmark], [report.receipts, null]);
  assert.deepEqual(JSON.parse(start.ledger).receipts.map(row => row.request.source), ['civ:placement', 'civ:road']);
  report.productionCatalog = await page.evaluate(async canonicalId => {
    const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
    const { catalog, qualifiedVersions } = await openOrdinaryDesertProduction();
    const row = catalog.get(canonicalId);
    return { qualifiedVersions, originals: catalog.query({}).length, cityEligible: row.settlements.includes('city'), catalogVersion: row.sourceVersion };
  }, canonicalId);
  assert.deepEqual(report.productionCatalog, { qualifiedVersions: 197, originals: 3030, cityEligible: false, catalogVersion: null });
  const fitting = await page.evaluate(anchor => window.__mythwroughtTest.pack5Block(...anchor), native.mountedFixture.anchor);
  assert.deepEqual([fitting.anchor, fitting.symbolicId, fitting.variant, fitting.rotation],
    [native.mountedFixture.anchor, native.mountedFixture.symbolicId, native.mountedFixture.variant, native.mountedFixture.rotation]);
  report.mountedFixture = native.mountedFixture;
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z, { offsetX: .5, offsetZ: .5 }), native.visitor);
  report.groundedVisitor = await wait(([x, y, z]) => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - x - .5, pose.feet - y, pose.z - z - .5) < .05 && pose;
  }, native.visitor);
  report.stage = 'wait for the exact staffed Sirocco bathing court';
  await save();
  const action = page.getByRole('button', { name: 'Use the bathing court', exact: true });
  await action.waitFor({ state: 'visible', timeout: 240000 });
  report.worker = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageWorkday('bath-attendant', site), scope.site);
  assert.ok(report.worker.actor.grounded);
  assert.equal(report.worker.intent, contract.intents.rest[contract.publicShift]);
  await action.tap();
  report.action = { label: 'Use the bathing court', once: true };
  await save();
  await wait(message => document.querySelector('#status').textContent === message,
    'You use the staffed bathing court at ' + contract.building + '.');
  await page.locator('#miniMapButton').tap();
  await page.locator('#navLandmarkList').getByRole('option', { name: contract.building, exact: true }).waitFor({ state: 'attached' });
  await page.locator('#closeExploration').tap();
  const used = await readSaved();
  const [x, y, z] = native.visitor;
  assert.deepEqual(used.landmark, { id: landmarkId, label: contract.building, kind: 'institution', x: x + .5, y, z: z + .5 });
  assert.deepEqual([used.receipts, used.ledger], [start.receipts, start.ledger]);
  report.stage = 'cold recover Sirocco landmark and both exact receipts';
  report.landmark = used.landmark;
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await assertCold(used, report.worker);
  report.stage = terminalStockStage;
}
try {
  if (independentCold) await readIndependentCold();
  else await runStock();
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
