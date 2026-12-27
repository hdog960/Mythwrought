const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementReceiptReference }
  from '../src/civilization/placement-stage.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [mode, input, output, profile, expectedRelease, bookedPath, ...extra] = process.argv.slice(2);
assert.ok(['--prepare', '--stock', '--cold', '--visual'].includes(mode) && input && !extra.length);
const sha = raw => createHash('sha256').update(raw).digest('hex');
const load = async file => {
  const bytes = await readFile(file);
  const pathname = file instanceof URL ? file.pathname : file;
  return { bytes, data: JSON.parse(pathname.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
};
const { bytes, data: { qualification, placement, paving } } = await load(input);
const { scope, name, placementSha256, pavingSha256, pavingCells, plots, rooms, workdays, deskRoute, barnRoute, roadRoute } = qualification;
assert.deepEqual(scope, { seed: 1417612859, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1417612859:1:5' });
assert.equal(name, 'Copperfold');
assert.deepEqual([qualification.wholeSettlementQualified, qualification.productionQualified, qualification.installedPaidServiceVerified,
  qualification.originalSaveUnchanged], [false, false, false, true]);
assert.deepEqual([sha(placement), sha(paving)], [placementSha256, pavingSha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage: pavingStage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(pavingStage.plots, plots);
assert.equal(pavingStage.road.length, pavingCells);
const [barn, inn] = plots;
const policy = readLodgingPolicy(inn);
assert.deepEqual([barn.canonicalId, barn.origin, barn.turns], ['r1:farm-barn:desert:medium:001', [1305,10,4263], 0]);
assert.deepEqual([policy.canonicalId, inn.origin, inn.turns, policy.tariff, policy.currencyRef],
  ['r1:inn:desert:small:004', [1193,10,4257], 3, 120, 'adventure:coin']);
assert.deepEqual(rooms.map(({ id, route }) => [id, route.length]), [['west-guest', 37], ['middle-guest', 38], ['east-guest', 44]]);
assert.ok([...rooms, ...workdays, deskRoute, barnRoute, roadRoute].every(course => course.forward.ok && course.reverse.ok));
assert.deepEqual(roadRoute.route[0], barnRoute.route[0]);
assert.deepEqual(roadRoute.route.at(-1), deskRoute.route[0]);
const portalIndex = deskRoute.route.findIndex(point => point.every((value, axis) => value === rooms[0].route[0][axis]));
assert.ok(portalIndex > 0 && portalIndex < deskRoute.route.length - 1);
const expected = [placementSha256, pavingSha256];
if (mode === '--prepare') {
  assert.ok(!output && !profile && !expectedRelease && !bookedPath);
  console.log(JSON.stringify({ scope, originalTerrain: true, verifiedRoadCells: pavingCells, rooms: rooms.map(({ id }) => id),
    placementSha256, pavingSha256, installedPaidServiceVerified: false }));
  process.exit(0);
}
const origin = process.env.VEILREACH_ORIGIN;
const cold = mode === '--cold';
const visual = mode === '--visual';
const visualDirectory = process.env.CIV_BRASSFAN_VISUAL_DIR;
const offlineResume = cold || visual;
assert.ok(output && profile && expectedRelease && offlineResume === Boolean(bookedPath) &&
  visual === Boolean(visualDirectory) &&
  /^http:\/\/(127\.0\.0\.1|localhost):\d+\/$/.test(origin));
if (offlineResume) assert.ok((await stat(profile)).isDirectory());
else await assert.rejects(stat(profile), { code: 'ENOENT' });
const fromStock = cold && await load(bookedPath);
const stocked = fromStock?.data;
if (stocked) {
  assert.deepEqual([stocked.scope, stocked.release, stocked.fixtureSha256, stocked.receipts, stocked.errors],
    [scope, expectedRelease, sha(bytes), expected, []]);
  assert.equal(stocked.stage, 'stock Brassfan check-in and wrong-room refusal verified');
  assert.ok(stocked.lodging.wrongRooms.length === 2 && stocked.lodging.genuineStockGrain && !stocked.failure);
}
const opticInput = visual && await load(bookedPath);
const optics = opticInput?.data;
const supplemental = Boolean(optics?.firstVisualSha256);
if (optics) {
  const folder = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
  const [booked, rested] = await Promise.all(['stock-booked', 'cold-rest'].map(stem =>
    load(new URL('original-brassfan-v1260-copperfold-' + stem + '.json.gz', folder))));
  assert.deepEqual([optics.scope, optics.release, optics.fixtureSha256, optics.placementSha256, optics.pavingSha256],
    [scope, expectedRelease, sha(bytes), ...expected]);
  assert.deepEqual([optics.stockSha256, optics.coldSha256, optics.exactPaidLedgerSha256],
    [sha(booked.bytes), sha(rested.bytes), sha(rested.data.lodging.ledgerAfterRest)]);
  assert.deepEqual(booked.data.lodging.wrongRooms.map(({ id, refused }) => [id, refused]),
    [['middle-guest', true], ['east-guest', true]]);
  assert.ok(rested.data.lodging.exactColdEntitlement && rested.data.lodging.repeatRefused);
  assert.equal(optics.roof.cells.length, 921);
  const viewIds = supplemental ? ['front-west-complete', 'rear-east-day', ...rooms.map(room => room.id + '-complete')] :
    ['front-west-facade', 'rear-east-facade-roof', 'staffed-reception', 'courtyard-lantern', ...rooms.map(room => room.id)];
  assert.deepEqual(optics.views.map(view => view.id), viewIds);
  if (supplemental) {
    const first = await load(new URL('original-brassfan-v1260-copperfold-visual-attempt-01.json.gz', folder));
    assert.equal(sha(first.bytes), optics.firstVisualSha256);
    assert.deepEqual([first.data.scope, first.data.release, first.data.fixtureSha256, first.data.receipts],
      [scope, expectedRelease, sha(bytes), expected]);
    assert.ok(first.data.exactPaidLedgerAndRefusalsRetained && first.data.visual.length === 7);
  }
  assert.ok((await stat(visualDirectory)).isDirectory());
}
const report = { scope, release: expectedRelease, fixtureSha256: sha(bytes), stage: 'open disposable scoped original',
  errors: [], walking: {}, ...(fromStock && { stockReportSha256: sha(fromStock.bytes) }),
  ...(optics && { visualPlanSha256: sha(opticInput.bytes), visual: [] }) };
await writeFile(output, JSON.stringify(report) + '\n', { flag: 'wx' });
const save = async () => {
  await writeFile(output + '.new', JSON.stringify(report) + '\n');
  await rename(output + '.new', output);
};
const { chromium } = __prestigeInstalledDependency;
const context = await chromium.launchPersistentContext(profile, {
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, viewport: { width: 932, height: 430 },
  isMobile: true, hasTouch: true, offline: offlineResume,
});
const restored = context.pages(), page = await context.newPage();
await Promise.all(restored.map(existing => existing.close()));
page.setDefaultTimeout(180000);
page.on('pageerror', error => report.errors.push(error.message));
const wait = (callback, argument, timeout = 180000) => page.waitForFunction(callback, argument, { timeout, polling: 100 });
const launch = origin + '?alpha-preview';
const readReceipts = () => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
}, scope);
const ledger = () => page.evaluate(async identity => {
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
}, scope);
async function activate() {
  await wait(({ seed, generator, site }) => {
    const game = window.__mythwroughtTest, world = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    return world?.seed === seed && world.generator === generator && status?.enabled && status.saveLease &&
      document.querySelector('#scene').dataset.mobWriter === 'active' && !navigator.onLine &&
      game.ordinaryVillageAcceptance(site).citizens.length === 2;
  }, scope, 240000);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), expectedRelease);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function standCamera(point) {
  // Gameplay starts at the authenticated public-road endpoint. The visual run
  // uses only the independently verified stances and never interacts with services.
  await page.evaluate(([x, feet, z]) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(0, -1.15);
  }, point);
  return wait(([x, feet, z]) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .04 && pose;
  }, point).then(value => value.jsonValue());
}
async function walk(key, route) {
  const observed = report.walking[key] = [];
  for (let offset = 1; offset < route.length; offset += 16) {
    const segment = await walkStockStopBatch(page, route.slice(offset, offset + 16), -1.15);
    observed.push(...segment.completed);
    if (segment.blocked) report.blocked = { key, ...segment.blocked };
    await save();
    assert.equal(segment.blocked, undefined, JSON.stringify(report.blocked));
  }
  assert.equal(observed.length, route.length - 1);
}
async function waitWorker(occupation, minCycles) {
  const proof = workdays.find(row => row.canonicalId === (occupation === 'innkeeper' ? inn.canonicalId : barn.canonicalId));
  return wait(({ site, occupation, intent, minCycles }) => {
    const game = window.__mythwroughtTest, actor = game.ordinaryVillageWorkday(occupation, site);
    return actor?.actor?.grounded && actor.intent === intent && (actor.completedCycles ?? 0) >= minCycles && actor;
  }, { site: scope.site, occupation, intent: proof.intent, minCycles }).then(value => value.jsonValue());
}
const restButton = page.getByRole('button', { name: 'Rest in rented room', exact: true });
const roomEvidence = room => ({ placementReference: villagePlacementReceiptReference(scope, placementSha256),
  canonicalId: inn.canonicalId, sourceVersion: inn.sourceVersion, room: room.id });
async function observedRoom(room) {
  return page.evaluate(({ bed, variant, rotation }) => {
    const game = window.__mythwroughtTest;
    const placed = game.pack5Block(...bed);
    return { symbolicId: placed?.symbolicId, variant: placed?.variant, rotation: placed?.rotation, expected: [variant, rotation] };
  }, room).then(observed => {
    assert.deepEqual([observed.symbolicId, observed.variant, observed.rotation], ['pack5:082', room.variant, room.rotation]);
    return observed;
  });
}
async function captureOriginalViews(before) {
  assert.equal(sha(before), optics.exactPaidLedgerSha256);
  report.stage = 'capture original Brassfan pictures with exact consumed ledger';
  await save();
  const gameChecks = await page.evaluate(({ roof, manual }) => {
    const game = window.__mythwroughtTest;
    return {
      roof: roof.cells.filter(cell => game.block(...cell) === roof.id).length,
      manual: manual.filter(({ cell, id, asset, orientation }) => {
        const visible = game.manual14Block(...cell);
        return visible?.numericId === id && visible.asset === asset && visible.orientation === orientation;
      }).length,
    };
  }, optics);
  assert.deepEqual(gameChecks, { roof: optics.roof.cells.length, manual: optics.manual.length });
  if (supplemental) {
    await page.locator('#menu').tap();
    await page.locator('#skySetDay').tap();
    await page.locator('#closeHelp').tap();
    await wait(() => {
      const { skyDaylight, skyClockTime } = document.querySelector('#scene').dataset;
      return Number(skyDaylight) > .9 && skyClockTime?.startsWith('12:');
    });
    report.visualSupplement = { firstVisualSha256: optics.firstVisualSha256, stockClockControl: 'Set day' };
  }
  for (const view of optics.views) {
    const pose = await standCamera(view.stance);
    await page.evaluate(aim => window.__mythwroughtTest.aimAtStagedPoint(...aim), view.aim);
    const targets = view.witnesses?.map(({ cell }) => cell) ?? [view.table ?? view.lantern ?? view.bed];
    const resident = await wait(cells => {
      const game = window.__mythwroughtTest;
      if (Number(document.querySelector('#scene').dataset.pendingChunks) !== 0) return false;
      const rows = game.frontierFormationResidency(cells);
      return rows.length && rows.every(({ resident, nearbyResident }) => resident || nearbyResident) && rows;
    }, targets).then(result => result.jsonValue());
    let bed, host;
    if (view.bed) bed = await observedRoom(view);
    if (view.host) {
      host = await waitWorker('innkeeper', 0);
      assert.ok(Math.hypot(...host.actor.position.map((value, axis) => value - view.host[axis])) <= view.hostTolerance);
    }
    const faults = await page.evaluate(() => window.__mythwroughtTest.gpuUploadFaults());
    assert.deepEqual(faults, []);
    const sky = supplemental && await page.locator('#scene').evaluate(scene => ({
      daylight: Number(scene.dataset.skyDaylight), time: scene.dataset.skyClockTime,
    }));
    if (supplemental) assert.ok(sky.daylight > .9);
    const image = await page.screenshot();
    const filename = view.id + '.png';
    await writeFile(join(visualDirectory, filename), image, { flag: 'wx' });
    report.visual.push({ id: view.id, filename, sha256: sha(image), pose, resident, ...(bed && { bed }), ...(host && { host }),
      ...(sky && { sky }) });
    await save();
  }
  assert.equal(await ledger(), before);
  report.exactPaidLedgerAndRefusalsRetained = true;
  report.stage = 'original Brassfan installed views captured for independent review';
}
try {
  if (!offlineResume) {
    const bootstrap = origin + 'brassfan-v120-private-preparation';
    await page.route(bootstrap, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(bootstrap);
    await page.unroute(bootstrap);
    assert.ok(await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }));
    await wait(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, name, expected, placement, paving }));
    await page.evaluate(async () => {
      const { RENDER_PREF } = await import('/src/render-budget.mjs');
      localStorage.setItem(RENDER_PREF, 'battery');
    });
  }
  await context.setOffline(true);
  assert.ok((await page.goto(launch, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await activate();
  const originalReceipts = await readReceipts();
  report.receipts = [originalReceipts.placementSha256, originalReceipts.pavedStageSha256];
  assert.deepEqual(report.receipts, expected);
  const [first, ...otherRooms] = rooms;
  const before = await ledger();
  if (visual) {
    await captureOriginalViews(before);
    assert.deepEqual(await readReceipts(), originalReceipts);
  } else if (!cold) {
    assert.deepEqual(JSON.parse(before).receipts.map(receipt => receipt.request.source), ['civ:placement', 'civ:road']);
    report.initialLedgerSha256 = sha(before);
    report.stage = 'grounded Saltwind trade and original settlement purse';
    await save();
    report.stagedExterior = await standCamera(barnRoute.route[0]);
    await walk('saltwind-counter', barnRoute.route);
    const barnWorker = await waitWorker('barn-worker', 1);
    await page.getByRole('button', { name: 'Trade', exact: true }).tap();
    const merchant = page.getByRole('dialog', { name: 'Trade at Saltwind Threshing Store' });
    await merchant.locator('article').filter({ hasText: 'Buy Threshed Grain' }).getByRole('button', { name: 'Review offer' }).tap();
    await merchant.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
    await merchant.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
    await merchant.getByText('Trade confirmed.', { exact: true }).waitFor();
    await merchant.getByRole('button', { name: 'Close', exact: true }).tap();
    const bought = JSON.parse(await ledger()), state = JSON.parse(bought.state);
    const grain = bought.receipts.find(row => row.request.source === 'civ:commerce:action');
    const restock = bought.receipts.find(row => row.request.source === 'civ:commerce:restock');
    assert.ok(grain && restock);
    const { merchantId, itemId, side, quantity, totalUnits } = JSON.parse(grain.outcome);
    assert.deepEqual([merchantId, itemId, side, quantity, totalUnits], [barn.canonicalId, 'artifice:material:threshed-grain', 'buy', 1, 120]);
    assert.equal(JSON.parse(restock.outcome).merchantId, barn.canonicalId);
    assert.equal(state.inventory.stock[itemId], 1);
    assert.equal(state.merchantAccount.wallet, 880);
    report.stage = 'original Brassfan reception and check-in';
    await save();
    await walk('saltwind-return', barnRoute.route.toReversed());
    await walk('public-road', roadRoute.route);
    await walk('brassfan-counter', deskRoute.route);
    const keeper = await waitWorker('innkeeper', 0);
    await page.getByRole('button', { name: 'Rent a room' }).tap();
    const booking = page.getByRole('dialog', { name: policy.label });
    const guest = booking.getByLabel('Guest room');
    assert.deepEqual(await guest.locator('option').evaluateAll(options => options.map(option => option.value)), rooms.map(room => room.id));
    await guest.selectOption(first.id);
    await booking.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
    await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
    const paidBytes = await ledger(), paid = JSON.parse(paidBytes), paidState = JSON.parse(paid.state);
    const checkIn = paid.receipts.at(-1);
    assert.deepEqual([checkIn.request.source, JSON.parse(checkIn.request.evidence), paidState.lodging.stay.binding,
      paidState.merchantAccount.wallet, paidState.lodging.funds],
      ['civ:lodging:check-in', roomEvidence(first), roomEvidence(first), 760, 120]);
    assert.deepEqual(JSON.parse(checkIn.outcome), { kind: 'lodging-check-in', canonicalId: inn.canonicalId,
      room: first.id, currencyRef: 'adventure:coin', units: 120, stayRevision: checkIn.revision });
    report.lodging = { genuineStockGrain: { grain, restock, barnWorker }, keeper, checkIn, walletBefore: 880, walletAfter: 760,
      ledgerAfterBooking: paidBytes, wrongRooms: [] };
    report.stage = 'walk original wrong rooms without consuming West entitlement';
    await save();
    await walk('front-desk-to-portal', deskRoute.route.slice(portalIndex).toReversed());
    for (const room of otherRooms) {
      await walk('unbooked-' + room.id, room.route);
      const bed = await observedRoom(room);
      assert.equal(await restButton.isVisible(), false);
      assert.equal(await ledger(), paidBytes);
      report.lodging.wrongRooms.push({ id: room.id, refused: true, bed });
      await walk('return-' + room.id, room.route.toReversed());
    }
    report.stage = 'stock Brassfan check-in and wrong-room refusal verified';
  } else {
    assert.equal(before, stocked.lodging.ledgerAfterBooking);
    report.stage = 'cold original entitled guest room';
    report.coldEntitlementSha256 = sha(before);
    await save();
    report.stagedExterior = await standCamera(deskRoute.route[0]);
    await walk('cold-exterior-to-portal', deskRoute.route.slice(0, portalIndex + 1));
    await walk('cold-booked-' + first.id, first.route);
    report.westBed = await observedRoom(first);
    await restButton.tap();
    await wait(() => document.querySelector('#status').textContent === 'You rest in the west guest room.');
    const after = await ledger(), previous = JSON.parse(before), final = JSON.parse(after);
    const rest = final.receipts.at(-1), state = JSON.parse(final.state);
    assert.deepEqual(final.receipts.slice(0, previous.revision), previous.receipts);
    assert.deepEqual([rest.request.source, JSON.parse(rest.request.evidence), state.lodging, state.merchantAccount.wallet],
      ['civ:lodging:rest', roomEvidence(first), { funds: 120, stay: null }, 760]);
    assert.equal(rest.revision, stocked.lodging.checkIn.revision + 1);
    assert.equal(await restButton.isVisible(), false);
    report.lodging = { rest, repeatRefused: true, exactColdEntitlement: true, ledgerAfterRest: after };
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await activate();
    const reopened = await readReceipts();
    for (const key of ['receipt', 'paving', 'placementSha256', 'pavedStageSha256'])
      assert.deepEqual(reopened[key], originalReceipts[key]);
    assert.equal(await ledger(), after);
    report.stage = 'cold Brassfan rest and detached offline receipt equality verified';
  }
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  report.render = { glError, contextLost, offline: !await page.evaluate(() => navigator.onLine) };
  assert.deepEqual(report.render, { glError: 0, contextLost: false, offline: true });
  assert.deepEqual(report.errors, []);
  await save();
  console.log(JSON.stringify({ scope, stage: report.stage, receipts: report.receipts, offline: true }));
} catch (error) {
  report.failure = String(error);
  report.lastPose = await page.evaluate(() => window.__mythwroughtTest?.m5ObservedPose()).catch(() => null);
  throw error;
} finally {
  await save();
  await context.close();
}
