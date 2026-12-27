// Read-only #622 workshop audit. Run node verify-ledger.mjs carp01 (or mine02).
// No shell launch, gameplay, authority, staging, writes or new role credit.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const [key,...extra]=process.argv.slice(2);
assert.ok(['carp01','mine02'].includes(key)&&!extra.length,'Pass carp01 or mine02');
const site='approved/'+key+'/',stage='stage-'+key+'/',dir=key+'-actual/';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
const hash=x=>sha(JSON.stringify(x));
const get=(path,pin)=>{
  const b=readFileSync(resolve(import.meta.dirname,path));
  if(pin!==undefined)assert.equal(sha(b),pin,path+' hash');
  return b;
};
const result=name=>get(dir+name+'.json');
const grantPin='463295978fc1fdcc12dadcbf8ee9e35aad93e9e724eb8c07dbb9ae7695b22ddb';
const auth=JSON.parse(get('grants.json',grantPin)),grant=auth.grants.find(g=>g.folder===key);
const approval=(name,pin)=>JSON.parse(get(site+name+'.json',pin));
const reservation=approval('reservation',grant.reservationSha256);
const {placement,paving}=approval('pair',grant.pairSha256);
const walk=approval('worker',grant.workerSha256),{worker,customer,street}=walk;
const native=approval('native',grant.nativeSha256),source=approval('original-source',grant.version);
const contract=approval('contract',grant.contractSha256),expectedRole=approval('role',reservation.stockRoleSha256);
const manifest=get(stage+'nonblock-stage-assets.json'),manifestPin=sha(manifest),{assets}=JSON.parse(manifest);
const stageInfo=JSON.parse(get(stage+'stage.json'));
assert.deepEqual([stageInfo.ids,stageInfo.manifestSha256,stageInfo.admitted],[[grant.id],manifestPin,false]);
get(stage+'grants.json',grantPin);
// Verify every transitive stock source against the sorted #622 src/ map before importing.
const linked=['./assets/civilization/ordinary-desert-production/hearth-workplaces.mjs',
  './assets/civilization/seed28473-v55-stonebridle/shelter.mjs','./assets/civilization/alpha-1515-scope.mjs'];
const src=Object.entries(assets).filter(([k])=>k.startsWith('./src/')||linked.includes(k)||
  (k.startsWith('./mob-preview/')&&k.endsWith('.mjs'))).sort();
assert.equal(hash(src),'57ed626f1eb4935cbb7099e93929e81fab6cfc75c54cc94a354640b9198249ff');
for(const [name,pin] of src)get(stage+name,pin);
const packed=path=>{
  const name='./assets/civilization/ordinary-desert-production/'+path+'.json.gz';
  assert.ok(assets[name]);
  return gunzipSync(get(stage+name,assets[name]));
};
assert.equal(sha(packed('services/'+grant.version)),grant.version);
const privateCatalog=JSON.parse(packed('production-approvals')).admissions;
const entries=privateCatalog.filter(x=>x.canonicalId===grant.id);
assert.equal(privateCatalog.length,auth.official+1);
assert.equal(entries.length,1);
assert.deepEqual([entries[0].sourceVersion,entries[0].placement],[grant.version,contract]);
assert.ok(entries[0].settlements.includes('village'));
const stock=path=>{
  const name='./src/'+path+'.mjs';
  assert.ok(assets[name],name+' missing from approved shell');
  return import(pathToFileURL(resolve(import.meta.dirname,stage+name)));
};
const {saveFingerprint}=await stock('persistence');
const {combinedVillagePlacementScope}=await stock('civilization/service-placement');
const {villagePlacementStageScope,consecutiveVillageRoadStages,openVillagePlacementStage}=await stock('civilization/placement-stage');
const {materialWorkshopForPlot}=await stock('civilization/original-material-workshops');
const {routePosition}=await stock('civilization/workplace-citizen');
const {redwashTerms}=await stock('civilization/redwash-stock-commerce');
const {deliveryStockForPolicy,lastDeliveryCycle}=await stock('age-of-discovery/commerce-settlement');
const {priceQuote}=await stock('age-of-discovery/commerce-quote');
const {validPrivateCivilizationState,planSharedMerchantRestock}=await stock('age-of-integration/private-roster-adoption');
const {emptyStarterInventory,replayPrivateCommercePending,replayPrivateCommerceInventory}=await stock('age-of-integration/private-inventory-ports');

