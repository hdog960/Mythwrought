import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { originalRegionalGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_BROOKRAIL_REPORT: output } = process.env;
const checkLodging = process.env.CIV_SPINNERBROOK === '1';
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-10/v392-negative88-temperate-city.stage.json.gz', import.meta.url);
const { placement, paved: paving } = JSON.parse(gunzipSync(await readFile(archive)));
const identity = villagePlacementStageScope(placement);
const { stage } = openVillagePlacementStage(placement, identity);
const { stage: paved } = openVillagePlacementStage(paving, identity);
const digest = value => createHash('sha256').update(value).digest('hex');
const expected = [digest(placement), digest(paving)];
const contract = originalRegionalGrainBarns.find(row => row.key === 'brookrail');
const plot = stage.plots.find(row => row.canonicalId === contract.canonicalId);
assert.equal(plot.sourceVersion, contract.sourceVersion);
assert.equal(plot.turns, contract.turns);
assert.ok(paved.road.length);
const toWorld = tradePlacementTransform(contract, plot);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { stage: 'reviewed original Brookrail granary installation', identity, sourceVersion: plot.sourceVersion, errors: [] };
const wait = (fn, arg, timeout = 240000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const checkout = async () => {
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinaryVillageWorkday('barn-worker');
  }, identity);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
};
const ledger = () => page.evaluate(async scope => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(scope);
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
async function stand([x, y, z], centered = true) {
  const px = x + (centered ? .5 : 0), pz = z + (centered ? .5 : 0);
  await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(0, -1.15);
  }, [px, y, pz]);
  await wait(([x, y, z]) => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .075;
  }, [px, y, pz]);
}

