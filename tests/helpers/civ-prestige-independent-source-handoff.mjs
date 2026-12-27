// Handoff envelope only. The already-required stock role/native/visual owner
// verifier must run independently; this function cannot grant catalog approval.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const parse=b=>JSON.parse(b.toString('utf8'));
const bytes=b=>Buffer.isBuffer(b)&&b.length>0;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const pin=/^[a-f0-9]{64}$/;
const date=n=>new Date(n).toISOString();
const required=['report.json','job-ready-receipt.json','native.json','pair.json','private-manifest.json','ledger.json','workday.json','cold-ledger.json','cold-workday.json','cold-audit.json'];
export function independentSourceHandoff({files,source,sourceVersion,scope,batchId,sourceProofCompletedAtMs,packagedAtMs,peerStatus='unknown',profileMode='independent',reviewState='pending-root-direct-review'}){
 assert(typeof source==='string'&&source.length>0&&pin.test(sourceVersion)&&scope&&typeof batchId==='string');
 assert.equal(profileMode,'independent','Shared profile evidence cannot close one source before common custody closes');
 assert(['pending-root-direct-review','root-direct-review-recorded'].includes(reviewState));
 assert(['unknown','running','ready','failed','parked'].includes(peerStatus));
 assert(integer(sourceProofCompletedAtMs)&&integer(packagedAtMs)&&packagedAtMs>=sourceProofCompletedAtMs,'Absolute completion and packaging chronology required');
 assert(files&&required.every(n=>bytes(files[n])),'Missing original evidence');
 for(const [name,b]of Object.entries(files))assert(name&&!name.includes('..')&&bytes(b),'Invalid artifact');
 const pins=Object.fromEntries(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([n,b])=>[n,hash(b)]));
 const raw=parse(files['report.json']),verified=parse(files['job-ready-receipt.json']),audit=parse(files['cold-audit.json']);
 assert(Number.isFinite(raw.wallSeconds)&&raw.wallSeconds>0);assert(raw.verified===true&&raw.jobReady===true&&raw.installed===true&&raw.candidateOnly===true&&raw.admitted===false&&!raw.failure&&Array.isArray(raw.errors)&&!raw.errors.length,'Source report not independently complete');
 assert.equal(raw.plot?.canonicalId??raw.canonicalId,source);assert.equal(raw.plot?.sourceVersion??raw.sourceVersion,sourceVersion);assert.deepEqual(raw.scope,scope);
 assert.equal(verified.canonicalId??verified.id??verified.source,source);assert.equal(verified.sourceVersion??verified.version,sourceVersion);assert.deepEqual(verified.scope,scope);
 assert(verified.verifiedFunctional===true&&verified.candidateOnly===true&&verified.admitted===false,'Stock verification receipt missing');
 assert.equal(verified.reportSha256,pins['report.json']);assert.equal(verified.nativePairSha256??verified.pairSha256,pins['pair.json']);assert.equal(verified.nativeSha256??verified.nativeReportSha256,pins['native.json']);assert.equal(verified.manifestSha256,pins['private-manifest.json']);
 assert.equal(raw.pairSha256,pins['pair.json']);assert.equal(raw.nativeSha256??raw.nativeReportSha256,pins['native.json']);assert.equal(raw.manifestSha256,pins['private-manifest.json']);
 assert.equal(raw.settingsSave,'World edits verified and saved');assert.equal(raw.originClosed,'ECONNREFUSED');assert.equal(raw.cold?.fromServiceWorker,true);assert.equal(raw.cold?.exactLedger,true);assert.equal(raw.cold?.exactWorkday,true);assert.equal(raw.cold?.contextLost,false);assert.equal(raw.cold?.glError,0);
 assert(files['ledger.json'].equals(files['cold-ledger.json'])&&files['workday.json'].equals(files['cold-workday.json']),'Cold saved bytes changed');assert.equal(raw.saved?.ledgerSha256,pins['ledger.json']);assert.equal(raw.saved?.workdaySha256,pins['workday.json']);
 const [warm,cold]=raw.custody?.launches??[];assert.equal(raw.custody?.launches?.length,2);assert.equal(warm?.label,'warm');assert.equal(cold?.label,'cold');
 assert(integer(warm.startedMs)&&integer(warm.closedMs)&&integer(cold.startedMs)&&integer(cold.closedMs)&&warm.startedMs< warm.closedMs&&warm.closedMs<cold.startedMs&&cold.startedMs<cold.closedMs&&cold.closedMs<=sourceProofCompletedAtMs,'Fresh stopped-origin custody not closed');
 assert.equal(audit.launcherSha256,raw.custody.launcherSha256);assert(pin.test(cold.historySha256??''));assert.equal(audit.documentHistory?.sha256,cold.historySha256);assert.deepEqual(audit.sessions,cold.sessions);
 assert(Array.isArray(cold.responses)&&cold.responses.some(r=>r.status===200&&r.serviceWorker===true),'Cold launch did not use the installed service worker');
 return {schema:'mythwrought.prestige-independent-source-handoff.v1',source,sourceVersion,scope,batchId,profileMode,sourceProofComplete:true,candidateOnly:true,admitted:false,admissionAuthority:false,directVisualReview:reviewState,peerStatus,deliveryIndependentOfPeer:true,sourceProofCompletedUTC:date(sourceProofCompletedAtMs),packagedUTC:date(packagedAtMs),coldCustodyClosedUTC:date(cold.closedMs),warmStartedUTC:date(warm.startedMs),coldStartedUTC:date(cold.startedMs),sourceWallSeconds:raw.wallSeconds,reportSha256:pins['report.json'],verificationReceiptSha256:pins['job-ready-receipt.json'],artifactPins:pins};
}