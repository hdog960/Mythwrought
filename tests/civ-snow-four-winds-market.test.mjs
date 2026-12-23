import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { deliveryStockForPolicy, merchantRestockQuantity } from '../src/age-of-discovery/commerce-settlement.mjs';
import { privateCivilizationActor as actorId, privateInventoryItems, readPrivateInventory }
  from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock, validPrivateCivilizationState } from '../src/age-of-integration/private-roster-adoption.mjs';
import { createManual14SavedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { snowCityServices, staffsEveryCityRole } from '../src/civilization/city-capability.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { readOriginalMarketFixtures } from '../src/civilization/original-trade-shop-fixtures.mjs';
import { fourWindsLodgeSource, fourWindsStallTerms, fourWindsStallWorkdays, inspectPlacedFourWindsMarket,
  openFourWindsMarketStaff } from '../src/civilization/original-four-winds-market.mjs';
import { fourWindsWares, switchbackCliffWoolWare } from '../src/civilization/original-shop-wares.mjs';
import { villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createPack5LiveAdapter } from '../src/pack5-integration/live-adapter.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { BLOCK, VoxelWorld } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// Exact original: Builder adcdef73, unified catalog inspectBlueprint('r2:market-square:snow:medium:01', version).
const bytes = gunzipSync(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-22/four-winds-lodge-' +
  fourWindsLodgeSource.sourceVersion + '.json.gz', import.meta.url)));
const blueprint = JSON.parse(bytes);
const sha = value => createHash('sha256').update(value).digest('hex');
const generator = 'mythwrought-world-ascension-v120', seed = 179;
const site = 'civ:surface-v1:179:-8:0';
const origin = [500, 6, 500];
const plot = Object.freeze({ ...fourWindsLodgeSource, origin, turns: 0 });
const stallNames = ['west-fish', 'east-wool', 'west-coal', 'east-winterwear'];
const memory = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null,
  getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), keys: () => [...m.keys()] }; };

// The exact original through the real receiving materializer and its native Pack 1-5 owners, on a cleared stone apron.
function lodgeWorld(edit = () => {}) {
  const storage = memory(), world = new Pack2LiveWorld(new VoxelWorld(seed));
  world.generationProfile = { generator };
  const pack3 = createPack3LiveBridge(world, storage), manual14 = createManual14SavedBridge(world, storage, { allowCompactPack1: true });
  const pack5 = createPack5LiveAdapter(world, { storage });
  Object.assign(world, { manual14Layer: manual14.layer, manual14Collision: box => manual14.collision(box),
    pack5Layer: pack5.layer, pack5Collision: box => pack5.collision(box) });
  for (let x = 490; x < 550; x++) for (let z = 490; z < 550; z++) {
    for (let y = 6; y <= 19; y++) world.set(x, y, z, BLOCK.AIR);
    world.set(x, 5, z, BLOCK.STONE);
  }
  const plan = { ...plot, foundation: [] };
  placeVillageTrade(world, { manual14, pack3, pack5 }, blueprint, { plan, approachFill: [] }, tradePlacementTransform(blueprint, plan));
  edit({ world, pack5, manual14, at: tradePlacementTransform(blueprint, plan) });
  return world;
}

test('the evidence bytes are the exact original, and each contract binds its stall\'s own authored fixtures', () => {
  assert.equal(sha(bytes), fourWindsLodgeSource.sourceVersion);
  assert.deepEqual([blueprint.id, blueprint.title, blueprint.extents], [fourWindsLodgeSource.canonicalId,
    'Four-Winds Winter Trade Lodge', { x: 37, y: 14, z: 35 }]);
  const chosen = new Map(readOriginalMarketFixtures(blueprint).map(choice => [choice.at.join(), choice]));
  const voxels = new Map(blueprint.voxels.map(voxel => [[voxel.x, voxel.y, voxel.z].join(), voxel]));
  assert.deepEqual(fourWindsStallWorkdays.map(({ stall }) => stall), stallNames);
  for (const contract of fourWindsStallWorkdays) {
    const [counter, tray, crate] = contract.fixtures;
    for (const fixture of [counter, tray]) {
      const choice = chosen.get(fixture.at.join());
      assert.deepEqual([choice.asset, choice.variant, choice.orientation, choice.target.name],
        [fixture.asset, fixture.variant, fixture.orientation, contract.stall]);
    }
    assert.equal(voxels.get(crate.at.join()).material, 'pack4:057');
    assert.deepEqual(contract.publicCell, [blueprint.routeTargets.find(({ name }) => name === contract.stall).x, 2,
      blueprint.routeTargets.find(({ name }) => name === contract.stall).z]);
  }
});

