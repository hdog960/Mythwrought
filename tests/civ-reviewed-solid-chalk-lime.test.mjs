import test from 'node:test';import assert from 'node:assert/strict';
import {reviewedSolidChalkLimeDescriptor,getPack5Surface,surfaceBoxMesh} from '../src/block-packs/pack-5/architectural-surfaces.mjs';
import {PACK5_BUILDER_CATALOG} from '../src/pack5-integration/catalog.mjs';
import {resolvePack5BlueprintPhysical} from '../src/pack5-integration/blueprint-handoff.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {BLOCK} from '../src/voxel.mjs';
const id='pack5:079',variant='chalk-lime-oak-backed',at=[1,2,3];
test('one-cell structural oak backing retains every original Chalk Lime relief part and actual full collision in all turns',()=>{
 const d=reviewedSolidChalkLimeDescriptor(),old=getPack5Surface(id,'chalk-lime');
 assert.equal(d.parts.length,1);assert.equal(d.attachment,'none');assert.equal(d.art[0].material,'oak');
 assert.deepEqual(d.art[0].box,[0,0,0,1,1,.884]);assert.deepEqual(d.parts[0].collisionBoxes,[[0,0,0,1,1,1]]);
 assert.deepEqual(d.art.slice(1).map(({box,material})=>({box:box.map((n,i)=>(i===2||i===5)?Math.round((n-.859)*1000)/1000:n),material})),old.art);
 assert(!PACK5_BUILDER_CATALOG.find(x=>x.symbolicId===id).variants.includes(variant));
 for(let r=0;r<4;r++){const p=resolvePack5BlueprintPhysical({at,asset:id,orientation:r,variant});assert.deepEqual(p.physical.occupiedCells,[at]);assert.deepEqual(p.physical.requiredSupports,[]);assert.deepEqual(p.physical.collision,[[1,2,3,2,3,4]]);assert(surfaceBoxMesh(d,{rotation:r}).vertexCount>0);}
});
test('structural variant is solid with real oak backing, ordinary thin panel still demands actual attachment, no overlaps',()=>{
 const world={seed:2,get(){return BLOCK.AIR;}},layer=createPack5ConstructionLayer(world);
 assert.equal(layer.place(id,at,0,'chalk-lime').ok,false);assert(layer.place(id,at,1,variant).ok);
 assert.equal(layer.count(),1);assert.equal(layer.place(id,at,0,variant).ok,false);assert(layer.collidesPack5([1.5,2.2,3.5,1.6,2.3,3.6]));
 const data=layer.snapshot(),restored=createPack5ConstructionLayer(world);assert(restored.restore(data));assert.deepEqual(restored.snapshot(),data);
 assert.equal(restored.place(id,[2,2,3],0,'chalk-lime').ok,false);
});
