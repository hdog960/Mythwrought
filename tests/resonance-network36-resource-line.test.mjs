import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarterCircuit} from '../src/resonance/network36/starter-circuit.mjs';
const channel=[{id:'ch',x:0,y:0,z:0,loaded:true}];
const config=()=>({id:'line',collector:{id:'collector',anchor:[1,0,0]},processor:{id:'processor',anchor:[0,1,0]},inputCapacity:4,outputCapacity:2,
 recipe:{inputKind:'fixture-ore',outputKind:'fixture-bar',inputUnits:2,outputUnits:1,energyPerBatch:2},
 drops:[{id:'a',kind:'fixture-ore',quantity:4,powerCost:2,owner:'fixture',source:'opt-in-drop',protected:false},{id:'b',kind:'fixture-ore',quantity:1,powerCost:1,owner:'fixture',source:'opt-in-drop',protected:true}]});
const circuit=(line=config())=>createStarterCircuit({seed:1,generators:[{id:'crystal',model:'crystal',anchor:[-1,0,0]}],lamps:[],resourceLines:[line]});
test('powered collector transfers finite drops into processor bin, two batches then idle; protected drop untouched',()=>{
 const c=circuit();const step=tick=>c.step({tick,channels:channel,observations:{crystal:{crystalPresent:true}},resourceClearance:{line:{collector:true,processor:true}}});
 const a=step(0);assert.equal(a.receipt.total,2);assert.deepEqual(a.resources[0].collected,['a']);assert.equal(a.resources[0].inputUnits,4);assert.equal(a.resources[0].outputUnits,0);
 const b=step(1);assert.equal(b.receipt.total,2);assert.equal(b.resources[0].inputUnits,2);assert.equal(b.resources[0].outputUnits,1);
 const d=step(2);assert.equal(d.resources[0].inputUnits,0);assert.equal(d.resources[0].outputUnits,2);
 const e=step(3);assert.equal(e.receipt.total,0);assert.equal(e.resources[0].remainingDrops,1);assert.equal(e.resources[0].outputUnits,2);
});
test('shortage and blocked clearance never change fixture resources; malformed tick rolls back',()=>{
 const c=circuit();const step=(tick,on,clear)=>c.step({tick,channels:channel,observations:on?{crystal:{crystalPresent:true}}:{},resourceClearance:{line:{collector:clear,processor:clear}}});
 assert.equal(step(0,false,true).resources[0].remainingDrops,2);
 assert.equal(step(1,true,false).receipt.total,0);
 assert.throws(()=>c.step({tick:2,resourceClearance:{line:{collector:true,processor:1}}}));
 assert.equal(step(2,true,true).resources[0].inputUnits,4);
 assert.equal(step(3,false,true).resources[0].inputUnits,4);
 assert.throws(()=>step(3,true,true));
 assert.equal(step(4,true,true).resources[0].outputUnits,1);
});
test('full output bin suspends processor demand without consuming remaining input',()=>{
 const l=config();l.outputCapacity=1;const c=circuit(l);const step=tick=>c.step({tick,channels:channel,observations:{crystal:{crystalPresent:true}},resourceClearance:{line:{collector:true,processor:true}}});
 step(0);step(1);const a=step(2);assert.equal(a.receipt.total,0);assert.equal(a.resources[0].inputUnits,2);assert.equal(a.resources[0].outputUnits,1);
});
test('collector cannot claim duplicate or nonfixture drops',()=>{
 const l=config();l.drops[0].owner='player';assert.throws(()=>circuit(l));
 const b=config();b.drops[1].id='a';assert.throws(()=>circuit(b));
});
