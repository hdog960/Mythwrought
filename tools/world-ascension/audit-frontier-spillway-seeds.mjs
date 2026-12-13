import assert from 'node:assert/strict';
import { WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR, WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,
  WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR,
  WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR } from '../../src/environment-ground.mjs';
import { createMountainV8IsolatedWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { isCombinedSeedAdmissionRefusal } from '../../src/manual-biomes/profile-world.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { BLOCK, chunkCoord } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY, upperOccupancy } from '../../src/world-height.mjs';
import { WATER_CANDIDATE_ID, waterSurfaceHeight } from '../../src/block-packs/pack-2/water.mjs';

async function verifySpillway(generator, seed) {
  const historical=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
  const records=new Map([['mythwrought-v002-world-179',historical]]);
  const rawStorage={get length(){return records.size;},key:index=>[...records.keys()][index]??null,
    getItem:key=>records.get(key)??null,
    setItem:(key,value)=>records.set(key,String(value)),removeItem:key=>records.delete(key)};
  const created=await createMountainV8IsolatedWorld(String(seed),{generator,confirmed:true,storage:rawStorage,
    factory:{databases:async()=>[],open:()=>assert.fail('must not open absent optional databases')},
    locks:{request:async(name,{mode},callback)=>callback({name,mode})}});
  assert.equal(created.base.seed,seed);
  const storage=mountainV8Storage(rawStorage);
  const {base,world}=openM2World(storage,planM2WorldChoice(String(seed)));
  const { id,flow,feed,bed,drop,receiver } = base.celestialFrontierSpillway;
  assert.ok(id.startsWith('veilreach:watercourse:')&&drop.length>=5);
  assert.notEqual(base.get(...bed),BLOCK.AIR);
  assert.ok(drop.every(cell=>base.get(...cell)===BLOCK.AIR));
  const terrainBefore=JSON.stringify(world.save());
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
  assert.equal(JSON.stringify(world.save()),terrainBefore);
  assert.equal(records.get('mythwrought-v002-world-179'),historical);
  return {site:base.celestialFrontierArchipelago.id,course:{id,flow,bed,feed,drop,receiver},
    sourceVersion:base.upperSourceProfile.sourceVersion,firstViewSection:regional,fullMeshLength,drainedMeshLength,
    coldDrainedExact:true,restoredOriginalTerrain:true,dryApproach:true,oldSaveExact:true};
}

const generators=[WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR,
  WORLD_ASCENSION_OUTWASH_SPILLWAY_GENERATOR,WORLD_ASCENSION_EYEWALL_SPILLWAY_GENERATOR];
const seedTexts=process.argv.slice(2);
const seeds=seedTexts.map(Number);
assert.ok(seeds.length&&seeds.every((seed,index)=>/^-?\d+$/.test(seedTexts[index])&&seed===(seed|0)),
  'Pass one or more signed 32-bit world seeds');
for(const seed of seeds)for(const generator of generators){
  try{
    const result=await verifySpillway(generator,seed);
    console.log(JSON.stringify({seed,generator,admitted:true,...result}));
  }catch(error){
    if(!isCombinedSeedAdmissionRefusal(error))throw error;
    console.log(JSON.stringify({seed,generator,admitted:false,refusal:error.message}));
  }
}
