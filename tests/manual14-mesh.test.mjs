import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {MANUAL_FIVE_PACK_CATALOG,resolveManualFivePackAsset} from '../src/builder-assets/manual-five-pack.mjs';
import {createManual14Layer} from '../src/builder-assets/manual14-layer.mjs';
import {meshManual14Chunk,MANUAL14_VERTICES_PER_CHUNK,validateManual14ChunkBudgets} from '../src/builder-assets/manual14-mesh.mjs';
import {COMPACT_PACK1_MATERIAL,uploadCompactPack1Atlas} from '../src/builder-assets/manual-pack1-compact.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {candidateSurface,candidateFaceTexture} from '../src/block-packs/pack-1/webgl2-candidates.mjs';
import {pack4BuilderAsset} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {admitUpperGpuBatch,upperGpuStats,UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded} from '../src/world-height-budget.mjs';
import {drawPackedOpaqueTerrain,uploadPackedOpaqueTerrain} from '../src/gpu-recovery.mjs';

const byId=new Map(MANUAL_FIVE_PACK_CATALOG.map(e=>[e.numericId,e]));
function placed(id,at,orientation=0,variant='lower'){
 const meta=byId.get(id);if(!meta)throw Error('Unrecognized authored ID '+id);
 return {asset:meta.symbol,numericId:id,at,orientation,
  ...(meta.pack===1?{variant}:{})};
}
test('dense upper authored canopies preserve ordered position, color and both UVs within the original section caps',()=>{
 const world=new VoxelWorld(179);
 for(let x=-30;x<-25;x++)assert.equal(world.set(x,24,8,BLOCK.STONE),true);
 const rows=Array.from({length:25},(_,i)=>placed(175,[-30+i%5,24,3+Math.floor(i/5)]));
 const layer=createManual14Layer(world),cold=createManual14Layer(world);
 assert.equal(layer.placeMany(rows),25);
 assert.equal(cold.restore(layer.snapshot()),25);
 const section=runtimeSectionForY(24),entries=cold.entries();
 const mesh=meshManual14Chunk(cold,-2,0,section),{packedOpaque}=mesh;
 assert.equal(mesh.vertices,11400);
 assert.equal(mesh.opaque.length+mesh.transparent.length,0);
 assert.equal(packedOpaque.indices.length,17100);
 assert.equal(packedOpaque.vertices.byteLength+packedOpaque.indices.byteLength,399000);
 for(const [entryIndex,entry] of entries.entries()){
  const original=meshManual14Chunk({entries:()=>[entry]},-2,0,section).opaque;
  const restored=new Float32Array(original.length);
  for(let vertex=0;vertex<original.length/9;vertex++){
   const offset=packedOpaque.indices[entryIndex*(original.length/9)+vertex]*8;
   restored.set(packedOpaque.vertices.subarray(offset,offset+8),vertex*9);
  }
  assert.deepEqual(new Uint32Array(restored.buffer),new Uint32Array(original.buffer));
 }
 assert.deepEqual(meshManual14Chunk(layer,-2,0,section),mesh);
 const lower=entries.map(entry=>({...entry,at:[entry.at[0],13,entry.at[2]]}));
 assert.throws(()=>validateManual14ChunkBudgets(lower,{maxVertices:12000}),/pre-save GPU chunk vertex budget/);
 const oversized=[...entries,...[0,1].map(i=>({...entries[i],at:[-30+i,24,9]}))];
 assert.throws(()=>validateManual14ChunkBudgets(oversized,{maxVertices:12000}),/pre-save GPU chunk vertex budget/);
 const glass=placed(159,[-30,24,9]);
 const mixed=[...entries,{...resolveManualFivePackAsset(glass.asset,{orientation:0}),...glass}];
 assert.throws(()=>validateManual14ChunkBudgets(mixed,{maxVertices:12000}),/pre-save GPU chunk vertex budget/);

 const empty=new Float32Array(),key='sky:-2,0,0';
 const ready=admitUpperGpuBatch(new Map(),[{key,section,vertices:empty,water:empty,packedOpaque}]);
 assert.equal(ready.bytes,399000);
 assert.equal(ready.owners,1);
 const vertices=new Float32Array(Math.ceil((UPPER_SECTION_BYTES-ready.bytes)/36)*9);
 assert.throws(()=>admitUpperGpuBatch(new Map(),[{key,section,vertices,water:empty,packedOpaque}]),UpperTerrainBudgetExceeded);
 assert.deepEqual(upperGpuStats(new Map([[key,{section,count:0,waterCount:0,packedOpaque:{bytes:399000}}]])),
  {bytes:399000,owners:1});

 const ops=[];
 let next=1;
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,NO_ERROR:0,FLOAT:4,TRIANGLES:5,UNSIGNED_SHORT:6,
  createBuffer:()=>next++,getError:()=>0,
  bindBuffer:(...args)=>ops.push(['bind',...args]),bufferData:(target,data)=>ops.push(['upload',target,data]),
  deleteBuffer:(...args)=>ops.push(['delete',...args]),vertexAttribPointer:(...args)=>ops.push(['pointer',...args]),
  disableVertexAttribArray:attr=>ops.push(['disable',attr]),vertexAttrib1f:(...args)=>ops.push(['attribute',...args]),
  enableVertexAttribArray:attr=>ops.push(['enable',attr]),drawElements:(...args)=>ops.push(['draw',...args])};
 const draw=uploadPackedOpaqueTerrain(gl,packedOpaque);
 drawPackedOpaqueTerrain(gl,draw,{atPos:0,atColor:1,atUv:2,atMat:3});
 assert.deepEqual(ops.filter(op=>op[0]==='upload'),[['upload',1,packedOpaque.vertices],['upload',2,packedOpaque.indices]]);
 assert.deepEqual(ops.slice(-8),[
  ['pointer',0,3,4,false,32,0],['pointer',1,3,4,false,32,12],['pointer',2,2,4,false,32,24],
  ['disable',3],['attribute',3,0],['draw',5,17100,6,0],['enable',3],['bind',2,null],
 ]);
});
const sample=()=>{
 const world=new VoxelWorld(179);
 for(const at of [[500,19,500],[501,19,500],[503,19,500]])
  assert.equal(world.get(...at),BLOCK.AIR);
 assert.equal(world.set(503,19,501,BLOCK.STONE),true);
 const layer=createManual14Layer(world);
 assert.equal(layer.placeMany([placed(9,[500,19,500]),
  placed(159,[501,19,500]),placed(163,[503,19,500])]),3);
 return {world,layer};
};
test('original Pack 1 authored face textures, source Pack 4 translucent glass and wall-shutters mesh in actual terrain ABI',()=>{
 const {world,layer}=sample(),before=JSON.stringify(world.save());
 const geometry=meshManual14Chunk(layer,31,31,0);
 assert.equal(geometry.instances,3);
 assert.ok(geometry.opaque instanceof Float32Array);
 assert.ok(geometry.transparent instanceof Float32Array);
 assert.ok(geometry.opaque.length>0);
 assert.ok(geometry.transparent.length>0,'Clear glass must remain a translucent geometry pass');
 assert.equal(geometry.opaque.length%9,0);
 assert.equal(geometry.transparent.length%9,0);
 assert.equal(geometry.vertices,(geometry.opaque.length+geometry.transparent.length)/9);
 assert.ok(geometry.vertices<=MANUAL14_VERTICES_PER_CHUNK);
 assert.ok(geometry.opaque.every(Number.isFinite));
 assert.ok(geometry.transparent.every(Number.isFinite));
 assert.ok([...geometry.opaque,...geometry.transparent].some((v,i)=>
  i%9===8&&v>20&&v<21),'Glass uses real existing alpha-blending material ABI');
 assert.equal(JSON.stringify(world.save()),before,'Rendering never mutates original schema-1 world');
});
test('Pack 1 surface uses original authored UV/face texture source, not a generic cube approximation',()=>{
 const model=candidateSurface(9,0);
 assert.ok(model.quads.length>0);
 const q=model.quads[0],texture=candidateFaceTexture(9,q.role,q.face,24);
 assert.equal(texture.pixels.length,24*24*4);
 assert.equal(texture.width,24);
 assert.equal(texture.height,24);
 const {layer}=sample(),actual=meshManual14Chunk(layer,31,31,0);
 assert.ok(actual.opaque.length>model.quads.length*6*9,
  'Source face colors are rasterized into bounded subtriangles for handheld rendering');
});
test('Pack 4 translucency is sourced from the original physical authoring mesh',()=>{
 const model=pack4BuilderAsset(byId.get(159).symbol,{candidateId:159,rotation:0});
 assert.ok(model.previewMesh.translucent.length>0);
 assert.equal(model.previewMesh.stride,10);
 const {layer}=sample(),rendered=meshManual14Chunk(layer,31,31,0);
 assert.ok(rendered.transparent.length>0);
});
test('GPU chunk budgets reject oversized physical worlds without partially drawing an out-of-budget mesh',()=>{
 const {layer}=sample();
 assert.throws(()=>meshManual14Chunk(layer,31,31,0,{maxVertices:1}),/bounded iPhone triangle budget/);
 assert.equal(layer.size(),3,'Mesh rejection never destroys source-owned saved geometry');
 const empty=meshManual14Chunk(layer,1000,1000,0);
 assert.equal(empty.instances,0);
 assert.equal(empty.opaque.length+empty.transparent.length,0);
});
test('all rotating authored manual parts are isolated to their seed, depth and 16x16 horizontal chunk',()=>{
 const {layer}=sample();
 const a=meshManual14Chunk(layer,31,31,0);
 const b=meshManual14Chunk(layer,31,31,0);
 assert.deepEqual(a.opaque,b.opaque,'Identical physical cells produce deterministic typed GPU bytes');
 assert.deepEqual(a.transparent,b.transparent);
 assert.equal(meshManual14Chunk(layer,31,31,-1).vertices,0);
});

