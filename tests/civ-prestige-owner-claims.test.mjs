import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collectOwnerPairs} from '../tools/civilization/collect-prestige-owner-pairs.mjs';
import {createPrestigeOwnerIndex,digest,nativeOwnerGeometry,ownerFileOptions,readPinnedOwnerFile}
  from '../tools/civilization/prestige-owner-claims.mjs';

const ledger='docs/developer-checkpoints/evidence/2026-12-25/prestige-ranked-placement-seven-pairs/';
const load=p=>JSON.parse(readFileSync(ledger+p));
const first=load('first-proofs.json').rows;
const second=load('second-proofs.json');
const hall=first.find(r=>r.canonicalId==='r4:civic-hall:snow:large:05');
// Revisions here are an isolated chronology for tests, independent of any live queue.
const snapshot=(claims=[],queueRevision=1)=>({schema:'mythwrought.local-claim-snapshot.v1',
  queueRevision,claims,unknown:[],reservations:[],registry:{commit:'test'}});
const index=(s,rows=[])=>createPrestigeOwnerIndex({ownerSnapshot:s,queueRevision:s.queueRevision,ownerPairs:rows});
const activeHall={owner:hall.canonicalId,version:hall.sourceVersion,stage:'job-ready',seed:hall.first.seed,
  origin:hall.first.origin,region:[18,-5],dimensions:hall.dimensions,turns:null,source:hall.first.files.receipt.path};

function original(id){
  const a=first.find(r=>r.canonicalId===id), b=second.find(r=>r.canonicalId===id);
  const pair=readPinnedOwnerFile(ledger+b.pair,b.pairSha256);
  const candidate=nativeOwnerGeometry(pair,{...a,orientations:a.sourceOrientations});
  assert.deepEqual([candidate.origin,candidate.turns,candidate.version,candidate.placementSha256,candidate.pavingSha256],
    [b.origin,b.turns,b.sourceVersion,b.placementSha256,b.pavingSha256]);
  return candidate;
}

test('recorded second stages meet the actual rotated lots and paved roads of other owners',async()=>{
  const s=snapshot([activeHall]);
  const {rows}=await collectOwnerPairs(s);
  const current=index(s,rows);
  for(const [id,owner,origin] of [
    ['r1:inn:enchanted-forest:medium:003','r1:inn:enchanted-forest:medium:005',[-4243,10,-8084]],
    ['r4:schoolhouse:enchanted-forest:medium:02','r4:civic-hall:enchanted-forest:medium:03',[285,9,1053]],
    ['r4:schoolhouse:snow:large:01',hall.canonicalId,[14388,9,-3488]],
    [hall.canonicalId,'r1:inn:snow:large:002',[1985,9,7285]]
  ]){
    const candidate=original(id);
    const report=current.forSeed(candidate.seed).review(candidate);
    const match=report.conflicts.find(c=>c.owner===owner&&c.reason==='plot-plot');
    assert.equal(report.state,'owner-overlap');
    assert.deepEqual(match?.origin,origin,id);
    assert.equal(match.turns,0);assert(match.pairSha256);
    assert(!report.grantsPlacementAuthority);
    if(id===hall.canonicalId){
      const forge=rows.find(r=>r.owner==='r3:blacksmith:snow:small:1'&&r.seed===candidate.seed);
      assert.deepEqual(forge.region,[2,9]);assert.deepEqual(forge.origin,[1900,9,7298]);
      assert(!report.conflicts.some(c=>c.owner===forge.owner));
      const alone=index(snapshot(),[forge]).forSeed(candidate.seed);
      assert.equal(alone.review(candidate).state,'pending-root-reservation');
      for(const [x,,z] of forge.road)assert(alone.occupied(x,z));
    }
    if(id.includes('inn'))assert(report.conflicts.some(c=>c.owner===owner&&c.reason==='plot-road'));
  }
});

// Small, deliberately asymmetric unit geometry. No synthetic native pair or entry.
const owner={owner:'fixture/a',version:'a'.repeat(64),seed:42,region:[0,0],stage:'active',
  turns:1,origin:[10,7,10],dimensions:[2,6,5],road:[[20,5,20],[21,6,20]]};
const lot={owner:'fixture/b',version:'b'.repeat(64),seed:42,site:'civ:surface-v1:42:0:0',
  origin:[15,9,10],turns:0,dimensions:[3,8,2],road:[[22,5,20]]};
test('rotated half-open footprint, road-only overlap in both directions, seam and legal adjacency',()=>{
  const s=snapshot([owner,structuredClone(owner)]);
  const i=index(s), mask=i.forSeed(42);
  assert.equal(i.size,1);
  assert(mask.occupied(14,11));assert(!mask.occupied(15,11));assert(!mask.occupied(10,12));
  assert(!i.forSeed(41).occupied(10,10));
  assert.equal(mask.review(lot).state,'pending-root-reservation');
  const reason=changes=>mask.review({...lot,...changes}).conflicts[0]?.reason;
  assert.equal(reason({origin:[14,9,10]}),'plot-plot');
  assert.equal(reason({origin:[20,9,19]}),'plot-road');
  assert.equal(reason({road:[[12,8,10]]}),'road-plot');
  assert.equal(reason({road:[[21,8,20]]}),'road-road');
  assert.equal(reason({turns:1,origin:[10,8,8]}),'plot-plot');
  assert.equal(reason({site:'civ:surface-v1:42:0:1',road:[[20,6,20]]}),'road-road');
});

