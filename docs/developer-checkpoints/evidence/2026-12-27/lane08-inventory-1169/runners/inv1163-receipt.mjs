// Build a candidate for Dot's independent check. No queue or catalog writes.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const [game,site]=process.argv.slice(2);
const open=f=>import(pathToFileURL(resolve(game,f+'.mjs')));
const {verifyCompanionPins}=await open('tools/civilization/read-tracked-pool-receipt');
const {nativeOwnerGeometry}=await open('tools/civilization/prestige-owner-claims');
const {inventoryInspectionFor}=await open('src/civilization/original-inventory-inspection');
const base='15a1da0add3900df17bd384ed09ab37e6627fcd4';
const get=f=>read(join(site,f)),j=f=>JSON.parse(get(f+'.json'));
const sha=b=>createHash('sha256').update(b).digest('hex'), pin=f=>sha(get(f+'.json'));
const eq=assert.deepEqual;
const r=j('report'),check=j('local-verification'),n=j('summary'),t=j('supervisor-timing'),q=j('intrinsic'),
 c=j('contract'),m=j('private-manifest'),h=j('historical-geometry'),native=j('native-report'),request=j('request');
const sm='src/civilization/settlement-materializer.mjs';
const original=f=>execFileSync('git',['-C',game,'show',base+':'+f],{maxBuffer:20*1024*1024});
// The separately tested Bridgefrost build adds only an exact paired-entrance check.
const hill='src/civilization/ordinary-theater-hill.mjs', before=read(new URL('../checks/pre-Bridgefrost-hill.mjs',import.meta.url));
eq(sha(before),'9bb750d24d0ef1d2270070bd95ba8311cc38d4296cc6b6abb3888ccd7a08aa27');
const final=read(resolve(game,hill));
const isBridge=r.source==='r1:greenhouse:snow:large:001';
if (sha(final)!==sha(before)) {
  eq(sha(final),'851e918564fff14995599feb451853f1cb0ac756279eb4267ab182382c28402f');
  const from=final.toString().indexOf(' // Bridgefrost has two separate north doors.');
  const to=final.toString().indexOf(' if(doors.length===2&&!stockBarn&&!bridgefrost){',from);
  assert(from>0&&to>from);
  eq(sha(final.toString().slice(0,from)+final.toString().slice(to).replace('&&!stockBarn&&!bridgefrost','&&!stockBarn')),sha(before));
}
const expectedFile=f=>f===hill&&!isBridge?before:read(resolve(game,f));
assert(check.verified && r.verified && r.installed && r.installedFunctional && !r.jobReady && !r.admitted && !r.poolCredit);
for (const [f,v] of Object.entries(check.hashes)) eq(sha(get(f)),v,f);
eq([r.source,r.sourceVersion,r.sourceContractSha256,r.plot,r.scope,r.handoff,r.inspectionWorkday.id],
   [check.source,check.sourceVersion,check.contract,check.plot,check.scope,check.handoff,check.worker]);
eq(r.role,inventoryInspectionFor(r.plot));
eq([r.role.occupation,r.role.stockPolicyRevision,r.role.publicService],['inventory-clerk',undefined,'inventory-inspection']);
eq([n.checkedTip,n.requestSha256,n.intrinsicSha256,sha(JSON.stringify(c))],[base,pin('request'),pin('intrinsic'),r.sourceContractSha256]);
eq(request.source,n.source);
if (request.height !== undefined) eq(r.plot.origin[1],request.height);
eq(n.audit.candidate,sha(expectedFile(n.audit.path)));
eq(n.audit.original,sha(original(n.audit.path)));
assert(t.budgetMs===90000&&t.elapsedMs<=t.budgetMs);
for(const [path,digest] of [...q.harness.files,...q.dependencies.files])eq(sha(expectedFile(path)),digest,path);
for(const key of ['src/civilization/ordinary-theater-hill.mjs','src/civilization/village-plot.mjs',sm])
 eq(m.assets['./'+key],sha(expectedFile(key)),key);
eq(q.results.length,1);
const x=q.results[0];
eq([x.canonicalId,x.sourceVersion,x.state,x.placement,x.fixtureOverrides,x.workday.nativeBinding],
   [r.source,r.sourceVersion,'native-compatible',c,r.overrides,r.role]);
