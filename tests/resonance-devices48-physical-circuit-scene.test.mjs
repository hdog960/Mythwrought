import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
function fixture(y=240){
 const world=new VoxelWorld(179);
 const g=[-1,y,0];assert.equal(world.set(...g,BLOCK.CRYSTAL),true);
 const spec={world,isResident:()=>true,generators:[{id:'source',model:'crystal',anchor:g,level:1}],lamps:[{id:'lamp',anchor:[0,y,1]}],machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],channels:[{id:'wire',x:0,y,z:0}]};
 return {world,spec};
}
test('actual original world scene creates mesh ABI and shape inspection without mutating schema1',()=>{
 const {world,spec}=fixture(),before=JSON.stringify(world.save()),scene=createPhysicalCircuitScene(spec);
 const mesh=scene.meshSection(0,0,runtimeSectionForY(240));
 assert.ok(mesh instanceof Float32Array&&mesh.length>0&&mesh.length%27===0);
 assert.ok([...mesh].every(Number.isFinite));for(let i=8;i<mesh.length;i+=9)assert.equal(mesh[i],0);
 assert.equal(scene.inspect([1.5,240.5,-2],[0,0,1]).id,'gate');
 assert.equal(scene.machineBodyFits([1.3,240.1,.45,1.7,240.8,.55]),false);
 assert.equal(scene.machineBodyFits([1.3,240.1,.05,1.7,240.8,.15]),true);
 const a=scene.step({tick:0,desired:{gate:1}});assert.equal(a.receipt.total,4);assert.equal(a.motions[0].position,0);
 const b=scene.step({tick:1,desired:{gate:1}});assert.equal(b.motions[0].position,.5);
 assert.equal(scene.inspect([1.5,240.25,-2],[0,0,1]),null);
 assert.equal(scene.inspect([1.5,240.75,-2],[0,0,1]).id,'gate');
 assert.notDeepEqual(scene.meshSection(0,0,runtimeSectionForY(240)),mesh);
 assert.equal(JSON.stringify(world.save()),before);
});
test('actual terrain and actor occupancy hold physical gate; removal recovers without actor mutation',()=>{
 const {world,spec}=fixture(),scene=createPhysicalCircuitScene(spec);
 const run=(tick,actorBody=null)=>scene.step({tick,desired:{gate:1},actorBody});
 run(0);assert.equal(run(1).motions[0].position,.5);
 assert.equal(world.set(1,242,0,BLOCK.STONE),true);
 assert.equal(run(2).motions[0].position,.5);
 assert.equal(world.set(1,242,0,BLOCK.AIR),true);
 const actor=[1.1,241,.1,1.6,242.7,.8],copy=[...actor];
 assert.equal(run(3,actor).motions[0].position,.5);assert.deepEqual(actor,copy);
 assert.equal(run(4).motions[0].position,1);
 assert.equal(world.set(-1,240,0,BLOCK.AIR),true);
 assert.equal(run(5).motions[0].position,1);
});
test('real voxel obstruction, unloaded region, actor overlap, and ceiling prevent placement',()=>{
 const {world,spec}=fixture();
 assert.throws(()=>createPhysicalCircuitScene({...spec,isResident:(x,y,z)=>x!==1}));
 assert.throws(()=>createPhysicalCircuitScene({...spec,actorBody:[1.1,240,.2,1.7,241,.8]}));
 assert.equal(world.set(1,241,0,BLOCK.STONE),true);assert.throws(()=>createPhysicalCircuitScene(spec));
 const high=fixture(255);assert.throws(()=>createPhysicalCircuitScene(high.spec));
});
test('original terrain occludes inspection and real channel obstruction stops delivery',()=>{
 const {world,spec}=fixture(),scene=createPhysicalCircuitScene(spec);
 assert.equal(world.set(1,240,-1,BLOCK.STONE),true);
 assert.equal(scene.inspect([1.5,240.5,-2],[0,0,1]),null);
 assert.equal(scene.step({tick:0,desired:{gate:1}}).receipt.total,4);
 assert.equal(world.set(0,240,0,BLOCK.STONE),true);
 const a=scene.step({tick:1,desired:{gate:1}});assert.equal(a.receipt.total,0);assert.equal(a.motions[0].position,0);
});
