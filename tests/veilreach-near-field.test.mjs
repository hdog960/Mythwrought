import assert from 'node:assert/strict';
import test from 'node:test';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {prepareAtlas,veilreachNearFieldStep,veilreachAtlasAnchor,veilreachVisualNear,veilreachFlightLead,veilreachRootContacts,veilreachDrawRanges,chunkMesh,veilreachEdgeFaces,veilreachAtlasStorageBytes,VEILREACH_DISTANCE_MAX_BYTES} from '../src/veilreach/distance.mjs';

test('player-relative detail bands preserve finer steps and signed positions',()=>{
  for(const [cx,cz,expected] of [[0,0,2],[2,0,4],[3,0,8],[5,0,16]]){
    assert.equal(veilreachNearFieldStep(16,32,24,8,8,cx,cz),expected);
    assert.equal(veilreachNearFieldStep(16,32,24,8-160,8+320,cx-10,cz+20),expected);
  }
  assert.equal(veilreachNearFieldStep(2,32,24,8,8,5,0),2);
  assert.equal(veilreachNearFieldStep(16,0,24,8,8,0,0),16);
});

test('altitude and lateral drift recenter without cancelling a bounded pending job',()=>{
  const anchor={x:8,z:8,feet:104};
  assert.equal(veilreachAtlasAnchor(anchor,{x:8,z:8,feet:128},false),anchor);
  assert.equal(veilreachAtlasAnchor(anchor,{x:8,z:8,feet:129},false).feet,136);
  assert.equal(veilreachAtlasAnchor(anchor,{x:8,z:8,feet:152},true),anchor);
  assert.equal(veilreachAtlasAnchor(anchor,{x:8,z:8,feet:153},true).feet,152);
  assert.equal(veilreachAtlasAnchor(anchor,{x:32,z:8,feet:104},false),anchor);
  assert.equal(veilreachAtlasAnchor(anchor,{x:33,z:8,feet:104},false).x,40);
  assert.deepEqual(veilreachAtlasAnchor(null,{x:-1,z:-17,feet:100}),{x:-8,z:-24,feet:104});
});

