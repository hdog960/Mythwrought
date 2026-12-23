import test from 'node:test';import assert from 'node:assert/strict';
import {reviewedCurioStackDescriptor,getShopFixture,shopBoxMesh} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {pack5FloorSupports} from '../src/block-packs/pack-5/fixture.mjs';
import {resolvePack5BlueprintPhysical} from '../src/pack5-integration/blueprint-handoff.mjs';
import {PACK5_BUILDER_CATALOG} from '../src/pack5-integration/catalog.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {BLOCK} from '../src/voxel.mjs';
const stack='curio-arcade-stack',shelf='curio-arcade',id='pack5:087',point=[10,2,10];
test('exact two Curio shelves retain all original art and four real paired sockets; ordinary public variants unchanged',()=>{
 const d=reviewedCurioStackDescriptor(),single=getShopFixture(id,shelf);assert.equal(PACK5_BUILDER_CATALOG.flatMap(x=>x.variants).length,36);
 assert(!PACK5_BUILDER_CATALOG.find(x=>x.symbolicId===id).variants.includes(stack));
 for(const p of d.parts)assert.deepEqual(p.boxes.slice(0,single.parts[0].boxes.length),single.parts[0].boxes);
 for(let r=0;r<4;r++){assert.deepEqual(pack5FloorSupports(d,r),[[0,-1,0]]);const mesh=shopBoxMesh(d,{rotation:r});assert.equal(mesh.vertexCount,1536);assert(mesh.indices.every(i=>i<mesh.vertexCount));}
 const bad=structuredClone(d);bad.parts[1].collisionBoxes.splice(bad.parts[1].collisionBoxes.findIndex(b=>b[1]===0),1);assert.throws(()=>pack5FloorSupports(bad,0),/contact/);
 const proof=resolvePack5BlueprintPhysical({asset:id,at:point,variant:stack,orientation:1});assert.deepEqual(proof.physical.occupiedCells,[point,[10,3,10]]);assert.deepEqual(proof.physical.requiredSupports,[[10,1,10]]);
});
test('real two-cell fixture requires actual bottom bearing, reserves both authored cells and survives honest snapshot/restore',()=>{
 let floor=false;const world={seed:812,get(x,y,z){return floor&&x===10&&y===1&&z===10?BLOCK.WOOD:BLOCK.AIR;}},layer=createPack5ConstructionLayer(world);
 assert.equal(layer.place(id,point,0,stack).ok,false);floor=true;
 assert.equal(layer.place(id,point,0,stack).ok,true);assert.deepEqual(layer.cell([10,3,10])?.anchor,point);
 assert.equal(layer.place(id,[10,3,10],0,shelf).ok,false);assert(layer.collidesPack5([10.09,2.98,10.10,10.15,3.02,10.16]));
 const snap=layer.snapshot(),next=createPack5ConstructionLayer(world);assert.equal(next.restore(snap),true);assert.deepEqual(next.snapshot(),snap);
 assert.equal(next.remove([10,3,10]),true);assert.equal(next.cell(point),null);
 const ordinary=createPack5ConstructionLayer(world);assert(ordinary.place(id,point,0,shelf).ok);assert.equal(ordinary.place(id,[10,3,10],0,shelf).ok,false);
});
test('foreign owner in upper authored cell refuses the whole pair without partial mount',()=>{
 const layer=createPack5ConstructionLayer({seed:812,get(x,y,z){return x===10&&z===10&&(y===1||y===3)?BLOCK.STONE:BLOCK.AIR;}});
 assert.equal(layer.place(id,point,0,stack).ok,false);assert.equal(layer.count(),0);
});
