import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {runtimeSectionBounds} from '../src/world-height.mjs';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {chunkMesh,veilreachNativeShell,veilreachShellRectangles,veilreachCompactRow,veilreachEdgeFaces,veilreachRootContacts,
  veilreachTileTopFidelity,veilreachTileBottomFidelity,prepareAtlas,veilreachAtlasStorageBytes,
  encodeVeilreachContour,decodeVeilreachContour,prepareFocusedAtlas,veilreachDetailFocus,
  veilreachDetailRefresh,veilreachVisibleNative,veilreachCliffFidelity,veilreachCliffPatch,veilreachSectionShell,VEILREACH_CONTOUR_CACHE_MAX_BYTES} from '../src/veilreach/distance.mjs';
const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
const verts=rows=>rows.reduce((n,r)=>n+r.values.length/9,0);
const sameMap=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.get(k)===v);
const axes=[[1,2],[0,2],[0,1]];
// Compare the full interior exposed-face set, not just height statistics.
// Exclude the deliberate seam collar and its connecting faces.
function compareInterior(terrain,cx,cz,rows){
  const x0=cx*16,z0=cz*16;
  const inside=(x,z)=>x>=x0+1&&x<x0+15&&z>=z0+1&&z<z0+15;
  const actual=new Map(),expected=new Map();
  const add=(m,key)=>m.set(key,(m.get(key)??0)+1);
  for(const {values:v} of rows)for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
    const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
    const norm=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const axis=norm.findIndex(n=>n!==0),plane=p[axis],[u,w]=axes[axis];
    if(axis===0&&(plane<=x0+1||plane>=x0+15)||axis===2&&(plane<=z0+1||plane>=z0+15))continue;
    for(let j=Math.min(p[u],q[u],r[u]);j<Math.max(p[u],q[u],r[u]);j++)
      for(let k=Math.min(p[w],q[w],r[w]);k<Math.max(p[w],q[w],r[w]);k++){
        const pos=[];pos[axis]=plane;pos[u]=j;pos[w]=k;
        if(!inside(pos[0],pos[2]))continue;
        add(actual,[axis,Math.sign(norm[axis]),...pos].join(','));
      }
  }
  for(let x=x0+1;x<x0+15;x++)for(let z=z0+1;z<z0+15;z++){
    const span=terrain.rockSpan(x,z);if(!span)continue;
    for(let y=span.minY;y<=span.maxY;y++){
      if(!terrain.rock(x,y,z))continue;
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const p=[x,y,z],n=p.slice();n[axis]+=sign;
        if(axis!==1&&!inside(n[0],n[2]))continue;
        if(terrain.rock(...n))continue;
        p[axis]+=Number(sign>0);
        add(expected,[axis,sign,...p].join(','));
      }
    }
  }
  assert.ok(expected.size>0);
  assert.equal(actual.size,expected.size);
  for(const [key,n] of expected){assert.equal(n,1);assert.equal(actual.get(key),1,key);}
  return expected.size;
}

test('native shell exact interior faces on signed split-volume source and bounded rejection',()=>{
  const terrain={
    rockSpan:(x,z)=>({minY:75+((x+z)&1),maxY:100+((x*3+z*2)&7)}),
    rock(x,y,z){const s=this.rockSpan(x,z);return y>=s.minY&&y<=s.maxY&&y!==90?BLOCK.STONE:0;},
    vegetationCells:()=>[],treeSample:()=>null,treeRepresentative:()=>false
  };
  const cx=-2,cz=1,old=finish(chunkMesh(terrain,cx,cz,4,new Map(),{foliageGrid:16,stepAt:()=>4}));
  const original=JSON.stringify(old),next=finish(veilreachNativeShell(terrain,cx,cz,old));
  assert.ok(next);
  const faces=compareInterior(terrain,cx,cz,next);
  assert.ok(sameMap(veilreachEdgeFaces(old,cx,cz),veilreachEdgeFaces(next,cx,cz)));
  assert.ok(veilreachTileTopFidelity(terrain,cx,cz,next).error<veilreachTileTopFidelity(terrain,cx,cz,old).error);
  assert.ok(veilreachTileBottomFidelity(terrain,cx,cz,next).error<veilreachTileBottomFidelity(terrain,cx,cz,old).error);
  assert.equal(finish(veilreachNativeShell(terrain,cx,cz,old,600)),null);
  assert.equal(JSON.stringify(old),original);
  console.log(JSON.stringify({syntheticFaces:faces,oldVertices:verts(old),newVertices:verts(next)}));
});

