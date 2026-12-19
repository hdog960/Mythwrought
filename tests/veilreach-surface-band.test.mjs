import assert from 'node:assert/strict';
import test from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {chunkMesh,veilreachSurfaceBandColumn,veilreachTileTopFidelity,veilreachEdgeFaces,veilreachRootContacts,prepareAtlas,prepareAtlasContour,veilreachAtlasStorageBytes,veilreachTileBottomFidelity} from '../src/veilreach/distance.mjs';
const finish=g=>{let r;do{r=g.next();}while(!r.done);return r.value;};
const vertices=rows=>rows.reduce((n,r)=>n+r.values.length/9,0);
function column(lo,hi,id,holes=[]){
  const values=new Uint16Array(257);
  for(let y=lo;y<=hi;y++)values[y]=id;
  for(const y of holes)values[y]=0;
  return {values,minY:lo,maxY:hi};
}
test('surface band preserves fine rim and deep source voids; never bridges disjoint spans',()=>{
  const fine=column(40,90,3,[81]),coarse=column(25,75,2,[50]);
  const result=veilreachSurfaceBandColumn(fine,coarse);
  assert.equal(result.minY,25);assert.equal(result.maxY,90);
  assert.deepEqual([result.values[30],result.values[50],result.values[66],result.values[67],result.values[81],result.values[90]],[2,0,2,3,0,3]);
  assert.equal(fine.values[30],0);assert.equal(coarse.values[67],2);
  const separate=column(80,100,3);assert.equal(veilreachSurfaceBandColumn(separate,coarse),separate);
  const empty=column(257,19,3);assert.equal(veilreachSurfaceBandColumn(empty,coarse),empty);
  assert.throws(()=>veilreachSurfaceBandColumn(fine,coarse,0));
});
const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
for(const [cx,cz,coarse,fine,grid] of [[3,3,4,1,16],[-39,-123,4,1,16],[-118,25,8,2,48],[-36,-122,8,2,48],[2,2,4,1,16]])
test('surface band retains source top fidelity at '+cx+','+cz,()=>{
  const original=finish(chunkMesh(terrain,cx,cz,coarse,new Map(),{foliageGrid:grid,stepAt:()=>coarse}));
  const opt={foliageGrid:grid,stepAt:(x,z)=>x===cx&&z===cz?fine:coarse,interiorBaseStep:coarse};
  const full=finish(chunkMesh(terrain,cx,cz,fine,new Map(),opt));
  const band=finish(chunkMesh(terrain,cx,cz,fine,new Map(),{...opt,surfaceBand:8}));
  const before=veilreachTileTopFidelity(terrain,cx,cz,original),after=veilreachTileTopFidelity(terrain,cx,cz,band);
  assert.deepEqual(after,veilreachTileTopFidelity(terrain,cx,cz,full));
  assert.ok(after.score<before.score&&after.missing<=before.missing&&after.phantom<=before.phantom&&after.severe<=before.severe);
  assert.ok(vertices(band)<vertices(full));
  const e=veilreachEdgeFaces(original,cx,cz),b=veilreachEdgeFaces(band,cx,cz);
  assert.equal(e.size,b.size);assert.ok([...e].every(([k,n])=>b.get(k)===n));
  assert.ok(original.every(row=>band.some(r=>r.key===row.key)));
  const roots=veilreachRootContacts(terrain,cx,cz,original),newRoots=veilreachRootContacts(terrain,cx,cz,band);
  for(const [key,grounded] of roots)assert.ok(newRoots.has(key)&&(!grounded||newRoots.get(key)));
});



/* S26 exact allocation remains at a6f15043058c7f7b5971fe925087a2af9aa222d2.
 * The optimized S26 policy must independently retain the V4 floors and qualify
 * all owner keys and both vertical surfaces against the protected reference. */
