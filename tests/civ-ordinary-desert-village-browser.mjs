import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';

const input = process.env.CIV_ORDINARY_STOCK_APPROACH;
const output = process.env.CIV_ORDINARY_VILLAGE_REPORT;
const origin = process.env.VEILREACH_ORIGIN;
assert.ok(input && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const route = JSON.parse(await readFile(input, 'utf8'));
const streetPath = process.env.CIV_ORDINARY_STREET_APPROACH;
const street = streetPath ? JSON.parse(await readFile(streetPath, 'utf8')) : null;
const exteriorPath = process.env.CIV_ORDINARY_MERCHANT_EXTERIOR;
const doorwayPath = process.env.CIV_ORDINARY_MERCHANT_DOORWAY;
const exterior = exteriorPath ? JSON.parse(await readFile(exteriorPath, 'utf8')) : null;
const doorway = doorwayPath ? JSON.parse(await readFile(doorwayPath, 'utf8')) : null;
assert.equal(Boolean(exterior), Boolean(doorway));
const barnPath = process.env.CIV_ORDINARY_SALTWIND_APPROACH;
const bathPath = process.env.CIV_ORDINARY_SAFFRON_APPROACH;
const barn = barnPath ? JSON.parse(await readFile(barnPath, 'utf8')) : null;
const bath = bathPath ? JSON.parse(await readFile(bathPath, 'utf8')) : null;
assert.equal(Boolean(barn), Boolean(bath));
if (barn) assert.ok(street);
const { seed, generator } = route;
const resumePath = process.env.CIV_ORDINARY_RESUME_EXPLORATION;
const exploration = resumePath ? JSON.parse(await readFile(resumePath, 'utf8')) : null;
const walkPitch = Number(process.env.CIV_ORDINARY_WALK_PITCH ?? '0');
assert.ok(Number.isFinite(walkPitch) && walkPitch >= -1.25 && walkPitch <= 0);
assert.equal(createHash('sha256').update(JSON.stringify(route.route)).digest('hex'), route.routeSha256);
assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
const prior = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), bytes: JSON.stringify({ schema: 1, seed: 179, edits: [[42,64,-42,3]] }) };
const occupiedWorlds = [180, -743, 19, -88, 27051, 27193].map(value =>
  [worldSlotKey(value), JSON.stringify({ schema: 1, seed: value, edits: [] })]);
assert.ok(occupiedWorlds.every(([key]) => key !== worldSlotKey(seed)));
const { chromium } = createRequire(import.meta.url)('playwright');
const profileDirectory = process.env.CIV_ORDINARY_CHROMIUM_PROFILE;
if (exploration) {
  assert.ok(profileDirectory && street);
  assert.equal(exploration.stage, 'stock exploration and exact production placement verified');
  assert.deepEqual(exploration.scope, street.scope);
  assert.deepEqual(exploration.errors, []);
  assert.deepEqual(exploration.groundStops.map(stop => stop.point), overlandStops(route.route, []));
}
const startup = { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH };
const width = Number(process.env.CIV_ORDINARY_VIEWPORT_WIDTH ?? '932');
const height = Number(process.env.CIV_ORDINARY_VIEWPORT_HEIGHT ?? '430');
assert.ok(Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > height && height >= 320);
const viewport = { viewport: { width, height }, isMobile: true, hasTouch: true };
const browser = profileDirectory ? null : await chromium.launch(startup);
const context = profileDirectory ? await chromium.launchPersistentContext(profileDirectory, { ...startup, ...viewport }) :
  await browser.newContext(viewport);
const restoredPages = context.pages();
const page = await context.newPage();
await Promise.all(restoredPages.map(restored => restored.close()));
const report = { seed, generator, approach: route.approach, routeSha256: route.routeSha256, walkPitch,
  viewport: { width, height }, stage: 'install', errors: [], groundStops: [] };
