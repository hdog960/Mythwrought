import test from 'node:test';
import assert from 'node:assert/strict';
import { petShopSources, petShopWares, isRegisteredTownPetShop } from '../src/civilization/original-pet-shops.mjs';
import { prepareReviewedGeneralStore, reviewedGeneralStorePlacement } from '../src/civilization/original-general-store.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { livestockFeedItem } from '../src/civilization/rimecroft-feed-stock.mjs';
import { rimecroftFeedTerms } from '../src/civilization/rimecroft-feed-commerce.mjs';
import { openSiteLivestockFeed } from '../src/civilization/rimecroft-feed-live.mjs';
import { validRimecroftFeedBinding } from '../src/age-of-integration/livestock-feed-intent.mjs';
import { privateInventoryItems } from '../src/age-of-integration/private-inventory-ports.mjs';
import { deliveryStockForPolicy, merchantRestockQuantity } from '../src/age-of-discovery/commerce-settlement.mjs';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { readPrivateCreatureRoster } from '../src/age-of-integration/private-roster-adoption.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { serializeRoster, restoreRoster } from '../src/mobs/roster-persistence.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const site = 'civ:surface-v1:179:1:3', seed = 179;
const scope = { worldId: 'world:179:' + site, profileId: 'mythwrought-world-ascension-v120', generation: 'combined-civ-placement-v1' };
const offer = s => ({ ...rimecroftFeedTerms, merchantId: s.canonicalId, placementVersion: s.sourceVersion,
  stockPolicyRevision: s.stockPolicyRevision, catalogRevision: 'civ:' + s.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + s.key + '-v1' });

test('each exact shop stocks the existing feed only after a completed workday', () => {
  assert.equal(new Set(petShopWares.map(w => w.policy)).size, petShopSources.length);
  assert.deepEqual(privateInventoryItems.filter(i => i.id === livestockFeedItem.id), [livestockFeedItem]);
  for (const shop of petShopSources) {
    assert(allowsNewAlphaBuilding(shop));
    if(shop.size==='large'){
    assert.equal(shop.settlement, 'town');
    assert.equal(shop.size, 'large');
    assert(isRegisteredTownPetShop(shop));
    assert(!isRegisteredTownPetShop({ ...shop, sourceVersion: '0'.repeat(64) }));
    assert(!isRegisteredTownPetShop({ ...shop, canonicalId: shop.canonicalId.replace(':large:', ':medium:') }));
    }
    const terms = offer(shop);
    assert.equal(shop.occupation, 'shopkeeper');
    assert.equal(petShopWares.find(row => row.policy === shop.stockPolicyRevision).item, livestockFeedItem);
    assert.deepEqual(deliveryStockForPolicy(shop.stockPolicyRevision), {
      canonicalId: shop.canonicalId, itemId: livestockFeedItem.id, capacity: 8,
    });
    assert.deepEqual(['buy', 'sell'].map(side => priceQuote({ ...terms, stock: 1, revision: 1, quantity: 1, side }, () => true).totalUnits), [120, 80]);
    assert.deepEqual([[0, 0], [0, 1], [1, 1], [1, 2], [7, 8], [8, 9]].map(([from, to]) => merchantRestockQuantity(terms, 0, from, to)), [0, 1, 0, 1, 1, 0]);
    assert(validRimecroftFeedBinding(scope, site, terms));
    for (const key of ['merchantId', 'itemId', 'stockPolicyRevision', 'placementVersion', 'catalogRevision', 'valuationRevision'])
      assert(!validRimecroftFeedBinding(scope, site, { ...terms, [key]: terms[key] + 'x' }));
    assert(!validRimecroftFeedBinding(scope, 'civ:surface-v1:179:1:4', terms));
  }
});

