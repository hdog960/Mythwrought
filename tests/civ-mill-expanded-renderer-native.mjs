import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { createManual14ExpandedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { fingerprintManual14Rows, manual14ExpandedKeys, openManual14ExpandedStore, prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { candidateSurface } from '../src/block-packs/pack-1/webgl2-candidates.mjs';
import { biome130Block } from '../src/biome130-registry.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { runtimeMeshKey } from '../src/world-height.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded, admitUpperGpuBatch, createUpperBatchBuilder, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';

// node tests/civ-mill-expanded-renderer-native.mjs <pinned-builder-root> <new-report.json> [authenticated-transfer-cache] [--surface]
const [builder, output, ...options] = process.argv.slice(2);
assert.ok(builder && output, 'Provide a frozen Builder checkout and new report path');
const surface=options.includes('--surface');
const transferCache=options.find(value=>!value.startsWith('--'));
const begin = performance.now();
const base = '9d2ab21d';
const historicalPath = 'src/builder-assets/manual14-mesh.mjs';
const historicalBytes = execFileSync('git', ['show', base + ':' + historicalPath]);
const historicalUrl = new URL('../' + historicalPath, import.meta.url);
const historical = historicalBytes.toString().replace(/(from\s+)(['"])(\.[^'"]+)\2/g,
  (_match, token, quote, name) => token + quote + new URL(name, historicalUrl).href + quote);
const before = await import('data:text/javascript;base64,' + Buffer.from(historical).toString('base64'));
const id = 'r3:mill:desert:medium:1', origin = [8,surface?17:33,9];
const scope = { seed: 180, generator: 'mythwrought-world-ascension-v120' };
const fittingSection=surface?1:2;
const phasesThatChanged = [[0,0,fittingSection],[1,0,fittingSection],[2,1,fittingSection]].map(coords=>coords.join(','));
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const source = sources.get(id);
assert.equal(source.version,'c877c428155e0878f4d8e88c0e8d60a89a349012ea01735225197ba7b0464cd5');
const { blueprint, archiveRead } = await readPinnedBlueprint(inherited,source,transferCache);
const recipeBytes = Buffer.from(JSON.stringify(blueprint));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = value => Buffer.from(value.buffer,value.byteOffset,value.byteLength);
const same = (actual,expected) => assert.ok(bytes(actual).equals(bytes(expected)), 'Ordered source float bytes differ');
const cells = originalModuleStaticPlacements(blueprint,source.version)
  .map(row => ({...row,at:row.at.map((value,i) => value+origin[i])}));
assert.equal(cells.length,3871);
const world = new Pack2LiveWorld(new VoxelWorld(scope.seed));
const rows=[],type = new Map();
let terrain = 0, pack2 = 0;
for(const placement of cells){
  const { at,asset } = placement;
  type.set(at.join(','),asset);
  if(asset.startsWith('builtin:')||asset.startsWith('biome130:')){
    const material=asset==='builtin:stone'?BLOCK.STONE:asset==='builtin:wood'?BLOCK.WOOD:biome130Block(asset).blockId;
    assert.equal(world.set(...at,material),true);
    terrain++;
    continue;
  }
  const shape=resolveManualFivePackAsset(asset,placement);
  if(shape.sourcePack===2){
    assert.equal(world.placePack2(...at,shape.numericId,{rotation:shape.orientation}),true);
    pack2++;
  }else{
    assert.ok(shape.sourcePack===1||shape.sourcePack===4);
    rows.push({asset,numericId:shape.numericId,at,orientation:shape.orientation,...(shape.variant!==null&&{variant:shape.variant})});
  }
}
assert.equal(rows.length,2267);
const ref={canonicalId:id,sourceVersion:source.version,origin,turns:0,count:rows.length,
  recipeSha256:digest(recipeBytes),rowsSha256:await fingerprintManual14Rows(rows)};
const data=new Map();
const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
const keys=manual14ExpandedKeys(scope.seed);
const plan=await prepareManual14Expansion(storage,{...scope,legacyAuthoredTerrain:null});
for(const name of ['fence','previousGood','primary'])storage.setItem(keys[name],plan.staged[name]);
const open=()=>openManual14ExpandedStore(storage,{...scope,hasWriteAuthority:()=>true,resolveSource:request=>{
  assert.deepEqual(request,ref);
  return {recipeBytes,rows};
}});
const store=await open(), ready=await store.prepare({sources:[ref],pages:[]});
assert.deepEqual(store.publish(ready),{ok:true,revision:1,count:rows.length});
const bridge=createManual14ExpandedBridge(world,store,{allowCompactPack1:true});
world.manual14Layer=bridge.layer;
world.manual14Collision=body=>bridge.collision(body);
assert.equal(bridge.layer.size(),rows.length);

const legacy=world.save(), placementPack2=world.pack2Snapshot();
async function reopen(){
  const cold=new Pack2LiveWorld(VoxelWorld.restore(legacy),placementPack2.cells);
  const owner=await open();
  cold.manual14Layer=createManual14ExpandedBridge(cold,owner,{allowCompactPack1:true}).layer;
  assert.equal(cold.manual14Layer.size(),owner.view.count);
  assert.deepEqual(cold.save(),legacy);
  assert.deepEqual(cold.pack2Snapshot(),placementPack2);
  return cold;
}

function referenceMesh(layer, xyz, mesh, takeContact){
  const entries=layer.entriesInSection(...xyz), coordinates=new Map(entries.map(row=>[row.at.join(','),row]));
  const masonry=[],opaqueFittings=[];
  let missing=0;
  const brickFaces=row=>candidateSurface(row.numericId,row.orientation,row.variant??'lower').quads;
  const ends=row=>brickFaces(row).flatMap((face,index)=>{
    const axis=face.normal.findIndex(Boolean), side=face.normal[axis];
    if(!face.positions.every(vertex=>vertex[axis]===Number(side>0)))return [];
    return [{ index, side, axis, extent:[0,1,2].filter(i=>i!==axis).map(i=>
      [Math.min(...face.positions.map(vertex=>vertex[i])),Math.max(...face.positions.map(vertex=>vertex[i]))]).flat() }];
  });
  const references=new Map();
  const possible=row=>{
    const key=[row.numericId,row.orientation,row.variant].join(',');
    if(!references.has(key))references.set(key,ends(row));
    return references.get(key);
  };
  for(const row of entries){
    const pack4=row.sourcePack===4;
    const maxVertices=pack4?12000:row.asset==='pack1:010'?132:36;
    const single=before.meshManual14Chunk({entries:()=>[row],allowCompactPack1:true},...xyz,{maxVertices});
    assert.equal(single.transparent.length,0);
    if(pack4){
      const [x,y,z]=row.at;
      for(let i=0;i<single.opaque.length;i+=9){
        assert.ok(single.opaque[i]>x&&single.opaque[i]<x+1&&single.opaque[i+1]>=y&&
          single.opaque[i+1]<y+1&&single.opaque[i+2]>z&&single.opaque[i+2]<z+1);
      }
      assert.ok(['pack2:013','pack4:057'].includes(type.get([x,y-1,z].join(','))));
      opaqueFittings.push(...single.opaque);
      continue;
    }
    assert.equal(single.compactPack1,true);
    const faces=possible(row), hidden=new Set();
    if(takeContact)for(const face of faces){
      const {axis,side,extent,index}=face, displacement=row.at[axis];
      if((displacement%2===0)!==(side===1))continue;
      const neighborAt=row.at.map((value,i)=>value+(i===axis?side:0));
      const neighbor=coordinates.get(neighborAt.join(','));
      if(neighbor?.sourcePack!==1)continue;
      const against=possible(neighbor).filter(candidate=>candidate.axis===axis&&candidate.side===-side);
      const others=faces.filter(candidate=>candidate.axis===axis&&candidate.side===side);
      if(against.length===1&&others.length===1&&extent.every((v,i)=>v===against[0].extent[i]))hidden.add(index);
    }
    assert.equal(single.opaque.length,brickFaces(row).length*54);
    for(let offset=0;offset<single.opaque.length;offset+=54){
      if(hidden.has(offset/54)){missing+=6;continue;}
      masonry.push(...single.opaque.subarray(offset,offset+54));
    }
  }
  same(mesh.opaque,Float32Array.from(masonry));
  const expanded=new Float32Array(mesh.packedOpaque?.indices.length*9||0);
  if(mesh.packedOpaque){
    const { vertices,indices }=mesh.packedOpaque;
    for(const [index,value] of indices.entries())expanded.set(vertices.subarray(value*8,value*8+8),index*9);
  }
  same(expanded,Float32Array.from(opaqueFittings));
  return { masonry:mesh.opaque.length/9,fittingInputs:expanded.length/9,culledInputs:missing,
    masonrySha256:digest(bytes(mesh.opaque)),expandedFittingsSha256:digest(bytes(expanded)),
    ...(mesh.packedOpaque&&{ fittingVertexSha256:digest(bytes(mesh.packedOpaque.vertices)),
      fittingIndexSha256:digest(bytes(mesh.packedOpaque.indices)) }) };
}

function groundedView(owner){
  const targets=rows.filter(({ at,asset })=>asset==='pack4:057'&&manual14ChunkKey(at)===owner);
  const points=targets.flatMap(({ at })=>[[.5,.5,.2],[.5,.8,.5]].map(offset=>at.map((value,i)=>value+offset[i])));
  const [cx,cz,section]=owner.split(',').map(Number), key=runtimeMeshKey(cx,cz,section);
  const center=points.reduce((sum,point)=>sum.map((value,i)=>value+point[i]/points.length),[0,0,0]);
  const candidates=[];
  for(let x=Math.floor(center[0])-6;x<=center[0]+6;x++)for(let z=Math.floor(center[2])-6;z<=center[2]+6;z++){
    for(const lift of [1,1.5,2,2.5,3,3.5]){
      const feet=origin[1]+lift;
      const stance=[x+.5,feet,z+.5];
      if(collides(world,...stance)||!collides(world,stance[0],feet-.002,stance[2]))continue;
      const eye=[stance[0],feet+1.55,stance[2]], front=center.map((value,i)=>value-eye[i]);
      const distance=Math.hypot(...front);
      if(distance<3||distance>12)continue;
      const forward=front.map(value=>value/distance), level=Math.hypot(forward[0],forward[2]);
      const right=[forward[2]/level,0,-forward[0]/level],up=[-forward[0]*forward[1]/level,level,-forward[2]*forward[1]/level];
      const dot=(left,right)=>left.reduce((sum,value,axis)=>sum+value*right[axis],0);
      const visible=new Set();
      for(const point of points){
        const ray=point.map((value,i)=>value-eye[i]),depth=dot(ray,forward);
        const limit=Math.tan(Math.PI/5)*.83;
        if(depth<=0||Math.abs(dot(ray,right))>depth*limit*668/375||Math.abs(dot(ray,up))>depth*limit)continue;
        const hit=raycast(world,eye,ray,Math.hypot(...ray)+.2)?.hit;
        if(hit&&manual14ChunkKey(hit)===owner&&type.get(hit.join(','))==='pack4:057')visible.add(hit.join(','));
      }
      if(visible.size<3)continue;
      const resident=planHeightStream(world,{x:stance[0],feet,z:stance[2]},chunkWindow(stance[0],stance[2])
        .map(row=>({...row,section:0}))).map(row=>runtimeMeshKey(row.cx,row.cz,row.section));
      if(resident.includes(key))candidates.push({ stance,aim:center,owner:key,visible:[...visible].sort(),resident });
    }
  }
  candidates.sort((left,right)=>right.visible.length-left.visible.length);
  return candidates[0]??{owner:key,reason:'No three-piece grounded native view found in the bounded source search'};
}

const cold=await reopen(), snapshots=[], refusals=[], directComposed=[], directUploads=[];
for(const {at} of rows){
  for(const mode of ['collision','selection'])assert.deepEqual(
    bridge.layer.readShape(...at,mode),cold.manual14Layer.readShape(...at,mode));
}
const assembled=createUpperBatchBuilder(key=>phasesThatChanged.some(text=>runtimeMeshKey(...text.split(',').map(Number))===key));
for(const key of new Set(cells.map(row=>manual14ChunkKey(row.at)))){
  const xyz=key.split(',').map(Number), [cx,cz,section]=xyz, name=runtimeMeshKey(...xyz);
  const manual=meshManual14Chunk(bridge.layer,...xyz), replay=meshManual14Chunk(cold.manual14Layer,...xyz);
  assert.deepEqual(replay,manual);
  const landscape=meshChunk(world,...xyz);
  const mesh=composeTerrainMesh(landscape,null,manual.opaque,null,...xyz,manual.packedOpaque,manual.indexedOpaque);
  const water=pack2WaterSectionVertices(world,...xyz);
  assert.deepEqual(composeTerrainMesh(meshChunk(cold,...xyz),null,replay.opaque,null,...xyz,replay.packedOpaque,replay.indexedOpaque),mesh);
  assert.equal(manual.transparent.length,0);
  let gpuBytes;
  try {
    if(section>0)gpuBytes=validateUpperSectionGeometry(mesh.vertices,water,mesh.indices,manual.packedOpaque);
    assembled.add({key:name,section,...mesh,water,packedOpaque:manual.packedOpaque});
  } catch(error) {
    if(!(error instanceof UpperTerrainBudgetExceeded))throw error;
    const packed=(manual.packedOpaque?.vertices.byteLength??0)+(manual.packedOpaque?.indices.byteLength??0);
    refusals.push({key,reason:error.message,baseBytes:landscape.byteLength,ordinaryManualBytes:manual.opaque.byteLength,
      packed,waterBytes:water.byteLength,combinedBytes:mesh.vertices.byteLength+(mesh.indices?.byteLength??0)+packed+water.byteLength});
  }
  const raw=[landscape,manual.opaque,manual.packedOpaque?.vertices,manual.packedOpaque?.indices,mesh.vertices,mesh.indices,water].filter(Boolean);
  const stageBytes=[...new Set(raw.map(view=>view.buffer))].reduce((sum,value)=>sum+value.byteLength,0);
  if(section>0)assert.ok(stageBytes<=UPPER_STAGE_BYTES);
  if(mesh.indexedUpperFittings){
    assert.ok(!manual.packedOpaque&&!manual.indexedOpaque);
    const reference=new Float32Array(landscape.length+manual.opaque.length);
    reference.set(landscape);
    reference.set(manual.opaque,landscape.length);
    const expanded=new Float32Array(mesh.indices.length*9);
    for(const [index,value] of mesh.indices.entries())expanded.set(mesh.vertices.subarray(value*9,value*9+9),index*9);
    same(expanded,reference);
    directComposed.push({key,legacyBytes:reference.byteLength+water.byteLength,gpuBytes,stageBytes,
      rawSha256:digest(bytes(reference)),vertexSha256:digest(bytes(mesh.vertices)),indexSha256:digest(bytes(mesh.indices)),
      indices:mesh.indices.length});
    directUploads.push({key:name,section,...mesh,water});
  }
  if(!phasesThatChanged.includes(key))continue;
  const oldRows=bridge.layer.entriesInSection(...xyz);
  assert.throws(()=>before.validateManual14ChunkBudgets(oldRows,{allowCompactPack1:true}),error=>error.sectionKey===key);
  const reference=referenceMesh(bridge.layer,xyz,manual,true);
  const manualBytes=manual.opaque.byteLength+(manual.packedOpaque?.vertices.byteLength??0)+(manual.packedOpaque?.indices.byteLength??0);
  assert.ok(manual.vertices<=12000&&manualBytes<=432000&&reference.masonry+reference.fittingInputs<=24000);
  snapshots.push({key,manualVertices:manual.vertices,manualBytes,gpuBytes,stageBytes,...reference});
}
assert.equal(snapshots.length,3);
const upload=admitUpperGpuBatch(new Map(),assembled.finish());
const secondUpload=admitUpperGpuBatch(new Map(),directUploads);
assert.equal(upload.owners,3);
assert.equal(secondUpload.owners,surface?1:2);
const allAffected=new Map([...assembled.finish(),...directUploads].map(item=>[item.key,item]));
const together=()=>admitUpperGpuBatch(new Map(),[...allAffected.values()]);
let allAffectedSingleBatch;
if(surface){
  allAffectedSingleBatch=together();
  assert.deepEqual(allAffectedSingleBatch,upload);
}else{
  assert.throws(together,/aggregate GPU budget exceeded/);
  allAffectedSingleBatch='Refused by inherited staging cap';
}
assert.equal(refusals.length,0);
const splitViews=phasesThatChanged.slice(0,2).map(groundedView);
const editSection=[1,0,fittingSection];
const editRow=bridge.layer.entriesInSection(...editSection).find(row=>row.sourcePack===1&&!bridge.layer.supportsLegacyCell(row.at));
assert.ok(editRow);
const edited=bridge.remove(editRow.at);
assert.deepEqual(edited,{ok:true,count:2266,seed:scope.seed});
const after=meshManual14Chunk(world.manual14Layer,...editSection);
const editedReference=referenceMesh(world.manual14Layer,editSection,after,true);
assert.deepEqual(meshManual14Chunk((await reopen()).manual14Layer,...editSection),after);
assert.ok(after.vertices<=snapshots.find(row=>row.key===editSection.join(',')).manualVertices);
const report={ exactBase:base, historicalMeshSha256:digest(historicalBytes), builderHead,builderTree,
 scope:'Prepared native source, real in-memory expanded store, composition and cold rebuild for every touched section',
 id,sourceVersion:source.version,origin,archiveRead,originalCells:cells.length,manualRows:rows.length,terrain,pack2,
 touchedSections:new Set(cells.map(row=>manual14ChunkKey(row.at))).size,
 firstMixedRefusals:phasesThatChanged, snapshots, directComposed, refusals, splitViews, upload, secondUpload,
 allAffectedSingleBatch,
 edit:{at:editRow.at,revision:store.view.revision,...editedReference},
 elapsedMs:Math.round(performance.now()-begin) };
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report);

