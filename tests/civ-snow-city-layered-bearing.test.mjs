import assert from 'node:assert/strict';
import test from 'node:test';
import { createMountainV8CandidateWorld } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { inspectSnowCityServiceBearing, verifySnowCityServiceBearing } from '../src/civilization/snow-city-service-bearing.mjs';

const bounds=(origin,dimensions=[1,1])=>({origin,dimensions,setbacks:0});
async function native(seed, rx, rz) {
  const map=new Map(), storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),
    removeItem:key=>map.delete(key),key:i=>[...map.keys()][i]??null,get length(){return map.size;}};
  const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,storage,
    generator:'mythwrought-world-ascension-v120',factory:{databases:async()=>[],open(){assert.fail('unexpected IndexedDB');}},
    locks:{request:(name,{mode},run)=>run({name,mode})},allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const site=discoverProceduralSettlementSite(world,rx,rz);
  assert.deepEqual([site.classification,site.biome],['city','snow']);return {world,site};
}

test('current Snow City: owned canopy and the detail it obscured share one read-only receipt',async()=>{
  const {world,site}=await native(1417612859,-1,2);
  const [x,z]=[-372,1916], at=[x,9,z], pose={origin:[-383,1909],dimensions:[19,22],setbacks:1};
  assert.equal(world.get(...at),306);
  assert.equal(world.get(x,11,z),407);
  assert.equal(readSettlementPlotBearing(world,x,z,'snow'),null);
  const lane=inspectSnowCityServiceBearing(world,site,pose);
  assert.equal(lane.ok,true,lane.reason);
  assert(lane.receipt.cells.some(c=>c.join()===x+',9,'+z+',306'));
  assert(lane.receipt.cells.some(c=>c.join()===x+',11,'+z+',407'));
  assert.equal(readSettlementPlotBearing(lane.view,x,z,'snow').topY,8);
  assert.deepEqual(verifySnowCityServiceBearing(world,site,lane.receipt),lane.receipt);
  assert.equal(verifySnowCityServiceBearing(world,site,{...lane.receipt,cells:lane.receipt.cells.slice(1)}),null);
  assert.equal(world.get(...at),306);
  assert.equal(world.base.edits.size+world.edits.size,0);
});

test('current Snow City: unknown needles, protected district detail, and water remain refused',async()=>{
  const {world,site}=await native(1775983142,-9,4);
  for(const [x,z,id,y,reason] of [[-6612,3420,306,4,'unverified-natural-cap'],[-6585,3350,406,21,'unverified-natural-cap']]){
    assert.equal(world.get(x,y,z),id);
    const result=inspectSnowCityServiceBearing(world,site,bounds([x,z]));
    assert.equal(result.ok,false);assert.equal(result.reason,reason);
    assert.equal(world.get(x,y,z),id);
  }
  const deepWater=inspectSnowCityServiceBearing(world,site,bounds([-6627,3343]));
  assert.equal(deepWater.ok,false);assert.equal(deepWater.reason,'snow-city-protected-boundary-or-water');
  assert.equal(world.base.edits.size+world.edits.size,0);
});
