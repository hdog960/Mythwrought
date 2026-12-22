import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy, desertLumberyardStockPolicy, forestLumberyardStockPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { openForestSettlementServices, openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { briarhallCuringBarn } from '../src/civilization/original-fiber-barns.mjs';
import { admittedForestLumberyardPlot, forestLumberyardTrade, forestLumberyardWorkday, openForestLumberyardCommerce }
  from '../src/civilization/original-forest-lumberyard.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const root = new URL('../', import.meta.url), evidence = new URL('docs/developer-checkpoints/evidence/', root);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { canonicalId, sourceVersion } = forestLumberyardWorkday;
const slat = 'artifice:material:splitwood-slat', biome = 'enchanted-forest';
// A test-only Town row. The published catalog has not admitted this yard.
const townRow = Object.freeze({ canonicalId, sourceVersion, biome, category: 'lumberyard', size: 'small',
  settlements: ['town'], placement: { orientations: [0] } });
const catalogOf = row => ({ get: id => id === canonicalId ? row : null });

async function publishedCatalog() {
  const assets = new URL('assets/civilization/', root), url = new URL('http://localhost/assets/civilization/');
  return (await openOrdinaryDesertProduction({ assets: url, fetcher: async asset =>
    new Response(await readFile(new URL(new URL(asset).pathname.slice(url.pathname.length), assets))) })).catalog;
}

/** The exact signed v120 Moonbridge pair, rebuilt from its checked-in archives and recovered by the stock placement owner. */
async function openMoonbridge(t) {
  const { placement, paving } = JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(new URL('2026-12-17/forest-lumberyard-moonbridge/reconstruct-unsigned.mjs', evidence)), fileURLToPath(root)], { maxBuffer: 1 << 26 }));
  const scope = { site: 'civ:surface-v1:27206:-2:9', seed: 27206, generator: 'mythwrought-world-ascension-v120' }, { seed, generator } = scope;
  const { stage } = openVillagePlacementStage(placement, scope), [plot] = stage.plots;
  const locks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (name, { mode }, run) => run({ name, mode }) } });
  t.after(() => locks ? Object.defineProperty(navigator, 'locks', locks) : delete navigator.locks);
  const values = new Map();
  const raw = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(raw)), { indexedDB } = nativeJournalDatabases();
  const host = { storage: raw, indexedDB, verifyWriteAuthority: row => row.seed === seed && row.generator === generator && row.isolated === true };
  assert.equal((await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paving }))).state, 'prior');
  assert.ok((await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row => row.record === placement })).ok);
  const game = { scope, plot, values, pose: { x: 0, feet: 0, z: 0, onGround: false }, at: ([x, y, z]) => [x, y, z].map((v, axis) => v + plot.origin[axis]),
    stand(cell) { const [x, feet, z] = game.at(cell); game.pose = { x: x + .5, feet, z: z + .5, onGround: true }; },
    /** A fresh world, settlement and creature session on the same saved profile, as after closing the game. */
    async open(catalog) {
      game.mobs?.dispose();
      const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
      mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
      const ports = { getWorld: () => world, storage, indexedDB, isCurrent: () => true, canTrade: () => true,
        readPlayer: () => game.pose, readCitizen: id => game.mobs?.citizenStatus(id) };
      const town = await openOrdinarySettlement(ports, scope, { catalog }), [worker] = town.citizens;
      game.mobs = createLiveMobSession({ world, seed, storage, physicalSections: true, resident: () => true, biomeAt: () => biome,
        skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: () => ({ underground: false }), protectedCitizens: town.citizens,
        playerAt: () => [game.pose.x, game.pose.feet, game.pose.z], playerGrounded: () => game.pose.onGround });
      return Object.assign(game, { world, town, worker, status: () => game.mobs.citizenStatus(worker.id),
        run(until, seconds = 240) { for (let tick = 0; tick < seconds * 20; tick++) { if (until()) return true; game.mobs.advance(.05); } return until(); } });
    } };
  t.after(() => game.mobs?.dispose());
  return game;
}

test('the exact original has a real lumber pile and a two-wide freight lane, and only symbolic livingwood and saplings', async () => {
  const bytes = gunzipSync(await readFile(new URL('2026-12-22/forest-lumberyard-0a329532-builder-adcdef73.json.gz', evidence)));
  assert.equal(sha(bytes), sourceVersion);
  const original = JSON.parse(bytes);
  assert.deepEqual([original.id, original.type, original.biome, original.size], [canonicalId, 'lumberyard', biome, 'small']);
  const inside = ({ x, y, z, width, height, depth }, [a, b, c]) => a >= x && a < x + width && b >= y && b < y + height && c >= z && c < z + depth;
  const worker = forestLumberyardTrade.route.at(-1), customer = forestLumberyardTrade.publicCell;
  const freight = original.clearances.find(lane => inside(lane, worker));
  assert.ok(freight.depth === 2 && inside(freight, customer) && !forestLumberyardTrade.route.some(cell => cell.join() === customer.join()));
  assert.deepEqual(original.navigation.nodes.filter(({ id }) => id === 'east').map(({ x, y, z }) => [x, y, z]), [worker]);
  const pile = original.modules.find(({ role }) => role === 'micro-lumber-pile').cells;
  assert.ok(pile.length === 24 && pile.every(([, , , asset]) => asset === 'builtin:wood') &&
    pile.some(cell => cell.slice(0, 3).join() === forestLumberyardTrade.fixtures[0].at.join()));
  assert.ok(original.dependencies.includes('biome130:096 unregistered livingwood ribs symbolic only') &&
    original.dependencies.includes('Growing foliage is nonfunctional'));
});