// Read an isolated copy of an actual installed shop ledger. Only the storage
// transport and the owned animal are controlled. No synthetic money, inventory,
// workdays, offers or sales are injected. Keep the browser evidence immutable.
test('one purchased feed nourishes an owned cow exactly once across an interrupted roster write', {
  skip: !process.env.PET_SHOP_PROOF && 'PET_SHOP_PROOF=completed civ-reviewed-general-store-browser output',
}, async t => {
  const read = name => readFile(resolve(process.env.PET_SHOP_PROOF, name), 'utf8');
  const receipt = JSON.parse(await read('job-ready-receipt.json'));
  const ledger = await read('ledger.json');
  assert.equal(createHash('sha256').update(ledger).digest('hex'), receipt.pins.ledger);
  const report = await read('report.json');
  assert.equal(createHash('sha256').update(report).digest('hex'), receipt.pins.report);
  assert.equal(JSON.parse(report).cold.ledgerSha256, receipt.pins.ledger);
  assert(receipt.installedFunctional && receipt.admitted === false);
  const shop = petShopSources.find(s => s.canonicalId === receipt.source && s.sourceVersion === receipt.version);
  assert(shop);
  const { site, seed, generator } = receipt.scope;
  const scope = { worldId: 'world:' + seed + ':' + site, profileId: generator, generation: 'combined-civ-placement-v1' };
  const aggregate = JSON.parse(ledger);
  assert.equal(aggregate.scope, JSON.stringify(Object.values(scope)));
  const { indexedDB, databases } = nativeJournalDatabases();
  const key = JSON.stringify(aggregate.scope);
  const profiles = new Map([[key, ledger]]);
  databases.set(GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, profiles]]));
  const readStock = () => readPrivateCreatureRoster({ indexedDB, scope, seed, isCurrent: () => true, merchantId: shop.canonicalId });
  const before = await readStock();
  assert(before.ok);
  assert.deepEqual(before.merchantOffer.terms, offer(shop));
  assert.deepEqual(before.inventory.stock, { [livestockFeedItem.id]: 1 });
  const world = { volume: () => 'clear', grounded: () => true, lineOfSight: () => true };
  const [x, y, z] = JSON.parse(report).plot.origin;
  const position = [x + .5, y + 2, z + .5];
  const engine = new MobEngine(world, seed), cow = engine.spawn('cow', position);
  assert(cow);
  const original = serializeRoster({ engine, companions: { checkpoint: () => ({ capacity: 2, slots: [] }) },
    animals: { checkpoint: () => [[cow, 'player']] } });
  const rows = new Map([['primary', original]]);
  let interrupt = true;
  const storage = { get length() { return rows.size; }, key: i => [...rows.keys()][i] ?? null, getItem: k => rows.get(k) ?? null,
    setItem(k, v) { if (interrupt && k === 'primary') throw Error('interrupted'); rows.set(k, v); }, removeItem: k => rows.delete(k) };
  const args = { indexedDB, scope, site, seed, storage, siteCurrent: () => true, primaryKey: 'primary', isCurrent: () => true,
    locks: { request: (name, { mode }, execute) => execute({ name, mode }) },
    validateRoster(raw) { restoreRoster(raw, world).engine.dispose(); return true; } };
  const target = { animalId: cow, ownerId: 'player', position, sourceRevision: 'roster-1' };
  const bound = await openSiteLivestockFeed(args);
  assert.equal(await bound.feed({ ...target, ownerId: 'other' }, () => target), 'foreign-target');
  assert.equal(profiles.get(key), ledger);
  assert.equal(await bound.feed(target, () => target), 'pending-roster');
  assert.equal(rows.get('primary'), original);
  bound.close();
  interrupt = false;
  const reopened = await openSiteLivestockFeed(args);
  assert.equal(await reopened.recover(), 'applied');
  const recovered = rows.get('primary');
  assert.equal(await reopened.recover(), 'none');
  assert.equal(rows.get('primary'), recovered);
  const final = JSON.parse(profiles.get(key));
  assert.deepEqual(final.receipts.slice(0, -1), aggregate.receipts);
  assert.equal(final.receipts.at(-1).request.source, 'livestock:feed-v1');
  assert.equal(final.revision, aggregate.revision + 1);
  const after = await readStock();
  assert(after.ok);
  assert.deepEqual(after.merchantAccount, before.merchantAccount);
  assert.equal(after.inventory.stock[livestockFeedItem.id], undefined);
  const restored = restoreRoster(recovered, world);
  assert.equal(restored.animals.careState(cow).graze, 120000);
  t.diagnostic(JSON.stringify({ source: shop.canonicalId, site, installedLedger: receipt.pins.ledger,
    paidFeed: 1, remainingFeed: 0, graze: 120000, revisions: [aggregate.revision, final.revision] }));
  restored.engine.dispose();
  engine.dispose();
  reopened.close();
});

