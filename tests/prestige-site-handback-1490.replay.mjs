import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,cpSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import * as prepublish from '../tools/civilization/prepublish-prestige.mjs';
import {writeQualifiedOriginalServiceProduction as write} from '../tools/civilization/write-original-service-production.mjs';
import {openProductionQualificationReceipt} from '../tools/civilization/production-qualification-receipts.mjs';

const raw=x=>Buffer.from(JSON.stringify(x)), sha=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>sha(raw(x));
const old='40db90a628e198641df56c2b3d9d2d1e4f93f3b1', release='f48195d5ae55bf0154bced400adcbb7877c0a2ea';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const git=(rev,file)=>execFileSync('git',['show',rev+':'+file],{maxBuffer:8*1024**2});
const seal=rev=>sha(git(rev,'nonblock-stage-assets.json'));
const owner=JSON.parse(git(head,'docs/developer-checkpoints/active-development.json')).active;
const area='assets/civilization/ordinary-desert-production/';
const packet=JSON.parse(gunzipSync(git(head,area+'production-approvals.json.gz')));
const approvals=hash(packet);
const assignment='be17ed18ccbcec022bf52a9694fde30c36dac6babad4032499acfa19e458cdbe';
const before='110bf8cdac4b118a2a842aef81f8f6bda10c10522e098721763b9d8097754c09';
const scope={site:'civ:surface-v1:1518278573:-3:4',seed:1518278573,generator:'mythwrought-world-ascension-v120',
  classification:'village',biome:'temperate',origin:[-1937,11,3449],turns:0,placementSha256:assignment,
  pavingSha256:sha('test paving'),prestigePlanSha256:sha('test plan'),baselineSha256:before,prestigeBeforeSha256:before,
  placementAuthority:'prestige',servicePath:'ordinary',runtimeDependenciesSha256:seal(old)};
const other={...scope,seed:1417612859,site:'civ:surface-v1:1417612859:-4:-1',origin:[-2599,8,-430],
  placementSha256:sha('second placement'),pavingSha256:sha('second paving'),prestigePlanSha256:sha('second plan'),
  baselineSha256:sha('other'),prestigeBeforeSha256:sha('other'),runtimeDependenciesSha256:seal(head)};

// Synthetic typed controls only. The deliberately non-Alpha source must always
// reach an unchanged downstream refusal if all handback checks succeeded.
async function controls(first=scope) {
  const entry={canonicalId:'control-only',sourceVersion:sha('control'),role:'passive-public-access',
    placement:{synthetic:true},classes:['village'],biome:'temperate',prefabDependenciesSha256:sha('test dependencies')};
  const {canonicalId,sourceVersion,role,prefabDependenciesSha256}=entry;
  const subject={canonicalId,sourceVersion,role,prefabDependenciesSha256,placementContractSha256:hash(entry.placement)};
  const open=async (kind,checks,scope)=>{
    const artifact=raw({kind,scope,checks}), h=sha(artifact);
    const evidence=Object.fromEntries(checks.map(assertion=>[assertion,{artifactSha256:h,assertion}]));
    const bytes=raw({schema:'mythwrought.production-qualification-receipt.v1',kind,subject,scope,evidence});
    return openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),readArtifact:()=>artifact,
      verifyAssertion:({check,bytes})=>JSON.parse(bytes).checks.includes(check)});
  };
  const prefab=await open('prefab',['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole']);
  const sites=await Promise.all([first,other].map(s=>open('site',['bearing','road','gameplay','settingsSave','offlineRecovery'],s)));
  const review={entry,prefab,sites,expectedScopes:sites.map(s=>s.scope)};
  const siteReviews=new Map();
  const t={review,siteReviews,check:()=>prepublish.assessPrestigeHandback({sites,prefab,approvals,siteReviews,verifySite:t.verifySite}),
    write:()=>write({packet,expectedApprovalSha256:approvals,reviewedEntries:[review],siteReviews,verifySite:t.verifySite})};
  return t;
}

