import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {resolveDodgeDisplacement} from '../src/movement12/dodge-displacement.mjs';
const Y=-30,dt=1/90;
const actor=(o={})=>({x:.5,z:.5,feet:Y,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0,...o});
function room(mode='all',wall=false){
 const base=new VoxelWorld(179);
 for(let x=-2;x<=3;x++)for(let z=-2;z<=3;z++){
  assert.equal(base.set(x,Y-2,z,BLOCK.STONE),true);
  for(let y=Y-1;y<=Y+4;y++)assert.equal(base.set(x,y,z,BLOCK.AIR),true);
 }
 const world=new Pack2LiveWorld(base);
 for(let x=-2;x<=3;x++)for(let z=-2;z<=3;z++)for(let y=Y-1;y<=Y+3;y++){
  if(wall&&x===1){assert.equal(world.set(x,y,z,BLOCK.STONE),true);continue;}
  if(mode==='all'||mode==='right'&&x>=1||mode==='left'&&x<1)
   assert.equal(world.set(x,y,z,76),true);
 }
 return world;
}
test('actual world: horizontal water entry and exit update forces in same substep',()=>{
 const a=actor({x:.90,vX:3,vY:-20,yaw:Math.PI/2});
 const b=actor({x:1.07,vX:3,yaw:Math.PI/2});
 const entry=room('right'),exit=room('left');
 assert.ok(waterImmersion(entry,a)<.35&&waterImmersion(exit,b)>=.35);
 stepPlayer(entry,a,{forward:1},dt);stepPlayer(exit,b,{forward:1},dt);
 assert.ok(a.x>.916&&a.vY>=-4);assert.ok(b.x>1.084&&b.vY<0);
 assert.equal(collides(entry,a.x,a.feet,a.z),false);
 assert.equal(collides(exit,b.x,b.feet,b.z),false);
});
test('actual world: existing forward and look rails drive underwater ascent/descent',()=>{
 const world=room(),a=actor({pitch:-.8}),b=actor({pitch:.8}),c=actor({pitch:-.8}),d=actor();
 for(let i=0;i<20;i++){
  stepPlayer(world,a,{forward:1},dt);stepPlayer(world,b,{forward:1},dt);
  stepPlayer(world,c,{},dt);stepPlayer(world,d,{},dt);
 }
 assert.ok(a.feet<Y&&b.feet>Y);assert.equal(c.feet,d.feet);
 for(const p of [a,b,c,d])assert.equal(collides(world,p.x,p.feet,p.z),false);
});
test('actual world: swimming cannot cross solid shoreline wall',()=>{
 const world=room('left',true),p=actor({x:.7,yaw:Math.PI/2,vX:3});
 for(let i=0;i<30;i++){
  stepPlayer(world,p,{forward:1},dt);assert.equal(collides(world,p.x,p.feet,p.z),false);
 }
 assert.ok(p.x<.721);
});
test('climb owner callback contact loss releases vertical movement immediately',()=>{
 const world=room('none'),p=actor({x:.99,vX:3,vY:2});
 world.stagedNonblockClimb=current=>current.x<1;
 stepPlayer(world,p,{strafe:1,forward:1},dt);
 assert.ok(p.x>1&&p.vY<0);assert.equal(collides(world,p.x,p.feet,p.z),false);
});
test('dodge unknown residency or geometry rolls back even after valid prefix',()=>{
 const world=room('none');
 for(let x=-2;x<=3;x++)for(let z=-2;z<=3;z++)assert.equal(world.set(x,Y-1,z,BLOCK.STONE),true);
 const start=actor();
 for(const key of ['regionReady','geometryReady']){
  let count=0;
  const q=resolveDodgeDisplacement({world,start,desired:{x:2,z:0},regionReady:()=>true,geometryReady:()=>true,[key]:()=>++count<5});
  assert.equal(q.status,'blocked');assert.equal(q.displacement.x,0);assert.equal(q.displacement.z,0);
  assert.ok(q.reason.endsWith('unverified'));
 }
});