function raster(terrain,rows,camera){
  const [px,,pz]=camera,top=new Map(),bottom=new Map();
  for(const {values:v} of rows)for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const x=v[i],y=v[i+1],z=v[i+2];
    if(v[i+10]!==y||v[i+19]!==y)continue;
    const ny=(v[i+11]-z)*(v[i+18]-x)-(v[i+9]-x)*(v[i+20]-z);
    if(!ny)continue;
    const xs=[],zs=[];
    for(let j=0;j<6;j++){xs.push(v[i+j*9]);zs.push(v[i+j*9+2]);}
    const map=ny>0?top:bottom;
    for(let a=Math.min(...xs);a<Math.max(...xs);a++)
      for(let b=Math.min(...zs);b<Math.max(...zs);b++){
        if(Math.hypot(a+.5-px,b+.5-pz)>96)continue;
        const key=a+','+b;
        map.set(key,ny>0?Math.max(y,map.get(key)??-Infinity):Math.min(y,map.get(key)??Infinity));
      }
  }
  const bins=()=>Array.from({length:3},()=>({missing:0,phantom:0,errors:[]}));
  const a=bins(),b=bins();
  for(let x=Math.floor(px)-96;x<=Math.floor(px)+96;x++)
    for(let z=Math.floor(pz)-96;z<=Math.floor(pz)+96;z++){
      const d=Math.hypot(x+.5-px,z+.5-pz);
      if(d>96)continue;
      const i=Math.min(2,Math.floor(d/32)),span=terrain.rockSpan(x,z),key=x+','+z;
      for(const [bin,native,proxy] of [[a[i],span?span.maxY+1:undefined,top.get(key)],
        [b[i],span?.minY,bottom.get(key)]]){
        if(native===undefined){if(proxy!==undefined)bin.phantom++;}
        else if(proxy===undefined)bin.missing++;
        else bin.errors.push(Math.abs(proxy-native));
      }
    }
  const metrics=bins=>bins.map(({missing,phantom,errors})=>{
    errors.sort((a,b)=>a-b);
    return {missing,phantom,compared:errors.length,severe:errors.filter(e=>e>=8).length,
      p95:errors.length?errors[Math.ceil(errors.length*.95)-1]:null,
      mean:errors.length?errors.reduce((n,e)=>n+e,0)/errors.length:null};
  });
  return {top:metrics(a),bottom:metrics(b),bottomMap:bottom};
}
function groups(rows){
  const m=new Map();
  for(const r of rows){const k=r.cx+','+r.cz;if(!m.has(k))m.set(k,[]);m.get(k).push(r);}
  return m;
}
test('optimized S26 preserves its exact contour and complete V4 allocation',async()=>{
  const fixtures=[
    {anchor:[104,184,56],camera:[106.68356,180.69947,64.31545],floor:189,keys:['sky:1,2,2']},
    {anchor:[88,184,88],camera:[55.24455,180.69947,94.82866],floor:184,keys:['sky:3,2,2','sky:3,2,3','sky:2,2,1','sky:1,0,4']},
    {anchor:[24,184,88],camera:[6.26221,180.69947,61.23195],floor:206,keys:[]},
    {anchor:[56,120,40],camera:[57.72001,117,38.91599],floor:188,keys:[]}
  ];
  const root=process.env.VEILREACH_V4_ROOT;
  let reference=null;
  if(root){
    const {resolve}=await import('node:path'),{pathToFileURL}=await import('node:url');
    const {execFileSync}=await import('node:child_process');
    assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),
      'f9d3da14dd11608bab83b7ca312cf3db68c5e06c');
    const dist=await import(pathToFileURL(resolve(root,'src/veilreach/distance.mjs')).href);
    const gen=await import(pathToFileURL(resolve(root,'src/veilreach/generation.mjs')).href);
    reference={dist,gen};
  }
  const parityRoot=process.env.VEILREACH_S26_ROOT;
  let parity=null;
  if(parityRoot){
    const {resolve}=await import('node:path'),{pathToFileURL}=await import('node:url');
    const {execFileSync}=await import('node:child_process');
    assert.equal(execFileSync('git',['-C',parityRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),'a6f15043058c7f7b5971fe925087a2af9aa222d2');
    parity={dist:await import(pathToFileURL(resolve(parityRoot,'src/veilreach/distance.mjs')).href),gen:await import(pathToFileURL(resolve(parityRoot,'src/veilreach/generation.mjs')).href)};
  }
  const failures=[];
  const check=(ok,message)=>{if(!ok)failures.push(message);};
  let accepted=0,nearImproved=0;
  for(const {anchor,camera,floor,keys:protectedKeys} of fixtures){
    const [x,feet,z]=anchor,stats={},label=x+','+z;
    const source=createSkylands(180,VEILREACH_SOURCE_V2);
    let baseline=null;
    if(reference){
      const {dist,gen}=reference;
      const t=gen.createSkylands(180,gen.VEILREACH_SOURCE_V2),s={};
      const start=performance.now(),rows=finish(dist.prepareAtlas(t,x,z,undefined,feet,s)),ms=performance.now()-start;
      baseline={rows,stats:s,ms,raster:raster(t,rows,camera)};
    }
    const start=performance.now(),rows=finish(prepareAtlas(source,x,z,undefined,feet,stats)),ms=performance.now()-start;
    const keys=new Set(rows.map(r=>r.key)),data=raster(source,rows,camera);
    check(keys.size===rows.length,label+' unique owners');
    check(keys.size>=floor,label+' owner floor');
    for(const key of protectedKeys)check(keys.has(key),label+' protected '+key);
    check((stats.middleAttempts??0)<=10,label+' middle attempts');
    check((stats.surfaceBandAttempts??0)<=4,label+' band attempts');
    check((stats.surfaceBandAccepted??0)<=(stats.surfaceBandAttempts??0),label+' band accepted attempts');
    let parityMs=null;
    if(parity){
      const t=parity.gen.createSkylands(180,parity.gen.VEILREACH_SOURCE_V2),ps={};
      const start=performance.now(),old=finish(parity.dist.prepareAtlas(t,x,z,undefined,feet,ps));parityMs=performance.now()-start;
      // S26 finishes at the contour. The signed shell checks cover the later detail pass.
      const contourStats={}, contourSource=createSkylands(180,VEILREACH_SOURCE_V2);
      const contour=finish(prepareAtlasContour(contourSource,x,z,undefined,feet,contourStats)).rows;
      if(!isDeepStrictEqual(contour,old)){
        const mismatch=contour.find((row,index)=>!isDeepStrictEqual(row,old[index]));
        assert.fail(label+' exact S26 contour at '+(mismatch?.key??'owner count'));
      }
      assert.deepEqual(contourStats,ps,label+' exact S26 allocation diagnostics');
    }
    check(vertices(rows)<=36864&&veilreachAtlasStorageBytes(vertices(rows))<=884736,label+' cap');
    accepted+=stats.surfaceBandAccepted??0;
    if(stats.surfaceBandAccepted)check(stats.surfaceBandErrorReduction>0,label+' positive band gain');
    const lost=[],edgeChanged=[],rootLost=[];
    if(baseline){
      for(const r of baseline.rows)if(!keys.has(r.key))lost.push(r.key);
      check(!lost.length,label+' V4 lost owners '+lost.join(','));
      const before=groups(baseline.rows),after=groups(rows);
      for(const [key,old] of before){
        const next=after.get(key)??[];
        const same=old.length===next.length&&old.every(r=>{
          const n=next.find(s=>s.key===r.key);
          return n&&r.values.length===n.values.length&&r.values.every((v,i)=>v===n.values[i]);
        });
        if(same)continue;
        const [cx,cz]=key.split(',').map(Number);
        const e=veilreachEdgeFaces(old,cx,cz),f=veilreachEdgeFaces(next,cx,cz);
        if(e.size!==f.size||[...e].some(([k,n])=>f.get(k)!==n))edgeChanged.push(key);
        const roots=veilreachRootContacts(source,cx,cz,old),now=veilreachRootContacts(source,cx,cz,next);
        for(const [k,grounded] of roots)if(!now.has(k)||grounded&&!now.get(k))rootLost.push(key+'|'+k);
      }
      check(!edgeChanged.length,label+' V4 exterior '+edgeChanged.join(','));
      check(!rootLost.length,label+' V4 root '+rootLost.join(','));
      for(const side of ['top','bottom'])for(let i=0;i<3;i++){
        const a=baseline.raster[side][i],b=data[side][i];
        for(const metric of ['missing','phantom','severe','p95','mean']){
          check(a[metric]===null?b[metric]===null:b[metric]!==null&&b[metric]<=a[metric]+1e-9,
            label+' '+side+' band '+i+' '+metric+' '+a[metric]+' -> '+b[metric]);
        }
        if(side==='top'&&i<2&&(b.severe<a.severe||b.mean<a.mean))nearImproved++;
      }
    }
    if(x===56&&z===40)for(const [px,pz] of [[71,107],[72,101],[72,107],[73,107]]){
      const native=source.rockSpan(px,pz)?.minY,proxy=data.bottomMap.get(px+','+pz);
      check(Number.isFinite(native)&&Number.isFinite(proxy)&&Math.abs(native-proxy)<8,
        label+' S26 bottom witness '+px+','+pz+' '+native+' / '+proxy);
    }
    console.log(JSON.stringify({anchor,reference:baseline?{owners:baseline.rows.length,vertices:vertices(baseline.rows),
      stats:baseline.stats,ms:baseline.ms,top:baseline.raster.top,bottom:baseline.raster.bottom}:null,
      candidate:{owners:keys.size,vertices:vertices(rows),bytes:veilreachAtlasStorageBytes(vertices(rows)),
        stats,ms,parityMs,top:data.top,bottom:data.bottom},lost,edgeChanged,rootLost}));
  }
  check(accepted===10,'exact S26 accepted transactions');
  if(reference)check(nearImproved>0,'at least one actual near/mid top band must improve over V4');
  assert.deepEqual(failures,[]);
});