const identity=villagePlacementStageScope(placement),pins=[sha(placement),sha(paving)];
assert.ok(consecutiveVillageRoadStages(placement,paving,identity));
const {stage:mounted}=openVillagePlacementStage(paving,identity);
const plot={canonicalId:grant.id,sourceVersion:grant.version,origin:grant.origin,turns:0};
assert.deepEqual([identity.site,pins,mounted.plots,walk.plot],[grant.site,[grant.placementSha256,grant.pavingSha256],[plot],plot]);
const accepted=native.results[0].accepted;
assert.deepEqual([accepted.stageSha256,accepted.pavedStageSha256],pins);
assert.deepEqual([accepted.origin,accepted.turns,accepted.institutionRoad.course],[grant.origin,0,street.orderedCourse]);
assert.deepEqual([mounted.road.map(x=>x.at),street.stageRoadCells,walk.owner.road],[grant.pavers,grant.pavers,grant.street]);
assert.deepEqual([reservation.expandedGeometrySha256,reservation.expandedAccess.road.length],[grant.expandedGeometrySha256,grant.accessColumns]);
assert.ok(street.thresholdStreet&&street.network.ok&&street.fromFarEnd.ok&&customer.fullStreetWalk.forward.ok&&customer.fullStreetWalk.reverse.ok&&worker.outbound.ok&&worker.returning.ok);
assert.equal(accepted.interiors.courses.length,source.navigation.edges.length);
assert.ok(accepted.interiors.courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(n=>n>0)));
const row=materialWorkshopForPlot(plot);
assert.deepEqual(row,expectedRole);
const id=grant.site+':'+row.key+':'+row.occupation,merchantId=grant.id;
const at=p=>p.map((c,i)=>c+plot.origin[i]);
assert.deepEqual([source.id,row.placementContractSha256,row.occupation,row.publicShift],[merchantId,grant.contractSha256,key==='carp01'?'carpenter':'mining-workshop',0]);
assert.deepEqual([worker.id,worker.occupation,worker.intents,worker.stockPolicy],[id,row.occupation,row.intents,row.stockPolicyRevision]);
assert.deepEqual(worker.fixtures,row.fixtures.map(f=>({...f,point:at(f.at)})));
const {route,publicCell}=worker,station=route.at(-1);
assert.deepEqual(route,row.route.map(p=>at(p).map((c,i)=>i===1?c:c+.5)));
assert.deepEqual(publicCell,at(row.publicCell));
const supply=deliveryStockForPolicy(row.stockPolicyRevision),{crafting:recipe,itemId,capacity,foundingLots:last}=supply;
const yieldPerLot=key==='carp01'?1:2;
assert.equal(lastDeliveryCycle(supply),last);
assert.deepEqual([supply.canonicalId,recipe.outputs,capacity,last],[grant.id,[{itemId,quantity:yieldPerLot}],8,8/yieldPerLot]);
assert.ok(!supply.dailyTopUp&&!supply.recurringLot);
assert.deepEqual(supply,worker.supply);
assert.deepEqual(grant.ware,reservation.ware);
assert.deepEqual(grant.ware,{policy:row.stockPolicyRevision,itemId,recipe:recipe.id,consumed:recipe.ingredients,
  produced:recipe.outputs,foundingLots:last,lastDelivery:last,capacity,buy:120,sell:80});

const reportBytes=result('report'),r=JSON.parse(reportBytes);
assert.deepEqual(r.grant,grant);
assert.deepEqual([r.schema,r.installed,r.verified,r.jobReady,r.candidateOnly,r.admitted,r.privatelyStaged,r.additionalCredit,
  r.qualificationRequired,r.settingsSave,r.originClosed,r.errors,r.failure,r.healthRefusal],
  ['mythwrought.material-workshop-job.v1',true,true,true,true,false,true,false,true,'World edits verified and saved','ECONNREFUSED',[],undefined,undefined]);
