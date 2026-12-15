import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { originalFiberBarns } from '../src/civilization/original-fiber-barns.mjs';
import { originalForestBathhouses } from '../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { originalRegionalStableShelters } from '../src/civilization/original-stable-shelters.mjs';
import { settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { settlementRegionContains } from '../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { overlandStops, walkStockStop, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_ORDINARY_CHROMIUM_PROFILE: directory, CIV_ORDINARY_REGIONAL_REPORT: output } = process.env;
const [creationPath, draftPath, ...routePaths] = process.argv.slice(2);
assert.ok(directory && output && creationPath && draftPath && [1, 4, 5].includes(routePaths.length) &&
  /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [creation, native, ...routeInputs] = await Promise.all([
  creationPath, draftPath, ...routePaths,
].map(async path => JSON.parse(await readFile(path))));
const routes = routeInputs.length === 1 ? routeInputs[0].routes : routeInputs;
assert.ok(routes.length === 4 || routes.length === 5);
const bathing = routes.length === 4;
if (routeInputs.length === 1 && routeInputs[0].service !== undefined)
  assert.equal(routeInputs[0].service, bathing ? 'bathhouse' : 'lodging');
const [approach, barnRoute, localServiceRoute] = routes;
const roomRoute = bathing ? null : routes[3], stableRoute = routes.at(-1);
assert.ok(creation.stage === 'stock random Survival world created offline' ||
  creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
assert.deepEqual(creation.errors, []);
const { seed, generator, spawn } = creation.created;
assert.ok(creation.created.offline && creation.created.status.saveLease && creation.created.status.enabled);
assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
const draft = native.rows.find(row => row.seed === seed && row.generator === generator && row.site.id === approach.scope.site);
assert.equal(draft?.state, 'native-draft');
assert.ok(['temperate', 'mountain', 'enchanted-forest'].includes(draft.site.biome));
assert.equal(draft.site.classification, 'village');
const identity = { site: draft.site.id, seed, generator };
const expected = [draft.placementSha256, draft.pavingSha256];
const structure = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
const matched = contracts => {
  for (const plot of draft.plots) {
    const contract = contracts.find(row => row.canonicalId === plot.canonicalId &&
      row.sourceVersion === plot.sourceVersion && row.turns === plot.turns);
    if (contract) return { plot, contract };
  }
  assert.fail('No exact original service matches the production placement');
};
const barn = matched([...originalRegionalGrainBarns, ...originalFiberBarns]);
const localService = matched(bathing ? originalForestBathhouses : originalRegionalInns);
const stable = matched(originalRegionalStableShelters);
const fiber = originalFiberBarns.includes(barn.contract);
const product = fiber ? { title: 'Plant Fiber', id: 'artifice:material:plant-fiber', intent: 'attend-fiber-reception' } :
  { title: 'Threshed Grain', id: 'artifice:material:threshed-grain', intent: 'attend-grain-reception' };
const room = localService.contract.rooms?.[0];
const barnAt = tradePlacementTransform(barn.contract, barn.plot);
const serviceAt = tradePlacementTransform(localService.contract, localService.plot);
const center = ([x, y, z]) => [x + .5, y, z + .5];
const routeNames = bathing ? ['groundStops', 'barnStops', 'bathStops', 'stableStops'] :
  ['groundStops', 'barnStops', 'lodgingStops', 'guestStops', 'stableStops'];
for (const [index, route] of routes.entries()) {
  assert.deepEqual(route.scope, identity);
  assert.deepEqual([route.stages.placement, route.stages.paving], expected);
  assert.equal(createHash('sha256').update(JSON.stringify(route.route)).digest('hex'), route.routeSha256);
  assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
  if (index) assert.deepEqual(route.route[0], routes[index - 1].route.at(-1));
}
assert.deepEqual(center(approach.route[0]), [spawn.x, spawn.feet, spawn.z]);
assert.deepEqual(barnRoute.route.at(-1), barnAt(barn.contract.publicCell));
assert.deepEqual(localServiceRoute.route.at(-1), serviceAt(localService.contract.publicCell));
if (roomRoute) assert.deepEqual(center(roomRoute.route.at(-1)), serviceAt(room.stance, 0));
assert.ok(routes.some(route => route.pavingStops.length));
const [x, y, z] = stable.plot.origin;
const [penX, penY, penZ] = stableRoute.route.at(-1);
assert.equal(penY, y + 1);
assert.ok(stable.contract.columns.some(([dx, dz]) => x + dx === penX && z + dz === penZ));

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const existing = context.pages();
const page = await context.newPage();
await Promise.all(existing.map(tab => tab.close()));
page.setDefaultTimeout(480000);
const report = { seed, generator, release: creation.release, stage: 'open the saved stock world offline', errors: [] };
const wait = (fn, value) => page.waitForFunction(fn, value, { timeout: 480000, polling: 90 }).then(handle => handle.jsonValue());
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
const profile = () => wait(({ seed, generator }) => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease && game.m5ObservedPose();
}, identity);
const liveVillage = () => wait(({ site, beds, occupation }) => {
  const live = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
  return live?.site?.site === site && live.citizens.length >= beds + 2 &&
    live.citizens.some(id => id.endsWith(':barn-worker')) && live.citizens.some(id => id.endsWith(':' + occupation)) && live;
}, { site: identity.site, beds: draft.verifiedHomes.length, occupation: localService.contract.occupation });
const receipts = () => page.evaluate(async scope => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  const result = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
  const { readVillageCohortPlacements } = await import('/src/civilization/placement-stage.mjs');
  const { request, outcome } = result.receipt;
  return { placement: result.placementSha256, paving: result.pavedStageSha256,
    plots: readVillageCohortPlacements(request.evidence, outcome) };
}, identity);
const ledger = () => page.evaluate(async identity => {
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
const workplace = (occupation, intent, cycles = 0) => wait(({ site, occupation, intent, cycles }) => {
  const worker = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
  return worker?.intent === intent && worker.actor?.grounded && (worker.completedCycles ?? 0) >= cycles && worker;
}, { site: identity.site, occupation, intent, cycles });
const phase = () => page.locator('#scene').getAttribute('data-ordinary-village-phase');

async function walk(route, field) {
  report[field] = [];
  await save();
  const paved = route.pavingStops.map(index => ({ p: route.route[index] }));
  const points = overlandStops(route.route, paved);
  let observingAt = -1;
  if (route === approach && draft.travel?.streets?.length && draft.plots.every(plot => plot.bounds)) {
    const [regionX, regionZ] = identity.site.split(':').slice(-2).map(Number);
    const [cx, , cz] = route.activationCenter ?? draft.site.center, streets = draft.travel.streets.flat();
    // Stock placement protects the player's body from new lots and streets.
    // Observe it from an original grounded stop clear of both reservations.
    observingAt = points.findIndex(([x, , z]) => settlementRegionContains(regionX, regionZ, x, z) &&
      Math.hypot(x - cx, z - cz) < 175 &&
      !draft.plots.some(({ bounds: { min, max } }) => x >= min[0] - 1.25 && x <= max[0] + 1.25 && z >= min[2] - 1.25 && z <= max[2] + 1.25) &&
      !streets.some(([px, , pz]) => Math.hypot(x - px - .5, z - pz - .5) < 2.25));
    assert.ok(observingAt >= 0, 'The grounded approach needs a natural observation stop clear of the proposed settlement');
  }
  for (let offset = 0; offset < points.length;) {
    const before = await phase();
    const end = observingAt >= offset ? Math.min(offset + 32, observingAt + 1) : offset + 32;
    const result = await walkStockStopBatch(page, points.slice(offset, end), -1.15);
    report[field].push(...result.completed);
    offset += result.completed.length;
    if (result.blocked) {
      if (before !== 'placed' && ['building', 'placed'].includes(await phase()))
        await wait(() => document.querySelector('#scene').dataset.ordinaryVillagePhase === 'placed');
      const { point } = result.blocked;
      report[field].push({ point, reached: await walkStockStop(page, point, -1.15) });
      offset++;
    }
    if (offset === observingAt + 1 && observingAt >= 0) {
      report.placementApproach = { point: points[observingAt], phase: await phase() };
      await save();
      await liveVillage();
      report.placementApproach.placed = true;
    }
    await save();
  }
}

async function mapLandmark(name, key) {
  const mapId = settlementLandmarkId(identity.site, key);
  await page.locator('#miniMapButton').tap();
  const list = page.locator('#navLandmarkList');
  const option = list.locator('option[value="' + mapId + '"]');
  await option.waitFor({ state: 'attached' });
  assert.equal(await option.textContent(), name);
  await list.selectOption(mapId);
  await wait(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), name);
  await page.locator('#closeExploration').tap();
  return { site: identity.site, mapId, label: name };
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
page.on('dialog', dialog => dialog.accept());
try {
  await context.setOffline(true);
  assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), creation.release);
  const resumed = await profile();
  assert.ok(resumed.onGround && !resumed.creative && !await page.evaluate(() => navigator.onLine));
  assert.ok(Math.hypot(resumed.x - spawn.x, resumed.feet - spawn.feet, resumed.z - spawn.z) < .07);
  report.stockSpawn = spawn;
  report.stockResume = { pose: resumed };
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await page.locator('#closeHelp').tap();
  await wait(() => document.querySelector('#scene').dataset.renderPreset === 'battery');
  report.stage = 'stock Survival walk to the naturally generated village';
  await walk(approach, routeNames[0]);
  report.liveVillage = await liveVillage();
  report.receipts = await receipts();
  assert.deepEqual([report.receipts.placement, report.receipts.paving], expected);
  assert.deepEqual(report.receipts.plots.map(structure), draft.plots.map(structure));
  report.stage = 'stock walk and trade at the original staffed barn';
  await walk(barnRoute, routeNames[1]);
  const pavedStop = routes.flatMap(route => route.pavingStops.map(i => route.route[i]))[0];
  const [roadX, roadY, roadZ] = pavedStop;
  assert.equal(await page.evaluate(([x, y, z]) => window.__mythwroughtTest.block(x, y, z),
    [Math.floor(roadX + .5), Math.floor(roadY - .02), Math.floor(roadZ + .5)]), VILLAGE_ROAD_PAVING_ID);
  const barnWorker = await workplace('barn-worker', product.intent, 1);
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  const trade = page.getByRole('dialog', { name: 'Trade at ' + barn.contract.building });
  await trade.locator('article').filter({ hasText: 'Buy ' + product.title }).getByRole('button', { name: 'Review offer' }).tap();
  await trade.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await trade.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await trade.getByText('Trade confirmed.', { exact: true }).waitFor();
  await trade.getByRole('button', { name: 'Close', exact: true }).tap();
  const bought = JSON.parse(await ledger()), boughtState = JSON.parse(bought.state);
  const supply = bought.receipts.find(entry => entry.request.source === 'civ:commerce:restock' &&
    JSON.parse(entry.outcome).merchantId === barn.plot.canonicalId);
  assert.ok(supply);
  const delivery = JSON.parse(supply.outcome);
  assert.equal(delivery.itemId, product.id);
  assert.ok(delivery.cycle > 0 && delivery.quantity > 0 && delivery.cycle <= barnWorker.completedCycles);
  assert.equal(boughtState.inventory.stock[product.id], 1);
  assert.equal(boughtState.merchantAccount.wallet, 880);
  report.barn = { worker: barnWorker, delivery, account: boughtState.merchantAccount, inventory: boughtState.inventory };
  report.mapDiscovery = await mapLandmark(report.liveVillage.name);

  if (bathing) {
    report.stage = 'stock walk to the original staffed Forest bathing court';
    await walk(localServiceRoute, routeNames[2]);
    const attendant = await workplace('bath-attendant', 'attend-bathing-court');
    const court = page.getByRole('button', { name: 'Use the bathing court' });
    await court.tap();
    await wait(label => document.querySelector('#status').textContent === 'You use the staffed bathing court at ' + label + '.',
      localService.contract.building);
    const map = await mapLandmark(localService.contract.building, localService.contract.key);
    report.bath = { canonicalId: localService.plot.canonicalId, sourceVersion: localService.plot.sourceVersion, attendant, ...map };
  } else {
    report.stage = 'stock walk to the original staffed paid lodging';
    await walk(localServiceRoute, routeNames[2]);
    const innkeeper = await workplace('innkeeper', 'staff-guest-reception');
    await page.getByRole('button', { name: 'Rent a room' }).tap();
    const offer = page.getByRole('dialog', { name: localService.contract.label });
    assert.equal(await offer.getByLabel('Guest room').locator('option').count(), localService.contract.rooms.length);
    await offer.getByLabel('Guest room').selectOption(room.id);
    await offer.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
    await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
    const paid = JSON.parse(await ledger()), paidState = JSON.parse(paid.state);
    assert.equal(paidState.merchantAccount.wallet, 760);
    assert.equal(paidState.lodging.stay.binding.room, room.id);
    assert.equal(paid.receipts.at(-1).request.source, 'civ:lodging:check-in');

    report.stage = 'stock walk and rest in the paid original guest room';
    await walk(roomRoute, routeNames[3]);
    const rest = page.getByRole('button', { name: 'Rest in rented room' });
    await rest.tap();
    await wait(label => document.querySelector('#status').textContent === 'You rest in the ' + label.toLowerCase() + '.', room.label);
    const rested = JSON.parse(await ledger()), restedState = JSON.parse(rested.state);
    assert.deepEqual(restedState.lodging, { funds: 120, stay: null });
    assert.equal(restedState.merchantAccount.wallet, 760);
    assert.equal(rested.receipts.at(-1).request.source, 'civ:lodging:rest');
    assert.equal(await rest.isVisible(), false);
    report.lodging = { canonicalId: localService.plot.canonicalId, sourceVersion: localService.plot.sourceVersion, innkeeper,
      offeredRooms: localService.contract.rooms.length, room: room.id, spent: 120, wallet: restedState.merchantAccount.wallet,
      checkIn: paid.receipts.at(-1), rest: rested.receipts.at(-1), repeatRefused: true };
  }

  report.stage = 'stock walk to the original animal shelter';
  await walk(stableRoute, routeNames.at(-1));
  const intact = await page.evaluate(async plot => {
    const { inspectRegionalStableShelter } = await import('/src/civilization/icetrail-animal-shelter.mjs');
    const game = window.__mythwroughtTest;
    return inspectRegionalStableShelter({ get: (...point) => game.block(...point),
      pack3Runtime: { get: point => game.pack3Block(...point) } }, [plot]);
  }, stable.plot);
  assert.ok(intact);
  report.shelter = { ...stable.plot, intact, columns: stable.contract.columns.length };

  report.stage = 'offline cold recovery of the original village';
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const saved = await ledger();
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  const reopened = await liveVillage();
  assert.deepEqual(reopened.citizens, report.liveVillage.citizens);
  assert.deepEqual(await receipts(), report.receipts);
  assert.equal(await ledger(), saved);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  assert.deepEqual(await mapLandmark(reopened.name), report.mapDiscovery);
  if (bathing) {
    assert.equal((await mapLandmark(localService.contract.building, localService.contract.key)).mapId, report.bath.mapId);
    report.bath.exactColdDiscovery = true;
  }
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(report.errors, []);
  report.cold = { exactReceipts: true, exactLedger: true, restoredCitizens: reopened.citizens.length };
  report.offline = true;
  report.stage = 'ordinary placement, resident registration and offline evidence verified';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
