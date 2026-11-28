import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chunkCoord} from '../src/voxel.mjs';
import {sectionForY,depthMeshKey} from '../src/depth.mjs';
import {physicalRegionAt,runtimeSectionForY,runtimeMeshKey} from '../src/world-height.mjs';
const source=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
const start=source.indexOf('  function stagedScene(){'),end=source.indexOf('  function drawStagedScene(){',start);
const line=source.slice(start,end).split('\n').find(s=>s.trimStart().startsWith('residentAt:'));
assert.ok(start>=0&&end>start&&line);
const callback=Function('streamed','chunks','runtimeSectionForY','runtimeMeshKey','chunkCoord','sectionForY','depthMeshKey','return ('+line.trim().slice('residentAt:'.length,-1)+');');
const read=(streamed,chunks)=>callback(streamed,chunks,runtimeSectionForY,runtimeMeshKey,chunkCoord,sectionForY,depthMeshKey);
test('actual staged scene host callback uses canonical resident owner for all physical heights',()=>{
 const chunks=new Map(),resident=read(true,chunks);
 for(const x of [-17,-1,0,15,16])for(const z of [-17,-1,0,15,16])for(let y=-210;y<=256;y++){
  const key=physicalRegionAt(x,y,z).key;
  if(y<=19)assert.equal(key,depthMeshKey(chunkCoord(x),chunkCoord(z),sectionForY(y)));
  chunks.set(key,{});assert.equal(resident(x,y,z),true);
  chunks.delete(key);assert.equal(resident(x,y,z),false);
 }
});
test('actual scene host preserves explicit nonstreamed behavior and refuses invalid streamed heights',()=>{
 const chunks=new Map(),resident=read(true,chunks),fixed=read(false,chunks);
 for(const y of [-211,257,NaN,Infinity])assert.equal(resident(0,y,0),false);
 for(const y of [-210,-4,-3,19,20,256])assert.equal(fixed(0,y,0),true);
});