const wait = (fn, arg, timeout = 120000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
const village = () => page.evaluate(() => window.__mythwroughtTest.ordinaryVillageAcceptance());
const phase = () => page.locator('#scene').getAttribute('data-ordinary-village-phase');
const placedReceipts = identity => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
}, identity);
const settlementLedger = identity => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const opened = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opened.onerror = () => reject(opened.error);
    opened.onsuccess = () => {
      const database = opened.result;
      const transaction = database.transaction(GAMEPLAY_STORE);
      const read = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      transaction.oncomplete = () => { database.close(); resolve(read.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}, identity);
async function followGroundPoint(point) {
  const initial = await phase();
  try { return await walkStockStop(page, point, walkPitch); }
  catch (error) {
    const interrupted = await phase();
    if (initial === 'placed' || !['building', 'placed'].includes(interrupted)) throw error;
    await wait(() => document.querySelector('#scene').dataset.ordinaryVillagePhase === 'placed');
    report.placementMovementPauses = (report.placementMovementPauses ?? 0) + 1;
    return walkStockStop(page, point, walkPitch);
  }
}
async function verifyMap(site, label) {
  await page.locator('#miniMapButton').tap();
  const list = page.locator('#navLandmarkList');
  const option = list.locator('option[value="' + site + '"]');
  await option.waitFor({ state: 'attached' });
  assert.equal(await option.textContent(), label);
  await list.selectOption(site);
  await wait(name => document.querySelector('#navMarkerStatus').textContent.startsWith(name + ' · '), label);
  await page.locator('#closeExploration').tap();
}
const save = async () => {
  const temporary = output + '.writing';
  await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
  await rename(temporary, output);
};
async function selectRenderingPreset() {
  const preset = process.env.CIV_ORDINARY_RENDER_PRESET;
  if (!preset) return;
  assert.ok(['balanced', 'battery'].includes(preset));
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption(preset);
  await page.locator('#closeHelp').tap();
  await wait(preset => document.querySelector('#scene').dataset.renderPreset === preset, preset);
  report.renderPreset = preset;
}
async function waitForWorkplace(occupation, intent, minCycles, requiresTrade) {
  const start = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const { yaw } = game.m5ObservedPose();
    game.setOrientation(yaw, -1.18);
    return game.mobStatus().elapsed;
  });
  const finish = await wait(({ occupation, intent, minCycles, requiresTrade, start }) => {
    const game = window.__mythwroughtTest;
    const actor = occupation === 'merchant' ? game.stockRedwashMerchant() : game.ordinaryVillageWorkday(occupation);
    const elapsed = game.mobStatus()?.elapsed - start;
    const ready = actor?.intent === intent && actor.actor?.grounded &&
      (actor.completedCycles ?? 0) >= minCycles && (!requiresTrade || game.ordinaryVillageAcceptance().tradeAvailable);
    return ready || elapsed >= 45 ? { actor, elapsed, ready: Boolean(ready) } : false;
  }, { occupation, intent, minCycles, requiresTrade, start }, 1800000).then(handle => handle.jsonValue());
  report.workdayWaits ??= {};
  report.workdayWaits[occupation] = finish;
  await save();
  assert.ok(finish.ready, JSON.stringify(finish));
  return finish.actor;
}
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
async function installReplayWorld() {
  await page.addInitScript(({ prior, seed, occupiedWorlds }) => {
    if (localStorage.getItem(prior.selection) === null) {
      localStorage.setItem(prior.selection, '179');
      localStorage.setItem(prior.key, prior.bytes);
      for (const [key, bytes] of occupiedWorlds) localStorage.setItem(key, bytes);
    }
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = value => {
      if (value instanceof Int32Array && value.length === 1) {
        value[0] = seed;
        sessionStorage.setItem('civ-ordinary-random-requests', String(1 + Number(sessionStorage.getItem('civ-ordinary-random-requests'))));
        return value;
      }
      return original(value);
    };
  }, { prior, seed, occupiedWorlds });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => !!window.__mythwroughtTest);
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await save();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  report.stage = 'ordinary New World';
  await save();
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await wait(({ seed, generator }) => {
    const profile = window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, { seed, generator }, 240000);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.ok(Number(await page.evaluate(() => sessionStorage.getItem('civ-ordinary-random-requests'))) > 0);
  const { site, citizens, tradeAvailable } = await village();
  assert.deepEqual({ site, citizens, tradeAvailable }, { site: null, citizens: [], tradeAvailable: false });
  report.newWorldSettlementStatus = await page.evaluate(() => window.__mythwroughtTest.ordinarySettlementStatus());
  assert.equal(report.newWorldSettlementStatus.enabled, true);
  assert.equal(report.newWorldSettlementStatus.saveLease, true);
  const start = await pose();
  assert.ok(start.onGround && !start.creative && Math.hypot(start.x-route.spawn.x, start.feet-route.spawn.feet, start.z-route.spawn.z) < .07);
  report.stockSpawn = start;
  report.stage = 'ordinary Survival exploration';
  await save();
  await selectRenderingPreset();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  for (const point of overlandStops(route.route, [])) {
    const reached = await followGroundPoint(point);
    report.groundStops.push({ point, reached });
    if (report.groundStops.length % 20 === 0) await save();
  }
}