test('the ware is the approved lumber policy under this yard\'s own merchant, and trade needs an exact Town admission', async () => {
  const { canonicalId: desert, ...ware } = deliveryStockForPolicy(desertLumberyardStockPolicy);
  assert.deepEqual([desert, ware], ['r3:lumberyard:desert:small:1', { itemId: slat, capacity: 8 }]);
  assert.deepEqual({ ...deliveryStockForPolicy(forestLumberyardStockPolicy) }, { canonicalId, ...ware });
  const plot = { canonicalId, sourceVersion, turns: 0, origin: [0, 0, 0] };
  assert.equal(admittedForestLumberyardPlot([plot], catalogOf(townRow)), plot);
  for (const [plots, row] of [[[plot], null], [[{ ...plot, turns: 1 }], townRow], [[{ ...plot, sourceVersion: '0'.repeat(64) }], townRow],
    [[plot], { ...townRow, settlements: ['village'] }], [[plot], { ...townRow, sourceVersion: '0'.repeat(64) }], [[], townRow],
    [[plot], { ...townRow, placement: { orientations: [1] } }], [[plot], { ...townRow, category: 'mill' }], [[plot], { ...townRow, biome: 'desert' }],
  ]) assert.equal(admittedForestLumberyardPlot(plots, catalogOf(row)), null);
  assert.equal(admittedForestLumberyardPlot([plot], null), null);
  assert.equal(admittedForestLumberyardPlot([plot], await publishedCatalog()), null);
  for (const other of [{ canonicalId: desert, sourceVersion }, { canonicalId, sourceVersion: '0'.repeat(64) }])
    assert.equal(openForestLumberyardCommerce({}, {}, other), null);
});

