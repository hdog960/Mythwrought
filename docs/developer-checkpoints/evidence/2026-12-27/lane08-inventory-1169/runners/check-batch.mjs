// Run in the extracted bundle. This reader does not install or launch the game.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=f=>JSON.parse(readFileSync(f));
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const q=read('batch.json'), index=read('checks/source-index.json'), controls=read('checks/inv-owner.json');
const eq=assert.deepStrictEqual, sites=new Set(controls.previousSites), keys=new Set();
eq([q.patchSha256,q.development,q.official,q.queue,q.alphaSha256,q.poolCredit,q.pendingIndependentReview],
 [digest(q.patch),controls.head,controls.admissionsTotal,controls.queueRevisionReported,controls.alphaSha256,false,true]);
eq(q.rows.length,8);
eq(q.rows.map(x=>x.key).sort(),Object.keys(index).sort());
eq(q.rows.filter(x=>x.receipt).map(x=>x.key).sort(),readdirSync('sites').sort());
for(const r of q.rows) {
 const {id,v,p}=index[r.key];
 eq([r.source,r.version,r.contract,r.poolCredit,r.admitted],[id,v,p,false,false]);
 assert(!keys.has(id));keys.add(id);
 if(!r.receipt){eq(r.status,'no-installed-proof');
   eq(r.installedFunctional,false);
   eq(read(r.hold).canonicalId,r.source);
   continue;}
 const dir='sites/'+r.key+'/';
 eq(r.receipt,dir+'receipt.json');
 eq(digest(r.receipt),r.receiptSha256);
 const c=read(r.receipt), report=read(dir+'report.json');
 for(const field of ['source','version','contract','building','scope','plot','worker','name','fixtures','routePoints','routeSha256','stationFixtures','visitorReturns','supervisedMs','manifestSha256','reportSha256','nativeReportSha256','nativePairSha256'])eq(r[field],c[field],field);
 eq([c.poolCredit,c.cataloged,c.admitted,c.pendingIndependentReview,c.coldWorkdayByteIdentical,c.ledgerUnchanged,c.commerce,c.offlineOrigin,c.settingsSave],
 [false,false,false,true,true,true,false,'ECONNREFUSED','World edits verified and saved']);
 assert(!sites.has(r.scope.site));sites.add(r.scope.site);
 eq(report.beforeHandoff.duty.record,c.inspection);
 eq(c.inspection.kind,r.key==='sleetgrove'?'storage':'inventory');
 eq(c.inspection.cycle,c.handoff.cycle);
 eq(report.cold.snapshot.duty.record,c.inspection);
 const launch=r.key==='bridgefrost'?'inv1163b-open':r.nativeRun.startsWith('a')?'inv1163-aligned-open':'inv1163-open';
 eq(digest('runners/'+launch+'.mjs'),read(dir+'summary.json').scriptSha256);
 eq(c.stationFixtures.map(s=>s.numericId),[172,172]);
 eq(c.stationFixtures.map(s=>s.at),[c.inspection.inspected,c.inspection.recorded]);
 eq(report.cold.snapshot.duty.handoff,c.handoff);
 eq([digest(dir+'report.json'),digest(dir+'pair.json'),digest(dir+'private-manifest.json')],[c.reportSha256,c.nativePairSha256,c.manifestSha256]);
 const actual=Object.values(report.closestStations);
 eq(actual.length,r.stationFixtures.length);
 for(const {waypoint} of r.stationFixtures) {
   const s=report.closestStations[waypoint];
   assert(s && Number.isFinite(s.distance) && s.distance<0.18, r.key+' station '+waypoint);
   eq(s.mode,'grounded-actor');
 }
 for(const arrival of report.visitorReturns??[]){
   assert(arrival.status.includes('returned safely to spawn') && !arrival.pose.creative);
   eq([arrival.pose.x,arrival.pose.z],[.5,.5]);
 }
 console.log(r.key, r.scope.site, c.routePoints, 'waypoints, greatest sampled station distance',Math.max(...actual.map(s=>s.distance)).toFixed(3));
}