test('streaming reads the indexed section and preserves exact opaque and translucent meshes',()=>{
 const {world,layer}=sample();
 const reference=()=>meshManual14Chunk({entries:layer.entries},31,31,0);
 const indexed={
  entries(){throw Error('Streaming attempted a whole-layer read');},
  entriesInSection:layer.entriesInSection,
 };
 const surface=layer.entriesInSection(31,31,0);
 assert.deepEqual(meshManual14Chunk(indexed,31,31,0),reference());
 assert.equal(layer.placeMany([placed(9,[-1,20,-1])]),1);
 assert.equal(layer.entriesInSection(31,31,0),surface);
 assert.equal(meshManual14Chunk(indexed,-1,-1,1).instances,1);
 assert.equal(meshManual14Chunk(indexed,-1,-1,0).instances,0);
 assert.ok(layer.remove([-1,20,-1]));
 assert.equal(meshManual14Chunk(indexed,-1,-1,1).instances,0);
 const reopened=createManual14Layer(world);
 reopened.restore(layer.snapshot());
 assert.deepEqual(meshManual14Chunk(reopened,31,31,0),reference());
});

test('dense authored Pack 1 sections retain their shape and use original samples within the same GPU limit',()=>{
 const world=new VoxelWorld(179),options={allowCompactPack1:true};
 const records=Array.from({length:334},(_,i)=>placed(9,
  [496+i%16,34+Math.floor(i/256),496+Math.floor(i/16)%16]));
 const before=world.save();
 const layer=createManual14Layer(world,options);
 const legacy=createManual14Layer(world);
 assert.throws(()=>legacy.placeMany(records),/pre-save GPU chunk vertex budget exceeded/);
 assert.equal(layer.placeMany(records.slice(0,333)),333);
 const section=runtimeSectionForY(34);
 const gpu=meshManual14Chunk(layer,31,31,section);
 assert.equal(gpu.instances,333);
 assert.equal(gpu.vertices,333*36);
 assert.equal(gpu.compactPack1,true);
 assert.equal(gpu.transparent.length,0);
 assert.ok(gpu.opaque.every((value,i)=>i%9!==8||value===COMPACT_PACK1_MATERIAL));
 const first=layer.get(records[0].at);
 assert.deepEqual(first.shape.collisionBoxes,[[0,0,0,1,1,1]]);
 const reopened=createManual14Layer(world,options);
 assert.equal(reopened.restore(layer.snapshot()),333);
 assert.deepEqual(reopened.snapshot(),layer.snapshot());
 assert.deepEqual(meshManual14Chunk(reopened,31,31,section),gpu);
 assert.equal(layer.placeMany(records.slice(333)),1);
 const contact=meshManual14Chunk(layer,31,31,section);
 assert.equal(contact.instances,334);
 assert.ok(contact.vertices<gpu.vertices);
 assert.ok(contact.opaque.every((value,i)=>i%9!==8||value===COMPACT_PACK1_MATERIAL));
 const over=Array.from({length:768},(_,i)=>placed(9,
  [496+i%16,20+Math.floor(i/256),496+Math.floor(i/16)%16]));
 const dense=createManual14Layer(world,options);
 assert.equal(dense.placeMany(over),768);
 const denseMesh=meshManual14Chunk(dense,31,31,runtimeSectionForY(20));
 assert.equal(denseMesh.vertices,768*36);
 assert.deepEqual(world.save(),before);
});

