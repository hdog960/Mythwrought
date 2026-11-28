import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {describeGenerator} from '../src/resonance/generation24/index.mjs';
import {ENVIRONMENT_BRIDGE} from '../src/resonance/generation24/environment-bridge.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
const y=240,seed=179;
function fixture(){
 const world=new VoxelWorld(seed);let loaded=true;
 const generator={id:'wheel',model:'waterwheel',anchor:[-1,y,0],level:1};
 const d=describeGenerator({...generator,seed});
 const spec={world,isResident:(x,Y,z)=>loaded||x!==1,generators:[generator],lamps:[{id:'lamp',anchor:[5,y,0]}],channels:[{id:'wire',x:0,y,z:0}],transmitters:[{id:'tx',anchor:[1,y,0],radius:4}],stores:[{id:'bank',anchor:[0,y,1],capacity:12,charge:0,inputRate:6,outputRate:2}]};
 return {world,spec,setLoaded:v=>loaded=v,env:(tick,flow)=>({wheel:{authority:ENVIRONMENT_BRIDGE,verified:true,observedTick:tick,instanceKey:d.instanceKey,values:{waterPresent:true,flow}}})};
}
test('physical upgraded waterwheel fixture feeds wireless edge and storage; unload/rejoin preserves charge',()=>{
 const f=fixture(),scene=createPhysicalCircuitScene(f.spec);
 const a=scene.step({tick:0,environment:f.env(0,1)});assert.equal(a.metrics.produced,6);assert.equal(a.states[0].mode,'running');assert.equal(a.stores[0].charge,5);
 assert.equal(a.topology.endpoints.find(e=>e.id==='lamp').medium,'wireless');
 assert.equal(scene.inspect([1.5,y+.8,-2],[0,0,1]).id,'tx');
 f.setLoaded(false);const b=scene.step({tick:1,environment:f.env(1,1)});assert.equal(b.receipt.total,0);assert.equal(b.stores[0].charge,11);
 f.setLoaded(true);const c=scene.step({tick:2,environment:f.env(2,.2)});assert.equal(c.receipt.total,1);assert.equal(c.stores[0].charge,10);assert.equal(c.metrics.discharged,1);
 assert.deepEqual(scene.status(),c.metrics);
});
test('physical transmitter obstruction and exact radius boundary gate wireless; no invented mechanical output',()=>{
 const f=fixture(),scene=createPhysicalCircuitScene(f.spec);
 assert.equal(scene.step({tick:0}).metrics.produced,0);
 assert.equal(scene.step({tick:1,environment:f.env(1,1)}).receipt.total,1);
 f.world.set(1,y,0,BLOCK.STONE);assert.equal(scene.step({tick:2,environment:f.env(2,1)}).receipt.total,0);
 f.world.set(1,y,0,BLOCK.AIR);assert.equal(scene.step({tick:3,environment:f.env(3,1)}).receipt.total,1);
 const other=createPhysicalCircuitScene({...f.spec,lamps:[{id:'lamp',anchor:[6,y,0]}]});assert.equal(other.step({tick:0,environment:f.env(0,1)}).receipt.total,0);
});
test('whole scene accounting includes disconnected generation, deficits and exact energy conservation',()=>{
 const f=fixture(),scene=createPhysicalCircuitScene({...f.spec,channels:[]});
 const a=scene.step({tick:0,environment:f.env(0,1)});
 assert.deepEqual(a.metrics,{produced:6,connectedProduction:0,used:0,stored:0,missing:1,discharged:0,charged:0,unused:6});
 assert.equal(a.metrics.produced+a.metrics.discharged,a.metrics.used+a.metrics.charged+a.metrics.unused);
 assert.throws(()=>scene.step({tick:1,environment:f.env(0,1)}));
 assert.equal(scene.step({tick:1,environment:f.env(1,.2)}).metrics.produced,0);
});
