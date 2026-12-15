import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import {FourRegionWorld,fourRegionProfile,isEnvironmentGenerator} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {chunkWindow,meshChunk} from '../src/voxel.mjs';
import {pack2WaterSectionVertices} from '../src/pack2-integration.mjs';
import {surveyedFrontierFauna,WALLRUNNER_SPECIES} from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {createM7MobCollisionReader} from '../src/mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../src/mobs/host-view.mjs';
import {runtimeMeshKey,runtimeSectionForY,physicalBodyRegions,upperOccupancy} from '../src/world-height.mjs';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {planVeilreachFlightStream,planVeilreachRetirement} from '../src/veilreach/flight-stream.mjs';
import {UPPER_GPU_OWNERS,UPPER_RESIDENT_BYTES,UPPER_SECTION_BYTES,upperGpuStats,validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {sampleSkyAtmosphere} from '../src/sky-atmosphere.mjs';
const [output,...rest]=process.argv.slice(2);
assert.ok(output&&!rest.length,'Provide a fresh output path for the native residency diagnostic');
const evidence=new URL('../docs/developer-checkpoints/evidence/2026-12-14/duplicative-cloudwell-v1276-installed-first-attempt.json.gz',import.meta.url);
const raw=gunzipSync(await readFile(evidence));
assert.equal(createHash('sha256').update(raw).digest('hex'),
  'd5a7dd2880237bc47eda6ccb91956963e7d026d2a30b67e4563a3f98bb9e836d');
const report=JSON.parse(raw);
const {seed,generator}=report, pos=n=>[n.x,n.feet,n.z];
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const fauna=surveyedFrontierFauna(world).find(candidate=>candidate.species.id===WALLRUNNER_SPECIES);
assert.ok(fauna);
const perch=fauna.perch;
const section=runtimeSectionForY(perch[1]),cx=Math.floor(perch[0]/16),cz=Math.floor(perch[2]/16),key=runtimeMeshKey(cx,cz,section);
const host=resident=>createMobHostView(isEnvironmentGenerator(generator)?createM7MobCollisionReader(world):world,
  {sectionAt:runtimeSectionForY,resident,revision:()=>0});
const observer=report.terraces[13].reached;
assert.ok(Math.hypot(...pos(observer).map((value,index)=>value-perch[index]))>=2);
const clear=host(()=>true), absent=host((x,z,s)=>runtimeMeshKey(x,z,s)!==key);
const [x,y,z]=perch.map(Math.floor);
const result={
  seed,generator,perch,key,agreeOriginal:world.get(x,y-1,z)===world.base.naturalAndLandmarkBlock(x,y-1,z),
  support:world.get(x,y-1,z),nativeVolume:clear.volume(perch,fauna.species.body),nativeGrounded:clear.grounded(perch,fauna.species.body),
  missingVolume:absent.volume(perch,fauna.species.body),missingGrounded:absent.grounded(perch,fauna.species.body),
  observer:pos(observer),sourceActive:fauna.active('day'),phaseClocks:[945,952,972].map(m=>sampleSkyAtmosphere(m*1000).daylight),
  sourceAdmissionAllSections:fauna.observe(clear,pos(observer)),sourceAdmissionMissingOnlyExactSection:fauna.observe(absent,pos(observer)),
  limits:{upperOwners:UPPER_GPU_OWNERS,upperBytes:UPPER_RESIDENT_BYTES,sectionBytes:UPPER_SECTION_BYTES,totalOwners:25},
  plans:[]
};
assert.deepEqual(result.sourceAdmissionAllSections,perch);
assert.equal(result.sourceAdmissionMissingOnlyExactSection,null);
const coordinate=row=>runtimeMeshKey(row.cx,row.cz,row.section);
const meshes=new Map();
function geometry(row){
  const k=coordinate(row);
  if(meshes.has(k))return meshes.get(k);
  const raw=row.section>0&&!upperOccupancy(world,k)?new Float32Array():meshChunk(world,row.cx,row.cz,row.section);
  const data=raw instanceof Float32Array?{vertices:raw}:raw;
  const water=pack2WaterSectionVertices(world,row.cx,row.cz,row.section);
  const info={x:row.cx,z:row.cz,section:row.section,count:data.vertices.length/9,waterCount:water.length/9,indexCount:data.indices?.length??0};
  info.bytes=row.section>0?validateUpperSectionGeometry(data.vertices,water,data.indices,data.packedOpaque):0;
  meshes.set(k,info);
  return info;
}
const exactIncoming=geometry({cx,cz,section});
result.incoming=exactIncoming;
assert.ok(exactIncoming.bytes>0);
for(const pose of [report.beforeGuard.pose,...report.terraces.slice(-5).map(row=>row.reached)]){
  const body=new Set(physicalBodyRegions(pose).map(body=>body.key));
  const base=planHeightStream(world,pose,chunkWindow(pose.x,pose.z).map(row=>({...row,section:0})));
  const selected=planVeilreachFlightStream(world,pose,base,body,null,new Map(),[]);
  const wanted=new Set(selected.map(coordinate));
  const current=new Map(selected.filter(row=>coordinate(row)!==key).map(row=>[coordinate(row),geometry(row)]));
  let coldAdmit;
  try{coldAdmit=planVeilreachRetirement(current,wanted,pose,exactIncoming);}
  catch(error){coldAdmit=error.message;}
  result.plans.push({pose:pos(pose),body:[...body],casterWanted:wanted.has(key),casterBody:body.has(key),
    requested:selected.length,predictedOccupied:selected.filter(row=>row.occupied).map(coordinate),
    realOccupied:[...current].filter(([,row])=>row.section>0&&row.bytes>0).map(([key])=>key),
    realResidentCount:current.size,realCounts:upperGpuStats(current),coldAdmit});
}
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
