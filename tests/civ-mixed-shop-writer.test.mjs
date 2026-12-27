// Offline only. Both job A archives are real. All B fields here are structural
// negatives or shape checks, never a placement, reservation or installed run.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {inspectShopCohortIntake} from '../tools/civilization/reviewed-shop-cohort-writer.mjs';
import {writeQualifiedOriginalServiceProduction} from '../tools/civilization/write-original-service-production.mjs';
import {verifyReviewedGeneralStoreJob} from '../tools/civilization/reviewed-general-store.mjs';
import {verifyVillageBakerySite} from '../tools/civilization/reviewed-village-bakery-job.mjs';
import {verifyRetainedBakerySite,verifyReviewedVillageBakery} from '../tools/civilization/reviewed-village-bakery.mjs';

const digest = b => createHash('sha256').update(b).digest('hex');
const frost = 'business-three-bakery-verified/frostmill/';
const hook = 'claude-five-butchers-batch4/thornhook-butcher-job-ready/';
const files = new Map();
function read(name) {
  const path = 'docs/developer-checkpoints/evidence/2026-12-26/' + name;
  if (!files.has(path)) {
    const url = new URL('../' + path, import.meta.url);
    const raw = existsSync(url) ? readFileSync(url) : execFileSync('git',['show','HEAD:'+path],
      {maxBuffer:16*1024*1024,cwd:new URL('../',import.meta.url),env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
    files.set(path,raw);
  }
  return files.get(path);
}
const parse = name => JSON.parse(read(name));
const pin = s => digest('synthetic-structure-only-' + s);
const reservation = {queueRevision:1144,reservationSha256:pin('reservation')};
function retained(baker) {
  const dir = baker ? frost : hook + 'site-1/', rec = parse(dir+'job-ready-receipt.json');
  const r = parse(dir+(baker?'report.json':'actual-job-report.json')), {pins:p} = rec;
  const source = parse((baker?frost:hook)+'original-source.json');
  // The Builder-generated Thornhook contract is recovered from the original
  // foundation order and checked against its committed contract digest.
  const placement = baker ? parse(frost+'contract.json') : {
    canonicalId:rec.source,sourceVersion:rec.version,dimensions:[41,28,43],
    foundations:source.voxels.filter(v=>v.kind==='foundation').map(v=>[v.x,v.z]),
    entrances:[{at:[16,2,2],facing:'north',road:true}],orientations:[0],surfaceKinds:['mountain'],
    setbacks:1,maxFoundationDepth:4,maxFoundationCells:5156,maxSurfaceRise:4
  };
  assert.equal(digest(JSON.stringify(placement)),rec.contract);
  const subject = {canonicalId:rec.source,sourceVersion:rec.version,role:baker?'baker':'butcher',
    placementContractSha256:rec.contract,prefabDependenciesSha256:pin('prefab-'+rec.source)};
  const entry = {...subject,biome:'mountain',classes:['village'],placement};
  const prefab = {subject,evidence:{authoredRole:{artifactSha256:rec.version}}};
  const scope = {...rec.scope,biome:'mountain',classification:'village',placementAuthority:'ordinary',servicePath:'ordinary',
    origin:r.plot.origin,turns:0,placementSha256:r.held.receipt.placementSha256,pavingSha256:r.held.receipt.pavedStageSha256,
    runtimeDependenciesSha256:p.manifest};
  const evidence = Object.fromEntries(['bearing','road','gameplay','settingsSave','offlineRecovery'].map((k,i)=>
    [k,{assertion:k,artifactSha256:i<2?p.native:p.report}]));
  return {entry,prefab,site:{subject,scope,evidence},rec};
}

function structure() {
  return [true,false].map(baker=>{
    const {entry,prefab,site:a}=retained(baker);
    const proof={site:'civ:surface-v1:27611:0:-2',reservationSha256:reservation.reservationSha256,
      ownerPairSha256:pin('pair'),nativeSha256:pin('native'),manifestSha256:pin('manifest'),
      reportSha256:pin('shared report'),coldAuditSha256:pin('cold')};
    const scope={...a.scope,seed:27611,site:proof.site,origin:[baker?100:260,9,-994],baselineSha256:pin('baseline'),
      cohortOwnerPairSha256:proof.ownerPairSha256,cohortNativeSha256:proof.nativeSha256,cohortReportSha256:proof.reportSha256,
      placementSha256:pin('placement'),pavingSha256:pin('paving'),runtimeDependenciesSha256:proof.manifestSha256};
    const evidence=Object.fromEntries(['road','bearing','gameplay','settingsSave','offlineRecovery'].map((k,i)=>
      [k,{assertion:k,artifactSha256:[proof.ownerPairSha256,proof.nativeSha256,proof.reportSha256,proof.reportSha256,proof.coldAuditSha256][i]}]));
    const b={subject:a.subject,scope,evidence};
    return {entry,prefab,sites:[a,b],expectedScopes:structuredClone([a.scope,b.scope]),shopCohortProofs:[proof]};
  });
}

test('archived Frostmill A passes actual stock job checks and cannot stand in for missing independent visual or B',async()=>{
  const {entry,prefab,site,rec}=retained(true), raw = {};
  const map = new Map([[rec.version,read(frost+'original-source.json')]]);
  for(const [key,f] of Object.entries({native:'native-report.json',pair:'pair.json',manifest:'private-manifest.json',
    report:'report.json',ledger:'ledger.json',workday:'workday.json',coldLedger:'cold-ledger.json',
    coldWorkday:'cold-workday.json',visitAudit:'visit-audit.json'})) {
    raw[key]=read(frost+f); map.set(digest(raw[key]),raw[key]);
  }
  raw.screenshots=Object.fromEntries(Object.keys(rec.screenshots).map(name=>[name,read(frost+name)]));
  Object.values(raw.screenshots).forEach(b=>map.set(digest(b),b));
  assert.deepEqual(verifyVillageBakerySite(raw),rec);
  assert.throws(()=>verifyVillageBakerySite({...raw,coldWorkday:Buffer.from('{}')}));
  const artifact={...rec.pins,site:site.scope.site,screenshots:rec.screenshots},readArtifact=k=>map.get(k);
  await assert.rejects(verifyRetainedBakerySite({entry,prefab,site,artifact,readArtifact}),assert.AssertionError);
  await assert.rejects(verifyReviewedVillageBakery({entry,prefab,sites:[site],artifacts:[artifact],readArtifact}),assert.AssertionError);
});

test('archived Thornhook A passes stock paid service and rejects a changed ledger',async()=>{
  const {entry,site,rec}=retained(false), map=new Map(), artifact={site:site.scope.site};
  for(const [key,name] of Object.entries({source:'original-source.json',manifest:'private-manifest.json',
    report:'actual-job-report.json',native:'native-report.json',pair:'native-pair.json',workdays:'workdays.json',
    ledger:'ledger.json',counter:'counter.png',front:'front.png',coldCounter:'cold-counter.png',coldAudit:'cold-audit.json'})) {
    const b=read(hook+(['manifest','source'].includes(key)?'':'site-1/')+name);
    const p=key==='source'?rec.version:rec.pins[key];assert.equal(digest(b),p);map.set(p,b);artifact[key+'Sha256']=p;
  }
  const args={...entry,site,artifact,readArtifact:k=>map.get(k)};
  assert.deepEqual(await verifyReviewedGeneralStoreJob(args),['report','ledger','workdays','coldAudit'].map(k=>rec.pins[k]));
  map.set(rec.pins.ledger,Buffer.from('{}'));
  await assert.rejects(verifyReviewedGeneralStoreJob(args),/wrong merchant evidence/);
});

test('synthetic mixed B shape has no production authority, in either role order',()=>{
  const pair=structure();
  for(const rows of [pair,pair.toReversed()])assert.equal(inspectShopCohortIntake(rows,reservation).authority,false);
});

test('mixed writer refuses singletons, duplicates, class, origin, scope, approval, receipt and owner substitutions',()=>{
  const pair=structure();
  for(const mutate of [
    x=>x.pop(), x=>x.push(x[0]), x=>x[0]=x[1], x=>x[0].entry.canonicalId=x[1].entry.canonicalId,
    x=>x[1].entry.sourceVersion=x[0].entry.sourceVersion, x=>x[0].entry.placement.dimensions[0]++,
    x=>x[1].sites[1].scope.classification='town',x=>x[1].sites[1].scope.biome='snow',
    x=>x[1].sites[1].scope.origin=x[0].sites[1].scope.origin,
    x=>x[0].sites[0].scope.seed=x[0].sites[1].scope.seed,
    x=>x[0].sites[1].scope.pavingSha256=pin('foreign'),x=>x[0].sites[1].scope.seed++,
    x=>x[0].expectedScopes[1].cohortReportSha256=pin('foreign'),
    x=>delete x[0].sites[1].evidence.offlineRecovery,x=>delete x[1].sites[1].evidence.gameplay,
    x=>x[0].sites[1].evidence.settingsSave.artifactSha256=pin('elsewhere'),
    x=>x[0].shopCohortProofs=[], x=>x[0].shopCohortProofs[0].reservationSha256=pin('other'),
    x=>x[1].shopCohortProofs[0].coldAuditSha256=pin('foreign'),x=>x[1].alphaSingleSitePolicy={}
  ]) {
    const changed=structuredClone(pair);mutate(changed);
    assert.throws(()=>inspectShopCohortIntake(changed,reservation),e=>e instanceof assert.AssertionError||e.message.includes('outside the exact web Alpha scope'),String(mutate));
  }
  assert.throws(()=>inspectShopCohortIntake(pair,undefined));
});

test('production writer rejects both admitted membership and unopened synthetic site receipts before any export',async()=>{
  const reviewedEntries=structure();
  for(const admissions of [[],reviewedEntries.map(r=>({...r.entry,settlements:['village']}))]) {
    const packet={admissions};
    await assert.rejects(writeQualifiedOriginalServiceProduction({packet,expectedApprovalSha256:digest(JSON.stringify(packet)),
      reviewedEntries,shopCohortReservation:reservation}),admissions.length?/existing admission/:/needs-prefab-receipt/);
  }
});
