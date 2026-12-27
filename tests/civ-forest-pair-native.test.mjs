// Archived controls and synthetic storage pressure only. No installed job or reservation.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {saveFingerprint} from '../src/persistence.mjs';
import {digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {decodeManual14ExpandedDocument} from '../src/builder-assets/manual14-expanded-documents.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {checkForestTarget,checkShopReservation,combineStages,forestRows,prepareShopNative,
  readShopMember} from '../tools/civilization/shop-cohort-native.mjs';

const evidence=(dir,name)=>{
  const path='docs/developer-checkpoints/evidence/'+dir+'/'+name,url=new URL('../'+path,import.meta.url);
  return existsSync(url)?readFileSync(url):execFileSync('git',['--no-lazy-fetch','show','HEAD:'+path],{maxBuffer:16e6});
};
const forge=name=>evidence('2026-12-27/pixel-forest-small3-forge-job-ready',name);
const shop=name=>evidence('2026-12-26/claude-five-butchers-batch3/mosscleaver-butcher-job-ready',name);
const source=shop('original-source.json'),bp=JSON.parse(source);
const foundations=bp.voxels.filter(v=>v.kind==='foundation').map(v=>[v.x,v.z]);
const contract={canonicalId:bp.id,sourceVersion:digest(source),dimensions:[bp.extents.x,bp.extents.y,bp.extents.z],
  foundations,entrances:bp.openings.filter(v=>v.type==='entrance').map(v=>({at:[v.x,v.y,v.z],facing:'north',road:true})),
  orientations:[0],surfaceKinds:['enchanted'],setbacks:1,maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4};
const members=[
  {nativeBytes:forge('native.json'),pairBytes:forge('pair.json'),contract:JSON.parse(forge('contract.json'))},
  {nativeBytes:shop('site-1/native-report.json'),pairBytes:shop('site-1/native-pair.json'),contract},
];
const [anvil,shopA]=members.map(readShopMember);

test('actual Forest singles verify independently, including retained steps, never as a shared site',()=>{
  assert.deepEqual(forestRows.map(r=>r.key),['blacksmith','mosscleaver']);
  assert.equal(JSON.parse(forge('report.json')).warm.serving.w.id,anvil.scope.site+':blacksmith');
  assert.equal(JSON.parse(shop('site-1/actual-job-report.json')).warm.workers[0].w.id,shopA.scope.site+':mosscleaver:butcher');
  assert.deepEqual([anvil,shopA].map(r=>[r.paved.road.length,r.geometry.road.length]),[[3,5],[2,5]]);
  assert.throws(()=>prepareShopNative(members),/Different site/);
  assert.throws(()=>prepareShopNative(members.slice().reverse()),/contract/);
  for (const [i,mutate] of [
    [0,n=>n.interiors.courses[0].movementTicks[1]=0], [0,n=>n.mountedEntrances[0].facing='north'],
    [1,n=>n.interiors.nativeWorkday.fixtures.pop()], [1,n=>n.institutionRoad.course[3][1]++],
  ]) {
    const n=JSON.parse(members[i].nativeBytes);
    mutate(n.results[0].accepted);
    assert.throws(()=>readShopMember({...members[i],nativeBytes:JSON.stringify(n)},i),assert.AssertionError);
  }
});

test('only the requested Forest source, order, site, origins, revision and turns are eligible',()=>{
  const scope={site:'civ:surface-v1:1165802:-2:-3',seed:1165802,generator:'mythwrought-world-ascension-v120'};
  const plots=forestRows.map(({canonicalId,sourceVersion},i)=>({canonicalId,sourceVersion,turns:0,
    origin:i?[-1094,7,-1855]:[-1240,10,-1899]}));
  checkForestTarget(scope,plots);
  for(const change of [{turns:1},{origin:[-1240,11,-1899]},{sourceVersion:'0'.repeat(64)},{canonicalId:forestRows[0].producerId}])
    assert.throws(()=>checkForestTarget(scope,[{...plots[0],...change},plots[1]]),/Forest originals/);
  assert.throws(()=>checkForestTarget({...scope,seed:1},plots),/Forest scope/);
  assert.throws(()=>checkForestTarget(scope,plots.slice().reverse()),/Forest originals/);
  const snapshotBytes=Buffer.from(JSON.stringify({schema:'mythwrought.local-claim-snapshot.v1',queueRevision:1159,claims:[],reservations:[],unknown:[]}));
  assert.throws(()=>checkShopReservation({geometry:[anvil.geometry,shopA.geometry]},
    {queueRevision:1159,owner:{snapshotBytes,reservationBytes:'{}',archiveBytes:'{}'},reservationSha256:digest('{}')}),/Pre-cohort/);
});

test('synthetic bank stress, all 2230 fenced rows plus 36 legacy rows survive, unchanged single roof',t=>{
  // Test storage codecs only. Preserve the two original locations and all original
  // road cells. The incompatible historical profiles preclude any admission.
  const {scope}=anvil,{seed}=scope,b=structuredClone(shopA);
  b.placed.before=structuredClone(anvil.placed.before);
  delete b.placed.before.constructionFence;
  for(const phase of ['placed','paved']){
    const p=b[phase],out=p.staged;
    if(phase==='paved')p.before=b.placed.staged;
    out.profile=anvil.placed.staged.profile;
    for(const bank of ['base','pack2','manual14','pack5']){
      const raw=JSON.stringify({...JSON.parse(out[bank][0]),seed}),checksum=saveFingerprint(raw);
      out[bank][0]=raw;
      if(bank!=='manual14'){
        out[bank][1]=JSON.stringify(bank==='pack2'?{version:1,seed,raw,checksum}:{version:1,seed,checksum,raw});
        if(bank!=='pack5')out[bank][2]=p.before[bank][0];
      }
    }
  }
  const plots=[anvil.plot,b.plot], merged=combineStages(scope,plots,[anvil,b]);
  const {stage}=openVillagePlacementStage(merged.paving,scope);
  const rows=bank=>decodeManual14ExpandedDocument(bank[0],scope).pages.flatMap(p=>p.changes.map(c=>c.row));
  const expected=[...rows(anvil.placed.staged.manual14),...JSON.parse(b.placed.staged.manual14[0]).entries];
  assert.equal(expected.length,2266);
  assert.deepEqual(rows(stage.staged.manual14).map(JSON.stringify).sort(),expected.map(JSON.stringify).sort());
  assert.deepEqual(stage.staged.pack3,anvil.placed.staged.pack3);
  assert.deepEqual(stage.road,[...anvil.paved.road,...b.paved.road]);
  assert.equal(stage.road.length,5);
  t.diagnostic(JSON.stringify({synthetic:true,installed:false,placement:merged.placement.length,paving:merged.paving.length,
    manual14:stage.staged.manual14[0].length,rows:expected.length,pavers:stage.road.length}));
  b.placed.staged.pack3[0]=anvil.placed.staged.pack3[0];
  assert.throws(()=>combineStages(scope,plots,[anvil,b]),assert.AssertionError);
});