// Exact released seed-180 source survey: the initial whole-island tier change
// lost the named near owners. The corrected candidate must retain those
// witnesses, increase near-field vertex representation, and stay bounded.
// Vertex count is a geometry proxy, not a visual or performance acceptance.
const scenarios=[
 {x:56,z:40,feet:120,baselineNear:15576,refinedNear:18618,baselineOwners:188,keys:[
 'sky:3,3,4','sky:4,2,5','sky:4,1,4','sky:1,2,2','sky:3,0,4','sky:3,0,3',
 'sky:3,4,5','sky:5,2,6','sky:1,1,2','sky:1,3,2','sky:2,0,3','sky:4,0,4',
 'sky:3,4,4','sky:2,4,4','sky:5,1,5','sky:5,3,5']},
 {x:-1876,z:-280,feet:130,baselineNear:9966,refinedNear:12246,baselineOwners:687,keys:[
 'sky:-119,-18,0','sky:-119,-19,0','sky:-118,-16,1','sky:-119,-16,1',
 'sky:-120,-17,1','sky:-117,-16,1','sky:-119,-20,1']}
];
for(const pose of scenarios)test('near-field refinement preserves contour witnesses at '+pose.x+','+pose.z,()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const work=prepareAtlas(terrain,pose.x,pose.z,undefined,pose.feet);
  let r;do{r=work.next();}while(!r.done);
  const rows=r.value,keys=new Set(rows.map(row=>row.key));
  assert.equal(keys.size,rows.length);
  assert.ok(rows.length>=pose.baselineOwners);
  for(const key of pose.keys)assert.ok(keys.has(key),key);
  const near=rows.filter(row=>Math.hypot(Math.max(row.cx*16-pose.x,0,pose.x-(row.cx+1)*16),
    Math.max(row.cz*16-pose.z,0,pose.z-(row.cz+1)*16))<=32);
  const nearVertices=near.reduce((n,row)=>n+row.values.length/9,0);
  assert.ok(nearVertices>=pose.refinedNear&&nearVertices>pose.baselineNear);
  if(pose.x===56){
    for(const [cx,cz,root] of [[2,2,'tree:47,46'],[3,3,'tree:60,50'],[2,3,'tree:44,50']])
      assert.equal(veilreachRootContacts(terrain,cx,cz,rows.filter(r=>r.cx===cx&&r.cz===cz)).get(root),true,root);
  }
  const vertices=rows.reduce((n,row)=>n+row.values.length/9,0);
  assert.equal(vertices%6,0);
  assert.ok(vertices<=36864);
  assert.ok(veilreachAtlasStorageBytes(vertices)<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('flight lead is visual-only, bounded in 3D and ignores stale frames and teleports',()=>{
  const p={x:0,z:0,feet:100,at:10};
  assert.equal(veilreachFlightLead(p,{x:1,z:0,feet:100},60).x,5);
  const v=veilreachFlightLead(p,{x:4,z:4,feet:104},30);
  assert.ok(Math.abs(Math.hypot(v.x,v.z,v.feet)-8)<1e-10);
  assert.equal(veilreachFlightLead(p,{x:9,z:0,feet:100},60),null);
  assert.equal(veilreachFlightLead(p,{x:1,z:0,feet:100},300),null);
  assert.equal(veilreachFlightLead(p,{x:1,z:0,feet:100},14),null);
  assert.equal(veilreachFlightLead(p,p,60),null);
  assert.equal(veilreachFlightLead(null,p,60),null);
  assert.deepEqual(veilreachAtlasAnchor(null,{x:15,z:8,feet:104},false,{x:5,z:0,feet:0}),
    {x:24,z:8,feet:104});
});

for(const pose of [
 {x:-1876,z:408,feet:140,owners:442,near:15228,plants:1140},
 {x:-568,z:-1912,feet:150,owners:557,near:14544,plants:1392}
])test('signed regional atlas retains near vegetation and geometry at '+pose.x+','+pose.z,()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const g=prepareAtlas(terrain,pose.x,pose.z,undefined,pose.feet);
  let r;do{r=g.next();}while(!r.done);
  const rows=r.value;
  assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
  assert.ok(rows.length>=pose.owners);
  const near=rows.filter(row=>Math.hypot(Math.max(row.cx*16-pose.x,0,pose.x-(row.cx+1)*16),
    Math.max(row.cz*16-pose.z,0,pose.z-(row.cz+1)*16))<=32);
  assert.ok(near.reduce((n,row)=>n+row.values.length/9,0)>=pose.near);
  let plants=0;
  for(const row of near)for(let i=8;i<row.values.length;i+=9)
    if(row.values[i]===516||row.values[i]===530)plants++;
  assert.ok(plants>=pose.plants);
  assert.ok(veilreachAtlasStorageBytes(rows.reduce((n,row)=>n+row.values.length/9,0))<=VEILREACH_DISTANCE_MAX_BYTES);
});

// Two authored columns straddle a signed-owner boundary in the same Crown
// survey. This is an edit-snapshot test, not an export/import acceptance.
test('protected-neighbor interior refinement retains both edited owner columns',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const world={edits:new Map([['63,120,40',3],['64,120,40',0]])};
  const g=prepareAtlas(terrain,56,40,world,120);
  let r;do{r=g.next();}while(!r.done);
  const rows=r.value,keys=new Set(rows.map(row=>row.key));
  assert.equal(keys.size,rows.length);
  assert.ok(keys.has('sky:3,2,6'),'stone edit owner remains visible');
  let first=0;
  const owners=rows.map(row=>{const count=row.values.length/9,o={key:row.key,first,count};first+=count;return o;});
  for(const owner of owners){
    const ranges=veilreachDrawRanges(owners,new Set([owner.key]));
    for(const other of owners){
      const shown=ranges.some(r=>r.first<=other.first&&r.first+r.count>=other.first+other.count);
      assert.equal(shown,owner.key!==other.key);
    }
  }
  const near=rows.filter(row=>Math.hypot(Math.max(row.cx*16-56,0,56-(row.cx+1)*16),
    Math.max(row.cz*16-40,0,40-(row.cz+1)*16))<=32);
  assert.ok(near.reduce((n,row)=>n+row.values.length/9,0)>=25356);
  assert.ok(veilreachAtlasStorageBytes(rows.reduce((n,row)=>n+row.values.length/9,0))<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('Moonveil retains positive source root contacts but rejects changed protected edges',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const finish=g=>{let r;do{r=g.next();}while(!r.done);return r.value;};
  for(const [cx,cz,root] of [[-39,-123,'tree:-611,-1959'],[-39,-121,'tree:-613,-1922']]){
    const before=finish(chunkMesh(terrain,cx,cz,4,new Map(),{foliageGrid:16,stepAt:()=>4}));
    const after=finish(chunkMesh(terrain,cx,cz,2,new Map(),{foliageGrid:16,stepAt:()=>2,interiorBaseStep:4}));
    assert.equal(veilreachRootContacts(terrain,cx,cz,before).get(root),true);
    assert.equal(veilreachRootContacts(terrain,cx,cz,after).get(root),true);
    // Positive root contact alone cannot authorize publication.
    const a=veilreachEdgeFaces(before,cx,cz),b=veilreachEdgeFaces(after,cx,cz);
    assert.equal(a.size===b.size&&[...a].every(([k,n])=>b.get(k)===n),false);
    // The actual protected-neighbor policy changes only the target width.
    // Retain the original surrounding widths in this positive trial.
    const safe=finish(chunkMesh(terrain,cx,cz,2,new Map(),{foliageGrid:16,
      stepAt:(x,z)=>x===cx&&z===cz?2:4,interiorBaseStep:4}));
    const exterior=veilreachEdgeFaces(safe,cx,cz);
    assert.equal(a.size,exterior.size);
    assert.ok([...a].every(([k,n])=>exterior.get(k)===n));
    assert.equal(veilreachRootContacts(terrain,cx,cz,safe).get(root),true);
    assert.ok(before.every(row=>safe.some(next=>next.key===row.key)));
    assert.ok(safe.reduce((n,row)=>n+row.values.length,0)>before.reduce((n,row)=>n+row.values.length,0));
  }
});

// The far policy is conditional on published section geometry, not altitude
// alone. Near the top or underside of any visible island we retain 24/48.
test('distance-conditioned atlas anchor preserves near responsiveness and bounds far work',()=>{
  const owners=[{cx:-2,cz:3,minY:100,maxY:115},{cx:5,cz:0,minY:180,maxY:195}];
  assert.equal(veilreachVisualNear([], {x:0,z:0,feet:200}),true);
  assert.equal(veilreachVisualNear([{cx:0}],{x:0,z:0,feet:200}),true);
  assert.equal(veilreachVisualNear(owners,{x:-24,z:56,feet:148}),true);
  assert.equal(veilreachVisualNear(owners,{x:-24,z:56,feet:149}),false);
  assert.equal(veilreachVisualNear(owners,{x:88,z:8,feet:170}),true);
  assert.equal(veilreachVisualNear(owners,{x:-24,z:56,feet:68}),true);
  const c={x:8,z:8,feet:104};
  const far={x:64,z:8,feet:104};
  assert.equal(veilreachAtlasAnchor(c,far,false,null,false),c);
  assert.notEqual(veilreachAtlasAnchor(c,far,false,null,true),c);
  assert.notEqual(veilreachAtlasAnchor(c,{...far,x:65},false,null,false),c);
  assert.equal(veilreachAtlasAnchor(c,{...far,x:72},true,null,false),c);
  assert.notEqual(veilreachAtlasAnchor(c,{...far,x:73},true,null,false),c);
  assert.equal(veilreachAtlasAnchor(c,{...c,feet:160},false,null,false),c);
  assert.notEqual(veilreachAtlasAnchor(c,{...c,feet:161},false,null,false),c);
});