test('native shell uses absolute signed world coordinates, nonperiodic source and exact greedy coverage',()=>{
  // The former periodic test used moduli dividing 16, which masked a
  // missing world-Z origin. Nonperiodic geology catches it directly.
  const mod=(a,n)=>(a%n+n)%n;
  const terrain={
    rockSpan:(x,z)=>({minY:70+mod(x*2+z*3,7),maxY:100+mod(x*3+z*5,11)}),
    rock(x,y,z){const s=this.rockSpan(x,z);return y>=s.minY&&y<=s.maxY&&y!==89+mod(z,3)?
      y===s.maxY?BLOCK.GRASS:y===s.minY?BLOCK.DEEPSTONE:BLOCK.STONE:0;},
    vegetationCells:()=>[],treeSample:()=>null,treeRepresentative:()=>false
  };
  let faces=0;
  for(const [cx,cz] of [[-2,1],[2,-3]]){
    const old=finish(chunkMesh(terrain,cx,cz,4,new Map(),{foliageGrid:16,stepAt:()=>4}));
    const next=finish(veilreachNativeShell(terrain,cx,cz,old));
    assert.ok(next);
    faces+=compareInterior(terrain,cx,cz,next);
    assert.ok(sameMap(veilreachEdgeFaces(old,cx,cz),veilreachEdgeFaces(next,cx,cz)));
  }
  let masks=0;
  for(let bits=1;bits<65536;bits+=31){
    const input=[];
    for(let i=0;i<16;i++)if(bits&(1<<i))input.push([Math.floor(i/4),i%4,Math.floor(i/4)+1,i%4+1]);
    const unchanged=JSON.stringify(input),out=veilreachShellRectangles(input);
    let actual=0;
    for(const [u,v,w,h] of out)for(let x=u;x<w;x++)for(let z=v;z<h;z++){
      const bit=1<<(x*4+z);assert.equal(actual&bit,0);actual|=bit;
    }
    assert.equal(actual,bits);assert.equal(JSON.stringify(input),unchanged);assert.ok(out.length<=input.length);
    masks++;
  }
  assert.equal(masks,2115);
  console.log(JSON.stringify({signedNonperiodicFaces:faces,exactMaskCovers:masks}));
});

