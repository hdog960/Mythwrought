import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { review } from '../assets/civilization/seed38612-v55-snow/review.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CIV_SNOW_WORKPLACE_REPORT: output, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_SNOW_WORKPLACE_PROFILE: directory, CIV_FROSTGATE_SCOPED_STAGES: frostgatePath } = process.env;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const scoped = frostgatePath ? JSON.parse(await readFile(frostgatePath)) : null;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { scope, placementSha256, pavedStageSha256, selection } = scoped ? {
  scope: villagePlacementStageScope(scoped.placement), placementSha256: sha(scoped.placement),
  pavedStageSha256: sha(scoped.paving), selection: openVillagePlacementStage(scoped.placement,
    villagePlacementStageScope(scoped.placement)).stage.plots,
} : review;
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = directory ? null : await chromium.launch({ executablePath });
const viewport = { viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true };
const context = directory ? await chromium.launchPersistentContext(directory, { executablePath, ...viewport }) : await browser.newContext(viewport);
const old = context.pages();
const page = await context.newPage();
await Promise.all(old.map(tab => tab.close()));
const report = { stage: 'install and commission original Snow services', scope, errors: [] };
const wait = (callback, argument, timeout = 180000) => page.waitForFunction(callback, argument, { timeout, polling: 90 });
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const workplace = occupation => page.evaluate(({ occupation, site }) => site ?
  window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site) :
  window.__mythwroughtTest?.stockSnowWorkplace?.(occupation), { occupation, site: scoped && scope.site });
const receipts = identity => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
}, identity);
const ledger = identity => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result, txn = database.transaction(GAMEPLAY_STORE);
      const row = txn.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      txn.oncomplete = () => { database.close(); resolve(row.result); };
      txn.onabort = () => { database.close(); reject(txn.error); };
    };
  });
}, identity);

async function stand(point) {
  await page.evaluate(point => {
    const game = window.__mythwroughtTest;
    const [x, y, z] = point;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(0, -1.15);
  }, point);
  return wait(point => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - point[0], pose.feet - point[1], pose.z - point[2]) < .03 && pose;
  }, point).then(value => value.jsonValue());
}

function visit(category, anchor) {
  const plot = selection.find(row => row.canonicalId.split(':')[1] === category);
  assert.ok(plot && plot.turns === 0);
  return stand(plot.origin.map((value, axis) => value + anchor[axis] + (axis === 1 ? 0 : .5)));
}

