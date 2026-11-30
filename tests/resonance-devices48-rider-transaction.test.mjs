import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,BODY_HEIGHT} from '../src/voxel.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
import {stepPlayer} from '../src/physics.mjs';
const y=240;
function fixture(kind='lift'){
 const world=new VoxelWorld(179);world.set(-1,y,0,BLOCK.CRYSTAL);
 let revision=1,resident=true,reads=0,stale=false;
 const actor={x:1.5,feet:y+(kind==='bridge'?.25:.22),z:.5,vX:0,vY:0,vZ:0,onGround:true,coyote:0,jumpBuffer:0};
 const scene=createPhysicalCircuitScene({world,isResident:(x,Y,z)=>resident||Y!==242,generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:2}],machines:[{id:'ride',kind,anchor:[1,y,0],travel:1,speed:.5}],channels:[{id:'wire',x:0,y,z:0}]});
 const rider={actor,readAuthority:()=>({world,actor,mode:'walking',revision:stale?++reads:revision})};
 return {world,actor,scene,rider,unload:()=>{resident=false;revision++},stale:()=>{stale=true}};
}
test('actual lift carries original player body up and down only with actual continuous energy',()=>{
 const {world,actor,scene,rider}=fixture(),start=actor.feet,before=JSON.stringify(world.save());
 const step=(tick,desired)=>scene.step({tick,desired:{ride:desired},rider});
 assert.equal(step(0,1).motions[0].position,0);assert.equal(actor.feet,start);
 const a=step(1,1);assert.equal(a.motions[0].position,.5);assert.equal(actor.feet,start+.5);assert.equal(a.motionEnergy[0].actuating,5);
 assert.equal(step(2,1).motions[0].position,1);assert.equal(actor.feet,start+1);
 assert.equal(step(3,0).motions[0].position,.5);assert.equal(actor.feet,start+.5);
 assert.equal(step(4,0).motions[0].position,0);assert.equal(actor.feet,start);
 assert.equal(JSON.stringify(world.save()),before);
 world.set(-1,y,0,BLOCK.AIR);assert.equal(step(5,1).motions[0].position,0);assert.equal(actor.feet,start);
});
test('horizontal bridge carries actor x without changing feet, velocity or save',()=>{
 const {scene,actor,rider}=fixture('bridge'),prior={...actor};
 scene.step({tick:0,desired:{ride:1},rider});const a=scene.step({tick:1,rider});
 assert.equal(a.motions[0].position,.5);assert.deepEqual(actor,{...prior,x:prior.x+.5});
});
test('ceiling and unloaded rider head region freeze support without actor clipping',()=>{
 for(const unloaded of [false,true]){
  const f=fixture(),prior={...f.actor};f.scene.step({tick:0,desired:{ride:1},rider:f.rider});
  if(unloaded)f.unload();else f.world.set(1,Math.floor(prior.feet+BODY_HEIGHT+.25),0,BLOCK.STONE);
  const a=f.scene.step({tick:1,rider:f.rider});assert.equal(a.motions[0].position,0);assert.equal(a.motions[0].status,'blocked');assert.deepEqual(f.actor,prior);assert.equal(a.motionEnergy[0].actuating,0);
 }
});
test('stale rider lease aborts complete circuit tick, and unsupported actor cannot force carry',()=>{
 const f=fixture(),initial=f.scene.snapshot(),pose={...f.actor};f.stale();
 assert.throws(()=>f.scene.step({tick:0,desired:{ride:1},rider:f.rider}),/stale rider/);assert.equal(f.scene.snapshot(),initial);assert.deepEqual(f.actor,pose);
 const g=fixture();g.actor.x=3.5;assert.throws(()=>g.scene.step({tick:0,desired:{ride:1},rider:g.rider}),/unique supported/);
});

test('original walking engine stands, jumps, lands and automatically reattaches to actual powered lift',()=>{
 const f=fixture(),rider={...f.rider,automatic:true},host=f.scene.movementWorld(),start=f.actor.feet;
 assert.equal(host,f.scene.movementWorld());assert.equal(host.get(-1,y,0),BLOCK.CRYSTAL);
 const idle={forward:0,strafe:0,jump:false};
 stepPlayer(host,f.actor,idle,.016);assert.equal(f.actor.feet,start);assert.equal(f.actor.onGround,true);
 f.scene.step({tick:0,desired:{ride:1},rider});
 const jump=stepPlayer(host,f.actor,{...idle,jump:true},.05);assert.equal(jump.jumped,true);assert.equal(f.actor.onGround,false);
 const airborne=f.actor.feet;
 const blocked=f.scene.step({tick:1,rider});assert.equal(blocked.motions[0].position,0);assert.equal(f.actor.feet,airborne);
 let landed=false;for(let i=0;i<180;i++){const o=stepPlayer(host,f.actor,idle,1/90);if(o.landed){landed=true;break;}}
 assert.equal(landed,true);assert.equal(f.actor.onGround,true);assert.ok(Math.abs(f.actor.feet-start)<.002);
 const prior=f.actor.feet,a=f.scene.step({tick:2,rider});assert.equal(a.motions[0].position,.5);assert.ok(Math.abs(f.actor.feet-prior-.5)<1e-8);
 stepPlayer(host,f.actor,idle,.016);assert.equal(f.actor.onGround,true);
 for(let i=0;i<20;i++)stepPlayer(host,f.actor,{...idle,strafe:1},.05);
 assert.ok(f.actor.x>2.6);const detached={...f.actor};const b=f.scene.step({tick:3,desired:{ride:0},rider});assert.equal(b.motions[0].position,0);assert.deepEqual(f.actor,detached);
});
test('automatic partial footprint and airborne actors never receive transport; other clearance stays active',()=>{
 const f=fixture(),rider={...f.rider,automatic:true};f.actor.x=1.12;
 f.scene.step({tick:0,desired:{ride:1},rider});const a=f.scene.step({tick:1,rider});
 assert.equal(a.motions[0].position,0);assert.equal(a.motions[0].status,'blocked');assert.equal(f.actor.x,1.12);
 f.actor.x=1.5;f.actor.onGround=false;f.actor.vY=1;const feet=f.actor.feet;
 assert.equal(f.scene.step({tick:2,rider}).motions[0].position,0);assert.equal(f.actor.feet,feet);
});
test('collision view preserves original overlay and denies unknown resident head volume without changing world',()=>{
 const f=fixture(),original=(b)=>b[0]>3&&b[0]<4;f.world.stagedNonblockCollision=original;
 const host=f.scene.movementWorld(),before=JSON.stringify(f.world.save());
 assert.equal(host.stagedNonblockCollision([3.2,y,0,3.8,y+1,1]),true);
 assert.equal(host.stagedNonblockCollision([5,y,0,5.5,y+1,1]),false);
 assert.equal(f.world.stagedNonblockCollision,original);f.unload();
 assert.equal(host.stagedNonblockCollision([5,y+2,0,5.5,y+3,1]),true);
 assert.equal(JSON.stringify(f.world.save()),before);
});