test('compact stone shapes preserve all original face color samples in every turn',()=>{
 let pixels,width;
 uploadCompactPack1Atlas({
  TEXTURE0:0,createTexture:()=>({}),getParameter:()=>0,activeTexture(){},bindTexture(){},
  texParameteri(){},texImage2D(_target,_level,_format,w,_height,_border,_source,_type,data){width=w;pixels=data;},
 });
 for(let id=9;id<=20;id++)for(let orientation=0;orientation<4;orientation++){
  const meta=byId.get(id),shape=resolveManualFivePackAsset(meta.symbol,{numericId:id,orientation});
  const asset={...placed(id,[0,0,0],orientation),sourcePack:1,shape};
  const entries=()=>[asset];
  const legacy=meshManual14Chunk({entries},0,0,0);
  const compact=meshManual14Chunk({entries,allowCompactPack1:true},0,0,0,{maxVertices:legacy.vertices-1});
  assert.equal(legacy.vertices,compact.vertices*16);
  assert.equal(legacy.transparent.length+compact.transparent.length,0);
  for(let triangle=0;triangle<compact.vertices/3;triangle++){
   const row=compact.opaque[triangle*27+3],origin=(Math.floor(row/16)*width+row%16*19)*4;
   let source=triangle*16*27;
   for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)for(const upper of (i+j<3?[0,1]:[0])){
    const sample=3+2*(4*j+i)-j*j+upper;
    assert.deepEqual(pixels.slice(origin+sample*4,origin+sample*4+3),legacy.opaque.slice(source+3,source+6));
    source+=27;
   }
  }
 }
});

