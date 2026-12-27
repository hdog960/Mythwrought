import test from 'node:test';
import assert from 'node:assert/strict';
import { arcaneShops, arcaneWares } from '../src/civilization/original-arcane-retail.mjs';
import { generalStoreSources, prepareReviewedGeneralStore } from '../src/civilization/original-general-store.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { originalShopWares } from '../src/civilization/original-shop-wares.mjs';
import { privateInventoryItems, privateCommerceInventoryCapacity, emptyStarterInventory } from '../src/age-of-integration/private-inventory-ports.mjs';
import { deliveryStockForPolicy, merchantRestockQuantity, allowsRegisteredMerchantWare } from '../src/age-of-discovery/commerce-settlement.mjs';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { redwashTerms } from '../src/civilization/redwash-stock-commerce.mjs';
import { reviewedGeneralStoreSourceForPlot } from '../src/civilization/ordinary-reviewed-general-store.mjs';

test('arcane shelves reuse existing items without duplicate inventory entries or shared merchant ledgers', () => {
  assert.equal(arcaneShops.length, arcaneWares.length);
  assert.deepEqual(new Set(arcaneShops.map(s => s.category)), new Set(['potion-shop', 'magic-shop']));
  for (const s of arcaneShops) {
    const rows = originalShopWares.filter(w => w.policy === s.stockPolicyRevision || w.canonicalId === s.canonicalId);
    assert.equal(rows.length, 1);
    assert.deepEqual(privateInventoryItems.filter(i => i.id === s.itemId), [rows[0].item]);
    assert.equal(privateCommerceInventoryCapacity(emptyStarterInventory, s.itemId, true), rows[0].item.stackMax);
    assert.equal(privateCommerceInventoryCapacity(emptyStarterInventory, s.itemId), undefined);
    assert.equal(rows[0].item.name, s.category === 'potion-shop' ? 'Meadow Dawn Dew' : 'Cliff Light Dust');
    assert.deepEqual(deliveryStockForPolicy(s.stockPolicyRevision), {
      canonicalId: s.canonicalId, itemId: s.itemId, capacity: 8, dailyTopUp: true,
    });
    const offer = { ...redwashTerms, merchantId: s.canonicalId, itemId: s.itemId,
      stockPolicyRevision: s.stockPolicyRevision, stockCapacity: 8, stock: 7, quantity: 1, revision: 0 };
    assert(allowsRegisteredMerchantWare(offer));
    assert(!allowsRegisteredMerchantWare({ ...offer, itemId: arcaneShops.find(r => r.category !== s.category).itemId }));
    assert.deepEqual(['buy','sell'].map(side => priceQuote({ ...offer, side }, () => true).unitUnits), [120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[7,1,1],[7,1,2],[8,2,3]].map(args => merchantRestockQuantity(offer,...args)), [0,8,0,1,0]);
  }
});

test('only registered turn-zero Alpha sources can reach arcane counter preparation', async () => {
  for (const source of arcaneShops) {
    const { canonicalId, sourceVersion, category, biome, extents } = source;
    const plot = { canonicalId, sourceVersion, turns: 0 };
    assert(allowsNewAlphaBuilding(plot));
    assert.equal(generalStoreSources.filter(s => s.key === source.key).length, 1);
    assert.equal(reviewedGeneralStoreSourceForPlot(plot), source);
    assert.equal(reviewedGeneralStoreSourceForPlot({ ...plot, turns: 1 }), undefined);
    assert.equal(reviewedGeneralStoreSourceForPlot({ ...plot, sourceVersion: 'a'.repeat(64) }), undefined);
    const altered = { id: canonicalId, category, biome, size: source.size ?? 'small', extents, voxels: [] };
    assert.equal(await prepareReviewedGeneralStore(altered, sourceVersion), null);
    assert.equal(await prepareReviewedGeneralStore({ ...altered, category: 'general-store' }, sourceVersion), null);
  }
});

