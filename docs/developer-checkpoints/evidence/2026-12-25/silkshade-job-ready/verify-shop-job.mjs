// Re-proves saved Village shop jobs from their files alone, then writes one receipt. Run from a checkout with the patch applied:
//   node verify-shop-job.mjs EVIDENCE_DIR [--write]
// Reads only. It opens no browser and grants no placement, approval or catalogue row.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFile,readdir,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {gunzipSync} from 'node:zlib';
const [dir,flag]=process.argv.slice(2),root=process.cwd(),repo=p=>import(pathToFileURL(resolve(root,p))),sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
const [{generalStoreSources,prepareReviewedGeneralStore},{openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope},{deliveryStockForPolicy},{saveFingerprint},{routePosition},{settlementClassForSite}]=await Promise.all(
  ['src/civilization/original-general-store.mjs','src/civilization/placement-stage.mjs','src/age-of-discovery/commerce-settlement.mjs','src/persistence.mjs','src/civilization/workplace-citizen.mjs','src/civilization/settlement-identity.mjs'].map(repo));
const read=n=>readFile(resolve(dir,n)),json=async n=>JSON.parse(await read(n));
const blueprint=JSON.parse(gunzipSync(await read('original-source.json.gz'))),source=generalStoreSources.find(s=>s.canonicalId===blueprint.id),bound=await prepareReviewedGeneralStore(blueprint,sha(blueprint));assert(bound,'the archived original is not the registered source');
const role=JSON.parse(JSON.stringify(bound.role)),delivery=deliveryStockForPolicy(source.stockPolicyRevision),manifestBytes=await read('private-manifest.json'),{assets}=JSON.parse(manifestBytes);
// The sealed build ran this checkout's own shop code, not another copy of it.
for(const file of ['original-general-store','ordinary-reviewed-general-store','original-shop-wares','paired-reviewed-store-street','desert-village-workplaces','trade-materializer'].map(n=>'./src/civilization/'+n+'.mjs'))
  assert.equal(assets[file],sha(await readFile(resolve(root,file))),'the sealed run used different code: '+file);
