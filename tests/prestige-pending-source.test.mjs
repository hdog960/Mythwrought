import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openPendingPrestigeSources,occupiedOriginalType} from '../tools/civilization/pending-prestige-source.mjs';
import {runQualificationFlow} from '../tools/civilization/prestige-qualification-flow.mjs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const assets=new URL('../assets/civilization/',import.meta.url);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const builder=process.env.BUILDER;
const highfetter='r1:stable:mountain:large:001', celandine='r1:lighthouse:temperate:small:003';
const archive='docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz';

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

test('Celandine reaches normal intake on a pinned full predecessor without terrain or admission',{skip:!builder},async()=>{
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
  assert.equal(r.pendingSource.state,'pending-source-derived',r.pendingSource.reason);
  assert.deepEqual([r.pendingSource.contacts,r.pendingSource.doorCount,r.pendingSource.ordinaryClasses],[405,1,['village']]);
  assert.equal(r.pendingSource.doorSha256,'3de8dd3f1f099e971732103c4322aa4f158cb687b4086cefb39ab3bc0305376d');
  assert.equal(r.pack5Source.state,'verified');
  assert.equal(r.intake.state,'needs-prefab-receipt');
  assert.equal(r.site.reason,'ordinary-plot-count-exhausted');
  assert.equal(result.grantsPlacementAuthority,false);
  assert.equal(result.newlyAdmitted,0);
});
