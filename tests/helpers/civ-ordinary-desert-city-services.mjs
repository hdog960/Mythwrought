import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { divinity } from '../../src/age-of-divinity/covenants.mjs';
import { originalStallMerchantId } from '../../src/civilization/market-stall-identity.mjs';
import { originalDesertShopWorkplaces } from '../../src/civilization/original-desert-shop-workplaces.mjs';
import { originalShopWares } from '../../src/civilization/original-shop-wares.mjs';
import { redwashTerms } from '../../src/civilization/redwash-stock-commerce.mjs';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { desertTempleServices } from '../../src/civilization/settlement-temple.mjs';
import { overlandStops, walkStockStopBatch } from './aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './civ-ordinary-service-ledger.mjs';

const studies = {
  civic: ['File the council record', 'clerk', ['staff-municipal-records', 'attend-council'], 'municipal-records', 'adventure:civic:register', 'Council record filed in the Adventure Journal'],
  library: ['Study the library collection', 'librarian', ['tend-catalogue', 'tend-reading-room'], 'library-catalogue', 'adventure:school:study', 'Library study recorded in the Adventure Journal'],
  school: ['Study caravan astronomy', 'teacher', ['teach-in-classroom'], 'saffrongate-school', 'adventure:school:study', 'Astronomy study recorded in the Adventure Journal'],
};
const journal = 'Adventure Journal';

