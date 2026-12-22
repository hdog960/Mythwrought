import assert from 'node:assert/strict';
import test from 'node:test';
import {indexTerrainTriangles,indexTerrainTrianglesInFinalBuffers,planIndexedTerrainFinalBuffers,MAX_INDEXED_TERRAIN_VERTICES} from '../src/indexed-terrain-geometry.mjs';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
import {UPPER_SECTION_BYTES,UPPER_CPU_COMPOSITION_BYTES,UPPER_RESIDENT_BYTES,UPPER_STAGE_BYTES,OWNED_UPPER_STYLED_SECTION_BYTES,validateUpperSectionGeometry,admitUpperGpuBatch} from '../src/world-height-budget.mjs';
const empty=()=>new Float32Array();
function input(count,unique=6000){
 const p=new Float32Array(count*9);
 for(let i=0;i<count;i++){const n=i%unique;p.set([n,n/2,n/3,n%2===0?-0:0,.5,.75,.125,.25,4],i*9);}
 return p;
}
function assertWords(vertices,indices,expected){
 const u=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 assert.equal(indices.length*9,expected.length);
 for(const [i,j] of indices.entries())for(let f=0;f<9;f++)assert.equal(u[j*9+f],expected[i*9+f]);
}
test('legacy/surface repeated words over 65k raw restore complete ordered triangles, exact signed attributes',()=>{
 const raw=input(89544),expected=new Uint32Array(raw.buffer);
 const m=indexTerrainTriangles([raw]);
 assert.equal(m.vertices.length/9,6000);
 assertWords(m.vertices,m.indices,expected);
 assert.ok(!m.indices.includes(0xffff));
});
test('measured-sized upper source deduplicates all words before final 16-bit index and style upload',()=>{
 const raw=input(89544),fitting=input(3);assert.equal(raw.byteLength+raw.length/9*2,3402672);
 const expected=new Uint32Array(raw.length+fitting.length);expected.set(new Uint32Array(raw.buffer));expected.set(new Uint32Array(fitting.buffer),raw.length);
 const m=composeTerrainMesh(raw,null,fitting,null,0,0,1,null,null,{reuseSurfaceSource:true});
 const styled=m.styledOpaque;assert.ok(styled);assert.equal(styled.positions.length/3,6000);
 const pos=new Uint32Array(styled.positions.buffer,styled.positions.byteOffset,styled.positions.length),tex=new Uint32Array(styled.texels.buffer);
 for(const [i,j] of styled.indices.entries())for(let f=0;f<9;f++)assert.equal(f<3?pos[3*j+f]:tex[8*styled.styleIds[j]+f-3],expected[i*9+f]);
 assert.equal(styled.positions.buffer.byteLength,styled.positions.byteLength);
 assert.ok(validateUpperSectionGeometry(m.vertices,empty(),m.indices,null,null,false,styled)<UPPER_SECTION_BYTES);
});
test('packed spans, collisions and equal position/different style retain exact full word identity',()=>{
 const raw=input(65538,6),packed=input(9,9);
 // Match position but change all style identity, including signed zero.
 packed[3]=0;packed[12]=-0;packed[17]=99;
 const elements=Uint16Array.of(8,2,8,0,1,2);
 const plan=planIndexedTerrainFinalBuffers([raw],{vertices:packed,indices:elements},()=>{},{allowGlobalDedup:true});
 assert.equal(plan.globalDedup,true);assert.equal(plan.vertexCount,11);
 const expected=new Uint32Array(raw.length+elements.length*9);expected.set(new Uint32Array(raw.buffer));
 const p=new Uint32Array(packed.buffer);for(const [i,j] of elements.entries())expected.set(p.subarray(j*9,j*9+9),raw.length+i*9);
 assertWords(plan.materializeVertices(),plan.indices,expected);
});
test('truly unique source above 65535 cannot use Uint16; bounded scratch remains enforced',()=>{
 const raw=input(65538,65538);
 assert.throws(()=>indexTerrainTriangles([raw]),e=>e.indexBudget?.requiredAtLeast===65536&&e.indexBudget.cap===65535);
 assert.throws(()=>planIndexedTerrainFinalBuffers([raw],null,(_e,_p,scratch)=>{if(scratch)throw Error('scratch budget');},{allowGlobalDedup:true}),/scratch budget/);
 assert.throws(()=>planIndexedTerrainFinalBuffers([raw],null,()=>{},{allowGlobalDedup:true}),/addressable vertices/);
 assert.equal(MAX_INDEXED_TERRAIN_VERTICES,65535);assert.equal(UPPER_CPU_COMPOSITION_BYTES,8388608);
});

