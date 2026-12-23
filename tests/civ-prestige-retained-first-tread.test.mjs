import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {retainedFirstTreadLane} from '../src/civilization/settlement-first-exterior-footing.mjs';
const lane=[[457,11,-1142],[457,11,-1143],[457,11,-1144],[457,12,-1145]];
const threshold=[457,13,-1140];
const world={get:()=>71,base:{get:()=>BLOCK.AIR},getPack2State:()=>({id:71,rotation:0})};
test('only exact two-block drop to a native signed-shape retained road proposes one higher tread',()=>{
  assert.deepEqual(retainedFirstTreadLane(world,lane,threshold),[[457,12,-1142],...lane.slice(1)]);
  assert.equal(lane[0][1],11);
  assert.equal(retainedFirstTreadLane(world,lane,[457,12,-1140]),null);
  assert.equal(retainedFirstTreadLane(world,lane,[457,14,-1140]),null);
  assert.equal(retainedFirstTreadLane({...world,base:{get:()=>BLOCK.STONE}},lane,threshold),null);
  assert.equal(retainedFirstTreadLane({...world,getPack2State:()=>null},lane,threshold),null);
});
