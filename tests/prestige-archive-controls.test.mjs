// Historical evidence controls only. No installation, replay, admission, or new qualification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function pinned(dir, name, expected) {
  const bytes = readFileSync(join('docs/developer-checkpoints/evidence', dir, name));
  assert.equal(sha(bytes), expected, 'Changed evidence pin for ' + name);
  return bytes;
}
function report(dir, name, pin) {
  const data = JSON.parse(pinned(dir, name, pin));
  assert.throws(() => pinned(dir, name, '0'.repeat(64)), /Changed evidence pin/);
  assert.deepEqual(data.errors, []);
  return data;
}
function site(dir, pin, {guard=false, palace=false}={}) {
  const job = JSON.parse(pinned(dir, 'job-ready-receipt.json', pin));
  const r = report(dir, guard ? 'actual-job-report.json' : 'report.json', job.reportSha256);
  assert.deepEqual([job.verifiedFunctional,job.ordinarySitesVerified,job.admitted], [true,1,false]);
  assert.deepEqual([r.plot.canonicalId,r.plot.sourceVersion,r.scope.site], [job.id ?? job.source,job.version,job.scope.site]);
  pinned(dir, palace ? 'source.json' : 'original-source.json', job.version);
  pinned(dir, palace ? 'nonblock-stage-assets.json' : 'private-manifest.json', job.manifestSha256);
  pinned(dir, guard ? 'native-pair.json' : 'pair.json', job.nativePairSha256);
  pinned(dir, palace ? 'native.json' : 'native-report.json', job.nativeReportSha256);
  for (const [name,digest] of Object.entries(job.screenshots)) pinned(dir,name,digest);
  const [warm,cold] = (r.custody ?? r.browserCustody).launches;
  assert.ok(cold.startedMs > warm.closedMs && cold.closedMs > cold.startedMs);
  assert.deepEqual(cold.responses.map(x => [x.status,x.serviceWorker]), [[200,true]]);
  assert.equal(r.originClosed ?? r.cold.origin, 'ECONNREFUSED');
  return {job,r};
}

test('Honeygrain baker retained the paid ledger and workday', () => {
  const dir = '2026-12-26/business-three-bakery-verified/honeygrain';
  const {job,r} = site(dir,'b84d98d1d15f580a161b777b8eff9825f2a64dfd3d1328b3e75cd8b1bbe0a529');
  assert.equal(r.saved,'World edits verified and saved');
  assert.deepEqual([r.cold.worker.id,r.cold.worker.restored,r.cold.exactOwners], [job.worker,true,true]);
  for (const key of ['ledgerSha256','workdaySha256'])
    assert.deepEqual([r.warm[key],r.cold[key]], [job[key],job[key]]);
  for (const key of ['ledger','workday']) for (const prefix of ['','cold-'])
    pinned(dir,prefix+key+'.json',job[key+'Sha256']);
  pinned(dir,'visit-audit.json',job.pins.visitAudit);
});

test('Cloverstead publican returned at the saved counter', () => {
  const dir = '2026-12-16', base = 'business-v1331-cloverstead-';
  const r = report(dir,base+'publican-stock.json','18b16ebce081d7c9256f4c9ea4bb81be304fef51c98882fdd9258fb4586dc349');
  const v = JSON.parse(pinned(dir,base+'stock-visual/manifest.json','ff93a3c198c0fd15467effb0acda1315e5bcab3ce569c701262bca94d054c0aa'));
  assert.deepEqual([r.stoppedOrigin,r.saved,r.saved.finalPlots.at(-1).sourceVersion], ['ECONNREFUSED',r.independentCold,r.sourceVersion]);
  assert.deepEqual([r.coldPublican.id,r.coldPublican.restored,r.coldPublican.intent], [r.publican.id,true,'staff-tavern-counter']);
  assert.deepEqual([v.manifest,v.sourceVersion,v.site], [r.manifest,r.sourceVersion,r.site]);
  for (const view of v.views) pinned(dir,base+'stock-visual/'+view.filename,view.sha256);
});

test('Mountain barracks retained its on-duty guard', () => {
  const dir = '2026-12-26/business-pool-09-two-full-duty-barracks/proofs/mountain-small-2';
  const {job,r} = site(dir,'2a6d62d210253bbae78931dc17277787d4ff31d961f5c4581688e8722328b2d4',{guard:true});
  assert.ok(r.ok && r.steps.some(s => s.phase === 'normal Settings Save verified'));
  assert.deepEqual(r.cold,r.saved);
  assert.deepEqual([r.restored.id,r.restored.intent,r.restored.restored], [job.worker.id,'on-duty',true]);
  pinned(dir,'workday.bin',job.worker.workdaySha256);
  pinned(dir,'cold-audit.json','ba96b8f80a00f391ec0a3116797721cfed7391c7579d7cec1a1207c502ce6ea5');
  pinned(dir,'visual-union-proof.json',job.visualUnionProofSha256);
});

test('Temperate palace retained worker-free public access', () => {
  const dir = '2026-12-25/business-pool-10-palace/temperate-large';
  const {job,r} = site(dir,'c0414b1988d5499fc3fcdba30169f50d71f6666dcaaa856fb4e90e7541eb4eca',{palace:true});
  assert.deepEqual([job.workerFree,r.role.kind,r.role.worker], [true,'passive-public-access',false]);
  assert.ok(r.forward.length && r.reverse.length && r.coldBoot.offline);
  assert.equal(r.settingsSave,'World edits verified and saved');
  assert.deepEqual(r.saved,r.cold);
  pinned(dir,'cold-audit.json',job.auditSha256);
});
