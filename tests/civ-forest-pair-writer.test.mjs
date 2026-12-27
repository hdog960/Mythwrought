import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {forestRows} from '../tools/civilization/shop-cohort-native.mjs';
import {inspectShopCohortIntake} from '../tools/civilization/reviewed-shop-cohort-writer.mjs';
import {verifyForestRetainedVisual} from '../tools/civilization/forest-pair-retained-visual.mjs';
import {verifyRetainedForestForgeSite,verifyReviewedFamilyForge,verifyFamilyForgeReceiverClosure} from '../tools/civilization/reviewed-family-forge.mjs';
import {verifyReviewedGeneralStoreJob} from '../tools/civilization/reviewed-general-store.mjs';
import {openProductionQualificationReceipt} from '../tools/civilization/production-qualification-receipts.mjs';
import {writeQualifiedOriginalServiceProduction} from '../tools/civilization/write-original-service-production.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
const forge='2026-12-27/pixel-forest-small3-forge-job-ready/';
const moss='2026-12-26/claude-five-butchers-batch3/mosscleaver-butcher-job-ready/';
const closure='2026-12-27/desert-small-forge5-602/';
const archive596='2026-12-27/mountain-medium-mining-596/artifacts/';
const archive597='2026-12-27/forest-large-mining-597/artifacts/';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
const files=new Map();
function raw(file) {
  const b=readFileSync(new URL('../docs/developer-checkpoints/evidence/'+file,import.meta.url));
  files.set(sha(b),b);
  return b;
}
const json=file=>JSON.parse(raw(file)), readArtifact=pin=>files.get(pin);
const desert=json(closure+'review.json'),historical=desert.reviewedFamilyForgeArtifacts.find(a=>a.historicalReceiverFiles);
// #602 used six unchanged files, these four that changed later, and
// four differing files in its own archive. Use the original bytes throughout.
const changedLater=['src/civilization/original-material-workshops.mjs','src/age-of-discovery/commerce-settlement.mjs',
  'src/civilization/workplace-citizen.mjs','src/main.mjs'];
for(const [path,pin] of Object.entries(historical.historicalReceiverFiles)){
  const current=readFileSync(new URL('../'+path,import.meta.url));
  if(sha(current)===pin)files.set(pin,current);
  else assert.equal(sha(raw((changedLater.includes(path)?archive596:closure+'artifacts/')+pin)),pin);
}
const typed=json(forge+'typed.json');
assert.equal(typed.artifacts.manifest,historical.manifest);
raw(forge+'source.json');
for(const [key,pin] of Object.entries(typed.artifacts)) {
  const ext=['anvil','coldAnvil','front'].includes(key)?'.png':'.json';
  assert.equal(sha(raw(forge+key+ext)),pin);
}
const rec=json(moss+'site-1/job-ready-receipt.json'),source=json(moss+'original-source.json');
for(const [key,file] of Object.entries({manifest:'private-manifest.json',pair:'native-pair.json',native:'native-report.json',
    ledger:'ledger.json',workdays:'workdays.json',coldAudit:'cold-audit.json',front:'front.png',counter:'counter.png',
    coldCounter:'cold-counter.png',report:'actual-job-report.json'}))
  assert.equal(sha(raw(moss+(key==='manifest'?'':'site-1/')+file)),rec.pins[key]);
const retained=forestRows.map((row,i)=>{
  const {canonicalId,sourceVersion,occupation:role,biome}=row, pins=i?rec.pins:typed.artifacts;
  const report=JSON.parse(readArtifact(pins.report)), pair=JSON.parse(readArtifact(pins.pair));
  const placement=i?{canonicalId,sourceVersion,dimensions:[37,13,34],
    foundations:source.voxels.filter(v=>v.kind==='foundation').map(v=>[v.x,v.z]),entrances:row.paired.entrances,
    orientations:[0],surfaceKinds:['enchanted'],setbacks:1,maxFoundationDepth:4,maxFoundationCells:3064,maxSurfaceRise:4}:
    json(forge+'contract.json');
  assert.equal(sha(placement),row.placementContractSha256??row.placementSha256);
  const subject={canonicalId,sourceVersion,role,placementContractSha256:sha(placement)};
  const entry={...subject,biome,classes:['village'],placement};
  const scope={...report.scope,origin:report.plot.origin,turns:0,biome,classification:'village',placementAuthority:'ordinary',
    servicePath:'ordinary',baselineSha256:sha(openVillagePlacementStage(pair.placement,report.scope).stage.before),
    placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),runtimeDependenciesSha256:pins.manifest};
  const artifact=i?{site:scope.site,...Object.fromEntries(Object.entries(pins).map(([k,v])=>[k+'Sha256',v]))}:
    {site:scope.site,...pins,historicalReceiverFiles:historical.historicalReceiverFiles};
  const evidence=Object.fromEntries(['bearing','road','gameplay','settingsSave','offlineRecovery'].map((k,j)=>
    [k,{assertion:k,artifactSha256:j<2?pins.native:pins.report}]));
  return {entry,site:{subject,scope,evidence},prefab:{subject,evidence:{authoredRole:{artifactSha256:sourceVersion}}},artifact};
});

