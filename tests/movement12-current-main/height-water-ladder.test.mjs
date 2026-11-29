// Explicit current-main-only integration fixture. Run after owner-approved reconciliation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../../src/voxel.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y,physicalRegionAt} from '../../src/world-height.mjs';
import {MOVEMENT_MAX_FEET,stepPlayer,waterImmersion} from '../../src/physics.mjs';
import {describeCandidateObject,createCandidateScene} from '../../src/nonblock/candidate-scene.mjs';
const dt=1/90,actor=(o={})=>({x:.5,z:.5,feet:1,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0,...o});
test('original seed179 M7 oasis drives real movement, and removal clears immersion',()=>{
 const world=new Pack2LiveWorld(new FourRegionWorld(179,fourRegionProfile(179,M7_ENVIRONMENT_GENERATOR)));
 const p=actor({x:572.5,z:63.5,feet:7.05});
 assert.equal(world.get(572,7,63),76);assert.equal(world.getPack2State(572,7,63).source,true);
 assert.equal(collides(world,p.x,p.feet,p.z),false);assert.ok(waterImmersion(world,p)>.35);
 stepPlayer(world,p,{jump:true},dt);assert.ok(p.vY>0);
 assert.equal(world.set(572,7,63,BLOCK.AIR),true);assert.equal(waterImmersion(world,p),0);
});
test('actual upper placed water and sidecar replay use original world-height ownership',()=>{
 const world=new Pack2LiveWorld(new VoxelWorld(179));
 for(const y of [200,201,202])assert.equal(world.set(0,y,0,76),true);
 const p=actor({feet:200.1});
 assert.equal(waterImmersion(world,p),1);
 const reopened=new Pack2LiveWorld(VoxelWorld.restore(world.save()),world.pack2Snapshot().cells);
 assert.equal(waterImmersion(reopened,p),1);
 stepPlayer(reopened,p,{jump:true},dt);assert.ok(p.vY>0);assert.equal(collides(reopened,p.x,p.feet,p.z),false);
 assert.equal(MOVEMENT_MAX_FEET,PHYSICAL_MAX_Y+1-1.78);assert.equal(PHYSICAL_MIN_Y,-210);
});
test('actual original staged ladder attachment, movement, then support removal',()=>{
 const placement={sceneId:'scene36:ladder-assembly',anchor:[0,100,0],orientation:0};
 const obj=describeCandidateObject(179,placement),world=new VoxelWorld(179);
 for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.STONE),true);
 const storage={getItem:()=>null,setItem:()=>{}};
 const scene=createCandidateScene(179,'physics-fixture',[placement],{storage,blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,voxelPick:()=>null});
 world.stagedNonblockCollision=body=>scene.bodyIntersects(body);
 world.stagedNonblockClimb=p=>scene.climbableAt(p);
 const p=actor({x:.5,z:.30,feet:100.1});
 assert.equal(scene.climbableAt(p),true);
 assert.equal(collides(world,p.x,p.feet,p.z),false);
 stepPlayer(world,p,{forward:1},dt);assert.ok(p.feet>100.1);assert.equal(p.vY,2);
 for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.AIR),true);
 assert.equal(scene.climbableAt(p),false);
 stepPlayer(world,p,{},dt);assert.ok(p.vY<0);
});

test('actual ladder top disengages without carrying ascent momentum',()=>{
 const placement={sceneId:'scene36:ladder-assembly',anchor:[0,100,0],orientation:0};
 const obj=describeCandidateObject(179,placement),world=new VoxelWorld(179);
 for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.STONE),true);
 const scene=createCandidateScene(179,'physics-top-fixture',[placement],{storage:{getItem:()=>null,setItem:()=>{}},blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,voxelPick:()=>null});
 world.stagedNonblockClimb=p=>scene.climbableAt(p);
 world.stagedNonblockCollision=b=>scene.bodyIntersects(b);
 const p=actor({x:.5,z:.30,feet:100.1});let frames=0;
 while(scene.climbableAt(p)&&frames++<180){stepPlayer(world,p,{forward:1},dt);assert.equal(collides(world,p.x,p.feet,p.z),false);}
 assert.ok(frames<180);assert.equal(p.vY,0);
 const y=p.feet;stepPlayer(world,p,{},dt);assert.ok(p.feet<y);
});

test('actual staged ladder all four rotations and resident-owner unload',()=>{
 for(let orientation=0;orientation<4;orientation++){
  const placement={sceneId:'scene36:ladder-assembly',anchor:[0,100,0],orientation};
  const obj=describeCandidateObject(179,placement),world=new VoxelWorld(179);
  for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.STONE),true);
  const scene=createCandidateScene(179,'physics-rotated-'+orientation,[placement],{storage:{getItem:()=>null,setItem:()=>{}},blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,voxelPick:()=>null});
  const [dx,dz]=[[0,-.20],[.20,0],[0,.20],[-.20,0]][orientation];
  let resident=true;world.stagedNonblockClimb=p=>resident&&scene.climbableAt(p);world.stagedNonblockCollision=b=>resident&&scene.bodyIntersects(b);
  const p=actor({x:.5+dx,z:.5+dz,feet:100.1});
  assert.equal(scene.climbableAt(p),true);assert.equal(collides(world,p.x,p.feet,p.z),false);
  stepPlayer(world,p,{forward:1},dt);assert.equal(p.vY,2);
  resident=false;const feet=p.feet;stepPlayer(world,p,{},dt);assert.ok(p.feet<feet&&p.vY<0);
 }
});

test('actual scene residency removes ladder when its separate support owner unloads',()=>{
 const placement={sceneId:'scene36:ladder-assembly',anchor:[0,100,0],orientation:0};
 const obj=describeCandidateObject(179,placement),world=new VoxelWorld(179);
 const key=c=>physicalRegionAt(...c).key;
 const anchorKey=key(placement.anchor),supportKey=key(obj.supports[0]);assert.notEqual(anchorKey,supportKey);
 const residents=new Map([[anchorKey,{buffer:{}}],[supportKey,{buffer:{}}]]);
 for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.STONE),true);
 const scene=createCandidateScene(179,'physics-resident-support',[placement],{storage:{getItem:()=>null,setItem:()=>{}},residentAt:(...c)=>residents.has(key(c)),blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,voxelPick:()=>null});
 world.stagedNonblockClimb=p=>scene.climbableAt(p);world.stagedNonblockCollision=b=>scene.bodyIntersects(b);
 const p=actor({x:.5,z:.30,feet:100.1});assert.equal(scene.climbableAt(p),true);
 stepPlayer(world,p,{forward:1},dt);assert.equal(p.vY,2);
 residents.delete(supportKey);assert.equal(scene.climbableAt(p),false);assert.equal(scene.visible().length,0);
 const y=p.feet;stepPlayer(world,p,{},dt);assert.ok(p.vY<0&&p.feet<y);
 residents.set(supportKey,{buffer:{}});assert.equal(scene.climbableAt(p),true);assert.equal(scene.visible().length,1);
 stepPlayer(world,p,{forward:1},dt);assert.equal(p.vY,2);assert.equal(collides(world,p.x,p.feet,p.z),false);
});
