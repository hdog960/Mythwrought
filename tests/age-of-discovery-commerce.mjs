import {test} from 'node:test';
import assert from 'node:assert/strict';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
function testPrice(assert){
 const q={side:"buy",itemId:"fixture:material",merchantId:"fixture:merchant",revision:2,quantity:3,stock:5,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000};
 const check=v=>priceQuote(v,()=>true);
 assert(!priceQuote(q,()=>false).ok,"unverified");
 assert(check(q).totalUnits===360,"buy");
 assert(check({...q,side:"sell"}).totalUnits===240,"sell");
 assert(!check({...q,stock:2}).ok,"stock");
 assert(!check({...q,side:"sell",stock:998}).ok,"stock cap");
 assert(!check({...q,baseUnits:Number.MAX_SAFE_INTEGER}).ok,"overflow");
 assert(!check({...q,quantity:-1}).ok,"invalid qty");
 assert(!check({...q,conditionBps:0}).ok,"invalid condition");
 assert(check({...q,regionBps:15000}).unitUnits===180,"region");
 assert(check({...q,conditionBps:5000}).unitUnits===60,"condition");
 assert(check({...q,rarityBps:20000}).unitUnits===240,"rarity");
 assert(check({...q,baseUnits:1,quantity:1}).unitUnits===2,"buy rounding");
 assert(!check({...q,side:"sell",baseUnits:1}).ok,"zero sell");
}
test('AD5/6 controlled price inputs',()=>testPrice((ok,msg)=>assert.ok(ok,msg)));
