import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createPrestigeOwnerIndex,digest,ownerFileOptions} from '../tools/civilization/prestige-owner-claims.mjs';
import {inspectOwnerChoice,planDisjointOwnerGroups,screenPrestigeOwnerBatch} from '../tools/civilization/prestige-owner-batch.mjs';

const pin='a'.repeat(64),otherPin='b'.repeat(64),sha=x=>digest(JSON.stringify(x));
const base={owner:'old',version:pin,seed:42,stage:'active',turns:1,region:[0,0],
  origin:[-33,1,-34],dimensions:[3,8,6],road:[[65,8,-34],[-31,7,76]]};
const lot={owner:'new',version:otherPin,seed:42,turns:0,site:'civ:surface-v1:42:0:0',
  origin:[1,12,0],dimensions:[2,4,3],road:[[10,5,20]]};
const snapshot=(claims=[],queueRevision=1)=>({schema:'mythwrought.local-claim-snapshot.v1',claims,
  reservations:[],unknown:[],registry:{commit:'test'},queueRevision});
const index=(claims=[],revision=1,ownerPairs=[])=>createPrestigeOwnerIndex({
  ownerSnapshot:snapshot(claims,revision),queueRevision:revision,ownerPairs});

test('sparse, negative and rotated lots match an independent exhaustive oracle',()=>{
  const rows=Array.from({length:90},(_,i)=>({...base,owner:'fixture/'+i,turns:i%4,
    origin:[(i*37)%151-80,8,(i*91)%137-65],dimensions:[1+i%8,15,5+i%12],
    road:[[i-84,7,i%9],[-i,13,i+42]]}));
  const original=structuredClone(rows);
  const idx=index(rows),mask=idx.forSeed(42);
  assert.equal(mask,idx.forSeed(42));
  rows[0].origin[0]=1000;
  rows[0].road.push([1000,2,0]);
  const cells=new Set();
  for(const {turns,origin:[x,,z],dimensions:[w,,d],road} of original){
    for(let u=0;u<(turns%2?d:w);u++)
      for(let v=0;v<(turns%2?w:d);v++)cells.add([x+u,z+v].join());
    for(const [u,,v] of road)cells.add([u,v].join());
  }
  for(let i=0;i<5000;i++){
    const x=i*37%256-140,z=i*71%277-105,w=1+i%7,d=3+i%5;
    const expected=cells.has([x,z].join());
    assert.equal(mask.occupied(x,z),expected);
    let hit=false;
    for(let u=x;u<x+w;u++)for(let v=z;v<z+d;v++)hit||=cells.has([u,v].join());
    assert.equal(mask.intersects(x,z,x+w,z+d),hit);
    assert.equal(mask.review({...lot,origin:[x,9,z],dimensions:[w,7,d],road:[]}).conflicts.length>0,hit);
  }
  assert.equal(mask.intersects(-1e7,-1e7,1e7,1e7),true);
  assert.equal(mask.occupied(1000,0),false);
  assert.equal(idx.forSeed(41).occupied(...[-33,-34]),false);
});

test('complete roads, late overlap, snapshot mutation and stable conflict order',()=>{
  const s=index(),before=s.forSeed(42).review(lot);
  const later=index([{...base,owner:'east',road:lot.road},{...base,owner:'west',origin:lot.origin}],2);
  const check=later.forSeed(42).review(lot,before);
  assert.equal(check.state,'late-owner-overlap');
  assert.deepEqual(check.conflicts.map(x=>[x.owner,x.reason]),[['east','road-road'],['west','plot-plot']]);
  assert.equal(check.grantsPlacementAuthority,false);
  assert.throws(()=>index([base]).forSeed(42).review(lot,before),/without a revision/);
  assert.throws(()=>s.forSeed(42).review({...lot,road:[]},before),/Candidate changed/);
  assert.throws(()=>s.forSeed(42).review(lot,index([],3).forSeed(42).review(lot)),/rolled back/);
  assert.equal(index([base]).forSeed(42).review({...lot,road:[[65,0,-34]]}).conflicts[0].reason,'road-road');
});

