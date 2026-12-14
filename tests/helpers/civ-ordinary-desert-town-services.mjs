import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { overlandStops, walkStockStopBatch } from './aetherwilds-stock-walk.mjs';

async function readLedger(page, identity) {
  return page.evaluate(async identity => {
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
}

export async function verifyOrdinaryDesertTownServices({ page, identity, report, save, residentIds, fixture, resume = false }) {
  const { visits, guestRooms, guest, stages } = fixture;
  assert.deepEqual(fixture.scope, identity);
  assert.deepEqual(stages, { placement: report.placementSha256, paving: report.pavingSha256 });
  assert.equal(fixture.terrainAndPack2Exact, true);
  const byService = new Map(visits.map(visit => [visit.service, visit]));
  const wait = (callback, argument, timeout = 180000) => page.waitForFunction(callback, argument, { timeout, polling: 90 });
  const ledger = async () => {
    const committed = JSON.parse(await readLedger(page, identity));
    return { ...committed, state: JSON.parse(committed.state) };
  };
  const mapId = settlementLandmarkId(identity.site);
  async function verifyMap() {
    await page.locator('#miniMapButton').tap();
    const landmarks = page.locator('#navLandmarkList');
    const option = landmarks.locator('option[value="' + mapId + '"]');
    await option.waitFor({ state: 'attached' });
    assert.equal(await option.textContent(), report.live.name);
    await landmarks.selectOption(mapId);
    await wait(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), report.live.name);
    await page.locator('#closeExploration').tap();
  }
  async function walk(leg, reverse = false) {
    assert.ok(leg.forward.ok && leg.reverse.ok);
    assert.equal(createHash('sha256').update(JSON.stringify(leg.route)).digest('hex'), leg.routeSha256);
    const points = overlandStops(reverse ? leg.route.toReversed() : leg.route, []);
    for (let offset = 0; offset < points.length; offset += 32) {
      const { completed, blocked } = await walkStockStopBatch(page, points.slice(offset, offset + 32), -1.15);
      report.serviceStops.push(...completed);
      assert.equal(blocked, undefined, JSON.stringify(blocked));
      await save();
    }
  }
  const legs = visit => visit.route ? [visit] : [visit.road, visit.lane, visit.inside];
  async function workplace(occupation, intent, minimumCycles) {
    return wait(({ site, occupation, intent, minimumCycles }) => {
      const record = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
      return record?.intent === intent && record.actor?.grounded &&
        (record.completedCycles ?? 0) >= minimumCycles && record;
    }, { site: identity.site, occupation, intent, minimumCycles }, 720000).then(result => result.jsonValue());
  }
  async function trade(label, action, product, coins) {
    const before = await ledger();
    await page.getByRole('button', { name: 'Trade', exact: true }).tap();
    const panel = page.getByRole('dialog', { name: 'Trade at ' + label });
    await panel.locator('article').filter({ hasText: action + ' ' + product })
      .getByRole('button', { name: 'Review offer', exact: true }).tap();
    await panel.getByText(coins + ' coins — confirm to trade.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
    await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Close', exact: true }).tap();
    const after = await ledger();
    const actions = after.receipts.filter(receipt => receipt.revision > before.revision &&
      receipt.request.source === 'civ:commerce:action');
    assert.equal(actions.length, 1);
    const result = JSON.parse(actions[0].outcome);
    assert.deepEqual([result.side, result.quantity, result.totalUnits], [action.toLowerCase(), 1, coins]);
    return { ...after, action: actions[0] };
  }

  report.serviceStops = [];
  report.services = {};
  report.stage = 'discover the ordinary Town on its installed road';
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await walk(byService.get('map-discovery'));
  await wait(id => document.querySelector('#scene').dataset.ordinaryVillageDiscovered === id, mapId);
  await verifyMap();
  report.mapDiscovery = { id: mapId, label: report.live.name };

  const merchants = [
    ['redwash', 'merchant', 'staff-counter', 'Redwash', 'Dry Twig', 'dry-twig', 0],
    ['cinnabar-produce-counter', 'market-vendor', 'staff-produce-counter', 'Cinnabar Produce Counter', 'Threshed Grain', 'threshed-grain', 1],
    ['desert-lumberyard', 'lumber-worker', 'sort-sawn-stock', 'Desert Lumberyard', 'Splitwood Slat', 'splitwood-slat', 1],
  ];
  let wallet = 1000;
  for (const [service, occupation, intent, label, product, item, cycles] of merchants) {
    report.stage = 'walk to the original ' + label + ' service';
    const path = legs(byService.get(service));
    for (const leg of path) await walk(leg);
    const worker = await workplace(occupation, intent, cycles);
    const itemId = 'artifice:material:' + item;
    let bought;
    if (resume && service === 'redwash') {
      const committed = await ledger();
      const actions = committed.receipts.filter(receipt => receipt.request.source === 'civ:commerce:action');
      assert.ok(actions.length <= 1);
      if (actions.length === 1) {
        const purchase = JSON.parse(actions[0].outcome);
        assert.deepEqual([purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits],
          ['r2:butcher:desert:small:01', itemId, 'buy', 1, 120]);
        bought = { ...committed, action: actions[0] };
        report.serviceResume.priorPurchaseRevision = actions[0].revision;
      }
    }
    bought ??= await trade(label, 'Buy', product, 120);
    wallet -= 120;
    assert.equal(bought.state.inventory.stock[itemId], 1);
    assert.equal(bought.state.merchantAccount.wallet, wallet);
    const { action } = bought;
    const outcome = JSON.parse(action.outcome);
    const supply = bought.receipts.find(receipt => receipt.request.source === 'civ:commerce:restock' &&
      JSON.parse(receipt.outcome).merchantId === outcome.merchantId);
    if (cycles) assert.ok(supply, `${label} requires a completed original delivery`);
    report.services[service] = { worker, action, supply, wallet };
    if (!cycles) {
      const sold = await trade(label, 'Sell', product, 80);
      wallet += 80;
      assert.equal(sold.state.inventory.stock[itemId], undefined);
      assert.equal(sold.state.merchantAccount.wallet, wallet);
      report.services[service].sale = sold.action;
    }
    for (const leg of path.toReversed()) await walk(leg, true);
  }

  report.stage = 'rent and use the original Siltarch guest room';
  for (const leg of legs(byService.get('siltarch-lantern-court'))) await walk(leg);
  const innkeeper = await workplace('innkeeper', 'staff-guest-reception', 0);
  await page.getByRole('button', { name: 'Rent a room', exact: true }).tap();
  const offer = page.getByRole('dialog', { name: 'Siltarch Lantern Court Inn' });
  assert.deepEqual(await offer.locator('option').evaluateAll(options => options.map(option => option.value)), guestRooms.map(room => room.id));
  await offer.getByLabel('Guest room').selectOption(guest.room.id);
  await offer.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const paid = await ledger();
  wallet -= 120;
  assert.equal(paid.state.merchantAccount.wallet, wallet);
  assert.equal(paid.state.lodging.stay.binding.room, guest.room.id);
  assert.equal(paid.receipts.at(-1).request.source, 'civ:lodging:check-in');
  await walk(guest.inside);
  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await rest.tap();
  await wait(label => document.querySelector('#status').textContent === `You rest in the ${label}.`, guest.room.label.toLowerCase());
  const rested = await ledger();
  assert.equal(rested.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.deepEqual(rested.state.lodging, { funds: 120, stay: null });
  assert.equal(rested.state.merchantAccount.wallet, wallet);
  assert.equal(await rest.isVisible(), false);
  report.services.lodging = { innkeeper, room: guest.room.id, checkIn: paid.receipts.at(-1), rest: rested.receipts.at(-1), wallet };

  report.stage = 'recover original Town commerce, lodging, map and residents offline';
  await save();
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const exactLedger = await readLedger(page, identity);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  const live = await wait(({ site, residentIds }) => {
    const town = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
    return town?.phase === 'reopened' && residentIds.every(id => town.citizens.includes(id)) && town;
  }, { site: identity.site, residentIds }).then(result => result.jsonValue());
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await readLedger(page, identity), exactLedger);
  const recovery = await page.evaluate(async identity => {
    const [{ inspectCombinedVillagePlacement }, { readVillageCohortPlacements }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
    ]);
    const { receipt, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
      indexedDB, identity, isCurrent: () => true, includePaving: true,
    });
    return { placementSha256, pavedStageSha256, plots: readVillageCohortPlacements(receipt.request.evidence, receipt.outcome) };
  }, identity);
  assert.deepEqual([recovery.placementSha256, recovery.pavedStageSha256], [stages.placement, stages.paving]);
  assert.ok(recovery.plots?.length >= 12);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await verifyMap();
  assert.deepEqual(report.errors, []);
  report.cold = { residents: live.citizens, exactPlacement: true, exactPaving: true, exactLedger: true, exactMap: true,
    offline: true, plots: recovery.plots };
  report.stage = 'stock ordinary Desert Town services and offline recovery verified';
}
