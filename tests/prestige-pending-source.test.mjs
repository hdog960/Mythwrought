import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {buildHearthsDoorSuccessor} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openPendingPrestigeSources,occupiedOriginalType} from '../tools/civilization/pending-prestige-source.mjs';
import {preparePendingSources,runQualificationFlow} from '../tools/civilization/prestige-qualification-flow.mjs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const assets=new URL('../assets/civilization/',import.meta.url);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const builder=process.env.BUILDER;
const highfetter='r1:stable:mountain:large:001', celandine='r1:lighthouse:temperate:small:003';
const archive='docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz';

test('pending temple side lanes stay bound to the exact source, never a site or placement',{skip:!builder},async()=>{
  const id='r2:temple:temperate:large:01', compiled='r2:temple:enchanted-forest:large:01';
  const batch=await preparePendingSources({root,builder,ids:[id,compiled]});
  const [hearth,bloom]=batch.records;
  assert.equal(batch.newlyAdmitted,0);
  assert.equal(batch.grantsPlacementAuthority,false);
  for(const [r,building,version,x,reason] of [
    [hearth,id,'c132dfb856d431a6bb33775850944ae1308857b9a8d7c0ff3361ad060175c255',11,'requires-different-entrance-receiver'],
    [bloom,compiled,'0e23a501de9e9aec5e102c2e420b9be1dc08b49758b121f042c9703d5989bd6e',12,'requires-separate-payload-version']
  ]){
    assert.deepEqual([r.state,r.reason,r.grantsPlacementAuthority,r.admitted],['refused',reason,false,false]);
    assert(!('candidate' in r || 'proofRefs' in r));
    const a=r.entranceClearance;
    assert.ok(a,'Expected exact recorded temple lanes');
    assert.deepEqual([a.building,a.version,a.scope,a.site,a.turns,a.threshold,a.lanes],
      [building,version,'source',null,0,[x,2,0],[x-.5,x+1.5]]);
  }
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const sources=await openPendingPrestigeSources(builder,production);
  const {report}=await sources.inspect(id);
  assert(!('entranceClearance' in report));
  assert.deepEqual(await sources.entranceClearance(report),hearth.entranceClearance);
  for(const change of [{sourceVersion:bloom.entranceClearance.version},{site:'other'},{turns:1}])
    assert.equal(await sources.entranceClearance({...report,...change}),undefined);
});

test('pending originals come from frozen geometry, never a candidate label or admission',{skip:!builder},async()=>{
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const sources=await openPendingPrestigeSources(builder,production);
  const town={classification:'town',biome:'mountain'};
  const {report,forScreen,mounted}=await sources.inspect(highfetter);
  assert.equal(report.state,'pending-source-derived',report.reason);
  const view=forScreen(report.candidate,town);
  assert.equal(sha(JSON.stringify(view.get(highfetter))),'34281bf3bb79bd8f92e96f1d6ff22b18cbebf063a6f93e1762809c0fc102a2fa');
  assert.deepEqual([report.contacts,report.turns,report.ordinaryClasses],[1016,2,[]]);
  assert.equal(mounted.doors.length,11);
  assert.equal(sha(JSON.stringify(mounted.doors)),'90eb07dd8c4591928c742519c7eac6d9d16e356a7f5e96f07d25bb1806f30c6e');
  assert.equal(occupiedOriginalType([{canonicalId:'r1:stable:mountain:small:003'}],highfetter),'r1:stable:mountain:small:003');
  assert.throws(()=>forScreen({...report.candidate,contractSha256:'0'.repeat(64)},town),/stale/);
  assert.throws(()=>forScreen({...report.candidate,sourceVersion:'0'.repeat(64)},town),/stale/);
  assert.throws(()=>forScreen(report.candidate,{...town,classification:'village'}),/incompatible/);
  assert.equal(view.planPlacement(highfetter,{version:report.sourceVersion,settlement:'town',turns:0}),null);
  assert.equal(await view.loadBlueprint(highfetter,{settlement:'city',version:report.sourceVersion}),null);
  const blueprint=await view.loadBlueprint(highfetter,{settlement:'town',version:report.sourceVersion});
  assert.equal(sha(JSON.stringify(blueprint)),report.sourceVersion);
  assert.equal(production.catalog.get(highfetter).placement,null);
  assert((await sources.inspect('r1:greenhouse:desert:medium:001')).report.state==='refused');
});

test('admitted Celandine uses stock only and preserves the exact Village door pair',{skip:!builder},async()=>{
  const bytes=await readFile(new URL('../'+archive,import.meta.url));
  assert.equal(sha(bytes),'e73203ab1154ec39772c42490eafb046818fb95495fa89e2ca823d306b01f4d2');
  const {placement,paving}=JSON.parse(gunzipSync(bytes));
  const road={archive,archiveSha256:sha(bytes),expectedPlacementSha256:sha(placement),expectedPavingSha256:sha(paving),
    site:{id:'civ:surface-v1:-1777979795:-2:0',classification:'village',biome:'temperate',center:[-1146,10,401],
      seed:-1777979795,generator:'mythwrought-world-ascension-v120'},near:[-1190,516],
    bounds:{maxSockets:1,maxPoses:1,maxResolved:1,maxColumns:2048}};
  const candidate={canonicalId:celandine,source:'frozen-builder-pending',
    sourceVersion:'6214b023dae640b7d180c1300e66307cad8ff65eb4db0c380792745d60938d99',
    contractSha256:'020f2b1a1a19b259eab7301b6368f1f04781f50a6d320ea6c941cec41066564c'};
  const work={schema:'mythwrought.prestige-qualification-flow.v1',builder,road,candidates:[candidate],pack5SourcePrecheck:true};
  const result=await runQualificationFlow({root,work,validateOnly:true});
  const [r]=result.records;
  assert.equal(r.pendingSource,undefined);
  assert.deepEqual(r.site,{state:'refused',reason:'retained-or-admitted-source-must-use-stock'});
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const blueprint=await production.catalog.loadBlueprint(celandine,{settlement:'village',version:candidate.sourceVersion});
  assert.equal(sha(JSON.stringify(blueprint)),candidate.sourceVersion);
  assert.equal(await production.catalog.loadBlueprint(celandine,{settlement:'town',version:candidate.sourceVersion}),null);
  const mounted=production.buildHearthsDoorSuccessor(blueprint);
  assert.deepEqual(mounted.staticPlacements,blueprint.placements);
  assert.equal(mounted.doors.length,1);
  assert.equal(sha(JSON.stringify(mounted.doors)),'3de8dd3f1f099e971732103c4322aa4f158cb687b4086cefb39ab3bc0305376d');
  assert.equal(result.grantsPlacementAuthority,false);
  assert.equal(result.newlyAdmitted,0);
});

