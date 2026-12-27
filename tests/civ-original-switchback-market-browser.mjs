const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import {waitColdAuthoritativeHealth} from '../tools/civilization/cold-authoritative-health.mjs';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { switchbackCliffOreWorkday as contract } from '../src/civilization/original-mountain-market-workday.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [output, option, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (!option || option === '--prepare'));
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_SWITCHBACK_MARKET_PROFILE: directory,
  CIV_SWITCHBACK_MARKET_RELEASE: release, CIV_SWITCHBACK_MARKET_MANIFEST: manifest } = process.env;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [fixture, native] = await Promise.all([
  readFile(new URL('original-switchback-market-v120-cliff-ore-stage-pair.json.gz', evidence)),
  readFile(new URL('original-switchback-market-v120-cliff-ore-workday-native.json', evidence)),
]);
assert.deepEqual([sha(fixture), sha(native)], [
  '9b73b4bebe53671be47a05c22b48e6b9f37a75e068dc34f09ae8d9d5102aeb43',
  'efa979f94cf7b85cb9b6f81189796b6a8857d13f71419af92cf4db77766d0270',
]);
const proof = JSON.parse(native);
const { scope: identity, counter, workday, plot } = proof;
const { placement, paving } = JSON.parse(gunzipSync(fixture));
const expected = [sha(placement), sha(paving)];
assert.deepEqual(expected, [proof.placement, proof.paving]);
assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
const { stage } = openVillagePlacementStage(paving, identity);
assert.deepEqual(stage.plots, [plot]);
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns, counter.stall, proof.offerRegistered],
  [contract.canonicalId, contract.sourceVersion, contract.turns, contract.stall, false]);
assert.equal(proof.ordinaryTownQualified, false);
const name = describeProceduralSettlement({ id: identity.site, biome: 'mountain', classification: 'town' }).name;
const from = [182.5, 13, -2847.5];
const stops = [[182.5, 13, -2846.5], [182.5, 13, -2845.5]];
assert.deepEqual(stops.at(-1), counter.point.map((n, i) => i === 1 ? n : n + .5));
const marker = { id: counter.id, label: contract.building, kind: 'institution', x: 182.5, y: 13, z: -2845.5 };
const report = { scope: identity, plot, fixtureSha256: sha(fixture), receipts: expected, counter: counter.merchantId,
  expectedWorker: workday.id, stage: 'exact Switchback market scoped fixture verified', from, stops,
  commerceQualified: false, ordinaryTownQualified: false, errors: [] };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
if (option === '--prepare') {
  const [{ traverseRetainedDescent }, { openM2World, planM2WorldChoice }, { mountSettlementConstruction },
    { storageForVillageImage }] = await Promise.all([
    import('../src/living-underworld/retained-switchback-descent-route.mjs'),
    import('../src/manual-biomes/m2-runtime-bridge.mjs'),
    import('../src/civilization/settlement-materializer.mjs'),
    import('../tools/civilization/village-plot-replay.mjs'),
  ]);
  const storage = storageForVillageImage(identity.seed, stage.staged);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(identity.seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const route = [from, ...stops].map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok);
  report.nativeFrontage = { route, forward, reverse, pavingCells: stage.road.length };
  await save();
  process.exit(0);
}

assert.ok(directory && release && /^[a-f0-9]{64}$/.test(manifest) && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin));
const manifestResponse = await fetch(new URL('nonblock-stage-assets.json', origin));
assert.ok(manifestResponse.ok);
const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
assert.equal(sha(manifestBytes), manifest);
assert.ok(Object.hasOwn(JSON.parse(manifestBytes).assets, './src/civilization/original-mountain-market-workday.mjs'),
  'The immutable stage needs the exact authored Mountain market worker');
