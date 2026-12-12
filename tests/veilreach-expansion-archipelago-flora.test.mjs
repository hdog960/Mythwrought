import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierEcosystems} from '../src/veilreach-expansion/frontier-ecosystems.mjs';
import {archipelagoFlora,planArchipelagoPlantRenewal,planArchipelagoFlora,sampleArchipelagoFlora} from '../src/veilreach-expansion/frontier-archipelago-flora.mjs';

const soil={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;

test('twenty-four distinct rooted plants occupy twelve distributions, with twelve rare botanical finds',()=>{
  assert.equal(archipelagoFlora.length,24);
  assert.equal(new Set(archipelagoFlora.map(row=>JSON.stringify(row.boxes))).size,24);
  assert.equal(new Set(archipelagoFlora.map(row=>row.harvest.resource)).size,24);
  for(const profile of frontierEcosystems){
    assert.equal(archipelagoFlora.filter(row=>row.ecosystem===profile.id).length,2);
    assert.equal(archipelagoFlora.filter(row=>row.ecosystem===profile.id&&row.rare).length,1);
  }
  const found=new Set();
  for(const {id} of archipelagoLayouts){
    const source=openFrontierArchipelago(seed,soil,id);
    for(const {plant,cell} of planArchipelagoFlora(source)){
      found.add(plant.id);
      const [x,y,z]=cell;
      assert.equal(source.get(x,y,z),BLOCK.AIR);
      assert.notEqual(source.get(x,y-1,z),BLOCK.AIR);
      assert.equal(sampleArchipelagoFlora(source,x,y,z),plant);
      assert.equal(sampleArchipelagoFlora(source,x,y+1,z),null);
      assert.ok(plant.harvest.renewAfter>0);
      assert.ok(plant.boxes.some(([,bottom])=>bottom===0));
    }
  }
  assert.deepEqual([...found].sort(),archipelagoFlora.map(row=>row.id).sort());
});

test('botanical renewal checks the original root and a matching owner receipt after its time gate',()=>{
  const source=openFrontierArchipelago(seed,soil,'cloudwell-ring');
  const {plant,cell}=planArchipelagoFlora(source)[0];
  const [x,y,z]=cell;
  const harvestedAt=143;
  const receipt={id:plant.id,cell,profile:source.profile,harvestedAt};
  const now=harvestedAt+plant.harvest.renewAfter;
  const world={...source,edits:new Map([[worldKey(...cell),BLOCK.AIR]])};
  const request={source,world,receipt,now,verifyHarvest:value=>value===receipt,canPlace:()=>true};
  assert.deepEqual(planArchipelagoPlantRenewal(request),{id:plant.id,cell,due:now});
  assert.equal(planArchipelagoPlantRenewal({...request,now:now-1}),null);
  assert.equal(planArchipelagoPlantRenewal({...request,verifyHarvest:()=>false}),null);
  assert.equal(planArchipelagoPlantRenewal({...request,canPlace:()=>false}),null);
  world.edits.set(worldKey(x,y-1,z),source.get(x,y-1,z));
  assert.equal(planArchipelagoPlantRenewal(request),null);
});
