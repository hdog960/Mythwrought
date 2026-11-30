// Controlled cross-owner composition; inject actual UNI GI2 function. No second engine, live merchant or reward authority.
import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planOutcomeSettlement} from '../src/age-of-discovery/quest-routing.mjs';
import {planCommerceSettlement} from '../src/age-of-discovery/commerce-settlement.mjs';
export function settlementTests(gameplayTransition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const r=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const e={id:"fixture-event",revision:1,scope:full,kind:"observe",sourceRef:"fixture:source",quantity:1};
 const ready=applyQuestReceipt(d,r,e,()=>true).run;
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]},{id:"discovery:outcome:alternate",requires:[]}]};
 const initial={quest:ready,completion:null,wallet:1000,merchant:1000,items:2,stock:8,stockRevision:0,other:7};
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:s=>{try{const x=JSON.parse(s);return x.other===7&&["wallet","merchant","items","stock","stockRevision"].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&x.items<=10&&x.stock<=10}catch{return false}},plan:(q,raw)=>{
 const st=JSON.parse(raw),ev=JSON.parse(q.evidence);
 if(q.source==="fixture:quest"){
 const p=planOutcomeSettlement(d,st.quest,policy,ev.selected,{verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:st.completion!==null,revision:q.expectedRevision}),verifyCompletionState:()=>true,readReward:p=>({rewardRef:p.outcomeId==="discovery:outcome:alternate"?"fixture:alternate":"fixture:normal",revision:"r1"}),verifyReward:()=>ev.authorized===true});
 if(!p.ok||st.items>=10)return null;
 const claim="fixture:quest-completion";
 const next={...st,items:st.items+1,quest:{...st.quest,status:"completed",completionClaim:claim},completion:{outcomeId:p.plan.outcomeId,policyVersion:p.plan.outcomePolicyVersion,rewardRef:p.plan.rewardRef}};
 return {claim,state:JSON.stringify(next),outcome:JSON.stringify(next.completion)};
 }
 if(q.source!=="fixture:trade")return null;
 const side=ev.side,quoteInput={side,itemId:"fixture:item",merchantId:"fixture:merchant",revision:st.stockRevision,quantity:2,stock:st.stock,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000};
 const frame={scope:full,accessId:"fixture:access",currencyRef:"fixture:currency",catalogRevision:"c1",valuationRevision:"v1",stockPolicyRevision:"s1",mode:"survival",active:true,inReach:true,authorized:ev.authorized===true,aggregateRevision:q.expectedRevision,stockCapacity:10,balance:st.wallet,merchantFunds:st.merchant,inventoryQuantity:st.items,inventoryCapacity:10,quoteInput};
 const request={scope:full,attemptId:q.attemptId,itemId:quoteInput.itemId,merchantId:quoteInput.merchantId,side,quantity:2,expectedAggregateRevision:q.expectedRevision,expectedStockRevision:ev.stockRevision,expectedCatalogRevision:"c1",expectedValuationRevision:"v1",expectedStockPolicyRevision:"s1",expectedCurrencyRef:"fixture:currency",expectedTotalUnits:ev.total};
 const p=planCommerceSettlement(request,frame,()=>true);
 if(!p.ok)return null;
 const v=p.plan,next={...st,wallet:st.wallet+v.playerCurrencyDelta,merchant:st.merchant+v.merchantCurrencyDelta,items:st.items+v.playerItemDelta,stock:st.stock+v.merchantStockDelta,stockRevision:st.stockRevision+1};
 return {claim:"fixture:trade:"+q.attemptId,state:JSON.stringify(next),outcome:JSON.stringify({side,total:v.totalUnits})};
 }};
 const init=gameplayTransition(undefined,{kind:"initialize"},host);assert(init.result.ok,"initialize");
 const req=(source,attemptId,expectedRevision,evidence)=>({actorId:"a",source,sourceRevision:"r1",attemptId,expectedRevision,evidence:JSON.stringify(evidence)});
 const q=req("fixture:quest","q1",0,{selected:"discovery:outcome:alternate",authorized:true});
 const commit=(raw,request)=>gameplayTransition(raw,{kind:"commit",request},host);
 const read=raw=>JSON.parse(JSON.parse(raw).state);
 assert(!commit(init.next,req("fixture:quest","bad",0,{selected:"discovery:outcome:alternate",authorized:false})).next,"reward denied without write");
 const c=commit(init.next,q);assert(c.result.ok,"quest commit");assert(read(c.next).completion.outcomeId==="discovery:outcome:alternate","selected outcome");assert(read(c.next).completion.policyVersion===1,"policy persisted");assert(read(c.next).items===3&&read(c.next).quest.status==="completed","reward and completion atomic");
 assert(commit(c.next,q).result.replayed===true,"quest replay");assert(!commit(c.next,{...q,attemptId:"q2",expectedRevision:1}).next,"duplicate completion");
 const buy=req("fixture:trade","b1",1,{side:"buy",authorized:true,stockRevision:0,total:240});
 const b=commit(c.next,buy);assert(b.result.ok,"buy commit");const bs=read(b.next);assert(bs.wallet===760&&bs.merchant===1240&&bs.items===5&&bs.stock===6,"all four deltas");
 assert(bs.wallet+bs.merchant===2000&&bs.items+bs.stock===11,"conservation");assert(commit(b.next,buy).result.replayed===true,"buy replay");
 assert(!commit(b.next,req("fixture:trade","stale",2,{side:"sell",authorized:true,stockRevision:0,total:160})).next,"stale stock atomic denial");
 const sell=req("fixture:trade","s1",2,{side:"sell",authorized:true,stockRevision:1,total:160});
 const s=commit(b.next,sell);assert(s.result.ok,"sell");const ss=read(s.next);assert(ss.wallet===920&&ss.merchant===1080&&ss.items===3&&ss.stock===8,"round trip costs");
 assert(ss.other===7&&ss.completion.outcomeId==="discovery:outcome:alternate","unrelated preserved");
 assert(gameplayTransition(s.next,{kind:"recover",request:buy},host).result.replayed===true,"recover exact old trade");
 assert(!commit(s.next,req("fixture:trade","bad2",3,{side:"buy",authorized:false,stockRevision:2,total:240})).next,"access denied");
 const page=gameplayTransition(s.next,{kind:"receiptPage",actorId:"a",afterRevision:0,limit:2},host).result;
 assert(page.receipts.length===2&&page.nextRevision===2&&page.hasMore,"page one");
 const tail=gameplayTransition(s.next,{kind:"receiptPage",actorId:"a",afterRevision:2,limit:2},host).result;assert(tail.receipts.length===1&&tail.highWater===3&&!tail.hasMore,"page two");
}