// Independent exact per-unit appearance census. UV is affine on each
// original quad; reconstruct its value at each unit face center.
function appearanceCells(row){
  const m=new Map(),v=row.values;
  for(let i=0;i<v.length;i+=54){
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
    const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const axis=n.findIndex(k=>k!==0),[u,w]=axes[axis],plane=p[axis];
    const loU=Math.min(p[u],q[u],r[u]),hiU=Math.max(p[u],q[u],r[u]);
    const loV=Math.min(p[w],q[w],r[w]),hiV=Math.max(p[w],q[w],r[w]);
    const color=v.slice(i+3,i+6),tag=v[i+8];
    const sample=(a,b,k)=>{
      // Solve the affine map from the first triangle's two edge vectors.
      const det=(q[u]-p[u])*(r[w]-p[w])-(q[w]-p[w])*(r[u]-p[u]);
      const aa=((a-p[u])*(r[w]-p[w])-(b-p[w])*(r[u]-p[u]))/det;
      const bb=((q[u]-p[u])*(b-p[w])-(q[w]-p[w])*(a-p[u]))/det;
      const value=v[i+k]+aa*(v[i+9+k]-v[i+k])+bb*(v[i+18+k]-v[i+k]);
      // Canonical UV is integral/half-integral here. Normalize only floating
      // arithmetic noise in the independent barycentric reconstruction.
      assert.ok(Math.abs(value*2-Math.round(value*2))<1e-8);
      return Math.round(value*2)/2;
    };
    for(let a=loU;a<hiU;a++)for(let b=loV;b<hiV;b++){
      const k=[axis,Math.sign(n[axis]),plane,a,b,tag,...color,
        sample(a+.5,b+.5,6),sample(a+.5,b+.5,7)].join('|');
      m.set(k,(m.get(k)??0)+1);
    }
  }
  return m;
}
test('lossless atlas compaction preserves exact unit appearance and duplicate multiplicity',()=>{
  const terrain={rockSpan:()=>({minY:80,maxY:82}),
    rock:(x,y,z)=>y>=80&&y<=82?BLOCK.STONE:0,
    vegetationCells:()=>[],treeSample:()=>null,treeRepresentative:()=>false};
  const rows=finish(chunkMesh(terrain,-2,1,1,new Map()));
  assert.ok(rows.length);
  let cells=0;
  for(const row of rows){
    const before=appearanceCells(row),next=veilreachCompactRow(row);
    assert.ok(sameMap(before,appearanceCells(next)));
    const duplicate={...row,values:[...row.values,...row.values]};
    assert.ok(sameMap(appearanceCells(duplicate),appearanceCells(veilreachCompactRow(duplicate))));
    cells+=before.size;
  }
  assert.ok(cells>0);
  console.log(JSON.stringify({syntheticAppearanceCells:cells}));
});


