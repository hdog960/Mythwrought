import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { originalRegionalGrainBarns } from '../../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { chunkCoord } from '../../src/voxel.mjs';

const [input, ...extra] = process.argv.slice(2);
assert.ok(input && !extra.length, 'Pass the ordinary settlement acceptance evidence index.');
const index = JSON.parse(await readFile(input));
assert.equal(index.schema, 'mythwrought.ordinary-settlement-acceptance.v1');

async function evidence({ file, sha256, date }) {
  assert.equal(file, basename(file));
  assert.ok(date === undefined || /^\d{4}-\d{2}-\d{2}$/.test(date));
  const folder = date ? resolve(dirname(input), '..', date) : dirname(input);
  const bytes = await readFile(resolve(folder, file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file);
  return JSON.parse(file.endsWith('.gz') ? gunzipSync(bytes) : bytes);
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

async function verifyRegionalLodgingVillage(row, installed, entry) {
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
  return ['groundStops', 'barnStops', 'lodgingStops', 'guestStops', 'stableStops'];
}

const verifiers = {
  'desert-village-commerce-agriculture-bathhouse': verifyDesertVillage,
  'desert-village-commerce-agriculture-paid-lodging': verifyDesertLodgingVillage,
  'snow-village-commerce-agriculture-bathhouse-animal-shelter': verifySnowVillage,
  'regional-village-commerce-agriculture-paid-lodging-animal-shelter': verifyRegionalLodgingVillage,
};

const knownSites = new Set(), qualified = [];
for (const entry of index.sites) {
  assert.ok(!knownSites.has(entry.site), `Repeated ordinary settlement ${entry.site}`);
  knownSites.add(entry.site);
  const [native, installed] = await Promise.all([evidence(entry.native), evidence(entry.installed)]);
  const row = native.rows.find(candidate => candidate.site.id === entry.site);
  assert.equal(native.scope, 'Native production catalog cohort');
  assert.ok(native.requirePopulation && native.qualifiedVersions > 0);
  assert.equal(row?.state, 'native-draft');
  assert.deepEqual([row.seed, row.generator], [installed.seed, installed.generator]);
  assert.equal(installed.release, entry.release);
  assert.equal(installed.liveVillage.site.site, entry.site);
  assert.equal(installed.stage, 'ordinary placement, resident registration and offline evidence verified');
  assert.equal(installed.offline, true);
  assert.deepEqual(installed.errors, []);
  if (installed.stockResume) {
    const creation = await evidence(entry.creation);
    assert.ok(creation.stage === 'stock random Survival world created offline' ||
      creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1);
    assert.equal(creation.release, installed.release);
    assert.deepEqual(creation.errors, []);
    assert.deepEqual([creation.created.seed, creation.created.generator], [row.seed, row.generator]);
    assert.ok(creation.created.status.enabled && creation.created.status.saveLease && creation.created.offline);
    assert.deepEqual(creation.created.village, { site: null, citizens: [], tradeAvailable: false });
    assert.deepEqual(installed.stockSpawn, creation.created.spawn);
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
  assert.equal(new Set(row.plots.map(plot => plot.canonicalId)).size, row.plots.length);
  assert.ok(row.roadLengths.length === row.plots.length - 1 && row.roadLengths.every(length => length > 1));
  const citizens = new Set(installed.liveVillage.citizens);
  assert.equal(citizens.size, installed.liveVillage.citizens.length);
  assert.ok(citizens.size >= row.verifiedHomes.length);
  assert.deepEqual(installed.cold, { exactReceipts: true, exactLedger: true, restoredCitizens: citizens.size });
  assert.deepEqual(installed.mapDiscovery, { site: entry.site, mapId: settlementLandmarkId(entry.site), label: installed.liveVillage.name });
  assert.ok(Object.hasOwn(verifiers, entry.contract));
  const journeys = (await verifiers[entry.contract](row, installed, entry)).map(field => installed[field]);
  assert.ok(journeys.every(stops => stops.length > 0));
  const steps = journeys.flat();
  assert.ok(steps.every(({ reached }) => reached.onGround && !reached.creative && reached.seed === row.seed));
  const chunks = new Set(steps.map(({ reached: { x, z } }) => `${chunkCoord(x)},${chunkCoord(z)}`));
  assert.ok(chunks.size > 1);
  qualified.push({ site: row.site.id, seed: row.seed, biome: row.site.biome, classification: row.site.classification,
    name: installed.liveVillage.name, buildings: row.plots.length, roads: row.roadLengths.length, citizens: citizens.size,
    groundedStops: steps.length, visitedChunks: chunks.size });
}

console.log(JSON.stringify({ qualified, settlementsByClass: Object.fromEntries(['village', 'town', 'city'].map(classification =>
  [classification, qualified.filter(site => site.classification === classification).length])),
  biomeClassPairs: new Set(qualified.map(site => `${site.biome}/${site.classification}`)).size,
  independentSeeds: new Set(qualified.map(site => site.seed)).size }, null, 2));
