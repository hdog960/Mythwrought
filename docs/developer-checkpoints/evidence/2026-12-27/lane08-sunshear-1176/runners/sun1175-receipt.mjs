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
const base='0d877b0578aabd1c469ed6a2ca013a1f2f1ad944';
const get=f=>read(join(site,f)),j=f=>JSON.parse(get(f+'.json'));
const sha=b=>createHash('sha256').update(b).digest('hex'), pin=f=>sha(get(f+'.json'));
const eq=assert.deepEqual;
const r=j('report'),check=j('local-verification'),n=j('summary'),t=j('supervisor-timing'),q=j('intrinsic'),
 c=j('contract'),m=j('private-manifest'),h=j('historical-geometry'),native=j('native-report'),request=j('request');
const {readSessions,readDocumentHistory,checkColdCustody}=await open('tests/helpers/civ-prestige-cold-custody');
const audit=j('visit-audit'),profile=join(site,'profile'),custody=r.custody;
const normalize=x=>JSON.parse(JSON.stringify(x));
const strip=({createdMs,modifiedMs,...bytes})=>bytes;
eq((await readSessions(profile)).map(strip),audit.sessions.map(strip));
eq(normalize(await readDocumentHistory(profile,custody)),audit.documentHistory);
checkColdCustody(custody,audit);
const checks=f=>read(new URL('../checks/'+f+'.json',import.meta.url));
const closed=JSON.parse(checks('closed-profile'));
eq([closed.reportSha256,closed.visitAuditSha256],[pin('report'),pin('visit-audit')]);
// Optionally bind the entire original retained profile, with its original filesystem times.
if(process.argv[4]){
 const orig=resolve(process.argv[4]);
 const {readdirSync,lstatSync}=await import('node:fs');
 eq(await readSessions(orig),audit.sessions);
 eq(normalize(await readDocumentHistory(orig,custody)),audit.documentHistory);
 const files=readdirSync(orig,{recursive:true}).sort().filter(f=>lstatSync(join(orig,f)).isFile()).map(f=>{
   const bytes=read(join(orig,f));return [f,bytes.length,sha(bytes)];
 });
 eq([files.length,files.reduce((n,f)=>n+f[1],0),sha(JSON.stringify(files))],[closed.files,closed.bytes,closed.indexSha256]);
}
eq(pin('report'),'b2e72899705a9608a8aeb7cff40ae977a40ea2deac1f9d032bc8960e73d912b4');
eq(execFileSync('git',['-C',game,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),base);
const prior='be6c9e21c9441481bcc7a52cbd68af9ee7e0b7e7';
const gameBytes=path=>read(resolve(game,path));
const historical=path=>execFileSync('git',['-C',game,'show',prior+':'+path],{maxBuffer:20<<20});
eq(n.audit.original,sha(historical(n.audit.path)));
eq(n.audit.candidate,sha(gameBytes(n.audit.path)));
const changed=new Map();
for(const [path,digest] of [...q.harness.files,...q.dependencies.files]){
 const now=sha(gameBytes(path));
 if(now!==digest){
   eq(sha(historical(path)),digest,path);
   changed.set(path,{path,priorSha256:digest,currentSha256:now});
 }
}
eq([...changed.keys()].sort(),['arcane-retail','general-store','shop-wares'].map(x=>'src/civilization/original-'+x+'.mjs'));
const official=gameBytes('nonblock-stage-assets.json');
eq(sha(official),'2c83f6cb5a6f774e4968070f52a37c40939e71e9c3a35a95e24658b4605436e5');
const assets=JSON.parse(official).assets;
const area='./assets/civilization/ordinary-desert-production/';
const service=area+'services/'+r.sourceVersion+'.json.gz';
const diffs=Object.keys(m.assets).filter(k=>m.assets[k]!==assets[k]).sort();
eq([Object.keys(assets).length,Object.keys(m.assets).length],[2067,2068]);
eq(Object.keys(assets).filter(k=>!m.assets[k]),[]);
eq(diffs,[service,area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz',
 './','./index.html','./src/app-update.mjs','./sw-m5.js','./sw-nonblock-stage.js'].sort());
const production=gameBytes(area+'production-approvals.json.gz');
eq(sha(production),'162bfbefcef8e061d6a7be4da5c49fbf9a95937b0c67c4fe0b5b8f0c15b07ccb');
eq(assets[area+'production-approvals.json.gz'],sha(production));
eq(assets[service],undefined);
eq(m.assets[service],sha(get('intrinsic.json.geometry/'+r.sourceVersion+'.json.gz')));
eq(r.coldCache.entries[service],m.assets[service]);
for(const path of Object.keys(r.coldCache.entries))if(path!==service&&path!=='./'){
 eq(sha(gameBytes(path)),assets[path]);
 eq(assets[path],r.coldCache.entries[path]);
}
eq(n.rendererSha256,r.rendererSha256);
const decision=JSON.parse(checks('decision'));
eq([decision.status,decision.priorProductionVersions,decision.candidateVersions,decision.entries.length],['pending-canonical-review',614,1,1]);
const [entry]=decision.entries;
eq([entry.canonicalId,entry.sourceVersion,entry.role,entry.placementContractSha256],[r.source,r.sourceVersion,r.role.occupation,r.sourceContractSha256]);
const owner=j('reservation');
eq(owner.geometrySha256,'66beb544d6959a4fd07d439290657ef544f37d73b234f2535df5c8e690d73242');
eq([owner.commit,owner.geometry.road.slice(0,5),owner.distinctOwnerColumns,owner.geometry.road.length],[base,h.candidate.road,12,12]);
eq(owner.rootReservation.reservationSha256,r.rootReservationSha256);
eq([r.role.fixtures.length,r.role.routeOffset.length,r.overrides,r.handoff.cycle],[7,36,[],1]);
assert(r.role.fixtures.every(f=>f.numericId===172&&f.asset==='pack4:059'));
assert(Object.values(r.closestStations).length===2&&Object.values(r.closestStations).every(s=>s.mode==='grounded-actor'&&s.distance<.12));
const views=r.clerkViews.map(v=>({file:v.file,originStopped:v.originStopped,visitor:v.cell,
 actor:v.before.worker.actor.id,restored:v.before.worker.restored,intent:v.before.worker.intent,frames:[v.before.frame.frame,v.after.frame.frame]}));
eq(views.map(v=>v.file),['warm-clerk-1.png','warm-clerk-2.png','cold-clerk-1.png','cold-clerk-2.png']);
assert(check.verified && r.verified && r.installed && r.installedFunctional && !r.jobReady && !r.admitted && !r.poolCredit);
for (const [f,v] of Object.entries(check.hashes)) eq(sha(get(f)),v,f);
eq([r.source,r.sourceVersion,r.sourceContractSha256,r.plot,r.scope,r.handoff,r.inspectionWorkday.id],
   [check.source,check.sourceVersion,check.contract,check.plot,check.scope,check.handoff,check.worker]);
eq(r.role,inventoryInspectionFor(r.plot));
eq([r.role.occupation,r.role.stockPolicyRevision,r.role.publicService],['inventory-clerk',undefined,'inventory-inspection']);
eq([n.checkedTip,n.requestSha256,n.intrinsicSha256,sha(JSON.stringify(c))],[prior,pin('request'),pin('intrinsic'),r.sourceContractSha256]);
eq(request.source,n.source);
if (request.height !== undefined) eq(r.plot.origin[1],request.height);
assert(t.budgetMs===90000&&t.elapsedMs<=t.budgetMs);
eq(q.results.length,1);
const x=q.results[0];
eq([x.canonicalId,x.sourceVersion,x.state,x.placement,x.fixtureOverrides,x.workday.nativeBinding],
   [r.source,r.sourceVersion,'native-compatible',c,r.overrides,r.role]);
const bytes=gunzipSync(get('intrinsic.json.geometry/'+r.sourceVersion+'.json.gz'));
eq(sha(bytes),r.sourceVersion);
const b=JSON.parse(bytes);
const {inventoryWorktableOverrides}=await open('src/civilization/reviewed-hearth-overlay');
eq(r.overrides,inventoryWorktableOverrides(b,r.sourceVersion));
eq(c.entrances.map(e=>e.at),b.portals.filter(p=>p.from==='outside').map(p=>p.at));
eq(b.placements.filter(p=>p.role==='furnishing').length,r.role.fixtures.length);
eq(native.results[0].accepted.mountedEntrances,c.entrances.map(e=>({...e,at:e.at.map((v,i)=>v+r.plot.origin[i])})));
eq(h.candidate,nativeOwnerGeometry(j('pair'),c,native.results[0].accepted.institutionRoad?.course));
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
 nativeBase:prior,nativeSummarySha256:pin('summary'),currentCanonicalCount:614,queueRevisionReported:1175,
 rootReservationSha256:r.rootReservationSha256,rootReservation:owner.rootReservation,
 ownerEvidenceSha256:pin('reservation'),fullOwnerGeometrySha256:owner.geometrySha256,
 ownership:{distinctColumns:12,pavers:3,endpoints:2,additionalPublicApproach:7,additionalPavers:0},
 installed:true,candidateOnly:true,rendererSha256:r.rendererSha256,rendererChanged:false,authoredPlacements:b.placements.length,
 sourceAssetSha256:m.assets[service],runtime:{canonicalManifestSha256:sha(official),privateManifestSha256:pin('private-manifest'),
 productionApprovalsSha256:sha(production),decisionSha256:sha(checks('decision')),builderHead:decision.builderHead,
 source:entry.source,changedAssetPaths:diffs,priorIntrinsicDependencyDifferences:[...changed.values()]},
 acknowledgement:r.confirmationMessage,actualGroundedVisits:r.closestStations,clerkViews:views,
 visualSelection:{warm:views[1].file,offer:'counter.png',acknowledged:'confirmed.png',saved:'saved.png',restored:views.slice(2).map(v=>v.file)},
 coldLedgerByteIdentical:get('ledger.json').equals(get('cold-ledger.json')),coldExactOwners:r.cold.exactOwners,
 restoredWorker:r.cold.worker.id,offline:r.cold.offline,coldLedgerSha256:pin('cold-ledger'),coldWorkdaySha256:pin('cold-workday'),
 custody:{launcherSha256:custody.launcherSha256,sessions:audit.sessions.map(({name,sha256})=>({name,sha256})),
 historySha256:audit.documentHistory.sha256,documentVisits:audit.documentHistory.rows.length,closedProfileNoteSha256:sha(checks('closed-profile'))},
 verifiedFunctional:true,installedFunctional:true,jobReady:false,ordinarySitesVerified:1,catalogSitesRequired:2,
 admitted:false,cataloged:false,poolCredit:false,pendingIndependentReview:true
};
assert(receipt.coldWorkdayByteIdentical && verifyCompanionPins(receipt,get));
for (const field of ['reportSha256','nativePairSha256','manifestSha256'])
 assert(!verifyCompanionPins({...receipt,[field]:'0'.repeat(64)},get));
console.log(JSON.stringify(receipt,null,2));