async function checkSpinnerbrookLodging() {
  const inn = originalRegionalInns.find(value => value.key === 'spinnerbrook');
  const placed = stage.plots.find(value => value.canonicalId === inn.canonicalId);
  assert.equal(placed.sourceVersion, inn.sourceVersion);
  const move = tradePlacementTransform(inn, placed);
  const [first, second] = inn.rooms;
  await stand(move(inn.publicCell));
  await page.getByRole('button', { name: 'Rent a room' }).tap({ timeout: 420000 });
  const offer = page.getByRole('dialog', { name: inn.label });
  assert.equal(await offer.getByLabel('Guest room').locator('option').count(), inn.rooms.length);
  await offer.getByLabel('Guest room').selectOption(first.id);
  await offer.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const paid = await ledger();
  assert.equal(JSON.parse(JSON.parse(paid).state).merchantAccount.wallet, 760);
  await checkout();
  assert.equal(await ledger(), paid);
  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await stand(move(second.stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  await stand(move(first.stance, 0), false);
  await rest.tap();
  await wait(label => document.querySelector('#status').textContent === 'You rest in the ' + label.toLowerCase() + '.', first.label);
  const used = await ledger(), recovered = JSON.parse(used), state = JSON.parse(recovered.state);
  assert.equal(recovered.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.deepEqual(state.lodging, { funds: 120, stay: null });
  assert.equal(state.merchantAccount.wallet, 760);
  await checkout();
  assert.equal(await ledger(), used);
  await stand(move(first.stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  return { sourceVersion: inn.sourceVersion, canonicalId: inn.canonicalId, guestRooms: inn.rooms.length,
    spent: 120, wallet: state.merchantAccount.wallet, exactCold: true, wrongRoomRefused: true, repeatRefused: true };
}

page.on('pageerror', error => report.errors.push(error.message));
try {
  await page.addInitScript(({ selection, slot }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(slot, JSON.stringify({ seed: 179, schema: 1, edits: [] }));
    }
  }, { selection: SELECTED_SEED_KEY, slot: worldSlotKey(179) });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  const prepared = await page.evaluate(async ({ identity, placement, paving, expected }) => {
    const [{ mountainV8Storage, setMountainV8Active }, { withVillagePlacementOwner },
      { recoverReviewedVillagePlacement }, { openVillagePlacementStage }, { villagePlacementSaveKeys },
      { enableOrdinarySettlementSlot, storeOrdinarySettlementLocation }, { SELECTED_SEED_KEY }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-owner.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/ordinary-settlement-index.mjs'), import('/src/seeds.mjs'),
    ]);
    const storage = mountainV8Storage(localStorage);
    const { stage } = openVillagePlacementStage(placement, identity);
    const { stage: roads } = openVillagePlacementStage(paving, identity);
    const scope = { ...identity, isolated: true };
    for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(scope.seed, { includePack3: Object.hasOwn(stage.before, 'pack3') })))
      keys.forEach((key, index) => { if (stage.before[owner][index] !== null) storage.setItem(key, stage.before[owner][index]); });
    const verifyWriteAuthority = candidate => candidate.seed === scope.seed && candidate.generator === scope.generator && candidate.isolated === true;
    const options = { storage: localStorage, indexedDB, verifyWriteAuthority };
    const pending = await withVillagePlacementOwner({ ...options, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paving }));
    if (pending.state !== 'prior') throw Error('Reviewed Brookrail stage could not be prepared: ' + pending.state);
    const recovered = await recoverReviewedVillagePlacement({ ...options, ...scope,
      verifyReview: candidate => candidate.scope.site === scope.site && candidate.record === placement });
    if (!recovered.ok) throw Error('Reviewed Brookrail native stage could not recover: ' + recovered.state);
    enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
    if (!storeOrdinarySettlementLocation(storage, { scope, name: 'Brookrail', placementSha256: expected[0],
      pavedStageSha256: expected[1], roads: roads.road.map(row => row.at.join(',')) })) throw Error('Reviewed Brookrail index was not recorded');
    storage.setItem(SELECTED_SEED_KEY, String(scope.seed));
    setMountainV8Active(localStorage, true);
    return recovered.ok;
  }, { identity, placement, paving, expected });
  assert.equal(prepared, true);
  await checkout();
  report.stage = 'stream the original Brookrail worker entrance';
  await stand(toWorld(contract.routeOffset[0], 0), false);
  await wait(() => window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker')?.actor?.grounded, undefined, 180000);
  report.stage = 'staff the original Brookrail loading bay';
  await stand(toWorld(contract.publicCell));
  report.placedWorker = await page.evaluate(() => window.__mythwroughtTest.ordinaryVillageWorkday('barn-worker'));
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  const actor = await wait(() => {
    const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker');
    return worker?.actor?.grounded && worker.completedCycles >= 1 && worker.intent === 'attend-grain-reception' && worker;
  }, undefined, 420000).then(value => value.jsonValue());
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.waitFor({ state: 'visible', timeout: 420000 });
  await trade.tap();
  const panel = page.getByRole('dialog', { name: 'Trade at Brookrail Riverside Granary' });
  await panel.locator('article').filter({ hasText: 'Buy Threshed Grain' }).getByRole('button', { name: 'Review offer' }).tap();
  await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).tap();
  const before = await ledger(), saved = JSON.parse(before), state = JSON.parse(saved.state);
  const supply = saved.receipts.find(row => row.request.source === 'civ:commerce:restock');
  assert.ok(supply);
  const delivery = JSON.parse(supply.outcome);
  assert.equal(delivery.merchantId, contract.canonicalId);
  assert.ok(delivery.cycle >= 1 && delivery.cycle <= actor.completedCycles);
  assert.equal(delivery.itemId, 'artifice:material:threshed-grain');
  assert.equal(state.inventory.stock[delivery.itemId], 1);
  assert.equal(state.merchantAccount.wallet, 880);
  assert.equal(state.merchantAccount.funds, 1120);
  await checkout();
  assert.equal(await ledger(), before);
  if (checkLodging) {
    Object.assign(report, { stage: 'check paid lodging at the original Spinnerbrook reception', actor,
      delivery, account: state.merchantAccount, exactCold: true });
    await writeFile(output, JSON.stringify(report, null, 2) + '\n');
    report.lodging = await checkSpinnerbrookLodging();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  Object.assign(report, { stage: 'original Brookrail worker supplied grain, traded and recovered offline', actor,
    delivery, account: state.merchantAccount, exactCold: true });
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
  await browser.close();
}
