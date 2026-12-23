import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_ORDINARY_CHROMIUM_PROFILE: directory, CIV_ORDINARY_SNOW_REPORT: output } = process.env;
const [creationPath, draftPath, approachPath, ...servicePaths] = process.argv.slice(2);
assert.ok(directory && output && servicePaths.length === 3 && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [creation, native, approach, ...routes] = await Promise.all([creationPath, draftPath, approachPath, ...servicePaths]
  .map(async file => JSON.parse(await readFile(file))));
const { seed, generator, spawn } = creation.created;
const draft = native.rows.find(row => row.seed === seed && row.generator === generator && row.state === 'native-draft');
assert.equal(draft?.site.biome, 'snow');
assert.equal(draft.site.classification, 'village');
assert.ok(creation.stage === 'stock random Survival world created offline' ||
  creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
const identity = { site: draft.site.id, seed, generator };
const expected = [draft.placementSha256, draft.pavingSha256];
for (const route of [approach, ...routes]) {
  assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
  assert.equal(createHash('sha256').update(JSON.stringify(route.route)).digest('hex'), route.routeSha256);
  if (route.stages) {
    assert.deepEqual(route.scope, identity);
    assert.deepEqual([route.stages.placement, route.stages.paving], expected);
  }
}
assert.deepEqual(routes[0].start, approach.route.at(-1));
assert.deepEqual(routes[1].start, routes[0].goal);
assert.deepEqual(routes[2].start, routes[1].goal);

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const restored = context.pages();
const page = await context.newPage();
page.setDefaultTimeout(480000);
await Promise.all(restored.map(tab => tab.close()));
const report = { seed, generator, release: creation.release, stage: 'cold new Survival world', errors: [], groundStops: [] };
const wait = (fn, arg, timeout = 480000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
const receipts = () => page.evaluate(async scope => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  return inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
}, identity);
const ledger = () => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result, transaction = database.transaction(GAMEPLAY_STORE);
      const row = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      transaction.oncomplete = () => { database.close(); resolve(row.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}, identity);
const pagePhase = () => page.locator('#scene').getAttribute('data-ordinary-village-phase');
const readyVillage = () => wait(site => {
  const game = window.__mythwroughtTest, live = game?.ordinaryVillageAcceptance(site);
  return live?.site?.site === site && live.citizens.length >= 8 && live;
}, identity.site).then(value => value.jsonValue());
async function walk(route, field) {
  const stops = report[field] ??= [];
  const indices = [...(route.pavingStops ?? []), ...(route.requiredStops ?? [])];
  assert.ok(indices.every(index => Number.isSafeInteger(index) && index >= 0 && index < route.route.length));
  const required = indices.map(index => ({ p: route.route[index] }));
  for (const point of overlandStops(route.route, required)) {
    const before = await pagePhase();
    let reached;
    try { reached = await walkStockStop(page, point, -1.15); }
    catch (error) {
      if (before === 'placed' || !['building', 'placed'].includes(await pagePhase())) throw error;
      await wait(() => document.querySelector('#scene').dataset.ordinaryVillagePhase === 'placed');
      reached = await walkStockStop(page, point, -1.15);
    }
    stops.push({ point, reached });
    if (stops.length % 20 === 0) await save();
  }
}
async function mapLandmark(id, label) {
  const option = page.locator('#navLandmarkList').locator('option[value="' + id + '"]');
  await option.waitFor({ state: 'attached' });
  assert.equal(await option.textContent(), label);
}
const workplace = (occupation, intent) => wait(({ occupation, intent, site }) => {
  const actor = window.__mythwroughtTest.ordinaryVillageWorkday(occupation, site);
  return actor?.intent === intent && actor.actor?.grounded && actor;
}, { occupation, intent, site: identity.site }).then(result => result.jsonValue());

page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
page.on('dialog', dialog => dialog.accept());
try {
  await context.setOffline(true);
  assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), creation.release);
  const resumed = await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease && game.m5ObservedPose();
  }, identity).then(value => value.jsonValue());
  assert.ok(resumed.onGround && !resumed.creative);
  assert.ok(Math.hypot(resumed.x - spawn.x, resumed.z - spawn.z, resumed.feet - spawn.feet) < .07);
  report.stockSpawn = spawn;
  report.stockResume = { pose: resumed };
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await page.locator('#closeHelp').tap();
  report.stage = 'stock Survival walk to natural Snow village';
  await save();
  await walk(approach, 'groundStops');
  report.liveVillage = await readyVillage();
  const placed = await receipts();
  assert.deepEqual([placed.placementSha256, placed.pavedStageSha256], expected);
  const plots = await page.evaluate(async ({ request, outcome }) => {
    const { readVillageCohortPlacements } = await import('/src/civilization/placement-stage.mjs');
    return readVillageCohortPlacements(request.evidence, outcome);
  }, placed.receipt);
  report.receipts = { placement: placed.placementSha256, paving: placed.pavedStageSha256, plots };

  report.stage = 'staffed Snowroot grain purchase';
  await walk(routes[0], 'barnStops');
  const streetIndex = routes[0].pavingStops[0];
  assert.ok(Number.isSafeInteger(streetIndex));
  const [x, feet, z] = routes[0].route[streetIndex];
  assert.equal(await page.evaluate(([x, y, z]) => window.__mythwroughtTest.block(x, y, z), [x, Math.floor(feet - .02), z]), 71);
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.waitFor({ state: 'visible', timeout: 420000 });
  const barnWorker = await workplace('barn-worker', 'attend-sled-receiving');
  const panel = page.getByRole('dialog', { name: 'Trade at Snowroot Provision Barn' });
  await trade.tap();
  await panel.waitFor({ state: 'visible' });
  await panel.locator('article').filter({ hasText: 'Buy Threshed Grain' }).getByRole('button', { name: 'Review offer' }).tap();
  await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).tap();
  const gameplay = JSON.parse(await ledger()), state = JSON.parse(gameplay.state);
  const restock = gameplay.receipts.find(receipt => receipt.request.source === 'civ:commerce:restock' &&
    JSON.parse(receipt.outcome).merchantId === 'r1:farm-barn:snow:small:001');
  assert.ok(restock);
  const grain = JSON.parse(restock.outcome);
  assert.ok(grain.cycle > 0 && grain.quantity > 0);
  assert.equal(state.merchantAccount.wallet, 880);
  assert.equal(state.inventory.stock['artifice:material:threshed-grain'], 1);
  report.barn = { worker: barnWorker, grain, account: state.merchantAccount, inventory: state.inventory };

  report.stage = 'staffed Hearthfrost bathhouse';
  await walk(routes[1], 'bathStops');
  const warm = page.getByRole('button', { name: 'Use the warm room' });
  await warm.waitFor({ state: 'visible', timeout: 420000 });
  const attendant = await workplace('bath-attendant', 'attend-warm-room');
  await warm.tap();
  const label = 'Hearthfrost Winter Baths';
  await wait(message => document.querySelector('#status').textContent === message, 'You use the staffed warm room at ' + label + '.');
  const bathMapId = settlementLandmarkId(identity.site, 'hearthfrost-winter-baths');
  const mapId = settlementLandmarkId(identity.site);
  await page.locator('#miniMapButton').tap();
  await mapLandmark(mapId, report.liveVillage.name);
  await mapLandmark(bathMapId, label);
  await page.locator('#closeExploration').tap();
  report.mapDiscovery = { site: identity.site, mapId, label: report.liveVillage.name };
  report.bath = { attendant, label, bathMapId };

  report.stage = 'original Icetrail animal shelter';
  await walk(routes[2], 'stableStops');
  report.shelter = await page.evaluate(async plots => {
    const { inspectIcetrailShelter } = await import('/src/civilization/icetrail-animal-shelter.mjs');
    return inspectIcetrailShelter({ get: (...point) => window.__mythwroughtTest.block(...point) }, plots);
  }, plots);
  assert.equal(report.shelter?.canonicalId, 'r1:stable:snow:small:004');

  report.stage = 'offline cold recovery';
  const savedLedger = await ledger();
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  const reopened = await readyVillage();
  const cold = await receipts();
  assert.deepEqual([cold.placementSha256, cold.pavedStageSha256], expected);
  assert.deepEqual(reopened.citizens, report.liveVillage.citizens);
  assert.equal(await ledger(), savedLedger);
  await page.locator('#miniMapButton').tap();
  await mapLandmark(mapId, report.liveVillage.name);
  await mapLandmark(bathMapId, label);
  await page.locator('#closeExploration').tap();
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(report.errors, []);
  report.cold = { exactReceipts: true, exactLedger: true, restoredCitizens: reopened.citizens.length };
  report.offline = true;
  report.stage = 'ordinary placement, resident registration and offline evidence verified';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
