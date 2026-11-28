import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
const y=240;
function base(){const world=new VoxelWorld(179);world.set(-1,y,0,BLOCK.CRYSTAL);return {world,isResident:()=>true,generators:[{id:'source',model:'crystal',anchor:[-1,y,0],level:1}],channels:[{id:'wire',x:0,y,z:0}],lamps:[]};}
test('physical adjacent collector and processor use actual receipt and terrain clearance',()=>{
 const spec=base(),line={id:'line',collector:{id:'collector',anchor:[1,y,0]},processor:{id:'processor',anchor:[1,y,1]},inputCapacity:4,outputCapacity:2,recipe:{inputKind:'ore',outputKind:'bar',inputUnits:2,outputUnits:1,energyPerBatch:2},drops:[{id:'drop',kind:'ore',quantity:4,powerCost:2,owner:'fixture',source:'opt-in-drop',protected:false}]};
 spec.channels.push({id:'wire2',x:0,y,z:1});
 const scene=createPhysicalCircuitScene({...spec,resourceLines:[line]});
 const a=scene.step({tick:0});assert.equal(a.resources[0].inputUnits,4);
 const target=scene.inspect([1.5,y+.5,-2],[0,0,1]);assert.equal(target.id,'collector');assert.equal(target.resource.inputUnits,4);assert.equal(target.delivered,2);
 spec.world.set(1,y,1,BLOCK.STONE);
 const b=scene.step({tick:1});assert.equal(b.resources[0].inputUnits,4);assert.equal(b.receipt.total,0);
 spec.world.set(1,y,1,BLOCK.AIR);
 assert.equal(scene.step({tick:2}).resources[0].outputUnits,1);
 assert.equal(scene.step({tick:3}).resources[0].outputUnits,2);
 assert.throws(()=>createPhysicalCircuitScene({...spec,resourceLines:[{...line,processor:{id:'processor',anchor:[3,y,1]}}]}));
});
test('physical proximity observes supplied actor position and original terrain occlusion',()=>{
 const spec=base();spec.lamps=[{id:'lamp',anchor:[1,y,0]}];
 const scene=createPhysicalCircuitScene({...spec,poweredControls:[{id:'sensor',kind:'proximity',targetId:'lamp',anchor:[0,y,1],enterRadius:4,exitRadius:5,stableTicks:2}]});
 const actor=[.2,y,3.2,.8,y+1.7,3.8];
 assert.equal(scene.step({tick:0,actorBody:actor}).states[0].mode,'off');
 assert.equal(scene.step({tick:1,actorBody:actor}).states[0].mode,'running');
 spec.world.set(0,y,2,BLOCK.STONE);spec.world.set(0,y+1,2,BLOCK.STONE);
 assert.equal(scene.step({tick:2,actorBody:actor}).states[0].mode,'off');
 spec.world.set(0,y,2,BLOCK.AIR);spec.world.set(0,y+1,2,BLOCK.AIR);
 assert.equal(scene.step({tick:3,actorBody:actor}).states[0].mode,'off');
 assert.equal(scene.step({tick:4,actorBody:actor}).states[0].mode,'running');
});
test('timed control requires visible reachable ray from actor body and actual power',()=>{
 const spec=base();spec.lamps=[{id:'lamp',anchor:[1,y,0]}];
 const scene=createPhysicalCircuitScene({...spec,poweredControls:[{id:'timer',kind:'timed',targetId:'lamp',anchor:[0,y,1],durationTicks:2}]});
 const actor=[.2,y,2.7,.8,y+1.7,3.3],timerRay={eye:[.5,y+.5,3],direction:[0,0,-1],pressed:true};
 assert.equal(scene.step({tick:0,timerRay}).states[0].mode,'off');
 assert.equal(scene.step({tick:1,timerRay,actorBody:actor}).states[0].mode,'running');
 assert.equal(scene.step({tick:2,actorBody:actor}).states[0].mode,'running');
 assert.equal(scene.step({tick:3,actorBody:actor}).states[0].mode,'off');
 spec.world.set(0,y,2,BLOCK.STONE);
 assert.equal(scene.step({tick:4,timerRay,actorBody:actor}).states[0].mode,'off');
});
test('physical obstruction disconnects consumer and restores only after removal',()=>{
 const spec=base();spec.lamps=[{id:'lamp',anchor:[1,y,0]}];const scene=createPhysicalCircuitScene(spec);
 assert.equal(scene.step({tick:0}).receipt.total,1);
 const before=scene.meshSection(0,0,runtimeSectionForY(y));spec.world.set(1,y,0,BLOCK.STONE);
 assert.equal(scene.step({tick:1}).receipt.total,0);
 assert.ok(scene.meshSection(0,0,runtimeSectionForY(y)).length<before.length);
 spec.world.set(1,y,0,BLOCK.AIR);assert.equal(scene.step({tick:2}).receipt.total,1);
});
