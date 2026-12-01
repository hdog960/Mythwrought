import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {prepareAtlas,veilreachEdgeFaces,veilreachRootContacts,veilreachTileTopFidelity,veilreachTileBottomFidelity} from '../src/veilreach/distance.mjs';
import {prepareVeilreachHybridBank,volumeInteriorFaces} from '../src/veilreach/native-volume-hybrid.mjs';
import {traceVeilreachVolume,veilreachVolumeMaterial,veilreachVolumeFaceRetained,packVeilreachVolumeBank} from '../src/veilreach/native-volume.mjs';
const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
const axes=[[1,2],[0,2],[0,1]],key=r=>r.cx+','+r.cz;
const equal=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.get(k)===v);
function census(row,volume,interior){
  const out=new Map(),v=row.values,lo=volume.origin.map(n=>n+1),hi=volume.origin.map((n,i)=>n+(i===1?volume.patchTop:15));
  for(let i=0;i<v.length;i+=54){
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21),a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
    const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],axis=normal.findIndex(n=>n!==0);
    assert.ok(axis>=0);const [u,w]=axes[axis],plane=p[axis],positive=normal[axis]>0;
    const veg=[516,530].includes(v[i+8]);
    for(let x=Math.min(p[u],q[u],r[u]);x<Math.max(p[u],q[u],r[u]);x++)
      for(let y=Math.min(p[w],q[w],r[w]);y<Math.max(p[w],q[w],r[w]);y++){
        const inside=!veg&&plane>lo[axis]&&plane<hi[axis]&&x>=lo[u]&&x<hi[u]&&y>=lo[w]&&y<hi[w];
        if(inside!==interior)continue;
        // Unit-face geometry and source tag/RGB. UVs are checked separately
        // via the canonical position-dependent affine mapping below.
        const k=[axis,Number(positive),plane,x,y,...(interior?[]:[v[i+8],...v.slice(i+3,i+6)])].join('|');
        out.set(k,(out.get(k)??0)+1);
      }
    for(let j=0;j<6;j++){
      const at=i+j*9,[x,y,z]=v.slice(at,at+3),tag=v[at+8]-512;
      const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
        axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
      assert.deepEqual(v.slice(at+6,at+8),uv);
    }
  }
  return out;
}
function bruteFace(volume,faces,eye,d){
  let best=null;
  for(const k of faces.keys()){
    const [axis,positive,plane,a,b]=k.split('|').map(Number),[u,w]=axes[axis];
    if(Math.abs(d[axis])<1e-12||positive===Number(d[axis]>0))continue;
    const t=(plane-eye[axis])/d[axis];
    if(t<=0||best&&t>=best.t)continue;
    const p=eye.map((n,i)=>n+d[i]*t);
    if(p[u]<a||p[u]>=a+1||p[w]<b||p[w]>=b+1)continue;
    const cell=[];cell[axis]=plane-positive;cell[u]=a;cell[w]=b;
    best={t,cell,axis,positive:Boolean(positive)};
  }
  return best;
}
test('native volume hybrid transactions preserve all old owners and exact mesh collar appearances',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  let removed=0,protectedFaces=0,rayChecks=0,rayHits=0,owners=0;
  for(const f of [
    {anchor:[8,8,120],focus:{x:24,z:24,feet:120},mask:['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6'],count:32,tiles:14,bytes:816640,vertices:36864},
    {anchor:[40,24,120],focus:{x:40,z:24,feet:120},mask:['sky:2,1,6','sky:1,1,6','sky:2,0,6','sky:2,2,6'],count:43,tiles:18,bytes:830768,vertices:36612}
  ]){
    const [x,z,feet]=f.anchor,masked=new Set(f.mask),old=finish(prepareAtlas(terrain,x,z,undefined,feet,{},()=>({...f.focus,masked})));
    const saved=JSON.stringify(old),bank=finish(prepareVeilreachHybridBank(terrain,old,f.focus,{masked}));
    assert.equal(JSON.stringify(old),saved);
    assert.equal(bank.volumes.length,f.count);assert.equal(new Set(bank.volumes.map(key)).size,f.tiles);
    assert.equal(bank.bytes,f.bytes);assert.equal(bank.triangleVertices,f.vertices);
    assert.deepEqual(bank.rows.map(r=>r.key),old.map(r=>r.key));owners+=old.length;
    assert.equal(packVeilreachVolumeBank(bank.volumes).bytes,f.count*2384);
    const byKey=new Map(bank.rows.map(r=>[r.key,r])),witness=new Map(bank.witnesses.map(r=>[r.key,r]));
    for(const r of old)if(!bank.volumes.some(v=>v.key===r.key))assert.deepEqual(byKey.get(r.key),r);
    for(const v of bank.volumes){
      assert.ok(!masked.has(v.key));
      const row=byKey.get(v.key),shell=witness.get(v.key),faces=volumeInteriorFaces(v);
      const collar=census(shell,v,false),remaining=census(row,v,false);
      assert.ok(equal(collar,remaining),v.key+' exact collar');
      const retained=census(row,v,true),delegated=new Map();
      for(const [k,n] of faces){
        const [axis,pos,plane,a,b]=k.split('|').map(Number),[u,w]=axes[axis],cell=[];
        cell[axis]=plane-pos-v.origin[axis];cell[u]=a-v.origin[u];cell[w]=b-v.origin[w];
        if(veilreachVolumeFaceRetained(v,cell,axis,Boolean(pos)))assert.equal(retained.get(k),n);
        else {assert.ok(!retained.has(k));delegated.set(k,n);}
      }
      assert.equal(retained.size+delegated.size,faces.size);
      assert.ok(equal(census(shell,v,true),faces),v.key+' exact face partition');
      // Every retained quad is byte-for-byte an original shell quad.
      const originalQuads=new Set();
      for(let i=0;i<shell.values.length;i+=54)originalQuads.add(JSON.stringify(shell.values.slice(i,i+54)));
      for(let i=0;i<row.values.length;i+=54)assert.ok(originalQuads.has(JSON.stringify(row.values.slice(i,i+54))),v.key+' no retessellation');
      removed+=delegated.size;protectedFaces+=collar.size;
      for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++){
        const inside=a>0&&a<15&&b>0&&b<v.patchTop&&c>0&&c<15;
        assert.equal(veilreachVolumeMaterial(v,a,b,c),inside?terrain.rock(v.origin[0]+a,v.origin[1]+b,v.origin[2]+c):0);
      }
      if(rayChecks<288)for(let i=0;i<12;i++){
        const axis=i%3,eye=v.origin.map((n,j)=>n+7.311+Math.sin(i*1.731+j*.93)*11);
        eye[axis]=v.origin[axis]+(i%2?28.319:-11.337);
        const target=v.origin.map((n,j)=>n+8.137+Math.sin(i*3.511+j*1.67)*8),d=target.map((n,j)=>n-eye[j]),l=Math.hypot(...d),dir=d.map(n=>n/l);
        const expected=bruteFace(v,delegated,eye,dir),actual=traceVeilreachVolume(v,eye,dir);
        assert.equal(Boolean(actual),Boolean(expected),v.key+' interior ray');
        if(actual){assert.ok(Math.abs(actual.t-expected.t)<1e-7);assert.deepEqual(actual.cell,expected.cell);assert.equal(actual.axis,expected.axis);assert.equal(actual.positive,expected.positive);rayHits++;}
        rayChecks++;
      }
    }
    for(const tile of new Set(bank.volumes.map(key))){
      const a=old.filter(r=>key(r)===tile),b=bank.witnesses.filter(r=>key(r)===tile),{cx,cz}=a[0];
      assert.ok(equal(veilreachEdgeFaces(a,cx,cz),veilreachEdgeFaces(b,cx,cz)));
      const roots=veilreachRootContacts(terrain,cx,cz,b);
      for(const [k,v] of veilreachRootContacts(terrain,cx,cz,a))assert.ok(roots.has(k)&&(!v||roots.get(k)));
      for(const metric of [veilreachTileTopFidelity,veilreachTileBottomFidelity]){
        const p=metric(terrain,cx,cz,a),q=metric(terrain,cx,cz,b);
        for(const k of ['missing','phantom','severe','error','score'])assert.ok(q[k]<=p[k]);
      }
    }
    console.log(JSON.stringify({anchor:f.anchor,stats:bank.stats,bytes:bank.bytes,vertices:bank.triangleVertices}));
  }
  assert.equal(removed,18582);assert.equal(owners,396);assert.equal(rayChecks,288);assert.ok(rayHits>0);
  console.log(JSON.stringify({removed,protectedFaces,owners,rayChecks,rayHits}));
});