test('all four stall courses pass on the exact original; a removed counter refuses only that stall and the market', () => {
  const world = lodgeWorld();
  assert.equal(inspectPlacedFourWindsMarket(world, blueprint, plot).length, 4);
  assert.equal(inspectPlacedFourWindsMarket(world, blueprint, { ...plot, sourceVersion: '0'.repeat(64) }), null);
  assert.equal(inspectPlacedFourWindsMarket(world, blueprint, { ...plot, turns: 1 }), null);
  const missing = lodgeWorld(({ pack5, at }) => {
    pack5.layer.remove(at([32, 2, 28]));
    assert.equal(pack5.layer.cell(at([32, 2, 28])), null);
  });
  assert.deepEqual(inspectVillageWorkplaces(missing, [plot], fourWindsStallWorkdays).map(({ contract }) => contract.stall),
    ['west-fish', 'east-wool', 'west-coal']);
  assert.equal(inspectPlacedFourWindsMarket(missing, blueprint, plot), null);
});

test('each stall has its own merchant, item, 120 buy / 80 sell, capacity 8 and a daily top-up; Cliff Wool donor is unchanged', () => {
  const items = ['artifice:material:oasis-perch', 'artifice:material:cliff-wool', 'artifice:material:coal',
    'artifice:material:wool-winter-coat'];
  for (const [index, ware] of fourWindsWares.entries()) {
    const terms = fourWindsStallTerms(ware);
    assert.equal(terms.merchantId, 'r2:market-square:snow:medium:01/stall/' + stallNames[index]);
    assert.deepEqual(deliveryStockForPolicy(ware.policy), { merchantId: terms.merchantId, itemId: items[index], capacity: 8, dailyTopUp: true });
    assert.ok(privateInventoryItems.some(({ id }) => id === items[index]));
    for (const [side, price] of [['buy', 120], ['sell', 80]]) assert.equal(priceQuote({ ...terms, side, quantity: 1, revision: 0,
      stock: side === 'buy' ? 1 : 0 }, () => true).unitUnits, price);
    // No stock before the first real workday; a top-up to 8 after each later one, and never more than one per workday.
    assert.equal(merchantRestockQuantity(terms, 0, 0, 0), 0);
    assert.equal(merchantRestockQuantity(terms, 0, 0, 1), 8);
    assert.equal(merchantRestockQuantity(terms, 5, 1, 1), 0);
    assert.equal(merchantRestockQuantity(terms, 5, 1, 2), 3);
    assert.equal(merchantRestockQuantity(terms, 8, 2, 3), 0);
    assert.equal(merchantRestockQuantity(terms, 2, 30, 31), 6);
  }
  assert.equal(new Set(fourWindsWares.map(fourWindsStallTerms).map(({ merchantId }) => merchantId)).size, 4);
  const donor = { stockCapacity: 8, stockPolicyRevision: switchbackCliffWoolWare.policy };
  assert.equal(deliveryStockForPolicy(donor.stockPolicyRevision).dailyTopUp, undefined);
  assert.deepEqual([merchantRestockQuantity(donor, 0, 0, 8), merchantRestockQuantity(donor, 0, 8, 9)], [8, 0]);
});

test('the shared ledger records daily top-ups past the eighth workday and saves/reopens them; the donor still stops at 8', () => {
  const restock = (terms, account, cycle) => planSharedMerchantRestock({ terms, account, pending: null, request: {
    actorId, source: 'civ:commerce:restock', attemptId: 'supply:' + cycle + ':restock', sourceRevision: '3', evidence: String(cycle),
  } });
  for (const ware of fourWindsWares) {
    const terms = fourWindsStallTerms(ware);
    let account = { wallet: 1000, funds: 1000, stock: 0, revision: 1 };
    account = restock(terms, account, 1).account;
    assert.deepEqual([account.stock, account.lastSupplyCycle], [8, 1]);
    assert.equal(restock(terms, account, 1), null, 'one top-up per workday');
    assert.equal(restock(terms, account, 2), null, 'nothing to top up when full');
    account = restock(terms, { ...account, stock: 3 }, 12).account;
    assert.deepEqual([account.stock, account.lastSupplyCycle], [8, 12]);
    const saved = { settlement: site, inventory: { ...readPrivateInventory('{}', actorId), revision: 1 },
      merchantOffer: { terms, placementReference: villagePlacementReceiptReference({ site, seed, generator }, 'a'.repeat(64)) },
      merchantAccount: account, adventure: { pendingTrade: null } };
    assert.equal(validPrivateCivilizationState(JSON.stringify(saved)), true, 'reopened ledger after workday 12');
    assert.equal(validPrivateCivilizationState(JSON.stringify({ ...saved, merchantAccount: { ...account, stock: 9 } })), false);
  }
  const donorTerms = { ...fourWindsStallTerms(fourWindsWares[1]), stockPolicyRevision: switchbackCliffWoolWare.policy };
  assert.equal(restock(donorTerms, { wallet: 1000, funds: 1000, stock: 0, revision: 1, lastSupplyCycle: 8 }, 9), null);
});

