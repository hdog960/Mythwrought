import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {prepareAtlas,veilreachAtlasStorageBytes} from '../src/veilreach/distance.mjs';
import {runtimeSectionBounds} from '../src/world-height.mjs';
import {buildVeilreachVolume,veilreachVolumeMaterial,veilreachVolumeSlot,traceVeilreachVolume,
  planVeilreachVolumeBank,packVeilreachVolumeBank,VEILREACH_VOLUME_OWNER_BYTES} from '../src/veilreach/native-volume.mjs';
const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
const fixtures=[
  {anchor:[8,8,120],focus:{x:24,z:24,feet:120},mask:['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6'],tiles:26,vertices:23496,bytes:605504},
  {anchor:[40,24,120],focus:{x:40,z:24,feet:120},mask:['sky:2,1,6','sky:1,1,6','sky:2,0,6','sky:2,2,6'],tiles:23,vertices:21462,bytes:567536}
];
function fixture(terrain,{anchor,focus,mask}){
  const [x,z,feet]=anchor,masked=new Set(mask);
  const rows=finish(prepareAtlas(terrain,x,z,undefined,feet,{},()=>({...focus,masked})));
  const triangleVertices=rows.reduce((n,r)=>n+r.values.length/9,0),candidates=[];
  for(const r of rows){
    const {minY,maxY}=runtimeSectionBounds(r.section);
    const distance=Math.hypot(Math.max(r.cx*16-focus.x,0,focus.x-(r.cx+1)*16),
      Math.max(minY-focus.feet,0,focus.feet-maxY-1),Math.max(r.cz*16-focus.z,0,focus.z-(r.cz+1)*16));
    if(distance>48||masked.has(r.key))continue;
    let oldRockVertices=0;
    for(let i=0;i<r.values.length;i+=54)if(![516,530].includes(r.values[i+8]))oldRockVertices+=6;
    const volume=buildVeilreachVolume(terrain,r.cx,r.cz,r.section);
    if(volume)candidates.push({volume,oldRockVertices,distance});
  }
  candidates.sort((a,b)=>a.distance-b.distance||a.volume.key.localeCompare(b.volume.key));
  const limits={atlasBytes:veilreachAtlasStorageBytes(triangleVertices),triangleVertices,masked};
  return {rows,candidates,limits,plan:planVeilreachVolumeBank(candidates,limits)};
}
test('actual native source occupancy and prospective bank budgets, original owners retained',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);let cells=0,occupied=0;
  for(const f of fixtures){
    const {rows,candidates,limits,plan}=fixture(terrain,f),packed=packVeilreachVolumeBank(plan.entries);
    assert.equal(plan.entries.length,64);assert.equal(plan.keys.size,64);
    assert.equal(new Set(plan.entries.map(v=>v.cx+','+v.cz)).size,f.tiles);
    assert.equal(plan.vertices,f.vertices);assert.equal(plan.bytes,f.bytes);
    assert.equal(packed.bytes,64*VEILREACH_VOLUME_OWNER_BYTES);
    assert.ok(plan.bytes<=884736&&plan.vertices<=36864);
    for(const v of plan.entries){
      assert.ok(rows.some(r=>r.key===v.key));assert.ok(!limits.masked.has(v.key));
      let count=0;
      for(let x=0;x<16;x++)for(let y=0;y<16;y++)for(let z=0;z<16;z++){
        const exp=y+v.origin[1]>256?0:terrain.rock(x+v.origin[0],y+v.origin[1],z+v.origin[2]);
        assert.equal(veilreachVolumeMaterial(v,x,y,z),exp,v.key+' exact cell');
        cells++;count+=Number(Boolean(exp));
      }
      assert.equal(count,v.occupied);occupied+=count;
    }
    const protectedOwners=new Set([plan.entries[0].key]);
    assert.ok(!planVeilreachVolumeBank(candidates,{...limits,protectedOwners}).keys.has(plan.entries[0].key));
    assert.throws(()=>planVeilreachVolumeBank([candidates[0],candidates[0]],limits),/duplicate/);
    assert.throws(()=>packVeilreachVolumeBank([plan.entries[0],plan.entries[0]]),/invalid/);
    assert.equal(rows.reduce((n,r)=>n+r.values.length/9,0),limits.triangleVertices);
    console.log(JSON.stringify({anchor:f.anchor,owners:plan.entries.length,tiles:f.tiles,bytes:plan.bytes,vertices:plan.vertices,packed:packed.bytes}));
  }
  assert.equal(cells,524288);console.log(JSON.stringify({cells,occupied}));
});
// Independent brute intersection with the actual occupied source cell AABBs;
// deliberately does not call the grid traversal implementation.
function brute(v,eye,direction){
  let best=null;
  for(let x=0;x<16;x++)for(let y=0;y<16;y++)for(let z=0;z<16;z++){
    const slot=veilreachVolumeSlot(v,x,y,z);if(!slot)continue;
    const cell=[x,y,z].map((n,i)=>n+v.origin[i]);
    let enter=-Infinity,leave=Infinity,axis=0,valid=true;
    for(let i=0;i<3;i++){
      const d=direction[i],o=eye[i];
      if(Math.abs(d)<1e-12){if(o<cell[i]||o>=cell[i]+1)valid=false;continue;}
      const a=(cell[i]-o)/d,b=(cell[i]+1-o)/d,lo=Math.min(a,b);
      if(lo>enter){enter=lo;axis=i;}leave=Math.min(leave,Math.max(a,b));
    }
    const t=Math.max(0,enter);
    if(!valid||leave<=t||best&&t>=best.t)continue;
    best={t,axis,positive:direction[axis]<0,slot,cell};
  }
  return best;
}
test('signed native section ray traversal agrees with independent occupied voxel AABB oracle',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2),{plan}=fixture(terrain,fixtures[0]);
  let checked=0,hits=0,misses=0;
  const norm=a=>{const l=Math.hypot(...a);return a.map(n=>n/l);};
  for(const v of plan.entries.slice(0,12))for(let i=0;i<36;i++){
    const side=i%6,axis=Math.floor(side/2),positive=side%2;
    const eye=v.origin.map((n,j)=>n+7.317+Math.sin(i*2.371+j*1.19)*12);
    eye[axis]=v.origin[axis]+(positive?29.317:-13.319);
    const target=v.origin.map((n,j)=>n+8.137+Math.sin(i*4.113+j*1.817)*11);
    const direction=norm(target.map((n,j)=>n-eye[j]));
    const expected=brute(v,eye,direction),actual=traceVeilreachVolume(v,eye,direction);
    assert.equal(Boolean(actual),Boolean(expected));
    if(actual){assert.ok(Math.abs(actual.t-expected.t)<1e-7);assert.equal(actual.slot,expected.slot);
      assert.deepEqual(actual.cell,expected.cell);assert.equal(actual.axis,expected.axis);assert.equal(actual.positive,expected.positive);hits++;}
    else misses++;
    checked++;
  }
  assert.ok(hits>0&&misses>0);assert.equal(checked,432);
  console.log(JSON.stringify({checked,hits,misses}));
});
