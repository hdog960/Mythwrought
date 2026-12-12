import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,VoxelWorld,worldKey} from '../src/voxel.mjs';
import {WATER_CANDIDATE_ID,waterCell} from '../src/block-packs/pack-2/water.mjs';
import {loadPack2LiveWorld,Pack2LiveWorld,pack2StorageKey,savePack2LiveWorld} from '../src/pack2-world.mjs';
import {loadWorldSafe,saveWorldSafe} from '../src/persistence.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {waterImmersion} from '../src/physics.mjs';
import {openFrontierArchipelago,readArchipelagoLift} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierWatercourses,observeFrontierSpillway,planFrontierSpillway} from '../src/veilreach-expansion/frontier-watercourses.mjs';

const seed=27206,ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};

test('original waterfall courses have native lips, clear drops and a dry approach outside the spill',()=>{
  assert.equal(frontierWatercourses.length,4);
  const supported=new Set();
  for(const spec of frontierWatercourses){
    const source=openFrontierArchipelago(seed,ground,spec.layout);
    const plan=planFrontierSpillway(source,spec.id);
    assert.ok(plan,spec.id);
    assert.ok(plan.drop.length>=spec.minDrop,spec.id);
    assert.ok(plan.drop.every(cell=>source.get(...cell)===BLOCK.AIR));
    assert.ok(source.get(...plan.bed)!==BLOCK.AIR);
    assert.ok(plan.drop.every(cell=>cell[0]===plan.drop[0][0]&&cell[2]===plan.drop[0][2]));
    const fresh=()=>new class extends VoxelWorld{
      naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z)||ground.get(x,y,z);}
    }(seed);
    const world=new Pack2LiveWorld(fresh());
    const revision=source.profile.sourceVersion;
    assert.deepEqual(observeFrontierSpillway(source,world,spec.id,()=>true),{id:spec.id,revision,feed:plan.feed,fall:plan.drop.length});
    assert.equal(observeFrontierSpillway(source,world,spec.id,()=>false),null);
    assert.equal(world.placePack2(...plan.feed,WATER_CANDIDATE_ID,waterCell()),true);
    const data=new Map();
    const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))};
    assert.ok(saveWorldSafe(storage,world.base).ok);
    const oldWorld=data.get(worldSlotKey(seed));
    const storageKey=pack2StorageKey(seed);
    assert.ok(savePack2LiveWorld(storage,world).ok);
    const oldWater=data.get(storageKey);
    for(const cell of plan.drop.slice(0,3))
      assert.equal(world.placePack2(...cell,WATER_CANDIDATE_ID,waterCell({level:1,flow:spec.flow})),true);
    const [x,y,z]=plan.feed;
    assert.ok(waterImmersion(world,{x:x+.5,feet:y,z:z+.5})>0);
    assert.ok(savePack2LiveWorld(storage,world).ok);
    const committed=data.get(storageKey);
    data.set(storageKey,oldWater);
    const recovered=loadPack2LiveWorld(storage,fresh()),restored=recovered.world;
    assert.equal(recovered.recovered,true);
    assert.ok(savePack2LiveWorld(storage,restored).ok);
    assert.equal(data.get(storageKey),committed);
    assert.equal(data.get(storageKey+'-backup'),oldWater);
    assert.equal(data.get(worldSlotKey(seed)),oldWorld);
    assert.deepEqual(loadWorldSafe(storage,seed).world.save(),world.base.save());
    assert.deepEqual(restored.getPack2State(...plan.feed),waterCell(),spec.id);
    assert.deepEqual(restored.pack2Snapshot(),world.pack2Snapshot());
    assert.equal(observeFrontierSpillway(source,world,spec.id,()=>true),null);
    const approach=source.archipelago.approach;
    assert.ok(readArchipelagoLift(source,{x:approach.x,z:approach.z,feet:approach.lower}));
    assert.equal(waterImmersion(world,{x:approach.x,z:approach.z,feet:approach.lower}),0);
    supported.add(worldKey(...plan.feed));
  }
  assert.equal(supported.size,4);
});
