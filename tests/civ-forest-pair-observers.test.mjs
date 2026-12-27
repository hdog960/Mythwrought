import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forestRows} from '../tools/civilization/shop-cohort-native.mjs';
import {checkForgeTrace,sha} from '../tools/civilization/shop-cohort-roles.mjs';
import {forestCertificate,checkForestCertificates} from '../tools/civilization/reviewed-shop-cohort.mjs';

test('actual archived anvil trace requires return to stock, sorting, and the second anvil shift by one actor',()=>{
  const load=name=>JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-27/pixel-forest-small3-forge-job-ready/'+name+'.json',import.meta.url)));
  const a=load('report'),{route:course}=load('witness').route;
  const firstShift=a.warm.serving.w, r={workerId:a.scope.site+':blacksmith',course,station:course.at(-1),
    role:{intents:{travel:['walk-to-anvil','return-to-forge-stock'],rest:['work-at-anvil','sort-forge-stock']}}};
  const warmTrace=a.actorTrace.map(({seconds,smith:w})=>({ms:seconds*1000,workerId:w.id,actorId:w.actor.id,
    intent:w.intent,cycle:w.completedCycles,position:w.actor.position,grounded:w.actor.grounded}));
  checkForgeTrace(r,{firstShift,warmTrace});
  for(const intent of [...r.role.intents.travel,...r.role.intents.rest]){
    assert.throws(()=>checkForgeTrace(r,{firstShift,warmTrace:warmTrace.filter(t=>t.intent!==intent)}));
  }
  for(const mutate of [x=>x.at(-1).actorId='substitute',x=>x.at(-1).workerId='butcher',
    x=>x.at(-1).position=course[0],x=>x.at(-1).cycle=1,x=>x.reverse()]){
    const rows=structuredClone(warmTrace);mutate(rows);
    assert.throws(()=>checkForgeTrace(r,{firstShift,warmTrace:rows}));
  }
});

// Synthetic shape and memory-only content-addressed binding test. No receipts,
// owner, browser, terrain, native pair, output, or qualification is produced.
function example(){
  const site='civ:surface-v1:1165802:-2:-3';
  const scope={seed:1165802,site,generator:'mythwrought-world-ascension-v120'};
  const plots=forestRows.map(({canonicalId,sourceVersion},i)=>({canonicalId,sourceVersion,
    origin:i?[-1094,7,-1855]:[-1240,10,-1899],turns:0}));
  const members=forestRows.map((v,i)=>({nativeSha256:sha('native'+i),pairSha256:sha('pair'+i),
    contractSha256:v.placementContractSha256??v.placementSha256}));
  const n={scope,plots,members,expected:[sha('place'),sha('pave')],pairSha256:sha('pair')};
  const p={site,reservationSha256:sha('reservation'),queueRevision:1160,reportSha256:sha('report'),
    ownerPairSha256:sha('owner'),nativeSha256:sha('native'),coldAuditSha256:sha('audit'),manifestSha256:sha('build')};
  const roles=forestRows.map(({key,occupation,canonicalId,sourceVersion},i)=>{
    const id=site+':'+(i?'mosscleaver:butcher':'blacksmith');
    return {canonicalId,occupation,sourceVersion,plot:plots[i],workerId:id,workdayKey:'mythwrought-civ-'+site+':'+key+'-workday-v1:1165802',
      placementContractSha256:members[i].contractSha256,workdaySha256:sha(id),coldWorkdaySha256:sha(id),
      firstShift:{id},refill:{worker:{id}},cold:{worker:{id,restored:true},health:100},health:100};
  });
  const r={scope,roles,expected:n.expected,nativeSha256:p.nativeSha256,pairSha256:n.pairSha256,manifestSha256:p.manifestSha256,
    ledgerSha256:sha('ledger'),coldLedgerSha256:sha('ledger'),saved:'World edits verified and saved',originClosed:'ECONNREFUSED'};
  const objects=new Map();
  p.roleProofSha256=roles.map((_,i)=>{
    const bytes=Buffer.from(JSON.stringify(forestCertificate(n,p,r,i)));
    objects.set(sha(bytes),bytes);return sha(bytes);
  });
  return {n,p,r,open:async pin=>objects.get(pin)};
}
test('role bindings refuse swapped, duplicated, missing or foreign member and shared proof pins',async()=>{
  const {n,p,r,open}=example();
  await checkForestCertificates(n,p,r,open);
  for(const mutate of [x=>x.roleProofSha256.reverse(),x=>x.roleProofSha256.pop(),x=>x.roleProofSha256[0]=x.roleProofSha256[1],
    ...['ownerPairSha256','reservationSha256','nativeSha256','coldAuditSha256','manifestSha256','reportSha256'].map(k=>x=>x[k]=sha('other'))]){
    const bad=structuredClone(p);mutate(bad);
    await assert.rejects(checkForestCertificates(n,bad,r,open));
  }
});
for(const i of [0,1])test('loss of the '+forestRows[i].occupation+' alone prevents paired qualification',async()=>{
  const {n,p,r,open}=example();
  for(const mutate of [x=>x.workdayKey=r.roles[1-i].workdayKey,x=>x.workerId=r.roles[1-i].workerId,
    x=>x.cold.worker.restored=false,x=>x.cold.health=99,x=>x.health=0,x=>delete x.refill,
    x=>x.coldWorkdaySha256=r.roles[1-i].workdaySha256,x=>x.firstShift.id=r.roles[1-i].workerId]){
    const bad=structuredClone(r);mutate(bad.roles[i]);
    assert.throws(()=>forestCertificate(n,p,bad,i));
    assert.doesNotThrow(()=>forestCertificate(n,p,bad,1-i));
    await assert.rejects(checkForestCertificates(n,p,bad,open));
  }
});