test('the established Desert Forge05 comparison at #602 remains distinct from the Forest receiver at 1160',async()=>{
  // Exact comparison revision 17143e59b393930dc6617660bc0ca057a903ff87.
  const pet={
    'src/civilization/ordinary-desert-village.mjs':raw(archive596+'66335547cc76bf8f0944dc505e049d518308cf74194eb1918fa797baaf3a41cf'),
    'src/civilization/settlement-materializer.mjs':raw(archive597+'22cdaa85c36118f81fbd1d3cc8aa50a1f2a131e349f82f7f9e70273e2b0eab81')};
  const currentFile=p=>pet[p]??(changedLater.includes(p)?readArtifact(historical.historicalReceiverFiles[p]):
    readFileSync(new URL('../'+p,import.meta.url)));
  const args={row:desert.entry,scope:{site:historical.site},artifacts:historical,manifest:json(forge+'manifest.json'),readArtifact,currentFile};
  assert.equal((await verifyFamilyForgeReceiverClosure(args)).length,14);
  await assert.rejects(verifyFamilyForgeReceiverClosure({...args,row:retained[0].entry}),/Unreviewed historical/);
  await assert.rejects(verifyFamilyForgeReceiverClosure({...args,currentFile:undefined}),/Unreviewed current forge receiver/);
});

test('retained Forest forge reopens its own actual job and all 14 sealed receiver files, with no standalone admission',async()=>{
  const input={...retained[0],readArtifact};
  const pins=await verifyRetainedForestForgeSite(input);
  assert.equal(pins[0],typed.artifacts.report);
  assert.equal(Object.keys(historical.historicalReceiverFiles).length,14);
  for (const pin of Object.values(historical.historicalReceiverFiles))assert(pins.includes(pin));
  const {site,artifact}=input;
  await assert.rejects(verifyReviewedFamilyForge({...input,sites:[site],artifacts:[artifact]}));
  for(const key of ['report','pair','native','workday','ledger','coldAudit','manifest','actorTrace'])
    await assert.rejects(verifyRetainedForestForgeSite({...input,artifact:{...artifact,[key]:rec.pins.report}}));
  const bad=structuredClone(artifact);
  delete bad.historicalReceiverFiles['src/main.mjs'];
  await assert.rejects(verifyRetainedForestForgeSite({...input,artifact:bad}),/Incomplete historical/);
  for(const path of [...changedLater,'src/civilization/ordinary-desert-village.mjs','src/civilization/settlement-materializer.mjs']){
    const old=artifact.historicalReceiverFiles[path],current=readFileSync(new URL('../'+path,import.meta.url));
    await assert.rejects(verifyRetainedForestForgeSite({...input,readArtifact:p=>p===old?current:readArtifact(p)}));
  }
});

test('retained Mosscleaver stock verification covers actual workdays, paid ledger, service and cold custody',async()=>{
  const {entry,site,artifact}=retained[1], args={...entry,site,artifact,readArtifact};
  assert.deepEqual(await verifyReviewedGeneralStoreJob(args),['report','ledger','workdays','coldAudit'].map(k=>rec.pins[k]));
  for(const key of ['ledger','workdays','coldAudit'])await assert.rejects(verifyReviewedGeneralStoreJob({...args,
    readArtifact:p=>p===rec.pins[key]?Buffer.from('{}'):readArtifact(p)}));
});

