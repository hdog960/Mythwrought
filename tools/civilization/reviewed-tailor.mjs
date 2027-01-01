import assert from 'node:assert/strict';
import{createHash}from'node:crypto';
import{readFileSync}from'node:fs';
import{generalStoreSources,prepareReviewedGeneralStore}from'../../src/civilization/original-general-store.mjs';
import{openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope}from'../../src/civilization/placement-stage.mjs';
import{deliveryStockForPolicy}from'../../src/age-of-discovery/commerce-settlement.mjs';
import{saveFingerprint}from'../../src/persistence.mjs';
import{routePosition}from'../../src/civilization/workplace-citizen.mjs';
import{settlementClassForSite}from'../../src/civilization/settlement-identity.mjs';
import{checkKnownColdCustody}from'../../tests/helpers/civ-prestige-known-cold-custody.mjs';
const sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
export function finiteTailorOccupationSchema(source){
 if(source?.worker?.occupation==='tailor')return 'tailor';
 if(source?.canonicalId==='r2:tailor:enchanted-forest:medium:01'&&source.sourceVersion==='ae77f28d6dbb6c00356fa38112f2565b5f7c97323353706bf7e406431ee4010d'&&source.placementSha256==='455921d10f8c52bf8023e5c80ff4b9ee274e8128ec6cb498436ab027df977d7c'&&source.exactMoonthreadFittedRole===true&&source.occupation==='tailor'&&source.finiteDelivery===true&&source.dailyTopUp===false)return 'tailor';
 return null;
}
export async function verifyReviewedTailor({entry,prefab,sites,artifacts,readArtifact}){
 const source=generalStoreSources.find(s=>s.category==='tailor'&&s.canonicalId===entry.canonicalId&&s.sourceVersion===entry.sourceVersion);assert(source&&finiteTailorOccupationSchema(source)==='tailor'&&source.finiteDelivery);assert.deepEqual([entry.biome,entry.role,entry.classes,prefab.subject.role,prefab.evidence.authoredRole.artifactSha256,sha(entry.placement)],[source.biome,'tailor',['village'],'tailor',source.sourceVersion,source.placementSha256]);assert(sites.length===2&&artifacts.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2);
 const read=async pin=>{assert.match(pin??'',/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(pin));assert.equal(sha(b),pin);return b};const blueprint=JSON.parse(await read(source.sourceVersion)),bound=await prepareReviewedGeneralStore(blueprint,source.sourceVersion);assert(bound);const role=structuredClone(bound.role),delivery=deliveryStockForPolicy(source.stockPolicyRevision),pins=[];
 for(const site of sites){const s=site.scope,e=site.evidence,a=artifacts.find(a=>a.site===s.site);assert(a);assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],['village',source.biome,0,'ordinary','ordinary']);assert.equal(e.bearing.artifactSha256,e.road.artifactSha256);assert.equal(e.gameplay.artifactSha256,e.settingsSave.artifactSha256);assert.equal(e.gameplay.artifactSha256,e.offlineRecovery.artifactSha256);const reportPin=e.gameplay.artifactSha256,reportBytes=await read(reportPin),pairBytes=await read(a.pairSha256),nativeBytes=await read(e.bearing.artifactSha256),ledger=await read(a.ledgerSha256),workday=await read(a.workdaySha256),manifestBytes=await read(s.runtimeDependenciesSha256),r=JSON.parse(reportBytes),{placement,paving}=JSON.parse(pairBytes);assert.deepEqual([s.site,s.seed,s.generator,s.origin,s.placementSha256,s.pavingSha256],[r.scope.site,r.scope.seed,r.scope.generator,r.plot.origin,sha(placement),sha(paving)]);
  const manifest=JSON.parse(manifestBytes);for(const path of ['src/civilization/original-general-store.mjs','src/civilization/ordinary-reviewed-general-store.mjs','src/civilization/original-shop-wares.mjs','src/civilization/paired-reviewed-store-street.mjs','src/civilization/desert-village-workplaces.mjs','src/civilization/trade-materializer.mjs','src/civilization/workplace-citizen.mjs','src/persistence.mjs'])assert.equal(manifest.assets['./'+path],sha(readFileSync(new URL('../../'+path,import.meta.url))),'Changed sealed tailor job receiver '+path);
  const scope=villagePlacementStageScope(placement);assert(consecutiveVillageRoadStages(placement,paving,scope));const stage=openVillagePlacementStage(paving,scope).stage,[plot]=stage.plots,at=(p,half=0)=>p.map((v,i)=>v+plot.origin[i]+(i===1?0:half));
  assert.equal(settlementClassForSite(scope.site),'village');assert.deepEqual([stage.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,source.canonicalId,source.sourceVersion,0]);
  assert.deepEqual([r.scope,r.plot,r.role,r.pairSha256,r.reportPin,r.manifestSha256],[scope,plot,role,sha(pairBytes),sha(nativeBytes),sha(manifestBytes)]);
  assert.deepEqual([r.candidateOnly,r.installed,r.admitted,r.verified,r.jobReady,r.errors,r.saved,r.originClosed],[true,true,false,true,true,[],'World edits verified and saved','ECONNREFUSED']);
  const native=JSON.parse(nativeBytes),[n]=native.results;assert.deepEqual([native.site.id,native.seed,native.generator,n.canonicalId,n.sourceVersion],[scope.site,scope.seed,scope.generator,source.canonicalId,source.sourceVersion]);assert(native.saveUnchanged&&n.state==='native-placement');assert.deepEqual([n.accepted.origin,n.accepted.stageSha256,n.accepted.pavedStageSha256,n.accepted.interiors.role],[plot.origin,sha(placement),sha(paving),role.occupation]);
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
  const moonthreadPractical=source.exactMoonthreadFittedRole===true&&source.canonicalId==='r2:tailor:enchanted-forest:medium:01'&&source.sourceVersion==='ae77f28d6dbb6c00356fa38112f2565b5f7c97323353706bf7e406431ee4010d'&&r.warmUnion&&r.coldUnion;assert.deepEqual(Object.keys(r.pictures).sort(),moonthreadPractical?['cold-counter','counter','exterior','front','settings-save','trade-confirmed','workroom']:['cold-counter','counter','exterior','workroom']);for(const [name,pin] of Object.entries(r.pictures)){assert.equal(a.picturePins[name],pin);await read(pin);}

  const audit=JSON.parse(await read(a.coldAuditSha256));checkKnownColdCustody(r.custody,audit);assert(r.cold.recovered.id===id&&r.cold.recovered.restored);pins.push(reportPin,a.ledgerSha256,a.workdaySha256,a.coldAuditSha256,a.picturePins.exterior,a.picturePins.workroom);
 }assert.equal(new Set(pins).size,pins.length);return pins;
}