test('optimized mesh exact signed authored, sparse and mixed-step parity',{skip:!process.env.VEILREACH_S26_ROOT},async()=>{
  const root=process.env.VEILREACH_S26_ROOT;
  assert.ok(root,'pinned S26 reference required');
  const {resolve}=await import('node:path'),{pathToFileURL}=await import('node:url');
  const old=await import(pathToFileURL(resolve(root,'src/veilreach/distance.mjs')).href);
  const gen=await import(pathToFileURL(resolve(root,'src/veilreach/generation.mjs')).href);
  const a=createSkylands(180,VEILREACH_SOURCE_V2),b=gen.createSkylands(180,gen.VEILREACH_SOURCE_V2);
  const edits=new Map([['3,2',{cells:new Map([['63,120,40',3],['62,120,40',0]]),columns:new Map([['63,40',[[120,3]]],['62,40',[[120,0]]]])}]]);
  for(const [cx,cz,step,grid] of [[3,2,1,0],[2,2,4,16],[-118,-18,4,48],[-39,-123,2,16],[4,6,2,48]]){
    const opt={foliageGrid:grid,stepAt:(x,z)=>x===cx&&z===cz?step:4};
    assert.deepEqual(finish(chunkMesh(a,cx,cz,step,edits,opt)),finish(old.chunkMesh(b,cx,cz,step,edits,opt)));
  }
});

