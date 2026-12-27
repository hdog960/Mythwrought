import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedJewelerWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';

const jewelers=generalStoreSources.filter(s=>s.category==='jeweler');
test('a Desert jeweler sells Ochrefacet\'s approved strand at 120/80, one for each finished workday',()=>{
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
    if(s.canonicalId==='r2:jeweler:desert:small:04'){
      // Only the resident trades. The two Wave 4 furniture pieces stay inert.
      assert.equal(s.sourceVersion,'96223152e4f27ab60da5a08fbc44dcf19da6c6b4b1ec2db50636d60e84bfb21e');
      const {getShopFixture}=await import('../src/block-packs/pack-5/shop-workshop.mjs');
      const props=blueprint.voxels.filter(v=>v.kind==='fixture');
      assert.deepEqual(props.map(v=>[v.x,v.y,v.z,v.purpose,v.material,v.noGameplayPower]),[
        [12,2,6,'w4-jeweler-record-shelf','pack5:086',true],
        [6,2,13,'w4-jeweler-dry-worktable','pack5:086',true],
      ]);
      assert.deepEqual(bound.choices.map(c=>[c.at,c.asset,c.variant,c.orientation]),[
        [[12,2,6],'pack5:086','ledger-service',2],[[6,2,13],'pack5:086','ledger-service',2]
      ]);
      const ledger=getShopFixture('pack5:086','ledger-service');
      assert.deepEqual([ledger.inventory,ledger.trade,ledger.crafting],[false,false,false]);
      const within=(use,[x,,z])=>blueprint.rooms.some(({uses,bounds:r})=>
        uses.includes(use)&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);
      assert(within('service-counter',bound.choices[1].at));
      assert(within('jewelry-display',bound.role.route[0]));
      assert.deepEqual(bound.role.publicCell,[6,2,12]);
      assert.deepEqual(bound.role.route.at(-1),[6,2,14]);
      const moved=structuredClone(blueprint);
      moved.voxels.find(v=>v.purpose==='w4-jeweler-dry-worktable').x--;
      assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);
      assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
      continue;
    }
    // The game's own aisle rule picks the same directions from the frozen source.
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    assert.deepEqual(bound.choices.map(({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation]).sort(),
      stock.map(({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation]).sort());
    assert.deepEqual(bound.role.publicCell,stock.find(c=>c.asset==='pack5:086').aisle);
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>v.role===(s.key==='sandglass'?'lapidary-bench':'lapidary-table')).x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
    assert(blueprint.voxels.every(v=>!v.noGameplayPower));
  }
});
