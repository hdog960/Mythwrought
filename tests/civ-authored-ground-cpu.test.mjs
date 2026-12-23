import test from 'node:test';
import assert from 'node:assert/strict';
import {createPack3RuntimeStage} from '../src/builder-assets/pack3-runtime.mjs';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
import {planIndexedTerrainFinalBuffers} from '../src/indexed-terrain-geometry.mjs';
import {encodeIndexedTerrainStyles} from '../src/indexed-terrain-style.mjs';
import {UPPER_CPU_COMPOSITION_BYTES,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,OWNED_GROUND_STYLED_SECTION_BYTES,isOwnedGroundStyledRoofPacket,validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {pack3RoofInstanceBytes} from '../src/builder-assets/pack3-roof-instancing.mjs';
const empty=()=>new Float32Array();
const triangle=Float32Array.from([0,0,0,1,2,3,4,5,6,1,0,0,1,2,3,4,5,6,0,1,0,1,2,3,4,5,6]);
function raw(n){const a=new Float32Array(n*9);for(let i=0;i<a.length;i+=27)a.set(triangle,i);return a;}
function makeRoof(){const r=createPack3RuntimeStage({seed:1,edits:new Map(),get:()=>0},{allowIndexed:true,allowRoofInstancing:true});const rows=Array.from({length:73},(_,i)=>({at:[i%16,18,Math.floor(i/16)],asset:'pack3:023',orientation:2,authoredRoof:true}));r.placeMany(rows,{allowAuthoredRoofs:true});return r;}
test('stock authored roof determination excludes empty, unrelated, and ordinary non-authored roofs',()=>{
 const r=makeRoof();assert.equal(r.chunkNeedsIndex(0,0,0),true);assert.equal(r.hasOnlyAuthoredIndexedRoof(0,0,0),true);assert.equal(r.hasOnlyAuthoredIndexedRoof(1,0,0),false);
 const ordinary=createPack3RuntimeStage({seed:1,edits:new Map(),get:()=>0},{allowIndexed:true,allowRoofInstancing:true});
 ordinary.placeMany(Array.from({length:73},(_,i)=>({at:[i%16,18,Math.floor(i/16)],asset:'pack3:023',orientation:0})));assert.equal(ordinary.chunkNeedsIndex(0,0,0),true);assert.equal(ordinary.hasOnlyAuthoredIndexedRoof(0,0,0),false);
});
test('exact measured roof staging refusal crosses only stock-owned authored ground CPU threshold',()=>{
 // Actual measured spans, mocked additional staging count; this is policy control,
 // not a claim to reproduce actual Dustglass geometry or final GPU bytes.
 const bare=raw(48774),fittings=raw(4320),extra=385284;
 assert.equal(bare.byteLength+fittings.byteLength+extra,2296668);
 const probe=(auth,owned,bytes=extra)=>{const marker=new Error('passed stage');const roof={hasOnlyAuthoredIndexedRoof:()=>auth,chunkNeedsIndex:()=>true,compactChunkMesh(cx,cz,section,{requireRoofInstanceStaging}){requireRoofInstanceStaging(bytes);throw marker;}};
 return ()=>{try{composeTerrainMesh(bare,roof,fittings,null,268,115,0,null,null,{reuseSurfaceSource:owned});}catch(e){if(e===marker)return 'passed stage';throw e;}};};
 assert.throws(probe(false,true),e=>e.renderBudget?.bytes===2296668&&e.renderBudget.cap===UPPER_STAGE_BYTES);
 assert.throws(probe(true,false),e=>e.renderBudget?.cap===UPPER_STAGE_BYTES);
 assert.equal(probe(true,true)(),'passed stage');
 assert.throws(probe(true,true,UPPER_CPU_COMPOSITION_BYTES-bare.byteLength-fittings.byteLength+4),e=>e.renderBudget?.cap===UPPER_CPU_COMPOSITION_BYTES);
});
test('ground expanded scratch cannot grant upper per-section resident authority, preserves exact words',()=>{
 const original=raw(6),plan=planIndexedTerrainFinalBuffers([original],null,()=>{}),expected=new Uint32Array(plan.materializeVertices().buffer);
 const opts={residentCompanions:0,retainedSourceBytes:2296668,cpuLimit:UPPER_CPU_COMPOSITION_BYTES,expandedResident:false};
 assert.throws(()=>encodeIndexedTerrainStyles(plan,original,{...opts,residentCompanions:UPPER_SECTION_BYTES}),e=>e.renderBudget?.cap===UPPER_SECTION_BYTES);
 const styled=encodeIndexedTerrainStyles(plan,original,opts),pos=new Uint32Array(styled.positions.buffer),tex=new Uint32Array(styled.texels.buffer);
 for(let v=0;v<styled.styleIds.length;v++)for(let k=0;k<9;k++)assert.equal(k<3?pos[3*v+k]:tex[8*styled.styleIds[v]+k-3],expected[9*v+k]);
 assert.throws(()=>validateUpperSectionGeometry(empty(),new Float32Array(24576*9),styled.indices,null,null,false,styled),e=>e.renderBudget?.cap===UPPER_SECTION_BYTES);
});
test('authored ground styled roof counts its one terrain EBO exactly once and keeps the 1.5MiB cap',()=>{
 const original=raw(6),plan=planIndexedTerrainFinalBuffers([original],null,()=>{}),roof=new Float32Array(9);
 const styled=encodeIndexedTerrainStyles(plan,original,{residentCompanions:pack3RoofInstanceBytes(roof),retainedSourceBytes:2296668,cpuLimit:UPPER_CPU_COMPOSITION_BYTES,expandedResident:true,ownedGroundRoof:true});
 assert.equal(isOwnedGroundStyledRoofPacket(styled),true);
 const expected=styled.geometryBytes+pack3RoofInstanceBytes(roof);
 assert.equal(validateUpperSectionGeometry(empty(),empty(),styled.indices,null,roof,false,styled),expected);
 const water=new Float32Array(24576*9);
 assert.ok(expected+water.byteLength>UPPER_SECTION_BYTES);
 assert.equal(validateUpperSectionGeometry(empty(),water,styled.indices,null,roof,false,styled),expected+water.byteLength);
 assert.throws(()=>validateUpperSectionGeometry(empty(),water,styled.indices,null,null,false,styled),e=>e.renderBudget?.cap===UPPER_SECTION_BYTES);
 assert.throws(()=>validateUpperSectionGeometry(empty(),new Float32Array(43691*9),styled.indices,null,roof,false,styled),e=>e.renderBudget?.cap===OWNED_GROUND_STYLED_SECTION_BYTES);
});
