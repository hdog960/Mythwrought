import {snow} from '../civilization/scout2-snow.mjs';
// Pack 1 + Pack 4 authored physical faces for the existing nine-float terrain
// vertex ABI. No new shader, texture IDs, biome130 registration or world writes.
// Pack 1 uses original source face pixels (bounded 4x4 texel bake); Pack 4
// preserves its original opaque and translucent source material triangles.
import {fittedBearingRuntime} from '../civilization/fitted-bearing-runtime.mjs';
import {CHUNK_SIZE} from '../voxel.mjs';
import {runtimeSectionBounds as sectionBounds,runtimeSectionForY as sectionForY} from '../world-height.mjs';
import {candidateSurface,candidateFaceTexture} from '../block-packs/pack-1/webgl2-candidates.mjs';
import {COMPACT_PACK1_MATERIAL,PACK1_FACE_LIGHT as FACE_LIGHT,compactPack1FaceRows,
 pack1Texel as texel,samplePack1Triangle} from './manual-pack1-compact.mjs';
import {pack4BuilderAsset} from '../block-packs/pack-4/builder-handoff.mjs';
import {indexTerrainTriangles,MAX_INDEXED_TERRAIN_VERTICES} from '../indexed-terrain-geometry.mjs';

const legacySectionVertices=12000,legacyIndexedInputs=24000;
export const MANUAL14_VERTICES_PER_CHUNK=120000;
export const MANUAL14_PACKED_INPUTS_PER_CHUNK=240000;
export const MANUAL14_PACKED_BYTES_PER_CHUNK=MANUAL14_VERTICES_PER_CHUNK*9*Float32Array.BYTES_PER_ELEMENT;
const packedOpaqueStride=8;

