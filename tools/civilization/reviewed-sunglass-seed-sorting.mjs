// Exact #700, q1463. Original interrupted launches remain refused. Later copies
// can establish a separate Save and closure, never retroactive original custody.
import assert from 'node:assert/strict';
import {verifyBoundAudit} from './sunglass-closed-audit.mjs';
import {head,goPin,sha,hash,png,checkNative,readSite,readVisual,checkVisual,checkPortraits,
  checkRoleAndSave,checkNativeWarm,checkSample,frameProof,qualified,healthy} from './sunglass-stock-replay.mjs';
import {coldLimit} from './workday-observer.mjs';
const eq=assert.deepStrictEqual;
const original='2917132854e2c21d1823490a67db19a022e65ce4f920612cafbd84fe22274271';
const contexts={A2:'b06ed141a76526f0e7e743af4166709c00dd7c6d3e96da7bc7d07b3925684ddc',B:'990ce87d142cfe574cf3839f97e9687021725feccaeed0dc7a1f5f528d8c2609'};
const candidate='r1:greenhouse:desert:large:003';
const sourceVersion='072ac3d8d49409484e8e2f9cfe833d0039b5bb29e418847abb03579418115938';
const opaque='6f41b0793b4aab55dc06c367278073e9793778e66a34f2c73ef95ec2fe0d1b4a';
const saved='World edits verified and saved';
const hud=(r,file)=>{
  const x=r[file],world='WORLD '+r.scope.seed;
  eq(x.sha256,r.screenshots[file]);assert.notEqual(x.sha256,opaque);
  assert(x.pre.frame<x.post.frame&&r.openMs<x.pre.atMs&&x.pre.atMs<x.post.atMs&&x.post.atMs<r.retireStart);
  for(const t of [x.pre,x.post]){
    eq([t.foreground,t.menu,t.online,t.seed.text,t.seed.shown,t.seed.opacity],[true,false,false,world,true,.8]);
    if(file==='confirmation.png')eq([t.status.shown,t.status.text,t.status.opacity],[true,saved,1]);
    for(const label of [t.seed,t.status]){
      const [x,y,w,h]=label.rect;
      assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=1216&&y+h<=697&&label.width<=label.client+1);
    }
  }
};
export function checkSettingsContext(save,cold){
  eq(save.saveClicks.map(t=>[t.id,t.trusted,t.menu,t.advanced,t.seed]),
    ['save','closeHelp'].map(id=>[id,true,true,true,'WORLD '+save.scope.seed]));
  const [click,close]=save.saveClicks;
  assert(save.preSave.menu&&save.preSave.status.text!==saved&&save.preSave.atMs<=click.atMs&&
    click.atMs<=save.postSave.atMs&&save.postSave.atMs<=close.atMs&&close.atMs<=save['confirmation.png'].pre.atMs);
  eq([click.previous,save.postSave.status.text,close.previous],[save.preSave.status.text,saved,saved]);
  eq([save.saveInvoked,cold.saveInvoked,cold.saveClicks,save.scope],[true,false,[],cold.scope]);
  hud(save,'confirmation.png');hud(cold,'reopen.png');
  const pins=[save.screenshots['confirmation.png'],cold.screenshots['reopen.png'],save.screenshots['settings.png'],opaque];
  eq(new Set(pins).size,pins.length);
}
function checkPhase(c,r,o,prior,manifest){
  const {scope,plot,role,seal,expected}=c,{phase}=r;
  eq([r.schema,r.head,r.scope,r.plot,r.role,r.workerId,r.expected,r.handoff,r.sourceContractSha256,r.manifestSha256,r.origin],
    ['lane08.q1463.sunglass.correction.v1',head,scope,plot,role,o.workerId,expected,o.handoff,role.placementContractSha256,seal,o.custody.origin]);
  eq([r.originalRefusal,r.rootGoTranscriptionSha256,r.pairSha256,r.trades,r.poolCredit,r.opened,r.browserDependency],
    [o.failure,goPin,c.p.pairSha256,[],false,['about:blank'],o.browserDependency]);
  assert(!r.failure&&r.copiedSessionIsolation.sourceArchiveReadOnly&&r.openMs<r.retireStart&&r.retireStart<=r.retired&&r.retired<=r.closedMs);
  if(prior)assert(prior.closedMs<r.openMs&&prior.profile!==r.profile&&prior.historyAfter===r.historyBefore);
  assert(r.coldReadyMs>0&&r.coldReadyMs<coldLimit);
  eq(r.bootTiming,[{phase,readyMs:r.coldReadyMs}]);
  eq(r.boots,[{fromServiceWorker:true,offline:true,originStopped:true,htmlSha256:manifest.assets['./']}]);
  eq(r.prestigeQualification,[{phase,...qualified(scope,expected)}]);
  const cache=r[phase+'Cache'];
  eq([cache.online,cache.controller],[false,r.origin+'/sw-m5.js']);
  const paths=['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs','./src/civilization/desert-village-workplaces.mjs',
    './src/civilization/workplace-citizen.mjs','./src/civilization/prestige-qualification-ecology.mjs',
    './assets/civilization/ordinary-desert-production/services/'+sourceVersion+'.json.gz'];
  for(const path of paths){assert.match(cache.entries[path],/^[0-9a-f]{64}$/);eq(cache.entries[path],manifest.assets[path]);}
  const tags=['restored',...(phase==='save'?['settings-save']:[]),...(phase==='visual'?[]:['context-visible']),'pre-close'];
  eq(r.healthChecks.map(x=>x.tag),[phase+'-ready',...tags]);
  for(const h of r.healthChecks){
    healthy(h.mob);
    assert(h.mob.elapsed===h.elapsed&&h.continuity.samples>0&&!h.continuity.fault&&!h.incident);
    eq([h.phase,h.health,h.coldHealth,h.online,h.qualified,h.lease,h.faults,h.pose.creative,h.pose.seed],
      [phase,100,'ready',false,true,true,[],false,scope.seed]);
  }
  eq(r.custodyEvents.map(x=>x.tag),tags);
  for(const t of r.custodyEvents){
    eq([t.role,t.ledger,t.physical,t.state.seed,t.state.trade],[r.workdaySha256,o.ledgerSha256,o.warmOwners,scope.seed,false]);
    const a=t.state.actor;
    eq([a.id,a.registrationRevision,a.placementRevision,a.completedCycles,a.restored,a.intent],
      [o.workerId,1,1,o.handoff.cycle,true,role.intents.rest[0]]);
    assert(!a.actor&&r.openMs<t.atMs&&t.atMs<=r.retireStart);
  }
}
function settled(c,r,plan,bytes){
  const s=r.settled,seg=s.captured[0],v=plan.views[1],q=qualified(c.scope,c.expected);
  eq([s.seatIndex,s.coverageClaim,s.qualification,s.captured.length,s.nativePrewarm.length,s.loads.length],[1,false,q,1,1,1]);
  eq([seg.seat,seg.target,seg.label,seg.sustained.length,seg.samples.length,seg.faults,seg.imageName],[v.seat,v.target,v.label,4,4,[],'settled.png']);
  eq(png(bytes,seg.imageSha256),plan.viewport);
  const raw=s.nativePrewarm[0].last.workday;eq(sha(raw),r.workdaySha256);
  checkNativeWarm(c,v,s.nativePrewarm[0],s.loads[0],0,seg.priorFrame,raw);
  eq(seg.sustained.at(-1),seg.frame);
  let prev=seg.priorFrame;
  for(const [i,f] of [...seg.sustained,seg.preFrame,seg.postFrame].entries()){
    assert(i===4?f.frame>=prev:f.frame>prev);prev=f.frame;
    const j=frameProof(c,plan,v,f,seg.priorFrame);
    if(i===3)eq(j.witness,seg.witness);
    if(i>=4)eq(j,i===4?seg.pre:seg.post);
  }
  for(const t of [...seg.samples,seg.before,seg.after]){checkSample(t,q,v.seat);eq(t.online,false);}
  eq(s.checks.map(x=>x.tag),['start','before-image-0','after-image-0','settled-done']);
  for(const t of s.checks)checkSample(t,q);
}
// The complete prior replay pins the exact domain and all physical contact
// rays. Recheck draw residency on every frame in each screenshot interval.
function room(c,obs,r,load){
  eq([obs.scope,obs.plot,obs.pair,obs.workday,obs.copyOnly,obs.handoff],[c.scope,c.plot,c.p.pairSha256,r.workdaySha256,true,r.handoff]);
  eq(obs.before,obs.after);
  const union=new Set(),q=qualified(c.scope,c.expected),files=[];
  assert(obs.complements.some(t=>t.wallFacing));
  for(const [i,x] of [obs,...obs.complements].entries()){
    const owners=(i?x.summary:obs.preload.summary).owners,pre=x.pre.measure.witness,post=x.post.measure.witness;
    assert(owners.length&&pre.frame-3>x.threshold&&post.frame>pre.frame);
    const frames=x.samples.filter(s=>s.frame.frame>=pre.frame-3&&s.frame.frame<=post.frame);
    eq(frames.length,post.frame-pre.frame+4);eq(frames[3].frame,pre);eq(frames.at(-1).frame,post);
    eq([x.health.min,x.health.max,x.health.fault],[100,100,null]);
    for(const [j,s] of frames.entries()){
      const f=s.frame;
      eq([s.actual,f.frame,!s.offline,s.live,s.lease,s.q,s.faults,s.bodyClear,s.resident,sha(s.raw)],
        [pre.frame-3+j,pre.frame-3+j,false,true,true,q,[],true,true,r.workdaySha256]);
      healthy(s.mob);eq(s.duty.handoff,r.handoff);eq(s.acceptance.tradeAvailable,false);
      assert(!f.transparentDrawFaults?.length&&s.worker.restored&&s.worker.id===r.workerId&&s.worker.completedCycles===r.handoff.cycle);
      for(const k of owners){
        assert(f.wanted.includes(k)&&f.resident.includes(k)&&!f.pending.includes(k)&&f.drawn.includes(k));
        union.add(k);
      }
      if(!i){
        eq(s.worker,obs.worker);eq(s.graphics.tracked.species,r.workerId);
        assert(s.graphics.tracked.grounded&&s.graphics.visible&&s.graphics.drawn>0&&s.graphics.drawCalls>0&&!s.graphics.glError&&!s.graphics.contextLost);
      }
    }
    const file=i?x.file:'cold-counter.png',pin=i?x.sha256:x.image;
    eq(png(load(c.key+'-recovery/'+file),pin),{width:660,height:600});files.push(file);
  }
  eq([...union].sort(),r.coldInterior.summary.arrivalUnion);
  assert(r.coldInterior.summary.roomOwners.every(o=>union.has(o)));
  return files;
}
function originalSite(c,load,stats){
  const svc=c.key+'-service/',rec=c.key+'-recovery/',get=p=>JSON.parse(load(p));
  const r=get(svc+'report.json'),s=get(rec+'report.json'),cold=get(svc+'cold-recovery.json'),manifest=get(svc+'private-manifest.json');
  const ledger=load(svc+'ledger.json'),workday=load(svc+'workday.json');
  eq(ledger,load(svc+'cold-ledger.json'));eq(workday,load(svc+'cold-workday.json'));
  eq([r.verified,r.trades,r.settingsSave,r.custody.launches.length,r.custody.launches[1].closedMs??null],
    [false,[],saved,2,null]);
  if(c.key==='sunglass-A2')assert(r.failure.startsWith('Error: Strict interior owner preload cutoff'));
  else assert(r.failure.startsWith('AssertionError')&&r.healthChecks.at(-1).online===true);
  eq([r.rootGoTranscriptionSha256,r.head,r.pairSha256,r.manifestSha256,r.expected,r.role,r.scope,r.plot],
     [goPin,head,c.p.pairSha256,c.seal,c.expected,c.role,c.scope,c.plot]);
  eq([s.verified,s.saveInvoked,s.workdayReplayed,s.trades,s.originalFileSha256,s.originalRefusal,s.workdayEvents,s.beforeOwners,s.afterOwners],
    [true,false,false,[],sha(load(svc+'report.json')),r.failure,[],r.warmOwners,r.warmOwners]);
  eq([s.cold.worker,cold.worker.restored,s.cold.originState,s.cold.ledgerSha256,s.cold.workdaySha256],
    [s.beforeSnapshot.worker,true,'ECONNREFUSED',sha(ledger),stats.service.closedWorkdaySha256]);
  eq([s.cold.worker.id,s.cold.worker.actor.position],[cold.worker.id,cold.worker.actor.position]);
  eq(sha(load(svc+'saved.png')),opaque);eq(r.screenshots['saved.png'],opaque);
  for(const k of ['counter.png','confirmed.png'])eq(sha(load(svc+k)),r.screenshots[k]);
  checkRoleAndSave({report:r,pair:c.pair,ledger:JSON.parse(ledger),workday:JSON.parse(workday),manifest},s.cold.worker,s.beforeSnapshot);
  checkPortraits(r,['warm']);
  const roomImages=room(c,get(rec+'cold-interior.json'),s,load);
  const v=readVisual(c,load),exterior=checkVisual(c,{r,reportSha256:s.originalFileSha256,supplement:s,recoveryReportSha256:sha(load(rec+'report.json')),ledger},v);
  eq(exterior,stats.exterior);
  return {r,manifest,roomImages,v};
}
const contextPath=(label,phase,name)=>label+'-'+phase+'/'+name;
function correction(load,ctx,c,r,manifest,v){
  const label=ctx.leg,read=(ph,path)=>load(contextPath(label,ph,path)),pin=(ph,path)=>sha(read(ph,path));
  let prior,audit,save,cold;
  for(const ph of ['save','cold','view']){
    const a=JSON.parse(read(ph,'audit.json')),s=JSON.parse(read(ph,'raw/report.json'));
    eq([a.leg,a.phase,s.runnerSha256],[label,ph==='view'?'visual':ph,pin(ph,'runner.mjs')]);
    verifyBoundAudit(a,s,audit,load);
    checkPhase(c,s,r,prior,manifest);
    eq(s.workdaySha256,a.reference.closedSha256);
    eq([s.closedAuditSha256,s.initialColdSha256],[sha(load('typed/'+c.key+'-custody.json')),sha(load(c.key+'-service/cold-recovery.json'))]);
    if(ph==='view'){
      eq(s.settled.planSha256,v.planPin);
      settled(c,s,v.plan,read('view','raw/settled.png'));
    }else{
      for(const f of ph==='save'?['settings.png','confirmation.png']:['reopen.png'])
        eq(png(read(ph,'raw/'+f),s.screenshots[f]),{width:1216,height:697});
      if(ph==='save')save=s;else cold=s;
    }
    prior=s;audit=a;
  }
  checkSettingsContext(save,cold);
  return {saveReport:pin('save','raw/report.json'),coldReport:pin('cold','raw/report.json'),
    saveAudit:pin('save','audit.json'),coldAudit:pin('cold','audit.json'),
    confirmation:pin('save','raw/confirmation.png'),reopen:pin('cold','raw/reopen.png'),contextIndex:contexts[label]};
}
export async function inspectSunglassSeedSorting({entry,prefab,sites,artifacts:a,readArtifact}){
  eq([entry.canonicalId,entry.sourceVersion,entry.role,entry.turns,entry.classes],[candidate,sourceVersion,'seed-sorter',0,['town']]);
  eq(entry.source,{path:'src/building-pool/builder-b-hearths/session28-services.mjs',blob:'81c6d1a0c4e62de459b1e48832a5a305d6a127d9'});
  eq(entry.prefabDependenciesSha256,'80913529d6700001ada9333cdb8c5ed3e64d1dfa6382f4fae4e300f92fed7f1c');
  eq(Object.keys(a).sort(),['direct','independent','original','role','sites','transcription']);
  const pins=new Set(),files=new Map();
  const read=async pin=>{
    assert.match(pin,/^[0-9a-f]{64}$/);
    const bytes=await readArtifact(pin);assert(bytes!=null,'Omitted original or correction '+pin);
    const raw=Buffer.from(bytes);eq(sha(raw),pin,'Evidence hash mismatch');pins.add(pin);return raw;
  };
  eq([a.original,a.transcription,a.sites.length,sites.length],[original,goPin,2,2]);
  const proof=JSON.parse(await read(original));
  eq([proof.head,proof.rejectedCases,proof.witnessPins,Object.keys(proof.pinmap).length],[head,180,106,106]);
  const load=name=>{assert(files.has(name),'Unbound '+name);return files.get(name)};
  const collect=async map=>{
    for(const [name,pin] of Object.entries(map)){
      assert(!files.has(name),'Shadowed original evidence');files.set(name,await read(pin));
    }
  };
  await collect(proof.pinmap);
  const visual=[],functional=[],paired=[];
  for(const [i,label] of ['A2','B'].entries()){
    const key='sunglass-'+label,p=proof.pinmap;
    const ctx=JSON.parse(await read(contexts[label]));
    eq([ctx.schema,ctx.leg,ctx.original,Object.keys(ctx.members).length],['mythwrought.sunglass.save-context-bindings.v1',label,original,19]);
    await collect(ctx.members);
    const c=checkNative(readSite(key,load));
    const {r,manifest,roomImages,v}=originalSite(c,load,proof.sites[i]);
    eq([entry.placement,sites[i].scope.site,sites[i].scope.seed],[JSON.parse(load(key+'/contract.json')),r.scope.site,r.scope.seed]);
    const corrective=correction(load,ctx,c,r,manifest,v);
    const row={label,site:r.scope.site,report:p[key+'-service/report.json'],pair:p[key+'/pair.json'],native:p[key+'/native.json'],
      manifest:p[key+'-service/private-manifest.json'],visual:p[key+'-visual/visual-only.json'],retained:p[key+'-visual/retained.json'],
      plan:p[key+'-visual/bound-plan.json'],recovery:p[key+'-recovery/report.json'],corrective};
    eq(a.sites[i],row);paired.push(row);
    eq(a.role,p[key+'/role.json']);eq(sites[i].subject,prefab.subject);
    for(const [k,pin]of Object.entries({bearing:row.pair,road:row.pair,gameplay:row.report,settingsSave:row.report,offlineRecovery:corrective.coldReport}))
      eq(sites[i].evidence[k].artifactSha256,pin,k);
    const image=(target,file,sha256)=>target.push({site:label,file,sha256,accepted:true});
    for(const t of v.v.captured)image(visual,t.imageName,t.imageSha256);
    image(visual,'settled.png',ctx.members[label+'-view/raw/settled.png']);
    for(const file of ['counter.png','confirmed.png'])image(functional,file,p[key+'-service/'+file]);
    for(const file of roomImages)image(functional,file,p[key+'-recovery/'+file]);
    for(const file of ['confirmation','reopen'])image(functional,file+'.png',corrective[file]);
  }
  const all=[...visual,...functional].map(r=>r.sha256);
  assert(all.length===24&&new Set(all).size===24&&all.every(pin=>pins.has(pin)&&pin!==opaque),'Duplicate or opaque Settings');
  const b=paired[1];
  for(const [k,pin]of Object.entries({structure:b.native,collision:b.native,entrance:b.native,foundationContract:b.native,
    renderBudget:b.visual,visual:a.direct,authoredRole:a.role}))eq(prefab.evidence[k].artifactSha256,pin,k);
  return {pins:[...pins],visual,functional,paired};
}

export async function verifyReviewedSunglassSeedSorting(ports){
  const checked=await inspectSunglassSeedSorting(ports),{artifacts:a,readArtifact}=ports;
  const review=async kind=>{
    const raw=Buffer.from(await readArtifact(a[kind]));eq(sha(raw),a[kind]);
    const r=JSON.parse(raw);
    assert(r.draft===false&&r.approved===true,'Sunglass requires independent Root review and direct acceptance');
    assert(typeof r.reviewer==='string'&&r.reviewer.trim()&&Number.isFinite(Date.parse(r.reviewedUtc)));
    eq(r,{schema:'mythwrought.root-sunglass-seed-sorting-'+kind+'.v1',candidate,sourceVersion,transcriptionSha256:goPin,
      originalSha256:original,draft:false,approved:true,reviewer:r.reviewer,reviewedUtc:r.reviewedUtc,
      ...(kind==='independent'?{sites:checked.paired}:{independentReviewSha256:a.independent,visual:checked.visual,functional:checked.functional})});
    return a[kind];
  };
  return [...checked.pins,await review('independent'),await review('direct')];
}
