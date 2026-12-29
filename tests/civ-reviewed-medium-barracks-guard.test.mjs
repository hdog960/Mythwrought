import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {delimiter,join} from 'node:path';
import {inspectMediumBarracksProof,verifyReviewedMediumBarracksGuard,
  verifyMorainewatchReservation,verifyMorainewatchHistory,verifyMorainewatchVisual,verifyMorainewatchCopy,
  verifySandglassRoofSession,verifySandglassRoofCapture,
  verifyMediumBarracksShift,verifyMediumBarracksCapture,verifyMediumBarracksReopen} from '../tools/civilization/reviewed-medium-barracks-guard.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const id='r3:barracks:desert:medium:1',moraineId='r3:barracks:snow:medium:2';
const unexpected=()=>assert.fail('Unexpected reads before validating scope');
const seed=(seed,site)=>({scope:{seed,site}});
const pair=[seed(1,'a'),seed(2,'b')];

test('nonreserved identity stops before opening any archive',async()=>{
  for(const canonicalId of ['r3:barracks:mountain:medium:2','r3:barracks:desert:small:2','r3:gatehouse:temperate:medium:1']) {
    await assert.rejects(inspectMediumBarracksProof({canonicalId,readFile:unexpected}),/Only the exact/);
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
// archives. No production writes, queue, localStorage, browser or network.
// The owner-shaped fixtures below exist only in process memory. They have
// no owner signature and are never persisted as acceptance or admission.
test('no unreviewed Morainewatch row can bypass the typed stock owner gate',async()=>{
  const {writeOriginalServiceProduction}=await import('../tools/civilization/write-original-service-production.mjs');
  // No output path, catalog, packet or side-effect ports are supplied.
  const entry={canonicalId:moraineId,role:'barracks-guard',
    sourceVersion:'863e6508169461265128d3b9979a0c1c5dcf6c83d3e2c20ae23a07b8d8fc68fb'};
  await assert.rejects(writeOriginalServiceProduction({entries:[entry]}),/Medium barracks requires the typed exact two-site/);
});
test('Morainewatch requires the exact Root GO before any retained profile',async()=>{
  const paths=[];
  await assert.rejects(inspectMediumBarracksProof({canonicalId:moraineId,readFile:name=>{
    paths.push(name);
    return Buffer.from('{"queueRevision":1455}');
  }}),/Root-GO.json/);
  assert.deepEqual(paths,['Root-GO.json']);
  await assert.rejects(verifyReviewedMediumBarracksGuard({
    entry:{canonicalId:moraineId},sites:pair.slice(1),readArtifact:unexpected
  }),/Two different ordinary/);
});
const dirs=(process.env.MW_BARRACKS_Q1455??'').split(delimiter).filter(Boolean);
const typed=(assertion,artifactSha256)=>({assertion,artifactSha256});
const jsonBytes=x=>Buffer.from(JSON.stringify(x));
if(process.env.MW_MORAINEWATCH)dirs.push(process.env.MW_MORAINEWATCH);
for(const dir of dirs) test('independent barracks archive '+dir,async t=>{
  const store=new Map();
  const put=b=>{const p=sha(b);store.set(p,b);return p;};
  const readFileRaw=async path=>{
    const b=await readFile(join(dir,path));
    put(b);
    return b;
  };
  const placement=JSON.parse(await readFileRaw('B/contract.json'));
  const {canonicalId,sourceVersion}=placement;
  if(dir===process.env.MW_MORAINEWATCH)assert.equal(canonicalId,moraineId);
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
    directSeed:canonicalId===moraineId?original.scope.seed:undefined,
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
  if(canonicalId===id) {
    const held='A/proof/view-4.png',site=proof.sites[0];
    assert.deepEqual(site.historicalImages,[{name:held,sha256:proof.basis.files[held]}]);
    assert(!site.images.some(x=>x.name===held));
    const historical=get('A/proof/actual-job-report.json'),aPlan=get('A/proof/observer-plan.json');
    const r=get('roof/visual.json'),cameras=get('roof/cameras.json');
    const identity={original:historical,previous:get('A/visual/visual.json'),saved:get('A/current/supplement.json'),
      owner:get('q1455-review.json').results.find(o=>o.tag==='SandglassA'),cameras,
      runner:proof.basis.files['roof/runner.mjs'],plan:proof.basis.files['roof/cameras.json']};
    const north=cameras.findIndex(c=>c.subject==='north'),v=r.views[north];
    const spec=cameras[north],options={rows:aPlan.rows,owners:aPlan.owners,spec,png:store.get(proof.basis.files['roof/'+v.file])};
    assert.deepEqual(site.images.filter(im=>im.name.startsWith('roof/')),
      r.views.map(x=>({name:'roof/'+x.file,sha256:x.imageSha256})));
    verifySandglassRoofSession(r,identity);
    verifySandglassRoofCapture(v,options);
    for(const [name,mutate] of [
      ['wrong native scope',x=>x.scope.seed++],
      ['unrelated reserved plot',x=>x.plot.origin[0]++],
      ['wrong source version',x=>x.sourceVersion=sha('substitute')],
      ['other saved profile',x=>x.inputFingerprint=sha('foreign')],
      ['wrong build',x=>x.manifest=sha('other')],
      ['different survey',x=>x.planRoofSha256=sha('other')],
      ['altered helper',x=>x.runnerSha256=sha('other')],
      ['bad post-capture health',x=>x.endHealth.value=0],
      ['changed archived profile',x=>x.afterFingerprint=sha('changed')],
      ['unpreserved historic image',x=>x.historicalImageSha256=sha('changed')],
      ['workday replay',x=>x.workdayReplayed=true],
      ['Settings Save replay',x=>x.saveInvoked=true],
      ['different saved bytes',x=>x.afterDay=x.day+' '],
      ['online navigation',x=>x.documents[0].fromServiceWorker=false],
      ['stale profile history',x=>x.history=sha('other')],
      ['altered owner',x=>x.owner.site='another']
    ])await t.test('roof custody refuses '+name,()=>{
      const changed=structuredClone(r);mutate(changed);
      assert.throws(()=>verifySandglassRoofSession(changed,identity));
    });
    for(const [name,mutate] of [
      ['wrong roof cluster',x=>x.subject='west'],
      ['missing shot bracket',x=>delete x.before.witness],
      ['fewer than four samples',x=>x.samples.pop()],
      ['discontinuous sequence',x=>x.samples[2].frame.frame++],
      ['stale owner frames',x=>x.priorFrame=x.samples[0].frame.frame],
      ['airborne observer',x=>x.samples[2].frame.pose.onGround=false],
      ['wrong drop',x=>x.drop[1]++],
      ['undrawn upper spur',x=>{const f=x.samples[1].frame;f.drawn=f.drawn.filter(k=>k!=='sky:-70,65,0');}],
      ['undrawn supporting roof',x=>{const f=x.before.witness;f.drawn=f.drawn.filter(k=>k!=='-70,65');}],
      ['pending supporting owner',x=>x.after.witness.pending.push('-70,65')],
      ['changed PNG',(_,c)=>c.png[c.png.length-1]^=1]
    ])await t.test('strict roof capture refuses '+name,()=>{
      const changed=structuredClone(v),c={...options,png:Buffer.from(options.png)};
      mutate(changed,c);
      assert.throws(()=>verifySandglassRoofCapture(changed,c));
    });
    // A camera-selection gap can pass the original multi-view union.
    // Recompute every affected witness so this rejection exercises the
    // stricter all-visible rule, independent of receipt or PNG hashes.
    await t.test('ineligible visible owner cannot hide behind a smaller matching plan',async()=>{
      const {visualFrameHandoff}=await import('./helpers/civ-prestige-visual-handoff.mjs');
      const x=structuredClone(v),trim=k=>k!==missing;
      const missing=x.countable.find(k=>!spec.hotspot.includes(k));
      assert(missing);
      x.countable=x.countable.filter(trim);
      x.stable=x.stable.filter(trim);
      for(const f of [...x.samples.map(s=>s.frame),x.before.witness,x.after.witness])
        for(const list of ['wanted','resident','pending','drawn'])f[list]=f[list].filter(trim);
      for(const s of x.samples)s.witness=visualFrameHandoff(aPlan.rows,s.frame,x);
      x.frame=x.samples.at(-1).frame;
      x.witness=x.samples.at(-1).witness;
      assert.deepEqual(x.witness.ineligible,[missing]);
      const partial={...options,spec:{...spec,countable:x.countable}};
      verifyMediumBarracksCapture(x,{...partial,broad:false});
      assert.throws(()=>verifySandglassRoofCapture(x,partial),/Every visible source owner/);
    });
    await t.test('west roof also requires both owner layers',()=>{
      const i=cameras.findIndex(c=>c.subject==='west'),west=r.views[i];
      const c={...options,spec:cameras[i],png:store.get(proof.basis.files['roof/'+west.file])};
      verifySandglassRoofCapture(west,c);
      for(const key of ['-71,66','sky:-71,66,0']) {
        const changed=structuredClone(west),bracket=changed.after.witness;
        bracket.drawn=bracket.drawn.filter(k=>k!==key);
        assert.throws(()=>verifySandglassRoofCapture(changed,c));
      }
    });
    await t.test('a cropped seat cannot replace the supporting roof',()=>{
      const replacement=historical.views.find(x=>x.file==='view-4.png');
      assert.throws(()=>verifySandglassRoofCapture(replacement,{...options,png:store.get(proof.basis.files[held])}));
    });
    for(const [name,change] of [
      ['original q1455 basis without roof',files=>{for(const p of Object.keys(files))if(p.startsWith('roof/'))delete files[p];}],
      ['historical PNG in roof slot',files=>files['roof/'+v.file]=files[held]],
      ['altered current witness',files=>files['roof/visual.json']=files['A/visual/visual.json']]
    ])await t.test('sealed Sandglass list refuses '+name,async()=>{
      const basis=structuredClone(proof.basis),changed=structuredClone(input);
      change(basis.files);
      changed.prefab.evidence.structure.artifactSha256=put(jsonBytes(basis));
      await assert.rejects(verify(changed),/Missing or altered Sandglass A roof evidence/);
    });
    await t.test('direct review must include the new image independently',async()=>{
      const changed=structuredClone(input),stale=structuredClone(fixture);
      stale.sites[0].images=stale.sites[0].images.filter(im=>!im.name.startsWith('roof/'));
      stale.sites[0].images.push({...site.historicalImages[0],accepted:true});
      changed.prefab.evidence.visual.artifactSha256=put(jsonBytes(stale));
      await assert.rejects(verify(changed));
    });
  }
  if(canonicalId===moraineId) {
    const go=get('Root-GO.json'),columns=get('columns.json');
    const retained=get('A/current/supplement.json'),history=get('A/proof/actual-job-report.json');
    const custody=get('custody.json'),visual=get('visualA/visual.json'),camera=get('visualA/cameras.json');
    assert.deepEqual(proof.sites.map(s=>s.images.length),[4,4]);
    assert(proof.sites[0].images.every(im=>im.name.startsWith('visualA/')));
    assert.deepEqual(proof.rolePins,['A/proof/actual-job-report.json','A/current/supplement.json',
      'visualA/visual.json','live/actual-job-report.json'].map(k=>proof.basis.files[k]));
    verifyMorainewatchReservation(go,columns);
    for(const [label,change] of [
      ['q1455 presented as current',g=>g.historicalExportsAreCurrent=true],
      ['other intake',g=>g.catalog--],
      ['replay authorization',g=>g.sites[0].mode='fresh-installed'],
      ['foreign native pair',g=>g.sites[1].pairSha256=g.sites[0].pairSha256],
      ['other source',g=>g.sites[0].plot.sourceVersion=sha('wrong')],
      ['moved original',g=>g.sites[1].plot.origin[0]++],
      ['paving changed',g=>g.sites[1].pavers.pop()],
      ['changed A terrain',(_,c)=>c.sites[0].orderedXzList.pop()],
      ['unreserved camera',(_,c)=>c.sites[1].visual[0].seat[0]++],
      ['altered root exclusion',g=>g.sites[1].exclusionColumns--]
    ])await t.test('Root #700 refuses '+label,()=>{
      const g=structuredClone(go),c=structuredClone(columns);
      change(g,c);
      assert.throws(()=>verifyMorainewatchReservation(g,c));
    });
    verifyMorainewatchHistory(history,retained,custody);
    for(const [label,change] of [
      ['different #557 cold bytes',a=>a.coldDay+=' '],
      ['other prior workday',(_,s)=>s.prebootDay=s.savedDay],
      ['different #691 cold bytes',(_,s)=>s.cold.day+=' '],
      ['substitute #691 bank',(_,s,c)=>c.audits[1].banks.base=sha('wrong')],
      ['altered #557 custody',(_,s,c)=>c.audits[0].historySha256=sha('wrong')],
      ['unrecorded warm restore',(_,s)=>s.startup.warm=['about:blank']],
      ['automatically resumed cold',(_,s)=>s.startup.cold=s.startup.warm]
    ])await t.test('preserved profiles refuse '+label,()=>{
      const [a,s,c]=structuredClone([history,retained,custody]);
      change(a,s,c);
      assert.throws(()=>verifyMorainewatchHistory(a,s,c));
    });
    const context={original:history,saved:retained,custody,owner:go.sites[0]};
    verifyMorainewatchVisual(visual,context);
    for(const [label,change] of [
      ['wrong reserved user input',v=>v.ownerReviewSha256=sha('prior')],
      ['swapped site',v=>v.owner=go.sites[1]],
      ['old workday replay',v=>v.workdayReplayed=true],
      ['duty invoked',v=>v.guardInvoked=true],
      ['new Settings Save',v=>v.saveInvoked=true],
      ['altered archived input',v=>v.afterFingerprint=sha('changed')],
      ['substituted profile',v=>v.copyFingerprint=sha('other')],
      ['online document',v=>v.documents[0].fromServiceWorker=false],
      ['running origin',v=>v.originClosed=false],
      ['altered native cells',v=>v.afterCells.count--],
      ['damaged before camera',v=>v.startHealth.damaged=true],
      ['depleted final health',v=>v.endHealth.value--],
      ['day changed',v=>v.afterDay=history.day],
      ['lost owner',v=>v.covered.pop()],
      ['historic PNG',v=>v.views[0].imageSha256=camera[0].historicPngSha256],
      ['foreign target',v=>v.views[3].target[0]++]
    ])await t.test('visual-only A refuses '+label,()=>{
      const v=structuredClone(visual);
      change(v);
      assert.throws(()=>verifyMorainewatchVisual(v,context));
    });
    const profile=get('visualA/profile-check.json');
    verifyMorainewatchCopy(profile,visual,custody);
    for(const [label,change] of [
      ['omitted implicit reload',x=>x.newVisits.shift()],
      ['reload overlapped explicit visit',x=>x.historyDetails[0].durationUs+=x.gapUs+1],
      ['ambiguous startup tab list',x=>x.playwrightListedRestoration=true],
      ['different History',x=>x.sourceHistory.visits.pop()],
      ['foreign URL',x=>x.newVisits[0][1]='about:blank'],
      ['extra navigation',x=>x.copyHistory.visits.push(x.newVisits[1])]
    ])await t.test('closed copy refuses '+label,()=>{
      const changed=structuredClone(profile);
      change(changed);
      assert.throws(()=>verifyMorainewatchCopy(changed,visual,custody));
    });
    const aPlan=get('A/proof/observer-plan.json');
    for(const i of [0,3])await t.test('A capture '+i+' refuses gaps and bracket losses',()=>{
      const v=visual.views[i],args={rows:aPlan.rows,owners:aPlan.owners,spec:camera[i],broad:i<2,directSeed:history.scope.seed,
        png:store.get(proof.basis.files['visualA/'+v.file])};
      verifyMediumBarracksCapture(v,args);
      for(const mutate of [
        x=>x.samples[1].frame.frame++,
        x=>x.samples[1].frame.pose.seed++,
        x=>x.samples.pop(),
        x=>x.samples[1].frame.drawn=[],
        x=>x.before.witness.pending.push(x.countable[0]),
        x=>x.after.witness.drawn=[],
        x=>x.afterHealth.value--
      ]){
        const bad=structuredClone(v);
        mutate(bad);
        assert.throws(()=>verifyMediumBarracksCapture(bad,args));
      }
    });
  }
  // Even a recomputed prefab reference cannot replace the byte-exact map.
  for(const [label,path,change] of [
    canonicalId===moraineId?['stale root','Root-GO.json',x=>x.catalog--]:
      ['prior owner review','q1455-review.json',x=>x.queueRevision--],
    ['foreign native pair','B/native-pair.json',x=>x.placement=x.paving],
    ['incomplete route','columns.json',x=>x.sites[1].orderedXzList.pop()],
    ['detached structure','live/contact.json',x=>x.groups.visible.detachedBoxes++],
    ['alternate A save','A/current/cold-workday.bin',x=>x.checksum='00000000'],
    ['alternate B save','live/cold-workday.bin',x=>x.checksum='00000000'],
    ['replayed A guard',canonicalId===moraineId?'visualA/visual.json':'A/visual/visual.json',x=>x.workdayReplayed=true],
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
  if(canonicalId===moraineId)for(const path of ['review700/visualA/archived/History','review700/visualA/copy/History'])
    await t.test('changed raw History at '+path,async()=>{
      const basis=structuredClone(proof.basis),changed=structuredClone(input);
      basis.files[path]=proof.basis.files['A/proof/custody/Default/History'];
      changed.prefab.evidence.structure.artifactSha256=put(jsonBytes(basis));
      await assert.rejects(verify(changed),/Unreviewed artifact list/);
    });
  await t.test('wrong bytes at a genuine owner pin',async()=>{
    const pin=proof.basis.files[canonicalId===moraineId?'Root-GO.json':'Root-Reservation-Receipt-q1455.json'];
    await assert.rejects(verifyReviewedMediumBarracksGuard({...input,readArtifact:k=>
      k===pin?Buffer.from('stale'):store.get(k)}),/Artifact differs from owner pin/);
  });
});
