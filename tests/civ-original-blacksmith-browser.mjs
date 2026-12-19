import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const [terrainPath, coursePath, sourcePath, canonicalId, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.ok(terrainPath && coursePath && sourcePath && canonicalId && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = JSON.parse(await readFile(terrainPath));
const row = terrain.results.find(entry => entry.canonicalId === canonicalId && entry.state === 'native-placement');
const proof = JSON.parse(await readFile(coursePath)).results.find(entry => entry.canonicalId === canonicalId && entry.site === terrain.site.id);
assert.ok(row && proof?.forward.ok && proof.reverse.ok && proof.stageSha256 === row.accepted.stageSha256);
const record = await readFile(terrainPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
const source = await readFile(sourcePath);
assert.equal(sha(record), proof.stageSha256);
assert.equal(sha(source), row.sourceVersion);
const blueprint = JSON.parse(source), identity = villagePlacementStageScope(record);
const { stage } = openVillagePlacementStage(record, identity);
const saved = storageForVillageImage(identity.seed, stage.before);
const entries = Array.from({ length: saved.length }, (_, index) => {
  const key = saved.key(index);
  return [key, saved.getItem(key)];
});
const report = { identity, canonicalId, sourceVersion: row.sourceVersion, stageSha256: proof.stageSha256,
  scope: 'Representative installed original forge and exact merchant transactions', stage: 'install the exact forge package', errors: [] };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const write = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
page.on('pageerror', error => report.errors.push(error.message));
async function coldRead({ ledgerKey, scheduleKey }) {
  return page.evaluate(async ({ ledgerKey, scheduleKey }) => {
    const [{ V8_STORAGE_PREFIX, mountainV8Storage }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const ledger = await new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onsuccess = () => {
        const db = request.result, transaction = db.transaction(GAMEPLAY_STORE);
        const row = transaction.objectStore(GAMEPLAY_STORE).get(ledgerKey);
        transaction.oncomplete = () => { db.close(); resolve(row.result); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
      request.onerror = () => reject(request.error);
    });
    return { ledger, schedule: mountainV8Storage(localStorage).getItem(scheduleKey), offline: !navigator.onLine };
  }, { ledgerKey, scheduleKey });
}
try {
  await write();
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'mount the exact original forge and complete a physical smithing workday';
  await write();
  report.workday = await page.evaluate(async ({ entries, record, identity, blueprint, proof, plots }) => {
    const [owner, repair, stageOps, service, mountain, runtime, materializer, forge, live] = await Promise.all([
      'civilization/placement-owner', 'civilization/placement-save-repair', 'civilization/placement-stage',
      'civilization/service-placement', 'manual-biomes/mountain-v8-isolated-storage', 'manual-biomes/m2-runtime-bridge',
      'civilization/settlement-materializer', 'civilization/original-blacksmith-workplace', 'mobs/live-game',
    ].map(path => import('/src/' + path + '.mjs')));
    const require = (condition, error) => { if (!condition) throw Error(error); };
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
    require(staged.state === 'staged', 'Original forge placement did not stage: ' + staged.state);
    const transactionScope = service.combinedVillagePlacementScope(scope);
    const indexed = mountain.mountainV8DatabaseFactory(indexedDB);
    const committed = await service.resumeGeneratedVillageCohort({ ...options, record, indexedDB: indexed, transactionScope });
    require(committed.ok, 'Original forge placement receipt did not commit: ' + committed.reason);
    const { world } = runtime.openM2World(storage, runtime.planM2WorldChoice(String(scope.seed)));
    materializer.mountSettlementConstruction(world, storage, { allowCompactPack1: true });
    const poseAt = ([x, feet, z]) => ({ x, feet, z, onGround: true });
    const [x, feet, z] = proof.publicCell, publicPose = poseAt([x + .5, feet, z + .5]);
    let pose = poseAt(proof.route[0]), mobs;
    const ports = { indexedDB, storage, getWorld: () => world, readPlayer: () => pose,
      readCitizen: id => mobs?.citizenStatus(id), isCurrent: () => true, canTrade: () => true };
    const catalog = {
      get: id => id === blueprint.id ? { canonicalId: id, name: 'Desert Blacksmith' } : null,
      loadBlueprint: (id, selection) => id === blueprint.id && selection.version === proof.sourceVersion &&
        selection.settlement === 'city' ? blueprint : null,
    };
    const receipts = { scope: identity, placement: committed.receipt, placementSha256: proof.stageSha256 };
    const business = await forge.openPlacedDesertBlacksmith(ports, receipts, plots, catalog);
    require(business?.citizen, 'The exact City blacksmith could not register');
    mobs = live.createLiveMobSession({ world, seed: scope.seed, storage, physicalSections: true, resident: () => true,
      biomeAt: () => 'desert', skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: () => ({ underground: false }),
      playerAt: () => [pose.x, pose.feet, pose.z], playerGrounded: () => pose.onGround, protectedCitizens: [business.citizen] });
    try {
      require(!business.commerce.isTradeAvailable(), 'An unstaffed store opened');
      pose = publicPose;
      let ticks = 0;
      while (!business.commerce.isTradeAvailable() && ticks < 3600) { mobs.advance(.05); ticks++; }
      const citizen = mobs.citizenStatus(business.citizen.id);
      require(citizen.actor.grounded && citizen.intent === 'work-at-anvil' && citizen.completedCycles === 1,
        'Original anvil workday did not finish: ' + JSON.stringify(citizen));
      require(business.observe()?.point.join(',') === proof.publicCell.join(','), 'Original visitor stance differs');
      require(mobs.saveCitizen() === true, 'The canonical workplace did not save');
      const merchant = await business.commerce.openCommerce();
      require(merchant?.readOffers().rows.some(row => row.label === 'Buy Flint Flake'), 'The original anvil output did not open the stock merchant');
      const quote = await merchant.requestQuote('buy');
      require(quote.ok && quote.totalUnits === 120, 'The smithy quote did not verify');
      require((await merchant.submitTrade({ quoteId: quote.quoteId, offerId: 'buy' })).committed, 'The original forge purchase did not commit');
      pose = poseAt(proof.route[0]);
      require(!merchant.isAvailable(), 'The forge remained available away from the original visitor stance');
      const worldExact = JSON.stringify(repair.readVillagePlacementSave(storage, scope.seed,
        { includePack3: Object.hasOwn(native.staged, 'pack3') })) === JSON.stringify(native.staged);
      return { citizen, ticks, worldExact, wallet: merchant.readWallet(), stock: merchant.readInventory().stock,
        ledgerKey: JSON.stringify([transactionScope.worldId, transactionScope.profileId, transactionScope.generation]),
        scheduleKey: 'mythwrought-civ-' + business.citizen.id + '-workday-v1:' + identity.seed };
    } finally { mobs.dispose(); }
  }, { entries, record, identity, blueprint, proof, plots: stage.plots });
  assert.ok(report.workday.worldExact);
  assert.deepEqual([report.workday.wallet, report.workday.stock['artifice:material:flint-flake']], [880, 1]);
  const before = await coldRead(report.workday);
  const receipts = JSON.parse(before.ledger).receipts;
  report.output = receipts.find(row => row.request.source === 'civ:commerce:restock');
  report.purchase = receipts.find(row => row.request.source === 'civ:commerce:action');
  assert.deepEqual(JSON.parse(report.output.outcome), { kind: 'adventure-merchant-restock', merchantId: canonicalId,
    itemId: 'artifice:material:flint-flake', cycle: 1, quantity: 2, recipeId: 'artifice:recipe:flint-flake',
    consumed: [{ itemId: 'artifice:material:flint-shard', quantity: 1 }] });
  assert.equal(JSON.parse(report.purchase.outcome).quantity, 1);
  assert.equal(JSON.parse(JSON.parse(before.schedule).payload).movement.completedCycles, 1);
  assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  assert.deepEqual(await coldRead(report.workday), before);
  assert.ok(before.offline);
  report.cold = { exactLedger: true, exactWorkday: true, offline: before.offline };
  assert.deepEqual(report.errors, []);
  report.stage = 'original staffed smithy produced and sold Artifice stock and recovered offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await browser.close();
}
