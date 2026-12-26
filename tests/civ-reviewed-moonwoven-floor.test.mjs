import test from 'node:test';import assert from 'node:assert/strict';
import {reviewedMoonwovenSandstoneFloorDescriptor,getPack5Surface,surfaceBoxMesh} from '../src/block-packs/pack-5/architectural-surfaces.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {createManual14Layer} from '../src/builder-assets/manual14-layer.mjs';
import {resolveManualFivePackAsset} from '../src/builder-assets/manual-five-pack.mjs';
import {resolvePack5BlueprintPhysical} from '../src/pack5-integration/blueprint-handoff.mjs';
import {PACK5_BUILDER_CATALOG} from '../src/pack5-integration/catalog.mjs';
import {biome130Block} from '../src/biome130-registry.mjs';
const id='pack5:081',variant='moonwoven-glaze-sandstone-backed',floor=[4,1,4],bench=[4,2,4],base=[4,0,4],stone=biome130Block('biome130:006').blockId;
test('backed Moonwoven retains exact relief at flush upper plane with original one-cell footprint and real underlying sandstone attachment',()=>{
 const d=reviewedMoonwovenSandstoneFloorDescriptor(),plain=getPack5Surface(id,'moonwoven-glaze');
 assert.equal(d.art[0].material,'windSandstone');assert.deepEqual(d.parts[0].collisionBoxes,[[0,0,0,1,1,1]]);
 assert.deepEqual(d.art.slice(1).map(({box,material})=>({box:box.map((n,i)=>Math.round((i===1||i===4?n-.872:n)*1000000)/1000000),material})),plain.art.map(({box,material})=>({box:box.map(n=>Math.round(n*1000000)/1000000),material})));
 assert(!PACK5_BUILDER_CATALOG.find(x=>x.symbolicId===id).variants.includes(variant));
 for(let r=0;r<4;r++){const p=resolvePack5BlueprintPhysical({asset:id,at:floor,orientation:r,variant});assert.deepEqual(p.physical.occupiedCells,[floor]);assert.deepEqual(p.physical.requiredSupports,[base]);assert.deepEqual(p.physical.collision,[[4,1,4,5,2,5]]);assert(surfaceBoxMesh(d,{rotation:r}).vertexCount>0);}
});
test('actual full backed floor supports genuine Manual14 bench; ordinary thin/wrong sandstone fails; coupled restore preserves original real support',()=>{
 let idBelow=0;const world={seed:60,get(x,y,z){return x===4&&y===0&&z===4?idBelow:0;}};
 const layer=createPack5ConstructionLayer(world);world.pack5Layer=layer;world.manual14Layer=createManual14Layer(world);
 assert(!layer.place(id,floor,0,variant).ok);idBelow=1;assert(!layer.place(id,floor,0,variant).ok);
 assert(layer.place(id,floor,0,'moonwoven-glaze').ok);assert(!layer.structuralFloorBackingAt(floor));
 const shape=resolveManualFivePackAsset('pack4:058',{orientation:0}),row={at:bench,asset:'pack4:058',numericId:shape.numericId,orientation:0};
 assert.throws(()=>world.manual14Layer.placeMany([row]),/Missing certified structural mount/);assert(layer.remove(floor));
 idBelow=stone;assert(layer.place(id,floor,0,variant).ok);assert(layer.structuralFloorBackingAt(floor));
 assert.equal(world.manual14Layer.placeMany([row]),1);assert.equal(layer.remove(floor),false);
 const saves=[layer.snapshot(),world.manual14Layer.snapshot()],reopened=createPack5ConstructionLayer(world);world.pack5Layer=reopened;world.manual14Layer=null;
 const recovered=reopened.restore(saves[0],{mountManual14:projection=>{const manual=createManual14Layer(world,{externalCell:projection.occupied,externalBacking:projection.backing});manual.restore(saves[1]);return {layer:manual};}});
 assert(recovered.layer.get(bench));assert.deepEqual(reopened.snapshot(),saves[0]);world.manual14Layer=recovered.layer;
 assert.equal(reopened.remove(floor),false);idBelow=1;assert.equal(reopened.structuralFloorBackingAt(floor),false);
});
test('a floor-standing shop fixture rests on the backed floor only, holds it in place, and restores after it',()=>{
 let idBelow=stone;const world={seed:61,get(x,y,z){return x>=4&&x<=5&&y===0&&z===4?idBelow:0;}},layer=createPack5ConstructionLayer(world),shelf=['pack5:087',bench,3,'curio-arcade-stack'];
 assert(!layer.place(...shelf).ok);assert(layer.place(id,floor,0,'moonwoven-glaze').ok===false);
 idBelow=1;assert(layer.place(id,floor,0,'moonwoven-glaze').ok);assert(!layer.place(...shelf).ok);assert(layer.remove(floor));
 idBelow=stone;assert(layer.place(id,floor,0,variant).ok);assert(layer.place(...shelf).ok);assert.equal(layer.remove(floor),false);
 const saved=layer.snapshot(),reopened=createPack5ConstructionLayer(world);assert(reopened.restore(saved));assert.deepEqual(reopened.snapshot(),saved);
 assert(reopened.remove(bench));assert(reopened.remove(floor));
 idBelow=1;assert.throws(()=>createPack5ConstructionLayer(world).restore(saved),/Missing world attachment/);
});
import {placeHouses} from '../src/civilization/hearth-materializer.mjs';
import {worldKey} from '../src/voxel.mjs';
test('hearth mounting stages an authored load-bearing floor before its actual mounted bench, never a thin floor or wrong substrate',()=>{
 const run=(variant,substrate,role='floor')=>{
  const edits=new Map(),world={seed:61,edits,get(x,y,z){return edits.get(worldKey(x,y,z))??0;},set(x,y,z,id){edits.set(worldKey(x,y,z),id);return true;}};
  const layer=createPack5ConstructionLayer(world),manual14=createManual14Layer(world);world.pack5Layer=layer;world.manual14Layer=manual14;
  const overlay={staticPlacements:[{at:base,asset:substrate,role:'foundation'},{at:floor,asset:id,variant,orientation:'north',role},{at:bench,asset:'pack4:058',orientation:'north',role:'furnishing'}],doors:[]};
  placeHouses(world,{manual14:{placeMany(rows){manual14.placeMany(rows);return {ok:true};}},pack5:{layer,save(){}}},[{overlay,plan:{foundation:[],foundationCells:0,turns:0},at:x=>x}]);
  return {layer,manual14};
 };
 const {layer,manual14}=run(variant,'biome130:006');
 assert(layer.structuralFloorBackingAt(floor));assert(manual14.get(bench));assert.equal(layer.remove(floor),false);
 assert.throws(()=>run('moonwoven-glaze','biome130:006'),/Missing certified structural mount/);
 assert.throws(()=>run(variant,'builtin:stone'),/attachment|support|backing/i);
 assert.throws(()=>run(variant,'biome130:006','regional-inset'),/Missing certified structural mount/);
});

