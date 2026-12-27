// Offline artifact verification only. Run under the #631 development tree with Node 24.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync,existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const game = file => import(pathToFileURL(resolve(file)));
const { verifyReviewedGeneralStoreJob } = await game('tools/civilization/reviewed-general-store.mjs');
const { verifyCompanionPins } = await game('tools/civilization/read-tracked-pool-receipt.mjs');
const { allowsNewAlphaBuilding } = await game('src/civilization/alpha-building-scope.mjs');
const { generalStoreSources, prepareReviewedGeneralStore } = await game('src/civilization/original-general-store.mjs');
const { originalShopWares } = await game('src/civilization/original-shop-wares.mjs');
const { deliveryStockForPolicy } = await game('src/age-of-discovery/commerce-settlement.mjs');
const { describeProceduralSettlement } = await game('src/civilization/settlement-identity.mjs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const root = fileURLToPath(new URL('./jobs/', import.meta.url));

const key=JSON.parse(readFileSync(new URL('index.json',import.meta.url))).jobs[0].key,category='potion-shop',occupation='shopkeeper',daily=true,itemId='artifice:material:frontier-meadow-dawn-dew';
  const read = name => readFileSync(resolve(root,key,name));
  const row = JSON.parse(read('job-ready-receipt.json')), receipt = JSON.parse(read('browser-receipt.json'));
  for (const [name,value] of Object.entries(receipt)) assert.deepEqual(row[name],value,name);
  assert(verifyCompanionPins(row,read));
  assert.equal(sha(readFileSync(resolve(root,'..',row.runner))),row.runnerSha256);
  const { source:canonicalId, version:sourceVersion, scope, pins } = receipt;

assert.equal(canonicalId,({cliffroot:'r2:potion-shop:mountain:large:03',mossvial:'r2:potion-shop:enchanted-forest:medium:02'})[key]);
assert(allowsNewAlphaBuilding({canonicalId,sourceVersion}));
assert.deepEqual([row.readyCreditClaimed,row.catalogCreditClaimed,row.cataloged],[false,false,false]);
assert.equal(row.browserReceiptSha256,sha(read('browser-receipt.json')));
assert.equal(row.runnerSha256,sha(readFileSync('tests/civ-reviewed-general-store-browser.mjs')));
  const source = generalStoreSources.find(s=>s.canonicalId===canonicalId);
  assert.deepEqual([source.key,source.category,source.sourceVersion,source.itemId,source.dailyTopUp],[key,category,sourceVersion,itemId,daily]);
  assert.deepEqual([receipt.schema,receipt.contract,receipt.role,receipt.ware],
    ['mythwrought.verified-'+category+'-job-site.v1',source.placementSha256,occupation,itemId]);
  assert.deepEqual([row.installedFunctional,row.verifiedFunctional,row.ordinarySitesVerified,row.catalogSitesRequired,row.admitted],[true,true,1,2,false]);
  assert.deepEqual([row.canonicalId,row.reportSha256,row.nativePairSha256,row.manifestSha256],[canonicalId,pins.report,pins.pair,pins.manifest]);

  const files = new Map(), artifact = {site:scope.site,pairSha256:pins.pair};
  function take(name,pin) {
    const bytes=read(name);
    assert.equal(sha(bytes),pin,key+'/'+name);
    files.set(pin,bytes);
    if(name.endsWith('.png')) assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    return bytes;
  }
  const blueprint=take('original-source.json',sourceVersion);
  const pair=JSON.parse(take('native-pair.json',pins.pair)), native=JSON.parse(take('native-report.json',pins.native));
  const report=JSON.parse(take('actual-job-report.json',pins.report)), manifest=JSON.parse(take('private-manifest.json',pins.manifest));
  assert.equal(report.originClosed,'ECONNREFUSED');
  assert.equal(report.saved,'World edits verified and saved');
  assert(report.cold.fromServiceWorker);
  for(const [name,file] of [['ledger','prior-ledger.json'],['workday','prior-workday.json']]){
    const pin=report.paidPrefix[name+'Sha256'];
    assert.equal(pin,row[name==='ledger'?'priorLedgerSha256':'priorWorkdaySha256']);
    take(file,pin);
  }
  assert.equal(native.site.classification,source.settlement??'village');
  assert.equal(sha(read('contract.json')),source.placementSha256);
  const owner=JSON.parse(take('owner-check.json',row.historicalOwnerCheckSha256));
  assert.deepEqual([owner.state,owner.grantsPlacementAuthority,owner.conflicts,owner.hints,owner.unresolved,owner.existing,owner.pairSha256,owner.contractSha256],
    ['pending-root-reservation',false,[],[],[],[],pins.pair,source.placementSha256]);
  const run=JSON.parse(take('native-run.json',row.nativeRunSha256));
  assert.deepEqual([run.key,run.site,run.source.canonicalId,run.source.sourceVersion,run.source.placementContractSha256],
    [key,scope.site,canonicalId,sourceVersion,source.placementSha256]);
  assert(run.exitCode===0 && run.signal===null && run.timeoutMs===90000 && run.elapsedMs>0 && run.elapsedMs<run.timeoutMs);
  for(const [field,name] of Object.entries({front:'front.png',counter:'counter.png',coldCounter:'cold-counter.png',
      ledger:'ledger.json',workdays:'workdays.json',coldAudit:'cold-audit.json'})) {
    take(name,pins[field]);
    artifact[field+'Sha256']=pins[field];
  }

  if(row.tradeSha256) take('confirmed-trade.png',row.tradeSha256);
  if(row.offerSha256) take('offer.png',row.offerSha256);
  const alpha='assets/civilization/alpha-1515-scope.mjs';
  assert.equal(manifest.assets['./'+alpha],sha(readFileSync(alpha)));
  assert.equal(manifest.assets['./assets/civilization/ordinary-desert-production/services/'+sourceVersion+'.json.gz'],sha((()=>{const bytes=gzipSync(blueprint,{level:6}); bytes[9]=3; return bytes;})()));
  for(const file of ['./','./sw-m5.js','./src/civilization/original-arcane-retail.mjs','./src/civilization/original-general-store.mjs',
    './src/civilization/original-shop-wares.mjs','./src/age-of-integration/private-inventory-ports.mjs']) assert.match(manifest.assets[file],/^[a-f0-9]{64}$/);

  // Require the regular fresh-launch custody path. The repository verifier checks both Chromium sessions, history,
  // native road and placement, customer and clerk, fixtures, three paid actions, source-specific restocks, Settings and cold save.
  assert(!report.continuation && !report.catalogVisualPending && report.jobReady===true);
  const evidence=artifactSha256=>({artifactSha256});
  const result=await verifyReviewedGeneralStoreJob({canonicalId,sourceVersion,artifact,readArtifact:pin=>files.get(pin),
    site:{scope:{...scope,classification:native.site.classification,biome:source.biome,turns:0,placementAuthority:'ordinary',servicePath:'ordinary',
      origin:report.plot.origin,placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),runtimeDependenciesSha256:pins.manifest},
      evidence:{bearing:evidence(pins.native),road:evidence(pins.native),gameplay:evidence(pins.report),
        settingsSave:evidence(pins.report),offlineRecovery:evidence(pins.report)}}});
  assert.deepEqual(result,[pins.report,pins.ledger,pins.workdays,pins.coldAudit]);
  const {role}=await prepareReviewedGeneralStore(JSON.parse(blueprint),sourceVersion);
  assert.deepEqual([role.key,role.occupation,role.itemId,role.fixtures],[key,occupation,itemId,row.jobFixtures]);
  assert.equal(report.warm.workers.length,1); assert.equal(report.cold.workers.length,1);
  assert.deepEqual([row.worker,report.warm.workers[0].w.id,report.cold.workers[0].w.id],Array(3).fill(scope.site+':'+key+':'+occupation));

  assert(report.walkedIn>0);
  assert.deepEqual([report.counterSha256,report.coldCounterSha256],[pins.counter,pins.coldCounter]);
  for(const picture of [report.frontage.witness])
    assert(picture.ready && picture.n>=4 && picture.pack5Pending===0 && [picture.missing,picture.pending,picture.faults].every(a=>a.length===0));

  const wares=originalShopWares.filter(w=>w.canonicalId===canonicalId);
  assert.equal(wares.length,1);
  const [{item,policy}]=wares;
  assert.deepEqual([item.id,policy],[itemId,source.stockPolicyRevision]);
  assert.deepEqual(deliveryStockForPolicy(policy),{canonicalId,itemId,capacity:8,dailyTopUp:true});
  const ledger=JSON.parse(files.get(pins.ledger)), {merchantOffer:offer,merchantAccount:account}=JSON.parse(ledger.state);
  assert.deepEqual(JSON.parse(ledger.receipts[2].outcome).binding,offer);
  assert.deepEqual(JSON.parse(offer.placementReference),{...scope,digest:sha(pair.placement)});
  assert.deepEqual(offer.terms,{itemId,currencyRef:'adventure:coin',currencyLabel:'coins',catalogRevision:'civ:'+key+':wares-v1',
    valuationRevision:'adventure:ad5:'+key+'-v1',stockPolicyRevision:policy,stockCapacity:8,stock:0,items:0,playerFunds:1000,
    merchantFunds:1000,baseUnits:100,regionBps:10000,rarityBps:10000,conditionBps:10000,merchantId:canonicalId,placementVersion:sourceVersion});
  for(const {actual:t,quote} of report.trades) {
    assert.equal(t.currencyRef,'adventure:coin');
    assert(quote.includes((t.side==='sell'?'Sell ':'Buy ')+item.name) && quote.includes(t.totalUnits+' coins — confirm to trade.'));
  }
  assert.equal(report.refills[0].ledgerSha256,pins.ledger);
  const cycles=ledger.receipts.filter(x=>x.request.source==='civ:commerce:restock').map(x=>JSON.parse(x.outcome).cycle);
  const refills=ledger.receipts.filter(x=>x.request.source==='civ:commerce:restock').map(x=>JSON.parse(x.outcome));
  assert.deepEqual(refills.map(x=>x.quantity),[8,1]);
  assert.equal(cycles[1],cycles[0]+1);
  assert.deepEqual([account.wallet,account.stock],[840,8]);
  const settlement=describeProceduralSettlement(native.site).name;
  assert.deepEqual([row.site,row.origin,row.settlement,row.stockCycles,row.stockAfter,row.wallet],[scope.site,report.plot.origin,settlement,cycles,account.stock,account.wallet]);
  console.log('PASS',canonicalId,sourceVersion,settlement,itemId,pins.report);
