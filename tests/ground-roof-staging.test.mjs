import test from 'node:test';
import assert from 'node:assert/strict';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { pack3RoofInstanceBytes } from '../src/builder-assets/pack3-roof-instancing.mjs';
import { pack2WorldVertices } from '../src/pack2-integration.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { planIndexedTerrainFinalBuffers } from '../src/indexed-terrain-geometry.mjs';
import { validateIndexedTerrainStylePacket } from '../src/indexed-terrain-style-gpu.mjs';
import { UPPER_STAGE_BYTES, UPPER_SECTION_BYTES, hasSharedGroundStyleIndex,
  isOwnedGroundStyledRoofPacket, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';

// Unit cases exercise both selector layouts. The separate canary uses stock site meshes.
const empty = new Float32Array();
function fixture(n) {
  const runtime = createPack3RuntimeStage({seed:1, edits:new Map(), get:()=>0},
    {allowIndexed:true, allowRoofInstancing:true});
  const rows = Array.from({length:n}, (_, i) =>
    ({at:[i%16,14,Math.floor(i/16)],asset:'pack3:023',orientation:0}));
  assert.equal(runtime.placeMany(rows), n);
  assert.equal(runtime.hasOnlyAuthoredIndexedRoof(0,0,0), false);
  return runtime;
}
function surface(count=254) {
  const result = new Float32Array(count * 198 * 9);
  for (let i=0; i<count; i++)
    result.set(pack2WorldVertices(59,{rotation:0},[i%16,7,Math.floor(i/16)]), i*198*9);
  return result;
}
function compose(roof, data, fit=empty, reuse=true) {
  return composeTerrainMesh(data,roof,fit,null,0,0,0,null,null,{reuseSurfaceSource:reuse});
}
const staging = e => e.renderBudget?.cap === UPPER_STAGE_BYTES &&
  e.renderBudget?.subphase === 'roof-instance-staging' && e.renderBudget.bytes > UPPER_STAGE_BYTES;

for (const n of [73,75]) test('folded surface matches every original word and instance for '+n+' tiles',()=>{
  const roof=fixture(n), raw=surface(253), fit=surface(1);
  const shapes=()=>roof.entries().map(({at})=>roof.readShape(...at));
  const before=shapes(), saved=fit.slice(), c=roof.compactChunkMesh(0,0,0);
  assert.equal(!!c.indexedRoofSelectors,n===75);
  // Include signed zero in a UV without changing the triangle grouping.
  raw[6]=-0;
  const ref=planIndexedTerrainFinalBuffers([raw.slice(),fit,c],null,()=>{});
  const m=compose(roof,raw,fit), s=m.styledOpaque;
  assert.equal(validateIndexedTerrainStylePacket(s),ref.vertexCount);
  assert.deepEqual(m.indices,ref.indices);
  assert.deepEqual(m.roofInstances,c.roofInstances);
  assert.deepEqual(shapes(),before);
  assert.deepEqual(fit,saved);
  const pos=new Uint32Array(s.positions.buffer,0,s.positions.length);
  const tex=new Uint32Array(s.texels.buffer,s.texels.byteOffset,s.texels.length);
  ref.visitVertexWords((words,start,v)=>{
    for(let k=0;k<9;k++)assert.equal(k<3?pos[v*3+k]:tex[s.styleIds[v]*8+k-3],words[start+k]);
  });
  for(let i=0;i<tex.length;i++)if(i%8>=6 || i>=s.styleCount*8)assert.equal(tex[i],0);
  for(const span of [m.roofInstances,s.indices,s.styleIds,s.positions])assert.equal(span.buffer,raw.buffer);
  assert.notEqual(s.texels.buffer,raw.buffer);
  assert(hasSharedGroundStyleIndex(s) && !isOwnedGroundStyledRoofPacket(s));
  const check=water=>validateUpperSectionGeometry(m.vertices,water,m.indices,null,m.roofInstances,m.indexedRoofSelectors,s);
  assert.equal(check(empty),s.geometryBytes+pack3RoofInstanceBytes(c.roofInstances,c.indexedRoofSelectors));
  assert.throws(()=>check(new Float32Array(UPPER_SECTION_BYTES/4)),e=>e.renderBudget?.cap===UPPER_SECTION_BYTES);
});

test('full backing charge, selector and scratch allow the boundary and refuse one byte over',()=>{
  const roof=fixture(73), raw=surface(), c=roof.compactChunkMesh(0,0,0);
  const selector=pack3RoofInstanceBytes(c.roofInstances,c.indexedRoofSelectors)-c.roofInstances.byteLength;
  const tail=(raw.length/9-Math.ceil(raw.length/108)*6)*2;
  const available=UPPER_STAGE_BYTES-raw.byteLength-tail-selector-c.roofInstanceScratchBytes;
  const view=size=>new Float32Array(new ArrayBuffer(size),0,27);
  assert(compose(roof,raw.slice(),view(available)).styledOpaque);
  const before=raw.slice();
  assert.throws(()=>compose(roof,raw,view(available+1)),e=>staging(e)&&e.renderBudget.bytes===UPPER_STAGE_BYTES+1);
  const extra = new Float32Array(new ArrayBuffer(1),0,0);
  const retained = retainedTransparent => composeTerrainMesh(raw,roof,view(available),null,0,0,0,null,null,
    {reuseSurfaceSource:true,retainedTransparent});
  assert.throws(()=>retained(extra),e=>staging(e)&&e.renderBudget.bytes===UPPER_STAGE_BYTES+1);
  assert.throws(()=>retained(raw.subarray(0,27)),staging);
  assert.deepEqual(raw,before);
});

test('no reuse permission, offset, padded, aliased and oversized inputs retain their refusal',()=>{
  const roof=fixture(73), raw=surface(), saved=raw.slice();
  assert.throws(()=>compose(roof,raw,empty,false),staging);
  assert.throws(()=>compose(roof,raw,raw.subarray(0,27)),staging);
  const larger=new Float32Array(raw.length+1);
  assert.throws(()=>compose(roof,larger.subarray(1)),staging);
  assert.throws(()=>compose(roof,larger.subarray(0,raw.length)),staging);
  assert.throws(()=>compose(roof,surface(300)),staging);
  assert.deepEqual(raw,saved);
});

test('insufficient reclaimed storage, invalid floats and incomplete triangles fail closed',()=>{
  const roof=fixture(73), raw=surface();
  for(let i=0;i<raw.length;i+=9)raw[i]=i;
  assert.throws(()=>compose(roof,raw),staging);
  const invalid=surface();invalid[7]=Infinity;
  assert.throws(()=>compose(roof,invalid),/Non-finite/);
  assert.throws(()=>compose(roof,new Float32Array(raw.length+1)),/complete packed terrain triangles/);
});
