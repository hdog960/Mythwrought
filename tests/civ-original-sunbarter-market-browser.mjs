const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import {waitColdAuthoritativeHealth} from '../tools/civilization/cold-authoritative-health.mjs';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [output, profileDirectory, fixturePath, frontagesPath, ...extra] = process.argv.slice(2);
assert.ok(output && profileDirectory && fixturePath && frontagesPath && !extra.length,
  'Pass OUTPUT, a fresh PROFILE_DIRECTORY, the signed fixture and the native frontage report');
assert.deepEqual(await readdir(profileDirectory), [], 'Use a fresh disposable Chromium profile');
const origin = process.env.VEILREACH_ORIGIN;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin));
const release = '20261214-original-sunbarter-staff-rc1';
const product = '2935de7e583d8637f9d2869d66611f10a664f6af';
const manifestSha256 = '55d9d646a744430a7de2394f9daa20b724e444c8d4c5fdffd6724db5f7e4e17c';
const sha = value => createHash('sha256').update(value).digest('hex');
const fixture = await readFile(fixturePath);
const fixtureSha256 = sha(fixture);
assert.equal(fixtureSha256, '2633d6dd3a3d82ed51b9a33e077fd08034ddcf15953437531e4fa3d84da0c8b2');
const native = JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-sunbarter-v1276-city-two-worker-recovery-native.json', import.meta.url)));
const { placement, paved: paving } = JSON.parse(gunzipSync(fixture));
const receipts = [sha(placement),sha(paving)];
assert.deepEqual(receipts,[native.placementSha256,native.pavementSha256]);
const { scope: identity, workers, registrySnapshots, plot } = native;
assert.ok(consecutiveVillageRoadStages(placement,paving,identity));
const { stage } = openVillagePlacementStage(paving, identity);
assert.deepEqual(stage.plots, [plot]);
const { frontages } = JSON.parse(await readFile(frontagesPath));
const workersExpected = workers.map(({id,publicCell,reached}, index) => {
  const frontage = frontages.find(row => row.id === id);
  assert.ok(frontage?.forward.ok && frontage?.reverse.ok);
  assert.deepEqual(Object.values(frontage.route.at(-1)), publicCell);
  return { id, publicCell, reached, registry: registrySnapshots[index],
    scheduleKey: 'mythwrought-civ-' + id.slice(0, -':market-vendor'.length) + '-workday-v1:' + identity.seed,
    route: frontage.route.map(({x,feet,z}) => [x+.5,feet,z+.5]) };
});
const manifest = await fetch(new URL('nonblock-stage-assets.json', origin));
assert.ok(manifest.ok);
assert.equal(sha(Buffer.from(await manifest.arrayBuffer())), manifestSha256);
const name = describeProceduralSettlement({ id: identity.site, biome: 'desert', classification: 'city' }).name;
const historical = { key: worldSlotKey(179), bytes: JSON.stringify({ seed: 179, schema: 1, edits: [] }) };
const { chromium } = __prestigeInstalledDependency;
const report = { stage: 'install exact scoped Sunbarter staffing fixture', product, release, manifestSha256,
  fixtureSha256, identity, receipts, plot, name, installedScopedStaffing: false, commerceQualified: false,
  productionQualified: false, ordinaryCityQualified: false, errors: [] };
