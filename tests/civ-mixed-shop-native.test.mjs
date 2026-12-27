import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {checkShopReservation,combineStages,combineShopManual,prepareShopNative,
  readShopMember,requireSeparateShopLots,shopRows} from '../tools/civilization/shop-cohort-native.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
import {decodeManual14ExpandedDocument} from '../src/builder-assets/manual14-expanded-documents.mjs';
import {openVillagePlacementStage,MAX_VILLAGE_PLACEMENT_STAGE_LENGTH} from '../src/civilization/placement-stage.mjs';

const basis='docs/developer-checkpoints/evidence/2026-12-26/';
function evidence(path) {
  const file=new URL('../'+basis+path,import.meta.url);
  return existsSync(file)?readFileSync(file):execFileSync('git',['--no-lazy-fetch','show','HEAD:'+basis+path],{maxBuffer:16e6});
}
const encode=x=>Buffer.from(JSON.stringify(x));
const frost='business-three-bakery-verified/frostmill/';
const thorn='claude-five-butchers-batch4/thornhook-butcher-job-ready/';
const source=evidence(thorn+'original-source.json'),bp=JSON.parse(source);
assert.equal(digest(source),shopRows[1].sourceVersion);
const foundations=bp.voxels.filter(p=>p.kind==='foundation').map(v=>[v.x,v.z]);
// Thornhook's historical input packet contains its source and contract hash.
// Rebuild the stock fixture coordinates, then check the registered hash directly.
const contract={canonicalId:bp.id,sourceVersion:digest(source),dimensions:[bp.extents.x,bp.extents.y,bp.extents.z],
  foundations,entrances:bp.openings.filter(p=>p.type==='entrance').map(v=>({at:[v.x,v.y,v.z],facing:'north',road:true})),
  orientations:[0],surfaceKinds:[bp.biome],setbacks:1,maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4};
assert.equal(digest(encode(contract)),shopRows[1].placementSha256);
const historical=[
  {nativeBytes:evidence(frost+'native-report.json'),pairBytes:evidence(frost+'pair.json'),contract:JSON.parse(evidence(frost+'contract.json'))},
  {nativeBytes:evidence(thorn+'site-1/native-report.json'),pairBytes:evidence(thorn+'site-1/native-pair.json'),contract},
];
const singles=historical.map(readShopMember);

test('both archived originals authenticate individually, their different A sites cannot form a joint B',()=>{
  assert.deepEqual(singles.map(x=>x.scope.site),['civ:surface-v1:24197:-10:-5','civ:surface-v1:2131249359:3:0']);
  assert.throws(()=>prepareShopNative(historical),/Different site/);
  assert.throws(()=>prepareShopNative([historical[0],historical[0]]),/contract/);
  assert.throws(()=>prepareShopNative([historical[1]]),/two independent sources/);
});

test('foreign class, route, version, fixture, street height, contract and oversized stage fail',()=>{
  const input=historical[0];
  for(const mutate of [
    n=>n.site.classification='town', n=>n.results[0].accepted.publicApproachCourse.winner.forward.ok=false,
    n=>n.results[0].sourceVersion='0'.repeat(64), n=>n.results[0].accepted.interiors.nativeWorkday.fixtures.pop(),
    n=>n.results[0].accepted.institutionRoad.course[1][1]++, n=>n.results[0].accepted.interiors.nativeWorkday.route[0][0]++,
  ]) {
    const n=JSON.parse(input.nativeBytes);mutate(n);
    assert.throws(()=>readShopMember({...input,nativeBytes:encode(n)},0),assert.AssertionError);
  }
  assert.throws(()=>readShopMember({...input,contract},0),/contract/);
  assert.throws(()=>readShopMember({...input,pairBytes:encode({placement:'x'.repeat(MAX_VILLAGE_PLACEMENT_STAGE_LENGTH+1)})},0),/cap/);
});

