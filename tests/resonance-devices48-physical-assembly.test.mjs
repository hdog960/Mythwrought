import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
const y=240,part=(id,offset)=>({id,offset,playerPlaced:false,assetApproved:true});
const parts=()=>[part('base',[0,0,0]),part('side',[0,0,1]),part('top',[0,1,0])];
function fixture(overrides={}){
 const world=new VoxelWorld(179);world.set(-1,y,0,BLOCK.CRYSTAL);
 let resident=true;const assembly={id:'assembly',kind:'assembly',anchor:[1,y,0],axis:1,travel:2,speed:.5,parts:parts(),...overrides};
 return {world,spec:{world,isResident:(x,Y,z)=>resident||!(x===1&&Y===y+2),generators:[{id:'crystal',model:'crystal',anchor:[-1,y,0],level:2}],lamps:[],machines:[assembly],channels:[{id:'wire',x:0,y,z:0}]},setResident:v=>resident=v};
}
test('three-part custom assembly uses size-priced real grants and synchronized physical pose',()=>{
 const f=fixture(),before=JSON.stringify(f.world.save()),s=createPhysicalCircuitScene(f.spec);
 const a=s.step({tick:0,desired:{assembly:1}});assert.equal(a.receipt.total,5);assert.equal(a.motions[0].position,0);
 const b=s.step({tick:1,desired:{assembly:1}});assert.equal(b.motions[0].position,.5);
 const geo=s.mechanismGeometry()[0];assert.equal(geo.boxes.length,3);assert.equal(geo.position,.5);assert.ok(Object.isFrozen(geo.boxes[0]));
 assert.equal(s.machineBodyFits([1.2,y+.1,.2,1.8,y+.3,.8]),true);
 assert.equal(s.machineBodyFits([1.2,y+.6,.2,1.8,y+.8,.8]),false);
 assert.equal(s.inspect([1.5,y+.75,-2],[0,0,1]).id,'assembly');
 assert.ok(s.meshSection(0,0,runtimeSectionForY(y)).length>0);
 assert.equal(JSON.stringify(f.world.save()),before);
});
test('assembly freezes on terrain, actor, residency or power interruption and safely resumes',()=>{
 const f=fixture(),s=createPhysicalCircuitScene(f.spec),step=(tick,body=null,desired=1)=>s.step({tick,desired:{assembly:desired},actorBody:body});
 step(0);assert.equal(step(1).motions[0].position,.5);
 f.world.set(1,y+2,0,BLOCK.STONE);assert.equal(step(2).motions[0].position,.5);
 f.world.set(1,y+2,0,BLOCK.AIR);const actor=[1.1,y+2,.1,1.9,y+3,.9],copy=[...actor];
 assert.equal(step(3,actor).motions[0].position,.5);assert.deepEqual(actor,copy);
 f.setResident(false);assert.equal(step(4).motions[0].position,.5);
 f.setResident(true);assert.equal(step(5).motions[0].position,1);
 f.world.set(-1,y,0,BLOCK.AIR);assert.equal(step(6).receipt.total,0);assert.equal(s.mechanismGeometry()[0].position,1);
 f.world.set(-1,y,0,BLOCK.CRYSTAL);assert.equal(step(7).motions[0].position,1);assert.equal(step(8,null,0).motions[0].position,.5);
});
test('custom parts must be connected unique approved fixture parts; sweep and ceiling validated',()=>{
 for(const bad of [[part('a',[0,0,0]),part('b',[0,0,0])],[part('a',[0,0,0]),part('b',[2,0,0])],[{...part('a',[0,0,0]),playerPlaced:true}],[part('a',[1,0,0])]])assert.throws(()=>createPhysicalCircuitScene(fixture({parts:bad}).spec));
 const f=fixture();f.world.set(1,y+3,0,BLOCK.STONE);assert.throws(()=>createPhysicalCircuitScene(f.spec));
 assert.throws(()=>createPhysicalCircuitScene(fixture({anchor:[1,255,0]}).spec));
 assert.throws(()=>createPhysicalCircuitScene(fixture({travel:5}).spec));
});
test('larger connected assembly cannot move on undersupplied energy',()=>{
 const f=fixture({parts:[...parts(),part('extra',[0,1,1])]});const s=createPhysicalCircuitScene(f.spec);
 for(let tick=0;tick<4;tick++){const a=s.step({tick,desired:{assembly:1}});assert.equal(a.states[0].requested,6);assert.equal(a.receipt.total,0);assert.equal(a.motions[0].position,0);}
});
