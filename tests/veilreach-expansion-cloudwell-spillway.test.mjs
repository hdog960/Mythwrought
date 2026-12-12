import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR as generator } from '../src/environment-ground.mjs';
import { initializeFirstMountainV8World } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { BLOCK, chunkCoord } from '../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY, upperOccupancy } from '../src/world-height.mjs';
import { WATER_CANDIDATE_ID, waterSurfaceHeight } from '../src/block-packs/pack-2/water.mjs';

test('Cloudwell Rim Fall flows down original terrain, drains after a physical edit and keeps the Pack 2 sidecar empty', async () => {
  const seed=27206, records=new Map();
  const rawStorage={get length(){return records.size;},key:index=>[...records.keys()][index]??null,
    getItem:key=>records.get(key)??null,
    setItem:(key,value)=>records.set(key,String(value)),removeItem:key=>records.delete(key)};
  const created=await initializeFirstMountainV8World({generator,chooseSeed:()=>seed,storage:rawStorage,
    factory:{databases:async()=>[],open:()=>assert.fail('must not open absent optional databases')},
    locks:{request:async(name,{mode},callback)=>callback({name,mode})}});
  assert.deepEqual(created,{created:true,seed});
  const storage=mountainV8Storage(rawStorage);
  const {base,world}=openM2World(storage,planM2WorldChoice(String(seed)));
  const { feed,bed,drop,receiver } = base.celestialFrontierSpillway;
  assert.deepEqual(feed,[572,152,630]);
  assert.deepEqual(bed,[572,151,630]);
  assert.equal(drop.length,16);
  assert.equal(receiver,null);
  assert.equal(world.get(...feed),WATER_CANDIDATE_ID);
  assert.equal(world.getPack2State(...feed).source,true);
  const [x,y,z] = drop.at(-1);
  assert.deepEqual(world.getPack2State(x,y,z),{ id:WATER_CANDIDATE_ID,level:1,flow:'south',source:false,falling:true });
  assert.equal(waterSurfaceHeight(world.getPack2State(x,y,z),.5,.5),1);
  assert.ok(waterImmersion(world,{ x:x+.5,feet:y,z:z+.5 })>.95);
  assert.deepEqual(world.pack2Snapshot().cells,[]);
  assert.equal(base.get(x,y,z),BLOCK.AIR);
  const regional = [chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)];
  assert.ok(upperOccupancy(world,runtimeMeshKey(...regional)));
  assert.ok(pack2WaterSectionVertices(world,...regional).length>0);
  const approach = base.celestialFrontierArchipelago.approach;
  assert.equal(waterImmersion(world,{ x:approach.x,feet:approach.lower,z:approach.z }),0);

  const dam=drop[0];
  assert.equal(world.set(...dam,BLOCK.STONE),true);
  assert.equal(world.getPack2State(...dam),null);
  assert.deepEqual(world.advanceNaturalWater(.076),[dam]);
  assert.ok(world.getPack2State(...drop[1]));
  assert.deepEqual(world.advanceNaturalWater(.075),[drop[1]]);
  for (let i=2;i<drop.length;i++) world.advanceNaturalWater(.075);
  assert.ok(drop.every(cell=>world.getPack2State(...cell)===null));
  assert.ok(world.getPack2State(...feed));
  assert.equal(pack2WaterSectionVertices(world,...regional).length,0);
  assert.deepEqual(world.pack2Snapshot().cells,[]);

  const saved=saveM2World(storage,world,{includeReadback:true});
  assert.equal(saved.ok,true,JSON.stringify(saved));
  const cold=saved.reopened.world;
  assert.deepEqual(cold.save(),world.save());
  assert.deepEqual(cold.pack2Snapshot().cells,[]);
  assert.equal(cold.getPack2State(...feed).source,true);
  assert.ok(drop.every(cell=>cold.getPack2State(...cell)===null));

  assert.equal(world.set(...dam,BLOCK.AIR),true);
  assert.deepEqual(world.advanceNaturalWater(.075),[dam]);
  assert.ok(world.getPack2State(...dam));
  assert.equal(world.getPack2State(...drop[1]),null);
  for (let i=1;i<drop.length;i++) world.advanceNaturalWater(.075);
  assert.ok(drop.every(cell=>world.getPack2State(...cell)?.falling));
  assert.deepEqual(world.pack2Snapshot().cells,[]);
});
