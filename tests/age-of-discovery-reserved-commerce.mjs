import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedTrade} from '../src/age-of-discovery/reserved-commerce.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 let raw,bad=false,mutate=false;
 const req=(source,attemptId,expectedRevision,evidence="controlled")=>({actorId,source,sourceRevision:"r1",attemptId,expectedRevision,evidence});
 const trade=req("fixture:trade","t1",1,"exact quote"),pending={scope,quoteId:"fixture:q",pendingRevision:"p1",request:trade};
 const frame=s=>{const x=JSON.parse(s);return {scope:full,accessId:"fixture:access",currencyRef:"fixture:currency",catalogRevision:"c1",valuationRevision:"v1",stockPolicyRevision:"s1",mode:"survival",active:true,inReach:true,authorized:true,aggregateRevision:1,stockCapacity:10,balance:x.wallet,merchantFunds:x.merchant,inventoryQuantity:x.items,inventoryCapacity:10,quoteInput:{side:"buy",itemId:"fixture:item",merchantId:"fixture:merchant",revision:0,quantity:2,stock:x.stock,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000}}};
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{pendingTrade:null},wallet:1000,merchant:1000,items:2,stock:8}),validateState:s=>{try{return JSON.parse(s).wallet>=0}catch{return false}},verifyReservation:(q,p)=>{if(mutate)p.request.evidence="changed";return true},reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,readCommerceFrame:frame,resolveCommerceRequest:()=>({scope:full,attemptId:"t1",itemId:"fixture:item",merchantId:"fixture:merchant",side:"buy",quantity:2,expectedAggregateRevision:1,expectedStockRevision:0,expectedCatalogRevision:"c1",expectedValuationRevision:"v1",expectedStockPolicyRevision:"s1",expectedCurrencyRef:"fixture:currency",expectedTotalUnits:240}),verifyCommerce:()=>true,applyCommerce:(s,v)=>{const x=JSON.parse(s);return JSON.stringify({...x,wallet:x.wallet+v.playerCurrencyDelta,merchant:x.merchant+v.merchantCurrencyDelta,items:x.items+v.playerItemDelta,stock:x.stock+v.merchantStockDelta+(bad?1:0)})},verifyCommerceEffect:(a,b,v)=>{const x=JSON.parse(a),y=JSON.parse(b);return y.wallet-x.wallet===v.playerCurrencyDelta&&y.merchant-x.merchant===v.merchantCurrencyDelta&&y.items-x.items===v.playerItemDelta&&y.stock-x.stock===v.merchantStockDelta},tradeClaim:()=>"fixture:settled",plan:(q,s)=>q.source==="fixture:reserve"?planPendingReservation(q,s,pending,host):q.source==="fixture:trade"?planReservedTrade(q,s,host):{claim:"fixture:other",state:s,outcome:"unrelated"}};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const commit=q=>transition(raw,{kind:"commit",request:q},host);
 assert(!commit({...trade,expectedRevision:0}).next,"no reservation");
 mutate=true;assert(!commit(req("fixture:reserve","r",0)).next,"mutation denied");mutate=false;
 const reserve=commit(req("fixture:reserve","r",0));assert(reserve.result.ok,"reservation");raw=reserve.next;
 const saved=raw;
 bad=true;assert(!commit(trade).next,"incorrect effect denied");bad=false;
 assert(!commit({...trade,evidence:"different"}).next,"changed exact request");
 const c=commit(trade);assert(c.result.ok,"actual trade plan commit");raw=c.next;
 const x=JSON.parse(JSON.parse(raw).state);assert(x.wallet===760&&x.merchant===1240&&x.items===4&&x.stock===6,"four deltas");assert(x.wallet+x.merchant===2000&&x.items+x.stock===10,"conservation");assert(commit(trade).result.replayed,"replay");
 raw=saved;const inter=commit(req("fixture:other","o",1));assert(inter.result.ok,"intervening commit");raw=inter.next;assert(!commit(trade).next,"stale reserved trade");assert(!commit({...trade,expectedRevision:2}).next,"no silent rebase");assert(JSON.parse(JSON.parse(raw).state).wallet===1000,"no debit");
}
