import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedTrade} from '../src/age-of-discovery/reserved-commerce.mjs';
import {planPendingClear} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {createAdventureCommitGuard} from '../src/age-of-discovery/adventure-commit-guard.mjs';
import {planAtomicTradeCancellation} from '../src/age-of-discovery/atomic-trade-cancellation.mjs';
import {createHealthReservationHost} from '../src/age-of-integration/health-reservation.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 let raw,bad=false,mutate=false;
 const req=(source,attemptId,expectedRevision,evidence="controlled")=>({actorId,source,sourceRevision:"r1",attemptId,expectedRevision,evidence});
 const trade=req("fixture:trade","t1",1,"exact quote"),pending={actionKind:"trade",scope,quoteId:"fixture:q",pendingRevision:"p1",request:trade};
 const frame=s=>{const x=JSON.parse(s);return {scope:full,accessId:"fixture:access",currencyRef:"fixture:currency",catalogRevision:"c1",valuationRevision:"v1",stockPolicyRevision:"s1",mode:"survival",active:true,inReach:true,authorized:true,aggregateRevision:1,stockCapacity:10,balance:x.wallet,merchantFunds:x.merchant,inventoryQuantity:x.items,inventoryCapacity:10,quoteInput:{side:"buy",itemId:"fixture:item",merchantId:"fixture:merchant",revision:0,quantity:2,stock:x.stock,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000}}};
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{pendingTrade:null},wallet:1000,merchant:1000,items:2,stock:8,health:{healthRevision:"r1"},healthPending:null}),validateState:s=>{try{return JSON.parse(s).wallet>=0}catch{return false}},verifyReservation:(q,p)=>{if(mutate)p.request.evidence="changed";return true},reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,readCommerceFrame:frame,resolveCommerceRequest:()=>({scope:full,attemptId:"t1",itemId:"fixture:item",merchantId:"fixture:merchant",side:"buy",quantity:2,expectedAggregateRevision:1,expectedStockRevision:0,expectedCatalogRevision:"c1",expectedValuationRevision:"v1",expectedStockPolicyRevision:"s1",expectedCurrencyRef:"fixture:currency",expectedTotalUnits:240}),verifyCommerce:()=>true,applyCommerce:(s,v)=>{const x=JSON.parse(s);return JSON.stringify({...x,wallet:x.wallet+v.playerCurrencyDelta,merchant:x.merchant+v.merchantCurrencyDelta,items:x.items+v.playerItemDelta,stock:x.stock+v.merchantStockDelta+(bad?1:0)})},verifyCommerceEffect:(a,b,v)=>{const x=JSON.parse(a),y=JSON.parse(b);return y.wallet-x.wallet===v.playerCurrencyDelta&&y.merchant-x.merchant===v.merchantCurrencyDelta&&y.items-x.items===v.playerItemDelta&&y.stock-x.stock===v.merchantStockDelta},tradeClaim:()=>"fixture:settled",plan:(q,s)=>q.source==="fixture:reserve"?planPendingReservation(q,s,pending,host):q.source==="fixture:trade"?planReservedTrade(q,s,host):{claim:"fixture:other",state:s,outcome:"unrelated"}};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const commit=q=>transition(raw,{kind:"commit",request:q},host);

 let cancelAllowed=false;
 const ports={verifySnapshot:()=>true,verifyPending:()=>true,verifyOutcome:e=>JSON.parse(e.outcome).kind==="adventure-trade",verifyFinalDenial:()=>false,verifyClear:()=>true,clearClaim:()=>"fixture:clear",verifyReservationRow:()=>true,verifyAtomicCancellation:()=>cancelAllowed};
 const old=host.plan;host.plan=(q,s)=>q.source==="fixture:clear"?planPendingClear({raw,host,transition,request:q,rawState:s,ports}):q.source==="fixture:cancel"?planAtomicTradeCancellation({raw,host,transition,request:q,rawState:s,ports}):old(q,s);
 const health=createHealthReservationHost({plan:host.plan,authorizeReserve:()=>true,authorizeClear:()=>true});host.plan=health.plan;
 host.commitGuard=createAdventureCommitGuard({upstreamGuard:health.commitGuard,authorize:()=>true,route:q=>({"fixture:reserve":"reserve","fixture:trade":"action","fixture:clear":"clear","fixture:cancel":"cancel"})[q.source],headroom:()=>true});
 const reserve=req("fixture:reserve","r",0),rr=commit(reserve);assert(rr.result.ok,"explicit protected trade reserve");raw=rr.next;
 const healthAction=rev=>req("health:event","h",rev,"controlled");
 const healthReserve=rev=>req("health:reserve","hr",rev,JSON.stringify({version:1,kind:"damage",request:healthAction(rev+1)}));
 assert(!commit(healthReserve(1)).next,"health reserve blocked by trade");
 assert(!commit(req("fixture:other","o",1)).next,"unrelated commit blocked");
 bad=true;assert(!commit(trade).next,"bad effect denied");bad=false;
 const cancel=req("fixture:cancel","c",1,JSON.stringify(trade));assert(!commit(cancel).next,"cancel authority required");cancelAllowed=true;
 const denied=commit(cancel);assert(denied.result.ok,"atomic trade cancel");raw=denied.next;assert(!commit(trade).next&&JSON.parse(JSON.parse(raw).state).wallet===1000,"late trade denied without debit");
 raw=rr.next;const action=commit(trade);assert(action.result.ok,"protected trade action");raw=action.next;
 assert(JSON.parse(JSON.parse(raw).state).wallet===760&&commit(trade).result.replayed,"single debit replay");
 const clear=commit(req("fixture:clear","c2",2));assert(clear.result.ok,"protected trade clear");raw=clear.next;assert(JSON.parse(JSON.parse(raw).state).adventure.pendingTrade===null,"slot clear");
 raw=transition(undefined,{kind:"initialize"},host).next;const h=commit(healthReserve(0));assert(h.result.ok,"actual health reservation");raw=h.next;
 assert(!commit(req("fixture:reserve","r2",1)).next,"trade denied while health pending");
}
