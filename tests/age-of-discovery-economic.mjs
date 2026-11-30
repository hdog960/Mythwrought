import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessTradeRoute,classifyEconomicActivity} from '../src/age-of-discovery/economic-progression.mjs';
function tests(assert){
 const q={side:"buy",itemId:"fixture:item",merchantId:"m1",revision:2,quantity:2,stock:5,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000};
 const s={...q,side:"sell",merchantId:"m2",revision:3,stock:1,regionBps:20000};
 const c={currencyRef:"fixture:currency",sameCurrency:true,availablePlayerFunds:1000,destinationMerchantFunds:1000,destinationStockCapacity:8,travelCostUnits:20,sourceStockRevision:2,destinationStockRevision:3};
 const check=(a=q,b=s,k=c)=>assessTradeRoute(a,b,k,()=>true);
 assert(check().estimatedProfitUnits===60,"finite route profit");
 assert(check().guaranteedProfit===false&&check().requiresRequote,"requote");
 assert(!check(q,{...s,merchantId:"m1"}).ok,"same merchant arbitrage");
 assert(!check(q,s,{...c,destinationMerchantFunds:319}).ok,"merchant funds");
 assert(!check(q,s,{...c,destinationStockCapacity:2}).ok,"stock cap");
 assert(!check(q,s,{...c,availablePlayerFunds:259}).ok,"travel cost");
 assert(!check(q,s,{...c,sameCurrency:false}).ok,"currency mismatch");
 assert(!check(q,{...s,revision:4}).ok,"stale");
 assert(check(q,{...s,regionBps:10000}).estimatedProfitUnits===-100,"negative route");
 const r={id:"r1",semanticId:"a1",scope:{worldId:"w",profileId:"p",generation:"g",actorId:"a"},committed:true,reviewOnly:false,revision:1,kind:"fishing"};
 assert(classifyEconomicActivity(r,()=>true).category==="gathering","fishing");
 assert(classifyEconomicActivity({...r,kind:"husbandry"},()=>true).category==="renewable-production","husbandry");
 assert(!classifyEconomicActivity({...r,kind:"trade"},()=>true).eligibleForAcquisitionReview,"trade not acquisition");
 assert(!classifyEconomicActivity({...r,reviewOnly:true},()=>true).ok,"review only");
 assert(!classifyEconomicActivity(r,()=>false).ok,"owner denied");
}
test('bounded trade opportunities and activity provenance',()=>tests((ok,msg)=>assert.ok(ok,msg)));
