// Offline supplement check against the original Lane 08 archive and stock #613 readers.
// This opens no browser, profile session, gameplay, settlement or service worker.
import assert,{deepStrictEqual as eq} from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
const root=fileURLToPath(new URL('.',import.meta.url));
const game=resolve(process.argv[2]);
const file=n=>read(resolve(root,n));
const j=n=>JSON.parse(file(n+'.json'));
const sha=x=>createHash('sha256').update(x).digest('hex');
const hash=x=>sha(JSON.stringify(x));
const pins=j('preserved'),r=j('original/report'),ticket=j('original/receipt'),a=j('authentication'),obs=j('observation');
const orig=n=>file('original/'+n);
const {plot,role,custody,scope,cold}=r;
const audit=j('original/visit-audit'),manifest=j('original/private-manifest');
assert.equal(sha(orig('report.json')),'f66c4c34b919168447b4aa2c596fd9fa03966b332ae41a0830bee55e03c94d72');
assert.equal(sha(orig('receipt.json')),'5d356c5355e5fee0575f55cae9819d1b476ed2e220e47e0b11a0a6e0e3cfdf7e');
assert.equal(sha(file('observation.json')),'61c44579dcc3f8873cb7326d62a882d5eded086a40fdeb69ed3aabef26f74c4b');
assert.equal(pins.archiveSha256,'cc13b9af7bc1f7dac2fa69e3bb807ec2a0dc66b44f1e4b6f13e69363d813fdb9');
if(process.argv[3]){
 const zip=resolve(process.argv[3]);
 assert.equal(sha(read(zip)),pins.archiveSha256);
 const index=JSON.parse(execFileSync('python3',['-c',[
 'import json,zipfile,hashlib,sys',
 'z=zipfile.ZipFile(sys.argv[1])',
 'print(json.dumps({n.split("/",2)[2]:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist() if n.startswith("sites/bridgefrost/") and not n.endswith("/")}))'].join('\n'),zip]));
 eq(index,pins.archiveRows);
}
for(const f of ['receipt','local-verification','role-source','contract','private-manifest','report','visit-audit','ledger','cold-ledger','workday','cold-workday'])
 assert.equal(sha(orig(f+'.json')),pins.archiveRows[f+'.json']);
