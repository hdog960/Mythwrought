import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_SILTARCH_REPORT: output } = process.env;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-13/ordinary-desert-six-building-inn-stages.json.gz', import.meta.url);
const { placement, paving } = JSON.parse(gunzipSync(await readFile(archive)));
const identity = villagePlacementStageScope(placement);
const { stage } = openVillagePlacementStage(placement, identity);
const { stage: paved } = openVillagePlacementStage(paving, identity);
const digest = value => createHash('sha256').update(value).digest('hex');
const expected = [digest(placement), digest(paving)];
const originalInn = stage.plots.find(plot => plot.canonicalId === 'r1:inn:desert:small:003');
const originalMarket = stage.plots.find(plot => plot.canonicalId === 'r2:butcher:desert:small:01');
const policy = readLodgingPolicy(originalInn);
assert.ok(policy && originalMarket && paved.road.length);
const inn = tradePlacementTransform({ extents: { x: 39, z: 33 } }, originalInn);
const market = tradePlacementTransform({ extents: { x: 31, z: 28 } }, originalMarket);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { stage: 'reviewed original Siltarch lodging installation', identity, sourceVersion: originalInn.sourceVersion, errors: [] };
const wait = (fn, arg, timeout = 240000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const checkout = async () => {
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinaryVillageWorkday('innkeeper');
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
    if (pending.state !== 'prior') throw Error('Reviewed Siltarch stage could not be prepared: ' + pending.state);
    const recovered = await recoverReviewedVillagePlacement({ ...options, ...scope,
      verifyReview: candidate => candidate.scope.site === scope.site && candidate.record === placement });
    if (!recovered.ok) throw Error('Reviewed Siltarch native stage could not recover: ' + recovered.state);
    enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
    if (!storeOrdinarySettlementLocation(storage, { scope, name: 'Siltarch', placementSha256: expected[0],
      pavedStageSha256: expected[1], roads: roads.road.map(row => row.at.join(',')) })) throw Error('Reviewed Siltarch index was not recorded');
    storage.setItem(SELECTED_SEED_KEY, String(scope.seed));
    setMountainV8Active(localStorage, true);
    return recovered.ok;
  }, { identity, placement, paving, expected });
  assert.equal(prepared, true);
  await checkout();
  report.stage = 'open the original staffed merchant purse';
  await stand(market([10, 2, 7]));
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.tap({ timeout: 420000 });
  const marketDialog = page.getByRole('dialog', { name: 'Trade at Redwash' });
  await marketDialog.waitFor({ state: 'visible' });
  await marketDialog.getByRole('button', { name: 'Close', exact: true }).tap();
  report.stage = 'pay at original Siltarch reception';
  await stand(inn([12, 1, 5]));
  await page.getByRole('button', { name: 'Rent a room' }).tap({ timeout: 420000 });
  const dialog = page.getByRole('dialog', { name: policy.label });
  await dialog.getByLabel('Guest room').selectOption('west-sleeping');
  await dialog.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const saved = JSON.parse(await ledger());
  const checkIn = saved.receipts.at(-1);
  const paid = JSON.parse(saved.state);
  assert.equal(checkIn.request.source, 'civ:lodging:check-in');
  assert.equal(paid.merchantAccount.wallet, 880);
  assert.equal(paid.lodging.funds, 120);
  assert.equal(paid.lodging.stay.binding.room, 'west-sleeping');
  report.checkIn = { receipt: checkIn, exactPurse: paid.merchantAccount.wallet };
  report.stage = 'cold original guest room entitlement';
  await checkout();
  assert.deepEqual(JSON.parse(await ledger()), saved);
  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await stand(inn(policy.rooms[1].stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  await stand(inn(policy.rooms[0].stance, 0), false);
  await rest.tap();
  await wait(() => document.querySelector('#status').textContent === 'You rest in the west guest room.');
  const final = await ledger(), used = JSON.parse(final), settled = JSON.parse(used.state);
  assert.equal(used.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.deepEqual(settled.lodging, { funds: 120, stay: null });
  assert.equal(settled.merchantAccount.wallet, 880);
  await checkout();
  assert.equal(await ledger(), final);
  await stand(inn(policy.rooms[0].stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  assert.deepEqual(report.errors, []);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  report.stage = 'original Siltarch paid lodging and one-time rest recovered offline';
  report.rest = { receipt: used.receipts.at(-1), exactCold: true, wrongRoomRefused: true, repeatRefused: true };
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
  await browser.close();
}
