/** Read-only exact surface-bank composition check, before Root reservation/GPU.
 * Same stock physical source buffers, fits, and roof composition. A pass is a
 * preflight only, not render/placement evidence or a GPU/role grant. */
import assert from'node:assert/strict';
import {createHash} from'node:crypto';
import {inspectSavedVillageStage} from'./village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from'../../src/civilization/placement-stage.mjs';
import {meshChunk} from'../../src/voxel.mjs';
import {meshManual14Chunk} from'../../src/builder-assets/manual14-mesh.mjs';
import {composeTerrainMesh,prepareOwnedUpperSource} from'../../src/terrain-mesh-composition.mjs';
import {physicalRegionAt,runtimeMeshKey} from'../../src/world-height.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
export async function preflightSurfaceBankRenderer({sourceBytes,pairBytes,nativeBytes,planBytes,sourceVersion,pairSha256,nativeSha256,planSha256}){
 for(const [b,p]of [[sourceBytes,sourceVersion],[pairBytes,pairSha256],[nativeBytes,nativeSha256],[planBytes,planSha256]])assert(Buffer.isBuffer(b)&&sha(b)===p,'Exact input pin mismatch');
 const source=JSON.parse(sourceBytes),pair=JSON.parse(pairBytes),native=JSON.parse(nativeBytes),plan=JSON.parse(planBytes),scope=villagePlacementStageScope(pair.placement),placed=openVillagePlacementStage(pair.placement,scope).stage,paved=openVillagePlacementStage(pair.paving,scope).stage,[plot]=placed.plots;
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.equal(placed.plots.length,1);assert.deepEqual(paved.plots,[plot]);assert.deepEqual(plan.plot,plot);assert.deepEqual([source.id,source.category,sourceVersion,plot.turns],[plot.canonicalId,'bank',plot.sourceVersion,0]);assert.equal(native.results.length,1);const n=native.results[0];assert.deepEqual([n.canonicalId,n.sourceVersion,n.accepted.stageSha256,n.accepted.pavedStageSha256,n.accepted.origin,n.accepted.turns],[plot.canonicalId,sourceVersion,sha(pair.placement),sha(pair.paving),plot.origin,plot.turns]);assert.deepEqual([plan.pairSha256,plan.nativeSha256],[pairSha256,nativeSha256]);assert(plan.ready&&!plan.uncovered.length);
 const rows=source.voxels.map(v=>({at:[v.x+plot.origin[0],v.y+plot.origin[1],v.z+plot.origin[2]],role:v.kind,asset:v.material})),regions=rows.map(v=>physicalRegionAt(...v.at));assert(regions.every(r=>r?.kind==='surface'),'Only exact surface-bank source is supported, not upper/depth');const owners=[...new Set(regions.map(r=>r.key))].sort();assert.deepEqual(plan.owners,owners);assert.equal(plan.rowsSha256,hash(rows));assert(owners.length&&owners.length<=64);
 const measured=await inspectSavedVillageStage(pair.paving,world=>owners.map(key=>{const [cx,cz]=key.split(',').map(Number);assert.equal(runtimeMeshKey(cx,cz,0),key);const roof=world.pack3Runtime;let original=meshChunk(world,cx,cz,0);const originalBytes=original.byteLength,originalCapacity=original.buffer.byteLength;const fittings=meshManual14Chunk(world.manual14Layer,cx,cz,0,{beforeUpperOpaque:count=>{if(!roof.chunkNeedsIndex(cx,cz,0))original=prepareOwnedUpperSource(original,count,{allowExpandedCpuScratch:false});}});
 const baseline={key,originalBytes,originalCapacity,fittingsBytes:fittings.opaque.byteLength,fittingsCapacity:fittings.opaque.buffer.byteLength,roofNeedsIndex:roof.chunkNeedsIndex(cx,cz,0),authoredRoofOnly:roof.hasOnlyAuthoredIndexedRoof(cx,cz,0)};
 try {const output=composeTerrainMesh(original,roof,fittings.opaque,null,cx,cz,0,fittings.packedOpaque,fittings.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:fittings.indexedTransparent??fittings.transparent});return {...baseline,passed:true,geometryBytes:output.styledOpaque?.geometryBytes??output.vertices.byteLength+(output.indices?.byteLength??0)};}
 catch(e){return {...baseline,passed:false,error:e.message,renderBudget:e.renderBudget??null,indexBudget:e.indexBudget??null};}
 }),{allowCompactPack1:true});assert.equal(measured.length,owners.length);
 return {schema:'mythwrought.surface-bank-renderer-preflight.v1',source:plot.canonicalId,sourceVersion,pairSha256,nativeSha256,planSha256,scope,owners,measured,clear:measured.every(x=>x.passed),authority:false,installed:false,actualVisual:false};
}
