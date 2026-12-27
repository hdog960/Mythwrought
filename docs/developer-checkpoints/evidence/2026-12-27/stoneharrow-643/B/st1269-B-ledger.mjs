import assert,{deepStrictEqual as eq} from 'node:assert';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {deliveryStockForPolicy,planCommerceSettlement} from './st1269/src/age-of-discovery/commerce-settlement.mjs';
import {gameplayTransition} from './st1269/src/age-of-integration/gameplay-transactions.mjs';
import {privateCivilizationActor as actorId,privateCommerceInventoryCapacity,readPrivateInventory,replayPrivateCommerceInventory,replayPrivateCommercePending} from './st1269/src/age-of-integration/private-inventory-ports.mjs';
import {planSharedMerchantRestock,validPrivateCivilizationState} from './st1269/src/age-of-integration/private-roster-adoption.mjs';
import {villagePlacementReceiptReference,villageCohortPlacementOutcome} from './st1269/src/civilization/placement-stage.mjs';
import {combinedVillagePlacementScope} from './st1269/src/civilization/service-placement.mjs';
import {redwashTerms} from './st1269/src/civilization/redwash-stock-commerce.mjs';
import {originalTownGrainBarns} from './st1269/src/civilization/original-grain-barns.mjs';
import {checkColdCustody} from './st1269/tests/helpers/civ-prestige-cold-custody-observed.mjs';
const dir=process.argv[2]+'/',raw=f=>read(dir+f),json=f=>JSON.parse(raw(f)),sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const run=json('report.json'),bind=JSON.parse(read('st1269-B-bind.json')),pair=read('fb1262-stoneharrow-3/pair.json'),{scope,placement,paving}=JSON.parse(pair),owner=combinedVillagePlacementScope(scope);
const row=originalTownGrainBarns.find(r=>r.canonicalId==='r1:farm-barn:mountain:large:002'),merchantId=row.canonicalId,itemId='artifice:material:threshed-grain';
eq([run.role,run.scope,run.pairSha256,run.plot,run.sourceContractSha256,run.manifestSha256,run.head,sha(pair)],[row,scope,bind.identity.pairSha256,bind.identity.plot,row.placementContractSha256,bind.manifestSha256,bind.head,bind.identity.pairSha256]);
const terms={...redwashTerms,itemId,catalogRevision:'civ:'+row.key+':wares-v1',valuationRevision:'adventure:ad5:'+row.key+'-v1',stockPolicyRevision:row.stockPolicyRevision,stockCapacity:8,stock:0,merchantId,placementVersion:row.sourceVersion};
eq(deliveryStockForPolicy(terms.stockPolicyRevision),{canonicalId:merchantId,itemId,capacity:8});
const ledger=raw('ledger.json').toString();
function replay(data){
 const {result}=gameplayTransition(data,{kind:'snapshot'},{scope:owner,validateState:validPrivateCivilizationState,readContext:()=>({...owner,actorId,mode:'survival',active:true,writable:true})});
 assert(result.ok&&result.raw===data,'Invalid gameplay receipt chain');
 const doc=JSON.parse(data),state=JSON.parse(doc.state),rs=doc.receipts;
 const parts=['civ:commerce:reserve','civ:commerce:action','civ:commerce:clear'];
 eq(rs.map(r=>r.request.source),['civ:placement','civ:road','civ:merchant-offer','civ:commerce:restock',...parts,...parts,...parts,'civ:commerce:restock']);
 assert(rs.every(r=>r.request.actorId===actorId&&r.request.attemptId===r.claim));
 const placementReference=villagePlacementReceiptReference(scope,sha(placement),'placement'),roadReference=villagePlacementReceiptReference(scope,sha(paving),'road');
 eq([rs[0].claim,rs[0].request.evidence,rs[0].outcome],[scope.site,placementReference,villageCohortPlacementOutcome(placementReference,placement)]);
 eq([rs[1].claim,rs[1].request.evidence,rs[1].outcome],[scope.site+':road',roadReference,roadReference]);
 const binding={terms,placementReference};
 eq([state.settlement,state.merchantOffer,rs[2].claim,JSON.parse(rs[2].request.evidence),JSON.parse(rs[2].outcome)],[scope.site,binding,'offer:'+merchantId,binding,{kind:'civ-merchant-offer',binding}]);
 let account={wallet:terms.playerFunds,funds:terms.merchantFunds,stock:0,revision:0},inventory=readPrivateInventory('{}',actorId),pending=null;
 const actions=[],deliveries=[];
 function supply(r,cycle){
  const x=planSharedMerchantRestock({terms,account,pending,request:r.request});assert(x);
  eq([r.claim,r.outcome],[x.claim,x.outcome]);eq(JSON.parse(r.outcome),{kind:'adventure-merchant-restock',merchantId,itemId,cycle,quantity:1});
  account=x.account;eq(account.stock,1);deliveries.push(JSON.parse(r.outcome));
 }
 supply(rs[3],1);
 for(const [i,[side,units]] of [['buy',120],['sell',80],['buy',120]].entries()){
  const trade=run.trades[i],[reserve,action,clear]=rs.slice(4+3*i,7+3*i);
  assert(trade.quote.includes(units+' coins — confirm to trade.')&&trade.quote.includes((side==='buy'?'Buy':'Sell')+' Threshed Grain'));
  for(const receipt of [reserve,action,clear]){
   const x=replayPrivateCommercePending(pending,receipt,rs[receipt.revision-2],owner);assert(x);pending=x.pending;
  }
  eq(pending,null);
  const q=JSON.parse(action.request.evidence),x=planCommerceSettlement(q,{scope:{...owner,actorId},accessId:merchantId,currencyRef:terms.currencyRef,catalogRevision:terms.catalogRevision,valuationRevision:terms.valuationRevision,stockPolicyRevision:terms.stockPolicyRevision,mode:'survival',active:true,inReach:true,authorized:true,aggregateRevision:action.request.expectedRevision,stockCapacity:terms.stockCapacity,balance:account.wallet,merchantFunds:account.funds,inventoryQuantity:inventory.stock[itemId]??0,inventoryCapacity:privateCommerceInventoryCapacity(inventory,itemId,true),quoteInput:{...terms,side,quantity:1,revision:account.revision,stock:account.stock}},req=>req===q);assert(x.ok,x.reason);
  const actual=JSON.parse(action.outcome);eq(trade.actual,actual);eq([actual.kind,actual.merchantId,actual.itemId,actual.currencyRef,actual.side,actual.quantity,actual.totalUnits],['adventure-trade',merchantId,itemId,'adventure:coin',side,1,units]);
  account={...account,wallet:account.wallet+x.plan.playerCurrencyDelta,funds:account.funds+x.plan.merchantCurrencyDelta,stock:account.stock+x.plan.merchantStockDelta,revision:account.revision+1};
  inventory=replayPrivateCommerceInventory(inventory,action,terms,owner,reserve);assert(inventory);
  eq([trade.account,trade.stock],[account,inventory.stock]);
  const prefix={...doc,revision:clear.revision,receipts:rs.slice(0,clear.revision),state:JSON.stringify({...state,merchantAccount:account,inventory})};
  eq(sha(prefix),trade.ledgerSha256);if(i===2)eq(sha(prefix),sha(raw('prior-ledger.json')));
  actions.push({side,units,account,inventory:inventory.stock,ledgerSha256:sha(prefix)});
 }
 supply(rs.at(-1),2);
 eq([run.restock,state.merchantAccount,state.inventory,state.adventure,run.account],[deliveries,account,inventory,{pendingTrade:null},account]);
 eq([account.wallet,account.funds,account.stock,account.revision,account.lastSupplyCycle,inventory.stock],[840,1160,1,5,2,{[itemId]:1}]);
 return {actions,deliveries,account,inventory:inventory.stock,receipts:rs.length};
}
const result=replay(ledger),negative=[];
for(const [name,edit] of Object.entries({inflatedRefill:v=>{let r=v.receipts.at(-1);r.outcome=JSON.stringify({...JSON.parse(r.outcome),quantity:2})},wrongPrice:v=>{let r=v.receipts[5];r.outcome=JSON.stringify({...JSON.parse(r.outcome),totalUnits:119})},missingClear:v=>v.receipts.splice(9,1),tamperedWallet:v=>{let s=JSON.parse(v.state);s.merchantAccount.wallet++;v.state=JSON.stringify(s)},wrongRoad:v=>v.receipts[1].request.evidence='wrong-road'})){
 const copy=JSON.parse(ledger);edit(copy);assert.throws(()=>replay(JSON.stringify(copy)));negative.push(name);
}
eq(raw('ledger.json'),raw('cold-ledger.json'));eq(raw('workday.json'),raw('cold-workday.json'));
eq([sha(ledger),sha(raw('workday.json'))],[run.paidLedgerSha256,run.workdaySha256]);eq(run.cold.owners,run.warmOwners);
eq([run.cold.originState,run.cold.offline,run.cold.worker.restored,run.saved,run.errors],['ECONNREFUSED',true,true,'World edits verified and saved',[]]);
checkColdCustody(run.custody,json('visit-audit.json'));
for(const [path,pin] of Object.entries(run.screenshots))eq(sha(raw(path)),pin);
assert(run.healthChecks.every(h=>h.mob.health===100&&!h.continuity.fault&&!h.incident&&h.mob.enabled&&!h.mob.readonly&&!h.mob.damaged&&h.mob.gpuSafe));
const receipt={schema:'mythwrought.stoneharrow-B.ledger-check.v1',head:bind.head,scope,source:merchantId,terms,...result,negativeRejected:negative,report:sha(raw('report.json')),ledger:sha(ledger),day:run.workdaySha256,healthSamples:run.healthChecks.length,verifiedScreenshots:Object.keys(run.screenshots),rootReviewRequired:true,poolCredit:false};
write(dir+'ledger-check.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});console.log(receipt.report,receipt.ledger,receipt.account,receipt.negativeRejected);
