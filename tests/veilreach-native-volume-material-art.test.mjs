import test from 'node:test';
import assert from 'node:assert/strict';
import {veilreachMaterialArtSource,veilreachFaceUV} from '../src/veilreach/native-volume-material-art.mjs';
import {packVeilreachVolumeBank,VEILREACH_VOLUME_OWNER_BYTES} from '../src/veilreach/native-volume.mjs';
import {voxelTerrainAppearance,BLOCK} from '../src/voxel.mjs';
import {veilreachProductionAppearance} from '../src/veilreach/native-volume-appearance.mjs';
test('production artwork uses the exact shared material body and original face UV orientation',()=>{
 const source=veilreachMaterialArtSource();assert.ok(source.includes('vec3 veilreachMaterialArt'));assert.ok(source.includes('float tile=hashCell'));assert.ok(source.includes('vMat==40'));assert.throws(()=>veilreachMaterialArtSource('bad'));
 const p=[2,3,4];assert.deepEqual([0,1,2].flatMap(a=>[false,true].map(s=>veilreachFaceUV(p,a,s,3))),[[-4,3],[4,3],[4,2],[-4,2],[2,3],[-2,3]]);
 assert.deepEqual([0,1,2].map(a=>veilreachFaceUV(p,a,true,40)),[[4,3],[2,4],[2,3]]);
 const app={skyLight:[1,1,1],fog:[0,0,0]};assert.equal(veilreachProductionAppearance(app).artQuality,0);assert.equal(veilreachProductionAppearance(app).fastReject,true);assert.throws(()=>veilreachProductionAppearance({...app,artQuality:2}));
});
test('palette art tags use existing bytes, preserve RGB, source alpha and cell data',()=>{
 const cells=new Uint8Array(2048);cells[0]=1;const colors=new Uint8Array(64);colors.set([30,40,50,255],4);const materials=new Uint16Array(16);materials[1]=BLOCK.STONE;
 const entry={key:'test',origin:[0,0,0],cells,colors,materials,patchTop:0},bank=packVeilreachVolumeBank([entry]);
 assert.equal(bank.bytes,VEILREACH_VOLUME_OWNER_BYTES);assert.deepEqual([...bank.colors.slice(4,7)],[30,40,50]);assert.equal(bank.colors[7],voxelTerrainAppearance(BLOCK.STONE).tag);assert.equal(colors[7],255);assert.deepEqual(bank.cells,cells);
});