const indexedOpaqueCache=new WeakMap();
export class Manual14ChunkBudgetExceeded extends RangeError {
 constructor(sectionKey){
  super('Manual 1/4 pre-save GPU chunk vertex budget exceeded: '+sectionKey);
  this.sectionKey=sectionKey;
 }
}
export function manual14ChunkKey([x,y,z]){
 const section=sectionForY(y);
 if(section===null)throw RangeError('Manual1/4 object is outside playable vertical sections');
 return [Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE),section].join(',');
}
const MATERIAL_COLOR=0; // Preserve source RGB without legacy terrain-specific art.
const MATERIAL_ALPHA=20; // Existing blended, source-alpha Pack 2 shader path.
const CACHE_LIMIT=40,geometryCache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function emit(out,at,p,rgb,alpha=1,uv=[0,0]){
 out.push(p[0]+at[0],p[1]+at[1],p[2]+at[2],
  rgb[0],rgb[1],rgb[2],uv[0],uv[1],
  alpha<.999?MATERIAL_ALPHA+clamp(alpha,.02,.998):MATERIAL_COLOR);
}
function trianglesForPack1(asset,compact){
 const out=[],transparent=[],contactFaces=new Array(6);
 const original=candidateSurface(asset.numericId,asset.orientation,asset.variant??'lower');
 const textureCache=new Map();
 const rows=compact?compactPack1FaceRows(asset.numericId,asset.orientation,asset.variant??'lower'):null;
 for(const [index,face] of original.quads.entries()){
  const indices=rows?.[index];
  if(indices){
   const axis=face.normal.findIndex(Boolean), side=Number(face.normal[axis]>0);
   if(face.positions.every(position=>position[axis]===side)){
    const slot=axis*2+side;
    const rectangle=[0,1,2].filter(i=>i!==axis).flatMap(i=>{
     const values=face.positions.map(position=>position[i]);
     return [Math.min(...values),Math.max(...values)];
    }).join(',');
    // Multiple co-planar pieces don't have a single whole-face match.
    contactFaces[slot]=contactFaces[slot]===undefined?{rectangle,start:out.length}:null;
   }
   for(const [triangle,row] of indices.entries()){
    const offset=triangle*3;
    for(const [corner,uv] of [[0,[0,0]],[1,[1,0]],[2,[0,1]]]){
     out.push(...face.positions[offset+corner],row,0,0,...uv,COMPACT_PACK1_MATERIAL);
    }
   }
   continue;
  }
  const textureKey=face.role+'|'+face.face;
  let texture=textureCache.get(textureKey);
  if(!texture){texture=candidateFaceTexture(asset.numericId,face.role,face.face,24);textureCache.set(textureKey,texture);}
  const light=FACE_LIGHT[face.face]??.85;
  for(let start=0;start<6;start+=3){
   samplePack1Triangle(face,start,texture,(_i,_j,_upper,vertices,rgba)=>{
    if(rgba[3]<.5)return; // Exact source alpha-cutout art, never opaque foliage planes.
    const output=rgba[3]<.999?transparent:out;
    const rgb=rgba.slice(0,3).map(c=>c*light);
    for(const v of vertices)emit(output,[0,0,0],v.p,rgb,rgba[3],v.uv);
   });
  }
 }
 return {opaque:new Float32Array(out),transparent:new Float32Array(transparent),contactFaces};
}
function trianglesForPack4(asset){
 const rendered=pack4BuilderAsset(asset.asset,{candidateId:asset.numericId,rotation:asset.orientation,assembly:asset.variant});
 const opaque=[],transparent=[];
 for(const [source,out] of [[rendered.previewMesh.opaque,opaque],
                            [rendered.previewMesh.translucent,transparent]]){
  const stride=rendered.previewMesh.stride;
  if(stride!==10||source.length%stride)throw Error('Invalid authored Pack 4 preview ABI');
  for(let i=0;i<source.length;i+=stride){
   const p=[source[i],source[i+1],source[i+2]],color=[source[i+6],source[i+7],source[i+8]];
   const a=source[i+9];
   if(a>.001)emit(a<.999?transparent:out,[0,0,0],p,color,a,[p[0],p[1]]);
  }
 }
 // Exact Archive518 source-local stone sill; ordinary stock glass unchanged.
 for(const b of asset.sillFeet??[]){for(const face of [[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]])for(const i of [0,1,2,0,2,3]){const p=[0,1,2].map(j=>b[j+3*((face[i]>>j)&1)]);emit(opaque,[0,0,0],p,asset.sillTint??[.57,.54,.49],1,[p[0],p[1]]);}}
 // A split opaque draw can only meet another cell directly underneath.
 let insetSides=true;
 for(let i=0;i<opaque.length;i+=9){
  if(!(opaque[i]>0&&opaque[i]<1&&opaque[i+1]>=0&&opaque[i+1]<1&&opaque[i+2]>0&&opaque[i+2]<1)){
   insetSides=false;
   break;
  }
 }
 return {opaque:new Float32Array(opaque),transparent:new Float32Array(transparent),insetSides};
}
function stockShopTransom(source){
 return ["4bd45bc0ccf46bd2a9f6f9fe98edaa1deebd70eecae88e2a86dba81c78c8fb8b","2ad1201ead0bf8dc065459703a909eeaf70393249d0709b250b4bfe7bad10ecc"].includes(source);
}
function geometry(asset,compact=false){
 const fitted=asset.fittedParts; if(fitted)asset={...asset,shape:asset.fittedStockShape};
 compact=compact&&asset.sourcePack===1&&asset.numericId<=23&&asset.variant!=='upper';
 const key=[asset.numericId,asset.orientation,asset.variant??'',compact,asset.sillFeet?[asset.sillProfile??'archive518-legacy-pad',...(asset.sillTint??[.57,.54,.49])].join(','):'',asset.fittedShapeKey??''].join(':');
 if(geometryCache.has(key))return geometryCache.get(key);
 // Pack 1 upper slabs/stairs have variant-owned physical geometry. Never
 // silently substitute lower faces; the generic union renderer is used instead.
 let parts;
 if(asset.sourcePack===1&&asset.variant==='upper'){
  const out=[];
  const faces=[
   {corners:b=>[[b[0],b[1],b[2]],[b[0],b[1],b[5]],[b[0],b[4],b[5]],[b[0],b[4],b[2]]],side:'west'},
   {corners:b=>[[b[3],b[1],b[5]],[b[3],b[1],b[2]],[b[3],b[4],b[2]],[b[3],b[4],b[5]]],side:'east'},
   {corners:b=>[[b[0],b[1],b[5]],[b[3],b[1],b[5]],[b[3],b[1],b[2]],[b[0],b[1],b[2]]],side:'bottom'},
   {corners:b=>[[b[0],b[4],b[2]],[b[3],b[4],b[2]],[b[3],b[4],b[5]],[b[0],b[4],b[5]]],side:'top'},
   {corners:b=>[[b[3],b[1],b[2]],[b[0],b[1],b[2]],[b[0],b[4],b[2]],[b[3],b[4],b[2]]],side:'north'},
   {corners:b=>[[b[0],b[1],b[5]],[b[3],b[1],b[5]],[b[3],b[4],b[5]],[b[0],b[4],b[5]]],side:'south'}
  ];
  for(const box of asset.shape.visibleBoxes){
   for(const {corners,side} of faces){
    const p=corners(box),t=candidateFaceTexture(asset.numericId,'stone',side,24);
    const rgba=texel(t,.5,.5),rgb=rgba.slice(0,3).map(x=>x*FACE_LIGHT[side]);
    for(const idx of [0,1,2,0,2,3])emit(out,[0,0,0],p[idx],rgb,rgba[3]);
   }
  }
  parts={opaque:new Float32Array(out),transparent:new Float32Array(0)};
 }else{
  parts=asset.sourcePack===1?trianglesForPack1(asset,compact):trianglesForPack4(asset);
 }
 if(fitted){
  const clear=fitted.filter(p=>p.material==='clearGlass');
  if(clear.length){
   if(asset.asset!=='pack4:032'||clear.length!==1||(clear[0].source!==snow.sourceVersion&&!stockShopTransom(clear[0].source)))throw Error('Unbound fitted transom');
   const glass=[];
   const b=clear[0].box;
   for(const face of [[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]])for(const i of [0,1,2,0,2,3]){
    const pos=[0,1,2].map(j=>b[j+3*((face[i]>>j)&1)]);
    emit(glass,[0,0,0],pos,clear[0].tint,.27,[pos[0],pos[1]]);
   }
   parts={...parts,transparent:new Float32Array([...parts.transparent,...glass])};
  }
  parts={...parts,opaque:fittedBearingRuntime.appendPacked(parts.opaque,clear.length?fitted.filter(p=>p.material!=='clearGlass'):fitted,[0,0,0],MATERIAL_COLOR),insetSides:false};
 }
 if((parts.opaque.length+parts.transparent.length)/9>legacySectionVertices)
  throw RangeError('One authored manual1/4 shape exceeds mobile vertex budget');
 if(geometryCache.size>=CACHE_LIMIT)geometryCache.delete(geometryCache.keys().next().value);
 geometryCache.set(key,parts);
 return parts;
}

