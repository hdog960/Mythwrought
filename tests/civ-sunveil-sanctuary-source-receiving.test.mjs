import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inspectSunveilSourceReceiving,prepareSunveilStructuralSource,readPreparedSunveilStructuralFloor} from '../src/civilization/sunveil-sanctuary-source-receiving.mjs';
const version='e5dc753821e305376db4fb1cee92207b6f7d4af57f2d9f875b60886b1ac040a0';
const frozenSource=process.env.SUNVEIL_FROZEN_SOURCE ?? new URL('../docs/developer-checkpoints/evidence/2026-12-23/sunveil-sanctuary-catalog-339/artifacts/'+version,import.meta.url);
test('original Sunveil exact approved walls, roof, floor and altar remain coordinate-bound',async()=>{

  const original=JSON.parse(await readFile(frozenSource));
  const result=await inspectSunveilSourceReceiving(original,version);
  assert.ok(result);assert.equal(result.sourceReady,false);
  assert.equal(result.covenant,'divinity:covenant:astral-communion');assert.equal(result.workers,0);
  assert.deepEqual(Object.keys(result.partsAt).map(key=>result.partsAt[key].length),[274,204,233,1]);
  assert.deepEqual(result.partsAt['pack5:093'],[[7,3,14]]);
  assert.equal(result.originalFloorBearing,261);assert.equal(result.floorSupported.length,6);
  assert.equal(result.floatingLanterns.length,4);
  assert.deepEqual(result.partsAt['pack5:081'].filter(([,y])=>y!==1),[]);
  assert.equal(await inspectSunveilSourceReceiving(original,'wrong'),null);
  const tampered=structuredClone(original);
  const tile=tampered.voxels.find(row=>row.material==='pack5:081');
  tampered.voxels.find(row=>row.y===0&&row.x===tile.x&&row.z===tile.z).material='biome130:091';
  assert.equal(await inspectSunveilSourceReceiving(tampered,version),null);
});

test('prepared exact palette brands only real structural floors, never cloned or changed payloads', async()=>{
  const original=JSON.parse(await readFile(frozenSource));
  const ready=await prepareSunveilStructuralSource(original,version);
  assert.ok(ready,'requires separately reviewed Gatehouse structural variants');
  assert.equal(ready.sourceVersion,'5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0');
  assert.equal(ready.siteAuthorized,false);assert.deepEqual(ready.blueprint.nativeMaterialOverrides,[{at:[7,2,14],asset:'live:wood'}]);
  assert.deepEqual(ready.blueprint.openings.slice(0,original.openings.length),original.openings);
  assert.deepEqual(ready.blueprint.openings.slice(original.openings.length).map(({x,y,z,clearHeightCells})=>[x,y,z,clearHeightCells]),[[3,2,12,2],[10,2,12,2]]);
  assert.deepEqual(ready.passageCuts,[[3,2,12],[3,3,12],[10,2,12],[10,3,12]]);
  assert.deepEqual(ready.blueprint.voxels.filter(row=>row.material==='pack5:093').map(({x,y,z})=>[x,y,z]),[[7,3,14]]);
  assert(ready.passageCuts.every(([x,y,z])=>!ready.blueprint.voxels.some(v=>v.x===x&&v.y===y&&v.z===z)));
  assert.equal(ready.blueprint.voxels.length,original.voxels.length-4);
  assert.deepEqual(ready.blueprint.extents,original.extents);
  assert.deepEqual(ready.blueprint.voxels.filter(v=>v.material==='pack4:037').map(({x,y,z})=>[x,y,z]),
    [[2,2,3],[11,2,3],[2,2,14],[11,2,14]]);
  assert.equal(readPreparedSunveilStructuralFloor(ready.blueprint,ready.sourceVersion).size,233);
  assert.equal(readPreparedSunveilStructuralFloor(structuredClone(ready.blueprint),ready.sourceVersion),null);
  ready.blueprint.voxels.find(v=>v.material==='pack5:081').physicalVariant='moonwoven-glaze';
  assert.equal(readPreparedSunveilStructuralFloor(ready.blueprint,ready.sourceVersion),null);
});
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {biome130Block} from '../src/biome130-registry.mjs';
import {BLOCK} from '../src/voxel.mjs';
test('actual Sunveil Runesworn fails on authored inset adobe, succeeds on solid oak, never foreign',async()=>{
 const original=JSON.parse(await readFile(frozenSource));
 const exact=await prepareSunveilStructuralSource(original,version);
 const altar=[7,3,14],support=[7,2,14], key=at=>at.join(',');
 const rows=new Map(exact.blueprint.voxels.filter(r=>r.material.startsWith('biome130:')).map(r=>[key([r.x,r.y,r.z]),biome130Block(r.material).blockId]));
 const world={seed:1775983142,get:(...at)=>rows.get(key(at))??BLOCK.AIR,ownsForgottenDepthsConstructionCell:(...at)=>foreign&&key(at)===key(support)};
 let foreign=false;
 const layer=createPack5ConstructionLayer(world);
 for(const cell of readPreparedSunveilStructuralFloor(exact.blueprint,exact.sourceVersion)){
   const at=cell.split(',').map(Number);
   assert.equal(layer.place('pack5:081',at,0,'moonwoven-glaze-sandstone-backed').ok,true,cell);
 }
 assert.equal(rows.get(key(support)),346);
 const place=()=>layer.place('pack5:093',altar,0,'runesworn-stone-altar');
 assert.deepEqual(place(),{ok:false,reason:'Missing world attachment'});
 rows.set(key(support),BLOCK.WOOD);foreign=true;
 assert.deepEqual(place(),{ok:false,reason:'Missing world attachment'});
 foreign=false;assert.equal(place().ok,true);
 assert.equal(layer.cell(altar).variant,'runesworn-stone-altar');
});
