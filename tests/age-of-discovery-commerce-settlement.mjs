import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planCommerceSettlement} from '../src/age-of-discovery/commerce-settlement.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const q={side:"buy",itemId:"fixture:item",merchantId:"fixture:m",revision:2,quantity:3,stock:5,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000};
 const f={scope,accessId:"fixture:access",currencyRef:"fixture:currency",catalogRevision:"c1",valuationRevision:"v1",stockPolicyRevision:"s1",mode:"survival",active:true,inReach:true,authorized:true,aggregateRevision:5,stockCapacity:8,balance:1000,merchantFunds:1000,inventoryQuantity:4,inventoryCapacity:10,quoteInput:q};
 const r={scope,attemptId:"a1",itemId:q.itemId,merchantId:q.merchantId,side:q.side,quantity:q.quantity,expectedAggregateRevision:5,expectedStockRevision:2,expectedCatalogRevision:"c1",expectedValuationRevision:"v1",expectedStockPolicyRevision:"s1",expectedCurrencyRef:"fixture:currency",expectedTotalUnits:360};
 const run=(req=r,frame=f)=>planCommerceSettlement(req,frame,()=>true);
 const b=run();assert(b.ok,"buy proposal");assert(b.plan.playerCurrencyDelta===-360&&b.plan.merchantCurrencyDelta===360,"currency conservation");assert(b.plan.playerItemDelta===3&&b.plan.merchantStockDelta===-3,"item conservation");assert(f.balance===1000,"pure");
 assert(!run(r,{...f,balance:359}).ok,"funds");assert(!run(r,{...f,inventoryCapacity:6}).ok,"capacity");assert(!run(r,{...f,quoteInput:{...q,stock:2}}).ok,"stock");
 assert(!run(r,{...f,aggregateRevision:6}).ok,"stale aggregate");assert(!run(r,{...f,stockPolicyRevision:"s2"}).ok,"stale stock policy");
 assert(!run({...r,expectedTotalUnits:359}).ok,"price changed");assert(!run(r,{...f,mode:"creative"}).ok,"creative");assert(!run(r,{...f,authorized:false}).ok,"access");
 assert(!run(r,{...f,scope:{...scope,actorId:"b"}}).ok,"cross actor");
 assert(!planCommerceSettlement(r,f,()=>false).ok,"unverified");
 const sell={...r,side:"sell",expectedTotalUnits:240}, sf={...f,quoteInput:{...q,side:"sell"}};
 const s=run(sell,sf);assert(s.ok&&s.plan.playerCurrencyDelta===240&&s.plan.merchantStockDelta===3,"sell");
 assert(!run(sell,{...sf,merchantFunds:239}).ok,"merchant funds");
 assert(!run(sell,{...sf,inventoryQuantity:2}).ok,"item funds");assert(!run(sell,{...sf,stockCapacity:7}).ok,"merchant stock cap");
 assert(!run(sell,{...sf,balance:Number.MAX_SAFE_INTEGER}).ok,"overflow");
 assert(!run(r,{...f,merchantFunds:Number.MAX_SAFE_INTEGER}).ok,"merchant overflow");
 assert(b.plan.expectedAggregateRevision===5&&b.plan.expectedStockRevision===2,"revision fences");
}
test('controlled atomic trade proposals',()=>tests((ok,msg)=>assert.ok(ok,msg)));