test('unknown turns and very wide sealed-only legacy envelopes remain holds, never fabricated terrain',()=>{
  const m=index([{...base,turns:null}]).forSeed(42);
  assert(!m.occupied(-28,-34));
  assert.equal(m.review({...lot,origin:[-28,9,-34]}).state,'unresolved-owner-turn');
  const old={...base,kind:'admitted',placementSha256:pin,pavingSha256:pin,pairSha256:pin,
    stage:'admitted',legacyReviewSha256:pin,legacySiteReceiptSha256:pin,
    roadCoverage:'sealed-paved-cells-only',road:[[2000000,8,2000000]]};
  const legacy=index([],1,[old]).forSeed(42);
  assert(!legacy.occupied(1,0));
  assert(!legacy.intersects(1,0,3,3));
  assert.equal(legacy.review(lot).unresolved[0].reason,'historical-road-access-envelope');
});

test('full column checks catch earthworks outside plots, retained roads, ordered reservations and stale hashes',()=>{
  const cols=['99,89'],r={...base,orderedXzList:cols,columnSha256:sha(cols)};
  const owner=index([r]);
  const check=owner.forSeed(42).review(lot);
  assert.equal(check.state,'pending-root-reservation');
  const extra=owner.checkColumns(lot,['99,89','65,-34'],check,pin);
  assert.deepEqual(extra.map(d=>d.reason),['reserved-column','column-road']);
  const bad=index([{...r,columnSha256:pin}]);
  assert.throws(()=>bad.checkColumns(lot,cols,bad.forSeed(42).review(lot),pin),/Stale ordered/);
  const held=index([{...base,turns:null}]);
  assert.equal(held.checkColumns(lot,['-33,-34'],held.forSeed(42).review(lot),pin)[0].reason,'unknown-turn-column');
});

const option=(id,seed,column='1,2',reason=null)=>{
  const source={id,version:pin,contractSha256:otherPin};
  const site={...source,seed,region:[0,0],site:'civ:surface-v1:'+seed+':0:0'};
  return {source,site,columns:[column],summary:{...site},reason};
};
test('batch selects first disjoint fallback in priority order and backtracks for independent seeds',()=>{
  const groups=[
    {key:'one',sites:[[option('a',3)]]},
    {key:'two',sites:[[option('b',3),option('b',5),option('b',6)],[option('b',5)]]},
    {key:'three',sites:[[option('c',3)]]}
  ];
  const [a,b,c]=planDisjointOwnerGroups(groups);
  assert.equal(a.state,'nominated');
  assert.deepEqual(b.selected.map(x=>x.seed),[6,5]);
  assert.deepEqual(b.diagnostics.map(x=>x.reason),['earlier-group-overlap','no-independent-second-seed']);
  assert.equal(c.state,'hold');
  assert.deepEqual(c.selected,[]);
  assert.equal(c.diagnostics[0].group,'one');
  assert.equal(c.diagnostics[0].column,'1,2');
  assert.deepEqual(planDisjointOwnerGroups(groups),[a,b,c]);
});

test('failed dual-site group leaves no orphan exclusion, never mixes sources and keeps unresolved holds',()=>{
  const [a,b]=planDisjointOwnerGroups([
    {key:'dual',sites:[[option('a',2)],[option('a',3,'9,8','unresolved-owner-hint')]]},
    {key:'next',sites:[[option('b',2)]]}
  ]);
  assert.equal(a.state,'hold');assert.deepEqual(a.selected,[]);
  assert.equal(b.state,'nominated');assert.equal(b.grantsPlacementAuthority,false);
  assert.throws(()=>planDisjointOwnerGroups([{key:'bad',sites:[[option('a',2),option('b',3)]]}]),/Alternative source/);
  assert.throws(()=>planDisjointOwnerGroups([{key:'a',sites:[[option('a',2)]]},{key:'b',sites:[[option('a',3)]]}]),/duplicate building/);
});

