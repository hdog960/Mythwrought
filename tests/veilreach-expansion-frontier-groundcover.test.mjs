import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {archipelagoFlora,planArchipelagoFlora} from '../src/veilreach-expansion/frontier-archipelago-flora.mjs';
import {frontierFlora} from '../src/veilreach-expansion/frontier-flora.mjs';
import {archipelagoGroundcover,planArchipelagoGroundcover,sampleArchipelagoGroundcover} from '../src/veilreach-expansion/frontier-groundcover.mjs';

test('the full authored non-tree catalog has sixty distinct profiles and bounded original placements',()=>{
  assert.equal(1+frontierFlora.length+archipelagoFlora.length+archipelagoGroundcover.length,60);
  assert.equal(new Set(archipelagoGroundcover.map(plant=>JSON.stringify(plant.boxes))).size,31);
  const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const seen=new Set();
  for(const {id} of archipelagoLayouts){
    const source=openFrontierArchipelago(27206,terrain,id);
    const patch=planArchipelagoGroundcover(source);
    assert.deepEqual(patch,planArchipelagoGroundcover(source));
    const occupied=new Set(planArchipelagoFlora(source).map(row=>worldKey(...row.cell)));
    for(const {plant,cell} of patch){
      assert.equal(sampleArchipelagoGroundcover(source,...cell),plant);
      assert.ok(plant.boxes.some(([,y])=>y===0),plant.id);
      assert.ok(plant.boxes.every(box=>box.length===6&&box.every(n=>n>=0&&n<=1)&&
        box[0]<box[3]&&box[1]<box[4]&&box[2]<box[5]),plant.id);
      const [x,y,z]=cell,key=worldKey(...cell);
      assert.equal(source.get(x,y,z),BLOCK.AIR);
      assert.notEqual(source.get(x,y-1,z),BLOCK.AIR);
      assert.ok(!occupied.has(key),key);
      occupied.add(key);
      seen.add(plant.id);
    }
  }
  assert.deepEqual([...seen].sort(),archipelagoGroundcover.map(row=>row.id).sort());
});