// Only B scope and binding controls. Synthetic pins do not represent a reservation or actual gameplay.
const pin=label=>sha('shape-only/'+label);
const reservation={queueRevision:1160,reservationSha256:pin('reservation')};
function draft(){
  return retained.map(({entry,site,prefab},i)=>{
    const proof={...reservation,site:'civ:surface-v1:1165802:-2:-3',roleProofSha256:[pin('smith'),pin('butcher')],
      ownerPairSha256:pin('pair'),nativeSha256:pin('native'),reportSha256:pin('shared'),manifestSha256:pin('manifest'),coldAuditSha256:pin('audit')};
    const scope={...site.scope,site:proof.site,seed:1165802,origin:i?[-1094,7,-1855]:[-1240,10,-1899],
      baselineSha256:pin('baseline'),placementSha256:pin('placement'),pavingSha256:pin('paving'),
      cohortReportSha256:proof.reportSha256,cohortNativeSha256:proof.nativeSha256,
      cohortOwnerPairSha256:proof.ownerPairSha256,runtimeDependenciesSha256:proof.manifestSha256};
    const evidence=Object.fromEntries(['bearing','road','gameplay','settingsSave','offlineRecovery'].map((key,k)=>
      [key,{assertion:key,artifactSha256:[proof.nativeSha256,proof.ownerPairSha256,proof.roleProofSha256[i],
        proof.reportSha256,proof.coldAuditSha256][k]}]));
    return structuredClone({entry,prefab,sites:[site,{subject:site.subject,scope,evidence}],shopCohortProofs:[proof],
      expectedScopes:[site.scope,scope]});
  });
}

test('Forest structure is ordered and separates role pins, with no admission from synthetic references',async()=>{
  const rows=draft();
  assert.equal(inspectShopCohortIntake(rows,reservation).authority,false);
  for(const mutate of [x=>x.reverse(),x=>x.pop(),x=>x[1]=x[0],x=>x[1].sites[1].scope.origin[0]++,
    x=>x[0].sites[1].scope.classification='town',x=>x[1].sites[1].scope.pavingSha256=pin('other'),
    x=>x[1].sites[1].evidence.gameplay.artifactSha256=pin('smith'),x=>x[1].sites[1].evidence.gameplay.artifactSha256=pin('shared'),
    x=>x.forEach(r=>r.shopCohortProofs[0].roleProofSha256.reverse()),
    x=>x.forEach(r=>r.shopCohortProofs[0].roleProofSha256.fill(pin('smith'))),
    x=>x.forEach(r=>delete r.shopCohortProofs[0].roleProofSha256),
    x=>delete x[0].sites[1].evidence.offlineRecovery,x=>x[1].sites[1].evidence.settingsSave.artifactSha256=pin('butcher')]){
    const copy=structuredClone(rows); mutate(copy);
    assert.throws(()=>inspectShopCohortIntake(copy,reservation),assert.AssertionError,String(mutate));
  }
  const stale=structuredClone(rows);
  for(const row of stale) row.shopCohortProofs[0].queueRevision=1159;
  assert.throws(()=>inspectShopCohortIntake(stale,{...reservation,queueRevision:1159}),/Pre-cohort Forest review/);
  const packet={admissions:[]};
  await assert.rejects(writeQualifiedOriginalServiceProduction({packet,expectedApprovalSha256:sha(packet),
    reviewedEntries:rows,shopCohortReservation:reservation}),/needs-prefab-receipt/);
});

test('Forest receipt parser refuses aliased shared gameplay and foreign origin before any assertion or artifact read',async()=>{
  for (const r of draft()) {
    const base={schema:'mythwrought.production-qualification-receipt.v1',kind:'site',...r.sites[1],
      subject:{...r.sites[1].subject,prefabDependenciesSha256:pin('prefab')}};
    for (const mutate of [x=>x.evidence.gameplay.artifactSha256=pin('shared'),x=>x.scope.origin[2]++,
      x=>x.subject.sourceVersion=pin('foreign'),x=>x.scope.biome='mountain']){
      const changed=structuredClone(base); mutate(changed);const bytes=Buffer.from(JSON.stringify(changed));
      await assert.rejects(openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),
        readArtifact:()=>assert.fail('unexpected artifact read'),verifyAssertion:()=>assert.fail('unexpected claim')}),
        /Invalid qualification receipt scope/);
    }
  }
});