test('Builder sources retain every exact fixture, display, door and counter', { skip: !process.env.BUILDER && 'BUILDER=pinned Builder checkout' }, async () => {
  const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
  const frozen = await openPinnedBuilderSources(process.env.BUILDER);
  const load = file => import(pathToFileURL(resolve(process.env.BUILDER, file)));
  const { createTradeFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const { createPlacementContract } = await load('src/building-pool/unified/placement.mjs');
  const face = ({ at: [x, y, z], orientation }, step = 1) => {
    const [dx, dz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][orientation];
    return [x + dx * step, y, z + dz * step];
  };
  for (const shop of petShopSources) {
    if(shop.size!=='large')continue;
    const { blueprint, foundations } = await frozen.inherited.inspectPlacementSource(shop.canonicalId, shop.sourceVersion);
    assert.equal(blueprint.title, shop.building);
    const proof = await prepareReviewedGeneralStore(blueprint, shop.sourceVersion);
    assert.equal(proof.authority, false);
    assert.equal(proof.role.occupation, 'shopkeeper');
    const stock = createTradeFixtureContract(blueprint, {
      sourceVersion: shop.sourceVersion, turns: 0, maxFoundationCells: foundations.length * 4,
    });
    assert.deepEqual(await reviewedGeneralStorePlacement(blueprint, shop.sourceVersion, stock, createPlacementContract), stock);
    assert.equal(await reviewedGeneralStorePlacement(blueprint, shop.sourceVersion, { ...stock, setbacks: 9 }, createPlacementContract), null);
    const authored = blueprint.voxels.filter(v => v.kind === 'fixture' || v.kind === 'decor');
    assert.equal(proof.role.fixtures.length, authored.length + 2 * shop.paired.doors.length);
    for (const v of authored) {
      const f = proof.role.fixtures.find(row => row.asset === v.material && row.at.join() === [v.x, v.y, v.z].join());
      assert(f);
      if (Number.isInteger(v.orientation)) assert.equal(f.orientation, v.orientation);
      if (v.material.startsWith('pack5:')) {
        assert.equal(f.authoredUse, v.role);
        if (v.physicalVariant) assert.equal(f.variant, v.physicalVariant);
      }
    }
    const counter = proof.choices.find(f => f.asset === 'pack5:086');
    const sale = proof.choices.find(f => f.asset === 'pack5:087' && ['sales-floor', 'display-shelves'].includes(f.authoredUse));
    assert.deepEqual(shop.publicCell, face(counter));
    assert.deepEqual(shop.route.at(-1), face(counter, -1));
    assert.deepEqual(shop.route[0], shop.key === 'willowpaw' ? [sale.at[0] + 1, sale.at[1], sale.at[2]] : face(sale));
    assert.equal(shop.manual14Rows, blueprint.voxels.filter(v => /^pack[14]:/.test(v.material)).length);
    const aisle = new Set(shop.route.map(cell => cell.join()));
    assert.equal(aisle.size, shop.route.length);
    assert.equal(shop.paired.publicCourses.length, 2);
    for (const { entry, route } of shop.paired.publicCourses) {
      assert.deepEqual(route[0], entry);
      assert.deepEqual(route.at(-1), shop.publicCell);
      assert(route.every(cell => !aisle.has(cell.join())));
    }
    const rotated = structuredClone(blueprint);
    rotated.voxels.find(v => v.material === 'pack5:087').orientation = 3;
    assert.equal(await prepareReviewedGeneralStore(rotated, shop.sourceVersion), null);
    const moved = structuredClone(blueprint);
    moved.voxels.find(v => v.material === 'pack5:086').x++;
    assert.equal(await prepareReviewedGeneralStore(moved, shop.sourceVersion), null);
    assert.equal(await prepareReviewedGeneralStore(blueprint, '0'.repeat(64)), null);
  }
});

test('Village sources retain every exact fixture, display, door and counter', { skip: !process.env.BUILDER && 'BUILDER=pinned Builder checkout' }, async () => {
  const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
  const frozen = await openPinnedBuilderSources(process.env.BUILDER);
  for (const shop of petShopSources.filter(s=>s.size==='medium'||s.key==='rimefin'||s.key==='fernmantle')) {
    const { blueprint } = await frozen.inherited.inspectPlacementSource(shop.canonicalId, shop.sourceVersion);
    assert.equal(blueprint.title, shop.building);
    const proof = await prepareReviewedGeneralStore(blueprint, shop.sourceVersion);
    assert.equal(proof.authority, false);
    assert.equal(proof.role.occupation, 'shopkeeper');
    for (const v of blueprint.voxels.filter(c => c.kind === 'fixture'))
      assert(proof.role.fixtures.some(f => f.asset === v.material && f.at.join() === [v.x, v.y, v.z].join()));
    const [x, y, z] = proof.choices.find(f => f.asset === 'pack5:086').at;
    assert.deepEqual(shop.publicCell, [x, y, z - 1]);
    assert.deepEqual(shop.route.at(-1), [x, y, z + 1]);
    if (shop.key === 'fernmantle') {
      assert.deepEqual([proof.skip, proof.moves, proof.supports], [[], [], []]);
      const supplies = proof.choices.find(f => f.authoredUse === 'supply-display');
      assert.deepEqual(supplies.at, [15, 2, 7]);
      assert.deepEqual(shop.route[0], [14, 2, 7]);
      assert.equal(shop.route.length, 10);
      const worker = new Set(shop.route.map(cell => cell.join()));
      assert.equal(worker.size, shop.route.length);
      assert.equal(shop.paired.publicCourses.length, 2);
      for (const {entry, route} of shop.paired.publicCourses) {
        const [col, y, z] = entry;
        assert.deepEqual(route.slice(0, 3), [entry, [col, y, z + 1], [col, y, z + 2]]);
        assert.deepEqual(route.slice(-4), [[8, y, 7], [8, y, 6], [7, y, 6], shop.publicCell]);
        assert(route.every(cell => !worker.has(cell.join())));
      }
    }
    const moved = structuredClone(blueprint);
    moved.voxels.find(v => v.material === 'pack5:086').x++;
    assert.equal(await prepareReviewedGeneralStore(moved, shop.sourceVersion), null);
    assert.equal(await prepareReviewedGeneralStore(blueprint, '0'.repeat(64)), null);
  }
});

test('Stonepaws preserves both east thresholds, the sales shelf and distinct customer and clerk aisles', {skip: !process.env.BUILDER && 'BUILDER=pinned Builder checkout'}, async () => {
  const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
  const frozen = await openPinnedBuilderSources(process.env.BUILDER);
  const load = file => import(pathToFileURL(resolve(process.env.BUILDER, file)));
  const { createTradeFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const { createPlacementContract } = await load('src/building-pool/unified/placement.mjs');
  const shop = petShopSources.find(s => s.key === 'stonepaws');
  const { blueprint, foundations } = await frozen.inherited.inspectPlacementSource(shop.canonicalId, shop.sourceVersion);
  const proof = await prepareReviewedGeneralStore(blueprint, shop.sourceVersion);
  assert.equal(proof.authority, false);
  assert.equal(proof.role.occupation, 'shopkeeper');
  assert.deepEqual([proof.skip, proof.moves, proof.supports], [[], [], []]);
  const original = createTradeFixtureContract(blueprint, {
    sourceVersion: shop.sourceVersion, turns: 0, maxFoundationCells: foundations.length * 4,
  });
  const fixed = await reviewedGeneralStorePlacement(blueprint, shop.sourceVersion, original, createPlacementContract);
  assert.deepEqual(fixed, { ...original, entrances: shop.paired.entrances });
  assert.equal(await reviewedGeneralStorePlacement(blueprint, shop.sourceVersion, { ...original, setbacks: 7 }, createPlacementContract), null);
  const doors = blueprint.openings.filter(o => o.doorSymbol === 'pack2:020');
  assert.equal(doors.length, 8);
  assert.deepEqual(proof.doors, doors.map(o => ({ at: [o.x,o.y,o.z], facing: o.intendedFacing, external: o.type === 'entrance' })));
  const fixtures = blueprint.voxels.filter(v => ['fixture', 'decor'].includes(v.kind));
  assert.equal(proof.role.fixtures.length, fixtures.length + 2 * doors.length);
  for (const v of fixtures) {
    const f = proof.role.fixtures.find(c => c.asset === v.material && c.at.join() === [v.x,v.y,v.z].join());
    assert(f);
    if (v.material.startsWith('pack5:')) assert.deepEqual([f.authoredUse, f.variant, f.orientation], [v.role, v.physicalVariant, 2]);
  }
  assert.deepEqual(proof.choices.find(f => f.authoredUse === 'sales-floor').at, [36,2,23]);
  assert.deepEqual(shop.route[0], [36,2,22]);
  assert.deepEqual(shop.route.at(-1), [32,2,10]);
  assert.deepEqual(shop.publicCell, [32,2,8]);
  const clerk = new Set(shop.route.map(p => p.join()));
  assert.equal(clerk.size, 17);
  assert(clerk.has('33,2,15'));
  for (const {entry, route} of shop.paired.publicCourses) {
    assert.deepEqual(route[0], entry);
    assert.deepEqual(route.at(-1), shop.publicCell);
    assert(route.some(p => p.join() === '34,2,15'));
    assert(route.every(p => !clerk.has(p.join())));
  }
  const moved = structuredClone(blueprint);
  moved.voxels.find(v => v.material === 'pack5:086').x++;
  assert.equal(await prepareReviewedGeneralStore(moved, shop.sourceVersion), null);
  assert.equal(await prepareReviewedGeneralStore(blueprint, '0'.repeat(64)), null);
});
