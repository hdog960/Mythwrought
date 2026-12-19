import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { authenticatePinnedBlueprint,openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { createPack3RuntimeStage,meshPack3PhysicalAsset,pack3HasFullRoofUnderlay,validatePack3ChunkVertexBudget } from '../src/builder-assets/pack3-runtime.mjs';
import { resolveAuthoredPack3Asset } from '../src/builder-assets/pack3.mjs';
import { removeHiddenRoofUnderlayFaces,touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';
import { COMPACT_PACK3_ROOF_MATERIAL,PACK3_LITERAL_ROOF_TAG,PACK3_LITERAL_ROOF_CODE_SCALE } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { indexTerrainTriangles } from '../src/indexed-terrain-geometry.mjs';
// node tests/civ-original-battlement-gates-native.mjs <pinned-builder-root> <screen.json> <new-report.json>
const [builder,proof,output]=process.argv.slice(2);
assert.ok(builder&&proof&&output,'Pass the Builder root, frozen phase screen and a fresh native report.');
const {builderHead,builderTree,inherited,sources}=await openPinnedBuilderSources(builder);
const frozen=JSON.parse(await readFile(proof,'utf8'));
assert.deepEqual([frozen.builderHead,frozen.builderTree],[builderHead,builderTree]);
const screen=frozen.results;
const base='d200d510db47266857801ce58db8f7fccfbb39c3',runtime='src/builder-assets/pack3-runtime.mjs';
const raw=execFileSync('git',['show',base+':'+runtime],{encoding:'utf8'});
const candidateBytes=await readFile(runtime);
const home=pathToFileURL(resolve(runtime));
// Use the unchanged published renderer for the exact same original overlay.
const oldSource=raw.replace(/(from\s+)(['"])(\.[^'"]+)\2/g,(_all,prefix,quote,name)=>prefix+quote+new URL(name,home).href+quote);
const before=await import('data:text/javascript;base64,'+Buffer.from(oldSource).toString('base64'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const bytes=view=>Buffer.from(view.buffer,view.byteOffset,view.byteLength);
const world=()=>({seed:180,edits:new Map(),get:()=>0});
const scope={allowIndexed:true,worldId:'frozen-battlement-section'};
const opts={allowAuthoredRoofs:true};
const isLiteral=value=>value>=COMPACT_PACK3_ROOF_MATERIAL+PACK3_LITERAL_ROOF_TAG;
function exactBattle(source,index,part,entry){
  const {vertices,indices}=part, vertex=indices[index]*9, anchor=indices[index+2-index%3]*9;
  const tag=vertices[vertex+8];
  assert.ok(isLiteral(tag));
  const bits=(tag-COMPACT_PACK3_ROOF_MATERIAL-PACK3_LITERAL_ROOF_TAG)*PACK3_LITERAL_ROOF_CODE_SCALE;
  for(let axis=0;axis<3;axis++){
    assert.equal(vertices[vertex+axis],Math.fround(source[axis]+entry.at[axis]));
    assert.equal(vertices[anchor+3+axis],source[axis+3]);
  }
  for(let axis=0;axis<2;axis++){
    const k=vertices[anchor+6+axis];
    assert.equal(((bits>>(k>>1))&1)^(k&1),source[axis+6]);
  }
  assert.equal(source[8],3);
}
function view(stage,xyz){
  const [cx,cz,section]=xyz;
  const packed=stage.compactChunkMesh(cx,cz,section);
  assert.ok(packed);
  return {packed,vertexSha256:sha(bytes(packed.vertices)),indexSha256:sha(bytes(packed.indices)),
    vertices:packed.vertices.length/9,raw:packed.indices.length,bytes:packed.vertices.byteLength+packed.indices.byteLength};
}
function checkSource(stage,xyz,packed){
  const [cx,cz,section]=xyz;
  const entries=stage.entries().filter(({at:[x,y,z]})=>Math.floor(x/16)===cx&&Math.floor(z/16)===cz&&runtimeSectionForY(y)===section);
  const masks=touchingRoofUnderlays(entries,pack3HasFullRoofUnderlay);
  const sources=entries.map(entry=>{
    const {asset,yaw,authoredRoof}=entry;
    const original=meshPack3PhysicalAsset(asset,yaw,authoredRoof).vertices;
    return {entry,original,culled:masks.has(entry)?removeHiddenRoofUnderlayFaces(original,masks.get(entry)):original};
  });
  // The fallback can preserve all source faces when the raw limit permits.
  const cull=sources.reduce((sum,{original})=>sum+original.length/9,0)!==packed.indices.length;
  let cursor=0,count=0;
  for(const {entry,original,culled} of sources){
    const source=cull?culled:original;
    if(entry.asset==='pack3:070') {
      for(let i=0;i<source.length;i+=9)exactBattle(source.subarray(i,i+9),cursor+i/9,packed,entry);
      count++;
    }
    cursor+=source.length/9;
  }
  assert.equal(cursor,packed.indices.length);
  return {count,entries,cull};
}
const verified=[];
for(const original of screen.filter(row=>row.example)){
 const {id,version,example:{phase,affected}}=original, pin=sources.get(id);
 const blueprint=await inherited.inspectBlueprint(id,pin.version);
 const payload=authenticatePinnedBlueprint(blueprint,pin);
 assert.equal(version,pin.version);assert.equal(payload,original.payload);
 const exact=blueprint.modules.flatMap(({cells})=>cells).filter(([, , , material])=>material.startsWith('pack3:')).map(([x,y,z,asset, authored])=>{
   const orientation=authored?.orientation??0;
   const source=resolveAuthoredPack3Asset(asset,orientation);
   return {at:[x+phase[0],y+phase[1],z+phase[2]],asset,orientation,
     ...(source.kind==='roof-surface'&&{authoredRoof:true})};
 });
 assert.equal(exact.length,original.roofCells);
 const old=before.createPack3RuntimeStage(world(),scope);
 assert.throws(()=>old.placeMany(exact,opts),e=>e instanceof before.Pack3ChunkBudgetExceeded);
 assert.equal(old.size(),0);
 const state=world(),stage=createPack3RuntimeStage(state,scope);
 validatePack3ChunkVertexBudget(exact,{allowIndexed:true});
 assert.equal(stage.placeMany(exact,opts),exact.length);
 const saved=stage.serialize(),cold=createPack3RuntimeStage(world(),scope);
 assert.equal(cold.restore(saved),exact.length);
 assert.equal(cold.serialize(),saved);
 const sections=[];
 for(const [key,sizing] of affected){
   const xyz=key.split(',').map(Number);
   const {packed, ...metric}=view(stage,xyz);
   assert.ok(metric.raw>=sizing.literal[0]&&metric.raw<=sizing.ordinary[0]&&metric.raw<=24000);
   assert.ok(metric.vertices<=12000&&metric.bytes<=432000);
   assert.deepEqual(view(cold,xyz).packed,packed);
   const source=checkSource(stage,xyz,packed);
   assert.equal(source.count,sizing.geometries['pack3:070']);
   const edits=[];
   // A standalone battlement and an existing same-owner roof contact both change the draw.
   for(const original of [source.entries.find(({asset})=>asset==='pack3:070'),source.entries.find(pack3HasFullRoofUnderlay)].filter(Boolean)){
     const {at,asset,yaw,authoredRoof}=original;
     assert.equal(stage.remove(at),true);
     const after=stage.compactChunkMesh(...xyz);
     let ordinaryAfterRemoval;
     if(after)assert.ok(after.indices.length<=24000&&after.vertices.length/9<=12000&&after.vertices.byteLength+after.indices.byteLength<=432000);
     else {
       const original=stage.chunkMesh(...xyz,{maxVertices:24000}), indexed=indexTerrainTriangles([original]);
       ordinaryAfterRemoval={raw:original.length/9,vertices:indexed.vertices.length/9,bytes:indexed.vertices.byteLength+indexed.indices.byteLength};
       assert.ok(ordinaryAfterRemoval.raw<=12000||ordinaryAfterRemoval.vertices<=12000&&ordinaryAfterRemoval.bytes<=432000);
     }
     assert.equal(stage.placeMany([{at,asset,orientation:yaw,...(authoredRoof&&{authoredRoof:true})}],opts),1);
     assert.equal(stage.serialize(),saved);
     assert.deepEqual(view(stage,xyz).packed,packed);
     edits.push({asset,at,remainingInputs:after?.indices.length??ordinaryAfterRemoval.raw});
   }
   sections.push({key,priorSizing:sizing.existing,...metric,battlements:source.count,cull:source.cull,edits});
 }
 assert.equal(state.edits.size,0);
 verified.push({id,version,payload,phase,exactPack3Cells:exact.length,candidatePhaseCount:original.nextFits,
   oldWholeOverlay:'refused current section budget atomically',updatedWholeOverlay:'mounted and recovered exact sidecar in native isolated world',
   snapshot:sha(saved),sections});
}
assert.equal(verified.length,3,'The exact R3 qualification scope needs all three originals');
await writeFile(output,JSON.stringify({builderHead,builderTree,oldRuntime:base,oldRuntimeSha256:sha(raw),candidateRuntimeSha256:sha(candidateBytes),
 scope:'Exact authored Pack 3 geometry only in a controlled air world. Terrain, service and installed qualification remain separate.',
 verified},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(verified.map(row=>[row.id,row.exactPack3Cells,row.sections.length])));