// Byte-budget exercise only. These are two different historical worlds. Adapt
// just the storage headers in memory. Do not create reports, live reservations,
// owner evidence, a shared job or any artifacts from this synthetic structure.
test('structural load only, preserving all 3217 rows in the stock fenced page store',t=>{
  const [a,old]=singles, b=structuredClone(old),{scope}=a, {seed}=scope;
  b.placed.before=structuredClone(a.placed.before);
  for(const phase of ['placed','paved']) {
    const p=b[phase],out=p.staged;
    if(phase==='paved')p.before=b.placed.staged;
    out.profile=a.placed.staged.profile;
    for(const bank of ['base','pack2','manual14','pack3','pack5']){
      const value=JSON.parse(out[bank][0]);
      value.seed=seed;
      if(bank==='pack3')value.worldId='seed-'+seed;
      const raw=JSON.stringify(value),checksum=saveFingerprint(raw);
      out[bank][0]=raw;
      if(['base','pack2','pack5'].includes(bank)) {
        out[bank][1]=JSON.stringify(bank==='pack2'?{version:1,seed,raw,checksum}:{version:1,seed,checksum,raw});
        if(bank!=='pack5')out[bank][2]=p.before[bank][0];
      }
    }
  }
  const {placement,paving}=combineStages(scope,[a.plot,b.plot],[a,b]);
  const {stage}=openVillagePlacementStage(paving,scope);
  assert.equal(stage.road.length,6);
  const [primary,previous]=stage.staged.manual14;
  const rows=decodeManual14ExpandedDocument(primary,scope).pages.flatMap(p=>p.changes.map(c=>c.row));
  const exact=[a,b].flatMap(m=>JSON.parse(m.placed.staged.manual14[0]).entries);
  assert.equal(rows.length,3217);
  assert.deepEqual(rows.map(JSON.stringify).sort(),exact.map(JSON.stringify).sort());
  assert.equal(decodeManual14ExpandedDocument(previous,scope).revision,0);
  assert.throws(()=>combineShopManual(scope,[a.placed.staged.manual14[0],a.placed.staged.manual14[0]]),/Duplicate/);
  t.diagnostic(JSON.stringify({synthetic:true,installed:false,placement:placement.length,paving:paving.length,manual14:primary.length}));
});

const scope={site:'civ:surface-v1:24197:-10:-5',seed:24197,generator:'mythwrought-world-ascension-v120'};
const geometry=shopRows.map((r,i)=>({
  owner:r.canonicalId,version:r.sourceVersion,seed:scope.seed,site:scope.site,turns:0,dimensions:[r.extents.x,r.extents.y,r.extents.z],
  origin:[-7400+100*i,10,-3500],road:[[-7400+100*i,10,-3502]],placementSha256:'1'.repeat(64),pavingSha256:'2'.repeat(64),
}));
test('separate roads and footprints, rejecting shared columns even at different heights',()=>{
  requireSeparateShopLots(geometry);
  for(const change of [{origin:[-7350,50,-3500]},{road:[[-7400,45,-3502]]},{road:[[-7390,23,-3490]]},{turns:1}])
    assert.throws(()=>requireSeparateShopLots([geometry[0],{...geometry[1],...change}]),assert.AssertionError);
});

test('reservation structure only, no stage, no launch grant, no self-claim or partial hold',()=>{
  const queueRevision=1144,proposal={scope,geometry,nativeSha256:'a'.repeat(64),pairSha256:'b'.repeat(64)};
  function option(mutate=()=>{}) {
    const snapshot={schema:'mythwrought.local-claim-snapshot.v1',queueRevision,registry:{commit:'c'.repeat(40)},
      claims:[],unknown:[],reservations:structuredClone(geometry).map(g=>({...g,region:[-10,-5],stage:'reserved'}))};
    mutate(snapshot);
    const snapshotBytes=encode(snapshot),snapshotSha256=digest(snapshotBytes);
    const archiveBytes=encode({schema:'mythwrought.owner-pairs.v1',queueRevision,commit:snapshot.registry.commit,snapshotSha256,rows:[]});
    const reservationBytes=encode({schema:'mythwrought.shop-cohort-reservation.v1',queueRevision,snapshotSha256,
      archiveSha256:digest(archiveBytes),nativeSha256:proposal.nativeSha256,pairSha256:proposal.pairSha256});
    return {owner:{snapshotBytes,archiveBytes,reservationBytes},reservationSha256:digest(reservationBytes),queueRevision};
  }
  const options=option();
  assert.equal(checkShopReservation(proposal,options).queueRevision,queueRevision);
  for(const mutate of [
    x=>x.reservations.pop(),x=>x.reservations[1].stage='job-ready',x=>x.reservations[1].road[0][1]++,
    x=>x.reservations[0].version='d'.repeat(64),x=>x.reservations[0].turns=2,
    x=>x.claims.push({...x.reservations[0],owner:'another',stage:'active'}),
    x=>x.claims.push({...x.reservations[0],stage:'active'}),x=>x.reservations.push(x.reservations[0]),
  ])assert.throws(()=>checkShopReservation(proposal,option(mutate)),assert.AssertionError);
  assert.throws(()=>checkShopReservation(proposal,{...options,queueRevision:1145}),/Stale/);
  assert.throws(()=>checkShopReservation(proposal,{...options,reservationSha256:'0'.repeat(64)}),/digest/);
  assert.throws(()=>checkShopReservation({...proposal,pairSha256:'f'.repeat(64)},options),/Changed owner/);
});