const started = performance.now();
const save = async () => {
  report.elapsedMilliseconds = Math.round(performance.now() - started);
  const temporary = output + '.writing';
  await writeFile(temporary, JSON.stringify(report,null,2) + '\n');
  await rename(temporary, output);
};
await writeFile(output, JSON.stringify(report,null,2) + '\n', { flag:'wx' });
let context;
async function openProcess(offline) {
  context = await chromium.launchPersistentContext(profileDirectory, {
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, viewport: { width:732, height:414 }, isMobile:true, hasTouch:true,
  });
  const page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.setDefaultTimeout(120000);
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
const waitForStaff = page => page.waitForFunction(({ identity, ids }) => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  const citizens = game?.ordinaryVillageAcceptance(identity.site).citizens;
  return profile?.seed === identity.seed && profile.generator === identity.generator &&
    game.ordinarySettlementStatus().saveLease && ids.every(id => citizens.includes(id));
}, { identity, ids: workersExpected.map(({id}) => id) }, { timeout: 240000, polling: 200 });
async function readState(page) {
  return page.evaluate(async ({ identity, expectations, historical, expectedImage }) => {
    const [{ combinedVillagePlacementScope, inspectCombinedVillagePlacement }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { mountainV8Storage, V8_STORAGE_PREFIX }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }, { readVillagePlacementSave },
      { saveFingerprint }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/navigation00/navigation-observation-catalog.mjs'),
      import('/src/civilization/placement-save-repair.mjs'), import('/src/persistence.mjs'),
    ]);
    const host = { indexedDB, identity, isCurrent: () => true, includePaving:true };
    const receipt = await inspectCombinedVillagePlacement(host);
    const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
    const journalKeys = [JSON.stringify([worldId,profileId,generation]), ...expectations.map(({registry}) => JSON.stringify(registry.scope))];
    const [placementJournal, ...registries] = await new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db=request.result, txn=db.transaction(GAMEPLAY_STORE);
        const reads=journalKeys.map(key => txn.objectStore(GAMEPLAY_STORE).get(key));
        txn.oncomplete=() => { db.close(); resolve(reads.map(read => read.result)); };
        txn.onabort=() => { db.close(); reject(txn.error); };
      };
    });
    const storage = mountainV8Storage(localStorage), mapKey=NAVIGATION_LANDMARK_STORAGE_PREFIX+identity.seed;
    const map = storage.getItem(mapKey) ?? localStorage.getItem(mapKey);
    const image = readVillagePlacementSave(storage,identity.seed,{includePack3:Object.hasOwn(expectedImage,'pack3'),
      includeConstructionFence:Object.hasOwn(expectedImage,'constructionFence')});
    const game = window.__mythwroughtTest;
    return {
      workers: expectations.map(({id,reached,scheduleKey},index) => {
        const raw=storage.getItem(scheduleKey), schedule=raw&&JSON.parse(raw);
        const landmark=map&&JSON.parse(map).marks.find(mark => mark.id === reached.id);
        return {id,landmark,registry:registries[index],scheduleValid:!!schedule&&saveFingerprint(schedule.payload)===schedule.checksum,
          schedule: schedule && JSON.parse(schedule.payload), scheduleRaw: raw};
      }), placementJournal, historicalExact:localStorage.getItem(historical.key)===historical.bytes,
      verifiedOwners:Object.keys(expectedImage).filter(owner => JSON.stringify(image[owner])===JSON.stringify(expectedImage[owner])),
      receipts:[receipt.placementSha256,receipt.pavedStageSha256], gpuErrors:game.gpuUploadFaults(),
      profile:game.fourBiomeProfile(), acceptance:game.ordinaryVillageAcceptance(identity.site), offline: !navigator.onLine,
    };
  }, { identity,expectations:workersExpected,historical,expectedImage:stage.staged });
}
function verify(state, staffing=false) {
  assert.ok(state.offline && state.historicalExact);
  assert.deepEqual(state.receipts,receipts);
  assert.deepEqual(state.verifiedOwners,Object.keys(stage.staged));
  assert.deepEqual(state.gpuErrors,[]);
  for (const expected of workersExpected) assert.ok(state.acceptance.citizens.includes(expected.id));
  assert.equal(state.acceptance.tradeAvailable,false);
  assert.deepEqual(JSON.parse(state.placementJournal).receipts.map(row => row.request.source), ['civ:placement','civ:road']);
  for (const [i,expected] of workersExpected.entries()) {
    const { registry, schedule, scheduleValid, landmark } = state.workers[i];
    const row = JSON.parse(registry);
    assert.equal(row.revision,1);
    assert.equal(row.receipts.length,1);
    assert.equal(row.receipts[0].request.source,'civ:citizen:register');
    assert.equal(row.receipts[0].claim,expected.id);
    assert.equal(JSON.parse(row.state).placement,receipts[0]);
    if (staffing) {
      assert.ok(scheduleValid && schedule.movement.completedCycles > 0);
      assert.deepEqual([schedule.id,schedule.placement],[expected.id,receipts[0]]);
      assert.deepEqual([landmark.id,landmark.label,landmark.x,landmark.y,landmark.z],
        [expected.reached.id,expected.reached.label,expected.publicCell[0]+.5,expected.publicCell[1],expected.publicCell[2]+.5]);
    }
  }
}
try {
  const page=await openProcess(false);
  const bootstrap = new URL('native-stage-start',origin).href;
  await page.route(bootstrap, route => route.fulfill({ status:200, contentType:'text/html', body:'<!doctype html>' }));
  await page.goto(bootstrap);
  await page.unroute(bootstrap);
  assert.equal(await page.evaluate(async () => (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported),true);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout:240000 });
  assert.ok(await recoverScopedSettlementFixture(page,{ identity,placement,paving,expected:receipts,name }));
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  report.stage='await both stock workplace registrations';
  await save();
  await waitForStaff(page);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),release);
  const initial=await readState(page);
  verify(initial);
  assert.ok(initial.workers.every(({landmark}) => !landmark));
  const { prefix, mapKey } = await page.evaluate(async seed => {
    const [{V8_STORAGE_PREFIX},{NAVIGATION_LANDMARK_STORAGE_PREFIX}]=await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),import('/src/navigation00/navigation-observation-catalog.mjs')]);
    return { prefix:V8_STORAGE_PREFIX,mapKey:NAVIGATION_LANDMARK_STORAGE_PREFIX+seed };
  }, identity.seed);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.visits=[];
  for (const {id,reached,route} of workersExpected) {
    report.stage='verify stock staffed public stance for '+id;
    await save();
    const [start,...stops] = route;
    await page.evaluate(([x,y,z]) => window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
      {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}), start);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround && window.__mythwroughtTest.flightInfo().resident);
    const walk=await walkStockStopBatch(page,stops);
    assert.equal(walk.blocked,undefined,JSON.stringify(walk.blocked));
    assert.equal(walk.completed.length,stops.length);
    await page.waitForFunction(({ prefix,mapKey,marker }) => {
      const raw=localStorage.getItem(prefix+mapKey)??localStorage.getItem(mapKey);
      return raw&&JSON.parse(raw).marks.some(row=>row.id===marker);
    }, { prefix,mapKey,marker:reached.id }, {polling:250,timeout:360000});
    report.visits.push({id,walk,stagedAtScopedFrontage:start,stockStaffedLandmark:reached.id});
    await save();
  }
  report.stage='wait for both original completed workdays to persist';
  await save();
  await page.waitForFunction(({ prefix,keys }) => {
    return keys.every(key => {
      const raw=localStorage.getItem(prefix+key);
      return raw&&JSON.parse(JSON.parse(raw).payload).movement.completedCycles>0;
    });
  }, {prefix,keys:workersExpected.map(({scheduleKey})=>scheduleKey)}, { polling:250,timeout:360000 });
  const staffed = await readState(page);
  report.staffed=staffed;
  await save();
  verify(staffed,true);
  await context.close();
  context=undefined;
  report.stage='reopen staff, original stage and registries in a separate disconnected process';
  await save();
  const cold = await openProcess(true);
  assert.ok((await cold.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await cold.locator('meta[name="mythwrought-release"]').getAttribute('content'),release);
  await waitForStaff(cold);
  report.coldInitialHealth=await waitColdAuthoritativeHealth(cold,{seed:identity.seed,requireFull:true});
  const retained=await readState(cold);
  verify(retained,true);
  assert.equal(retained.placementJournal,staffed.placementJournal);
  assert.deepEqual(retained.workers.map(({registry,scheduleRaw,landmark}) => [registry,scheduleRaw,landmark]),
    staffed.workers.map(({registry,scheduleRaw,landmark}) => [registry,scheduleRaw,landmark]));
  assert.deepEqual(report.errors,[]);
  report.cold=retained;
  report.installedScopedStaffing=true;
  report.stage='both original Sunbarter vendors staffed and recovered byte-for-byte offline';
} catch (error) {
  report.failure=error.stack??String(error);
  throw error;
} finally {
  await save();
  await context?.close();
}