function sectionPatch(row){
  const {minY,maxY}=runtimeSectionBounds(row.section);
  return {lo:[row.cx*16+1,minY+1,row.cz*16+1],hi:[row.cx*16+15,maxY,row.cz*16+15]};
}
function patchFace(key,patch,strict=false){
  const [axis,sign,plane,a,b]=key.split('|').slice(0,5).map(Number),[u,w]=axes[axis];
  return (strict?plane>patch.lo[axis]&&plane<patch.hi[axis]:plane>=patch.lo[axis]&&plane<=patch.hi[axis])&&
    a>=patch.lo[u]&&a<patch.hi[u]&&b>=patch.lo[w]&&b<patch.hi[w];
}
function checkSection(terrain,old,next){
  const patch=next.nativeCliffPatch??sectionPatch(next),a=appearanceCells(old),b=appearanceCells(next);
  // All old material/UV/geometry outside the six-sided patch is exact,
  // including every external section seam and all vegetation.
  const protectedFace=k=>[516,530].includes(Number(k.split('|')[5]))||!patchFace(k,patch);
  const filter=m=>new Map([...m].filter(([k])=>protectedFace(k)));
  const before=filter(a);assert.ok(sameMap(before,filter(b)),next.key+' outside patch');
  const actual=new Map(),expected=new Map();
  for(const [k,n] of b){
    if(protectedFace(k)||!patchFace(k,patch,true))continue;
    const face=k.split('|').slice(0,5).join('|');
    actual.set(face,(actual.get(face)??0)+n);
  }
  const inside=p=>p.every((v,i)=>v>=patch.lo[i]&&v<patch.hi[i]);
  let sourceCells=0;
  for(let x=patch.lo[0];x<patch.hi[0];x++)for(let y=patch.lo[1];y<patch.hi[1];y++)
    for(let z=patch.lo[2];z<patch.hi[2];z++){
      if(!terrain.rock(x,y,z))continue;sourceCells++;
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const p=[x,y,z],n=p.slice();n[axis]+=sign;
        if(!inside(n)||terrain.rock(...n))continue;
        const [u,w]=axes[axis];p[axis]+=Number(sign>0);
        expected.set([axis,sign,p[axis],p[u],p[w]].join('|'),1);
      }
    }
  assert.ok(sameMap(actual,expected),next.key+' exact internal exposed faces');
  return {faces:expected.size,sourceCells,protectedFaces:before.size};
}
test('section-local wide native shell preserves complete ownership and six-sided boundaries',async()=>{
  const root=process.env.VEILREACH_SHELL_REFERENCE;
  assert.ok(root,'exact reference checkout required');
  const {resolve}=await import('node:path'),{pathToFileURL}=await import('node:url');
  const {execFileSync}=await import('node:child_process');
  assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),'e09a6b934680c7e4729d42719de907c66ef8c980');
  const old=await import(pathToFileURL(resolve(root,'src/veilreach/distance.mjs')).href);
  const gen=await import(pathToFileURL(resolve(root,'src/veilreach/generation.mjs')).href);
  const bundle=rows=>{const m=new Map();for(const r of rows){const k=r.cx+','+r.cz;if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return m;};
  let partial=0,full=0,faces=0,sourceCells=0,protectedFaces=0,appearanceChecks=0;
  const fixtures=[[104,184,56,7],[88,184,88,6],[24,184,88,1],[56,120,40,7],[8,104,8,4],[40,120,24,9]];
  for(const [x,feet,z,minTiles] of fixtures){
    const terrain=createSkylands(180,VEILREACH_SOURCE_V2),prior=gen.createSkylands(180,gen.VEILREACH_SOURCE_V2);
    const start=performance.now(),before=finish(old.prepareAtlas(prior,x,z,undefined,feet,{})),beforeMs=performance.now()-start;
    const stats={},now=performance.now(),after=finish(prepareAtlas(terrain,x,z,undefined,feet,stats)),afterMs=performance.now()-now;
    const a=bundle(before),b=bundle(after),keys=new Set(after.map(r=>r.key)),changed=[];
    assert.equal(keys.size,after.length);
    for(const r of before)assert.ok(keys.has(r.key),r.key);
    assert.ok(verts(after)<=36864&&veilreachAtlasStorageBytes(verts(after))<=884736);
    for(const [key,previous] of a){
      const next=b.get(key);assert.ok(next);
      const [cx,cz]=key.split(',').map(Number);
      if(JSON.stringify(previous)===JSON.stringify(next))continue;
      assert.ok(sameMap(veilreachEdgeFaces(previous,cx,cz),veilreachEdgeFaces(next,cx,cz)),key+' exterior');
      const roots=veilreachRootContacts(terrain,cx,cz,next);
      for(const [k,v] of veilreachRootContacts(terrain,cx,cz,previous))assert.ok(roots.has(k)&&(!v||roots.get(k)),k);
      const top=veilreachTileTopFidelity(terrain,cx,cz,previous),t=veilreachTileTopFidelity(terrain,cx,cz,next);
      const bottom=veilreachTileBottomFidelity(terrain,cx,cz,previous),d=veilreachTileBottomFidelity(terrain,cx,cz,next);
      for(const metric of ['missing','phantom','severe','error']){
        assert.ok(t[metric]<=top[metric],key+' top '+metric);assert.ok(d[metric]<=bottom[metric],key+' bottom '+metric);
      }
      if(next.some(r=>r.nativeShell)){
        assert.ok(next.every(r=>r.nativeShell));
        const f=compareInterior(terrain,cx,cz,next);faces+=f;full++;changed.push({key,full:true,faces:f});
        continue;
      }
      for(const r of previous){
        const n=next.find(s=>s.key===r.key);assert.ok(n);
        if(n.nativeSectionShell){
          const c=checkSection(terrain,r,n);faces+=c.faces;sourceCells+=c.sourceCells;protectedFaces+=c.protectedFaces;
          partial++;changed.push({key,section:n.section,...c,verticesBefore:verts([r]),verticesAfter:verts([n])});
        }else if(JSON.stringify(r.values)!==JSON.stringify(n.values)){
          const cells=appearanceCells(r);assert.ok(sameMap(cells,appearanceCells(n)),r.key+' full appearance');appearanceChecks+=cells.size;
        }
      }
    }
    assert.equal(new Set(changed.map(c=>c.key)).size,changed.length);
    assert.equal(changed.length,(stats.sectionShellAccepted??0)+(stats.nativeShellAccepted??0));
    assert.ok(changed.length>=minTiles,JSON.stringify({x,feet,z,changed,stats}));
    assert.ok((stats.sectionShellAttempts??0)<=16&&(stats.nativeShellAttempts??0)<=8);
    assert.ok(!(stats.sectionShellAccepted&&stats.nativeShellAttempts),'full fallback only for empty section plan');
    console.log(JSON.stringify({anchor:[x,feet,z],beforeOwners:before.length,afterOwners:after.length,beforeVertices:verts(before),afterVertices:verts(after),beforeMs,afterMs,stats,changed}));
  }
  assert.ok(partial>=33&&full>=1);
  assert.ok(faces>0&&sourceCells>0&&protectedFaces>0&&appearanceChecks>0);
  console.log(JSON.stringify({partial,full,exactNativeInteriorFaces:faces,sourceCells,protectedFaces,appearanceChecks}));
});