const load=f=>import(pathToFileURL(resolve(game,f+'.mjs')));
const {readSessions,readDocumentHistory,checkColdCustody}=await load('tests/helpers/civ-prestige-cold-custody');
const {visualFrameHandoff}=await load('tests/helpers/civ-prestige-visual-handoff');
const {routePosition}=await load('src/civilization/workplace-citizen');
const {saveFingerprint}=await load('src/persistence');
const historical=resolve(root,'original/profile');
for(const [n,s] of Object.entries(pins.rawFiles))assert.equal(sha(orig('profile/'+n)),s);
checkColdCustody(custody,audit);
eq(JSON.parse(JSON.stringify(await readDocumentHistory(historical,custody))),audit.documentHistory);
const content=({name,bytes,sha256,visits})=>({name,bytes,sha256,visits});
eq((await readSessions(historical)).map(content),audit.sessions.map(content));
const db=new DatabaseSync(resolve(root,'camera-copy-History.sqlite'),{readOnly:true});
const copyVisits=db.prepare('SELECT v.id,u.url,v.visit_time-11644473600000000 AS visitUs,(v.transition & 255) AS core FROM visits v LEFT JOIN urls u ON u.id=v.url ORDER BY v.id').all();
db.close();
eq(JSON.parse(JSON.stringify(copyVisits)),obs.cloneHistory);
const dayLog=orig('profile/Default/Local Storage/leveldb/000004.log');
const transactionLog=orig('profile/Default/IndexedDB/http_127.0.0.1_39697.indexeddb.leveldb/000003.log');
const geo=gunzipSync(file('source.json.gz')),blueprint=JSON.parse(geo);
assert.equal(sha(geo),plot.sourceVersion);assert.equal(blueprint.id,plot.canonicalId);
assert.equal(hash(j('original/contract')),r.sourceContractSha256);
eq([plot.canonicalId,plot.sourceVersion,r.sourceContractSha256],[role.canonicalId,role.sourceVersion,role.placementContractSha256]);
eq([a.scope,a.plot,a.assignment.id],[scope,plot,ticket.worker]);
eq([sha(orig('workday.json')),sha(orig('cold-workday.json'))],[r.workdaySha256,r.workdaySha256]);
eq([sha(orig('ledger.json')),sha(orig('cold-ledger.json'))],[r.ledgerSha256,r.ledgerSha256]);
assert.equal(sha(orig('private-manifest.json')),r.manifestSha256);
eq([cold.originState,cold.offline,cold.exactLedger,cold.exactOwners,cold.exactInitialWorkday,r.saved],['ECONNREFUSED',true,true,true,true,'World edits verified and saved']);
eq(cold.owners,r.warmOwners);
const route=role.routeOffset.map(p=>p.map((v,i)=>v+plot.origin[i]));
eq(a.workdays.map(x=>x.sha256),[r.workdaySha256,'975d0b9c8906787a5bf6e829f0fcf2130113669a10ca23f90b08cdc48fe26937']);
for(const {offset,bytes,sha256,row} of a.workdays){
 const raw=dayLog.subarray(offset,offset+bytes),{payload,checksum}=JSON.parse(raw);
 eq(sha(raw),sha256);eq(checksum,saveFingerprint(payload));eq(JSON.parse(payload),row);
 eq([row.id,row.placement,row.handoff,row.inspection,row.movement.completedCycles],[ticket.worker,r.placementSha256,r.handoff,cold.snapshot.duty.record,1]);
 assert(routePosition(row.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
}
eq(a.workdays[0].row.movement,r.savedMovement);
eq(transactionLog.indexOf(orig('ledger.json')),a.ledgerOffset);
const assignment=transactionLog.toString('latin1',a.workerLedgerOffset);
const workerRecord=JSON.parse(assignment.slice(0,assignment.indexOf(']}')+2));
assert.equal(hash(workerRecord),a.workerLedgerSha256);
eq(JSON.parse(workerRecord.state),a.assignment);
eq([workerRecord.revision,workerRecord.receipts[0].claim,a.assignment.placement],[1,ticket.worker,r.placementSha256]);
const end=j('unchanged');eq(end.profileAfter,pins.closedProfile);
eq([end.matches,end.reportSha256,end.archiveSha256],[true,ticket.reportSha256,pins.archiveSha256]);
const sameClient=(worker)=>{
 eq([worker.id,worker.restored,worker.registrationRevision,worker.placementRevision,worker.completedCycles],
   [ticket.worker,true,1,1,1]);
};
function validate(o){
 eq([o.complete,o.visualOnly,o.workdayReplayed,o.saveInvoked,o.tradeInvoked,o.acknowledgementInvoked,o.jobReady,o.poolCredit,o.admitted,o.errors,o.workdayWrites,o.failure],
    [true,true,false,false,false,false,false,false,false,[],[],undefined]);
 eq([o.originalReportSha256,o.originalArchiveSha256,o.scope,o.plot,o.pairSha256,o.manifestSha256,o.sourceContractSha256,o.runnerSha256],
    [ticket.reportSha256,pins.archiveSha256,scope,plot,r.pairSha256,r.manifestSha256,r.sourceContractSha256,sha(file('observe.mjs'))]);
 eq(o.clone,j('clone'));eq(o.clone.original,pins.closedProfile);eq(o.clone.beforeLaunch,pins.closedProfile);assert(o.clone.independentFiles);
 eq([o.origin,o.originBefore,o.originAfter,o.browser,o.identity],[custody.origin,'ECONNREFUSED','ECONNREFUSED',r.browserVersion,r.browserDependency]);
 eq(o.document,{htmlSha256:r.boots[1].htmlSha256,serviceWorker:true,status:200,url:custody.origin+'/?alpha-preview'});
 assert(o.startupUrls.every(v=>v==='about:blank'));eq(o.navigation.length,1);
 eq(o.cloneHistory.slice(0,3),audit.documentHistory.rows);eq(o.cloneHistory.length,4);
 eq(o.cloneHistory[3].url,o.document.url);eq(o.navigation[0].url,o.document.url);
 assert(o.startedMs>custody.launches[1].closedMs&&o.closedMs>o.startedMs);
 eq(o.runtime.worker,custody.origin+'/sw-m5.js');eq(o.runtime.namesInCache,['mythwrought-m5-shell-20261227-private-inv-52828afd18']);
 eq(Object.keys(o.runtime.entries).length,12);
 for(const [name,h] of Object.entries(o.runtime.entries))eq(manifest.assets[name],h);
 assert(Object.keys(o.runtime.entries).some(n=>n.includes(plot.sourceVersion)));
 eq([o.firstWorkdaySha256,o.firstMovement],[a.workdays[1].sha256,a.workdays[1].row.movement]);
 for(const snap of [o.before,o.after]){
  eq([snap.offline,snap.workdaySha256,snap.ledgerSha256,snap.workerLedgerSha256,snap.receipt,snap.banks,snap.acceptance],
    [true,o.firstWorkdaySha256,r.ledgerSha256,a.workerLedgerSha256,cold.owners.receipt,cold.owners.banks,cold.snapshot.acceptance]);
  eq(snap.fixtures,cold.owners.fixtures.map(({at,id,facing})=>({at,id,...(facing!==undefined&&{facing})})));
  eq([snap.duty.record,snap.duty.handoff],[cold.snapshot.duty.record,r.handoff]);sameClient(snap.worker);
 }
 eq(o.views.length,3);
 for(const v of o.views){
  const b=file(v.file);eq([sha(b),b.readUInt32BE(16),b.readUInt32BE(20)],[v.sha256,1040,600]);
  assert(blueprint.walkable.some(q=>q.join()===v.localCell.join()));
  eq(v.localCell.map((n,i)=>n+plot.origin[i]),v.cell);
  assert(v.before.atMs<=v.snapTime&&v.snapTime<=v.after.atMs&&v.after.frame.frame>v.before.frame.frame);
  for(const snap of [v.before,v.after]){
   const {pose,worker,frame,mob}=snap;
   sameClient(worker);
   eq([snap.ground,snap.resident,snap.bodyClear,snap.active,snap.offline,pose.onGround,pose.creative],[3,true,true,false,true,true,false]);
   assert(Math.hypot(pose.x-v.cell[0]-.5,pose.feet-v.cell[1],pose.z-v.cell[2]-.5)<.03);
   eq([mob.visible,mob.glError,mob.contextLost,mob.tracked.id,mob.tracked.species,mob.tracked.position,worker.actor.id,worker.actor.grounded,mob.tracked.grounded],
     [true,0,false,worker.actor.id,ticket.worker,worker.actor.position,o.after.worker.actor.id,true,true]);
   eq([snap.duty.record,snap.duty.handoff],[cold.snapshot.duty.record,r.handoff]);
   assert(mob.drawn>0&&mob.drawCalls>0&&mob.gpuBytes>0&&mob.renderedFrames===frame.frame);
   const check=visualFrameHandoff(v.contextRows,frame,{target:v.target,priorFrame:v.priorFrame});
   assert(check.ready);if(snap===v.before)eq(check,v.handoff);
   const [x,y,z]=worker.actor.position;
   assert(Math.abs(x-89573.5)<.01&&Math.abs(y-12)<.01&&z>85610&&z<85620);
   assert(frame.drawn.includes('5598,5350')&&!frame.pending.includes('5598,5350'));
  }
 }
}
validate(obs);
const cases={actor:v=>v.views[0].before.mob.tracked.species='other',ground:v=>v.views[0].after.pose.onGround=false,
 workday:v=>v.firstWorkdaySha256=r.workdaySha256,changedHandoff:v=>v.before.duty.handoff.cycle++,changedLedger:v=>v.after.ledgerSha256='other',
 foreignPlot:v=>v.plot.origin[0]++,cache:v=>v.runtime.entries['./src/main.mjs']='other',history:v=>v.cloneHistory.shift(),
 extraSave:v=>v.saveInvoked=true,swappedPng:v=>v.views[0].file=v.views[1].file,missingDraw:v=>v.views[0].after.frame.drawn=[]};
for(const mutate of Object.values(cases)){const bad=structuredClone(obs);mutate(bad);assert.throws(()=>validate(bad));}
console.log(JSON.stringify({schema:'lane08-bridgefrost-visual-check.v1',archiveCompared:Boolean(process.argv[3]),source:r.source,
 originalReportSha256:ticket.reportSha256,observationSha256:sha(file('observation.json')),originalVisitCount:audit.documentHistory.rows.length,
 copyExtraVisits:obs.cloneHistory.length-audit.documentHistory.rows.length,actor:obs.after.worker.actor.id,worker:ticket.worker,
 authenticatedViews:obs.views.map(v=>v.file),negativeCasesRejected:Object.keys(cases),visualOnly:true,poolCredit:false,admitted:false},null,2));
