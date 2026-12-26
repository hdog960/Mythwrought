import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld} from '../src/voxel.mjs';
import {PAIRED_STONE_SLAB} from '../src/block-packs/pack-1/stone-shapes.mjs';
import {createManual14Layer,createManual14SectionView} from '../src/builder-assets/manual14-layer.mjs';
import {manual14ChunkKey} from '../src/builder-assets/manual14-mesh.mjs';

const brick={asset:'pack1:002',numericId:10,at:[500,19,500]};
const paired={asset:'pack1:007',numericId:15,at:[500,20,500],variant:PAIRED_STONE_SLAB,supportAt:brick.at};
const crate={asset:'pack4:057',numericId:170,at:[500,21,500]};
const cobble={...brick,asset:'pack1:001',numericId:9};

test('paired slab on manual brick requires a declared downward anchor and the exact full stone brick',()=>{
 const layer=createManual14Layer(new VoxelWorld(179));
 assert.throws(()=>layer.placeMany([brick,{...paired,supportAt:null}]),/stone bearing/);
 assert.throws(()=>layer.placeMany([brick,{...paired,supportAt:[501,19,500]}]),/mount orientation/);
 assert.throws(()=>layer.placeMany([cobble,paired]),/stone bearing/);
 assert.throws(()=>layer.placeMany([{...brick,asset:'pack1:007',numericId:15},paired]),/stone bearing/);
 assert.throws(()=>layer.placeMany([paired]),/Missing certified/);
 assert.equal(layer.size(),0);
});

test('brick, paired slab and stock crate touch and protect both backing cells after restore',()=>{
 const world=new VoxelWorld(179),layer=createManual14Layer(world);
 assert.equal(layer.placeMany([crate,paired,brick]),3);
 const cold=createManual14Layer(world);
 assert.equal(cold.restore(JSON.parse(JSON.stringify(layer.snapshot()))),3);
 assert.deepEqual(cold.get(paired.at).supportAt,brick.at);
 for(const [base,top] of [[brick,paired],[paired,crate]]){
  assert.deepEqual(cold.readShape(...base.at,'collision').boxes,[[0,0,0,1,1,1]]);
  assert.equal(base.at[1]+1,top.at[1]+Math.min(...cold.readShape(...top.at,'collision').boxes.map(b=>b[1])));
  assert.equal(cold.supportsLegacyCell(base.at),true);
  assert.throws(()=>cold.remove(base.at),/mounted dependent/);
 }
 for(const row of [crate,paired,brick])assert.equal(cold.remove(row.at),true);
});

test('expanded section mount checks the actual stone brick across the vertical page boundary',()=>{
 const world=new VoxelWorld(179);
 const section=manual14ChunkKey(paired.at),below=manual14ChunkKey(brick.at);
 assert.notEqual(section,below);
 function mount(base){
  const pages=new Map([[section,[paired,crate]],[below,[base]]]);
  return createManual14SectionView(world,{
   generation:1,directory:new Map([...pages].map(([name,rows])=>[name,{count:rows.length}])),
   readRows:name=>pages.get(name),
   readRow:at=>pages.get(manual14ChunkKey(at))?.find(row=>row.at.join(',')===at.join(','))??null,
  });
 }
 assert.equal(mount(brick).supportsLegacyCell(brick.at),true);
 assert.throws(()=>mount(cobble),/stone bearing/);
});
