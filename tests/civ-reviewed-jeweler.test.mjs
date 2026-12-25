import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedJewelerWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';

const jewelers=generalStoreSources.filter(s=>s.category==='jeweler');
test('a small Desert jeweler sells Ochrefacet\'s approved strand at 120/80, one for each finished workday',()=>{
  assert(jewelers.length&&jewelers.length===reviewedJewelerWares.length);
  const ochrefacet=originalShopWares.find(w=>w.canonicalId==='r2:jeweler:desert:medium:04'),approved=deliveryStockForPolicy(ochrefacet.policy);
  for(const s of jewelers){
    const ware=reviewedJewelerWares.find(w=>w.canonicalId===s.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    assert.equal(ware.item,ochrefacet.item);assert.notEqual(ware.policy,ochrefacet.policy);
    assert.deepEqual(delivery,{...approved,canonicalId:s.canonicalId});assert.equal(delivery.itemId,s.itemId);
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,1,1,0]);
  }
});
test('the exact frozen jeweler binds its counter, displays and lapidary tables; a changed or inert source is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const s of jewelers){
    const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion),bound=await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    assert.equal(bound.authority,false);assert.deepEqual([bound.role.displayName,bound.role.occupation],['Jeweler','jeweler']);
    // The game's own aisle rule picks the same directions from the frozen source.
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    assert.deepEqual(bound.choices.map(({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation]).sort(),
      stock.map(({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation]).sort());
    assert.deepEqual(bound.role.publicCell,stock.find(c=>c.asset==='pack5:086').aisle);
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>v.role==='lapidary-table').x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
    assert(blueprint.voxels.every(v=>!v.noGameplayPower));
  }
});