function proof(t,change=()=>{},real=false,target=head,blob=git) {
  const files=new Map();
  function put(b) { files.set(sha(b),b);return sha(b); }
  const reportPins=['3edf641ffbded0cc39d0c358c2a40b8f452bb56eb401ee1114b7441ecf79fc81',
    'c8cf0a9a1f286e3defc24bd47d77d40f4ffe032a1e86349438f793c2bfe6bb18'];
  const occupancyPins=['a211c0eb6d34c747ef1655cb14f52ed85179b5f686d98f7ebe464415b6f52209',
    'fcf1c978672e7c7eb47a01f98ede62d8bb2cc251ffd3d6af460803333e156ccd'];
  const sides=[old,target].map((commit,i)=>{
    const catalog=JSON.parse(gunzipSync(blob(commit,area+'production-approvals.json.gz')));
    const build={commit,seal:sha(blob(commit,'nonblock-stage-assets.json')),approvals:hash(catalog)};
    if(real){
      assert(process.env.MEADOWACRE,'MEADOWACRE must name the original unpacked generation archive');
      const member=name=>readFileSync(join(process.env.MEADOWACRE,i?'1490':'1488',name));
      const report=put(member('report.json')),occupancy=put(member('occupancy.json'));
      assert.equal(report,reportPins[i]);assert.equal(occupancy,occupancyPins[i]);
      return {...build,report,occupancy};
    }
    const id='control-house', plots=[{canonicalId:id,sourceVersion:sha(id),origin:[1,2,3],turns:0}];
    const services={ok:true,beds:8,minimumResidents:8,missing:[]};
    const travel={streets:[[[1,2,3],[2,2,3]]],approaches:[{canonicalId:id,sourceVersion:sha(id),positions:[[1,2,3]]}]};
    const site={id:scope.site,classification:scope.classification,biome:scope.biome};
    const ready={name:'Control',center:[1,2,3],plots,roadLengths:[2],roadCells:2,coldServices:services,
      placementSha256:sha('placement'),pavingSha256:sha('paving'),stagePairSha256:sha('stages')};
    const report=put(raw({qualifiedVersions:catalog.admissions.length,scope:{site:scope.site,seed:scope.seed,generator:scope.generator},
      sourceSha256:assignment,unchangedSource:true,state:'ready',ready,
      catalog:{index:catalog.indexSha256,approvals:build.approvals,qualified:catalog.admissions.length},
      rows:[{seed:scope.seed,generator:scope.generator,site,plots:plots.map(p=>({...p,ok:true})),travel,verifiedServices:services,state:'native-draft',
        placementSha256:ready.placementSha256,pavingSha256:ready.pavingSha256}]}));
    const occupancy=put(raw({sourceReport:report,sourceUnchanged:true,state:'draft-capacity-only',services,
      homes:Array.from({length:8},(_,n)=>({id:String(n),bed:[1,2,n],route:[[1,2,n]]})),
      jobs:[{id,occupation:'test',route:[[1,2,3]]}],lodging:[],shelter:[id],entrances:[{id,bothWays:true,course:[[1,2,3]]}],
      streetsSha256:hash(travel.streets),approachesSha256:hash(travel.approaches),paversSha256:sha('pavers'),
      stagePlotsSha256:hash(plots),generatedBanks:['base'],pack3Count:0}));
    return {...build,report,occupancy};
  });
  const site=t.review.sites[0];
  const body={schema:'prestige-owner-site-review-v1',owner,site:site.sha256,prefab:t.review.prefab.sha256,
    from:sides[0],to:sides[1]};
  const observe=({build})=>({commit:build.commit,seal:build.seal,approvals:build.approvals,owner,
    site:site.sha256,prefab:t.review.prefab.sha256,baseline:site.scope.baselineSha256,report:build.report,capacity:build.occupancy,
    choices:sha('test choices'),mounted:sha('test mounted'),terrain:sha('test terrain'),ownership:sha('test owners'),
    swaps:sha('test swaps'),occupancy:sha('test occupants'),jobs:sha('test jobs')});
  // Real Meadowacre reports do not contain live occupancy. Never fill in that gap.
  const input={readArtifact:h=>files.get(h)};
  t.verifySite=real?undefined:observe;
  if(!real)for(const build of sides)build.observation=put(raw(observe({build})));
  change({body,files,input,put,ownerPort:t});
  input.bytes=raw(body);input.expectedSha256=sha(input.bytes);
  t.siteReviews.set(site.sha256,input);
  return input;
}