test('late detail focus and cached contour preserve exact geometry while following actual approach stations',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2),anchor={x:8,z:8,feet:104};
  const stations=[{x:17.9961,z:12.471,feet:127.6877},{x:31.4886,z:21.7027,feet:127.6877}];
  let cache=null,late=null,reads=0;
  const work=prepareAtlas(terrain,anchor.x,anchor.z,undefined,anchor.feet,{},()=>{reads++;return late;},c=>cache=c);
  assert.equal(work.next().done,false);
  assert.equal(reads,0);
  late=anchor;
  const initial=finish(work);assert.equal(reads,1);assert.ok(cache);
  assert.ok(cache.data.byteLength>0&&cache.data.byteLength<=VEILREACH_CONTOUR_CACHE_MAX_BYTES);
  const base=finish(decodeVeilreachContour(cache)),round=finish(encodeVeilreachContour(base));
  assert.ok(round);assert.deepEqual(new Uint8Array(round.data),new Uint8Array(cache.data));
  assert.deepEqual(round.owners,cache.owners);
  const cacheBefore=new Uint8Array(cache.data).slice();
  const toOwners=rows=>rows.map(row=>({...runtimeSectionBounds(row.section),key:row.key,cx:row.cx,cz:row.cz,
    count:row.values.length/9,nativeShell:Boolean(row.nativeShell||row.nativeSectionShell)}));
  assert.equal(veilreachDetailRefresh(anchor,stations[0],true,true),false);
  assert.equal(veilreachDetailRefresh(anchor,stations[0],false,false),false);
  assert.equal(veilreachDetailRefresh(anchor,stations[0],false,true),true);
  assert.equal(veilreachDetailFocus(anchor,{x:1000,z:8,feet:104}),anchor);
  let compared=0;
  for(const [i,pose] of stations.entries()){
    const focus=veilreachDetailFocus(anchor,pose),stats={};
    assert.deepEqual(focus,i===0?{x:24,z:8,feet:120}:{x:24,z:24,feet:120});
    const fresh=finish(prepareAtlas(terrain,8,8,undefined,104,{},()=>focus));
    const next=finish(prepareFocusedAtlas(terrain,8,8,undefined,104,stats,cache,()=>focus));
    assert.equal(stats.contourCacheReuses,1);assert.equal(stats.columnCacheMisses,undefined);
    assert.equal(next.length,fresh.length);
    for(let j=0;j<next.length;j++){
      const a=next[j],b=fresh[j];
      assert.equal(a.key,b.key);assert.equal(a.values.length,b.values.length);
      assert.equal(Boolean(a.nativeSectionShell),Boolean(b.nativeSectionShell));
      assert.ok(a.values.every((v,k)=>v===b.values[k]),a.key+' cached versus fresh');
      compared+=a.values.length;
    }
    assert.ok(initial.every(row=>next.some(n=>n.key===row.key)));
    assert.ok(verts(next)<=36864&&veilreachAtlasStorageBytes(verts(next))<=884736);
    const owners=toOwners(next),before=veilreachVisibleNative(toOwners(initial),new Set(),pose),visible=veilreachVisibleNative(owners,new Set(),pose);
    assert.equal(before.nearTiles,4);assert.equal(visible.nearTiles,5);
    const masked=new Set(owners.filter(o=>o.nativeShell).map(o=>o.key));
    const hidden=veilreachVisibleNative(owners,masked,pose);
    assert.equal(hidden.nearTiles,0);assert.equal(hidden.sections,0);assert.equal(hidden.masked,visible.sections);
    assert.deepEqual(new Uint8Array(cache.data),cacheBefore);
    console.log(JSON.stringify({focus,pose,cacheBytes:cache.data.byteLength,visible,stats,vertices:verts(next)}));
  }
  assert.equal(veilreachVisibleNative(toOwners(initial),new Set(),null).nearTiles,0);
  const malformed={...base[0],values:base[0].values.slice()};malformed.values[6]+=.125;
  assert.equal(finish(encodeVeilreachContour([malformed])),null);
  assert.ok(compared>0);console.log(JSON.stringify({exactCachedScalars:compared,cacheBytes:cache.data.byteLength}));
});