test('original arcane shop routes preserve their fixtures and clear both doors', () => {
  const first = arcaneShops.filter(s=>['whitecap','starbark','thistleford','stonewhisper','starfrost','starling'].includes(s.key));
  assert.equal(first.length,6);
  for (const source of first) {
    const occupied = new Set([...source.workstations, ...(source.arcaneFixtures ?? []),
      ...(source.paired?.choices ?? [])].map(f => f.at.join()));
    for (const [x,,z] of source.lanternMoves) occupied.add([x,2,z].join());
    const check = course => {
      for (const [i,cell] of course.entries()) {
        assert(!occupied.has(cell.join()));
        if (i) assert.equal(cell.reduce((distance,n,j) => distance + Math.abs(n-course[i-1][j]),0),1);
      }
    };
    check(source.route);
    assert.deepEqual(source.route.at(-1),source.publicCell.map((n,i) => i === 2 ? n+2 : n));
    assert.equal(source.paired.publicCourses.length,2);
    for (const { entry, route } of source.paired.publicCourses) {
      assert.deepEqual(route[0],entry);
      assert.deepEqual(route.at(-1),source.publicCell);
      check(route);
    }
    const cauldrons = source.arcaneFixtures?.filter(f => f.asset === 'pack5:089') ?? [];
    if (source.category === 'potion-shop') {
      assert.equal(cauldrons.length,1);
      assert.equal(cauldrons[0].variant,'iron-tripod-cauldron');
      assert.match(cauldrons[0].authoredUse,/^unlit-/);
    } else assert.equal(cauldrons.length,0);
  }
});

test('all arcane shop routes preserve their fixtures and clear every declared entrance', () => {
  for (const source of arcaneShops) {
    const occupied = new Set([...(source.workstations ?? []), ...(source.arcaneFixtures ?? []),
      ...(source.paired?.choices ?? [])].map(f => f.at.join()));
    for (const [x,,z] of source.lanternMoves ?? []) occupied.add([x,2,z].join());
    const check = course => {
      for (const [i,cell] of course.entries()) {
        assert(!occupied.has(cell.join()));
        if (i) assert.equal(cell.reduce((distance,n,j) => distance + Math.abs(n-course[i-1][j]),0),1);
      }
    };
    check(source.route);
    const station = source.route.at(-1);
    assert.equal(station[1],source.publicCell[1]);
    assert.equal(Math.abs(station[0]-source.publicCell[0])+Math.abs(station[2]-source.publicCell[2]),2);
    const courses = source.paired?.publicCourses ?? [{entry:source.entrance, route:[source.entrance, ...source.customerCourse]}];
    assert.equal(courses.length,source.paired ? 2 : 1);
    for (const { entry, route } of courses) {
      assert.deepEqual(route[0],entry);
      assert.deepEqual(route.at(-1),source.publicCell);
      check(route);
    }
    const apparatus = source.arcaneFixtures?.filter(f => f.asset === 'pack5:089') ?? [];
    const expected = {
      cliffroot:['alchemists-spiral-stand'],
      duskbrook:['alchemists-spiral-stand'], whitecap:['iron-tripod-cauldron'], thistleford:['iron-tripod-cauldron'],
      ironpine:['iron-tripod-cauldron'], wintervale:['iron-tripod-cauldron'],
      'moonmoss-alchemy':['iron-tripod-cauldron'], highrock:['iron-tripod-cauldron'], frostglass:['alchemists-spiral-stand'],
    };
    assert.deepEqual(apparatus.map(f=>f.variant),expected[source.key] ?? []);
    if (source.key === 'cliffroot') {
      assert.deepEqual(apparatus, [{at:[36,2,29],asset:'pack5:089',variant:'alchemists-spiral-stand',orientation:0,authoredUse:'inert-distiller'}]);
    } else assert.ok(apparatus.every(f=>/^(unlit-|cold-apparatus|cold-cauldron$|unpowered-)/.test(f.authoredUse)));
  }
});
