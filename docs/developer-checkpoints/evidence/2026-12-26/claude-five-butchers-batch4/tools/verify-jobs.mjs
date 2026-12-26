// Re-checks every packaged job with the repository's own shop verifier. Reads this folder only; prints facts, issues nothing.
// node tools/verify-jobs.mjs PATCHED_TREE
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFileSync,readdirSync} from 'node:fs';
const tree=process.argv[2],sha=b=>createHash('sha256').update(b).digest('hex'),here=new URL('../',import.meta.url);
const {verifyReviewedGeneralStoreJob}=await import('file://'+tree+'/tools/civilization/reviewed-general-store.mjs');
const {registeredSettlement}=await import('file://'+tree+'/tools/civilization/reviewed-shop-site.mjs');
for(const shop of readdirSync(here).filter(n=>n.endsWith('-job-ready')).sort()){
 const read=n=>readFileSync(new URL(shop+'/'+n,here)),S='site-1/',receipt=JSON.parse(read(S+'job-ready-receipt.json')),report=JSON.parse(read(S+'actual-job-report.json')),pair=JSON.parse(read(S+'native-pair.json'));
 const files={source:read('original-source.json'),manifest:read('private-manifest.json'),report:read(S+'actual-job-report.json'),pair:read(S+'native-pair.json'),native:read(S+'native-report.json'),ledger:read(S+'ledger.json'),workdays:read(S+'workdays.json'),coldAudit:read(S+'cold-audit.json'),front:read(S+'front.png'),counter:read(S+'counter.png'),coldCounter:read(S+'cold-counter.png')};
 for(const [k,v] of Object.entries(receipt.pins))assert.equal(sha(files[k]),v,shop+' '+k);
 const run=async set=>{const store=new Map(Object.values(set).map(b=>[sha(b),b])),p=k=>sha(set[k]),e=k=>({artifactSha256:p(k)});
  return verifyReviewedGeneralStoreJob({canonicalId:receipt.source,sourceVersion:receipt.version,readArtifact:k=>store.get(k),artifact:{site:receipt.scope.site,pairSha256:p('pair'),ledgerSha256:p('ledger'),workdaysSha256:p('workdays'),coldAuditSha256:p('coldAudit'),frontSha256:p('front'),counterSha256:p('counter'),coldCounterSha256:p('coldCounter')},
   site:{scope:{...receipt.scope,classification:registeredSettlement(receipt.source,receipt.version),biome:receipt.source.split(':')[2],turns:0,placementAuthority:'ordinary',servicePath:'ordinary',origin:report.plot.origin,placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),runtimeDependenciesSha256:p('manifest')},evidence:{bearing:e('native'),road:e('native'),gameplay:e('report'),settingsSave:e('report'),offlineRecovery:e('report')}}});};
 await run(files);
 // Control: one changed price in the saved ledger must be refused.
 await assert.rejects(run({...files,ledger:Buffer.from(String(files.ledger).replace('120','121'))}));
 console.log(JSON.stringify({shop,source:receipt.source,version:receipt.version.slice(0,12),site:receipt.scope.site,seconds:report.wallSeconds,verified:true,changedLedgerRefused:true,settlement:registeredSettlement(receipt.source,receipt.version),lowestCustomerHealth:Math.min(...report.shiftObservations.map(o=>o.health).filter(Number.isFinite)),admitted:receipt.admitted}));
}
