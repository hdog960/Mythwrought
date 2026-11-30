import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
const y=240;
function base(){const world=new VoxelWorld(179);world.set(-1,y,0,BLOCK.CRYSTAL);return {world,isResident:()=>true,generators:[{id:'source',model:'crystal',anchor:[-1,y,0],level:1}],channels:[{id:'wire',x:0,y,z:0}],lamps:[]};}
test('physical proximity direction commands extend and retract powered gate with unknown observation freeze',()=>{
 const spec=base(),scene=createPhysicalCircuitScene({...spec,machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],poweredControls:[{id:'sensor',kind:'proximity',targetId:'gate',motionMode:'follow',anchor:[0,y,1],enterRadius:4,exitRadius:5,stableTicks:1}]});
 const near=[.2,y,3.2,.8,y+1.7,3.8],far=[.2,y,8.2,.8,y+1.7,8.8];
 const step=(tick,actorBody)=>scene.step({tick,actorBody});
 assert.equal(step(0,near).motions[0].position,0);assert.equal(step(1,near).motions[0].position,.5);
 assert.equal(step(2,near).motions[0].position,1);const unknown=step(3,null);assert.equal(unknown.motions[0].position,1);assert.equal(unknown.poweredControls[0].motionDesired,null);
 assert.equal(step(4,far).motions[0].position,1);assert.equal(step(5,far).motions[0].position,.5);assert.equal(step(6,far).motions[0].position,0);
});
test('physical timed follow extends then retracts after expiry, no motion on lost observation or supply',()=>{
 const spec=base(),scene=createPhysicalCircuitScene({...spec,machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],poweredControls:[{id:'timer',kind:'timed',targetId:'gate',motionMode:'follow',anchor:[0,y,1],durationTicks:3}]});
 const actor=[.2,y,2.7,.8,y+1.7,3.3],timerRay={eye:[.5,y+.5,3],direction:[0,0,-1],pressed:true};
 const step=(tick,ray=null,body=actor)=>scene.step({tick,timerRay:ray,actorBody:body});
 step(0,timerRay);assert.equal(step(1).motions[0].position,.5);assert.equal(step(2).motions[0].position,1);
 assert.equal(step(3).motions[0].position,.5);assert.equal(step(4).motions[0].position,0);
 const restart=step(5,timerRay);assert.equal(restart.motions[0].position,.5);assert.equal(restart.poweredControls[0].motionDesired,1);
 assert.equal(step(6).motions[0].position,1);
 spec.world.set(-1,y,0,BLOCK.AIR);const outage=step(7);assert.equal(outage.receipt.total,0);assert.equal(outage.motions[0].position,1);
});
test('reachable physical hand use operates only the selected generator; terrain and missing actor deny',()=>{
 const world=new VoxelWorld(179),scene=createPhysicalCircuitScene({world,isResident:()=>true,generators:[{id:'hand',model:'hand',anchor:[-1,y,0]},{id:'other',model:'hand',anchor:[0,y,-1]}],channels:[{id:'wire',x:0,y,z:0}],lamps:[{id:'lamp',anchor:[1,y,0]}]});
 const actor=[-1.8,y,2.7,-.2,y+1.7,3.3],interaction={action:'use',eye:[-.5,y+.5,3],direction:[0,0,-1]};
 assert.equal(scene.step({tick:0,interaction}).metrics.produced,0);
 const a=scene.step({tick:1,interaction,actorBody:actor});assert.equal(a.metrics.produced,1);assert.equal(a.receipt.total,1);
 world.set(-1,y,2,BLOCK.STONE);assert.equal(scene.step({tick:2,interaction,actorBody:actor}).metrics.produced,0);
});
test('physical lever persists and button pulses from reachable actor event; obstructed switch denies target',()=>{
 const spec=base(),actor=[1.2,y,3.7,1.8,y+1.7,4.3];
 for(const kind of ['lever','button']){
  const scene=createPhysicalCircuitScene({...spec,lamps:[{id:'lamp',anchor:[1,y,0]}],manualControls:[{id:'switch',kind,targetId:'lamp',anchor:[1,y,1]}]});
  const interaction={action:'use',eye:[1.5,y+(kind==='lever'?.5:.3),4],direction:[0,0,-1]};
  assert.equal(scene.step({tick:0,actorBody:actor}).receipt.total,0);
  assert.equal(scene.step({tick:1,actorBody:actor,interaction}).receipt.total,1);
  assert.equal(scene.step({tick:2,actorBody:actor}).receipt.total,kind==='lever'?1:0);
  spec.world.set(1,y,1,BLOCK.STONE);assert.equal(scene.step({tick:3,actorBody:actor}).receipt.total,0);
  spec.world.set(1,y,1,BLOCK.AIR);
 }
});
test('physical gate toggle uses actual ray and keeps motion grant continuity',()=>{
 const spec=base(),scene=createPhysicalCircuitScene({...spec,machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}]});
 const actor=[1.2,y,-3.3,1.8,y+1.7,-2.7],interaction={action:'use',eye:[1.5,y+.5,-3],direction:[0,0,1]};
 assert.equal(scene.step({tick:0,interaction,actorBody:actor}).motions[0].desired,1);
 assert.equal(scene.step({tick:1,actorBody:actor}).motions[0].position,.5);
 // Old low ray now passes beneath the raised gate. It must not toggle it.
 const miss=scene.step({tick:2,actorBody:actor,interaction});assert.equal(miss.motions[0].desired,1);assert.equal(miss.motions[0].position,1);
 const high={...interaction,eye:[1.5,y+1.5,-3]};const hit=scene.step({tick:3,actorBody:actor,interaction:high});assert.equal(hit.motions[0].desired,0);assert.equal(hit.motions[0].position,.5);
 assert.equal(scene.step({tick:4,actorBody:actor}).motions[0].position,0);
});