const sites=[];
for(const site of (await readdir(dir,{withFileTypes:true})).filter(d=>d.isDirectory()).map(d=>d.name).sort()){
  const [reportBytes,pairBytes,nativeBytes,ledger,workday]=await Promise.all(['report.json','pair.json','native-report.json','ledger.json','workday.json'].map(n=>read(site+'/'+n))),r=JSON.parse(reportBytes),{placement,paving}=JSON.parse(pairBytes);
  const scope=villagePlacementStageScope(placement);assert(consecutiveVillageRoadStages(placement,paving,scope));const stage=openVillagePlacementStage(paving,scope).stage,[plot]=stage.plots,at=(p,half=0)=>p.map((v,i)=>v+plot.origin[i]+(i===1?0:half));
  assert.equal(settlementClassForSite(scope.site),'village');assert.deepEqual([stage.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,source.canonicalId,source.sourceVersion,0]);
  assert.deepEqual([r.scope,r.plot,r.role,r.pairSha256,r.reportPin,r.manifestSha256],[scope,plot,role,sha(pairBytes),sha(nativeBytes),sha(manifestBytes)]);
  assert.deepEqual([r.candidateOnly,r.installed,r.admitted,r.verified,r.jobReady,r.errors,r.saved,r.originClosed],[true,true,false,true,true,[],'World edits verified and saved','ECONNREFUSED']);
  const native=JSON.parse(nativeBytes),[n]=native.results;assert(native.saveUnchanged&&n.state==='native-placement');assert.deepEqual([n.accepted.origin,n.accepted.stageSha256,n.accepted.pavedStageSha256,n.accepted.interiors.role],[plot.origin,sha(placement),sha(paving),role.occupation]);
  assert.deepEqual(n.accepted.interiors.nativeWorkday.publicCell,at(role.publicCell));const courses=n.accepted.interiors.pairedPublicCourses??[n.accepted.interiors.publicCourse];assert(courses.length===(source.paired?2:1)&&courses.every(c=>c.forward.ok&&c.reverse.ok));
  // Live construction: street, every authored fixture, and all six save banks.
  assert.deepEqual(r.held.receipt,{placementSha256:sha(placement),pavedStageSha256:sha(paving),plots:[plot]});assert(r.held.physical.length===stage.road.length&&r.held.physical.every(b=>b===71));
  assert.deepEqual(r.held.fixtures.map(f=>[f.asset,...f.at]),role.fixtures.map(f=>[f.asset,...at(f.at)]));for(const [bank,rows] of Object.entries(stage.staged).filter(([k])=>k!=='base'))assert.equal(r.held.owners[bank],sha(rows),bank);
  // Genuine workday: both stations reached, and never open before one finished shift.
  const id=scope.site+':'+role.key+':'+role.occupation,station=at(role.route.at(-1),.5),bench=at(role.route[0],.5),near=(p,q)=>p&&Math.hypot(p[0]-q[0],p[2]-q[2])<=.18;
  assert(r.timeline.some(t=>t.completedCycles===0&&t.intent===role.intents.rest[0]&&near(t.position,station)&&!t.tradeAvailable),'no closed first stand at the counter');assert(r.timeline.some(t=>t.intent===role.intents.rest[1]&&near(t.position,bench)));
  assert(r.timeline.every(t=>!t.tradeAvailable||t.completedCycles>=1));const {off}=r.restockMovement;assert(off.available===false&&off.w.id===id);
  for(const {w,p} of [...r.warm.workers,...r.cold.workers])assert(w.id===id&&w.actor.grounded&&w.intent===role.intents.rest[0]&&near(w.actor.position,station)&&p.onGround&&!p.creative&&[p.x,p.z].map(Math.floor).join()===[at(role.publicCell)[0],at(role.publicCell)[2]].join());
  // Paid ledger, recomputed from the saved bytes.
  const doc=JSON.parse(ledger),state=JSON.parse(doc.state),of=k=>doc.receipts.filter(x=>x.request.source===k).map(x=>JSON.parse(x.outcome)),trades=of('civ:commerce:action'),stock=of('civ:commerce:restock');
  assert.deepEqual(trades.map(t=>[t.merchantId,t.itemId,t.side,t.quantity,t.totalUnits]),[['buy',120],['sell',80],['buy',120]].map(([side,units])=>[source.canonicalId,delivery.itemId,side,1,units]));assert.deepEqual(r.trades.map(t=>t.actual),trades);
  let prior=0,units=0;for(const s of stock){const due=delivery.dailyTopUp?null:Math.min(s.cycle,8)-Math.min(prior,8);assert(s.cycle>prior&&s.itemId===delivery.itemId&&(due===null||s.quantity===due));prior=s.cycle;units+=s.quantity;}assert(stock.length===2);
  const {wallet,funds,stock:left,lastSupplyCycle}=state.merchantAccount;assert.deepEqual([wallet,funds,left,lastSupplyCycle,state.inventory.stock],[840,1160,units-1,prior,{[delivery.itemId]:1}]);
  const saved=JSON.parse(workday),day=JSON.parse(saved.payload),route=role.route.map(p=>at(p,.5));assert.deepEqual([saved.checksum,day.id,day.placement],[saveFingerprint(saved.payload),id,sha(placement)]);assert(day.movement.completedCycles>=2&&routePosition(day.movement,n.accepted.interiors.nativeWorkday.route[0],[n.accepted.interiors.nativeWorkday.route.slice(1),n.accepted.interiors.nativeWorkday.route.slice(0,-1).reverse()])&&route.length===n.accepted.interiors.nativeWorkday.route.length);
  for(const phase of [r.warm,r.cold])assert.deepEqual([phase.ledgerSha256,phase.workdaySha256],[sha(ledger),[sha(workday)]]);
  assert(r.cold.fromServiceWorker&&r.cold.offline&&r.cold.exactOwners&&r.cold.sameWorker&&r.cold.recovered.restored&&r.cold.glError===0&&!r.cold.contextLost&&r.cold.startedMs>r.warm.closedMs&&r.custody.launches.length===2);
  for(const [name,pin] of Object.entries(r.pictures))assert.equal(sha(await read(site+'/'+name+'.png')),pin,name);
  sites.push({scope,origin:plot.origin,settlement:r.settlement,reportSha256:sha(reportBytes),nativeReportSha256:sha(nativeBytes),pairSha256:sha(pairBytes),placementSha256:sha(placement),pavingSha256:sha(paving),ledgerSha256:sha(ledger),workdaySha256:sha(workday),wallSeconds:Math.round(r.wallSeconds)});
}
assert(sites.length&&new Set(sites.map(s=>s.scope.seed)).size===sites.length,'sites must be independent worlds');
const receipt={source:source.canonicalId,version:source.sourceVersion,building:source.building,role:role.occupation,ware:{item:delivery.itemId,policy:source.stockPolicyRevision,buy:120,sell:80,capacity:8,rule:delivery.dailyTopUp?'daily top-up':'one per completed workday, eight in all'},
  placementContractSha256:source.placementSha256,manifestSha256:sha(manifestBytes),verifiedFunctional:true,admitted:false,candidateOnly:true,ordinarySitesVerified:sites.length,catalogSitesRequired:2,sites};
if(flag==='--write')await writeFile(resolve(dir,'job-ready-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({ok:true,source:receipt.source,sites:sites.map(s=>s.settlement+' '+s.scope.site),verified:sites.length}));