const meshVertices=parts=>(parts.opaque.length+parts.transparent.length)/9;
function indexedManualOpaque({opaque},constantMaterial=false){
 let part=indexedOpaqueCache.get(opaque);
 if(!part){
  part=indexTerrainTriangles([opaque]);
  if(constantMaterial)for(let i=8;i<part.vertices.length;i+=9)if(!Object.is(part.vertices[i],MATERIAL_COLOR))
   throw Error('Invalid opaque Pack 4 material');
  indexedOpaqueCache.set(opaque,part);
 }
 return part;
}

function indexedPack4Section(entries,parts,inputs,maxVertices,section,maxInputs){
 if(section<=0||inputs>maxInputs||
    entries.some(entry=>entry.sourcePack!==4)||parts.some(part=>part.transparent.length))return null;
 const indexed=parts.map(part=>indexedManualOpaque(part,true));
 const vertices=indexed.reduce((sum,part)=>sum+part.vertices.length/9,0);
 const bytes=vertices*packedOpaqueStride*Float32Array.BYTES_PER_ELEMENT+inputs*Uint16Array.BYTES_PER_ELEMENT;
 if(vertices>MAX_INDEXED_TERRAIN_VERTICES||vertices>maxVertices||bytes>maxVertices*9*Float32Array.BYTES_PER_ELEMENT)return null;
 return {vertices,inputs,indexed};
}

