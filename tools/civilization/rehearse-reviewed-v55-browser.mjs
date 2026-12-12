import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { measurePavedRoad } from './measure-paved-road.mjs';

const [checkout, stagePath, ...flags] = process.argv.slice(2);
const offline = flags.includes('--offline');
const services = flags.includes('--services');
const snow = flags.includes('--snow');
const streaming = flags.includes('--streaming');
const shelter = flags.includes('--shelter');
const staffed = flags.includes('--staffed-counter');
const unloaded = flags.includes('--unloaded-resident');
assert.ok(checkout && stagePath && (!shelter || snow) && (!staffed || services && !snow) && (!unloaded || !snow) &&
  flags.length === Number(offline) + Number(services) + Number(snow) + Number(streaming) + Number(shelter) + Number(staffed) + Number(unloaded),
  'Pass the receiving checkout and exact v55 stage. Use --snow for seed 27193, --offline for the installed worker, --services for workdays, --streaming for paved traversal, --shelter with --snow, --staffed-counter with the desert services, or --unloaded-resident for the desert schedule.');
const root = resolve(checkout);
const { chromium } = createRequire(import.meta.url)('playwright');
const { openVillagePlacementStage } = await import(pathToFileURL(resolve(root, 'src/civilization/placement-stage.mjs')));
const { SELECTED_SEED_KEY, worldSlotKey } = await import(pathToFileURL(resolve(root, 'src/seeds.mjs')));
const directory = snow ? 'seed27193-v55-snow' : 'seed27206-v55-desert-village';
const { review } = await import(pathToFileURL(resolve(root, 'assets/civilization', directory, 'review.mjs')));
const identity = review.scope;
const archive = await readFile(stagePath);
const bundle = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(archive) : archive);
const staged = openVillagePlacementStage(bundle.paved, identity).stage;
const scope = '/Mythwrought/';
const mimetypes = {'.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml', '.css':'text/css'};
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(scope)) throw Error('Out of local scope');
    const relative = path.slice(scope.length) || 'index.html';
    const file = resolve(root, relative);
    if (!file.startsWith(root + sep)) throw Error('Out of checkout');
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mimetypes[extname(file)] || 'application/octet-stream' }).end(bytes);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report = { identity, chromium: browser.version(), approvedReview: review.placementSha256, errors: [] };
const context = await browser.newContext({ viewport: {width: 720,height: 390}, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => { report.confirm = dialog.message(); return dialog.accept(); });
const historical = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179),
  bytes: JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]}) };
const wait = (fn, arg) => page.waitForFunction(fn, arg, {timeout: 110000, polling: 125});
const url = 'http://127.0.0.1:' + server.address().port + scope + '?alpha-preview&frontier-qualification=gleamstep-ecology&civ-qualification=reviewed-v55';
const readVillage = () => page.evaluate(async ({ scope, identity, includePack3 }) => {
  const [{ readReviewedSettlementReceipts }, { readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import(scope + 'src/civilization/reviewed-settlement-startup.mjs'),
    import(scope + 'src/civilization/placement-save-repair.mjs'),
    import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const receipts = await readReviewedSettlementReceipts({ ...identity, indexedDB, verifyCurrent: () => true });
  const bytes = readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, { includePack3 });
  return { receipts, bytes };
}, { scope, identity, includePack3: review.includePack3 });
const approvedPaving = staged.road[0].at;
const waitGame = () => wait(({ generator, paving }) => window.__mythwroughtTest?.fourBiomeProfile()?.generator === generator &&
  window.__mythwroughtTest.block(...paving) === 71, { generator: identity.generator, paving: approvedPaving });
const readResident = () => page.evaluate(() => window.__mythwroughtTest.stockGeneratedVillageResidents?.() ?? []);
async function rehearseUnloadedResidence({ id, route }) {
  const visitHome = () => page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), route[0]);
  const observe = (phase, previous) => wait(({ id, phase, previous }) => {
    const resident = window.__mythwroughtTest.stockGeneratedVillageResidents().find(row => row.id === id);
    if (phase === 'physical') return resident?.actor?.grounded && !resident.distant ? resident : null;
    if (!resident?.distant || resident.actor) return null;
    if (phase === 'reopened' && !resident.restored) return null;
    const [x, , z] = resident.distant.position;
    return !previous || Math.hypot(x - previous[0], z - previous[2]) >= 1 ? resident : null;
  }, { id, phase, previous }).then(handle => handle.jsonValue());
  const savedBytes = () => page.evaluate(async ({ scope, id, seed }) => {
    const { mountainV8Storage } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
    return mountainV8Storage(localStorage).getItem('mythwrought-civ-' + id + '-workday-v1:' + seed);
  }, { scope, id, seed: identity.seed });
  await visitHome();
  const actor = await observe('physical');
  await page.evaluate(([x, , z]) => window.__mythwroughtTest.teleport(Math.floor(x) + 224, Math.floor(z)), route.at(-1));
  const left = await observe('distant');
  const advanced = await observe('distant', left.distant.position);
  await page.locator('#menu').tap();
  const saved = await observe('distant');
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const bytes = await savedBytes();
  assert.deepEqual(JSON.parse(JSON.parse(bytes).payload).movement.position, saved.distant.position);
  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) assert.equal(reload.fromServiceWorker(), true);
  await waitGame();
  const restored = await observe('reopened');
  assert.equal(await savedBytes(), bytes);
  await visitHome();
  const returned = await observe('physical');
  assert.equal(returned.id, actor.id);
  assert.equal(returned.registrationRevision, actor.registrationRevision);
  assert.equal(returned.placementRevision, actor.placementRevision);
  return { actor, left, advanced, saved, restored, returned, exactColdWorkday: true };
}