const packet=p=>readFileSync(new URL('./'+p,import.meta.url));
assert.deepEqual(JSON.parse(packet('index.json')).jobs,[row]);
assert.deepEqual(report.errors,[]);
const status={active:true,naturalBirthAllowed:false,...scope,placementSha256:sha(pair.placement),pavedStageSha256:sha(pair.paving)};
assert.deepEqual(report.prestigeQualification,['warm','cold'].map(phase=>({phase,...status})));
assert(packet('run/go.sh').toString().includes('export MW_PRESTIGE_QUALIFICATION=1'));
const earlier=JSON.parse(read('prior-ledger.json')), priorAccount=JSON.parse(earlier.state).merchantAccount;
assert.deepEqual(ledger.receipts.slice(0,-1),earlier.receipts);
assert.deepEqual([priorAccount.stock,priorAccount.wallet,priorAccount.lastSupplyCycle,account.lastSupplyCycle],[7,840,1,2]);
assert.deepEqual(ledger.receipts.filter(x=>x.request.source==='civ:commerce:action').map(x=>JSON.parse(x.outcome)),report.trades.map(t=>t.actual));
assert.deepEqual(report.trades.map(({actual:x})=>[x.merchantId,x.itemId,x.side,x.quantity,x.totalUnits]),
  ['buy','sell','buy'].map((side,i)=>[canonicalId,itemId,side,1,i===1?80:120]));