async function reopenStockExploration() {
  report.stage = 'resume the saved stock exploration offline';
  await save();
  await context.setOffline(true);
  const navigation = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(navigation?.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, exploration.release);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, { seed, generator }, 240000);
  const resumed = await pose(), previous = exploration.groundStops.at(-1).reached;
  assert.ok(resumed.onGround && !resumed.creative && !await page.evaluate(() => navigator.onLine));
  report.stockResume = { pose: resumed, priorPose: previous, explorationMilliseconds: exploration.milliseconds };
  report.stockSpawn = exploration.spawn;
  await selectRenderingPreset();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const distance = target => Math.hypot(resumed.x - target.x, resumed.feet - target.feet, resumed.z - target.z);
  if (distance(previous) < .15) {
    report.groundStops = exploration.groundStops;
  } else {
    assert.ok(distance(exploration.spawn) < .15, JSON.stringify({ resumed, previous, spawn: exploration.spawn }));
    report.stage = 'stock return walk after offline reopen';
    await save();
    for (const { point } of exploration.groundStops) {
      report.groundStops.push({ point, reached: await followGroundPoint(point) });
      if (report.groundStops.length % 20 === 0) await save();
    }
  }
}

try {
  if (exploration) await reopenStockExploration();
  else await installReplayWorld();
  report.stage = 'verify generated placement and residents';
  await save();
  const expectedSite = street?.scope.site ?? ('civ:surface-v1:' + seed + ':-1:-1');
  const finalState = await wait(({ expectedSite, reopened }) => {
    const live = window.__mythwroughtTest?.ordinaryVillageAcceptance();
    if (reopened) return live?.site?.site === expectedSite && ['placed', 'reopened'].includes(live.phase) && { phase: live.phase };
    const scene = document.querySelector('#scene');
    const { ordinaryVillagePhase: phase, ordinaryVillageFailure: failure } = scene.dataset;
    return phase && !['surveying', 'building', 'stale-world', 'stale-survey', 'placement-status-unavailable']
      .includes(phase) ? { phase, failure } : false;
  }, { expectedSite, reopened: Boolean(exploration) }, 240000).then(handle => handle.jsonValue());
  assert.ok((exploration ? ['placed', 'reopened'] : ['placed']).includes(finalState.phase), JSON.stringify(finalState));
  const mapId = settlementLandmarkId(expectedSite);
  const identity = { site: expectedSite, seed, generator };
  const receipts = await placedReceipts(identity);
  const placements = JSON.parse(receipts.receipt.outcome).placements;
  assert.equal(placements.length, 7);
  assert.equal(placements.filter(plot => plot.canonicalId.includes(':house:')).length, 4);
  assert.equal(receipts.paving.revision, 2);
  if (exploration) assert.deepEqual([receipts.placementSha256, receipts.pavedStageSha256],
    [exploration.placementSha256, exploration.pavingSha256]);
  report.receipts = { placement: receipts.placementSha256, paving: receipts.pavedStageSha256, plots: placements };
  await wait(() => window.__mythwroughtTest?.ordinaryVillageAcceptance().citizens.length >= 11, undefined, 180000);
  report.liveVillage = await village();
  assert.equal(report.liveVillage.site.site, expectedSite);
  assert.ok(report.liveVillage.citizens.some(id => id.includes('redwash')));
  if (street) {
    assert.deepEqual(street.scope, identity);
    assert.ok(street.forward.ok && street.reverse.ok && street.terrainAndPack2Exact);
    assert.equal(createHash('sha256').update(JSON.stringify(street.route)).digest('hex'), street.routeSha256);
    assert.equal(street.stages.placement, receipts.placementSha256);
    assert.equal(street.stages.paving, receipts.pavedStageSha256);
    report.stage = 'ordinary travel on the generated village road';
    report.streetStops = [];
    await save();
    for (const point of overlandStops(street.route, [])) {
      report.streetStops.push({ point, reached: await walkStockStop(page, point, walkPitch) });
      if (report.streetStops.length % 20 === 0) await save();
    }
    await wait(id => document.querySelector('#scene').dataset.ordinaryVillageDiscovered === id, mapId);
    await verifyMap(mapId, report.liveVillage.name);
    report.mapDiscovery = { site: expectedSite, mapId, label: report.liveVillage.name };
  }
  if (exterior && doorway) {
    assert.ok(street);
    assert.deepEqual(exterior.stages, street.stages);
    for (const leg of [exterior, doorway]) {
      assert.deepEqual(leg.scope, identity);
      assert.ok(leg.forward.ok && leg.reverse.ok);
      assert.equal(createHash('sha256').update(JSON.stringify(leg.route)).digest('hex'), leg.routeSha256);
    }
    report.stage = 'ordinary approach to the original merchant counter';
    report.merchantStops = [];
    await save();
    for (const point of [...overlandStops(exterior.route, []), ...doorway.route.slice(1)]) {
      report.merchantStops.push({ point, reached: await walkStockStop(page, point, walkPitch) });
      if (report.merchantStops.length % 10 === 0) await save();
    }
    const button = page.getByRole('button', { name: 'Trade', exact: true });
    const panel = page.getByRole('dialog', { name: 'Trade at Redwash' });
    report.merchantBefore = await waitForWorkplace('merchant', 'staff-counter', 0, true);
    await button.waitFor({ state: 'visible' });
    assert.equal(report.merchantBefore.intent, 'staff-counter');
    assert.equal(report.merchantBefore.actor.grounded, true);
    report.stage = 'stock purchase and sale at Redwash';
    await save();
    async function trade(action, coins) {
      await button.tap({ timeout: 180000 });
      await panel.locator('article').filter({ hasText: action + ' Dry Twig' })
        .getByRole('button', { name: 'Review offer', exact: true }).tap();
      await panel.getByText(coins + ' coins — confirm to trade.', { exact: true }).waitFor();
      await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
      await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
      await panel.getByRole('button', { name: 'Close', exact: true }).tap();
      return JSON.parse(await settlementLedger(identity));
    }
    const bought = await trade('Buy', 120), boughtState = JSON.parse(bought.state);
    assert.equal(boughtState.inventory.stock['artifice:material:dry-twig'], 1);
    assert.equal(boughtState.merchantAccount.wallet, 880);
    const sold = await trade('Sell', 80), soldState = JSON.parse(sold.state);
    assert.deepEqual(soldState.inventory.stock, {});
    assert.deepEqual([soldState.merchantAccount.wallet, soldState.merchantAccount.funds], [960, 1040]);
    assert.deepEqual(sold.receipts.slice(0, bought.revision), bought.receipts);
    assert.equal(sold.receipts.filter(receipt => receipt.request.source === 'civ:commerce:action').length, 2);
    report.merchant = { bought: boughtState.merchantAccount, sold: soldState.merchantAccount };
  }
  if (barn && bath) {
    async function walkWorkplace(leg, field) {
      assert.deepEqual(leg.scope, identity);
      assert.deepEqual(leg.stages, street.stages);
      assert.ok(leg.forward.ok && leg.reverse.ok && leg.terrainAndPack2Exact);
      assert.equal(createHash('sha256').update(JSON.stringify(leg.route)).digest('hex'), leg.routeSha256);
      report[field] = [];
      await save();
      for (const point of overlandStops(leg.route, [])) {
        report[field].push({ point, reached: await walkStockStop(page, point, walkPitch) });
        if (report[field].length % 10 === 0) await save();
      }
    }
    report.stage = 'ordinary walk to Saltwind cart reception';
    if (doorway) {
      for (const point of doorway.route.toReversed().slice(1)) await walkStockStop(page, point, walkPitch);
    }
    await walkWorkplace(barn, 'barnStops');
    report.stage = 'Saltwind worker supplies the original cart counter';
    await save();
    const barnStatus = await waitForWorkplace('barn-worker', 'attend-cart-receiving', 1, true);
    const trade = page.getByRole('button', { name: 'Trade', exact: true });
    const panel = page.getByRole('dialog', { name: 'Trade at Saltwind Threshing Store' });
    await trade.tap();
    await panel.locator('article').filter({ hasText: 'Buy Threshed Grain' })
      .getByRole('button', { name: 'Review offer', exact: true }).tap();
    await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
    await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Close', exact: true }).tap();
    const bought = JSON.parse(await settlementLedger(identity));
    const state = JSON.parse(bought.state);
    assert.equal(state.inventory.stock['artifice:material:threshed-grain'], 1);
    const wallet = state.merchantAccount.wallet;
    const barnId = 'r1:farm-barn:desert:medium:001';
    const account = exterior ? state.additionalMerchants.find(row => row.binding.terms.merchantId === barnId).account :
      state.merchantAccount;
    assert.equal(wallet, exterior ? 840 : 880);
    assert.equal(account.funds, 1120);
    const supply = bought.receipts.find(receipt => receipt.request.source === 'civ:commerce:restock' &&
      JSON.parse(receipt.outcome).merchantId === barnId);
    assert.ok(supply, 'Saltwind must have its own committed replenishment receipt');
    const grain = JSON.parse(supply.outcome);
    assert.equal(grain.merchantId, barnId);
    assert.equal(grain.itemId, 'artifice:material:threshed-grain');
    assert.ok(grain.cycle > 0 && grain.cycle <= Math.min(8, barnStatus.completedCycles));
    assert.equal(grain.quantity, grain.cycle);
    assert.equal(account.stock, grain.quantity - 1);
    report.barn = { worker: barnStatus, grain, inventory: state.inventory, account: { ...account, wallet } };
    report.stage = 'ordinary walk to Saffron Court warm room';
    await walkWorkplace(bath, 'bathStops');
    const warmRoom = page.getByRole('button', { name: 'Use the warm room' });
    const attendant = await waitForWorkplace('bath-attendant', 'attend-warm-room', 0, false);
    await warmRoom.waitFor({ state: 'visible' });
    assert.equal(attendant.intent, 'attend-warm-room');
    assert.equal(attendant.actor.grounded, true);
    await warmRoom.tap();
    await wait(() => document.querySelector('#status').textContent === 'You use the staffed warm room at Saffron Court Bathhouse.');
    const bathMapId = settlementLandmarkId(expectedSite, 'saffron-court-bathhouse');
    await verifyMap(bathMapId, 'Saffron Court Bathhouse');
    report.bath = { attendant, bathMapId, label: 'Saffron Court Bathhouse' };
  }
  if (street) {
    report.stage = 'cold offline recovery of the generated village';
    await save();
    await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await page.getByText('World edits verified and saved', { exact: true }).waitFor();
    const ledger = await settlementLedger(identity);
    const markers = await village();
    const cold = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(cold.fromServiceWorker());
    await wait(() => {
      const acceptance = window.__mythwroughtTest?.ordinaryVillageAcceptance();
      return acceptance?.phase === 'reopened' && acceptance.citizens.length >= 11;
    }, undefined, 180000);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.deepEqual((await village()).citizens.toSorted(), markers.citizens.toSorted());
    assert.equal(await settlementLedger(identity), ledger);
    const reopened = await placedReceipts(identity);
    for (const field of ['receipt', 'paving', 'placementSha256', 'pavedStageSha256']) {
      assert.deepEqual(reopened[field], receipts[field]);
    }
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await verifyMap(mapId, report.liveVillage.name);
    if (report.bath) await verifyMap(report.bath.bathMapId, report.bath.label);
    report.cold = { exactReceipts: true, exactLedger: true, restoredCitizens: (await village()).citizens.length };
  }
  if (!exploration) {
    assert.equal(await page.evaluate(key => localStorage.getItem(key), prior.key), prior.bytes);
    assert.deepEqual(await page.evaluate(keys => keys.map(key => [key, localStorage.getItem(key)]),
      occupiedWorlds.map(([key]) => key)), occupiedWorlds);
  }
  assert.deepEqual(report.errors, []);
  report.stage = 'ordinary placement, resident registration and offline evidence verified';
  report.offline = true;
  await save();
  console.log(JSON.stringify({ seed, placed: placements.length, stops: report.groundStops.length, citizens: report.liveVillage.citizens.length }));
} catch (error) {
  report.failure = String(error);
  report.observed = await village().catch(() => null);
  report.worldProfile = await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()).catch(() => null);
  report.menuMessage = await page.locator('#seedMessage').textContent({ timeout: 2000 }).catch(() => null);
  report.observedPhase = await phase().catch(() => null);
  report.lastPose = await pose().catch(() => null);
  const detail = await page.locator('#scene').getAttribute('data-ordinary-village-failure').catch(() => null);
  if (detail) report.runtimeFailure = detail;
  throw error;
} finally {
  await save();
  await context.close();
  await browser?.close();
}