test('unknowns, failed historical prospects and unlocated reservations are never inferred footprints',()=>{
  const s=snapshot([{...owner,siteState:'failed old prospect'}]);
  s.unknown.push(owner);
  s.reservations.push({...owner,origin:null,stage:'first actual job-ready site, not cataloged'});
  const mask=index(s).forSeed(42);
  assert(!mask.occupied(10,10));assert(!mask.occupied(20,20));
  assert.equal(mask.review({...lot,origin:owner.origin}).state,'pending-root-reservation');
  assert.deepEqual(mask.review(lot).hints,[owner.owner]);
  const unresolved=index(snapshot([{...owner,turns:null}])).forSeed(42);
  assert(!unresolved.occupied(14,11));
  assert.equal(unresolved.review({...lot,origin:[14,7,11]}).state,'unresolved-owner-turn');
  assert.equal(unresolved.review(lot).state,'pending-root-reservation');
});

test('late claims force a new decision without losing a legal same-region result',()=>{
  const s=snapshot(), mask=index(s).forSeed(42), prior=mask.review(lot);
  const late={...owner,road:lot.road};
  s.claims.push(late);
  assert(!mask.occupied(22,20),'The original observation must be immutable');
  assert.throws(()=>index(s).forSeed(42).review(lot,prior),/without a revision/);
  const fresh=index(snapshot([late],2)).forSeed(42);
  const conflict=fresh.review(lot,prior);
  assert.equal(conflict.state,'late-owner-overlap');
  assert.equal(conflict.conflicts[0].reason,'road-road');
  assert(!conflict.grantsPlacementAuthority);
  const disjoint=index(snapshot([owner],2)).forSeed(42).review(lot,prior);
  assert(disjoint.advanced);assert.equal(disjoint.state,'pending-root-reservation');
  assert.throws(()=>mask.review(lot,disjoint),/rolled back/);
  assert.throws(()=>fresh.review({...lot,road:[]},prior),/Candidate changed/);
  assert.throws(()=>createPrestigeOwnerIndex({ownerSnapshot:s,queueRevision:0}),/Stale/);
  assert.throws(()=>index(snapshot([{...owner,turns:4}])),/turn/);
  assert.throws(()=>index(snapshot([{...owner,dimensions:[0,2,3]}])),/geometry/);
});

test('snapshot and independently pinned pair index are checked again at delivery',t=>{
  const root=mkdtempSync(join(tmpdir(),'prestige-claims-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const file=join(root,'snapshot.json'),archive=join(root,'pairs.json');
  const bytes=JSON.stringify(snapshot([owner])),pin=digest(bytes);
  const data=JSON.stringify({schema:'mythwrought.owner-pairs.v1',snapshotSha256:pin,
    queueRevision:1,commit:'test',rows:[]});
  writeFileSync(file,bytes);writeFileSync(archive,data);
  const args=['subject','--queue-revision=1','--owner-snapshot='+file,'--owner-sha256='+pin,
    '--owner-pairs='+archive,'--owner-pairs-sha256='+digest(data)];
  assert.throws(()=>ownerFileOptions(args.slice(0,4)),/Incomplete/);
  assert.throws(()=>ownerFileOptions([...args,'--queue-revision=1']),/Duplicate/);
  const files=ownerFileOptions(args);
  assert.deepEqual(args,['subject']);files.checkCurrent();
  writeFileSync(file,JSON.stringify(snapshot([],2)));
  assert.throws(()=>files.checkCurrent(),/changed/);
  writeFileSync(file,bytes);writeFileSync(archive,data+' ');
  assert.throws(()=>files.checkCurrent(),/changed/);
});

test('re-reservation distinguishes precisely the same active stage from a second writer or admission',()=>{
  const candidate=original('r1:inn:enchanted-forest:medium:003');
  const prior=index(snapshot()).forSeed(candidate.seed).review(candidate);
  const matching={...candidate,stage:'job-ready',region:[-6,-11]};
  const sealed={...candidate,kind:'active',pairSha256:second.find(r=>r.canonicalId===candidate.owner).pairSha256};
  const fresh=(claims,row=sealed)=>index(snapshot(claims,2),[row]).forSeed(candidate.seed);
  const mask=fresh([matching]);
  assert.equal(mask.review(candidate).state,'owner-overlap');
  assert.equal(mask.review(candidate,prior).existing.length,1);
  const foreign={...matching,owner:'fixture/other',version:'c'.repeat(64)};
  assert.equal(fresh([matching,foreign]).review(candidate,prior).state,'late-owner-overlap');
  assert.equal(fresh([matching],{...sealed,pavingSha256:'d'.repeat(64)}).review(candidate,prior).state,'late-owner-overlap');
  assert.equal(fresh([matching],{...sealed,kind:'admitted'}).review(candidate,prior).state,'late-owner-overlap');
});