const indexedTransparentCache=new WeakMap();
// Pure transparent Pack 4 sections only (no opaque faces, no Pack 1): lossless shared-vertex elements in the exact
// authored triangle and corner order, under the inherited stored-vertex, element and byte ceilings.
function indexedTransparentSection(entries,parts,inputs,maxVertices,section,maxInputs){
 if(section<0||inputs>maxInputs||!entries.length||entries.some(entry=>entry.sourcePack!==4)||
    parts.some(part=>part.opaque.length||!part.transparent.length))return null;
 const indexed=parts.map(({transparent})=>{
  let part=indexedTransparentCache.get(transparent);
  if(!part)indexedTransparentCache.set(transparent,part=indexTerrainTriangles([transparent]));
  return part;
 });
 const vertices=indexed.reduce((sum,part)=>sum+part.vertices.length/9,0);
 const bytes=vertices*9*Float32Array.BYTES_PER_ELEMENT+inputs*Uint16Array.BYTES_PER_ELEMENT;
 if(vertices>MAX_INDEXED_TERRAIN_VERTICES||vertices>maxVertices||bytes>maxVertices*9*Float32Array.BYTES_PER_ELEMENT)return null;
 return {vertices,inputs,indexed};
}

/** Only pair whole congruent opaque faces within a fixed two-cell cube. */
function masonryContacts(entries,parts){
 const offsets=new Map(),byCell=new Map();
 for(const [index,{at}] of entries.entries())byCell.set(at.join(','),index);
 let faces=0;
 function hide(index,start){
  let row=offsets.get(index);
  if(!row)offsets.set(index,row=new Set());
  row.add(start);
  faces++;
 }
 for(const [index,{at}] of entries.entries()){
  const part=parts[index];
  if(!part.contactFaces||part.opaque.length<36*9||part.transparent.length)continue;
  for(let axis=0;axis<3;axis++){
   const near=part.contactFaces[axis*2+1];
   if(!near||at[axis]%2!==0)continue;
   const other=byCell.get(at.map((value,i)=>value+Number(i===axis)).join(','));
   const neighbor=parts[other],far=neighbor?.contactFaces?.[axis*2];
   if(!far||neighbor.opaque.length<36*9||neighbor.transparent.length||near.rectangle!==far.rectangle)continue;
   hide(index,near.start);
   hide(other,far.start);
  }
 }
 // A removal can expose three neighbor faces at most. Each edge restores
 // 12 ordered vertices across its two faces, and every paired row starts
 // with at least 36. In-place removal therefore cannot increase the cost.
 return {offsets,byCell,vertices:faces*6};
}