assert.deepEqual(await readdir(directory).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
}), [], 'Use a fresh disposable Switchback market profile');
const { chromium } = __prestigeInstalledDependency;
const historical = { key: worldSlotKey(179), bytes: JSON.stringify({ seed: 179, schema: 1, edits: [] }) };
const scheduleKey = 'mythwrought-civ-' + identity.site + ':' + contract.key + '-workday-v1:' + identity.seed;
let context;
async function openProcess(offline) {
  context = await chromium.launchPersistentContext(directory, { executablePath, viewport: { width: 732, height: 414 },
    isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  if (offline) await context.setOffline(true);
  else await page.addInitScript(({ historical, selected }) => {
    if (localStorage.getItem(selected) !== null) return;
    localStorage.setItem(historical.key, historical.bytes);
    localStorage.setItem(selected, '179');
  }, { historical, selected: SELECTED_SEED_KEY });
  return page;
}
async function installedState(page) {
  return page.evaluate(async ({ identity, key, markerId, historical, expectedImage }) => {
    const [{ combinedVillagePlacementScope, inspectCombinedVillagePlacement }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { mountainV8Storage, V8_STORAGE_PREFIX }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }, { readVillagePlacementSave }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/navigation00/navigation-observation-catalog.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const host = { indexedDB, identity, isCurrent: () => true, includePaving: true };
    const receipt = await inspectCombinedVillagePlacement(host);
    const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
    const ledger = await new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result, tx = db.transaction(GAMEPLAY_STORE);
        const read = tx.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
        tx.oncomplete = () => { db.close(); resolve(read.result); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
    const storage = mountainV8Storage(localStorage), markKey = NAVIGATION_LANDMARK_STORAGE_PREFIX + identity.seed;
    const saved = storage.getItem(key), map = storage.getItem(markKey) ?? localStorage.getItem(markKey);
    const game = window.__mythwroughtTest;
    const image = readVillagePlacementSave(storage, identity.seed, { includePack3: Object.hasOwn(expectedImage, 'pack3') });
    return { verifiedOwners: Object.keys(expectedImage).filter(owner => JSON.stringify(image[owner]) === JSON.stringify(expectedImage[owner])),
      receipts: [receipt.placementSha256, receipt.pavedStageSha256], historicalUnchanged: localStorage.getItem(historical.key) === historical.bytes,
      landmark: map ? JSON.parse(map).marks.find(row => row.id === markerId) ?? null : null,
      schedule: saved ? JSON.parse(JSON.parse(saved).payload) : null, gpuErrors: game.gpuUploadFaults(),
      journalActions: JSON.parse(ledger).receipts.map(row => row.request.source), offline: !navigator.onLine,
      terrain: game.fourBiomeProfile(), acceptance: game.ordinaryVillageAcceptance(identity.site) };
  }, { identity, key: scheduleKey, markerId: marker.id, historical, expectedImage: stage.staged });
}
async function waitForOwner(page) {
  await page.waitForFunction(({ identity, worker }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === identity.seed && profile.generator === identity.generator && game.ordinarySettlementStatus().saveLease &&
      game.ordinaryVillageAcceptance(identity.site).citizens.includes(worker);
  }, { identity, worker: workday.id }, { timeout: 240000, polling: 200 });
}
const assertReadback = state => {
  assert.ok(state.offline && state.historicalUnchanged);
  assert.deepEqual(state.receipts, expected);
  assert.deepEqual(state.verifiedOwners, Object.keys(stage.staged));
  assert.deepEqual(state.gpuErrors, []);
  assert.deepEqual(state.acceptance.citizens, [workday.id]);
  assert.equal(state.acceptance.tradeAvailable, false);
  assert.equal(state.journalActions.some(source => source.startsWith('civ:commerce:')), false);
};
try {
  report.release = release;
  report.manifest = manifest;
  const page = await openProcess(false);
  report.stage = 'cache installed release and receive the exact market fixture';
  await save();
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__mythwroughtTest));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  assert.equal(await page.evaluate(async () =>
    (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported), true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 240000 });
  assert.ok(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name }));
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await waitForOwner(page);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), from);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround && window.__mythwroughtTest.flightInfo().resident);
  const initial = await installedState(page);
  assertReadback(initial);
  assert.equal(initial.landmark, null);
  report.stage = 'walk to the original cliff-ore visitor stance and wait for the stock vendor';
  await save();
  report.walk = await walkStockStopBatch(page, stops);
  assert.equal(report.walk.blocked, undefined, JSON.stringify(report.walk.blocked));
  assert.equal(report.walk.completed.length, stops.length);
  const member = await page.waitForFunction(({ identity, intent }) => {
    const worker = window.__mythwroughtTest.ordinaryVillageWorkday('market-vendor', identity.site);
    return worker?.actor?.grounded && worker.intent === intent && worker.completedCycles > 0 && worker;
  }, { identity, intent: contract.intents.rest[0] }, { timeout: 360000, polling: 200 });
  report.worker = await member.jsonValue();
  const staffed = await installedState(page);
  assertReadback(staffed);
  assert.deepEqual(staffed.landmark, marker);
  assert.ok(staffed.schedule?.movement.completedCycles >= 1);
  assert.equal(staffed.schedule.id, workday.id);
  assert.equal(staffed.schedule.placement, expected[0]);
  report.staffed = staffed;
  await context.close();
  context = undefined;
  report.stage = 'reopen the original market in a separate disconnected process';
  await save();
  const cold = await openProcess(true);
  assert.ok((await cold.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await waitForOwner(cold);
  report.coldInitialHealth=await waitColdAuthoritativeHealth(cold,{seed:identity.seed,requireFull:true});
  const retained = await installedState(cold);
  assertReadback(retained);
  assert.deepEqual(retained.landmark, staffed.landmark);
  assert.equal(retained.schedule?.id, staffed.schedule.id);
  assert.equal(retained.schedule?.placement, staffed.schedule.placement);
  assert.ok(retained.schedule.movement.completedCycles >= staffed.schedule.movement.completedCycles);
  assert.deepEqual(report.errors, []);
  report.cold = retained;
  report.stage = 'original staffed cliff-ore counter discovered and recovered offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context?.close();
}