import {signedForgeStagePins,checkForgeDispatch,checkForgeCapture} from '../tools/civilization/forest-pair-forge.mjs';
import {openCanonicalEvidenceBank} from '../tools/civilization/compact-canonical-evidence.mjs';
import {fileURLToPath} from 'node:url';

test('stock broad dispatch binds the signed member separately from its envelope, rejecting swaps and short frame sequences',()=>{
  // Stock Snow dispatch bytes exercise only the shared guard, never Forest intake.
  const root=fileURLToPath(new URL('../',import.meta.url));
  const d=root+'docs/developer-checkpoints/evidence/2026-12-27/snow-small-forge2-604/';
  const review=JSON.parse(readFileSync(d+'review.json'));
  const open=openCanonicalEvidenceBank({root,indexPath:d+'artifact-index.json',
    expectedIndexSha256:review.artifactIndexSha256,localDirectory:d+'artifacts'});
  const a=review.reviewedFamilyForgeArtifacts.find(x=>x.site==='civ:surface-v1:180:-4:-2');
  const {frontage}=JSON.parse(open(a.report)),sample=frontage.views[0];
  const p=JSON.parse(readFileSync(root+'tests/fixtures/prestige-forge-broad/snow-small02-preflight.json'));
  const member={nativeBytes:open(a.native),pairBytes:open(a.pair)},manifest=open(a.manifest);
  assert.deepEqual(signedForgeStagePins(member.pairBytes),p.expected);
  assert.notEqual(sha(JSON.stringify(JSON.parse(member.pairBytes).placement)),p.expected[0]);
  const n={members:[member],expected:p.expected,nativeSha256:a.native,pairSha256:a.pair};
  const broad={...p,cohortExpected:n.expected,cohortNativeSha256:a.native,cohortPairSha256:a.pair,manifestSha256:a.manifest};
  const bytes=Buffer.from(JSON.stringify(broad)),pin=sha(bytes);
  const source=open(review.entry.sourceVersion);
  const check=(subject=n,preflight=bytes,digest=pin,payload=source)=>checkForgeDispatch(subject,broad,preflight,digest,manifest,payload);
  assert.throws(()=>check(n,bytes,pin,member.nativeBytes),/source payload/);
  assert(check().compositionEnvelope.corners>0);
  assert.equal(check().pairSha256,a.pair);
  for(const changed of [{pairSha256:a.native},{nativeSha256:a.pair},{expected:n.expected.toReversed()},
    {members:[{...member,pairBytes:member.nativeBytes}]}])assert.throws(()=>check({...n,...changed}));
  assert.throws(()=>check(n,Buffer.from(JSON.stringify(p)),sha(p)));
  assert.throws(()=>check(n,bytes,a.manifest));
  const plan={coverageMode:'strict',views:broad.cameraCohorts[0]};
  const c={...sample.view,frame:sample.frame,witness:sample.witness,sustained:[sample.frame]};
  assert.throws(()=>checkForgeCapture({broad,checked:{plan}},c,open(a.front)),/Four actual/);
});

import {openWorkdayStorage} from '../src/civilization/workplace-citizen.mjs';
import {prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
test('current storage restores both exact A workdays without a visitor handoff, writes or crossed ownership',async()=>{
  const dirs=['2026-12-27/pixel-forest-small3-forge-job-ready',
    '2026-12-26/claude-five-butchers-batch3/mosscleaver-butcher-job-ready'];
  for(const [i,dir] of dirs.entries()){
    const read=file=>JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/'+dir+'/'+file,import.meta.url)));
    const report=read(i?'site-1/actual-job-report.json':'report.json');
    const raw=i?read('site-1/workdays.json')[0]:readFileSync(new URL('../docs/developer-checkpoints/evidence/'+dir+'/workday.json',import.meta.url),'utf8');
    const route=i?read('site-1/native-report.json').results[0].accepted.interiors.nativeWorkday.route:read('witness.json').route.route;
    const intents=i?(await prepareReviewedGeneralStore(read('original-source.json'),forestRows[1].sourceVersion)).role.intents:
      {travel:['walk-to-anvil','return-to-forge-stock'],rest:['work-at-anvil','sort-forge-stock']};
    const {site,seed}=report.scope,key='mythwrought-civ-'+site+':'+forestRows[i].key+'-workday-v1:'+seed;
    const worker=i?report.warm.workers[0].w:report.warm.serving.w;
    const placement=signedForgeStagePins(JSON.stringify(read(i?'site-1/native-pair.json':'pair.json')))[0];
    const storage={getItem(k){assert.equal(k,key);return raw;},setItem(){assert.fail('read only');}};
    const open=(id,stage)=>openWorkdayStorage({storage,key,id,placement:stage,home:route[0],
      shifts:[route.slice(1),route.slice(0,-1).reverse()],intents,isCurrent:()=>true,trackCycles:true,serviceShift:0});
    const restored=open(worker.id,placement);
    assert.equal(restored.open().restored,true);
    assert.equal(restored.readCompletedCycles(),2);
    assert.equal(restored.readHandoff(),null);
    assert.equal(restored.confirmHandoff(),false);
    assert.equal(open(worker.id+':other',placement).open().restored,false);
    assert.equal(open(worker.id,sha('foreign')).open().restored,false);
  }
});
