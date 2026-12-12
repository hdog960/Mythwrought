import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';
import {planNeedlewatchRelay} from '../src/veilreach-expansion/needlewatch-relay.mjs';

test('Needlewatch Relay fits the original aerie, has a grounded entrance and refuses blocked terrain',()=>{
  const seed=27206,ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const terrain=openSurveyedCelestialFrontierSource(seed,ground,{needlewalk:true});
  const relay=planNeedlewatchRelay(terrain);
  assert.ok(relay);
  assert.equal(relay.classification,'tower-observatory');
  assert.deepEqual(relay,planNeedlewatchRelay(terrain));
  const projected=new Map(relay.cells.map(([x,y,z,id])=>[worldKey(x,y,z),id]));
  assert.equal(projected.size,relay.cells.length);
  for(const [x,y,z] of relay.cells)assert.equal(terrain.get(x,y,z),BLOCK.AIR);
  const world={get:(x,y,z)=>projected.get(worldKey(x,y,z))??terrain.get(x,y,z)};
  for(const [x,y,z] of relay.cells)assert.notEqual(world.get(x,y-1,z),BLOCK.AIR);
  assert.equal(planNeedlewatchRelay({...terrain,get:(x,y,z)=>
    x===relay.entrance[0]&&y===relay.entrance[1]&&z===relay.entrance[2]?BLOCK.STONE:terrain.get(x,y,z)}),null);

  const [x,feet,z]=relay.entrance;
  const player={x:x+.5,feet:terrain.needlewalk.floor+1,z:terrain.needlewalk.z+.5,yaw:Math.PI,onGround:true,vX:0,vY:0,vZ:0};
  for(let frame=0;frame<230&&player.z>z-1.5;frame++)
    assert.equal(stepPlayer(world,player,{forward:1},1/60).hitWall,false);
  assert.ok(player.z<=z-1.5&&player.onGround&&Math.abs(player.feet-feet)<.025);
  player.yaw=0;
  for(let frame=0;frame<230&&player.z<terrain.needlewalk.z+.35;frame++)
    assert.equal(stepPlayer(world,player,{forward:1},1/60).hitWall,false);
  assert.ok(player.z>=terrain.needlewalk.z+.35&&player.onGround);
});