test('Copperdate 013 replays only its 835 native fixture variants without admission',{skip:!builder},async()=>{
  const id='r1:house:desert:small:013';
  const version='b96cc816b3f8f9d2ebca4ca86c8bdac24373e9a9ff6f463645a56d02dec3e643';
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const before=structuredClone(production.catalog.get(id));
  const sources=await openPendingPrestigeSources(builder,production);
  const {report,mounted,forScreen}=await sources.inspect(id);
  assert.equal(report.state,'pending-source-derived',report.reason);
  assert.equal(report.sourceVersion,version);
  assert.equal(report.contractSha256,'f4ed48c5eeaa6089d7a79c260bc30628bc5e494e4d1ee512992b9976857eb5e2');
  assert.deepEqual([report.pack5.state,report.pack5.checked,report.pack5.issueCount],['verified',837,0]);
  assert.equal(sha(JSON.stringify(mounted.original)),version);

  // Independent expansion of the 1459 native-batch fixtureOverrides in successor order.
  const raw=buildHearthsDoorSuccessor(mounted.original);
  assert.deepEqual(mounted.doors,raw.doors);
  assert.equal(mounted.doors.length,7);
  const expected=structuredClone(raw.staticPlacements);
  for(const [lo,hi] of [[1119,1945],[1963,1969]])for(let index=lo;index<=hi;index++){
    const cell=expected[index];
    assert.equal(cell.asset,'pack5:080');
    assert.equal(cell.variant,undefined);
    cell.variant='hearth-running-bond';
  }
  const shelf=expected[1974];
  assert.deepEqual([shelf.asset,shelf.at,shelf.variant],['pack5:084',[20,1,15],undefined]);
  shelf.variant='scholar-oak-stack';
  assert.deepEqual(mounted.staticPlacements,expected);
  assert.deepEqual([report.admitted,report.grantsPlacementAuthority,report.pack5.grantsPlacementAuthority],[false,false,false]);
  assert.deepEqual(production.catalog.get(id),before);
  assert.equal(before.placement,null);
  const request={classification:'village',biome:'desert'};
  assert.throws(()=>forScreen({...report.candidate,sourceVersion:'0'.repeat(64)},request),/stale/);
  assert.throws(()=>forScreen({...report.candidate,contractSha256:'0'.repeat(64)},request),/stale/);
});

test('Hoarcurve derives only its verified open recess from the frozen source',{skip:!builder},async()=>{
  const id='r1:stable:snow:small:002';
  const bytes=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-hoarcurve-snow-02-v1234-native-alignment.json.gz',import.meta.url));
  assert.equal(sha(bytes),'44307c55f92c359b2c1ffbf8295b007e41a4105196404c44b1c0872a5105b9c7');
  const prior=JSON.parse(gunzipSync(bytes)).results.find(r=>r.canonicalId===id);
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const {report,forScreen,mounted}=await (await openPendingPrestigeSources(builder,production)).inspect(id);
  assert.equal(report.state,'pending-source-derived',report.reason);
  assert.equal(report.basis,'open-recess-intrinsic');
  assert.equal(report.sourceVersion,prior.sourceVersion);
  assert.equal(report.contractSha256,sha(JSON.stringify(prior.placement)));
  const village={classification:'village',biome:'snow'};
  const view=forScreen(report.candidate,village);
  assert.deepEqual(view.get(id).placement,prior.placement);
  assert.throws(()=>forScreen({...report.candidate,sourceVersion:'0'.repeat(64)},village),/stale/);
  assert.equal(view.planPlacement(id,{version:prior.sourceVersion,settlement:'village',turns:1}),null);
  assert.throws(()=>forScreen({...report.candidate,contractSha256:'0'.repeat(64)},village),/stale/);
  assert.deepEqual([report.grantsPlacementAuthority,report.admitted,production.catalog.get(id).placement],[false,false,null]);

  const {isOpenRecess}=await import('../tools/civilization/open-hearth-recess.mjs');
  const b=mounted.original;
  assert.equal(isOpenRecess(b),true);
  assert.equal(isOpenRecess({...b,placements:[...b.placements,{at:[19,2,1]}]}),false);
  assert.equal(isOpenRecess({...b,placements:b.placements.filter(p=>p.at.join()!=='19,0,2')}),false);
  assert.equal(isOpenRecess({...b,portals:b.portals.map(p=>({...p,passable:false}))}),false);
});
