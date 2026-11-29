import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {physicalBodyRegions,runtimeSectionForY,PHYSICAL_MIN_Y} from '../src/world-height.mjs';
import {stepPlayer,MOVEMENT_MAX_FEET} from '../src/physics.mjs';
import {createG2FlightState,armG2Flight,planG2FlightStep} from '../src/creative-integration/g2-flight.mjs';
import {inspectG2Landing,commitG2Landing} from '../src/creative-integration/g2-landing.mjs';
const actor=(o={})=>({x:.62,z:.5,feet:100,yaw:Math.PI/2,pitch:0,vX:4.25,vY:0,vZ:0,onGround:true,coyote:.09,jumpBuffer:0,...o});
function room(){
 const w=new VoxelWorld(179);
 for(let x=-1;x<=3;x++)for(let z=-1;z<=1;z++)assert.equal(w.set(x,99,z,BLOCK.STONE),true);
 return w;
}
function wall(w){for(const y of [100,101])assert.equal(w.set(1,y,0,BLOCK.STONE),true);}
test('actual world recovery returns to the preceding clear frame after a terrain edit',()=>{
 const w=room(),p=actor();
 stepPlayer(w,p,{forward:1},.05);assert.ok(p.x>.72);wall(w);
 assert.equal(collides(w,p.x,p.feet,p.z),true);
 const before=JSON.stringify(w.save()),e=stepPlayer(w,p,{jump:true},1/90);
 assert.equal(e.hitWall,true);assert.equal(e.jumped,false);assert.equal(p.x,.62);assert.equal(p.feet,100);
 assert.equal(p.vX,0);assert.equal(p.vY,0);assert.equal(collides(w,p.x,p.feet,p.z),false);assert.equal(JSON.stringify(w.save()),before);
});
test('actual world recovery refuses unobserved or cross-world embedded poses',()=>{
 const w=room(),p=actor();stepPlayer(w,p,{forward:1},.05);const x=p.x;
 const other=room();wall(other);stepPlayer(other,p,{jump:true},1/90);
 assert.equal(p.x,x);assert.equal(p.vY,0);assert.equal(p.onGround,false);
 const q=actor({x:1.5});stepPlayer(other,q,{forward:1},.05);assert.equal(q.x,1.5);assert.equal(q.vX,0);
});
test('actual world recovery refuses a stale external pose and newly obstructed prior pose',()=>{
 const w=room(),p=actor();stepPlayer(w,p,{forward:1},.05);wall(w);p.x=1.5;
 stepPlayer(w,p,{},1/90);assert.equal(p.x,1.5);
 const b=room(),q=actor();stepPlayer(b,q,{forward:1},.05);const x=q.x;
 wall(b);assert.equal(b.set(0,100,0,BLOCK.STONE),true);
 stepPlayer(b,q,{},1/90);assert.equal(q.x,x);assert.equal(q.vX,0);
});
test('original G2 landing commit hands actual dry and wet terrain back to original movement',()=>{
 for(const wet of [false,true]){
  const w=new Pack2LiveWorld(room()),at={x:.5,y:100,z:.5};
  if(wet)for(const y of [100,101])assert.equal(w.set(0,y,0,76),true);
  const clear=p=>!collides(w,p.x,p.y,p.z);
  const resident=new Set(physicalBodyRegions({x:.5,feet:100,z:.5}).map(r=>r.key));
  const ready=p=>{const rows=physicalBodyRegions({x:p.x,feet:p.y,z:p.z});return !!rows&&rows.every(r=>resident.has(r.key));};
  const host={worldToken:'physics-test',isRegionReady:ready,isBodyClear:clear,
   hasGroundSupport:p=>clear(p)&&collides(w,p.x,p.y-.065,p.z),
   isSafeDescent:(from,to)=>{for(let i=0;i<=8;i++){const q={x:from.x,y:from.y+(to.y-from.y)*i/8,z:from.z};if(!ready(q)||!clear(q))return false;}return true;},
   findGroundCandidates:()=>[at],sectionForY:runtimeSectionForY};
  let state=armG2Flight(createG2FlightState({position:at,heightBounds:{minFeet:PHYSICAL_MIN_Y,maxFeet:MOVEMENT_MAX_FEET},worldToken:host.worldToken}),{...host,enabled:true});
  state=planG2FlightStep(state,{vertical:1,dt:.05},host).state;assert.ok(state.position.y>100);
  const assessment=inspectG2Landing(state,host);
  assert.equal(commitG2Landing(state,assessment,{...host,isRegionReady:()=>false}).landed,false);
  const landing=commitG2Landing(state,assessment,host);assert.equal(landing.landed,true);
  const p=actor({x:landing.restorePlayer.position.x,feet:landing.restorePlayer.position.y,z:landing.restorePlayer.position.z,vX:0,vY:0,vZ:0,onGround:true,coyote:0,jumpBuffer:0});
  const e=stepPlayer(w,p,{jump:true},1/90);
  assert.equal(e.jumped,!wet);assert.ok(p.vY>0);assert.equal(collides(w,p.x,p.feet,p.z),false);
 }
});
