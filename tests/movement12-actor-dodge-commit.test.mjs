import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {createGroundDodgeCommit} from '../src/movement12/actor-dodge-commit.mjs';
function setup(){
 const world=new Pack2LiveWorld(new VoxelWorld(179)),feet=200;
 for(let x=-1;x<=5;x++)for(let z=-1;z<=1;z++)assert.equal(world.set(x,feet-1,z,BLOCK.STONE),true);
 const actor={x:.5,z:.5,feet,vX:0,vY:0,vZ:0,onGround:true,coyote:.09,jumpBuffer:0};
 let revision=1,mode='walking';
 const readAuthority=()=>({world,actor,revision,mode});
 const opts={world,actor,readAuthority,regionReady:()=>true,geometryReady:()=>true};
 return {world,actor,opts,revision:()=>revision++,mode:v=>{mode=v;}};
}
test('actual world: movement owner commits one grounded displacement, no terrain/other state mutation',()=>{
 const a=setup(),before=JSON.stringify(a.world.save()),old={...a.actor};
 const move=createGroundDodgeCommit(a.opts),q=move({x:2,z:0});
 assert.equal(q.status,'committed');assert.equal(a.actor.x,2.5);
 assert.deepEqual(a.actor,{...old,x:2.5});assert.equal(JSON.stringify(a.world.save()),before);
 assert.equal(move({x:1,z:0}).reason,'already-used');assert.equal(q.collisionVerified,undefined);
});
test('actual wall permits only the collision-safe prefix',()=>{
 const a=setup();for(const y of [200,201])assert.equal(a.world.set(2,y,0,BLOCK.STONE),true);
 const q=createGroundDodgeCommit(a.opts)({x:3,z:0});
 assert.equal(q.status,'committed');assert.equal(q.partial,true);assert.ok(a.actor.x<1.73);
 assert.equal(collides(a.world,a.actor.x,a.actor.feet,a.actor.z),false);
});
test('unknown coverage and changed revision never commit',()=>{
 for(const key of ['regionReady','geometryReady']){
  const a=setup(),before={...a.actor};let n=0;
  const q=createGroundDodgeCommit({...a.opts,[key]:()=>++n<5})({x:2,z:0});
  assert.equal(q.status,'rejected');assert.deepEqual(a.actor,before);
 }
 const a=setup(),before={...a.actor};
 const q=createGroundDodgeCommit({...a.opts,geometryReady:()=>{a.revision();return true;}})({x:2,z:0});
 assert.equal(q.reason,'stale-authority');assert.deepEqual(a.actor,before);
});
test('nonwalking, airborne, immersed and reentrant requests do not commit',()=>{
 const a=setup();a.mode('flight');assert.equal(createGroundDodgeCommit(a.opts)({x:2,z:0}).reason,'authority-unavailable');
 a.mode('walking');a.actor.vY=.1;assert.equal(createGroundDodgeCommit(a.opts)({x:2,z:0}).reason,'not-ground-walking');
 a.actor.vY=0;assert.equal(a.world.set(0,200,0,76),true);
 assert.equal(createGroundDodgeCommit(a.opts)({x:2,z:0}).reason,'not-ground-walking');
 assert.equal(a.world.set(0,200,0,BLOCK.AIR),true);
 const inner=createGroundDodgeCommit(a.opts);let rejected;
 const outer=createGroundDodgeCommit({...a.opts,regionReady:()=>{rejected??=inner({x:1,z:0});return true;}});
 assert.equal(outer({x:2,z:0}).status,'committed');assert.equal(rejected.reason,'actor-busy');
});

test('actual world: ground commit stops before entering swimming or ladder contact',()=>{
 for(const mode of ['water','ladder']){
  const a=setup();
  if(mode==='water')for(const y of [200,201])assert.equal(a.world.set(2,y,0,76),true);
  else a.world.stagedNonblockClimb=p=>p.x>=2;
  const q=createGroundDodgeCommit(a.opts)({x:3,z:0});
  assert.equal(q.status,'committed');assert.equal(q.partial,true);assert.ok(a.actor.x<2);
 }
});

test('ground actor commit rejects a previously visited region lost later in sweep',()=>{
 const a=setup();a.actor.x=15.5;
 for(let x=15;x<=18;x++)for(let z=-1;z<=1;z++)assert.equal(a.world.set(x,199,z,BLOCK.STONE),true);
 const origin=15.5;let firstKeys,late=false;
 const q=createGroundDodgeCommit({...a.opts,regionReady:(from,to,keys)=>{
  firstKeys??=new Set(keys);if(to.x>16.4)late=true;
  return !(late&&keys.some(k=>firstKeys.has(k)));
 }})({x:1.5,z:0});
 assert.equal(q.reason,'region-unverified');assert.equal(a.actor.x,origin);
});