test('surface band allowance is independent for successive runtime atlas rebuilds',()=>{
  const source=createSkylands(180,VEILREACH_SOURCE_V2),shared={};
  let totalAccepted=0,totalAttempts=0;
  for(const [x,feet,z,expected] of [[104,184,56,3],[88,184,88,3],[24,184,88,3],[56,120,40,1]]){
    const rows=finish(prepareAtlas(source,x,z,undefined,feet,shared));
    const fresh={},expectedRows=finish(prepareAtlas(source,x,z,undefined,feet,fresh));
    assert.deepEqual(rows,expectedRows,'shared telemetry must not change atlas geometry');
    assert.equal(fresh.surfaceBandAccepted,expected);
    assert.equal(fresh.surfaceBandAttempts,4);
    totalAttempts+=fresh.surfaceBandAttempts;
    totalAccepted+=fresh.surfaceBandAccepted;
    assert.equal(shared.surfaceBandAttempts,totalAttempts);
    assert.equal(shared.surfaceBandAccepted,totalAccepted);
    assert.ok(vertices(rows)<=36864&&veilreachAtlasStorageBytes(vertices(rows))<=884736);
    console.log(JSON.stringify({anchor:[x,feet,z],attempts:shared.surfaceBandAttempts,accepted:shared.surfaceBandAccepted,owners:rows.length,vertices:vertices(rows)}));
  }
  assert.equal(totalAttempts,16);
  assert.equal(totalAccepted,10);
});
