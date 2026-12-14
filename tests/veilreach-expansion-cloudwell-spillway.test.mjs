import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { delimiter } from 'node:path';
import test from 'node:test';
import { WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR, WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,
  WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR, WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,
  WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR } from '../src/environment-ground.mjs';
import { initializeFirstMountainV8World } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { groundCell } from '../src/block-packs/pack-2/ground.mjs';
import { BLOCK, chunkCoord, raycast } from '../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY, upperOccupancy } from '../src/world-height.mjs';
import { WATER_CANDIDATE_ID, waterRaycast, waterSurfaceHeight } from '../src/block-packs/pack-2/water.mjs';

async function verifySpillway(generator, expected, seed=27206) {
  const records=new Map();
  const rawStorage={get length(){return records.size;},key:index=>[...records.keys()][index]??null,
    getItem:key=>records.get(key)??null,
    setItem:(key,value)=>records.set(key,String(value)),removeItem:key=>records.delete(key)};
  const created=await initializeFirstMountainV8World({generator,chooseSeed:()=>seed,storage:rawStorage,
    factory:{databases:async()=>[],open:()=>assert.fail('must not open absent optional databases')},
    locks:{request:async(name,{mode},callback)=>callback({name,mode})}});
  assert.deepEqual(created,{created:true,seed});
  const storage=mountainV8Storage(rawStorage);
  const {base,world}=openM2World(storage,planM2WorldChoice(String(seed)));
  const { id,flow,feed,bed,drop,receiver } = base.celestialFrontierSpillway;
  assert.deepEqual({id,flow,feed,bed,first:drop[0],last:drop.at(-1),receiver,falling:drop.length},expected);
  if(receiver)assert.notEqual(base.get(...receiver),BLOCK.AIR);
  assert.equal(world.get(...feed),WATER_CANDIDATE_ID);
  assert.equal(world.getPack2State(...feed).source,true);
  const [x,y,z] = drop.at(-1);
  assert.deepEqual(world.getPack2State(x,y,z),{ id:WATER_CANDIDATE_ID,level:1,flow,source:false,falling:true });
  assert.equal(waterSurfaceHeight(world.getPack2State(x,y,z),.5,.5),1);
  assert.ok(waterImmersion(world,{ x:x+.5,feet:y,z:z+.5 })>.95);
  assert.deepEqual(world.pack2Snapshot().cells,[]);
  assert.equal(base.get(x,y,z),BLOCK.AIR);
  const regional = [chunkCoord(x),chunkCoord(z),runtimeSectionForY(y)];
  const feedRegion = [chunkCoord(feed[0]),chunkCoord(feed[2]),runtimeSectionForY(feed[1])];
  assert.ok(upperOccupancy(world,runtimeMeshKey(...regional)));
  const fullMeshLength=pack2WaterSectionVertices(world,...regional).length;
  assert.ok(fullMeshLength>0);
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
  const drainedMeshLength=pack2WaterSectionVertices(world,...regional).length;
  if(feedRegion.every((value,index)=>value===regional[index])){
    assert.ok(drainedMeshLength>0&&drainedMeshLength<fullMeshLength);
    assert.deepEqual(Array.from(world.pack2WaterSectionEntries(...regional),([key])=>key),[feed.join(',')]);
  }else{
    assert.equal(drainedMeshLength,0);
  }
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
  return {base,world,feed,bed,drop};
}

test('Cloudwell Rim Fall flows down original terrain, drains after a physical edit and keeps the Pack 2 sidecar empty', async () => {
  await verifySpillway(WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,{
    id:'veilreach:watercourse:cloudwell-rim',flow:'south',
    bed:[572,151,630],feed:[572,152,630],first:[572,152,631],last:[572,137,631],receiver:null,falling:16,
  });
});

test('the original Needlewalk and Cloudwell fall admit the next compatible survey on seed -1247', async () => {
  const {base}=await verifySpillway(WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,{
    id:'veilreach:watercourse:cloudwell-rim',flow:'south',
    bed:[680,151,702],feed:[680,152,702],first:[680,152,703],last:[680,137,703],receiver:null,falling:16,
  },-1247);
  const {celestialFrontierGate:gate,celestialFrontierRavine:ravine,celestialFrontierNeedlewalk:needlewalk}=base;
  assert.deepEqual([gate.x,gate.z,gate.launch],[506,496,8]);
  assert.deepEqual([ravine.x,ravine.z,ravine.launches],[282,509,[7,7]]);
  assert.deepEqual([needlewalk.x,needlewalk.z,needlewalk.floor],[453,496,144]);
});