const warm=report.warm.workers[0].w,cold=report.cold.workers[0].w,second=report.refills[0].worker;
assert.deepEqual([warm.completedCycles,second.completedCycles,cold.completedCycles,cold.restored],[1,2,2,true]);
const [envelope]=JSON.parse(read('workdays.json')), cursor=JSON.parse(JSON.parse(envelope).payload);
assert.deepEqual([cursor.id,cursor.placement,cursor.movement.completedCycles,cursor.movement.position],
  [row.worker,status.placementSha256,2,cold.actor.position]);
assert.deepEqual(second.actor.position,cold.actor.position);
for(const t of [...report.trades,report.refills[0]])assert.equal(t.worker.actor.id,warm.actor.id);
for(const s of [report.warm,report.cold]){
 assert.deepEqual([s.ledgerSha256,s.workdaySha256],[pins.ledger,[sha(envelope)]]);
 const {w}=s.workers[0];
 assert(w.actor.grounded&&w.intent==='staff-sales-counter');
}
assert.deepEqual(report.storageWarm,report.storageCold);
assert.equal(report.held.fixtures.length,role.fixtures.length);
for(const event of report.shiftObservations) if('health' in event)assert.equal(event.health,100);
const json=p=>JSON.parse(packet(p)),digest=f=>sha(packet(f)),go=json('owner/root-check.json'),batch=json('owner/root-reservations-1230.json'),self=json('owner/'+key+'-root-self-1230.json'),claim=batch.rows.find(x=>x.candidate===canonicalId),g=self.geometry,r=self.review;
const compact=v=>sha(JSON.stringify(v));
assert.equal(digest('owner/root-reservations-1230.json'),'207598bf14f00519f36484c9dbee443235c4aad17c0c2c75df415d9b6fe9cafc');
assert.equal(digest('owner/'+key+'-root-self-1230.json'),key==='cliffroot'?'8a4cbf836dac2f93631e809367e50cea978be9aaadfb7ea767ef89dedb8e4c04':'ddf4bdce94a1d71bfb471ea08d1145993821fb0f3599e685985197e269e437a3');
assert.deepEqual([claim.version,claim.pairSha256,claim.site,claim.origin,claim.turns,claim.road,claim.reservationRevision,self.reservationSha256],[sourceVersion,pins.pair,scope.site,report.plot.origin,0,g.road,1225,compact(claim)]);
assert.deepEqual([r.queueRevision,batch.head,r.state,r.snapshotSha256,r.archiveSha256],[1230,row.proofBase,'owner-overlap',go.claimsSha256,go.ownerArchiveSha256]);
assert.deepEqual([r.conflicts.map(x=>x.reason),r.hints,r.existing,r.unresolved,r.advanced,r.grantsPlacementAuthority],[['plot-road','plot-plot'],[],[],[],false,false]);
for(const x of r.conflicts)assert.deepEqual([x.owner,x.version,x.origin,x.turns],[canonicalId,sourceVersion,claim.origin,0]);
assert.equal(claim.nativeRoad.length,5);
assert.deepEqual(claim.nativeRoad,JSON.parse(read('reservation.json')).road);
assert.equal(new Set(g.road.map(([x,y,z])=>x+','+z)).size,key==='cliffroot'?75:547);
assert.equal(g.road.length,row.exclusiveColumns);
assert.equal(compact([JSON.stringify([canonicalId,sourceVersion,scope.seed,claim.origin]),scope.site,g.dimensions,0,g.road,sha(pair.placement),sha(pair.paving)]),r.geometrySha256);
assert.equal(r.geometrySha256,claim.reviewedGeometrySha256);
assert.deepEqual([go.geometrySha256,go.columns,go.foreignConflicts],[r.geometrySha256,g.road.length,0]);
const pre=json('run/verified-preflight.json').preflight,deps=json('run/deps.json');
assert.deepEqual([pre.ready,pre.installed,pre.workerId,pre.ware,pre.pairSha256,pre.manifestSha256,pre.walkIn,pre.plot,pre.warmExteriorPlanVerified],[true,false,row.worker,itemId,pins.pair,pins.manifest,report.walkedIn,report.plot,true]);
assert.deepEqual([pre.healthCapability.state,pre.healthCapability.measured,deps.ready,deps.runnerSha256],['requires-live-authority-observation',false,true,row.runnerSha256]);
for(const [p,f]of Object.entries(json('run/aliases.json')))assert.deepEqual([deps.pins[p],manifest.assets['./'+f]],[sha(readFileSync(f)),sha(readFileSync(f))]);
const lines=f=>packet('run/'+f+'.jsonl').toString().trim().split('\n').map(s=>JSON.parse(s)),measurements=lines('health'),sightings=lines('observed'),summary={};
for(const phase of ['warm','cold']){
 const events=measurements.filter(v=>v.label===phase),live=events.filter(v=>!v.pending);
 assert(live.length);
 for(const v of live){assert.deepEqual([v.authority,v.health,v.q],['canonical',100,status]);assert(Number.isFinite(v.elapsed));}
 const visits=sightings.filter(v=>v.label===phase);assert(visits.length>0);
 for(const s of visits){assert.equal(s.w.id,row.worker);if(s.image)take(s.image,s.sha256);}
 summary[phase]={samples:live.length,firstCanonical:live[0],lastCanonical:live.at(-1),workerSamples:visits.length,cycles:[...new Set(visits.map(s=>s.w.completedCycles))],images:visits.filter(v=>v.image).map(v=>v.image)};
}
for(const v of [report.cold.initialHealth,report.cold.finalHealth])assert.deepEqual([v.measured,v.authority,v.health],[true,'canonical',100]);
assert(summary.warm.lastCanonical.observedAt<summary.cold.firstCanonical.observedAt);
const visual=JSON.parse(take('source-visual-report.json',report.warmExterior.visualReportSha256)),plan=json('run/exterior-plan.json');
const {validateShopWarmExteriorPlan}=await game('tools/civilization/shop-warm-exterior-plan.mjs');
const {qualifyVisualViews}=await game('tests/helpers/civ-prestige-visual-views.mjs');
const {rows,owners}=validateShopWarmExteriorPlan(plan,{scope,plot:report.plot,sourceVersion,sourcePayloadSha256:sourceVersion,pairSha256:pins.pair,nativeReportSha256:pins.native,manifestSha256:pins.manifest,blueprint:JSON.parse(blueprint)});
const views=visual.visualUnion.captured;
assert.deepEqual([visual.pairSha256,visual.manifestSha256,visual.sourceVersion,visual.nativeReportSha256,visual.plot,visual.visualUnion.owners],[pins.pair,pins.manifest,sourceVersion,pins.native,report.plot,owners]);
for(const [i,v] of views.entries()){
 assert.deepEqual([v.seat,v.target,v.faults,v.ready],[plan.views[i].seat,plan.views[i].target,[],true]);take(v.imageName,v.imageSha256);
}
const union=qualifyVisualViews(rows,views.map(v=>({...v,review:{accepted:true}})),{coverageMode:plan.coverageMode});
assert.deepEqual([union.ok,union.uncovered,union.owners],[true,[],owners]);
assert.equal(owners.length,key==='cliffroot'?29:15);
console.log(JSON.stringify({canonicalId,sourceVersion,worker:row.worker,settlement,verifiedRolePins:result,measured:summary,healthCold:report.cold.finalHealth,restored:cold.restored,trade:report.trades.map(t=>t.actual.totalUnits),supply:refills.map(x=>x.quantity),wallet:account.wallet,stock:account.stock,save:report.saved,origin:report.originClosed,exteriorOwners:owners.length,exteriorViews:views.length,rootVisualReviewPending:true,credit:false},null,2));