test('masked owner budget is redirected to exact native cliff sections including wall-only slabs',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const fixtures=[
    {anchor:[8,8,120],focus:{x:24,z:24,feet:120},mask:['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6'],floor:2,gain:848,wallOnly:true},
    {anchor:[40,24,120],focus:{x:40,z:24,feet:120},mask:['sky:2,1,6','sky:1,1,6','sky:2,0,6','sky:2,2,6'],floor:5,gain:1522}
  ];
  let totalFaces=0,totalGain=0,totalProtected=0,admitted=0;
  for(const {anchor,focus,mask,floor,gain,wallOnly} of fixtures){
    let cache;const [x,z,feet]=anchor;
    finish(prepareAtlas(terrain,x,z,undefined,feet,{},()=>focus,c=>cache=c));
    assert.ok(cache);
    const base=finish(decodeVeilreachContour(cache)),byKey=new Map(base.map(r=>[r.key,r]));
    const cacheBytes=new Uint8Array(cache.data).slice();
    const masked=new Set(mask),stats={};
    const next=finish(prepareFocusedAtlas(terrain,x,z,undefined,feet,stats,cache,()=>({...focus,masked})));
    const nextByKey=new Map(next.map(r=>[r.key,r]));
    assert.equal(next.length,base.length);assert.equal(nextByKey.size,byKey.size);
    for(const r of base)assert.ok(nextByKey.has(r.key),r.key);
    for(const key of masked){assert.ok(byKey.has(key));assert.deepEqual(nextByKey.get(key),byKey.get(key),key+' exact proxy fallback');}
    assert.ok(verts(next)<=36864&&veilreachAtlasStorageBytes(verts(next))<=884736);
    const changed=next.filter(r=>r.nativeSectionShell);
    assert.ok(changed.length>=floor);
    assert.equal(stats.sectionShellPhysicalSkipped,masked.size);
    assert.equal(stats.sectionShellCliffAccepted,changed.length);
    assert.ok(stats.sectionShellCliffReduction>=gain);
    for(const row of changed){
      assert.ok(!masked.has(row.key));
      const old=byKey.get(row.key),before=veilreachCliffFidelity(terrain,old),after=veilreachCliffFidelity(terrain,row);
      assert.ok(before.error>0);
      if(row.nativeCliffPatch){
        assert.equal(veilreachCliffFidelity(terrain,row,row.nativeCliffPatch).error,0);
        assert.ok(after.missing<=before.missing&&after.phantom<=before.phantom&&after.duplicate<=before.duplicate);
      }else assert.equal(after.error,0);
      assert.equal(row.nativeCliffGain,before.error-after.error);
      const c=checkSection(terrain,old,row);
      totalFaces+=c.faces;totalProtected+=c.protectedFaces;totalGain+=row.nativeCliffGain;admitted++;
      const oldTile=base.filter(r=>r.cx===row.cx&&r.cz===row.cz);
      const newTile=next.filter(r=>r.cx===row.cx&&r.cz===row.cz);
      assert.ok(sameMap(veilreachEdgeFaces(oldTile,row.cx,row.cz),veilreachEdgeFaces(newTile,row.cx,row.cz)));
      const roots=veilreachRootContacts(terrain,row.cx,row.cz,newTile);
      for(const [k,v] of veilreachRootContacts(terrain,row.cx,row.cz,oldTile))assert.ok(roots.has(k)&&(!v||roots.get(k)),k);
      for(const metric of ['missing','phantom','severe','error']){
        assert.ok(veilreachTileTopFidelity(terrain,row.cx,row.cz,newTile)[metric]<=veilreachTileTopFidelity(terrain,row.cx,row.cz,oldTile)[metric]);
        assert.ok(veilreachTileBottomFidelity(terrain,row.cx,row.cz,newTile)[metric]<=veilreachTileBottomFidelity(terrain,row.cx,row.cz,oldTile)[metric]);
      }
    }
    const owners=next.map(r=>({...runtimeSectionBounds(r.section),key:r.key,cx:r.cx,cz:r.cz,count:r.values.length/9,nativeShell:Boolean(r.nativeSectionShell||r.nativeShell),nativeCliffGain:r.nativeCliffGain??0}));
    const visible=veilreachVisibleNative(owners,masked,focus);
    assert.equal(visible.cliffSections,changed.length);assert.equal(visible.cliffGain,stats.sectionShellCliffReduction);
    const subsequentlyMasked=new Set([...masked,...changed.map(r=>r.key)]);
    assert.equal(veilreachVisibleNative(owners,subsequentlyMasked,focus).nearCliffGain,0);
    assert.deepEqual(new Uint8Array(cache.data),cacheBytes);
    console.log(JSON.stringify({anchor,mask,stats,visible,vertices:verts(next),changed:changed.map(r=>({key:r.key,gain:r.nativeCliffGain}))}));
    if(wallOnly){
      const unmaskedStats={},unmasked=finish(prepareFocusedAtlas(terrain,x,z,undefined,feet,unmaskedStats,cache,()=>({...focus,masked:new Set()})));
      assert.ok(unmaskedStats.sectionShellCliffOnly>=1,'side walls with no height improvement must qualify');
      assert.ok(verts(unmasked)<=36864);
      const key='sky:2,2,4',row=unmasked.find(r=>r.key===key);
      assert.ok(row?.nativeCliffGain>0);assert.equal(veilreachCliffFidelity(terrain,row).error,0);
      checkSection(terrain,byKey.get(key),row);
      console.log(JSON.stringify({wallOnly:unmaskedStats.sectionShellCliffOnly,key,gain:row.nativeCliffGain}));
    }
  }
  assert.ok(admitted>=7&&totalGain>=2370&&totalFaces>0&&totalProtected>0);
  console.log(JSON.stringify({admitted,totalGain,totalFaces,totalProtected}));
});

