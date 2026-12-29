import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainPalette,terrainPaletteFragment,createTerrainPaletteCache} from '../src/gpu-pipeline.mjs';
import {STORYBOOK_MATERIAL_FRAGMENT_SHADER as story} from '../src/storybook-materials.mjs';

const vertices=(...tags)=>new Float32Array(tags.flatMap(t=>[0,0,0,0,0,0,0,0,t]));
const palette=(...tags)=>terrainPalette(vertices(...tags));
const id=s=>s;
test('all vertices constrain the palette, including the last and compact remaps',()=>{
  assert.equal(palette(0,3),palette(3,0,0));
  assert.notEqual(palette(3,0),palette(3,0,18));
  for(const tag of [NaN,Infinity,-1,1.9995,45,26,7,15,19]){
    assert.equal(palette(0,3,tag),null);
  }
  for(const data of [[],new Float32Array(10),new Float32Array(),new Float64Array(9)])assert.equal(terrainPalette(data),null);
  const masks=new Set();
  for(let i=0;i<=44;i++)for(let j=0;j<=44;j++){
    const mask=palette(i,j);
    if(mask===null)continue;
    masks.add(mask);
    for(const tag of [i,j]){
      if(tag<=19)assert(mask&(1<<tag));
      if(tag===31)assert((mask&1)&&(mask&(1<<20)));
      if(tag===32)assert((mask&8)&&(mask&(1<<21)));
    }
  }
  assert(masks.size>0&&masks.size<=4);
});
test('filtered shader preserves every reachable condition, UV and art expression',()=>{
  for(const tags of [[0],[0,3],[1,2,3,4,5,6,18,44],[31,32.625],[31,1,32,40]]){
    const mask=palette(...tags);assert.notEqual(mask,null);
    const fs=terrainPaletteFragment(story,mask,id,id);
    const selected=new Set(tags.map(n=>Math.floor(n)===32?3:n===31?0:n));
    const expected=story.replace(/\bvMat==(\d+)\b/g,(s,n)=>+n<=19&&!selected.has(+n)&&!(mask&(1<<n))?'false':s);
    assert.equal(fs,expected);
    assert.equal(fs.includes('float calciteFlow='),true);
    assert.equal(fs.includes('if(vMat==15)'),false);
    const sample=terrainPaletteFragment(story,mask,s=>'PACK1'+s,s=>'ROOF'+s);
    assert.equal(sample.includes('PACK1'),Boolean(mask&(1<<20)));
    assert.equal(sample.startsWith('ROOF'),Boolean(mask&(1<<21)));
  }
});
function host(broken=false){
  let active='stock',links=0,uniforms=0;
  const log=[];
  const gl={
    createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},
    createProgram:()=>({id:++links}),attachShader(){},bindAttribLocation(){},linkProgram(){},
    getProgramParameter:()=>!broken,getProgramInfoLog:()=>'negative control',deleteProgram(){},
    getUniformLocation:()=>null,useProgram:p=>{active=p;}
  };
  const cache=createTerrainPaletteCache(gl,{vertex:'v',fragment:story,attributeLocations:{aMat:3},uniformNames:['uEye'],pack1:id,roof:id});
  const frame=()=>cache.frame('stock',()=>uniforms++);
  return {cache,frame,draw:()=>log.push(active?.id??active),log,stats:()=>[links,uniforms,active]};
}
test('per-context and per-upload identity, one dispatch per draw, fresh uniforms, no stale fallback',()=>{
  const a={},b={},c={},d={},h=host();
  h.cache.record(a,vertices(0));h.cache.record(b,vertices(3));h.cache.record(c,vertices(18));h.cache.record(d,vertices(7));
  const draw=h.frame();
  for(const p of [a,b,c,null,{},d])draw(p,h.draw);
  assert.deepEqual(h.log,[1,1,2,1,'stock','stock']);
  assert.deepEqual(h.stats(),[2,2,'stock']);
  h.frame()(a,h.draw);assert.deepEqual(h.stats(),[2,3,'stock']);
  assert.throws(()=>draw(a,()=>{throw Error('draw error');}),/draw error/);
  assert.equal(h.stats()[2],'stock');
  const next=host();next.frame()(a,next.draw);assert.deepEqual(next.log,['stock']);
  h.cache.record(a,vertices(7));draw(a,h.draw);assert.equal(h.log.at(-1),'stock');
});
test('failed link uses full original program and does not retry each draw',()=>{
  const h=host(true),b={};
  h.cache.record(b,vertices(1));
  h.frame()(b,h.draw);h.frame()(b,h.draw);
  assert.deepEqual(h.log,['stock','stock']);
  assert.deepEqual(h.stats(),[1,0,'stock']);
});