async function rehearseServices(placement) {
  const { readSunshaleCourt, readSunshaleWorkday } = await import(pathToFileURL(resolve(root, 'src/civilization/sunshale-citizen.mjs')));
  const { readRedwashWorkday } = await import(pathToFileURL(resolve(root, 'src/civilization/redwash-citizen.mjs')));
  const attendant = readSunshaleWorkday(placement);
  const court = readSunshaleCourt(placement);
  const merchant = readRedwashWorkday(placement, { worldId: 'world:' + identity.seed, profileId: identity.generator });
  assert.ok(attendant && court && merchant);
  const visit = ([x, feet, z]) => page.evaluate(([x, feet, z]) =>
    window.__mythwroughtTest.teleportCave(x, feet, z), [x, feet, z]);
  const showCourt = async () => {
    await page.locator('#miniMapButton').tap();
    const list = page.locator('#navLandmarkList');
    await list.locator(`option[value="${court.id}"]`).waitFor({ state: 'attached' });
    await list.selectOption(court.id);
    await wait(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), court.label);
    await page.locator('#closeExploration').tap();
  };
  const observe = async (probe, id, intent, restored = false) => {
    const status = await wait(({ probe, intent, restored }) => {
      const current = window.__mythwroughtTest[probe]();
      return current?.intent === intent && current.actor?.grounded && current.restored === restored ? current : null;
    }, { probe, intent, restored }).then(handle => handle.jsonValue());
    assert.equal(status.id, id);
    assert.equal(status.registrationRevision, 1);
    assert.equal(status.placementRevision, 1);
    return status;
  };
  const save = async (probe, intent) => {
    await page.locator('#menu').tap();
    const status = await page.evaluate(probe => window.__mythwroughtTest[probe](), probe);
    assert.equal(status.intent, intent);
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
    await page.locator('#save').tap();
    await page.getByText('World edits verified and saved', { exact: true }).waitFor();
    await page.locator('#closeHelp').tap();
    return status.actor.position;
  };
  const enterCourt = async () => {
    const from = attendant.course.at(-2).map(Math.floor);
    await visit(from);
    await wait(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    const [x, feet, z] = court.point;
    await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5), court.point);
    await page.keyboard.down('w');
    try {
      await wait(([x, z]) => {
        const player = window.__mythwroughtTest.m5ObservedPose();
        return player.onGround && Math.hypot(player.x - x, player.z - z) < .3;
      }, [x + .5, z + .5]);
    } finally { await page.keyboard.up('w'); }
  };

  await enterCourt();
  await showCourt();
  const templeProbe = 'stockSunshaleAttendant', merchantProbe = 'stockRedwashMerchant';
  const templeIntent = 'attend-lamp-court', merchantIntent = 'staff-counter';
  await observe(templeProbe, attendant.citizenId, templeIntent);
  const savedAttendant = await save(templeProbe, templeIntent);
  await visit(merchant.placement.point);
  await observe(merchantProbe, merchant.id, merchantIntent);
  const counter = await page.evaluate(() => window.__mythwroughtTest.stockRedwashCounter());
  assert.equal(counter?.canonicalId, merchant.placement.service);
  assert.deepEqual(counter.point, merchant.placement.point);
  const readStaffed = () => page.evaluate(() => window.__mythwroughtTest.stockStaffedRedwashCounter());
  if (staffed) {
    assert.deepEqual(await readStaffed(), counter);
    const [x, y, z] = counter.point;
    await visit([x + 1, y, z]);
    assert.equal(await readStaffed(), null);
    await visit(counter.point);
    await observe(merchantProbe, merchant.id, merchantIntent);
    assert.deepEqual(await readStaffed(), counter);
  }
  const savedMerchant = await save(merchantProbe, merchantIntent);

  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) assert.equal(reload.fromServiceWorker(), true);
  await waitGame();
  await visit(merchant.placement.point);
  const coldMerchant = await observe(merchantProbe, merchant.id, merchantIntent, true);
  assert.deepEqual(coldMerchant.actor.position, savedMerchant);
  if (staffed) assert.deepEqual(await readStaffed(), counter);
  await enterCourt();
  const coldAttendant = await observe(templeProbe, attendant.citizenId, templeIntent, true);
  assert.deepEqual(coldAttendant.actor.position, savedAttendant);
  await showCourt();
  return { court, counter, attendant: coldAttendant, merchant: coldMerchant, coldServingPositionsExact: true,
    ...(staffed ? { exactStaffedCounterAfterColdReload: true, neighboringStanceRefused: true } : {}) };
}

