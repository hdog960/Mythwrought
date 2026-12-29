import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {delimiter,join} from 'node:path';
import {inspectMediumBarracksProof,verifyReviewedMediumBarracksGuard,
  verifyMediumBarracksShift,verifyMediumBarracksCapture,verifyMediumBarracksReopen} from '../tools/civilization/reviewed-medium-barracks-guard.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const id='r3:barracks:desert:medium:1';
const unexpected=()=>assert.fail('Unexpected reads before validating scope');
const seed=(seed,site)=>({scope:{seed,site}});
const pair=[seed(1,'a'),seed(2,'b')];

test('nonreserved identity stops before opening any archive',async()=>{
  for(const canonicalId of ['r3:barracks:snow:medium:2','r3:barracks:desert:small:2','r3:gatehouse:temperate:medium:1']) {
    await assert.rejects(inspectMediumBarracksProof({canonicalId,readFile:unexpected}),/Only the three/);
    await assert.rejects(verifyReviewedMediumBarracksGuard({entry:{canonicalId},sites:pair,readArtifact:unexpected}),/Unsupported/);
  }
});
for(const [name,sites] of [
  ['one site',pair.slice(0,1)],['duplicate site',[pair[0],seed(2,'a')]],
  ['duplicate seed',[pair[0],seed(1,'b')]],['third site',[...pair,seed(3,'c')]]
]) test('typed guard rejects '+name,async()=>{
  await assert.rejects(verifyReviewedMediumBarracksGuard({
    entry:{canonicalId:id},sites,readArtifact:unexpected
  }),/Two different ordinary/);
});
test('foreign reservation, missing bytes and JSON in place of raw custody fail closed',async()=>{
  for(const value of [Buffer.from('{"revision":1455}'),null,{},Buffer.alloc(0)]) {
    const paths=[];
    await assert.rejects(inspectMediumBarracksProof({canonicalId:id,readFile:p=>{paths.push(p);return value;}}),
      /Root-Reservation-Receipt-q1455/);
    assert.deepEqual(paths,['Root-Reservation-Receipt-q1455.json']);
  }
});