test('packed source backing is charged exactly once and global hash uses bounded Uint16 storage',()=>{
 const raw=input(65538,6),packed=input(10854,9),elements=Uint16Array.of(0,1,2);
 const span={vertices:packed,indices:elements},a=[],b=[];
 const collect=arr=>(bytes,phase)=>arr.push({bytes,phase});
 indexTerrainTrianglesInFinalBuffers([raw],span,collect(a),{allowGlobalDedup:true});
 indexTerrainTrianglesInFinalBuffers([raw],span,collect(b),{allowGlobalDedup:true,sourcesAlreadyCharged:true});
 assert.equal(a.find(v=>v.phase==='index-elements').bytes-b.find(v=>v.phase==='index-elements').bytes,packed.byteLength);
 assert.equal(a.find(v=>v.phase==='global-hash').bytes-b.find(v=>v.phase==='global-hash').bytes,packed.byteLength);
 assert.equal(b.find(v=>v.phase==='global-hash').bytes-b.find(v=>v.phase==='index-elements').bytes,524284);
});
test('owned upper indexed fittings avoid dense intermediate and preserve exact source words and original final ceiling',()=>{
 const raw=input(81000,6000),fittings=input(10854,10854),elements=Uint16Array.from({length:10854},(_,i)=>i);
 const expected=new Uint32Array(raw.length+fittings.length);expected.set(new Uint32Array(raw.buffer));expected.set(new Uint32Array(fittings.buffer),raw.length);
 const m=composeTerrainMesh(raw,null,empty(),null,0,0,1,null,{vertices:fittings,indices:elements},{reuseSurfaceSource:true});
 const q=m.styledOpaque;assert.ok(q);assert.equal(q.positions.length/3,10854);
 const pos=new Uint32Array(q.positions.buffer,q.positions.byteOffset,q.positions.length),tex=new Uint32Array(q.texels.buffer);
 for(const [i,j] of q.indices.entries())for(let f=0;f<9;f++)assert.equal(f<3?pos[3*j+f]:tex[8*q.styleIds[j]+f-3],expected[i*9+f]);
 assert.ok(validateUpperSectionGeometry(m.vertices,empty(),m.indices,null,null,false,q)<UPPER_SECTION_BYTES);
 assert.throws(()=>validateUpperSectionGeometry(m.vertices,new Float32Array(43691*9),m.indices,null,null,false,q),/1.5 MiB/);
});

test('owned upper exact historical hash byte counts fit transient 8MiB, not GPU or unowned staging',()=>{
 // Synthetic repeated complete triangles with deliberately retained backing bytes.
 // Match the two actual measured Boulderfall peaks, not its geometry or result.
 const fitting=input(6,6),count=89544,footprint=(count+6)*38+524284;
 for(const bytes of [4317748,4579892]){
   const padding=bytes-footprint;
   assert.equal(padding%4,0);assert.ok(padding>=0);
   const backing=new ArrayBuffer(count*36+padding),raw=new Float32Array(backing,0,count*9);
   raw.set(input(count,6));
   const expected=new Uint32Array((count+6)*9);expected.set(new Uint32Array(backing,0,count*9));expected.set(new Uint32Array(fitting.buffer),count*9);
   assert.throws(()=>composeTerrainMesh(raw,null,fitting,null,0,0,1,null,null),e=>e.renderBudget?.cap===2097152);
   const m=composeTerrainMesh(raw,null,fitting,null,0,0,1,null,null,{reuseSurfaceSource:true});
   assertWords(m.vertices,m.indices,expected);
   assert.ok(validateUpperSectionGeometry(m.vertices,empty(),m.indices)<UPPER_SECTION_BYTES);
 }
 const overflow=new Float32Array(new ArrayBuffer(count*36+(8388612-footprint)),0,count*9);
 overflow.set(input(count,6));
 assert.throws(()=>composeTerrainMesh(overflow,null,fitting,null,0,0,1,null,null,{reuseSurfaceSource:true}),e=>e.renderBudget?.subphase==='global-hash'&&e.renderBudget.cap===8388608&&e.renderBudget.bytes===8388612);
});

test('owned exact styled outputs fit measured resident byte targets under unchanged aggregate and upload limits',()=>{
 const measuredCases=[[49998,105750,927856],[64999,145770,1217910]];
 for(const [unique,count,bytes] of measuredCases){
  const raw=input(count-6,unique),fitting=input(6,unique),expected=new Uint32Array(count*9);
  expected.set(new Uint32Array(raw.buffer));expected.set(new Uint32Array(fitting.buffer),(count-6)*9);
  const m=composeTerrainMesh(raw,null,fitting,null,0,0,1,null,null,{reuseSurfaceSource:true}),q=m.styledOpaque;
  assert.equal(q.geometryBytes,bytes);assert.equal(q.positions.length/3,unique);
  const pos=new Uint32Array(q.positions.buffer,q.positions.byteOffset,q.positions.length),tex=new Uint32Array(q.texels.buffer,q.texels.byteOffset,q.texels.length);
  for(const [i,j] of q.indices.entries())for(let f=0;f<9;f++)assert.equal(f<3?pos[3*j+f]:tex[8*q.styleIds[j]+f-3],expected[9*i+f]);
  assert.equal(validateUpperSectionGeometry(m.vertices,empty(),m.indices,null,null,false,q),bytes);
  const item={key:'sky:1,1,0',section:1,...m,water:empty()};
  assert.equal(admitUpperGpuBatch(new Map(),[item]).bytes,bytes);
  const incumbents=new Map(Array.from({length:8},(_,i)=>['sky:'+i+',0,0',{section:1,count:24576,waterCount:0}]));
  assert.equal(UPPER_RESIDENT_BYTES,7077888);assert.equal(UPPER_STAGE_BYTES,2097152);assert.equal(OWNED_UPPER_STYLED_SECTION_BYTES,1572864);
  assert.throws(()=>admitUpperGpuBatch(incumbents,[{...item,key:'sky:0,0,0'}]),/aggregate GPU budget/);
  if(bytes*2>UPPER_STAGE_BYTES)assert.throws(()=>admitUpperGpuBatch(new Map(),[item,{...item,key:'sky:2,1,0'}]),/aggregate GPU budget/);
  // A copied lookalike has no stock ownership identity and cannot claim wider ceiling.
  assert.throws(()=>validateUpperSectionGeometry(m.vertices,empty(),m.indices,null,null,false,{...q}),e=>e.renderBudget?.cap===884736);
  assert.throws(()=>validateUpperSectionGeometry(m.vertices,new Float32Array(43691*9),m.indices,null,null,false,q),e=>e.renderBudget?.cap===1572864);
 }
});
