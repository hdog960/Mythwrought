// Fixed-camera native surface diagnostic. No GPU or world edits. Compare
// top-facing rock proxies to native source columns at identical recorded
// camera positions and atlas anchors; not a visual acceptance or FPS test.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=process.cwd();
const prior=resolve(process.env.VEILREACH_REFERENCE_ROOT??'');
const candidateOnly=process.env.VEILREACH_CANDIDATE_ONLY==='1';
if(!candidateOnly)assert.ok(process.env.VEILREACH_REFERENCE_ROOT&&prior!==root);
const expected='3242afb8b5a7b97086a9d79644634d0f8fb98d2a';
const sha=p=>execFileSync('git',['-C',p,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!candidateOnly)assert.equal(sha(prior),expected);
const fixtures=[
  {name:'orbit-east',camera:[106.68356,180.69947,64.31545],anchor:[104,184,56]},
  {name:'orbit-north',camera:[55.24455,180.69947,94.82866],anchor:[88,184,88]},
  {name:'orbit-west',camera:[6.26221,180.69947,61.23195],anchor:[24,184,88]},
  {name:'landing',camera:[57.72001,117,38.91599],anchor:[56,120,40]}
];
const load=async p=>{
  const gen=await import(pathToFileURL(resolve(p,'src/veilreach/generation.mjs')).href);
  const dist=await import(pathToFileURL(resolve(p,'src/veilreach/distance.mjs')).href);
  return {terrain:gen.createSkylands(180,gen.VEILREACH_SOURCE_V2),dist};
};
const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value};
const plantTags=new Set([516,530]);
function sample({terrain,dist},fixture){
  const [px,py,pz]=fixture.camera,[ax,ay,az]=fixture.anchor,stats={};
  const rows=finish(dist.prepareAtlas(terrain,ax,az,undefined,ay,stats));
  const top=new Map();
  const crop=(x,z)=>Math.hypot(x+.5-px,z+.5-pz)<=96;
  for(const row of rows){
    const v=row.values;
    assert.equal(v.length%54,0);
    for(let i=0;i<v.length;i+=54){
      if(plantTags.has(v[i+8]))continue;
      const x=v[i],y=v[i+1],z=v[i+2];
      if(v[i+10]!==y||v[i+19]!==y)continue;
      // Positive Y normal only. Exclude underside and vegetation.
      const ny=(v[i+11]-z)*(v[i+18]-x)-(v[i+9]-x)*(v[i+20]-z);
      if(ny<=0)continue;
      const xs=[],zs=[];
      for(let k=0;k<6;k++){xs.push(v[i+k*9]);zs.push(v[i+k*9+2]);}
      for(let x=Math.min(...xs);x<Math.max(...xs);x++)
        for(let z=Math.min(...zs);z<Math.max(...zs);z++){
          if(!crop(x,z))continue;
          const key=x+','+z;
          top.set(key,Math.max(top.get(key)??-Infinity,y));
        }
    }
  }
  const bins=Array.from({length:3},()=>({native:0,proxy:0,missing:0,phantom:0,errors:[]}));
  for(let x=Math.floor(px)-96;x<=Math.floor(px)+96;x++)
    for(let z=Math.floor(pz)-96;z<=Math.floor(pz)+96;z++){
      const d=Math.hypot(x+.5-px,z+.5-pz);
      if(d>96)continue;
      const b=bins[Math.min(2,Math.floor(d/32))],span=terrain.rockSpan(x,z);
      const native=span?.maxY;
      const proxy=top.get(x+','+z);
      if(Number.isFinite(native)){
        assert.ok(terrain.rock(x,native,z),'source top must be occupied');
        b.native++;
      }
      if(Number.isFinite(proxy))b.proxy++;
      if(Number.isFinite(native)&&!Number.isFinite(proxy))b.missing++;
      else if(!Number.isFinite(native)&&Number.isFinite(proxy))b.phantom++;
      else if(Number.isFinite(native)&&Number.isFinite(proxy))b.errors.push(Math.abs(proxy-native-1));
    }
  const result=bins.map((b,i)=>{
    const e=b.errors.sort((a,b)=>a-b);
    return {horizontalBand:[i*32,(i+1)*32],native:b.native,proxy:b.proxy,missing:b.missing,phantom:b.phantom,
      compared:e.length,meanAbs:e.length?e.reduce((a,b)=>a+b,0)/e.length:null,
      p95:e.length?e[Math.ceil(e.length*.95)-1]:null,atLeast4:e.filter(n=>n>=4).length,
      atLeast8:e.filter(n=>n>=8).length,max:e.length?e.at(-1):null};
  });
  const vertices=rows.reduce((n,r)=>n+r.values.length/9,0);
  assert.ok(vertices<=36864);
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
  return {vertices,owners:rows.length,bytes:dist.veilreachAtlasStorageBytes(vertices),stats,bands:result};
}
const before=candidateOnly?null:await load(prior),after=await load(root);
const report={prior:candidateOnly?'retained-run-46488969685':sha(prior),candidate:sha(root),seed:180,fixtures:[]};
for(const fixture of fixtures){
  const comparison={...fixture,...(before?{prior:sample(before,fixture)}:{}),candidate:sample(after,fixture)};
  report.fixtures.push(comparison);
  console.log(JSON.stringify(comparison));
}
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/surface-fidelity.json',JSON.stringify(report,null,2)+'\n');
