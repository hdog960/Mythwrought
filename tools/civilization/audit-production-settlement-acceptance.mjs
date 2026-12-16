import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { originalForestBathhouses } from '../../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalGrainBarns } from '../../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { cinnabarProduceStall, originalStallMerchantId } from '../../src/civilization/market-stall-identity.mjs';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { originalSettlementBuildingCount, representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { chunkCoord } from '../../src/voxel.mjs';
import { verifyDesertCity } from './audit-production-desert-city.mjs';
import { overlandStops } from '../../tests/helpers/aetherwilds-stock-walk.mjs';

async function readEvidenceBytes(input, { file, sha256, date }) {
  assert.equal(file, basename(file));
  assert.ok(date === undefined || /^\d{4}-\d{2}-\d{2}$/.test(date));
  const folder = date ? resolve(dirname(input), '..', date) : dirname(input);
  const bytes = await readFile(resolve(folder, file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file);
  return file.endsWith('.gz') ? gunzipSync(bytes) : bytes;
}

function verifyDesertVillageServices(row, installed, localService) {
  assert.equal(row.site.biome, 'desert');
  assert.equal(row.site.classification, 'village');
  assert.ok(row.plots.length >= 6 && row.plots.length <= 8);
  const categories = row.plots.map(plot => plot.canonicalId.split(':')[1]);
  assert.ok(categories.includes('farm-barn') && categories.includes('butcher') && categories.includes(localService));
  assert.deepEqual(representedSettlementFunctions('village', categories), ['housing', 'agriculture', 'rural-production', 'local-service']);
  const businesses = categories.filter(category => category !== 'house');
  assert.equal(new Set(businesses).size, businesses.length);
  assert.ok(row.verifiedHomes.length >= 8 && row.verifiedHomes.length <= 16);
  assert.ok(row.verifiedHomes.every(home => home.positions > 1));
  assert.ok(installed.workdayWaits.merchant.ready && installed.workdayWaits['barn-worker'].ready);
  assert.ok(installed.merchant.bought.wallet < installed.merchant.sold.wallet);
  assert.equal(installed.barn.grain.merchantId, row.plots.find(plot => plot.canonicalId.split(':')[1] === 'farm-barn').canonicalId);
  assert.ok(installed.barn.grain.cycle > 0 && installed.barn.grain.quantity > 0);
  assert.equal(installed.barn.account.wallet, installed.merchant.sold.wallet - 120);
  assert.equal(installed.barn.inventory.stock['artifice:material:threshed-grain'], 1);
  return ['groundStops', 'streetStops', 'merchantStops', 'barnStops'];
}

function verifyDesertVillage(row, installed) {
  const journeys = verifyDesertVillageServices(row, installed, 'bathhouse');
  assert.ok(installed.workdayWaits['bath-attendant'].ready);
  assert.equal(installed.bath.attendant.intent, 'attend-warm-room');
  assert.equal(installed.bath.attendant.actor.grounded, true);
  assert.ok(installed.bath.label && installed.bath.bathMapId);
  return [...journeys, 'bathStops'];
}

function verifyDesertLodgingVillage(row, installed) {
  const journeys = verifyDesertVillageServices(row, installed, 'inn');
  const original = row.plots.find(plot => plot.canonicalId.split(':')[1] === 'inn');
  const { lodging } = installed;
  assert.deepEqual([lodging.canonicalId, lodging.sourceVersion], [original.canonicalId, original.sourceVersion]);
  assert.ok(lodging.innkeeper.actor.grounded && installed.workdayWaits.innkeeper.ready && lodging.repeatRefused);
  assert.equal(lodging.innkeeper.intent, 'staff-guest-reception');
  assert.equal(lodging.offeredRooms, 3);
  assert.equal(lodging.spent, 120);
  assert.equal(lodging.wallet, installed.barn.account.wallet - lodging.spent);
  assert.equal(lodging.checkIn.request.source, 'civ:lodging:check-in');
  assert.equal(lodging.rest.request.source, 'civ:lodging:rest');
  assert.equal(lodging.rest.revision, lodging.checkIn.revision + 1);
  return [...journeys, 'lodgingStops', 'guestStops'];
}

async function verifySnowVillage(row, installed) {
  assert.equal(row.site.biome, 'snow');
  assert.equal(row.site.classification, 'village');
  assert.ok(row.plots.length >= 6 && row.plots.length <= 8);
  const categories = row.plots.map(plot => plot.canonicalId.split(':')[1]);
  assert.deepEqual(representedSettlementFunctions('village', categories), ['housing', 'agriculture', 'rural-production', 'local-service']);
  assert.ok(row.verifiedHomes.length >= 8 && row.verifiedHomes.length <= 16);
  assert.ok(row.verifiedHomes.every(home => home.positions > 1));
  const originalBarn = row.plots.find(plot => plot.canonicalId === 'r1:farm-barn:snow:small:001');
  assert.ok(originalBarn);
  assert.equal(installed.barn.grain.merchantId, originalBarn.canonicalId);
  assert.ok(installed.barn.grain.cycle > 0 && installed.barn.grain.quantity > 0);
  assert.equal(installed.barn.worker.intent, 'attend-sled-receiving');
  assert.equal(installed.barn.worker.actor.grounded, true);
  assert.equal(installed.barn.account.wallet, 880);
  assert.equal(installed.barn.inventory.stock['artifice:material:threshed-grain'], 1);
  assert.ok(row.plots.some(plot => plot.canonicalId === 'r1:bathhouse:snow:small:001'));
  assert.equal(installed.bath.attendant.intent, 'attend-warm-room');
  assert.equal(installed.bath.attendant.actor.grounded, true);
  assert.equal(installed.bath.label, 'Hearthfrost Winter Baths');
  assert.equal(installed.bath.bathMapId, settlementLandmarkId(row.site.id, 'hearthfrost-winter-baths'));
  const stable = row.plots.find(plot => plot.canonicalId === 'r1:stable:snow:small:004');
  assert.ok(stable);
  const structure = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
  assert.deepEqual(structure(stable), structure(installed.shelter));
  const representative = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v758-snow-resident-shelter-stock.json', import.meta.url));
  assert.equal(createHash('sha256').update(representative).digest('hex'), 'bf8b6ba81d8aa395b946f27adb0c2a10f82747f3ddbdc0e0f21875a4abbf7081');
  const { shelter } = JSON.parse(representative);
  assert.deepEqual([stable.canonicalId, stable.sourceVersion, stable.turns],
    [shelter.stable.canonicalId, shelter.stable.sourceVersion, shelter.stable.turns]);
  assert.ok(shelter.exactOfflineOwnership && shelter.untamedRefused && shelter.cow.entityId === shelter.recoveredId);
  return ['groundStops', 'barnStops', 'bathStops', 'stableStops'];
}

async function verifyRegionalVillage(row, installed, entry, evidence) {
  assert.ok(['temperate', 'mountain', 'enchanted-forest'].includes(row.site.biome));
  assert.equal(row.site.classification, 'village');
  assert.ok(row.plots.length >= 6 && row.plots.length <= 8);
  const categories = row.plots.map(plot => plot.canonicalId.split(':')[1]);
  assert.deepEqual(representedSettlementFunctions('village', categories), ['housing', 'agriculture', 'rural-production', 'local-service']);
  const businesses = categories.filter(category => category !== 'house');
  assert.equal(new Set(businesses).size, businesses.length);
  assert.ok(row.verifiedHomes.length >= 8 && row.verifiedHomes.length <= 16);
  assert.ok(row.verifiedHomes.every(home => home.positions > 1));

  const matchingContract = contracts => contracts.find(contract => row.plots.some(plot =>
    plot.canonicalId === contract.canonicalId && plot.sourceVersion === contract.sourceVersion && plot.turns === contract.turns));
  const barn = matchingContract([...originalRegionalGrainBarns, ...originalFiberBarns]);
  assert.ok(barn);
  const fiber = originalFiberBarns.includes(barn);
  const item = fiber ? 'artifice:material:plant-fiber' : 'artifice:material:threshed-grain';
  const { worker, delivery, account, inventory } = installed.barn;
  assert.ok(worker.actor.grounded && worker.completedCycles >= delivery.cycle);
  assert.equal(worker.intent, fiber ? 'attend-fiber-reception' : 'attend-grain-reception');
  assert.equal(delivery.merchantId, barn.canonicalId);
  assert.equal(delivery.itemId, item);
  assert.ok(delivery.cycle > 0 && delivery.quantity > 0);
  assert.equal(account.wallet, 880);
  assert.equal(inventory.stock[item], 1);

  const bathing = entry.contract === 'forest-village-commerce-agriculture-bathhouse-animal-shelter';
  if (bathing) {
    const original = matchingContract(originalForestBathhouses), { bath } = installed;
    assert.ok(row.site.biome === 'enchanted-forest' && original && bath);
    assert.deepEqual([bath.canonicalId, bath.sourceVersion, bath.label, bath.site, bath.mapId],
      [original.canonicalId, original.sourceVersion, original.building, row.site.id, settlementLandmarkId(row.site.id, original.key)]);
    assert.ok(bath.attendant.actor.grounded && bath.exactColdDiscovery && installed.liveVillage.citizens.includes(bath.attendant.id));
    assert.equal(bath.attendant.intent, 'attend-bathing-court');
  } else {
    const inn = matchingContract(originalRegionalInns), { lodging } = installed;
    assert.ok(inn);
    assert.deepEqual([lodging.canonicalId, lodging.sourceVersion], [inn.canonicalId, inn.sourceVersion]);
    assert.ok(lodging.innkeeper.actor.grounded && lodging.repeatRefused);
    assert.equal(lodging.innkeeper.intent, 'staff-guest-reception');
    assert.equal(lodging.offeredRooms, inn.rooms.length);
    assert.ok(inn.rooms.some(room => room.id === lodging.room));
    assert.equal(lodging.spent, 120);
    assert.equal(lodging.wallet, account.wallet - lodging.spent);
    assert.equal(lodging.checkIn.request.source, 'civ:lodging:check-in');
    assert.equal(lodging.rest.request.source, 'civ:lodging:rest');
    assert.equal(lodging.rest.revision, lodging.checkIn.revision + 1);
  }

  const stable = row.plots.find(plot => plot.canonicalId.split(':')[1] === 'stable');
  const structure = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
  assert.ok(stable && installed.shelter.intact);
  assert.deepEqual(structure(stable), structure(installed.shelter));
  const shelter = await evidence(entry.shelter);
  assert.equal(shelter.stage, 'original regional stable sheltered the same owned animal offline');
  assert.deepEqual(shelter.identity, { seed: row.seed, generator: row.generator, site: row.site.id });
  assert.deepEqual(shelter.receipts, [row.placementSha256, row.pavingSha256]);
  assert.deepEqual(structure(shelter.stable), structure(stable));
  assert.deepEqual(shelter.errors, []);
  assert.ok(shelter.exactOfflineOwnership && shelter.untamedRefused && shelter.cow.entityId === shelter.recoveredId);
  return ['groundStops', 'barnStops', ...(bathing ? ['bathStops'] : ['lodgingStops', 'guestStops']), 'stableStops'];
}

async function verifyResumedRegionalApproach(row, installed, entry, journeys, evidence, evidenceBytes) {
  const [priorBytes, approach, service] = await Promise.all([
    evidenceBytes(entry.exploration), evidence(entry.approach), evidence(entry.serviceRoutes),
  ]);
  const prior = JSON.parse(priorBytes), { priorSha256, previouslyVerifiedStops, grounded } = installed.serviceResume;
  const { seed, generator, site, placementSha256, pavingSha256 } = row;
  const scope = { seed, generator, site: site.id }, stages = { placement: placementSha256, paving: pavingSha256 };
  const digest = route => createHash('sha256').update(JSON.stringify(route)).digest('hex');
  assert.equal(createHash('sha256').update(priorBytes).digest('hex'), priorSha256);
  assert.equal(prior.stage, 'stock exploration and exact production placement verified');
  assert.deepEqual(prior.errors, []);
  assert.deepEqual([prior.scope, prior.release, prior.spawn], [scope, installed.release, installed.stockSpawn]);
  assert.deepEqual([prior.live.site, prior.live.name, prior.live.phase], [scope, installed.liveVillage.name, 'placed']);
  assert.deepEqual([prior.cold.live.site, prior.cold.live.name, prior.cold.live.phase], [scope, prior.live.name, 'reopened']);
  assert.equal(prior.cold.offline, true);
  assert.deepEqual(prior.live.citizens, installed.liveVillage.citizens);
  assert.deepEqual(prior.cold.live.citizens, prior.live.citizens);
  assert.deepEqual([prior.placementSha256, prior.pavingSha256, prior.cold.placement, prior.cold.paving],
    [placementSha256, pavingSha256, placementSha256, pavingSha256]);
  assert.ok(row.verifiedHomes.every(home => prior.live.citizens.includes(home.id)));
  assert.deepEqual([approach.seed, approach.generator, approach.approach.site], [seed, generator, site.id]);
  assert.ok(approach.terrainAndPack2Exact && approach.forward.ok && approach.reverse.ok);
  assert.equal(digest(approach.route), approach.routeSha256);
  const [spawnX, spawnY, spawnZ] = approach.route[0];
  assert.deepEqual([prior.spawn.x, prior.spawn.feet, prior.spawn.z], [spawnX + .5, spawnY, spawnZ + .5]);

  assert.deepEqual(service.scope, scope);
  assert.equal(service.routes.length, journeys.length);
  const prefixLength = approach.route.length;
  assert.deepEqual(service.routes[0].route.slice(0, prefixLength), approach.route);
  const verifyStops = (observed, expected) => {
    assert.deepEqual(observed.map(stop => stop.point), expected);
    assert.ok(observed.every(({ point: [x, feet, z], reached }) =>
      reached.seed === seed && reached.onGround && !reached.creative &&
      Math.abs(reached.feet - feet) < .045 && Math.hypot(reached.x - x, reached.z - z) < .14));
  };
  verifyStops(prior.groundStops, overlandStops(approach.route, []));
  assert.ok(previouslyVerifiedStops > 0);
  assert.equal(previouslyVerifiedStops, prior.groundStops.length);
  const endpoint = prior.groundStops.at(-1).reached;
  assert.ok(grounded.seed === seed && grounded.onGround && !grounded.creative &&
    Math.abs(grounded.feet - endpoint.feet) < .045 && Math.hypot(grounded.x - endpoint.x, grounded.z - endpoint.z) < .125);

  for (const [i, leg] of service.routes.entries()) {
    assert.deepEqual(leg.scope, scope);
    assert.deepEqual(leg.stages, stages);
    assert.ok(leg.terrainAndPack2Exact && leg.forward.ok && leg.reverse.ok);
    assert.equal(digest(leg.route), leg.routeSha256);
    if (i) assert.deepEqual(leg.route[0], service.routes[i - 1].route.at(-1));
    const first = i ? 0 : prefixLength - 1;
    const paved = leg.pavingStops.filter(index => index >= first).map(index => ({ p: leg.route[index] }));
    verifyStops(journeys[i], overlandStops(leg.route.slice(first), paved));
  }
  return prior.groundStops;
}

const verifiers = {
  'desert-village-commerce-agriculture-bathhouse': verifyDesertVillage,
  'desert-village-commerce-agriculture-paid-lodging': verifyDesertLodgingVillage,
  'snow-village-commerce-agriculture-bathhouse-animal-shelter': verifySnowVillage,
  'regional-village-commerce-agriculture-paid-lodging-animal-shelter': verifyRegionalVillage,
  'forest-village-commerce-agriculture-bathhouse-animal-shelter': verifyRegionalVillage,
};

async function verifyDesertTown(row, installed, entry, evidence, evidenceBytes) {
  const { site, seed, generator, plots, verifiedHomes, verifiedServices } = row;
  assert.equal(site.biome + '/' + site.classification, 'desert/town');
  assert.ok(plots.length >= 12 && plots.length <= 16);
  const categories = plots.map(plot => plot.canonicalId.split(':')[1]);
  assert.deepEqual(representedSettlementFunctions('town', categories), ['housing', 'market', 'lodging', 'craft', 'specialized-trade']);
  const businesses = categories.filter(category => category !== 'house');
  assert.equal(new Set(businesses).size, businesses.length);
  assert.ok(verifiedServices.ok && verifiedServices.minimumResidents === 16 && verifiedHomes.length >= 16);
  assert.ok(verifiedHomes.every(home => home.positions > 1));
  assert.equal(verifiedServices.beds, verifiedHomes.length);
  assert.deepEqual(installed.scope, { seed, generator, site: site.id });
  assert.equal(installed.stage, 'stock ordinary Desert Town services and offline recovery verified');
  const creation = await evidence(entry.creation);
  assert.ok(creation.stage === 'stock random Survival world created offline' ||
    creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
  assert.equal(creation.release, installed.release);
  assert.deepEqual(creation.errors, []);
  assert.deepEqual([creation.created.seed, creation.created.generator], [seed, generator]);
  assert.ok(creation.created.status.enabled && creation.created.status.saveLease && creation.created.offline);
  assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
  const { spawn, live, cold, services } = installed;
  assert.ok(spawn.onGround && !spawn.creative && spawn.seed === seed);
  assert.ok(Math.hypot(...['x', 'feet', 'z'].map(axis => spawn[axis] - creation.created.spawn[axis])) < .1);
  assert.deepEqual([installed.placementSha256, installed.pavingSha256], [row.placementSha256, row.pavingSha256]);
  const pose = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
  assert.deepEqual(cold.plots.map(pose), plots.map(pose));
  assert.ok(cold.exactPlacement && cold.exactPaving && cold.exactLedger && cold.exactMap && cold.offline);
  assert.equal(live.site.site, site.id);
  const citizens = new Set(live.citizens);
  assert.equal(citizens.size, live.citizens.length);
  assert.ok(verifiedHomes.every(home => citizens.has(home.id)));
  assert.deepEqual(cold.residents.toSorted(), live.citizens.toSorted());
  assert.deepEqual(installed.mapDiscovery, { id: settlementLandmarkId(site.id), label: live.name });
  if (installed.serviceResume) {
    const bytes = await evidenceBytes(entry.exploration);
    const walk = JSON.parse(bytes);
    const { priorExplorationSha256, priorPurchaseRevision, reached } = installed.serviceResume;
    assert.equal(createHash('sha256').update(bytes).digest('hex'), priorExplorationSha256);
    assert.deepEqual(walk.errors, []);
    assert.deepEqual(walk.scope, installed.scope);
    assert.equal(walk.release, installed.release);
    assert.deepEqual(walk.spawn, spawn);
    assert.deepEqual(walk.live.citizens.toSorted(), live.citizens.toSorted());
    assert.deepEqual([walk.placementSha256, walk.pavingSha256], [row.placementSha256, row.pavingSha256]);
    assert.deepEqual(walk.groundStops, installed.groundStops);
    assert.ok(reached.onGround && !reached.creative && reached.seed === seed);
    const original = walk.groundStops.at(-1).reached;
    assert.ok(Math.hypot(...['x', 'feet', 'z'].map(axis => reached[axis] - original[axis])) < .125);
    if (priorPurchaseRevision !== undefined) {
      assert.deepEqual(walk.mapDiscovery, installed.mapDiscovery);
      assert.equal(services.redwash.action.revision, priorPurchaseRevision);
    } else {
      assert.equal(walk.stage, 'stock exploration and exact production placement verified');
      assert.equal(walk.mapDiscovery, undefined);
      assert.equal(services.redwash.action.request.sourceRevision, '0');
    }
  }

  const stall = originalStallMerchantId(cinnabarProduceStall.canonicalId, cinnabarProduceStall.sourceVersion, cinnabarProduceStall.name);
  const merchants = [
    ['redwash', 'r2:butcher:desert:small:01', 'dry-twig', 'staff-counter', 880],
    ['cinnabar-produce-counter', stall, 'threshed-grain', 'staff-produce-counter', 840],
    ['desert-lumberyard', 'r3:lumberyard:desert:small:1', 'splitwood-slat', 'sort-sawn-stock', 720],
  ];
  function verifyTrade(receipt, merchantId, item, side, total) {
    assert.equal(receipt.request.source, 'civ:commerce:action');
    const outcome = JSON.parse(receipt.outcome);
    assert.deepEqual([outcome.merchantId, outcome.itemId, outcome.side, outcome.quantity, outcome.totalUnits],
      [merchantId, 'artifice:material:' + item, side, 1, total]);
  }
  for (const [service, merchant, item, intent, wallet] of merchants) {
    const { worker, action, supply } = services[service];
    assert.ok(citizens.has(worker.id) && worker.actor.grounded);
    assert.equal(worker.intent, intent);
    assert.equal(services[service].wallet, wallet);
    verifyTrade(action, merchant, item, 'buy', 120);
    if (service === 'redwash') verifyTrade(services[service].sale, merchant, item, 'sell', 80);
    else {
      assert.equal(supply.request.source, 'civ:commerce:restock');
      const delivery = JSON.parse(supply.outcome);
      assert.equal(delivery.merchantId, merchant);
      assert.equal(delivery.itemId, 'artifice:material:' + item);
      assert.ok(delivery.cycle > 0 && delivery.cycle <= worker.completedCycles && delivery.quantity > 0);
    }
  }
  const { innkeeper, room, checkIn, rest, wallet } = services.lodging;
  assert.ok(citizens.has(innkeeper.id) && innkeeper.actor.grounded);
  assert.equal(innkeeper.intent, 'staff-guest-reception');
  assert.equal(room, 'west-sleeping');
  assert.equal(wallet, 600);
  assert.equal(checkIn.request.source, 'civ:lodging:check-in');
  assert.equal(rest.request.source, 'civ:lodging:rest');
  assert.equal(rest.revision, checkIn.revision + 1);
  return { name: live.name, citizens: citizens.size, journeys: [installed.groundStops, installed.serviceStops] };
}

export async function auditOrdinarySettlementAcceptance(index, input) {
  assert.equal(index.schema, 'mythwrought.ordinary-settlement-acceptance.v1');
  const evidenceBytes = source => readEvidenceBytes(input, source);
  const evidence = async source => JSON.parse(await evidenceBytes(source));
  const knownSites = new Set(), qualified = [];
  for (const entry of index.sites) {
    assert.ok(!knownSites.has(entry.site), `Repeated ordinary settlement ${entry.site}`);
    knownSites.add(entry.site);
    const [native, installed] = await Promise.all([evidence(entry.native), evidence(entry.installed)]);
    const row = native.rows.find(candidate => candidate.site.id === entry.site);
    assert.equal(native.scope, 'Native production catalog cohort');
    assert.ok(native.requirePopulation && native.qualifiedVersions > 0);
    assert.equal(row?.state, 'native-draft');
    assert.equal(row.plots.length, originalSettlementBuildingCount(row.site));
    assert.equal(new Set(row.plots.map(plot => plot.canonicalId)).size, row.plots.length);
    assert.ok(row.roadLengths.length === row.plots.length - 1 && row.roadLengths.every(length => length > 1));
    assert.equal(installed.release, entry.release);
    assert.deepEqual(installed.errors, []);
    if (entry.contract === 'desert-city-original-services-and-recovery') {
      const { name, citizens, journeys } = await verifyDesertCity(row, installed, entry, evidence);
      qualify(row, name, citizens, journeys);
      continue;
    }
    if (entry.contract === 'desert-town-three-merchants-and-paid-lodging') {
      const { name, citizens, journeys } = await verifyDesertTown(row, installed, entry, evidence, evidenceBytes);
      qualify(row, name, citizens, journeys);
      continue;
    }
    assert.deepEqual([row.seed, row.generator], [installed.seed, installed.generator]);
    assert.equal(installed.liveVillage.site.site, entry.site);
    assert.equal(installed.stage, 'ordinary placement, resident registration and offline evidence verified');
    assert.equal(installed.offline, true);
    if (installed.stockResume || entry.creation && !installed.newWorldSettlementStatus) {
      const creation = await evidence(entry.creation);
      assert.ok(creation.stage === 'stock random Survival world created offline' ||
        creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
      assert.equal(creation.release, installed.release);
      assert.deepEqual(creation.errors, []);
      assert.deepEqual([creation.created.seed, creation.created.generator], [row.seed, row.generator]);
      assert.ok(creation.created.status.enabled && creation.created.status.saveLease && creation.created.offline);
      assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
      assert.deepEqual(installed.stockSpawn, creation.created.spawn);
      if (installed.stockResume)
        assert.ok(installed.stockResume.pose.onGround && !installed.stockResume.pose.creative && installed.stockResume.pose.seed === row.seed);
      if (entry.originalRandomWorld) {
        const original = await evidence(entry.originalRandomWorld);
        assert.equal(original.stage, 'stock random Survival world created offline');
        assert.deepEqual(original.errors, []);
        assert.deepEqual([original.created.seed, original.created.generator], [row.seed, row.generator]);
        assert.deepEqual(original.created.spawn, creation.created.spawn);
      }
    } else {
      assert.ok(installed.newWorldSettlementStatus.enabled && installed.newWorldSettlementStatus.saveLease);
    }
    assert.ok(installed.stockSpawn.onGround && !installed.stockSpawn.creative);
    assert.deepEqual([row.placementSha256, row.pavingSha256], [installed.receipts.placement, installed.receipts.paving]);
    const pose = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
    assert.deepEqual(row.plots.map(pose), installed.receipts.plots.map(pose));
    const citizens = new Set(installed.liveVillage.citizens);
    assert.equal(citizens.size, installed.liveVillage.citizens.length);
    assert.ok(citizens.size >= row.verifiedHomes.length);
    assert.deepEqual(installed.cold, { exactReceipts: true, exactLedger: true, restoredCitizens: citizens.size });
    assert.deepEqual(installed.mapDiscovery, { site: entry.site, mapId: settlementLandmarkId(entry.site), label: installed.liveVillage.name });
    assert.ok(Object.hasOwn(verifiers, entry.contract));
    const journeys = (await verifiers[entry.contract](row, installed, entry, evidence)).map(field => installed[field]);
    if (installed.serviceResume) {
      assert.equal(verifiers[entry.contract], verifyRegionalVillage);
      const approach = await verifyResumedRegionalApproach(row, installed, entry, journeys, evidence, evidenceBytes);
      journeys.unshift(approach);
    }
    qualify(row, installed.liveVillage.name, citizens.size, journeys);
  }

  function qualify(row, name, citizens, journeys) {
    assert.ok(journeys.every(stops => stops.length > 0));
    const steps = journeys.flat();
    assert.ok(steps.every(({ reached }) => reached.onGround && !reached.creative && reached.seed === row.seed));
    const chunks = new Set(steps.map(({ reached: { x, z } }) => `${chunkCoord(x)},${chunkCoord(z)}`));
    assert.ok(chunks.size > 1);
    qualified.push({ site: row.site.id, seed: row.seed, biome: row.site.biome, classification: row.site.classification,
      name, buildings: row.plots.length, roads: row.roadLengths.length, citizens,
      groundedStops: steps.length, visitedChunks: chunks.size });
  }

  return { qualified, settlementsByClass: Object.fromEntries(['village', 'town', 'city'].map(classification =>
    [classification, qualified.filter(site => site.classification === classification).length])),
    biomeClassPairs: new Set(qualified.map(site => `${site.biome}/${site.classification}`)).size,
    independentSeeds: new Set(qualified.map(site => site.seed)).size };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [input, ...extra] = process.argv.slice(2);
  assert.ok(input && !extra.length, 'Pass the ordinary settlement acceptance evidence index.');
  const index = JSON.parse(await readFile(input));
  console.log(JSON.stringify(await auditOrdinarySettlementAcceptance(index, input), null, 2));
}
