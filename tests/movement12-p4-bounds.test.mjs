import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {WORLD_MIN_Y} from '../src/depth.mjs';
import {MOVEMENT_MAX_FEET,stepPlayer} from '../src/physics.mjs';
const dt=1/90;
const actor=(o={})=>({x:.5,z:.5,feet:1,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0,...o});
test('original world: upward movement stops inside physical body ceiling',()=>{
 const world=new VoxelWorld(179),p=actor({feet:MOVEMENT_MAX_FEET-.04,vY:7.2});
 const before=JSON.stringify(world.save());
 const e=stepPlayer(world,p,{},dt);
 assert.equal(e.ceiling,true);assert.equal(p.vY,0);
 assert.ok(p.feet<=MOVEMENT_MAX_FEET&&p.feet>MOVEMENT_MAX_FEET-.00001);
 assert.equal(JSON.stringify(world.save()),before);
});
test('original world: excavated bottom is still a movement boundary',()=>{
 const world=new VoxelWorld(179);
 for(let y=WORLD_MIN_Y;y<=WORLD_MIN_Y+2;y++)assert.equal(world.set(0,y,0,BLOCK.AIR),true);
 const p=actor({feet:WORLD_MIN_Y+.1,vY:-28});
 const e=stepPlayer(world,p,{},dt);assert.equal(e.landed,true);
 for(let i=0;i<100;i++)stepPlayer(world,p,{},dt);
 assert.ok(p.feet>=WORLD_MIN_Y&&p.feet<WORLD_MIN_Y+.002);
 assert.equal(p.onGround,true);assert.equal(p.vY,0);
 assert.equal(world.get(0,WORLD_MIN_Y,0),BLOCK.AIR);
});