test('file-backed batch rejects stale inputs and re-fences both files even with a cached mask',async t=>{
  const root=mkdtempSync(join(tmpdir(),'prestige-owners-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const s=join(root,'s'),a=join(root,'a'),c=JSON.stringify(snapshot([base]));
  const archive=JSON.stringify({schema:'mythwrought.owner-pairs.v1',snapshotSha256:digest(c),queueRevision:1,commit:'test',rows:[]});
  writeFileSync(s,c);writeFileSync(a,archive);
  const inputs=ownerFileOptions(['--owner-snapshot='+s,'--owner-sha256='+digest(c),'--owner-pairs='+a,
    '--owner-pairs-sha256='+digest(archive),'--queue-revision=1']);
  inputs.forSeed(42);inputs.checkCurrent();
  const manifest={schema:'mythwrought.prestige-owner-batch.v1',
    groups:[{key:'one',sites:[{alternatives:[{pair:s,pairSha256:pin}]}]}]};
  await assert.rejects(screenPrestigeOwnerBatch(manifest,inputs),/wrong SHA-256/);
  writeFileSync(a,archive+' ');assert.throws(()=>inputs.checkCurrent(),/wrong SHA-256/);
  writeFileSync(a,archive);writeFileSync(s,c+' ');assert.throws(()=>inputs.checkCurrent(),/wrong SHA-256/);
});

test('an admitted duplicate or conflicting archived wrapper can never become a self exception',()=>{
  const g={...lot,placementSha256:pin,pavingSha256:otherPin};
  const prior=index().forSeed(42).review(g);
  const claim={...g,stage:'job-ready'};
  const active={...g,kind:'active',pairSha256:pin};
  const check=rows=>index([claim],2,rows).forSeed(42).review(g,prior);
  assert.equal(check([active]).existing.length,1);
  for(const duplicate of [{...active,kind:'admitted'},{...active,pairSha256:otherPin}]){
    for(const rows of [[active,duplicate],[duplicate,active]]){
      const result=check(rows);
      assert.equal(result.existing.length,0);
      assert.equal(result.state,'late-owner-overlap');
    }
  }
});

test('bit masks preserve all 32 neighboring columns, tile seams and legal world extremes',()=>{
  for(const [x,z] of [[-33,-33],[0,0],[31,31],[-1,-1],[2**40-1,-(2**40)]]){
    const owner={...base,origin:[x,8,z],dimensions:[97,8,34],turns:0,road:[]};
    const m=index([owner]).forSeed(42);
    for(let i=-2;i<=100;i++)for(let j=-2;j<=36;j++)
      assert.equal(m.occupied(x+i,z+j),i>=0&&i<97&&j>=0&&j<34);
  }
});

test('optional readiness probe cannot clear owner holds or edit geometry and falls back on a refusal',async()=>{
  const held=option('shop',2,'1,2','owner-overlap'),clean=option('shop',3),other=option('shop',4);
  const ref={pair:'original'};
  const read=(path,pin)=>[path,pin];
  let calls=0;
  const probe=async ({record,ref,read})=>{
    calls++;
    assert.deepEqual(read('proof',pin),['proof',pin]);
    record.columns.length=0;
    ref.pair='changed';
    return record.site.seed===3?{reason:'camera',details:{angle:45}}:{summary:{checked:true}};
  };
  const choices=[];
  for(const record of [held,clean,other])choices.push(await inspectOwnerChoice({ref,record,read},probe));
  assert.equal(calls,2);assert.equal(ref.pair,'original');
  assert.deepEqual(choices[2].columns,['1,2']);
  const [group]=planDisjointOwnerGroups([{key:'test',sites:[choices]}]);
  assert.deepEqual(group.selected[0].precheck,{checked:true});
  assert.equal(group.selected[0].seed,4);
  assert.deepEqual(group.diagnostics.map(x=>x.reason),['owner-overlap','camera']);
  assert.deepEqual(group.diagnostics[1].details,{angle:45});
  await assert.rejects(inspectOwnerChoice({ref,record:clean,read},async()=>({ok:false})),/annotate or refuse/);
});
