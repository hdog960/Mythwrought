import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cinnabarProduceStall, originalStallMerchantId } from '../../src/civilization/market-stall-identity.mjs';
import { originalDesertShopWorkplaces } from '../../src/civilization/original-desert-shop-workplaces.mjs';
import { originalShopWares } from '../../src/civilization/original-shop-wares.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { desertTempleServices } from '../../src/civilization/settlement-temple.mjs';
import { overlandStops } from '../../tests/helpers/aetherwilds-stock-walk.mjs';

const categoryOf = plot => plot.canonicalId.split(':')[1];
const digestRoute = route => createHash('sha256').update(JSON.stringify(route)).digest('hex');
const poseOf = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];

export async function verifyDesertCity(row, installed, entry, evidence) {
  const { site, seed, generator, plots, verifiedHomes, verifiedServices, placementSha256, pavingSha256 } = row;
  const scope = { seed, generator, site: site.id };
  assert.equal(site.biome + '/' + site.classification, 'desert/city');
  assert.equal(installed.stage, 'stock ordinary Desert City services and offline recovery verified');
  assert.deepEqual(installed.scope, scope);
  const categories = plots.map(categoryOf);
  assert.deepEqual(representedSettlementFunctions('city', categories), ['housing', 'market', 'industry', 'civic', 'education', 'religion']);
  const businesses = categories.filter(category => category !== 'house');
  assert.equal(new Set(businesses).size, businesses.length);
  assert.deepEqual(verifiedServices, { ok: true, beds: verifiedHomes.length, minimumResidents: 32, missing: [] });
  assert.ok(verifiedHomes.length >= 32 && verifiedHomes.every(home => home.positions > 1));
  assert.equal(new Set(verifiedHomes.map(home => home.id)).size, verifiedHomes.length);

  const { spawn, live, cold, services, groundStops, serviceStops } = installed;
  const [creation, approach, routes] = await Promise.all([entry.creation, entry.approach, entry.serviceRoutes].map(evidence));
  const natural = creation.stage === 'stock random Survival world created offline';
  assert.ok(natural || creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
  assert.equal(installed.naturalDraw, natural);
  assert.equal(creation.release, installed.release);
  assert.deepEqual(creation.errors, []);
  assert.deepEqual([creation.created.seed, creation.created.generator], [seed, generator]);
  assert.ok(creation.created.status.enabled && creation.created.status.saveLease && creation.created.offline);
  assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
  assert.ok(spawn.onGround && !spawn.creative && spawn.seed === seed);
  assert.ok(Math.hypot(...['x', 'feet', 'z'].map(axis => spawn[axis] - creation.created.spawn[axis])) < .1);
  assert.deepEqual([approach.seed, approach.generator, approach.approach.site], [seed, generator, site.id]);
  assert.ok(approach.terrainAndPack2Exact && approach.forward.ok && approach.reverse.ok);
  assert.equal(digestRoute(approach.route), approach.routeSha256);
  const normalStops = overlandStops(approach.route, []), compact = approach.stockWalk;
  if (compact) {
    assert.ok(compact.forward.ok && compact.reverse.ok);
    assert.equal(digestRoute(compact.stops), compact.sha256);
    assert.deepEqual([compact.stops[0], compact.stops.at(-1)], [approach.route[0], approach.route.at(-1)]);
  }
  const expectedGround = compact && compact.stops.length - 1 < normalStops.length ?
    compact.stops.slice(1).map(([x, feet, z]) => [x + .5, feet, z + .5]) : normalStops;
  assert.deepEqual(groundStops.map(stop => stop.point), expectedGround);

  assert.deepEqual(live.site, scope);
  const citizens = new Set(live.citizens);
  assert.equal(citizens.size, live.citizens.length);
  assert.ok(verifiedHomes.every(home => citizens.has(home.id)));
  assert.deepEqual(cold.residents.toSorted(), live.citizens.toSorted());
  assert.deepEqual(cold.plots.map(poseOf), plots.map(poseOf));
  assert.ok(cold.exactPlacement && cold.exactPaving && cold.exactLedgers && cold.exactMap && cold.offline);
  assert.deepEqual([installed.placementSha256, installed.pavingSha256], [placementSha256, pavingSha256]);
  assert.deepEqual(installed.mapDiscovery, { id: settlementLandmarkId(site.id), label: live.name });

  const stops = (leg, reverse = false) => {
    assert.ok(leg.forward.ok && leg.reverse.ok);
    assert.equal(digestRoute(leg.route), leg.routeSha256);
    return overlandStops(reverse ? leg.route.toReversed() : leg.route, []);
  };
  assert.deepEqual(routes.scope, scope);
  assert.deepEqual(routes.stages, { placement: placementSha256, paving: pavingSha256 });
  assert.deepEqual(routes.originalStart, approach.route.at(-1));
  assert.ok(routes.terrainAndPack2Exact);
  const [discovery, ...visits] = routes.visits;
  assert.equal(discovery.service, 'map-discovery');
  const expectedStops = stops(discovery);
  const structures = new Map(plots.filter(plot => categoryOf(plot) !== 'house').map(plot => [plot.canonicalId, plot.sourceVersion]));
  const checkWorker = (worker, intent) => assert.ok(citizens.has(worker.id) && worker.actor.grounded && worker.intent === intent);
  let wallet = 1000;
  let lastSale = 0;
  for (const { service, canonicalId, sourceVersion, road, lane, inside, followup } of visits) {
    assert.equal(structures.get(canonicalId), sourceVersion);
    structures.delete(canonicalId);
    const session = services[service];
    for (const leg of [road, lane, inside]) expectedStops.push(...stops(leg));
    const merchant = service === 'cinnabar-produce-counter' ? {
      id: originalStallMerchantId(canonicalId, sourceVersion, cinnabarProduceStall.name),
      item: 'artifice:material:threshed-grain', intent: 'staff-produce-counter',
    } : service === 'forge' ? { id: canonicalId, item: 'artifice:material:flint-flake', intent: 'work-at-anvil' } : null;
    const shop = originalDesertShopWorkplaces.find(contract => contract.key === service && contract.canonicalId === canonicalId &&
      contract.sourceVersion === sourceVersion);
    if (merchant || shop) {
      const { id, item, intent } = merchant ?? { id: canonicalId, item: originalShopWares.find(ware => ware.canonicalId === canonicalId).item.id,
        intent: shop.intents.rest[shop.publicShift] };
      assert.ok(id);
      checkWorker(session.worker, intent);
      assert.equal(session.action.request.source, 'civ:commerce:action');
      assert.equal(session.supply.request.source, 'civ:commerce:restock');
      const purchase = JSON.parse(session.action.outcome), supply = JSON.parse(session.supply.outcome);
      assert.deepEqual([purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits], [id, item, 'buy', 1, 120]);
      assert.deepEqual([supply.merchantId, supply.itemId], [id, item]);
      assert.ok(supply.quantity > 0 && supply.cycle > 0 && supply.cycle <= session.worker.completedCycles);
      assert.ok(session.supply.revision < session.action.revision && lastSale < session.action.revision);
      lastSale = session.action.revision;
      wallet -= purchase.totalUnits;
      assert.equal(session.wallet, wallet);
    } else if (service === 'temple') {
      const { temple, landmark } = desertTempleServices.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
      assert.deepEqual([session.canonicalId, session.sourceVersion, session.covenant, session.generation, session.landmark],
        [canonicalId, sourceVersion, temple.covenant, 'divinity-v1', settlementLandmarkId(site.id, landmark.id)]);
      const discovery = session.receipts.find(receipt => receipt.request.source === 'divinity-discovery' && receipt.claim === temple.claim);
      assert.equal(JSON.parse(discovery.outcome).covenant, temple.covenant);
      assert.ok(session.receipts.some(receipt => receipt.request.source === 'divinity' && receipt.revision > discovery.revision &&
        JSON.parse(receipt.request.evidence).kind === 'join'));
    } else if (service === 'saffron-court-bathhouse') {
      checkWorker(session.worker, 'attend-warm-room');
      assert.equal(session.landmark, settlementLandmarkId(site.id, service));
    } else {
      const study = {
        civic: ['staff-municipal-records', 'municipal-records', 'adventure:civic:register'],
        library: ['tend-catalogue', 'library-catalogue', 'adventure:school:study'],
        school: ['teach-in-classroom', 'saffrongate-school', 'adventure:school:study'],
      }[service];
      assert.ok(study && followup);
      const [intent, classroom, source] = study;
      checkWorker(session.worker, intent);
      assert.equal(session.generation, 'civ-study:' + settlementLandmarkId(site.id, classroom));
      assert.deepEqual(session.receipts.map(receipt => receipt.request.source), ['adventure:quest:accept', source, 'adventure:quest:complete']);
      assert.ok(session.receipts.every((receipt, index) => receipt.revision === index + 1));
      if (service === 'library') {
        const publicCatalogue = settlementLandmarkId(site.id, classroom);
        const readingRoom = settlementLandmarkId(site.id, 'library-reading-room');
        assert.equal(session.receipts[1].request.attemptId, readingRoom);
        assert.deepEqual(session.receipts.map(receipt => JSON.parse(receipt.request.evidence).id),
          [publicCatalogue, readingRoom, publicCatalogue]);
      }
      expectedStops.push(...stops(followup), ...stops(followup, true));
    }
    for (const leg of [inside, lane, road]) expectedStops.push(...stops(leg, true));
  }
  assert.equal(structures.size, 0);
  assert.deepEqual(Object.keys(services).toSorted(), visits.map(visit => visit.service).toSorted());
  assert.deepEqual(serviceStops.map(stop => stop.point), expectedStops);
  if (installed.serviceResume) {
    const { priorExplorationSha256, priorServiceStops, reached } = installed.serviceResume;
    assert.match(priorExplorationSha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(priorServiceStops) && priorServiceStops > 0 && priorServiceStops <= serviceStops.length);
    const previous = serviceStops[priorServiceStops - 1].reached;
    assert.ok(reached.seed === seed && reached.onGround && !reached.creative);
    assert.ok(Math.abs(reached.feet - previous.feet) < .045 && Math.hypot(reached.x - previous.x, reached.z - previous.z) < .125);
  }
  return { name: live.name, citizens: citizens.size, journeys: [groundStops, serviceStops] };
}