// Additional integration tests take genuine evidence from external extracted
// archives. No production writer, queue, localStorage, browser or network.
// The owner-shaped fixtures below exist only in process memory. They have
// no owner signature and are never persisted as acceptance or admission.
const dirs=(process.env.MW_BARRACKS_Q1455??'').split(delimiter).filter(Boolean);
const typed=(assertion,artifactSha256)=>({assertion,artifactSha256});
const jsonBytes=x=>Buffer.from(JSON.stringify(x));
for(const dir of dirs) test('independent q1455 archive '+dir,async t=>{
  const store=new Map();
  const put=b=>{const p=sha(b);store.set(p,b);return p;};
  const readFileRaw=async path=>{
    const b=await readFile(join(dir,path));
    put(b);
    return b;
  };
  const placement=JSON.parse(await readFileRaw('B/contract.json'));
  const {canonicalId,sourceVersion}=placement;
  const proof=await inspectMediumBarracksProof({canonicalId,readFile:readFileRaw});
  assert.equal(proof.admitted,false);
  assert.equal(proof.grantsPlacementAuthority,false);
  assert.equal(new Set(proof.rolePins).size,4);
  assert.equal(proof.sites.length,2);
  const subject={canonicalId,sourceVersion,role:'barracks-guard',
    placementContractSha256:sha(jsonBytes(placement)),prefabDependenciesSha256:sha('test-only-fixture')};
  const entry={...subject,source:proof.source,placement,biome:canonicalId.split(':')[2],classes:['village']};
  const sites=proof.sites.map(({scope,pins})=>({kind:'site',subject:{...subject},scope,
    evidence:Object.fromEntries(Object.entries(pins).map(([key,digest])=>[key,typed(key,digest)]))}));
  const accepted=images=>images.map(x=>({...x,accepted:true}));
  const fixture={acceptedBy:'Dot root',sourceVersion,sites:proof.sites.map(({scope,images,roleImages})=>({
    site:scope.site,images:accepted(images),roleImages:accepted(roleImages)
  }))};
  const prefab={kind:'prefab',subject:{...subject},evidence:{
    structure:typed('structure',put(jsonBytes(proof.basis))),
    authoredRole:typed('authoredRole',sourceVersion),visual:typed('visual',put(jsonBytes(fixture)))
  }};
  const input={entry,prefab,sites},readArtifact=p=>store.get(p);
  const verify=opts=>verifyReviewedMediumBarracksGuard({...opts,readArtifact});
  await t.test('exact role pins in stock order from independently reopened bytes',async()=>{
    assert.deepEqual(await verify(input),proof.rolePins);
  });
  for(const [label,change] of [
    ['one-site policy',v=>v.entry.alphaSingleSitePolicySha256=sha('foreign')],
    ['passive staffing',v=>v.entry.role='passive'],
    ['different frozen builder',v=>v.entry.source.blob='a'.repeat(40)],
    ['substitute source version',v=>v.sites[1].subject.sourceVersion=sha('foreign')],
    ['moved entrance',v=>v.entry.placement.entrances[0].at[0]++],
    ['alternate classes',v=>v.entry.classes.push('town')],
    ['untyped role',v=>v.prefab.evidence.authoredRole.assertion='structure'],
    ['stale source link',v=>v.prefab.evidence.authoredRole.artifactSha256=sha('wrong')],
    ['foreign review bytes',v=>v.prefab.evidence.visual.artifactSha256=sha('missing')],
    ['rejected exterior',v=>{const x=structuredClone(fixture);x.sites[1].images[0].accepted=false;
      v.prefab.evidence.visual.artifactSha256=put(jsonBytes(x));}],
    ['rejected duty capture',v=>{const x=structuredClone(fixture);x.sites[0].roleImages[0].accepted=false;
      v.prefab.evidence.visual.artifactSha256=put(jsonBytes(x));}]
  ]) await t.test('reject '+label,async()=>{
    const changed=structuredClone(input);
    change(changed);
    await assert.rejects(verify(changed));
  });
  // Independent semantic mutations exercise the exact stock predicate and
  // trace continuity without relying on a digest rejection.
  const get=name=>JSON.parse(store.get(proof.basis.files[name]));
  const original=get('live/actual-job-report.json');
  const setup=get('live/barracks-installed-setup.json').cases.find(x=>x.pair===original.pin);
  const context={scope:setup.scope,plot:setup.plot,guardId:setup.scope.site+':barracks:guard',
    routine:{course:setup.guardRoute,station:setup.guardRoute.at(-1)},
    root:{placementSha256:setup.placementSha256,pavingSha256:setup.pavingSha256,pairSha256:setup.pair}};
  verifyMediumBarracksShift(original,context);
  for(const [label,change] of [
    ['interrupted guard after registration',r=>r.trace.at(-1).worker=null],
    ['all pre-registration samples',r=>r.trace.forEach(t=>t.worker=null)],
    ['cold guard at another post',r=>r.restored.actor.position[0]++],
    ['muster in place of duty',r=>r.duty.intent='muster'],
    ['ungrounded duty',r=>r.duty.actor.grounded=false],
    ['actor substitution',r=>r.duty.actor.id='other'],
    ['discontinuous approach',r=>r.nativeApproach.trace[3][4]++],
    ['skipped checkpoint',r=>r.nativeApproach.checkpoint--],
    ['stale movement checksum',r=>{const day=JSON.parse(r.day);day.payload+=' ';r.day=JSON.stringify(day);}]
  ]) await t.test('stock shift refuses '+label,()=>{
    const changed=structuredClone(original);
    change(changed);
    assert.throws(()=>verifyMediumBarracksShift(changed,context));
  });
  const cold=store.get(proof.basis.files['live/cold-workday.bin']);
  verifyMediumBarracksReopen(original,cold);
  for(const [label,change] of [
    ['wrong health',r=>r.health.warm.value--],
    ['noncanonical cold health',r=>r.health.cold.source='test'],
    ['changed stopped-origin observation',r=>r.originClosed='online'],
    ['missing pre-observer check',r=>r.coldBytesBeforeObserver=false],
    ['changed cold bytes',(_,b)=>b[0]++],
    ['moved restored home',r=>r.cold.receipts.plots[0].origin[0]++],
    ['unpaved road',r=>r.cold.road.pop()]
  ]) await t.test('runtime gate refuses '+label,()=>{
    const changed=structuredClone(original),bytes=Buffer.from(cold);
    change(changed,bytes);
    assert.throws(()=>verifyMediumBarracksReopen(changed,bytes));
  });
  const plan=get('live/observer-plan.json'),view=original.views[0];
  const capture={rows:plan.rows,owners:plan.owners,spec:plan.planned[0],broad:true,
    png:store.get(proof.basis.files['live/'+view.file])};
  verifyMediumBarracksCapture(view,capture);
  for(const [label,change] of [
    ['missing fourth sustained frame',v=>v.samples.pop()],
    ['nonconsecutive sample',v=>v.samples[1].frame.frame++],
    ['missing selected source',v=>v.samples[0].witness.expected.pop()],
    ['displaced camera',v=>v.samples[0].frame.pose.x++],
    ['changed screen raster',v=>v.before.drawing.width++],
    ['stale capture bracket',v=>v.after.witness.frame=0],
    ['incomplete owner union',v=>v.stable.pop()],
    ['missing after-capture health',v=>delete v.afterHealth]
  ]) await t.test('capture gate refuses '+label,()=>{
    const changed=structuredClone(view);
    change(changed);
    assert.throws(()=>verifyMediumBarracksCapture(changed,capture));
  });
  // Even a recomputed prefab reference cannot replace the byte-exact map.
  for(const [label,path,change] of [
    ['prior owner review','q1455-review.json',x=>x.queueRevision--],
    ['foreign native pair','B/native-pair.json',x=>x.placement=x.paving],
    ['incomplete route','columns.json',x=>x.sites[1].orderedXzList.pop()],
    ['detached structure','live/contact.json',x=>x.groups.visible.detachedBoxes++],
    ['alternate A save','A/current/cold-workday.bin',x=>x.checksum='00000000'],
    ['alternate B save','live/cold-workday.bin',x=>x.checksum='00000000'],
    ['replayed A guard','A/visual/visual.json',x=>x.workdayReplayed=true],
    ['actor swap','live/actual-job-report.json',x=>x.restored.id='other'],
    ['missed shift','live/actual-job-report.json',x=>x.duty.intent='muster'],
    ['interrupted trace','live/actual-job-report.json',x=>x.trace.at(-1).worker=null],
    ['damaged player','live/actual-job-report.json',x=>x.health.saved.value--],
    ['running origin','live/actual-job-report.json',x=>x.originClosed=false],
    ['lost sustained sample','live/actual-job-report.json',x=>x.views[0].samples.pop()],
    ['missing stable owner','live/actual-job-report.json',x=>x.views[0].stable.pop()],
    ['stale PNG witness','live/actual-job-report.json',x=>x.views[0].after.witness.frame=0]
  ]) await t.test('reject rehashed '+label,async()=>{
    const basis=structuredClone(proof.basis),changed=structuredClone(input);
    const raw=JSON.parse(store.get(basis.files[path]));
    change(raw);
    const p=put(jsonBytes(raw));
    basis.files[path]=p;
    changed.prefab.evidence.structure.artifactSha256=put(jsonBytes(basis));
    if(path==='live/actual-job-report.json')
      for(const key of ['gameplay','settingsSave','offlineRecovery'])changed.sites[1].evidence[key].artifactSha256=p;
    await assert.rejects(verify(changed),/Unreviewed artifact list/);
  });
  await t.test('wrong bytes at a genuine owner pin',async()=>{
    const pin=proof.basis.files['Root-Reservation-Receipt-q1455.json'];
    await assert.rejects(verifyReviewedMediumBarracksGuard({...input,readArtifact:k=>
      k===pin?Buffer.from('stale'):store.get(k)}),/Artifact differs from owner pin/);
  });
});