async function held(t,reason){
  const result=t.check();
  assert.deepEqual(result.map(s=>s.state),['hold','current']);
  assert.match(result[0].reason,reason); assert(result[0].recheck.length);
  assert.deepEqual(result[1].recheck,[]);
  await assert.rejects(t.write(),err=>err.code==='PRESTIGE_SITE_HOLD'&&
    err.decisions[0].reason===result[0].reason&&err.decisions[1].state==='current');
  assert.equal(hash(packet),approvals);
}
const lower=/outside the exact web Alpha scope/;
test('same seal keeps stock writer and needs no sidecar',async()=>{
  assert.equal(seal(head),seal(release),'1490 tool deployment must preserve the exact installed manifest');
  const t=await controls({...scope,runtimeDependenciesSha256:seal(release)});
  await assert.rejects(t.write(),lower);
  assert.deepEqual(t.check().map(d=>d.state),['current','current']);
});
test('control only • independent equal readbacks preserve both original site pins and downstream Alpha refusal',async()=>{
  const t=await controls();proof(t);
  const initial=hash(t.review);
  assert.deepEqual(t.check().map(d=>d.state),['verified-unchanged','current']);
  await assert.rejects(t.write(),lower);
  assert.equal(hash(t.review),initial);
  assert.deepEqual(t.review.sites.map(s=>s.scope.runtimeDependenciesSha256),[seal(old),seal(head)]);
});
test('actual Meadowacre 1488/1490 raw generation drift holds that site alone',async()=>{
  const t=await controls();proof(t,undefined,true);await held(t,/native-drift/);
  const d=t.check()[0];
  for(const k of ['plots','roads','homes']) assert(d.differences.includes(k));
  assert.deepEqual(d.recheck,['bearing','road','gameplay','settingsSave','offlineRecovery']);
  assert.deepEqual([d.from,d.to,d.seal,d.targetSeal],[old,head,seal(old),seal(head)]);
  assert(!d.differences.includes('jobs'));
  console.log('Meadowacre native drift with synthetic intake control',JSON.stringify(d));
});
test('missing comparison cannot enter direct qualified writer',async()=>{
  const t=await controls();await assert.rejects(t.write(),{code:'PRESTIGE_SITE_HOLD'});
  await held(t,/missing-owner/);
});
for (const [label,change,expected] of [
  ['missing old report',({body,files})=>files.delete(body.from.report),/report/],
  ['changed evidence bytes',({body,files})=>files.set(body.to.occupancy,raw({})),/occupancy/],
  ['missing new observation',({body,files})=>files.delete(body.to.observation),/observation/],
  ['foreign prefab',({body})=>body.prefab=sha('other'),/receipt/],
  ['foreign receipt',({body})=>body.site=sha('other'),/receipt/],
  ['other owner',({body})=>body.owner={...owner,session:'foreign'},/owner/],
  ['further HEAD advance',({body})=>body.to.commit='ff3e823b1ab277c26dc3706c048f124ff2eea943',/HEAD/],
  ['wrong original seal',({body})=>body.from.seal=seal(head),/seal/],
  ['no independent reviewer',({ownerPort:input})=>delete input.verifySite,/independent/],
  ['boolean cannot prove review',({ownerPort:input})=>input.verifySite=()=>true,/independent/],
  ['unknown terrain evidence',({ownerPort:input})=>{const verify=input.verifySite;input.verifySite=x=>({...verify(x),terrain:null})},/terrain/],
  ['unverified occupancy claim',({ownerPort:input})=>{const verify=input.verifySite;input.verifySite=x=>({...verify(x),occupancy:sha(x.build.commit)})},/occupancy/],
]) test('control only • '+label,async()=>{const t=await controls();proof(t,change);await held(t,expected)});
test('changed independent owner pin refused',async()=>{
  const t=await controls(), p=proof(t);p.expectedSha256=sha('wrong pin');await held(t,/owner pin/);
});
test('unopened object cannot use the qualified writer',async()=>{
  const t=await controls();proof(t);t.review.sites[0]=structuredClone(t.review.sites[0]);
  await assert.rejects(t.write(),/Site evidence differs/);
});