function contactGeometry(entries,parts,vertices,maxVertices,section,maxInputs){
 if(section<0||parts.some(part=>part.transparent.length))return null;
 const contacts=masonryContacts(entries,parts);
 const ordered=vertices-contacts.vertices;
 if(ordered<=maxVertices)return {vertices:ordered,contacts};
 if(ordered>maxInputs)return null;
 const packedRows=entries.filter(entry=>entry.sourcePack===4);
 if(!packedRows.length)return null;
 const packedParts=[];
 for(const [index,row] of entries.entries()){
  if(row.sourcePack!==4)continue;
  const [x,y,z]=row.at,below=contacts.byCell.get([x,y-1,z].join(','));
  if(!parts[index].insetSides||entries[below]?.sourcePack===1)return null;
  packedParts.push(parts[index]);
 }
 const packedInputs=packedParts.reduce((count,part)=>count+meshVertices(part),0);
 const packed=indexedPack4Section(packedRows,packedParts,packedInputs,maxVertices,section,maxInputs);
 if(!packed)return null;
 const masonry=ordered-packedInputs;
 const total=masonry+packed.vertices;
 const bytes=masonry*36+packed.vertices*32+packedInputs*Uint16Array.BYTES_PER_ELEMENT;
 if(total>maxVertices||bytes>maxVertices*36)return null;
 return {vertices:total,contacts,packed,packedRows};
}
function geometryAtBudget(entries,maxVertices,allowCompactPack1,section,maxInputs,compactThreshold=maxVertices,preferSafePack=false){
 let parts=entries.map(asset=>geometry(asset));
 let vertices=parts.reduce((sum,part)=>sum+meshVertices(part),0);
 let compact=false;
 if(vertices>compactThreshold&&allowCompactPack1){
  parts=entries.map(asset=>geometry(asset,true));
  vertices=parts.reduce((sum,part)=>sum+meshVertices(part),0);
  compact=true;
 }
 if(vertices<=maxVertices&&!preferSafePack)return {vertices,parts,compact};
 const packed=indexedPack4Section(entries,parts,vertices,maxVertices,section,maxInputs);
 if(packed)return {vertices:packed.vertices,parts,compact,packed};
 const transparent=indexedTransparentSection(entries,parts,vertices,maxVertices,section,maxInputs);
 if(transparent)return {vertices:transparent.vertices,parts,compact,indexedTransparent:transparent};
 if(vertices<=maxVertices)return {vertices,parts,compact};
 const mixed=section>=0&&vertices<=maxInputs&&entries.some(row=>row.sourcePack===1)&&
  entries.some(row=>row.sourcePack===4)&&!parts.some(part=>part.transparent.length);
 const tryContactGeometry=()=>({vertices,parts,compact,
  ...(compact?contactGeometry(entries,parts,vertices,maxVertices,section,maxInputs):null)});
 if(!mixed)return tryContactGeometry();
 // Removing every fitting must leave a valid original Pack 1 section.
 const pack1Inputs=parts.reduce((sum,part,i)=>sum+(entries[i].sourcePack===1?part.opaque.length/9:0),0);
 if(pack1Inputs>maxVertices)return tryContactGeometry();
 const indexed=parts.map((part,i)=>indexedManualOpaque(part,entries[i].sourcePack===4));
 const storedVertices=indexed.reduce((sum,part)=>sum+part.vertices.length/9,0);
 const bytes=storedVertices*9*Float32Array.BYTES_PER_ELEMENT+vertices*Uint16Array.BYTES_PER_ELEMENT;
 if(storedVertices>MAX_INDEXED_TERRAIN_VERTICES||storedVertices>maxVertices||bytes>maxVertices*9*Float32Array.BYTES_PER_ELEMENT)return tryContactGeometry();
 return {vertices:storedVertices,parts,compact,indexedOpaque:{vertices:storedVertices,inputs:vertices,indexed}};
}

function sectionGeometry(entries,maxVertices,allowCompactPack1,section){
 // Keep previously admitted meshes on their exact representation/triangle path.
 const legacy=geometryAtBudget(entries,Math.min(maxVertices,legacySectionVertices),allowCompactPack1,section,legacyIndexedInputs);
 if(legacy.vertices<=Math.min(maxVertices,legacySectionVertices)||maxVertices<=legacySectionVertices)return legacy;
 return geometryAtBudget(entries,maxVertices,allowCompactPack1,section,MANUAL14_PACKED_INPUTS_PER_CHUNK,legacySectionVertices,true);
}