async function verifyOriginalProfile(generator, predecessor, expected) {
  const {base,world,feed,bed,drop}=await verifySpillway(generator,expected);
  const seed=base.seed;
  const originalBase=new FourRegionWorld(seed,fourRegionProfile(seed,predecessor));
  const original=new Pack2LiveWorld(originalBase);
  assert.deepEqual(base.celestialFrontierArchipelago,originalBase.celestialFrontierArchipelago);
  assert.deepEqual(base.save(),originalBase.save());
  assert.equal(originalBase.celestialFrontierSpillway,undefined);
  for (const cell of [bed,feed,...drop]) {
    assert.equal(base.naturalAndLandmarkBlock(...cell),original.get(...cell));
    assert.equal(original.getPack2State(...cell),null);
  }
  return world;
}

test('Breakwater Wash uses original Lattice terrain, the shared spillway and an isolated profile', async () => {
  const world=await verifyOriginalProfile(WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,{
    id:'veilreach:watercourse:breakwater-wash',flow:'east',bed:[614,169,505],feed:[614,170,505],
    first:[615,170,505],last:[615,155,505],receiver:null,falling:16,
  });
  // Original Pillars viewport samples on the first installed stock approach.
  const eye=[548.8166935656385,153.55064529865263,516.5735202919082];
  const distantFeed=[1,.2564267745901274,-.16430954223673763];
  const feed=[614,170,505];
  assert.equal(raycast(world,eye,distantFeed,80),null);
  assert.equal(world.placePack2(0,50,0,71,groundCell(71,0)),true);
  const terrain=world.save(),pack2=world.pack2Snapshot();
  assert.throws(()=>waterRaycast(world.getPack2State(...feed),eye,distantFeed,feed,80),
    /Invalid fluid selection ray/);
  assert.equal(raycast(world,eye,distantFeed,64),null);
  const hit=raycast(world,eye,distantFeed,80);
  assert.deepEqual(hit.hit,feed);
  assert.deepEqual(hit.adjacent,[613,170,505]);
  assert.ok(Math.abs(hit.distance-68.1392351264486)<1e-8);
  for(const [rise,nearer] of [[.17095118306008492,[608,163,506]],[.08547559153004246,[606,158,507]]]){
    const direction=[1,rise,distantFeed[2]];
    const solid=raycast(world,eye,direction,64);
    assert.deepEqual(solid.hit,nearer);
    assert.deepEqual(raycast(world,eye,direction,80),solid);
  }
  assert.deepEqual(world.save(),terrain);
  assert.deepEqual(world.pack2Snapshot(),pack2);
});

test('Outwash Twin Bank flows west into its original receiver while preserving v85 Cradle', async () => {
  await verifyOriginalProfile(WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR,'mythwrought-world-ascension-v85-cradle-run',{
    id:'veilreach:watercourse:outwash-twin-bank',flow:'west',bed:[526,146,633],feed:[526,147,633],
    first:[525,147,633],last:[525,140,633],receiver:[525,139,633],falling:8,
  });
});

test('Eyewall Drain flows north into its original receiver while preserving v85 Storm', async () => {
  await verifyOriginalProfile(WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR,'mythwrought-world-ascension-v85-storm-outworks',{
    id:'veilreach:watercourse:eyewall-drain',flow:'north',bed:[599,178,504],feed:[599,179,504],
    first:[599,179,503],last:[599,174,503],receiver:[599,173,503],falling:6,
  });
});

const additionalWitnesses=(process.env.FRONTIER_SPILLWAY_WITNESSES??'').split(delimiter).filter(Boolean);
for(const file of additionalWitnesses){
  const witnesses=JSON.parse(await readFile(file,'utf8'));
  assert.ok(witnesses.length);
  for(const {seed,generator,qualification,course,saveUnchanged} of witnesses){
    assert.ok(saveUnchanged);
    const {id,flow,bed,feed,drop,receiver}=course;
    test(`signed seed ${seed} original ${qualification} drains, cold-recovers and reflows`,async()=>{
      await verifySpillway(generator,{id,flow,bed,feed,first:drop[0],last:drop.at(-1),receiver,falling:drop.length},seed);
    });
  }
}