test('the market fills only its own City role slot; forge, clerk, library and healer rows stay as they were', () => {
  const ids = snowCityServices.map(({ canonicalId }) => canonicalId);
  assert.deepEqual(ids, ['r4:library:snow:medium:01', 'r4:civic-hall:snow:medium:01', 'r3:blacksmith:snow:medium:1',
    'r3:blacksmith:snow:medium:1', 'r2:market-square:snow:medium:01', 'r2:temple:snow:large:01', 'r4:healers-house:snow:medium:01']);
  const market = snowCityServices.find(row=>row.canonicalId===fourWindsLodgeSource.canonicalId);
  assert.deepEqual([market.sourceVersion, market.turns], [fourWindsLodgeSource.sourceVersion, [0]]);
  assert.equal(staffsEveryCityRole(snowCityServices), true, 'existing exact Frostward religion is preserved');
  assert.equal(staffsEveryCityRole(snowCityServices.filter(row=>row!==market)), false);
});

test('all four attendants register, walk their real shift to the counter, and the saved workday reopens', async () => {
  const world = lodgeWorld();
  const scope = { site, seed, generator }, digest = 'b'.repeat(64);
  const reference = villagePlacementReceiptReference(scope, digest);
  // Test-only committed receipt for this code-level control; a real site supplies its own.
  const placement = { revision: 1, claim: site, request: { source: 'civ:placement', evidence: reference },
    outcome: JSON.stringify({ reference, placements: [{ ...fourWindsLodgeSource, origin, turns: 0 }] }) };
  const receipts = { scope, placement, placementSha256: digest };
  const locks = { request(name, options, run) { return run({ name, mode: options.mode }); } };
  if (!globalThis.navigator?.locks) Object.defineProperty(globalThis.navigator, 'locks', { value: locks, configurable: true });
  const { indexedDB } = nativeJournalDatabases(), storage = memory(), readbacks = new Map();
  let customer = null;
  const ports = { indexedDB, storage, locks, getWorld: () => world, isCurrent: () => true, canTrade: () => true,
    readPlayer: () => customer, readCitizen: id => readbacks.get(id) };
  assert.deepEqual(await openFourWindsMarketStaff(ports, receipts, [{ ...plot, turns: 1 }]), []);
  const open = () => openFourWindsMarketStaff(ports, receipts, [plot]);
  const stalls = await open();
  assert.deepEqual(stalls.map(({ stall }) => stall), stallNames);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  for (const [index, { citizen, observe, stall }] of stalls.entries()) {
    const contract = fourWindsStallWorkdays[index];
    const [px, feet, pz] = tradePlacementTransform(contract, plot)(contract.publicCell);
    customer = { x: px + .5, feet, z: pz + .5, onGround: true };
    const walk = citizen.createWorkday(), engine = new MobEngine(query, seed, { resolveSpecies: () => citizen.species });
    const actorId = engine.spawn(citizen.species.id, walk.start);
    const read = () => { const actor = engine.get(actorId); readbacks.set(citizen.id, { id: citizen.id, actor, intent: walk.intent,
      registrationRevision: citizen.registrationRevision, placementRevision: citizen.placementRevision }); return actor; };
    read();
    let visit = null, frame = 0;
    for (; frame < 2400 && !visit; frame++) {
      engine.advance(1 / 60, actor => walk.command(actor, 1 / 60, () => true), actorId);
      read();
      if (walk.completedCycles > 0) visit = observe();
    }
    assert.equal(visit?.stall, stall, stall + ' counter after a completed shift');
    assert.equal(visit.canonicalId, fourWindsLodgeSource.canonicalId);
    customer.x += 1;
    assert.equal(observe(), null, 'one block off the counter');
    customer.x -= 1;
    assert.ok(citizen.saveWorkday(walk.snapshot(read().position)));
    assert.equal(citizen.readCompletedCycles(), 1);
  }
  readbacks.clear();
  const reopened = await open();
  assert.deepEqual(reopened.map(({ citizen }) => citizen.id), stalls.map(({ citizen }) => citizen.id));
  for (const { citizen } of reopened) {
    assert.ok(citizen.createWorkday().restored);
    assert.equal(citizen.readCompletedCycles(), 1);
  }
});