export async function verifyOrdinaryDesertCityServices({ page, identity, draft, arrival, report, save, fixture, prior }) {
  assert.deepEqual(fixture.scope, identity);
  assert.deepEqual(fixture.originalStart, arrival);
  assert.deepEqual(fixture.stages, { placement: report.placementSha256, paving: report.pavingSha256 });
  assert.ok(fixture.terrainAndPack2Exact && draft.verifiedServices.beds >= 32);
  const read = ownerGeneration => readOrdinaryServiceLedger(page, identity, ownerGeneration);
  const check = async () => {
    const snapshot = JSON.parse(await read());
    return { ...snapshot, state: JSON.parse(snapshot.state) };
  };
  const mapId = settlementLandmarkId(identity.site);
  const named = (label, role = 'button') => page.getByRole(role, { name: label, exact: true });
  const wait = (callback, value, timeout = 480000) => page.waitForFunction(callback, value, { timeout, polling: 90 }).then(result => result.jsonValue());
  const notice = message => wait(text => document.querySelector('#status').textContent === text, message);
  const births = new Set(report.live.citizens);
  const carried = prior?.serviceStops ?? [];
  const carriedServices = prior?.services ?? {};
  let matched = 0;
  carried.forEach(({ point: [x, feet, z], reached }, index) => {
    assert.ok(reached.seed === identity.seed && reached.onGround === true && reached.creative === false &&
      Number.isFinite(reached.yaw) && Math.abs(reached.feet - feet) < .045 && Math.hypot(reached.x - x, reached.z - z) < .14,
    `Prior City services contain an unverified stock stop at ${index + 1}`);
  });
  report.services = { ...carriedServices };
  report.serviceStops = [...carried];
  async function walk(leg, reverse = false) {
    assert.ok(leg.forward.ok && leg.reverse.ok);
    assert.equal(createHash('sha256').update(JSON.stringify(leg.route)).digest('hex'), leg.routeSha256);
    const points = overlandStops(reverse ? leg.route.toReversed() : leg.route, []);
    const retained = Math.min(points.length, carried.length - matched);
    assert.deepEqual(carried.slice(matched, matched + retained).map(stop => stop.point), points.slice(0, retained));
    matched += retained;
    for (let offset = retained; offset < points.length; offset += 32) {
      const result = await walkStockStopBatch(page, points.slice(offset, offset + 32), -1.15);
      report.serviceStops.push(...result.completed);
      assert.equal(result.blocked, undefined, JSON.stringify(result.blocked));
      await save();
    }
  }
  async function verifyStudy(service, employee, resume) {
    const [, , , classroom, source] = studies[service];
    const generation = 'civ-study:' + settlementLandmarkId(identity.site, classroom);
    const raw = await read(generation);
    const saved = raw && JSON.parse(raw);
    if (resume && JSON.parse(saved?.state ?? '{}').run?.status !== 'completed') return null;
    assert.deepEqual(saved.receipts.map(row => row.request.source), ['adventure:quest:accept', source, 'adventure:quest:complete']);
    const state = JSON.parse(saved.state);
    assert.equal(state.run.status, 'completed');
    assert.equal(state.placement, report.placementSha256);
    if (service === 'library') {
      const catalogue = settlementLandmarkId(identity.site, classroom);
      const readingRoom = settlementLandmarkId(identity.site, 'library-reading-room');
      assert.equal(saved.receipts[1].request.attemptId, readingRoom);
      assert.deepEqual(saved.receipts.map(row => JSON.parse(row.request.evidence).id), [catalogue, readingRoom, catalogue]);
    }
    return { worker: employee, generation, receipts: saved.receipts };
  }
  async function worker(occupation, intent, cycles = 0) {
    const row = await wait(({ occupation, intent, cycles, site }) => {
      const value = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
      return value?.actor?.grounded && value.intent === intent && (value.completedCycles ?? 0) >= cycles && value;
    }, { occupation, intent, cycles, site: identity.site });
    assert.ok(births.has(row.id));
    return row;
  }
  async function verifyMap() {
    await page.locator('#miniMapButton').tap();
    const landmarks = page.locator('#navLandmarkList');
    const option = landmarks.locator(`option[value="${mapId}"]`);
    await option.waitFor({ state: 'attached' });
    assert.equal(await option.textContent(), report.live.name);
    await landmarks.selectOption(mapId);
    await wait(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), report.live.name);
    await page.locator('#closeExploration').tap();
  }
  async function buy(merchantId, label, itemId, product, employee) {
    const prior = await check();
    await named('Trade').tap();
    const panel = named('Trade at ' + label, 'dialog');
    await panel.locator('article').filter({ hasText: 'Buy ' + product }).getByRole('button', { name: 'Review offer', exact: true }).tap();
    await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
    await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Close', exact: true }).tap();
    const current = await check();
    const [action, ...extra] = current.receipts.filter(row => row.revision > prior.revision && row.request.source === 'civ:commerce:action');
    assert.ok(action && !extra.length);
    const { merchantId: actual, itemId: item, side, quantity, totalUnits } = JSON.parse(action.outcome);
    assert.deepEqual([actual, item, side, quantity, totalUnits], [merchantId, itemId, 'buy', 1, 120]);
    const supply = current.receipts.findLast(row => row.request.source === 'civ:commerce:restock' && JSON.parse(row.outcome).merchantId === merchantId);
    const delivery = JSON.parse(supply.outcome);
    assert.ok(delivery.itemId === itemId && delivery.quantity > 0 && delivery.cycle <= employee.completedCycles);
    const priorWallet = prior.state.merchantAccount?.wallet ?? redwashTerms.playerFunds;
    assert.equal(current.state.merchantAccount.wallet, priorWallet - totalUnits);
    return { worker: employee, action, supply, wallet: current.state.merchantAccount.wallet };
  }

  report.stage = 'discover the ordinary City from its original road';
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const [entry, ...visits] = fixture.visits;
  assert.equal(entry.service, 'map-discovery');
  if (prior?.mapDiscovery) assert.deepEqual(prior.mapDiscovery, { id: mapId, label: report.live.name });
  await walk(entry);
  if (!prior?.mapDiscovery) await wait(id => document.querySelector('#scene').dataset.ordinaryVillageDiscovered === id, mapId);
  await verifyMap();
  report.mapDiscovery = { id: mapId, label: report.live.name };
  const generations = new Set();
  for (const visit of visits) {
    const { service, canonicalId, sourceVersion, road, lane, inside, followup } = visit;
    const original = draft.plots.find(plot => plot.canonicalId === canonicalId);
    assert.equal(original?.sourceVersion, sourceVersion);
    report.stage = 'stock walk and service at ' + canonicalId;
    const path = [road, lane, inside];
    const enteredAt = matched;
    for (const leg of path) await walk(leg);
    const previous = carriedServices[service];
    if (previous) {
      assert.equal(matched - enteredAt, path.reduce((n, leg) => n + overlandStops(leg.route, []).length, 0));
      if (followup) {
        const followupSize = overlandStops(followup.route, []).length + overlandStops(followup.route.toReversed(), []).length;
        assert.ok(carried.length - matched >= followupSize);
        await walk(followup);
        await walk(followup, true);
      }
      if (previous.generation) {
        const stored = JSON.parse(await read(previous.generation));
        assert.deepEqual(stored.receipts, previous.receipts);
        generations.add(previous.generation);
      } else if (previous.action) {
        const stored = await check();
        for (const receipt of [previous.action, previous.supply])
          assert.deepEqual(stored.receipts.find(row => row.revision === receipt.revision), receipt);
      } else {
        assert.equal(service, 'saffron-court-bathhouse');
      }
    } else if (service === 'cinnabar-produce-counter') {
      const id = originalStallMerchantId(canonicalId, sourceVersion, 'produce');
      report.services[service] = await buy(id, 'Cinnabar Produce Counter', 'artifice:material:threshed-grain', 'Threshed Grain',
        await worker('market-vendor', 'staff-produce-counter', 1));
    } else if (service === 'forge') {
      const venue = await page.evaluate(async canonicalId => {
        const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
        const entry = (await openOrdinaryDesertProduction()).catalog.get(canonicalId);
        return entry && { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, name: entry.name };
      }, canonicalId);
      assert.deepEqual([venue?.canonicalId, venue?.sourceVersion], [canonicalId, sourceVersion]);
      const label = venue.name ?? 'Desert Blacksmith';
      report.services[service] = await buy(canonicalId, label, 'artifice:material:flint-flake', 'Flint Flake',
        await worker('blacksmith', 'work-at-anvil', 1));
    } else if (studies[service]) {
      const [name, occupation, intents, , , recorded] = studies[service];
      const forwardStops = overlandStops(followup.route, []).length;
      const returnStops = overlandStops(followup.route.toReversed(), []).length;
      const recovered = service === 'library' && carried.length === matched + forwardStops + returnStops ?
        await verifyStudy(service, null, true) : null;
      if (recovered) {
        await walk(followup);
        await walk(followup, true);
        const employee = await worker(occupation, intents[0]);
        report.services[service] = { ...recovered, worker: employee };
        report.serviceResume.recoveredLibrary = true;
        generations.add(recovered.generation);
        for (const leg of path.toReversed()) await walk(leg, true);
        continue;
      }
      const begin = named(name);
      const employee = await worker(occupation, intents[0]);
      await begin.tap({ timeout: 480000 });
      await notice(name + ' started');
      await walk(followup);
      if (intents[1]) await worker(occupation, intents[1]);
      await notice(recorded);
      await walk(followup, true);
      await worker(occupation, intents[0]);
      await named(journal).tap();
      await named('Complete ' + name).tap();
      const completion = await wait(name => {
        const dialog = document.querySelector('dialog.adventure-fixture-dialog[open]:not(.stock-commerce-dialog)');
        if (!dialog) return false;
        if (Array.from(dialog.querySelectorAll('[role=status]')).some(row => row.textContent === name + ' could not be completed.'))
          return 'refused';
        return !Array.from(dialog.querySelectorAll('button')).some(button => button.textContent === 'Complete ' + name) && 'completed';
      }, name, 30000);
      assert.equal(completion, 'completed');
      await named('Close').tap();
      const study = await verifyStudy(service, employee);
      report.services[service] = study;
      generations.add(study.generation);
    } else if (service === 'temple') {
      const { temple, landmark } = desertTempleServices.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
      const name = divinity.religions.find(row => row.id === temple.covenant).name;
      await named('Read inscription').tap();
      await notice('Discovered ' + name);
      await named('Join ' + name).tap();
      await notice('Joined ' + name);
      const generation = 'divinity-v1';
      const saved = JSON.parse(await read(generation)), state = JSON.parse(saved.state);
      assert.deepEqual(state[temple.discoveryKey], { known: true, revision: 1 });
      assert.equal(state.divinity.core.active, temple.covenant);
      assert.ok(saved.receipts.some(row => row.request.source === 'divinity-discovery' && row.claim === temple.claim));
      report.services[service] = { canonicalId, sourceVersion, covenant: temple.covenant, generation, receipts: saved.receipts,
        landmark: settlementLandmarkId(identity.site, landmark.id) };
      generations.add(generation);
    } else if (service === 'saffron-court-bathhouse') {
      const attendant = await worker('bath-attendant', 'attend-warm-room');
      await named('Use the warm room').tap();
      await notice('You use the staffed warm room at Saffron Court Bathhouse.');
      report.services[service] = { worker: attendant, landmark: settlementLandmarkId(identity.site, service) };
    } else {
      const shop = originalDesertShopWorkplaces.find(row => row.key === service && row.canonicalId === canonicalId);
      const ware = originalShopWares.find(row => row.canonicalId === canonicalId);
      assert.ok(shop && ware, 'Missing stock journey for ' + service);
      report.services[service] = await buy(canonicalId, shop.building, ware.item.id, ware.item.name,
        await worker(shop.occupation, shop.intents.rest[shop.publicShift], 1));
    }
    for (const leg of path.toReversed()) await walk(leg, true);
  }
  assert.equal(matched, carried.length);

  report.stage = 'cold offline recovery of the original City';
  await save();
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const exact = await Promise.all([undefined, ...generations].map(read));
  assert.ok(exact.every(row => typeof row === 'string'));
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  const cold = await wait(({ site, citizens }) => {
    const city = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
    return city?.phase === 'reopened' && city.citizens.length === citizens.length && citizens.every(id => city.citizens.includes(id)) && city;
  }, { site: identity.site, citizens: [...births] });
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(await Promise.all([undefined, ...generations].map(read)), exact);
  const { placementSha256, pavedStageSha256, plots } = await readOrdinaryPlacementReceipts(page, identity);
  assert.deepEqual([placementSha256, pavedStageSha256], [fixture.stages.placement, fixture.stages.paving]);
  assert.equal(plots.length, draft.plots.length);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await verifyMap();
  assert.deepEqual(report.errors, []);
  report.cold = { residents: cold.citizens, exactPlacement: true, exactPaving: true, exactLedgers: true, exactMap: true, offline: true, plots };
  report.stage = 'stock ordinary Desert City services and offline recovery verified';
}
