import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedButcherWares,villageButcherWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';

const butchers=generalStoreSources.filter(s=>s.category==='butcher');
test('a double-door butcher sells the approved Salted Provisions at 120/80, one lot for each finished workday',()=>{
  assert(butchers.length&&butchers.length===reviewedButcherWares.length);
  const carmineford=originalShopWares.find(w=>w.canonicalId==='r2:butcher:desert:large:03'),approved=deliveryStockForPolicy(carmineford.policy);
  const policies=[carmineford,...villageButcherWares,...reviewedButcherWares].map(w=>w.policy);assert.equal(new Set(policies).size,policies.length);
  for(const s of butchers){
    const ware=reviewedButcherWares.find(w=>w.canonicalId===s.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    assert.equal(ware.item,carmineford.item);assert.equal(ware.policy,s.stockPolicyRevision);
    assert.deepEqual(delivery,{...approved,canonicalId:s.canonicalId});assert.deepEqual([delivery.itemId,s.dailyTopUp],[s.itemId,false]);
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,1,1,0]);
  }
});
test('each exact frozen butcher binds its own counters, trays, tables, crates, floor and both doors; a changed source is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const s of butchers){
    const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion),bound=await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    assert.equal(bound.authority,false);assert.deepEqual([bound.role.displayName,bound.role.occupation,bound.doors.length],['Butcher','butcher',2]);
    // The game's own aisle rule picks the same counters and trays from the frozen source.
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    const pose=({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation];assert.deepEqual(bound.choices.map(pose).sort(),stock.map(pose).sort());
    assert.deepEqual(bound.role.publicCell,stock.find(c=>c.asset==='pack5:086').aisle);
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    // Some originals name native wood for their floor. The worker's floor check has to expect exactly what the source mounts.
    const native=new Map((blueprint.nativeMaterialOverrides??[]).map(({at,asset})=>[at.join(),asset])),floors=new Set(blueprint.voxels.filter(v=>v.kind==='floor').map(v=>native.get([v.x,v.y,v.z].join())??v.material));
    assert.deepEqual([...floors],[s.floor===4?'live:wood':'pack2:013']);
    // The worker starts beside an authored work table and never crosses the customer's cell or a street door.
    assert(s.workstations.some(w=>/table/.test(w.role)&&Math.abs(w.at[0]-s.route[0][0])+Math.abs(w.at[2]-s.route[0][2])===1));
    assert(s.route.every(p=>![s.publicCell,...s.paired.entrances.map(e=>e.at)].some(q=>q.join()===p.join())));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>v.role===s.workstations[0].role).x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
  }
});
