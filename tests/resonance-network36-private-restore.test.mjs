import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
import {createStarterCircuit} from '../src/resonance/network36/starter-circuit.mjs';
import {encodeCircuitSnapshot} from '../src/resonance/network36/private-circuit-snapshot.mjs';
const y=240;
function fixture(seed=179){const world=new VoxelWorld(seed);world.set(-1,y,0,BLOCK.CRYSTAL);
 const spec={world,isResident:()=>true,generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:2}],lamps:[],machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],channels:[{id:'wire',x:0,y,z:0}],stores:[{id:'bank',anchor:[0,y,1],capacity:8,charge:0,inputRate:2,outputRate:3}]};return {world,spec};}
test('private scene restores bank and physical pose without stale grants or schema1 mutation',()=>{
 const {world,spec}=fixture(),a=createPhysicalCircuitScene(spec);
 a.step({tick:0,desired:{gate:1}});const b=a.step({tick:1});assert.equal(b.motions[0].position,.5);assert.equal(b.stores[0].charge,4);
 const raw=a.snapshot(),before=JSON.stringify(world.save()),restored=createPhysicalCircuitScene({...spec,snapshot:raw,minNextTick:2});
 assert.equal(restored.mechanismGeometry()[0].position,.5);assert.equal(restored.status(),null);
 assert.throws(()=>restored.step({tick:1}));const c=restored.step({tick:2});assert.equal(c.motions[0].position,.5);assert.equal(c.stores[0].charge,6);
 assert.equal(restored.step({tick:3}).motions[0].position,1);assert.equal(JSON.stringify(world.save()),before);
 world.set(-1,y,0,BLOCK.AIR);const outage=createPhysicalCircuitScene({...spec,snapshot:raw,minNextTick:2});
 assert.equal(outage.step({tick:2}).motions[0].position,.5);
});
test('foreign layout, seed, stale revision, corrupted payload and invalid numeric balances reject',()=>{
 const {world,spec}=fixture(),s=createPhysicalCircuitScene(spec);s.step({tick:0});const raw=s.snapshot();
 assert.throws(()=>createPhysicalCircuitScene({...spec,snapshot:raw,minNextTick:2}));
 assert.throws(()=>createPhysicalCircuitScene({...fixture(180).spec,snapshot:raw}));
 assert.throws(()=>createPhysicalCircuitScene({...spec,channels:[],snapshot:raw}));
 const envelope=JSON.parse(raw);envelope.payload+=' ';assert.throws(()=>createPhysicalCircuitScene({...spec,snapshot:JSON.stringify(envelope)}));
 const bad=JSON.parse(JSON.parse(raw).payload);bad.stores[0].charge=99;assert.throws(()=>createPhysicalCircuitScene({...spec,snapshot:encodeCircuitSnapshot(bad)}));
 world.set(1,y+1,0,BLOCK.STONE);assert.throws(()=>createPhysicalCircuitScene({...spec,snapshot:raw}));
});
test('private resource bins restore consumed drops and exact remaining recipe balance',()=>{
 const config={seed:179,generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:1}],lamps:[],resourceLines:[{id:'line',collector:{id:'collector',anchor:[1,y,0]},processor:{id:'processor',anchor:[0,y,1]},inputCapacity:4,outputCapacity:2,recipe:{inputKind:'ore',outputKind:'bar',inputUnits:2,outputUnits:1,energyPerBatch:2},drops:[{id:'drop',kind:'ore',quantity:4,powerCost:2,owner:'fixture',source:'opt-in-drop',protected:false}]}]};
 const run=(c,tick)=>c.step({tick,channels:[{id:'wire',x:0,y,z:0,loaded:true}],observations:{crystal:{crystalPresent:true}},resourceClearance:{line:{collector:true,processor:true}}});
 const a=createStarterCircuit(config);run(a,0);assert.equal(run(a,1).resources[0].outputUnits,1);
 const raw=a.snapshot(),b=createStarterCircuit({...config,snapshot:raw,minNextTick:2});
 const c=run(b,2);assert.equal(c.resources[0].outputUnits,2);assert.equal(c.resources[0].remainingDrops,0);assert.equal(c.resources[0].collected.length,0);assert.equal(run(b,3).receipt.total,0);
 const bad=JSON.parse(JSON.parse(raw).payload);bad.resources[0].outputUnits=2;assert.throws(()=>createStarterCircuit({...config,snapshot:encodeCircuitSnapshot(bad)}));
});
test('restart and missing timer observations cannot synthesize a fresh press edge',()=>{
 const config={seed:179,generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:1}],lamps:[{id:'lamp',anchor:[1,y,0]}],poweredControls:[{id:'timer',kind:'timed',targetId:'lamp',anchor:[0,y,1],durationTicks:3}]};
 const step=(c,tick,pressed)=>c.step({tick,channels:[{id:'wire',x:0,y,z:0,loaded:true}],observations:{crystal:{crystalPresent:true}},poweredInputs:pressed===null?{}:{timer:{tick,pressed}}});
 const a=createStarterCircuit(config);assert.equal(step(a,0,true).states[0].mode,'running');
 step(a,1,null);assert.equal(step(a,2,true).poweredControls[0].state.edge,false);
 const b=createStarterCircuit({...config,snapshot:a.snapshot(),minNextTick:3});
 assert.equal(step(b,3,true).states[0].mode,'off');step(b,4,false);assert.equal(step(b,5,true).states[0].mode,'running');
});
