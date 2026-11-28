import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
import {circuitStatusLabels} from '../src/resonance/devices48/circuit-status-dom.mjs';
const y=240,section=runtimeSectionForY(y);
function fixture(){const world=new VoxelWorld(179);world.set(-1,y,0,BLOCK.CRYSTAL);let resident=true;
 const scene=createPhysicalCircuitScene({world,isResident:(x,Y,z)=>resident||x!==1,generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:1}],lamps:[{id:'lamp',anchor:[0,y,1]}],machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],channels:[{id:'wire',x:0,y,z:0}],stores:[{id:'bank',anchor:[0,y,-1],capacity:8,charge:0,inputRate:2,outputRate:2}]});return {scene,world,setResident:v=>resident=v};}
test('360 real scene ticks conserve energy across recurring loss, unload, restoration and reversals',()=>{
 const {scene,world,setResident}=fixture();let prior=0,previousPosition=0,production=0,used=0,unused=0;
 for(let tick=0;tick<360;tick++){
   const powered=tick%12<8,resident=tick%17!==8;
   world.set(-1,y,0,powered?BLOCK.CRYSTAL:BLOCK.AIR);setResident(resident);
   const a=scene.step({tick,desired:{gate:Math.floor(tick/6)%2}});
   const m=a.metrics,work=a.motionEnergy[0];
   assert.equal(m.produced+m.discharged,m.used+m.charged+m.unused);
   assert.equal(m.stored,prior+m.charged-m.discharged);prior=m.stored;
   assert.equal(work.actuating+work.reserved,work.delivered);
   assert.ok(work.displacement<=.5);assert.ok(a.motions[0].position>=0&&a.motions[0].position<=2);
   if(!resident||work.delivered===0)assert.equal(a.motions[0].position,previousPosition);
   previousPosition=a.motions[0].position;production+=m.produced;used+=m.used;unused+=m.unused;
 }
 assert.equal(production,used+unused+prior);
});
test('one cached geometry per frame, indexed empty sections perform no cell visits, returned mesh isolated',()=>{
 const {scene,world}=fixture();scene.step({tick:0});
 const first=scene.meshSection(0,0,section),before=scene.diagnostics();assert.ok(first.length>0);
 for(let n=0;n<25;n++)scene.meshSection(100+n,100,section);
 assert.equal(scene.diagnostics().meshCellVisits,before.meshCellVisits);
 first.fill(0);const second=scene.meshSection(0,0,section);assert.ok(second.some(x=>x!==0));
 assert.equal(scene.diagnostics().geometryBuilds,before.geometryBuilds);
 world.set(0,y,1,BLOCK.STONE);assert.ok(scene.meshSection(0,0,section).length<second.length);
 scene.step({tick:1});scene.meshSection(0,0,section);assert.equal(scene.diagnostics().geometryBuilds,before.geometryBuilds+1);
});
test('actual circuit outputs are immutable, stale tick fails without state loss, actual status labels agree',()=>{
 const {scene}=fixture(),a=scene.step({tick:0,desired:{gate:1}});
 assert.ok(Object.isFrozen(a.topology.networks[0].channels));assert.ok(Object.isFrozen(a.stores));
 assert.throws(()=>a.topology.networks[0].channels.push('fake'));assert.throws(()=>scene.step({tick:0}));
 const b=scene.step({tick:1,desired:{gate:1}});assert.equal(b.motions[0].position,.5);
 assert.equal(b.motionEnergy[0].actuating,3);assert.equal(a.motionEnergy[0].reserved,3);
 assert.deepEqual(circuitStatusLabels(scene.status()).labels,['IN 4','OUT 4','BANK 0','NEED 0']);
 assert.equal(circuitStatusLabels({...scene.status(),missing:1}).state,'POWER LOW');
});