export function meshManual14Chunk(layer,cx,cz,section=0,{maxVertices=MANUAL14_VERTICES_PER_CHUNK,beforeUpperOpaque}={}){
 if(!layer||typeof layer.entries!=='function'||![cx,cz,section,maxVertices].every(Number.isInteger)||
   maxVertices<0||maxVertices>MANUAL14_VERTICES_PER_CHUNK)
  throw TypeError('Invalid manual1/4 chunk mesh request');
 const {minY,maxY}=sectionBounds(section),worldX=cx*CHUNK_SIZE,worldZ=cz*CHUNK_SIZE;
 const opaque=[],transparent=[];
 const entries=(layer.entriesInSection?.(cx,cz,section)??layer.entries()).filter(({at:[x,y,z]})=>
  x>=worldX&&x<worldX+CHUNK_SIZE&&z>=worldZ&&z<worldZ+CHUNK_SIZE&&y>=minY&&y<=maxY);
 const compiled=sectionGeometry(entries,maxVertices,layer.allowCompactPack1===true,section);
 // The stock Pack3 owner keeps its original roof instancing/indexing. Only authenticated source-local roof bearing pads use this additive opaque stream.
 const inSection=([x,y,z])=>x>=worldX&&x<worldX+CHUNK_SIZE&&z>=worldZ&&z<worldZ+CHUNK_SIZE&&y>=minY&&y<=maxY;
 const extra=[...fittedBearingRuntime.roofRows(layer.world,inSection),...fittedBearingRuntime.worldCells(layer.world,'local:').filter(inSection).map(at=>({at,parts:fittedBearingRuntime.emptyParts(layer.world,at)})),...fittedBearingRuntime.worldCells(layer.world,'biome130:').filter(inSection).map(at=>({at,parts:fittedBearingRuntime.biomeParts(layer.world,at)}))];
 const extraVertices=extra.reduce((n,r)=>n+r.parts.length*36,0);
 if(compiled.vertices+extraVertices>maxVertices)throw new Manual14ChunkBudgetExceeded([cx,cz,section].join(','));
 if(compiled.vertices>maxVertices)throw RangeError('Manual 1/4 chunk exceeds bounded iPhone triangle budget');
 const indexedSection=compiled.packed??compiled.indexedOpaque??compiled.indexedTransparent;
 if(section>0&&!indexedSection&&beforeUpperOpaque){
  const count=compiled.parts.reduce((n,part)=>n+part.opaque.length/9,0)-(compiled.contacts?.vertices??0)+extraVertices;
  if(count)beforeUpperOpaque(count);
 }
 let draw;
 if(indexedSection){
  const {indexed,inputs,vertices:count}=indexedSection;
  const stride=compiled.packed?packedOpaqueStride:9;
  if(count>MAX_INDEXED_TERRAIN_VERTICES)throw new RangeError('Manual 1/4 exceeds addressable Uint16 vertices');
  const vertices=new Float32Array(count*stride),indices=new Uint16Array(inputs);
  let vertexOffset=0,indexOffset=0;
  const indexedRows=compiled.packedRows??entries;
  for(const [index,{at:[x,y,z]}] of indexedRows.entries()){
   const part=indexed[index];
   for(let i=0;i<part.vertices.length;i+=9){
    const offset=(vertexOffset+i/9)*stride;
    vertices[offset]=part.vertices[i]+x;
    vertices[offset+1]=part.vertices[i+1]+y;
    vertices[offset+2]=part.vertices[i+2]+z;
    vertices.set(part.vertices.subarray(i+3,i+stride),offset+3);
   }
   for(const value of part.indices)indices[indexOffset++]=vertexOffset+value;
   vertexOffset+=part.vertices.length/9;
  }
  draw=compiled.packed?{packedOpaque:{vertices,indices}}:compiled.indexedTransparent?
   {indexedTransparent:{vertices,indices}}:{indexedOpaque:{vertices,indices}};
 }
 for(const [index,asset] of (draw&&!compiled.packedRows?[]:entries).entries()){
  if(compiled.packedRows&&asset.sourcePack===4)continue;
  const [x,y,z]=asset.at,parts=compiled.parts[index];
  const add=(dest,arr,hidden)=>{for(let i=0;i<arr.length;i+=9){
    if(hidden?.has(i)){i+=45;continue;}
    dest.push(arr[i]+x,arr[i+1]+y,arr[i+2]+z,
      arr[i+3],arr[i+4],arr[i+5],arr[i+6],arr[i+7],arr[i+8]);
  }};
  add(opaque,parts.opaque,compiled.contacts?.offsets.get(index));add(transparent,parts.transparent);
 }
 const appended=extra.reduce((buf,e)=>fittedBearingRuntime.appendPacked(buf,e.parts,e.at,MATERIAL_COLOR),new Float32Array(opaque));
 // Keep the existing draw order and indexed fitting receiver. Only a pure
 // upper packet of this source's roof bearings can enter this branch.
 const snowOnly=section>0&&!entries.length&&!draw&&extra.length>0&&
   extra.every(r=>r.parts.length===1&&(r.parts[0].source===snow.sourceVersion||r.parts[0].source==="20d2cc6aed51dabcf02c02dbfd949bec172a85d7550d9380b623d66d98c873c7"))
 if(snowOnly){
  const indexedOpaque=indexTerrainTriangles([appended])
  if(indexedOpaque.indices.length!==extraVertices||indexedOpaque.vertices.length/9>MAX_INDEXED_TERRAIN_VERTICES)
   throw new Manual14ChunkBudgetExceeded([cx,cz,section].join(','))
  draw={indexedOpaque}
 }
 return Object.freeze({opaque:snowOnly?new Float32Array():appended,transparent:new Float32Array(transparent),
   ...draw,
   instances:entries.length,vertices:compiled.vertices+extraVertices,
   compactPack1:compiled.compact&&(!compiled.packed||Boolean(compiled.packedRows)),
   authoringSource:'original-Pack1-pixels-and-Pack4-material-meshes'});
}

