import test from 'node:test';
import assert from 'node:assert/strict';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {barnProductionForStockPolicy,grainBarnForStockPolicy,merchantRestockQuantity,planCommerceSettlement} from '../src/age-of-discovery/commerce-settlement.mjs';
import {rimecroftFeedTerms} from '../src/civilization/rimecroft-feed-commerce.mjs';
import {privateInventoryItems} from '../src/age-of-integration/private-inventory-ports.mjs';
const t=rimecroftFeedTerms;
test('approved exact Rimecroft stock starts zero, one feed per shift, eight finite paid deliveries',()=>{
 const p=barnProductionForStockPolicy(t.stockPolicyRevision);
 assert.deepEqual(p,{canonicalId:t.merchantId,itemId:'artifice:material:livestock-feed',capacity:8,foundingLots:8});
 assert.equal(t.stock,0);
 assert.equal(privateInventoryItems.filter(item=>item.id===t.itemId).length,1);
 assert.equal(t.stockCapacity,8);
 assert.deepEqual([[0,0],[0,1],[0,8],[7,8],[8,9]].map(([prior,next])=>merchantRestockQuantity(t,0,prior,next)),[0,1,8,1,0]);
 assert.equal(merchantRestockQuantity(t,8,7,8),0);
 assert.equal(grainBarnForStockPolicy(t.stockPolicyRevision),undefined);
 const whitehook='adventure:ad6:r1-farm-barn-snow-small-003-grain-v1';
 assert.equal(barnProductionForStockPolicy(whitehook).itemId,'artifice:material:threshed-grain');
 for(const s of ['buy','sell'])assert.equal(priceQuote({...t,stock:1,revision:1,quantity:1,side:s},()=>true).totalUnits,s==='buy'?120:80);
});
test('stock settlement produces actual debit/credit on both sides; foreign quote and unstaffed or empty sale refuse',()=>{
 const scope={worldId:'world:42',profileId:'snow',generation:'test',actorId:'civ-builder'};
 function attempt(side,over={}){
   const units=side==='buy'?120:80;
   const q={...t,side,stock:1,revision:1,quantity:1};
   const frame={...t,scope,quoteInput:q,accessId:'counter',mode:'survival',active:true,inReach:true,authorized:true,
     aggregateRevision:1,balance:1000,merchantFunds:1000,inventoryQuantity:1,inventoryCapacity:32,...over};
   const request={...q,scope,attemptId:'feed-1',expectedAggregateRevision:1,expectedStockRevision:1,
    expectedCatalogRevision:t.catalogRevision,expectedValuationRevision:t.valuationRevision,expectedStockPolicyRevision:t.stockPolicyRevision,
    expectedCurrencyRef:t.currencyRef,expectedTotalUnits:units};
   return planCommerceSettlement(request,frame,()=>true);
 }
 const buy=attempt('buy').plan,sell=attempt('sell').plan;
 assert.deepEqual([buy.playerCurrencyDelta,buy.playerItemDelta,buy.merchantStockDelta],[-120,1,-1]);
 assert.deepEqual([sell.playerCurrencyDelta,sell.playerItemDelta,sell.merchantStockDelta],[80,-1,1]);
 assert.equal(attempt('buy',{authorized:false}).ok,false);
 assert.equal(attempt('sell',{inventoryQuantity:0}).ok,false);
 assert.equal(attempt('buy',{stockPolicyRevision:'wrong'}).ok,false);
});