test('control only • verified occupancy drift keeps bearing and road, holds the three linked installed checks',async()=>{
  const t=await controls();
  proof(t,({ownerPort:input,body,put})=>{
    const verify=input.verifySite;
    input.verifySite=x=>x.build.commit===head?{...verify(x),occupancy:sha('changed resident')}:verify(x);
    body.to.observation=put(raw(input.verifySite({build:body.to})));
  });
  await held(t,/site-drift/);
  const [d]=t.check();
  assert.deepEqual(d.differences,['occupancy']);
  assert.deepEqual(d.recheck,['gameplay','settingsSave','offlineRecovery']);
});
test('control only • a changed approval after independent verification is still refused',async()=>{
  const t=await controls(),original=structuredClone(packet);
  proof(t,({ownerPort:input})=>{
    const verify=input.verifySite;
    input.verifySite=x=>{packet.admissions[0].canonicalId='altered';return verify(x)};
  });
  try {await assert.rejects(t.write(),/baseline changed/)}
  finally {packet.admissions=original.admissions}
});

// Exercise a real detached HEAD move without mutating the test checkout or any shared ref.
const rollout=['tests/prestige-site-handback-1490.replay.mjs','tools/civilization/prepublish-prestige.md',
  'tools/civilization/prepublish-prestige.mjs','tools/civilization/prestige-site-handback.mjs',
  'tools/civilization/write-original-service-production.mjs'];
const runtime='src/civilization/settlement-catalog-offer.mjs';
async function scratch(ctx,ref=head) {
  const dir=mkdtempSync(join(tmpdir(),'owner-ref-'));
  ctx.after(()=>rmSync(dir,{recursive:true,force:true}));
  // Override inherited CRLF conversion for this disposable checkout only, including later checkouts.
  const run=(...args)=>execFileSync('git',['-c','core.autocrlf=false','-c','core.eol=lf',...args],
    {cwd:dir,stdio:'pipe',maxBuffer:8*1024**2});
  run('clone','--quiet','--shared','--no-checkout',process.cwd(),'.');
  run('sparse-checkout','set','--no-cone','/nonblock-stage-assets.json','/docs/developer-checkpoints/active-development.json',
    ...[...rollout,runtime].map(p=>'/'+p));
  run('checkout','--quiet','--detach',ref);
  const working=readFileSync(join(dir,'nonblock-stage-assets.json'));
  assert(working.equals(run('cat-file','blob','HEAD:nonblock-stage-assets.json')),'scratch checkout changed manifest bytes');
  const file='tools/civilization/prestige-site-handback.mjs';
  cpSync(file,join(dir,file));
  return {dir,run,api:await import(pathToFileURL(join(dir,file)))};
}
test('control only • real detached HEAD moves after review and before output',async ctx=>{
  const t=await controls();proof(t);
  const {run,api}=await scratch(ctx);
  const {sites,prefab}=t.review;
  const {guard}=api.requirePrestigeHandback({sites,prefab,approvals,siteReviews:t.siteReviews,verifySite:t.verifySite});
  guard();
  run('checkout','--quiet','--detach',old);
  assert.equal(run('rev-parse','HEAD').toString().trim(),old);
  assert.throws(guard,e=>e.code==='PRESTIGE_SITE_HOLD'&&e.decisions.every(x=>x.state==='hold'&&x.reason==='HEAD advanced'));
  console.log('Scratch manifest verified',seal(head),'guard passed before checkout, then refused HEAD advanced');
});
test('control only • a stale local manifest cannot convert an old site to current',async ctx=>{
  const t=await controls(),{dir,api}=await scratch(ctx);
  writeFileSync(join(dir,'nonblock-stage-assets.json'),git(old,'nonblock-stage-assets.json'));
  const {sites,prefab}=t.review;
  assert.throws(()=>api.requirePrestigeHandback({sites,prefab,approvals}),
    e=>e.code==='PRESTIGE_SITE_HOLD'&&e.decisions.every(x=>x.state==='hold'&&/seal/.test(x.reason)));
});