async function verifyFrostgateLodging(wallet) {
  const inn = originalRegionalInns.find(entry => entry.key === 'frostgate');
  const plot = selection.find(entry => entry.canonicalId === inn.canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.turns], [inn.sourceVersion, inn.turns]);
  const at = tradePlacementTransform(inn, plot);
  await stand(at(inn.publicCell.map((coordinate, axis) => coordinate + (axis === 1 ? 0 : .5)), 0));
  await page.getByRole('button', { name: 'Rent a room' }).tap({ timeout: 240000 });
  const innkeeper = await workplace('innkeeper');
  assert.equal(innkeeper.intent, 'staff-guest-reception');
  assert.ok(innkeeper.actor.grounded);
  const lodging = page.getByRole('dialog', { name: inn.label });
  const guest = lodging.getByLabel('Guest room');
  assert.equal(await guest.locator('option').count(), inn.rooms.length);
  const [first, second] = inn.rooms;
  await guest.selectOption(first.id);
  await lodging.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const paid = JSON.parse(await ledger(scope));
  assert.equal(JSON.parse(paid.state).merchantAccount.wallet, wallet - 120);
  assert.equal(paid.receipts.at(-1).request.source, 'civ:lodging:check-in');
  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await stand(at(second.stance, 0));
  assert.equal(await rest.isVisible(), false);
  await stand(at(first.stance, 0));
  await rest.tap();
  await wait(label => document.querySelector('#status').textContent === 'You rest in the ' + label.toLowerCase() + '.', first.label);
  const final = await ledger(scope), saved = JSON.parse(final);
  assert.deepEqual(JSON.parse(saved.state).lodging, { funds: 120, stay: null });
  assert.equal(saved.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.equal(await rest.isVisible(), false);
  report.lodging = { canonicalId: inn.canonicalId, sourceVersion: inn.sourceVersion, guestRooms: inn.rooms.length,
    innkeeper, spent: 120, wallet: JSON.parse(saved.state).merchantAccount.wallet, wrongRoomRefused: true, repeatRefused: true };
  return final;
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.goto(origin + (scoped ? '?alpha-preview' : '?alpha-preview&civ-qualification=reviewed-procedural-snow-38612'),
    { waitUntil: 'domcontentloaded' });
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await save();
  await wait(() => Boolean(window.__mythwroughtTest), undefined, 420000);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  const initial = await page.evaluate(() => window.__mythwroughtTest.fourBiomeProfile());
  report.initial = initial;
  await save();
  if (scoped) {
    const recovered = await recoverScopedSettlementFixture(page, { identity: scope, ...scoped,
      expected: [placementSha256, pavedStageSha256], name: 'Frostgate reception qualification' });
    assert.ok(recovered);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  } else if (initial?.seed !== scope.seed || initial?.generator !== scope.generator) {
    await page.locator('#menu').tap();
    await page.locator('#newWorld').tap();
  }
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, scope, 420000);
  const placed = await receipts(scope);
  assert.deepEqual([placed.placementSha256, placed.pavedStageSha256], [placementSha256, pavedStageSha256]);
  report.receipts = { placementSha256, pavedStageSha256 };
  const advanced = page.locator('#advancedMenu');
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await page.locator('#closeHelp').tap();

  report.stage = 'staffed Snowroot grain purchase';
  report.barnStance = await visit('farm-barn', [8, 1, 5]);
  if (!scoped) {
    report.firstVisit = await workplace('barn-worker');
    if (report.firstVisit?.workday?.completedCycles === 0) assert.equal(report.firstVisit.tradeAvailable, false);
  }
  report.barnWorkday = await wait(site => {
    const game = window.__mythwroughtTest;
    const observed = site ? game?.ordinaryVillageWorkday('barn-worker', site) : game?.stockSnowWorkplace?.('barn-worker');
    const worker = site ? observed : observed?.workday;
    return worker?.actor?.grounded && worker.intent === 'attend-sled-receiving' && worker.completedCycles > 0 && observed;
  }, scoped && scope.site, 240000).then(handle => handle.jsonValue());
  await save();
  assert.ok(report.barnWorkday, 'The original Snowroot worker must be registered');
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  const panel = page.getByRole('dialog', { name: 'Trade at Snowroot Provision Barn' });
  report.counterAttempts = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    await trade.tap({ timeout: 240000 });
    const opened = await panel.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, error => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
    const current = await workplace('barn-worker');
    const openDialog = await page.locator('dialog[open]').first().getAttribute('aria-label', { timeout: 1000 }).catch(() => null);
    report.counterAttempts.push({ opened, openDialog, current });
    await save();
    if (opened) break;
    assert.equal(openDialog, null);
  }
  assert.ok(await panel.isVisible(), 'The stocked Snowroot commerce dialog must open');
  const grain = panel.locator('article').filter({ hasText: 'Buy Threshed Grain' }).getByRole('button', { name: 'Review offer', exact: true });
  await grain.tap({ timeout: 240000 });
  await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).tap();
  const tradeBytes = await ledger(scope), gameplay = JSON.parse(tradeBytes), state = JSON.parse(gameplay.state);
  const merchantId = 'r1:farm-barn:snow:small:001';
  assert.equal(state.inventory.stock['artifice:material:threshed-grain'], 1);
  assert.equal(state.merchantAccount.wallet, 880);
  const restock = gameplay.receipts.find(receipt => receipt.request.source === 'civ:commerce:restock' &&
    JSON.parse(receipt.outcome).merchantId === merchantId);
  assert.ok(restock && JSON.parse(restock.outcome).cycle > 0);
  report.grain = { account: state.merchantAccount, inventory: state.inventory, restock: JSON.parse(restock.outcome) };

  report.stage = 'staffed Hearthfrost bathhouse';
  report.bathStance = await visit('bathhouse', [4, 1, 11]);
  report.bathWorkday = await workplace('bath-attendant');
  await save();
  assert.ok(report.bathWorkday, 'The original Hearthfrost attendant must be registered');
  const warm = page.getByRole('button', { name: 'Use the warm room' });
  await warm.waitFor({ state: 'visible', timeout: 240000 });
  await warm.tap();
  await wait(() => document.querySelector('#status').textContent === 'You use the staffed warm room at Hearthfrost Winter Baths.');
  await page.locator('#miniMapButton').tap();
  await page.locator('#navLandmarkList option').filter({ hasText: /^Hearthfrost Winter Baths$/ }).waitFor({ state: 'attached' });
  await page.locator('#closeExploration').tap();

  let expectedLedger = tradeBytes;
  if (scoped) {
    report.stage = 'staffed Frostgate table and paid guest room';
    await save();
    expectedLedger = await verifyFrostgateLodging(state.merchantAccount.wallet);
  }

  report.stage = 'cold reviewed Snow services';
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(() => document.querySelector('#scene').dataset.mobWriter === 'active');
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const reopened = await receipts(scope);
  assert.deepEqual([reopened.placementSha256, reopened.pavedStageSha256], [placementSha256, pavedStageSha256]);
  assert.equal(await ledger(scope), expectedLedger);
  assert.deepEqual(report.errors, []);
  report.stage = 'representative installed Snow workday, service and cold recovery verified';
  if (scoped) {
    report.lodging.exactCold = true;
    report.stage = 'original Frostgate paid check-in and rest recovered offline in scoped Snow service fixture';
  }
} catch (error) {
  report.failure = error.message;
  report.failedBarnWorkday = await workplace('barn-worker').catch(() => null);
  report.failedBathWorkday = await workplace('bath-attendant').catch(() => null);
  const bytes = await ledger(scope).catch(() => null);
  if (bytes) {
    const { revision, state, receipts } = JSON.parse(bytes);
    report.failedLedger = { revision, state: JSON.parse(state), sources: receipts.map(receipt => receipt.request.source) };
  }
  report.observed = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, writer: document.querySelector('#scene')?.dataset.mobWriter,
    profile: window.__mythwroughtTest?.fourBiomeProfile() })).catch(() => null);
  throw error;
} finally {
  await save();
  await context.close();
  await browser?.close();
}