test('at the signed Moonbridge, one real workday stocks one slat, a grounded customer buys it, and the save reopens exactly', async t => {
  const game = await openMoonbridge(t), [atDepot] = forestLumberyardTrade.intents.rest, customer = forestLumberyardTrade.publicCell;
  assert.deepEqual([game.plot.canonicalId, game.plot.sourceVersion, game.plot.origin], [canonicalId, sourceVersion, [-1302, 10, 7320]]);

  // Unapproved, the yard is exactly what it was: a staffed workday with no shop and no day count.
  await game.open(await publishedCatalog());
  assert.deepEqual([game.town.citizens.length, game.town.isTradeAvailable(), game.town.openCommerce, game.town.commerce], [1, false, undefined, undefined]);
  assert.equal(game.worker.readCompletedCycles, undefined);
  game.stand(customer);
  assert.ok(game.run(() => game.status().intent === atDepot));
  assert.equal(game.mobs.saveCitizen(), true);
  const registered = [game.worker.id, game.worker.registrationRevision, game.worker.placementRevision], resting = game.status().actor.position;

  // Admitted, the same registered worker continues that saved day and serves nobody until a day is complete.
  await game.open(catalogOf(townRow));
  assert.deepEqual([game.worker.id, game.worker.registrationRevision, game.worker.placementRevision], registered);
  const day = game.worker.createWorkday();
  assert.deepEqual([day.restored, day.start], [true, resting]);
  assert.deepEqual([game.worker.readCompletedCycles(), game.town.isTradeAvailable(), await game.town.openCommerce()], [0, false, null]);
  assert.ok(game.run(() => game.town.isTradeAvailable()));
  const { intent, completedCycles, actor } = game.status();
  assert.deepEqual([intent, completedCycles, actor.grounded, game.town.commerceLabel], [atDepot, 1, true, 'Forest Lumberyard']);

  // A real player walks in through the material gate to the freight lane and back.
  const path = [...Array.from({ length: 6 }, (_, i) => [12, 2, 24 - i]), ...Array.from({ length: 7 }, (_, i) => [13 + i, 2, 19])]
    .map(cell => game.at(cell)).map(([x, feet, z]) => ({ x, feet, z }));
  for (const walk of [path, path.toReversed()]) assert.equal(traverseRetainedDescent(game.world, walk).reached, path.length);
  for (const cell of [[18, 2, 19], [19, 2, 17], [12, 2, 19]]) {
    game.stand(cell);
    assert.deepEqual([game.town.isTradeAvailable(), await game.town.openCommerce()], [false, null], cell.join());
  }
  game.stand(customer);
  const shop = await game.town.openCommerce();
  assert.deepEqual([shop.readWallet(), shop.readOffers().rows], [1000, [{ offerId: 'buy', label: 'Buy Splitwood Slat' }]]);
  const quote = await shop.requestQuote('buy');
  assert.deepEqual([quote.ok, quote.totalUnits, quote.currencyLabel], [true, 120, 'coins']);
  assert.equal((await shop.submitTrade({ quoteId: quote.quoteId, offerId: 'buy' })).committed, true);
  assert.deepEqual([shop.readWallet(), shop.readInventory().stock, shop.readOffers().rows], [880, { [slat]: 1 }, [{ offerId: 'sell', label: 'Sell Splitwood Slat' }]]);
  assert.equal(game.mobs.saveCitizen(), true);
  const bytes = [...game.values];

  // Reopened, the worker, day count, purse and slat are unchanged, and the same day cannot stock a second slat.
  await game.open(catalogOf(townRow));
  assert.deepEqual([game.worker.id, game.worker.registrationRevision, game.worker.placementRevision, game.worker.readCompletedCycles()], [...registered, 1]);
  assert.ok(game.run(() => game.town.isTradeAvailable(), 1));
  const cold = await game.town.openCommerce();
  assert.deepEqual([cold.readWallet(), cold.readInventory().stock, cold.readOffers().rows], [880, { [slat]: 1 }, [{ offerId: 'sell', label: 'Sell Splitwood Slat' }]]);
  assert.deepEqual([...game.values], bytes);

  // Once the customer leaves, the worker completes another day and brings one more.
  game.stand([12, 2, 12]);
  assert.ok(game.run(() => game.status().completedCycles === 2 && game.status().intent === atDepot));
  game.stand(customer);
  const next = await game.town.openCommerce();
  assert.equal(await next.refresh(), true); // The game's own step when a customer returns to an open shop.
  assert.deepEqual(next.readOffers().rows.map(({ offerId }) => offerId), ['buy', 'sell']);

  // Losing the authored lumber pile closes the shop and stands the worker down.
  assert.ok(game.world.set(...game.at(forestLumberyardTrade.fixtures[0].at), BLOCK.AIR));
  assert.deepEqual([game.worker.isCurrent(), game.worker.isRegistered(), game.town.isTradeAvailable()], [false, true, false]);
});

test('the yard sells beside the other Forest Town services, and none masks another', async () => {
  const site = 'civ:surface-v1:27206:-2:9', receipts = { scope: { site, seed: 27206, generator: 'mythwrought-world-ascension-v120' } };
  const yard = { canonicalId, sourceVersion, turns: 0, origin: [0, 0, 0] };
  const barn = { canonicalId: briarhallCuringBarn.canonicalId, sourceVersion: briarhallCuringBarn.sourceVersion, turns: 0, origin: [60, 0, 0] };
  const barnRow = { ...townRow, canonicalId: barn.canonicalId, sourceVersion: barn.sourceVersion, category: 'farm-barn' };
  const both = { get: id => id === canonicalId ? townRow : id === barn.canonicalId ? barnRow : null };
  const open = (catalog, { fiber = true, lumber = true, at = 'lumber' } = {}) => {
    const venue = (merchantId, label, opens) => async () => opens ? { label, commerce: { merchantId }, isTradeAvailable: () => at === label, openCommerce: () => merchantId } : null;
    return openForestSettlementServices({ isCurrent: () => true, canTrade: () => true }, receipts, [yard, barn], 'town', { catalog, residents: async () => [],
      workplaces: async (_ports, _receipts, { contracts: [contract] }) => [{ citizen: contract, occupation: contract.occupation, canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion }],
      barnStock: venue('barn', 'fiber', fiber), lumberStock: venue('yard', 'lumber', lumber) });
  };
  for (const [options, merchantId] of [[{ at: 'lumber' }, 'yard'], [{ at: 'fiber' }, 'barn'], [{ at: 'lumber', fiber: false }, 'yard'], [{ at: 'fiber', lumber: false }, 'barn']]) {
    const town = await open(both, options);
    assert.deepEqual(town.citizens, [forestLumberyardTrade, briarhallCuringBarn]);
    assert.deepEqual([town.isTradeAvailable(), town.commerceLabel, town.commerce, town.openCommerce()], [true, options.at, { merchantId }, merchantId]);
  }
  const unapproved = await open({ get: id => id === barn.canonicalId ? barnRow : null }, { at: 'fiber' });
  assert.deepEqual(unapproved.citizens, [forestLumberyardWorkday, briarhallCuringBarn]);
  assert.equal(unapproved.openCommerce(), 'barn');
});