test('prepublish refuses an unchanged historical index at its original stale approval gate',async()=>{
  const indexFile='docs/developer-checkpoints/evidence/2026-12-20/summerfold-catalog/index.json';
  const indexPin='7a79547e5993be7d945c4385cad253976858b2781626e48c3ed720184ffe52a0';
  await assert.rejects(prepublish.prepare({indexFile,indexPin,
    siteReviews:{get(){assert.fail('must not consult a review before stock validation')}}}),/changed approval baseline/);
});
test('control only • a missing terrain readback identifies just that dependency on the affected build',async()=>{
  const t=await controls();
  proof(t,({ownerPort})=>{
    const verify=ownerPort.verifySite;
    ownerPort.verifySite=x=>x.build.commit===head?{...verify(x),terrain:null}:verify(x);
  });
  await held(t,/terrain/);
  assert.deepEqual(t.check()[0].recheck,['to.observation.terrain']);
});
test('control only • the qualified writer refuses a candidate-supplied reviewer',async()=>{
  const t=await controls(),input=proof(t);
  input.verifySite=t.verifySite;
  t.review.verifySite=t.verifySite;
  delete t.verifySite;
  await held(t,/independent site verifier missing/);
});

test('control only • committed 1490 handback preserves the seal and refuses extra runtime changes',async ctx=>{
  const {dir,run,api}=await scratch(ctx,release);
  const blob=(rev,path)=>run('cat-file','blob',rev+':'+path);
  const commit=(...paths)=>{
    run('add','--',...paths);
    run('-c','user.name=Detached control','-c','user.email=test@example.invalid','-c','commit.gpgSign=false',
      'commit','--quiet','-m','Disposable handback regression');
    return run('rev-parse','HEAD').toString().trim();
  };
  for(const path of rollout)cpSync(path,join(dir,path));
  const shipped=commit(...rollout);
  assert.deepEqual(run('diff','--name-only',release,shipped).toString().trim().split('\n'),rollout);
  assert.equal(sha(blob(shipped,'nonblock-stage-assets.json')),seal(release));
  const t=await controls();
  const inspect=()=>api.assessPrestigeHandback({...t.review,siteReviews:t.siteReviews,verifySite:t.verifySite,approvals});
  proof(t,undefined,false,shipped,blob);
  const decisions=inspect();
  assert.deepEqual(decisions.map(d=>[d.state,d.to]),[['verified-unchanged',shipped],['current',shipped]],JSON.stringify(decisions));
  console.log('Tools-only commit',shipped,'sealed at',seal(release),'mixed original decisions',decisions.map(d=>d.state));
  const writer=join(dir,rollout.at(-1)),original=readFileSync(writer);
  writeFileSync(writer,Buffer.concat([original,Buffer.from('\n')]));
  assert.throws(()=>api.requirePrestigeHandback({...t.review,siteReviews:t.siteReviews,verifySite:t.verifySite,approvals}),
    e=>e.code==='PRESTIGE_SITE_HOLD'&&e.decisions.every(d=>d.reason==='uncommitted handback tool '+rollout.at(-1)));
  writeFileSync(writer,original);
  proof(t,undefined,false,release,blob);
  assert.equal(inspect()[0].reason,'HEAD advanced','a review naming the runtime parent is stale');
  const file=join(dir,runtime);
  writeFileSync(file,Buffer.concat([readFileSync(file),Buffer.from('\n// Disposable negative.\n')]));
  const stale=commit(runtime);
  proof(t,undefined,false,stale,blob);
  assert.equal(sha(blob(stale,'nonblock-stage-assets.json')),seal(release));
  const staleDecisions=inspect();
  for(const d of staleDecisions){
    assert.equal(d.state,'hold','runtime bytes diverged under unchanged manifest');
    assert(d.reason.startsWith('unexpected changes after sealed build: ')&&d.reason.includes(runtime),d.reason);
  }
  const manifest='nonblock-stage-assets.json', changed=JSON.parse(blob(stale,manifest));
  assert(Object.hasOwn(changed.assets,'./'+runtime));
  changed.assets['./'+runtime]=sha(blob(stale,runtime));
  writeFileSync(join(dir,manifest),JSON.stringify(changed,null,2)+'\n');
  const resealed=commit(manifest);
  proof(t,undefined,false,resealed,blob);
  assert.notEqual(sha(blob(resealed,manifest)),seal(release));
  const after=inspect();
  assert.equal(after[0].reason,'shared runtime change');
  assert.equal(after[1].state,'hold');
  console.log('Runtime controls',runtime,'stale manifest',staleDecisions.map(d=>d.state),'changed seal',after[0].reason);
});