assert.deepEqual([r.pairSha256,r.nativeSha256,r.manifestSha256,r.scope,r.plot,r.expected,r.role,r.displayName,r.workerId,r.fixtures,r.supply],
  [grant.pairSha256,grant.nativeSha256,manifestPin,identity,plot,pins,row.occupation,row.displayName,id,worker.fixtures,supply]);
assert.deepEqual(r.warmOwners,r.coldOwners);
assert.deepEqual(r.warmOwners,{receipt:{placementSha256:pins[0],pavedStageSha256:pins[1],plots:[plot]},
  banks:Object.fromEntries(Object.entries(mounted.staged).map(([k,v])=>[k,typeof v==="string"?sha(v):hash(v)])),road:grant.pavers.map(()=>71)});
assert.deepEqual([r.cold.fromServiceWorker,r.cold.glError,r.cold.contextLost],[true,0,false]);
assert.ok(r.warm.startedMs<r.warm.closedMs&&r.warm.closedMs<=r.cold.startedMs);
assert.deepEqual(r.prestigeQualification.map(x=>x.phase),['warm','cold']);
for(const q of r.prestigeQualification)assert.deepEqual([q.active,q.naturalBirthAllowed,q.site,q.seed,q.generator,q.placementSha256,q.pavedStageSha256],
  [true,false,identity.site,identity.seed,identity.generator,...pins]);
for(const phase of ['warm','cold']){
  const observations=r.health.filter(x=>x.phase===phase);
  assert.equal(observations[0].check,'boot');
  assert.equal(observations.at(-1).check,'before-close');
  let n=0;
  for(const m of observations){
    assert.ok(Number.isInteger(m.samples)&&m.samples>0&&m.samples>=n&&Number.isFinite(m.elapsed)&&m.elapsed>=0);
    n=m.samples;
    assert.deepEqual([m.fault,m.first,m.min,m.max,m.last,m.lease,m.pose.seed,m.pose.creative],[null,100,100,100,100,true,identity.seed,false]);
  }
  for(const test of phase==='warm'?['first shift','worker.png','quote-0','quote-1','after sale','last lot','quote-2','before Save']:['cold-worker.png','cold-verified'])
    assert.ok(observations.some(x=>x.check===test),test+' health check missing');
}
// Raw IndexedDB snapshots and the localStorage workday envelope are compared as bytes.
const sale=result('post-sale-ledger'),refilled=result('refill-ledger'),ledger=result('ledger'),workday=result('workday');
assert.ok(ledger.equals(result('cold-ledger')),'Cold ledger bytes changed');
assert.ok(workday.equals(result('cold-workday')),'Cold worker bytes changed');
assert.deepEqual([r.refill.ledgerSha256,r.saved.ledgerSha256,r.saved.workdaySha256,r.saved.ownership,r.cold.exactLedger,r.cold.exactWorkday],
  [sha(refilled),sha(ledger),sha(workday),pins,true,true]);