const {visualFrameHandoff}=await game('tests/helpers/civ-prestige-visual-handoff.mjs');
const {storefrontRows}=await game('tools/civilization/reviewed-general-store.mjs');
const {shopWarmFrameReady}=await game('tools/civilization/shop-warm-exterior-plan.mjs');
const storefront=storefrontRows(source,JSON.parse(blueprint)).map(({x,y,z})=>({at:report.plot.origin.map((a,i)=>a+[x,y,z][i])}));
const target=pre.station.slice();target[1]+=1.4;
for(const [label,file]of [['warm','counter.png'],['cold','cold-counter.png']]){
 const pic=report.pictures[file];
 assert(pic.pack5Pending===0&&[pic.missing,pic.pending,pic.faults].every(a=>a.length===0));
 if(pic.ready){assert(pic.n>=4);continue;}
 assert.equal(pic.reason,'camera-selection');
 const shots=['indoor-','indoor-drawn-'].map(n=>'run/'+n+label+'.json').filter(p=>existsSync(new URL('./'+p,import.meta.url))).flatMap(json);
 const diagnostics=shots.map(e=>{
  assert(e.w.actor.grounded&&e.w.intent==='staff-sales-counter'&&e.w.id===row.worker);
  assert.deepEqual([e.w.restored,e.health,e.authority],[label==='cold',100,'canonical']);
  const view=visualFrameHandoff(storefront,e.frame,{target});
  return {frame:e.frame.frame,selected:view.expected,excluded:view.ineligible,reason:view.reason,selectedComplete:shopWarmFrameReady(view,plan.coverageMode)&&!e.pack5Pending&&!e.faults.length};
 });
 assert(new Set(diagnostics.filter(a=>a.selectedComplete).map(a=>a.frame)).size>=4);
 console.log(JSON.stringify({label,rawFrontageReady:pic.ready,diagnostics}));
}