async function rehearseFrostmug(placement) {
  const { readFrostmugWorkday } = await import(pathToFileURL(resolve(root, 'src/civilization/frostmug-citizen.mjs')));
  const workday = readFrostmugWorkday(placement);
  assert.ok(workday);
  const { landmark, citizenId } = workday;
  const observe = async restored => {
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), landmark.point);
    const status = await wait(restored => {
      const current = window.__mythwroughtTest.stockFrostmugInnkeeper();
      return current?.restored === restored && current.intent === 'serve-at-counter' && current.actor?.grounded ? current : null;
    }, restored).then(handle => handle.jsonValue());
    assert.equal(status.id, citizenId);
    assert.equal(status.registrationRevision, 1);
    assert.equal(status.placementRevision, placement.revision);
    return status;
  };
  const showMarker = async () => {
    await page.locator('#miniMapButton').tap();
    const list = page.locator('#navLandmarkList');
    const marker = list.locator(`option[value="${landmark.id}"]`);
    await marker.waitFor({ state: 'attached' });
    assert.equal(await marker.textContent(), landmark.label);
    await list.selectOption(landmark.id);
    await page.locator('#closeExploration').tap();
  };
  await observe(false);
  await showMarker();
  await observe(false);
  await page.locator('#menu').tap();
  const saved = await page.evaluate(() => window.__mythwroughtTest.stockFrostmugInnkeeper());
  assert.equal(saved.intent, 'serve-at-counter');
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) assert.equal(reload.fromServiceWorker(), true);
  await waitGame();
  const restored = await observe(true);
  assert.deepEqual(restored.actor.position, saved.actor.position);
  await showMarker();
  return { landmark, saved, restored, exactColdWorkday: true };
}

