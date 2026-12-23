import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { originalDesertShopWorkplaces } from '../src/civilization/original-desert-shop-workplaces.mjs';
import { originalShopWares } from '../src/civilization/original-shop-wares.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const [terrainPath, canonicalId, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_ORIGINAL_SHOP_RELEASE: expectedRelease, CIV_ORIGINAL_SHOP_MANIFEST_SHA256: expectedManifest } = process.env;
assert.ok(terrainPath && canonicalId && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = JSON.parse(await readFile(terrainPath));
const row = terrain.results.find(entry => entry.canonicalId === canonicalId && entry.state === 'native-placement');
assert.ok(row?.accepted.interiors.publicCell || row?.accepted.interiors.workday?.visitor.cell);
const forestBath = terrain.site?.biome === 'enchanted-forest';
if (forestBath) assert.equal(row.accepted.interiors.occupation, 'bath-attendant');
const shop = Boolean(row.accepted.interiors.workday);
const contract = shop && originalDesertShopWorkplaces.find(entry => entry.canonicalId === canonicalId);
const shopWare = shop && originalShopWares.find(entry => entry.canonicalId === canonicalId);
if (shop) {
  assert.equal(row.sourceVersion, contract?.sourceVersion);
  assert.equal(row.accepted.turns, contract.turns);
  assert.ok(shopWare);
}
if (shop && contract.turns) assert.ok(expectedRelease && expectedManifest, 'Rotated shops require the exact installed manifest');
if (expectedManifest) {
  const manifest = await fetch(new URL('nonblock-stage-assets.json', origin));
  assert.ok(manifest.ok);
  assert.equal(sha(Buffer.from(await manifest.arrayBuffer())), expectedManifest);
}
const at = local => local.map((coordinate, axis) => coordinate + row.accepted.origin[axis]);
const proof = shop ? { route: row.accepted.interiors.workday.route.map(at),
  publicCell: tradePlacementTransform(contract, row.accepted)(row.accepted.interiors.workday.visitor.cell),
  publicIntent: contract.intents.rest[contract.publicShift] } :
  row.accepted.interiors;
const recordPath = terrainPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json';
const record = await readFile(recordPath, 'utf8').catch(async error => {
  if (error.code !== 'ENOENT') throw error;
  return gunzipSync(await readFile(recordPath + '.gz')).toString('utf8');
});
assert.equal(sha(record), row.accepted.stageSha256);
const identity = villagePlacementStageScope(record);
const { stage } = openVillagePlacementStage(record, identity);
const saved = storageForVillageImage(identity.seed, stage.before);
const entries = Array.from({ length: saved.length }, (_, index) => {
  const key = saved.key(index);
  return [key, saved.getItem(key)];
});
const report = { identity, canonicalId, sourceVersion: row.sourceVersion, stageSha256: row.accepted.stageSha256,
  ...(expectedManifest && { manifestSha256: expectedManifest }),
  scope: forestBath ? 'Representative installed Forest bathhouse on original generated terrain' :
    'Representative installed City workplace on original generated terrain', stage: 'install the exact workplace candidate', errors: [] };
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
  if (expectedRelease) assert.equal(report.release, expectedRelease);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'mount the original workplace and finish a staffed visit';
  await write();
  report.workday = await page.evaluate(async ({ entries, record, identity, stageSha256, proof, canonicalId, shop, forestBath }) => {
    const [owner, repair, stageOps, service, mountain, runtime, materializer, civilization, live] = await Promise.all([
      'civilization/placement-owner', 'civilization/placement-save-repair', 'civilization/placement-stage',
      'civilization/service-placement', 'manual-biomes/mountain-v8-isolated-storage', 'manual-biomes/m2-runtime-bridge',
      'civilization/settlement-materializer', 'civilization/ordinary-desert-village', 'mobs/live-game',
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
    require(staged.state === 'staged', 'The original workplace failed to stage: ' + staged.state);
    const transactionScope = service.combinedVillagePlacementScope(scope);
    const indexed = mountain.mountainV8DatabaseFactory(indexedDB);
    const committed = await service.resumeGeneratedVillageCohort({ ...options, record, indexedDB: indexed, transactionScope });
    require(committed.ok, 'The original workplace receipt failed: ' + committed.reason);
    const { world } = runtime.openM2World(storage, runtime.planM2WorldChoice(String(scope.seed)));
    materializer.mountSettlementConstruction(world, storage, {
      allowCompactPack1: true, includePack3: Object.hasOwn(native.staged, 'pack3'),
    });
    const poseAt = ([x, feet, z]) => ({ x, feet, z, onGround: true });
    let pose = poseAt(proof.route[0]), mobs;
    const ports = { indexedDB, storage, getWorld: () => world, readPlayer: () => pose,
      readCitizen: id => mobs?.citizenStatus(id), isCurrent: () => true, canTrade: () => true };
    const receipts = { scope: identity, placement: committed.receipt, placementSha256: stageSha256 };
    const biome = forestBath ? 'enchanted-forest' : 'desert';
    const auxiliary = shop || forestBath ? null : await civilization.openDesertSettlementWorkplaces(ports, receipts);
    let regional;
    if (forestBath) {
      const [{ openVillageWorkplaces }, { originalForestBathhouses }] = await Promise.all([
        import('/src/civilization/desert-village-workplaces.mjs'), import('/src/civilization/original-forest-bathhouses.mjs'),
      ]);
      regional = await openVillageWorkplaces(ports, receipts, { biome, contracts: originalForestBathhouses });
    }
    const workplace = shop ? (await (await import('/src/civilization/original-desert-shop-workplaces.mjs'))
      .openOriginalDesertShops(ports, receipts)).find(row => row.canonicalId === canonicalId) :
      (regional ?? auxiliary.workplaces).find(row => row.canonicalId === canonicalId && row.occupation === proof.occupation);
    require(workplace?.citizen, 'The original City workplace could not register');
    const barn = proof.occupation === 'barn-worker';
    const venue = shop ? workplace.commerce : barn ? auxiliary.grain : null;
    mobs = live.createLiveMobSession({ world, seed: scope.seed, storage, physicalSections: true, resident: () => true,
      biomeAt: () => biome, skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: () => ({ underground: false }),
      playerAt: () => [pose.x, pose.feet, pose.z], playerGrounded: () => pose.onGround, protectedCitizens: [workplace.citizen] });
    try {
      const available = venue ? venue.isTradeAvailable : forestBath ? workplace.observe : auxiliary.readWarmRoom;
      require(!available(), 'The unstaffed service opened');
      const [x, feet, z] = proof.publicCell;
      pose = poseAt([x + .5, feet, z + .5]);
      let ticks = 0;
      while (!available() && ticks < 3600) { mobs.advance(.05); ticks++; }
      const citizen = mobs.citizenStatus(workplace.citizen.id);
      require(available(), 'The original service stayed unavailable after ' + ticks + ' ticks: ' + JSON.stringify(citizen));
      const expected = shop ? proof.publicIntent :
        barn ? 'attend-cart-receiving' : forestBath ? 'attend-bathing-court' : 'attend-warm-room';
      require(citizen.actor.grounded && citizen.intent === expected, 'The original workday did not finish: ' + JSON.stringify(citizen));
      const visit = workplace.observe();
      require(visit?.point.join(',') === proof.publicCell.join(','), 'The original visitor stance differs');
      require(mobs.saveCitizen() === true, 'The canonical workplace did not save');
      let trade;
      if (venue) {
        const merchant = await venue.openCommerce();
        const quote = await merchant?.requestQuote('buy');
        require(quote?.ok && quote.totalUnits === 120, 'The original merchant quote did not verify');
        require((await merchant.submitTrade({ quoteId: quote.quoteId, offerId: 'buy' })).committed, 'The original purchase failed');
        trade = { wallet: merchant.readWallet(), stock: merchant.readInventory().stock };
      }
      pose = poseAt(proof.route[0]);
      require(!available(), 'The service remained available away from its original visitor stance');
      const worldExact = JSON.stringify(repair.readVillagePlacementSave(storage, scope.seed,
        { includePack3: Object.hasOwn(native.staged, 'pack3') })) === JSON.stringify(native.staged);
      const workplaceId = workplace.citizen.id.slice(0, -workplace.occupation.length - 1);
      return { citizen, ticks, visit, worldExact, trade,
        ledgerKey: JSON.stringify([transactionScope.worldId, transactionScope.profileId, transactionScope.generation]),
        scheduleKey: 'mythwrought-civ-' + workplaceId + '-workday-v1:' + identity.seed };
    } finally { mobs.dispose(); }
  }, { entries, record, identity, proof, stageSha256: row.accepted.stageSha256, canonicalId, shop, forestBath });
  assert.ok(report.workday.worldExact);
  const before = await coldRead(report.workday);
  const receipts = JSON.parse(before.ledger).receipts;
  if (shop || proof.occupation === 'barn-worker') {
    const itemId = shop ? shopWare.item.id : 'artifice:material:threshed-grain';
    assert.deepEqual([report.workday.trade.wallet, report.workday.trade.stock[itemId]], [880, 1]);
    report.output = receipts.find(row => row.request.source === 'civ:commerce:restock');
    report.purchase = receipts.find(row => row.request.source === 'civ:commerce:action');
    assert.equal(JSON.parse(report.output.outcome).merchantId, canonicalId);
    assert.deepEqual([JSON.parse(report.purchase.outcome).itemId, JSON.parse(report.purchase.outcome).quantity], [itemId, 1]);
  }
  assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  assert.deepEqual(await coldRead(report.workday), before);
  assert.ok(before.schedule && before.offline);
  report.cold = { exactLedger: true, exactWorkday: true, offline: before.offline };
  if (forestBath) {
    await page.evaluate(async () => {
      const { V8_ACTIVE_KEY } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      localStorage.setItem(V8_ACTIVE_KEY, '1');
    });
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await page.waitForFunction(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator;
    }, identity, { timeout: 120000 });
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), proof.publicCell);
    report.visual = await page.waitForFunction(([x, y, z]) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      if (navigator.onLine || !pose.onGround || pose.creative || !game.flightInfo().resident ||
          Math.hypot(pose.x - x - .5, pose.feet - y, pose.z - z - .5) >= .10) return null;
      const gpu = game.mobAcceptanceSnapshot(), { manual14PhysicalBlocks, pack3PhysicalBlocks } = game.snapshot();
      return { position: [pose.x, pose.feet, pose.z], stockResident: true, offline: !navigator.onLine,
        manual14PhysicalBlocks, pack3PhysicalBlocks, glError: gpu.glError, contextLost: gpu.contextLost };
    }, proof.publicCell, { timeout: 120000 }).then(handle => handle.jsonValue());
    assert.ok(report.visual.manual14PhysicalBlocks >= 6);
    assert.deepEqual([report.visual.glError, report.visual.contextLost], [0, false]);
    const image = await page.evaluate(async ({ seed, includePack3 }) => {
      const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
        import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      ]);
      return readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3 });
    }, { seed: identity.seed, includePack3: Object.hasOwn(stage.staged, 'pack3') });
    assert.deepEqual(image, stage.staged);
    report.visual.exactConstruction = true;
  }
  assert.deepEqual(report.errors, []);
  report.stage = forestBath ? 'original Forest bathhouse staffed, served its visitor and recovered offline' :
    'original City workplace staffed, served its visitor and recovered offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await browser.close();
}
