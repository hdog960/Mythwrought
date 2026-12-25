import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedTailorWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';

const tailors=generalStoreSources.filter(s=>s.category==='tailor');
test('a reviewed tailor sells one already approved robe at 120/80 and only finished workdays stock it',()=>{
  assert(tailors.length&&tailors.length===reviewedTailorWares.length);
  const sandhem=originalShopWares.find(w=>w.canonicalId==='r2:tailor:desert:large:03');
  for(const s of tailors){
    const ware=reviewedTailorWares.find(w=>w.canonicalId===s.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    assert.equal(ware.item,sandhem.item);assert.equal(ware.policy,s.stockPolicyRevision);assert.notEqual(ware.policy,sandhem.policy);
    assert.deepEqual(delivery,{canonicalId:s.canonicalId,itemId:sandhem.item.id,capacity:8});
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,1,1,0]);
    assert.equal(s.worker.occupation,'tailor');
  }
});
test('the exact frozen tailor binds its counter, displays, workroom and two doors; any changed source is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const s of tailors){
    const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion),bound=await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    assert.equal(bound.authority,false);assert.deepEqual([bound.role.displayName,bound.role.occupation,bound.doors.length],['Tailor','tailor',2]);
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    assert.deepEqual(bound.choices,stock.map(({at,asset,variant,orientation,authoredUse})=>({at,asset,variant,orientation,authoredUse})));
    assert.deepEqual(bound.role.publicCell,stock.find(c=>c.authoredUse==='service-counter').aisle);
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>v.role==='cutting-table').x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
  }
});