async function rehearseIcetrail() {
  const stable = review.selection.find(({ canonicalId }) => canonicalId === 'r1:stable:snow:small:004');
  assert.ok(stable?.turns === 0);
  const [x, y, z] = stable.origin;
  const start = [x + 15, y + 1, z + 6];
  const putPlayerInPen = () => page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), start);
  const pinAim = position => page.evaluate(([x, y, z]) =>
    window.__mythwroughtTest.aimAtStagedPoint(x, y + .65, z), position);
  const openCreatureMenu = async () => {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
    await page.locator('#mobStatus').waitFor({state: 'visible'});
  };
  const readStatus = async () => {
    await page.locator('#mobStatus').tap();
    return page.locator('#mobInfo').textContent();
  };
  const label = 'Cow sheltered at Icetrail Hollow Windbreak Stable';
  await putPlayerInPen();
  await pinAim([x + 15.5, y + 1, z + 5.5]);
  await wait(() => {
    const status = window.__mythwroughtTest.mobAcceptanceSnapshot();
    return status.counts && status.scene && !status.readonly && document.querySelector('#scene').dataset.mobWriter === 'active';
  });
  const cow = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('cow', { freeze: false }));
  assert.deepEqual(cow.position.map(Math.floor), [x + 15, y + 1, z + 5]);
  await openCreatureMenu();
  assert.ok(!(await readStatus()).includes(label));
  await page.locator('#mobInteract').tap();
  assert.equal(await page.locator('#mobInfo').textContent(), 'Cow tamed');
  await pinAim(cow.position);
  await page.locator('#mobStay').tap();
  const sheltered = await readStatus();
  assert.ok(sheltered.includes(label), sheltered);
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) assert.equal(reload.fromServiceWorker(), true);
  await waitGame();
  await putPlayerInPen();
  const restored = await wait(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked, cow.entityId).then(handle => handle.jsonValue());
  await pinAim(restored.position);
  await openCreatureMenu();
  const cold = await readStatus();
  assert.ok(cold.includes(label), cold);
  return { stable, cow, restored: { id: restored.id, position: restored.position }, coldShelterVerified: true, untamedShelterRefused: true };
}

try {
  await page.addInitScript(({ selection, key, bytes }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(key, bytes);
    }
  }, historical);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await wait(() => window.__mythwroughtTest && Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.bytes);
  if (offline) {
    await page.evaluate(async scope => {
      const { ensureM5OfflineCache } = await import(scope + 'src/manual-biomes/m5-offline-registration.mjs');
      const installed = await ensureM5OfflineCache();
      if (!installed.supported) throw Error(installed.reason);
    }, scope);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 240000 });
    report.worker = await page.evaluate(() => new URL(navigator.serviceWorker.controller.scriptURL).pathname);
    await context.setOffline(true);
  }
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(identity.seed));
  await page.locator('#switchWorld').click();
  await waitGame();
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const opened = await readVillage();
  assert.equal(opened.receipts.placement.revision, 1);
  assert.equal(opened.receipts.paving.revision, 2);
  assert.deepEqual(opened.bytes, staged.staged);
  report.stockCreation = { buildings: staged.plots.length, pavingCells: staged.road.length, revisions: [1, 2], exactStageBytes: true };
  await wait(() => Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
  const reload = await page.reload({ waitUntil: 'domcontentloaded' });
  if (offline) {
    assert.equal(reload.fromServiceWorker(), true);
    report.offlineWorkerReload = true;
  }
  await waitGame();
  assert.deepEqual(await readVillage(), opened);
  report.stockColdRecovery = true;
  if (!snow) {
    const { desertVillageHomes } = await import(pathToFileURL(resolve(root, 'assets/civilization', directory, 'residents.mjs')));
    const ids = desertVillageHomes.map(({ id }) => id);
    await wait(ids => (window.__mythwroughtTest.stockGeneratedVillageResidents?.() ?? []).length === ids.length, ids);
    const registered = await readResident();
    assert.deepEqual(registered.map(({ id }) => id).sort(), ids.toSorted());
    assert.ok(registered.every(row => row.registrationRevision === 1 && row.placementRevision === 1));
    report.stockResidents = registered.map(({ id, registrationRevision, placementRevision }) => ({ id, registrationRevision, placementRevision }));
    if (unloaded) report.unloadedResident = await rehearseUnloadedResidence(desertVillageHomes[0]);
  }
  if (services) report.services = await (snow ? rehearseFrostmug : rehearseServices)(opened.receipts.placement);
  if (streaming) report.streaming = await measurePavedRoad(page, staged.road);
  if (shelter) report.shelter = await rehearseIcetrail();
  assert.deepEqual(await readVillage(), opened);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.bytes);
  assert.deepEqual(report.errors, []);
  report.historicalSavePreserved = true;
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  report.current = await page.evaluate(() => ({
    generator: window.__mythwroughtTest?.fourBiomeProfile()?.generator,
    writer: document.querySelector('#scene')?.dataset.mobWriter,
    furnishings: document.querySelector('#pack5Status')?.textContent,
    status: document.querySelector('#status')?.textContent,
    residents: window.__mythwroughtTest?.stockGeneratedVillageResidents?.(),
  })).catch(() => null);
  process.exitCode = 1;
} finally {
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  await new Promise(ready => server.close(ready));
}