// Fail-closed PRE-SAVE validation of all manual14 objects, including shapes in
// chunks not currently loaded on the GPU. No GPU allocations or world writes.
// Because the actual source geometry cache is shared with the mesh builder,
// counts exactly match the authored triangle cost used by WebGL2 streaming.
export function validateManual14ChunkBudgets(entries,{
 maxVertices=MANUAL14_VERTICES_PER_CHUNK,allowCompactPack1=false
}={}){
 if(!Array.isArray(entries)||entries.length>2048||
    !Number.isInteger(maxVertices)||maxVertices<1||maxVertices>MANUAL14_VERTICES_PER_CHUNK)
  throw TypeError('Invalid manual1/4 preflight entries or mobile budget');
 const buckets=new Map();
 let busiest=0;
 for(const entry of entries){
  if(!entry||!Array.isArray(entry.at)||entry.at.length!==3||
     !entry.at.every(Number.isSafeInteger))throw TypeError('Invalid physical preflight coordinate');
  const name=manual14ChunkKey(entry.at);
  let rows=buckets.get(name);
  if(!rows)buckets.set(name,rows=[]);
  rows.push(entry);
 }
 for(const [name,rows] of buckets){
  const {vertices:current}=sectionGeometry(rows,maxVertices,allowCompactPack1===true,Number(name.split(',').at(-1)));
  if(current>maxVertices)
   throw new Manual14ChunkBudgetExceeded(name);
  busiest=Math.max(busiest,current);
 }
 return Object.freeze({instances:entries.length,chunkSections:buckets.size,
  busiestVertices:busiest,maxVertices,allSectionsWithinBudget:true});
}

