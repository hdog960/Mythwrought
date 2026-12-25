import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedSnowTailorWares,reviewedTailorWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';

const tailors=generalStoreSources.filter(s=>s.category==='tailor');
test('a reviewed tailor sells one already approved robe at 120/80 and only finished workdays stock it',()=>{
  const sandhem=originalShopWares.find(w=>w.canonicalId==='r2:tailor:desert:large:03'),robes=tailors.filter(s=>s.finiteDelivery);
  assert(robes.length&&robes.length===reviewedTailorWares.length&&tailors.length===robes.length+reviewedSnowTailorWares.length);
  for(const s of robes){
    const ware=reviewedTailorWares.find(w=>w.canonicalId===s.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    assert.equal(ware.item,sandhem.item);assert.equal(ware.policy,s.stockPolicyRevision);assert.notEqual(ware.policy,sandhem.policy);
    assert.deepEqual(delivery,{canonicalId:s.canonicalId,itemId:sandhem.item.id,capacity:8});
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,1,1,0]);
    assert.equal(s.worker.occupation,'tailor');
  }
});
test('a Snow tailor sells the approved winter coat on its approved daily supply, under its own policy',()=>{
  const lodge=originalShopWares.find(w=>w.item.id==='artifice:material:wool-winter-coat'&&!w.canonicalId.startsWith('r2:tailor:')),{merchantId:stall,...approved}=deliveryStockForPolicy(lodge.policy);assert(stall);
  for(const ware of reviewedSnowTailorWares){
    const s=tailors.find(t=>t.canonicalId===ware.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    assert.equal(ware.item,lodge.item);assert.equal(ware.policy,s.stockPolicyRevision);assert.notEqual(ware.policy,lodge.policy);
    assert.deepEqual(delivery,{...approved,canonicalId:s.canonicalId});assert.deepEqual([delivery.itemId,delivery.capacity,delivery.dailyTopUp,s.biome],[s.itemId,8,true,'snow']);
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[3,1,1],[3,1,2]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,8,0,5]);
  }
});
test('the exact frozen tailor binds its counter, displays, workroom and doors; any changed source is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const s of tailors){
    const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion),bound=await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    assert.equal(bound.authority,false);assert.deepEqual([bound.role.displayName,bound.role.occupation,bound.doors?.length??1],['Tailor','tailor',s.paired?2:1]);
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    const pose=({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation];assert.deepEqual(bound.choices.map(pose).sort(),stock.map(pose).sort());
    assert.deepEqual(bound.role.publicCell,stock.find(c=>c.asset==='pack5:086').aisle);
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>v.role===s.workstations[0].role).x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
  }
});