const {payload,checksum}=JSON.parse(workday),day=JSON.parse(payload),{movement}=day;
assert.equal(saveFingerprint(payload),checksum);
assert.deepEqual([day.version,day.id,day.placement,movement.completedCycles],[1,id,pins[0],r.saved.cycle]);
assert.ok(Number.isSafeInteger(r.saved.cycle)&&r.saved.cycle>=last);
assert.ok(routePosition(movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]),'Off-route saved worker');
const first=r.warm.serving,refill=r.refill.serving;
const customerAt=p=>{
  assert.deepEqual([p.seed,p.onGround,p.creative,Math.floor(p.x),Math.floor(p.z)],[identity.seed,true,false,publicCell[0],publicCell[2]]);
  assert.ok(Math.abs(p.feet-publicCell[1])<=.025);
};
function service(w,p,minimum,restored=false){
  assert.deepEqual([w.id,w.intent,w.actor.grounded,w.restored,w.registrationRevision],[id,row.intents.rest[row.publicShift],true,restored,first.w.registrationRevision]);
  const [x,y,z]=w.actor.position;
  assert.ok(Math.hypot(x-station[0],z-station[2])<=.18&&Math.abs(y-station[1])<=.025);
  assert.ok(Number.isSafeInteger(w.completedCycles)&&w.completedCycles>=minimum);
  if(p)customerAt(p);
}
service(first.w,first.p,1);
assert.equal(r.trades.length,3);
const priorCycle=r.trades[1].merchantAccount.lastSupplyCycle;
assert.ok(first.w.completedCycles<=priorCycle&&priorCycle<last);
assert.equal(r.shifts.length,last-priorCycle);
for(const part of [r.away,r.returnWalk])assert.ok(!part.blocked&&part.completed.length===2);
assert.ok(!r.customerWalk.blocked&&r.walkedIn===customer.stockVisits.walk.length);
let observed=priorCycle;
for(const [i,{w,available}] of r.shifts.entries()){
  const target=priorCycle+i+1;
  assert.deepEqual([w.id,w.actor.grounded,w.restored,available],[id,true,false,false]);
  assert.ok(Number.isSafeInteger(w.completedCycles)&&w.completedCycles>=target&&w.completedCycles>=observed);
  assert.ok(r.health.some(m=>m.phase==='warm'&&m.check==='off-counter-'+target));
  observed=w.completedCycles;
}
service(refill.w,refill.p,observed);
assert.ok(r.saved.cycle>=refill.w.completedCycles);
const back=r.cold.observation;
assert.deepEqual([back.phase,back.w,back.p],['reopened',r.cold.restored,r.cold.customer]);
if(back.tradeAvailable===true)service(back.w,back.p,r.saved.cycle,true);
else{
  // The runner permits the restored employee to be walking back. Demand actual movement,
  // closed counter and unchanged saved cycle first, and a staffed cold counter afterward.
  for(const {w,p,tradeAvailable,phase} of [back.from,back]){
    assert.deepEqual([phase,tradeAvailable,w.id,w.intent,w.restored,w.actor.grounded,w.registrationRevision,w.completedCycles],
      ['reopened',false,id,row.intents.travel[1],true,true,first.w.registrationRevision,r.saved.cycle]);
    assert.ok(Math.abs(w.actor.position[1]-station[1])<=.025);
    customerAt(p);
  }
  const a=back.from.w.actor.position,b=back.w.actor.position;
  assert.ok(back.ms>back.from.ms&&Math.hypot(a[0]-b[0],a[2]-b[2])>=.15);
}
service(r.coldServing.w,r.coldServing.p,back.w.completedCycles,true);
assert.deepEqual(r.clerkImages.map(x=>[x.file,x.sha256]),[['worker.png',r.workerSha256],['cold-worker.png',r.coldWorkerSha256]]);
for(const [i,img] of r.clerkImages.entries()){
  for(const sample of [img.before,img.after]){
    assert.equal(sample.available,true);
    service(sample.w,sample.p,i?r.saved.cycle:1,Boolean(i));
  }
  get(dir+img.file,img.sha256);
}
for(const [field,file] of Object.entries({quote:'quote',sellQuote:'sell-quote',lastQuote:'last-quote',trade:'trade',finalTrade:'last-trade',save:'settings-save'}))
  get(dir+file+'.png',r[field+'Sha256']);
get(dir+'refill.png',r.refill.sha256);

// Enforce common worksite ownership and immutable receipt prefixes across snapshots.
const doc=JSON.parse(ledger),scope=combinedVillagePlacementScope(identity);
const snapshots=[sale,refilled,ledger].map(bytes=>JSON.parse(bytes));
assert.ok(snapshots[0].revision<snapshots[1].revision&&snapshots[1].revision<doc.revision);
const sources=name=>doc.receipts.filter(x=>x.request.source===name);
const single=name=>{const lines=sources(name);assert.equal(lines.length,1,name);return lines[0]};
const lot=single('civ:placement'),road=single('civ:road'),offer=single('civ:merchant-offer');
assert.deepEqual(JSON.parse(lot.request.evidence),{...identity,digest:pins[0]});
assert.deepEqual(JSON.parse(lot.outcome),{reference:lot.request.evidence,placements:[plot]});
assert.deepEqual(JSON.parse(road.request.evidence),{...identity,digest:pins[1],kind:'road'});
assert.equal(road.outcome,road.request.evidence);
assert.ok(lot.revision<road.revision&&road.revision<offer.revision);
const terms={...redwashTerms,itemId,merchantId,placementVersion:grant.version,
  catalogRevision:'civ:'+row.key+':wares-v1',valuationRevision:'adventure:ad5:'+row.key+'-v1',
  stockPolicyRevision:row.stockPolicyRevision,stockCapacity:8,stock:0};