const bytes=gunzipSync(get('intrinsic.json.geometry/'+r.sourceVersion+'.json.gz'));
eq(sha(bytes),r.sourceVersion);
const b=JSON.parse(bytes);
const {inventoryWorktableOverrides}=await open('src/civilization/reviewed-hearth-overlay');
eq(r.overrides,inventoryWorktableOverrides(b,r.sourceVersion));
const swaps={'r1:farm-barn:enchanted-forest:large:002':[4103,4106],'r1:greenhouse:mountain:large:002':[5115,5117],'r1:greenhouse:snow:large:001':[3424,3427]};
eq(r.overrides,(swaps[r.source]??[]).map(i=>[i,{asset:'pack4:059',numericId:172}]));
for(const [i] of r.overrides)eq([b.placements[i].asset,b.placements[i].role,b.placements[i].workingMechanics],['live:wood','furnishing',false]);
eq(c.entrances.map(e=>e.at),b.portals.filter(p=>p.from==='outside').map(p=>p.at));
eq(b.placements.filter(p=>p.role==='furnishing').length,r.role.fixtures.length);
eq(native.results[0].accepted.mountedEntrances,c.entrances.map(e=>({...e,at:e.at.map((v,i)=>v+r.plot.origin[i])})));
eq(h.candidate,nativeOwnerGeometry(j('pair'),c,native.results[0].accepted.institutionRoad?.course));
const owners=read(new URL('../checks/inv-owner.json',import.meta.url));
eq(sha(owners),h.screen.indexSha256);
assert(!JSON.parse(owners).previousSites.includes(r.scope.site));
const runner=read(new URL(r.observerCourse?'./inv1163-aisle.mjs':'./inv1163-continue.mjs',import.meta.url));
eq(sha(runner),r.runnerSha256);
for(const q of r.visitorReturns??[]) {
 assert([r.nativeWorkers[0].publicCell,r.observerCourse?.aisle,r.observerCourse?.closer].some(p=>p?.join()===q.point.join()));
 assert(!q.pose.creative&&q.status.includes('returned safely to spawn'));
}
if (r.observerCourse) {
 const walkable=new Set(b.walkable.map(String));
 for(const [i,cell] of r.observerCourse.aislePath.entries()){
  assert(walkable.has(String(cell)));
  if(i)eq(Math.hypot(...cell.map((v,j)=>v-r.observerCourse.aislePath[i-1][j])),1);
 }
}
const receipt={
 schema:'mythwrought.inventory-inspection-site-candidate.v1',development:base,alphaSha256:n.alphaSha256,
 source:r.source,version:r.sourceVersion,contract:check.contract,building:r.role.building,scope:r.scope,plot:r.plot,name:r.name,
 occupation:r.role.occupation,worker:check.worker,fixtures:check.fixtures,stationFixtures:r.role.inspectionStations.map(({fixture,waypoint,label,room})=>{
  const {at,numericId}=r.role.fixtures[fixture];
  return {label,room,at,numericId,waypoint};
 }),routePoints:check.routePoints,routeSha256:sha(JSON.stringify(r.role.routeOffset)),verifiedMovementTicks:x.workday.verifiedMovementTicks,
 roadCells:n.roadCells,supervisedMs:t.elapsedMs,handoff:r.handoff,inspection:r.beforeHandoff.duty.record,substitutions:r.overrides,visitorReturns: (r.visitorReturns?.length ?? 0),commerce:false,ledgerUnchanged:true,
 settingsSave:r.saved,offlineOrigin:r.cold.originState,coldWorkdayByteIdentical:get('workday.json').equals(get('cold-workday.json')),
 reportSha256:pin('report'),nativePairSha256:pin('pair'),manifestSha256:pin('private-manifest'),nativeReportSha256:pin('native-report'),
 pins:{intrinsic:pin('intrinsic'),workday:pin('workday'),ledger:pin('ledger'),ownerGeometry:pin('historical-geometry'),
   visitAudit:pin('visit-audit'),runner:r.runnerSha256,localVerification:pin('local-verification')},screenshots:r.screenshots,
 verifiedFunctional:true,installedFunctional:true,jobReady:false,ordinarySitesVerified:1,catalogSitesRequired:2,
 admitted:false,cataloged:false,poolCredit:false,pendingIndependentReview:true
};
assert(receipt.coldWorkdayByteIdentical && verifyCompanionPins(receipt,get));
for (const field of ['reportSha256','nativePairSha256','manifestSha256'])
 assert(!verifyCompanionPins({...receipt,[field]:'0'.repeat(64)},get));
console.log(JSON.stringify(receipt,null,2));