test('budget-refused full cliff becomes an exact smaller source prism without changing surrounding appearance',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2),anchor=[40,24,120],focus={x:40,z:24,feet:120};
  const [x,z,feet]=anchor,mask=new Set(['sky:2,1,6','sky:1,1,6','sky:2,0,6','sky:2,2,6']);
  let cache;finish(prepareAtlas(terrain,x,z,undefined,feet,{},()=>focus,c=>cache=c));
  assert.ok(cache);
  const bytes=new Uint8Array(cache.data).slice(),base=finish(decodeVeilreachContour(cache)),stats={};
  const next=finish(prepareFocusedAtlas(terrain,x,z,undefined,feet,stats,cache,()=>({...focus,masked:mask})));
  const byKey=new Map(base.map(r=>[r.key,r])),after=new Map(next.map(r=>[r.key,r]));
  assert.equal(after.size,byKey.size);
  for(const k of byKey.keys())assert.ok(after.has(k));
  for(const k of mask)assert.deepEqual(after.get(k),byKey.get(k));
  const key='sky:1,1,4',row=after.get(key),old=byKey.get(key);
  assert.ok(row?.nativeCliffPatch);
  assert.deepEqual(row.nativeCliffPatch,veilreachCliffPatch(terrain,old,focus));
  const previous=base.filter(r=>r.cx===old.cx&&r.cz===old.cz);
  // The available budget for the smaller transaction is strictly below the
  // full section's cost. Reconstruct the exact smaller result independently.
  const limit=row.values.length/9;
  assert.equal(finish(veilreachSectionShell(terrain,old.cx,old.cz,previous,old.section,limit)),null);
  const again=finish(veilreachSectionShell(terrain,old.cx,old.cz,previous,old.section,36864,row.nativeCliffPatch));
  assert.ok(again);assert.deepEqual(again.values,row.values);
  assert.equal(finish(veilreachSectionShell(terrain,old.cx,old.cz,previous,old.section,36864,{lo:[old.cx*16,85,17],hi:[28,99,31]})),null);
  const proof=checkSection(terrain,old,row);
  assert.ok(proof.faces>0&&proof.protectedFaces>0&&proof.sourceCells>0);
  assert.equal(veilreachCliffFidelity(terrain,row,row.nativeCliffPatch).error,0);
  assert.ok(veilreachCliffFidelity(terrain,old,row.nativeCliffPatch).error>0);
  const native=next.filter(r=>r.nativeSectionShell);
  assert.ok(native.length>=6&&stats.cliffPatchAccepted>=1&&stats.sectionShellCliffReduction>=1649);
  assert.ok(native.some(r=>r.nativeCliffPatch)&&stats.cliffPatchGain>=127);
  for(const k of ['sky:2,1,5','sky:2,0,5','sky:2,2,5','sky:1,2,6','sky:3,0,6'])assert.ok(after.get(k)?.nativeSectionShell,k);
  for(const r of native){
    const prior=byKey.get(r.key),b=veilreachCliffFidelity(terrain,prior),a=veilreachCliffFidelity(terrain,r);
    assert.ok(a.missing<=b.missing&&a.phantom<=b.phantom&&a.duplicate<=b.duplicate);
    assert.equal(r.nativeCliffGain,b.error-a.error);
    checkSection(terrain,prior,r);
    const p=base.filter(q=>q.cx===r.cx&&q.cz===r.cz),n=next.filter(q=>q.cx===r.cx&&q.cz===r.cz);
    assert.ok(sameMap(veilreachEdgeFaces(p,r.cx,r.cz),veilreachEdgeFaces(n,r.cx,r.cz)));
    const roots=veilreachRootContacts(terrain,r.cx,r.cz,n);
    for(const [k,v] of veilreachRootContacts(terrain,r.cx,r.cz,p))assert.ok(roots.has(k)&&(!v||roots.get(k)),k);
    for(const metric of ['missing','phantom','severe','error']){
      assert.ok(veilreachTileTopFidelity(terrain,r.cx,r.cz,n)[metric]<=veilreachTileTopFidelity(terrain,r.cx,r.cz,p)[metric]);
      assert.ok(veilreachTileBottomFidelity(terrain,r.cx,r.cz,n)[metric]<=veilreachTileBottomFidelity(terrain,r.cx,r.cz,p)[metric]);
    }
  }
  assert.ok(verts(next)<=36864&&veilreachAtlasStorageBytes(verts(next))<=884736);
  assert.deepEqual(new Uint8Array(cache.data),bytes);
  console.log(JSON.stringify({key,proof,patch:row.nativeCliffPatch,vertices:verts(next),limit,stats}));
});