const binding={terms,placementReference:lot.request.evidence};
assert.deepEqual(JSON.parse(offer.request.evidence),binding);
assert.deepEqual(JSON.parse(offer.outcome),{kind:'civ-merchant-offer',binding});
const states=snapshots.map(d=>{
  assert.ok(validPrivateCivilizationState(d.state),'Stock state rejected by the game');
  const s=JSON.parse(d.state);
  assert.deepEqual([d.version,d.scope,d.revision,s.settlement,s.adventure.pendingTrade,s.merchantOffer],
    [1,JSON.stringify([scope.worldId,scope.profileId,scope.generation]),d.receipts.length,grant.site,null,binding]);
  assert.deepEqual(d.receipts,doc.receipts.slice(0,d.revision));
  return s;
});
const expected=[['buy',120],['sell',80],['buy',120]],paid=[],lots=[],quotes=new Set();
let inventory=emptyStarterInventory,pending=null,phase='reserve',matched=0;
let account={wallet:terms.playerFunds,funds:terms.merchantFunds,stock:terms.stock,revision:0};
function compareSnapshot(index){
  const s=states[index];
  assert.equal(pending,null);assert.equal(phase,'reserve');
  assert.equal(paid.length,index===2?3:2);
  assert.deepEqual([s.merchantAccount,s.inventory],[account,inventory]);
  const actual=[account.wallet,account.funds,account.stock,account.lastSupplyCycle,inventory.stock[itemId]??0];
  assert.deepEqual(actual,[[960,1040,priorCycle*yieldPerLot,priorCycle,0],[960,1040,8,last,0],[840,1160,7,last,1]][index]);
  if(index===0)assert.deepEqual(account,r.trades[1].merchantAccount);
  if(index===1)assert.deepEqual(account,r.refill.account);
  matched++;
}
for(const [i,receipt] of doc.receipts.entries()){
  const {request,revision}=receipt,prior=doc.receipts[i-1];
  assert.deepEqual([revision,request.expectedRevision],[i+1,i]);
  if(request.source.startsWith('civ:commerce:')){
    assert.ok(revision>offer.revision);
    const outcome=JSON.parse(receipt.outcome);
    if(request.source==='civ:commerce:restock'){
      assert.equal(phase,'reserve');
      assert.ok((paid.length===0&&lots.length===0)||(paid.length===2&&matched===1),'Out-of-order delivery');
      const delivery=planSharedMerchantRestock({terms,account,pending,request});
      assert.ok(delivery,'Stock policy rejected delivery');
      assert.deepEqual([receipt.claim,receipt.outcome],[delivery.claim,delivery.outcome]);
      const batches=outcome.cycle-(account.lastSupplyCycle??0);
      assert.ok(Number.isSafeInteger(batches)&&batches>0&&outcome.cycle<=last);
      assert.deepEqual([outcome.kind,outcome.merchantId,outcome.recipeId,outcome.itemId,outcome.quantity,outcome.consumed],
        ['adventure-merchant-restock',merchantId,recipe.id,itemId,batches*yieldPerLot,
          recipe.ingredients.map(({itemId,quantity})=>({itemId,quantity:batches*quantity}))]);
      lots.push(outcome);account=delivery.account;
    }else{
      assert.equal(request.source,'civ:commerce:'+phase,'Invalid reserve/action/clear sequence');
      const next=replayPrivateCommercePending(pending,receipt,prior,scope);
      assert.ok(next,'Invalid pending quote or clearance');
      pending=next.pending;
      if(phase==='action'){
        const index=paid.length,trade=r.trades[index];
        assert.ok(trade&&!quotes.has(outcome.quoteId),'Unexpected or reused transaction');
        const [side,units]=expected[index],evidence=JSON.parse(request.evidence);
        quotes.add(outcome.quoteId);
        assert.ok(trade.quote.includes(units+' coins — confirm to trade.'));
        assert.deepEqual([trade.side,trade.units,trade.actual],[side,units,outcome]);
        assert.deepEqual([outcome.kind,outcome.merchantId,outcome.itemId,outcome.quantity,outcome.side,outcome.totalUnits,outcome.currencyRef],
          ['adventure-trade',merchantId,itemId,1,side,units,'adventure:coin']);
        assert.equal(evidence.expectedStockRevision,account.revision);
        const input={...terms,side,quantity:1,revision:account.revision,stock:account.stock};
        const price=priceQuote(input,q=>q===input&&q.merchantId===merchantId&&q.itemId===itemId&&
          q.stockPolicyRevision===row.stockPolicyRevision&&q.revision===evidence.expectedStockRevision);
        assert.ok(price.ok&&price.totalUnits===units);
        service(trade.worker,null,account.lastSupplyCycle);
        assert.equal(Math.min(trade.worker.completedCycles,last),account.lastSupplyCycle);
        if(index===2){
          assert.equal(matched,2);
          assert.deepEqual(account,r.refill.account);
          assert.deepEqual([account.wallet,account.funds,account.stock,account.lastSupplyCycle],[960,1040,8,last]);
        }else assert.ok(account.lastSupplyCycle>=1&&account.lastSupplyCycle<last);
        inventory=replayPrivateCommerceInventory(inventory,receipt,terms,scope,prior);
        assert.ok(inventory,'Invalid trade or player inventory');
        const sign=side==='buy'?1:-1;
        account={...account,wallet:account.wallet-sign*units,funds:account.funds+sign*units,
          stock:account.stock-sign,revision:account.revision+1};
        assert.ok(account.stock>=0&&account.stock<=8&&account.wallet>=0&&account.funds>=0);
        assert.deepEqual([account,inventory.stock],[trade.merchantAccount,trade.stock]);
        paid.push(outcome);
      }
      phase={reserve:'action',action:'clear',clear:'reserve'}[phase];
    }
  }
  if(revision===snapshots[matched]?.revision)compareSnapshot(matched);
}
assert.equal(matched,3);
assert.equal(pending,null);assert.equal(paid.length,3);assert.equal(quotes.size,3);
assert.deepEqual(lots,r.restock);
const delivered=lots.reduce((n,lot)=>n+lot.quantity,0);
assert.ok(lots.length>=2&&delivered===8&&lots.at(-1).cycle===last);
const consumed=recipe.ingredients.map(({itemId,quantity})=>({itemId,quantity:last*quantity}));
for(const observed of [r.account,r.coldAccount])assert.deepEqual(account,observed);
assert.deepEqual([inventory.stock,r.coldInventory],[r.inventory,1]);
console.log(JSON.stringify({audit:'workshop-worker-and-ledger',verified:true,admitted:false,additionalCredit:false,
  canonical:auth.canonical,grantSha256:grantPin,plot,site:grant.site,id,fixtures:worker.fixtures,
  manifestSha256:manifestPin,nativeSha256:grant.nativeSha256,pairSha256:grant.pairSha256,
  reportSha256:sha(reportBytes),postSaleLedgerSha256:sha(sale),refillLedgerSha256:sha(refilled),
  ledgerSha256:sha(ledger),workdaySha256:sha(workday),coldLedgerBytesEqual:true,coldWorkdayBytesEqual:true,
  savedCycles:r.saved.cycle,restoredCycles:back.w.completedCycles,healthMinimum:Math.min(...r.health.map(x=>x.min)),
  paid:paid.map(({side,totalUnits,quoteId})=>({side,totalUnits,quoteId})),recipe:recipe.id,itemId,yieldPerLot,consumed,delivered,
  lots:lots.map(({cycle,quantity,consumed})=>({cycle,quantity,consumed})),postSale:states[0].merchantAccount,
  refill:r.refill.account,account,player:inventory.stock[itemId]},null,2));