// Cover every source-owned Pack 1 / Pack 4 numeric variant in four rotations.
// Each candidate is rendered independently to avoid inventing physical mounts
// or falsely failing the intentional 12k total chunk vertex cap.
test('all 53 authored manual numeric variants produce source-shaped GPU vertices in all quarter turns',()=>{
 const src=MANUAL_FIVE_PACK_CATALOG.filter(row=>row.pack===1||row.pack===4);
 assert.equal(src.length,53);
 let cases=0,alphaCases=0;
 for(const row of src)for(let yaw=0;yaw<4;yaw++){
  const physical=resolveManualFivePackAsset(row.symbol,{
   numericId:row.numericId,orientation:yaw,variant:row.pack===1?'lower':null
  });
  const item={...physical,asset:row.symbol,at:[500,19,500],numericId:row.numericId,
   sourcePack:row.pack,orientation:yaw};
  const layer={entries:()=>[item]};
  const mesh=meshManual14Chunk(layer,31,31,0);
  assert.equal(mesh.instances,1,row.symbol+' rotation '+yaw);
  assert.ok(mesh.vertices>0,row.symbol+' rotation '+yaw);
  assert.ok(mesh.vertices<=MANUAL14_VERTICES_PER_CHUNK,row.symbol+' rotation '+yaw);
  assert.ok(mesh.opaque.length>0||mesh.transparent.length>0);
  if(mesh.transparent.length)alphaCases++;
  cases++;
 }
 assert.equal(cases,212);
 assert.ok(alphaCases>=4,'Original Pack 4 glass must retain a blended glass pass');
});
test('expanded authored canopy can exceed Uint16 vertex addressability without using indices',()=>{
 const source=placed(175,[0,24,0]);
 const rows=Array.from({length:145},(_,i)=>({...resolveManualFivePackAsset(source.asset,{orientation:0}),...source,at:[i%16,24,Math.floor(i/16)]}));
 const section=runtimeSectionForY(24),mesh=meshManual14Chunk({entries:()=>rows},0,0,section);
 const packed=meshManual14Chunk({entries:()=>rows.slice(0,100)},0,0,section).packedOpaque;
 assert.ok(packed.indices instanceof Uint16Array);
 assert.equal(packed.indices.length,68400);
 assert.ok(packed.indices.every(i=>i<packed.vertices.length/8));
 const tooLarge=Array.from({length:176},(_,i)=>({...rows[0],at:[i%16,24,Math.floor(i/16)]}));
 assert.throws(()=>validateManual14ChunkBudgets(tooLarge),/pre-save GPU chunk vertex budget/);
 assert.equal(MANUAL14_VERTICES_PER_CHUNK,120000);
 assert.equal(mesh.vertices,99180);
 assert.equal(mesh.opaque.length,99180*9);
 assert.equal(mesh.packedOpaque,undefined);
 assert.equal(mesh.indexedOpaque,undefined);
 for(const i of [0,95,144]){
  const expected=meshManual14Chunk({entries:()=>[rows[i]]},0,0,section).opaque;
  assert.deepEqual(mesh.opaque.subarray(i*684*9,(i+1)*684*9),expected);
 }
});
