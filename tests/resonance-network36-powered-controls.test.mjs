import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarterCircuit} from '../src/resonance/network36/starter-circuit.mjs';
const p=(id,x,y=0,z=0)=>({id,x,y,z,loaded:true});
const ch=[p('ch',0)];
const sensor={id:'sensor',kind:'proximity',targetId:'lamp',anchor:[0,1,0],enterRadius:2,exitRadius:3,stableTicks:2};
const timer={id:'timer',kind:'timed',targetId:'lamp',anchor:[0,0,1],durationTicks:3};
const circuit=(poweredControls,extra={})=>createStarterCircuit({seed:1,generators:[{id:'c',model:'crystal',anchor:[-1,0,0]}],lamps:[{id:'lamp',anchor:[1,0,0]}],poweredControls,...extra});
const run=(c,tick,inputs,power=true,channels=ch)=>c.step({tick,channels,observations:power?{c:{crystalPresent:true}}:{},poweredInputs:inputs});
const near=tick=>({sensor:{tick,distance:1}});
test('powered proximity uses paid sensing, debounce, hysteresis, and immediate shortage stop',()=>{
 const c=circuit([sensor]);
 const a=run(c,0,near(0));assert.equal(a.receipt.total,1);assert.equal(a.states[0].mode,'off');
 const b=run(c,1,near(1));assert.equal(b.receipt.total,2);assert.equal(b.states[0].mode,'running');
 assert.equal(run(c,2,{sensor:{tick:2,distance:2.5}}).states[0].mode,'running');
 assert.equal(run(c,3,near(3),false).receipt.total,0);
 assert.equal(run(c,4,near(4)).states[0].mode,'off');
 assert.equal(run(c,5,near(5)).states[0].mode,'running');
 assert.equal(run(c,6,{}).states[0].mode,'off');
});
test('timed press edge expires during outage without retriggering on held input',()=>{
 const c=circuit([timer]);const input=tick=>({timer:{tick,pressed:true}});
 assert.equal(run(c,0,input(0)).receipt.total,2);
 assert.equal(run(c,1,input(1),false).receipt.total,0);
 assert.equal(run(c,2,input(2),false).receipt.total,0);
 assert.equal(run(c,3,input(3)).receipt.total,1);
 assert.equal(run(c,4,{timer:{tick:4,pressed:false}}).receipt.total,1);
 assert.equal(run(c,5,input(5)).receipt.total,2);
});
test('sensor and timer interlock pays each once; no fabricated target grant on exact budget',()=>{
 const c=circuit([sensor,timer]);const both=tick=>({...near(tick),timer:{tick,pressed:true}});
 assert.equal(run(c,0,both(0)).receipt.total,2);
 assert.equal(run(c,1,both(1)).receipt.total,3);
 assert.equal(run(c,2,both(2)).states[0].mode,'running');
 assert.equal(run(c,3,both(3)).states[0].mode,'off');
 const scarce=circuit([sensor,timer],{generators:[{id:'c',model:'hand',anchor:[-1,0,0]}]});
 const a=scarce.step({tick:0,channels:ch,observations:{c:{operator:true}},poweredInputs:both(0)});
 assert.equal(a.receipt.total,1);assert.equal(a.states[0].mode,'off');
 assert.equal(a.poweredControls.reduce((n,p)=>n+p.delivered,0),1);
});
test('powered controls cannot bridge separate networks; stale observations rollback storage and clock',()=>{
 const c=circuit([sensor],{lamps:[{id:'lamp',anchor:[3,0,0]}],stores:[{id:'bat',anchor:[0,-1,0],capacity:8,charge:0,inputRate:3,outputRate:1}]});
 const split=[...ch,p('remote',2)];
 assert.throws(()=>run(c,0,{sensor:{tick:1,distance:1}},true,split));
 const a=run(c,0,near(0),true,split);assert.equal(a.stores[0].charge,2);
 const b=run(c,1,near(1),true,split);assert.equal(b.states[0].mode,'off');assert.equal(b.receipt.total,1);
 const d=run(c,2,near(2),true,[...split,p('join',1)]);assert.equal(d.states[0].mode,'running');assert.equal(d.receipt.total,2);
});
