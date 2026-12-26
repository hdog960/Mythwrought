// Run from the extracted handoff. Each SITE argument is the site/ directory in one of the five separate evidence ZIPs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const [game,...sites]=process.argv.slice(2);
assert.ok(game && sites.length===2);
const get = path => import(pathToFileURL(resolve(game,path)));
const {verifyCompanionPins}=await get('tools/civilization/read-tracked-pool-receipt.mjs');
const {projectVerifiedPool}=await get('tools/civilization/verified-pool-projection.mjs');
const {requireNewAlphaBuilding}=await get('src/civilization/alpha-building-scope.mjs');
const {villageBakeries}=await get('src/civilization/original-village-bakeries.mjs');
const {nativeOwnerGeometry}=await get('tools/civilization/prestige-owner-claims.mjs');
const base='assets/civilization/ordinary-desert-production/';
const {pins}=await get(base+'catalog-pins.mjs');
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>readFileSync(join(game,p));
const raw=gunzipSync(read(base+'production-approvals.json.gz'));
assert.equal(sha(raw),pins.expectedApprovalSha256);
const {admissions}=JSON.parse(raw);
const audit=JSON.parse(readFileSync('bk-owner-geometry.json'));
const alternates=JSON.parse(readFileSync('bk-alts.json'));
const registry={approvedCount:admissions.length,alphaTarget:1515};
const rows=[],workingJobCandidates=[],receipts=new Map(),observations=[],seen=new Set();
for(const site of sites) {
 const data=n=>readFileSync(join(site,n));
 const r=JSON.parse(data('job-ready-receipt.json'));
 const id=r.source,version=r.version,row=villageBakeries.find(e=>e.canonicalId===id&&e.sourceVersion===version);
 assert.ok(row && !seen.has(id) && !admissions.some(e=>e.canonicalId===id||e.sourceVersion===version));
 seen.add(id);
 requireNewAlphaBuilding({canonicalId:id,sourceVersion:version});
 assert.ok(verifyCompanionPins(r,data));
 assert.equal(sha(data('original-source.json')),version);
 assert.equal(sha(data('native-report.json')),r.nativeReportSha256);
 assert.equal(sha(data('ledger.json')),r.ledgerSha256);
 assert.equal(sha(data('workday.json')),r.workdaySha256);
 assert.ok(data('ledger.json').equals(data('cold-ledger.json')) && data('workday.json').equals(data('cold-workday.json')));
 const a=audit.sites.find(s=>s.candidate.owner===id), old=a.candidate;
 const {accepted}=JSON.parse(data('native-report.json')).results[0];
 const geo=nativeOwnerGeometry(JSON.parse(data('pair.json')),{canonicalId:id,sourceVersion:version,dimensions:row.contractDimensions,orientations:[0]},accepted.institutionRoad?.course);
 for(const [key,val] of Object.entries(geo))assert.deepEqual(old[key],val);
 assert.deepEqual([r.admitted,r.verifiedFunctional,r.installedFunctional,r.ordinarySitesVerified,r.itemName,r.capacity,r.prices],[false,true,true,1,'Bread',8,{buy:120,sell:80}]);
 const conflicts=Array.from(new Set([a.donorComparison,...a.historical,...a.withinBatch].filter(x=>x?.reasons.length).map(x=>x.owner)));
 const alternate=alternates.choices.find(x=>x.canonicalId===id);
 assert.equal(Boolean(alternate),conflicts.length>0);
 if(alternate)assert.ok(alternate.sourceVersion===version && alternate.seed!==geo.seed && alternate.installed===false);
 const entry={id,version,stage:'job-ready',verifiedReady:true};
 // Use an in-memory hold to keep conflicting functional-test plots out of dispatch in this review.
 if(conflicts.length)entry.catalogHold={reason:'Original test plot intersects known geometry. Review the separate fresh pair with the live owner list.'};
 const evidence={receiptPath:row.key+'/job-ready-receipt.json',sourceSeal:version,jobReportSha256:r.reportSha256,nativePairSha256:r.nativePairSha256,manifestSha256:r.manifestSha256};
 rows.push(entry);receipts.set(evidence.receiptPath,r);workingJobCandidates.push({...entry,evidence,eligibility:'job-verified'});
 observations.push({id,version,name:r.name,proofSite:r.scope.site,conflicts,alternateNative:alternate?.site??null,liveQueueChecked:false});
}
const p=projectVerifiedPool({registry,revision:'local-two-bakery-review',rows,eligibilityPool:{workingJobCandidates,workerFreeCandidates:[]}},admissions,key=>receipts.get(key));
assert.deepEqual([p.count,p.placementHeldCount,p.dispatchableCount,p.excluded.length,p.preparationBacklog.length],[2,0,2,0,0]);
console.log(JSON.stringify({localOnly:true,approved:registry.approvedCount,newAdmissions:0,verifiedFunctional:p.count,
 localPlotConflicts:p.placementHeldCount,noKnownHistoricalConflict:p.dispatchableCount,activeReservationsClaimed:0,
 observations,entries:p.entries},null,2));