// Refusal controls only. No live supplement, direct owner review or B is
// available. Do not turn the historical job's exterior into a new capture.
function missingViews(i,change=()=>{}) {
  const bytes=new Map(files);
  const record=value=>{
    const b=Buffer.from(JSON.stringify(value)),p=sha(b); bytes.set(p,b);return p;
  };
  const {entry,site,artifact}=structuredClone(retained[i]), job=site.evidence.gameplay.artifactSha256;
  const {scope,plot,pairSha256,manifestSha256}=JSON.parse(bytes.get(job));
  const flags={visualOnly:true,workdayReplayed:false,tradeInvoked:false,saveInvoked:false};
  const images=[pin('missing-png')],native=site.evidence.bearing.artifactSha256;
  const visual={...flags,scope,plot,pairSha256,manifestSha256,installed:true,candidateOnly:true,admitted:false,
    ...(i?{schema:'mythwrought.shop-warm-exterior-candidate.v1',sourceVersion:entry.sourceVersion,
      sourcePayloadSha256:entry.sourceVersion,nativeReportSha256:native,verified:false,imageReviewPending:true,
      offlineRecoveryVerified:false,engine:{seed:scope.seed,generator:scope.generator,saveLease:true,online:false},
      visualUnion:{ok:true,uncovered:[],captured:[]}}:{nativeSha256:native})};
  const run={...flags,jobReportSha256:job},direct={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,
    site:scope.site,archivedReportSha256:job,accepted:true,images};
  change({run,direct,visual,images,record});
  run.visualReportSha256=record(visual);
  Object.assign(artifact,{visualImages:images,visualManifestSha256:visual.manifestSha256,visualReportSha256:run.visualReportSha256,
    visualRunReportSha256:record(run),directVisualReviewSha256:record(direct)});
  return {entry,site,artifact,readArtifact:p=>bytes.get(p)};
}

test('neither retained job nor a crossed, replayed or unreviewed supplement supplies A visual credit',async()=>{
  for(const [i,row] of retained.entries()){
    await assert.rejects(verifyForestRetainedVisual({...row,readArtifact}),/separate retained/);
    const refuse=(mutate,pattern)=>assert.rejects(verifyForestRetainedVisual(missingViews(i,mutate)),pattern);
    const other=retained[1-i].site;
    for (const k of ['tradeInvoked','workdayReplayed','saveInvoked'])
      await refuse(({run})=>run[k]=true,/visual-only/);
    await refuse(({run})=>run.jobReportSha256=other.evidence.gameplay.artifactSha256,/historical visual parent/);
    await refuse(({direct})=>direct.accepted=false,/Direct review/);
    await refuse(({direct})=>direct.site=other.scope.site,/Direct review/);
    await refuse(({direct})=>direct.images=[pin('swapped')],/Direct review/);
    await refuse(({visual})=>visual.plot.origin=other.scope.origin,/installed visual scope/);
    await refuse(({visual})=>visual.pairSha256=pin('swapped'),/installed visual scope/);
    await refuse(({visual,record})=>{
      const manifest=JSON.parse(readArtifact(visual.manifestSha256));
      manifest.assets['./assets/civilization/ordinary-desert-production/services/'+row.entry.sourceVersion+'.json.gz']=pin('swapped');
      visual.manifestSha256=record(manifest);
    },/Changed retained source archive/);
    await refuse(({images})=>images[0]=i?rec.pins.front:typed.artifacts.front,/separate retained/);
    await refuse(({images})=>images.push(...images),/separate retained/);
    const args=missingViews(i);
    await assert.rejects(verifyForestRetainedVisual({...args,used:new Set(args.artifact.visualImages)}),/separate retained/);
    await assert.rejects(verifyForestRetainedVisual({...args,readArtifact:p=>
      p===args.artifact.visualReportSha256?Buffer.from('{}'):args.readArtifact(p)}),/Changed retained visual bytes/);
    args.artifact.visualReportSha256=row.site.evidence.gameplay.artifactSha256;
    await assert.rejects(verifyForestRetainedVisual(args),/Reused job/);
  }
});
test('missing actual broad dispatch or an empty raw owner union cannot be substituted by accepted flags',async()=>{
  await assert.rejects(verifyForestRetainedVisual(missingViews(0)),/Missing retained visual artifact pin/);
  const camera=raw(forge+'cameraPreflight.json'),forgeArgs=missingViews(0);
  forgeArgs.artifact.preflightSha256=sha(camera);
  await assert.rejects(verifyForestRetainedVisual(forgeArgs),/Exact stock native preflight required/);
  await assert.rejects(verifyForestRetainedVisual(missingViews(1)),/Missing actual Mosscleaver views/);
  await assert.rejects(verifyForestRetainedVisual(missingViews(1,({visual})=>visual.engine.saveLease=false)));
});
