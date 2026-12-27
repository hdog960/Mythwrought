// Read only. No browser or service worker is started here.
import assert from 'node:assert/strict';
import {readFileSync as read, readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [game,profile]=process.argv.slice(2).map(t=>resolve(t));
const load=path=>import(pathToFileURL(resolve(game,path+'.mjs')));
const sha=b=>createHash('sha256').update(b).digest('hex');
const orig=n=>read(new URL('original/'+n,import.meta.url));
const json=n=>JSON.parse(orig(n+'.json'));
const pins=JSON.parse(read(new URL('preserved.json',import.meta.url)));
const report=json('report'),rec=json('receipt'),audit=json('visit-audit'),{custody,scope,role,plot}=report;
const {checkColdCustody,readDocumentHistory,readSessions}=await load('tests/helpers/civ-prestige-cold-custody');
const {buildStageCacheManifest}=await load('scripts/ci/build-stage-cache-manifest');
const {routePosition}=await load('src/civilization/workplace-citizen');
const {installedBrowserDependency}=await load('tools/civilization/ordinary-theater-browser-dependency');
const {inventoryInspectionFor}=await load('src/civilization/original-inventory-inspection');
const {saveFingerprint}=await load('src/persistence');
const {identity}=installedBrowserDependency({requireFromLauncher:createRequire(pathToFileURL(resolve(game,'inv1163-continue.mjs'))),env:{CHROMIUM_EXECUTABLE_PATH:'/usr/bin/chromium'}});
assert.deepEqual(identity,report.browserDependency);
assert.equal(pins.archiveSha256,'cc13b9af7bc1f7dac2fa69e3bb807ec2a0dc66b44f1e4b6f13e69363d813fdb9');
assert.equal(sha(orig('report.json')),'f66c4c34b919168447b4aa2c596fd9fa03966b332ae41a0830bee55e03c94d72');
assert.equal(sha(orig('receipt.json')),'5d356c5355e5fee0575f55cae9819d1b476ed2e220e47e0b11a0a6e0e3cfdf7e');
for (const n of readdirSync(new URL('original/',import.meta.url))) if(n!=='profile') assert.equal(sha(orig(n)),pins.archiveRows[n]);
assert.equal(rec.reportSha256,sha(orig('report.json')));
assert.equal(sha(read(resolve(game,'inv1163-continue.mjs'))),report.runnerSha256);
assert.equal(sha(read(resolve(game,'nonblock-stage-assets.json'))),report.manifestSha256);
const manifest=json('private-manifest');
assert.deepEqual(await buildStageCacheManifest(game),manifest);
assert.deepEqual(inventoryInspectionFor(plot),role);
assert.deepEqual([scope.site,plot.canonicalId,plot.sourceVersion,report.sourceContractSha256],['civ:surface-v1:1417612859:116:111','r1:greenhouse:snow:large:001','d431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7','bc862c671e4b7dac402b0b14de2fbae9c7462f8c70b3be5c6de1a0c80b2a5f51']);
assert.equal(sha(JSON.stringify(json('contract'))),report.sourceContractSha256);
assert.deepEqual([report.saved,report.cold.originState,report.cold.offline,report.cold.exactInitialWorkday,report.cold.exactLedger,report.cold.exactOwners],['World edits verified and saved','ECONNREFUSED',true,true,true,true]);
assert.deepEqual(report.warmOwners,report.cold.owners);
assert.deepEqual(report.boots[1],{fromServiceWorker:true,offline:true,originStopped:true,htmlSha256:manifest.assets['./']});
const closure={launcherSha256:custody.launcherSha256,sessions:await readSessions(profile),documentHistory:await readDocumentHistory(profile,custody)};
assert.deepEqual(JSON.parse(JSON.stringify(closure)),audit);
checkColdCustody(custody,closure);
assert.equal(sha(orig('visit-audit.json')),report.visitAuditSha256);
for(const [k,digest] of Object.entries(pins.rawFiles)){
 assert.equal(sha(read(resolve(profile,k))),digest);
 assert.equal(sha(orig('profile/'+k)),digest);
}
const blobs=Object.keys(pins.rawFiles).filter(k=>k.endsWith('.log'));
const log=orig('profile/'+blobs.find(k=>k.includes('Local Storage')));
const db=orig('profile/'+blobs.find(k=>k.includes('IndexedDB')));
const key='mythwrought-mountain-v8-isolated-v1:mythwrought-civ-'+scope.site+':'+role.key+'-workday-v1:'+scope.seed;
const workdays=[];
for(let i=log.indexOf(key);i>=0;i=log.indexOf(key,i+1)){
 const offset=log.indexOf('{"payload":',i),end=log.indexOf('"}',log.indexOf(',"checksum":',offset))+2;
 assert(offset>i&&end>offset&&offset-i<key.length+10);
 const raw=log.subarray(offset,end);
 const {payload,checksum}=JSON.parse(raw),row=JSON.parse(payload);
 assert.equal(checksum,saveFingerprint(payload));
 const route=role.routeOffset.map(p=>p.map((v,j)=>v+plot.origin[j]));
 assert(routePosition(row.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
 assert.deepEqual([row.id,row.placement,row.movement.completedCycles,row.handoff,row.inspection],[rec.worker,report.placementSha256,1,report.handoff,report.cold.snapshot.duty.record]);
 workdays.push({offset,bytes:raw.length,sha256:sha(raw),row});
}
assert.deepEqual(workdays.map(r=>r.sha256),[report.workdaySha256,'975d0b9c8906787a5bf6e829f0fcf2130113669a10ca23f90b08cdc48fe26937']);
assert.deepEqual(workdays[0].row.movement,report.savedMovement);
assert.equal(sha(orig('workday.json')),report.workdaySha256);
assert.equal(sha(orig('cold-workday.json')),report.workdaySha256);
const ledger=orig('ledger.json');
assert.equal(sha(ledger),report.ledgerSha256);
assert.equal(sha(orig('cold-ledger.json')),report.ledgerSha256);
assert(db.includes(ledger));
const workerKey=JSON.stringify(['world:'+scope.seed+':'+scope.site,scope.generator,role.registryGeneration]);
const start=db.indexOf('{"version":1,"scope":'+JSON.stringify(workerKey)+',"revision":1');
assert(start>=0);
let registered;
for(let i=start+1;i<db.length;++i)if(db[i]===125){try{registered=JSON.parse(db.subarray(start,i+1));break;}catch{}}
const assignment=JSON.parse(registered.state);
assert.deepEqual([assignment.id,assignment.occupation,assignment.placement,registered.receipts.length],[rec.worker,'inventory-clerk',report.placementSha256,1]);
assert.equal(registered.receipts[0].claim,rec.worker);
const workerLedgerSha256=sha(JSON.stringify(registered));
assert(db.includes(JSON.stringify(registered)));
console.log(JSON.stringify({schema:'lane08-bridgefrost-closed-authentication.v1',scope,plot,contract:report.sourceContractSha256,
 priorReportSha256:rec.reportSha256,priorArchiveSha256:pins.archiveSha256,profile:pins.closedProfile,manifestSha256:report.manifestSha256,
 assetsChecked:Object.keys(manifest.assets).length,htmlSha256:manifest.assets['./'],key,workdays,workerLedgerSha256,assignment,ledgerSha256:sha(ledger),
 ledgerOffset:db.indexOf(ledger),workerLedgerOffset:start,originalHistory:audit.documentHistory.sha256,visitAuditSha256:report.visitAuditSha256,
 originalColdOrigin:report.cold.originState,exactColdCustody:true,originalBrowser:identity},null,2));
