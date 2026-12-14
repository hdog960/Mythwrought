import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { cinnabarProduceWorkday } from '../src/civilization/original-cinnabar-produce.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [stagePath, output, directory] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_CITY_CINNABAR_RESUME: resumePath } = process.env;
assert.ok(stagePath && output && directory && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const bytes = await readFile(stagePath);
const { placement, paved: paving } = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const identity = villagePlacementStageScope(placement);
const sha = raw => createHash('sha256').update(raw).digest('hex');
assert.equal(settlementClassForSite(identity.site), 'city');
const plots = openVillagePlacementStage(placement, identity).stage.plots;
const market = plots.find(plot => plot.canonicalId === cinnabarProduceWorkday.canonicalId);
assert.equal(market.sourceVersion, cinnabarProduceWorkday.sourceVersion);
assert.equal(market.turns, cinnabarProduceWorkday.turns);
const counter = tradePlacementTransform(cinnabarProduceWorkday, market)(cinnabarProduceWorkday.publicCell);
const stance = [counter[0] + .5, counter[1], counter[2] + .5];
const expected = [sha(placement), sha(paving)];
const prior = resumePath && JSON.parse(await readFile(resumePath));
if (prior) {
  assert.deepEqual(prior.identity, identity);
  assert.deepEqual([prior.placementSha256, prior.pavingSha256], expected);
  assert.deepEqual(prior.errors, []);
  assert.ok(prior.stance?.onGround && prior.workday.length);
}
const report = { identity, placementSha256: expected[0], pavingSha256: expected[1], originalMarket: market,
  scope: 'Reviewed City stage through the stock ordinary service adapter', stage: 'prepare exact City receipts', errors: [] };
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
const wait = (fn, arg, timeout = 180000) => page.waitForFunction(fn, arg, { timeout, polling: 90 }).then(result => result.jsonValue());
const write = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
page.on('pageerror', error => report.errors.push(error.message));
const active = () => wait(site => {
  const row = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
  return row?.phase === 'reopened' && row.citizens.includes(site + ':cinnabar-produce-counter:market-vendor') && row;
}, identity.site);
const ledger = () => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    open.onsuccess = () => {
      const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
      const row = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      transaction.oncomplete = () => { db.close(); resolve(row.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
    open.onerror = () => reject(open.error);
  });
}, identity);
try {
  await write();
  if (prior) await context.setOffline(true);
  const opened = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  if (prior) assert.ok(opened?.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if (prior) {
    assert.equal(report.release, prior.release);
    report.resumedReportSha256 = sha(await readFile(resumePath));
  } else {
    assert.equal(await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }), true);
    await wait(() => Boolean(navigator.serviceWorker.controller));
    report.stage = 'recover the original City placement and paving';
    await write();
    await context.setOffline(true);
    assert.ok(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name: 'Duneclasp' }));
    assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  }
  report.stage = 'wait for the original City vendor registration';
  await write();
  report.live = await active();
  if (prior) {
    assert.deepEqual(report.live.citizens, prior.live.citizens);
    const receipts = await page.evaluate(async identity => {
      const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
      const record = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
      return [record.placementSha256, record.pavedStageSha256];
    }, identity);
    assert.deepEqual(receipts, expected);
  }
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x + 1, y, z), counter);
  await wait(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.waitFor({ state: 'hidden' });
  report.stage = 'reach the original Cinnabar counter and verify staffed delivery';
  await write();
  report.stance = await walkStockStop(page, stance);
  await write();
  report.workday = [];
  for (let attempt = 0; attempt < (prior ? 12 : 7) && !report.vendor; attempt++) {
    try {
      report.vendor = await wait(site => {
        const row = window.__mythwroughtTest.ordinaryVillageWorkday('market-vendor', site);
        return row?.actor?.grounded && row.intent === 'staff-produce-counter' && row.completedCycles >= 1 && row;
      }, identity.site, 60000);
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
      report.workday.push(await page.evaluate(site => ({
        vendor: window.__mythwroughtTest.ordinaryVillageWorkday('market-vendor', site),
        pose: window.__mythwroughtTest.m5ObservedPose(),
        trade: window.__mythwroughtTest.ordinaryVillageAcceptance(site)?.tradeAvailable,
      }), identity.site));
      await write();
    }
  }
  assert.ok(report.vendor, 'The original City vendor did not complete a staffed delivery');
  await trade.tap();
  const dialog = page.getByRole('dialog', { name: 'Trade at Cinnabar Produce Counter' });
  await dialog.locator('article').filter({ hasText: 'Buy Threshed Grain' }).getByRole('button', { name: 'Review offer', exact: true }).tap();
  await dialog.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await dialog.getByText('Trade confirmed.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap();
  const exact = await ledger();
  const city = JSON.parse(exact);
  const committed = JSON.parse(city.state);
  const actions = city.receipts.filter(row => row.request.source === 'civ:commerce:action');
  assert.equal(actions.length, 1);
  report.purchase = actions[0];
  report.delivery = city.receipts.find(row => row.request.source === 'civ:commerce:restock');
  const item = 'artifice:material:threshed-grain';
  const sale = JSON.parse(report.purchase.outcome);
  assert.deepEqual([sale.itemId, sale.quantity, sale.totalUnits], [item, 1, 120]);
  const stock = JSON.parse(report.delivery.outcome);
  assert.equal(stock.merchantId, sale.merchantId);
  assert.equal(stock.itemId, item);
  assert.equal(committed.inventory.stock[item], 1);
  assert.equal(committed.merchantAccount.wallet, 880);
  report.stage = 'recover City market, commerce and vendor offline';
  await write();
  assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  const cold = await active();
  assert.deepEqual(cold.citizens, report.live.citizens);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await ledger(), exact);
  const receipts = await page.evaluate(async identity => {
    const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
    const record = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
    return [record.placementSha256, record.pavedStageSha256];
  }, identity);
  assert.deepEqual(receipts, expected);
  assert.deepEqual(report.errors, []);
  report.stage = 'verified original staffed City market purchase and exact offline recovery';
  report.cold = { receipts, residentsAndStaff: cold.citizens.length, exactLedger: true };
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await context.close();
}
