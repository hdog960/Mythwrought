import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
const dt=1/90, actor=(o={})=>({x:.99,z:.5,feet:100,yaw:Math.PI/2,pitch:0,vX:3,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0,...o});
test('original world: ladder contact acquired during the movement substep',()=>{
 const w=new VoxelWorld(179),p=actor();
 w.stagedNonblockClimb=q=>q.x>=1;
 stepPlayer(w,p,{forward:1},dt);assert.ok(p.x>1&&p.feet>100);assert.equal(p.vY,2);assert.equal(collides(w,p.x,p.feet,p.z),false);
});
test('original world: descending contact removal releases imposed velocity',()=>{
 const w=new VoxelWorld(179),p=actor({vX:0});let mounted=true;w.stagedNonblockClimb=()=>mounted;
 stepPlayer(w,p,{forward:-1},dt);assert.equal(p.vY,-2);
 mounted=false;stepPlayer(w,p,{},dt);assert.ok(p.vY<0&&p.vY>-.3);assert.equal(collides(w,p.x,p.feet,p.z),false);
});
test('original world: attached ladder cannot ascend through ceiling',()=>{
 const w=new VoxelWorld(179),p=actor({x:.5,feet:100.21,vX:0});
 assert.equal(w.set(0,102,0,BLOCK.STONE),true);w.stagedNonblockClimb=()=>true;
 const e=stepPlayer(w,p,{forward:1},dt);assert.equal(e.ceiling,true);assert.equal(p.vY,0);assert.equal(collides(w,p.x,p.feet,p.z),false);
});
test('actual upper water: flight-style reset pose resumes buoyancy rather than dry jump',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p=actor({x:.5,vX:0,onGround:true});
 assert.equal(w.set(0,99,0,BLOCK.STONE),true);
 for(const y of [100,101])assert.equal(w.set(0,y,0,76),true);
 const e=stepPlayer(w,p,{jump:true},dt);assert.equal(e.jumped,false);assert.ok(p.vY>0&&p.feet>100);
 assert.equal(collides(w,p.x,p.feet,p.z),false);
});
