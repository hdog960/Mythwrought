import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {surveyEntrance} from '../src/forgotten-depths/reservation.mjs';
import {physicalRoute} from '../src/forgotten-depths/traversal.mjs';
import {VoxelWorld,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';

function* candidates(){for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(c)yield c;}}

test('actual room aperture survey observes the full supported natural strip without granting a reservation',()=>{
 let count=0,reads=0,blocked=0;
 for(const c of candidates()){
  const g=buildGraph(c),b=buildDungeonGeometry(c,g),w=new VoxelWorld(c.seed),before=JSON.stringify(w.save()),s=b.entrySocket;
  const reader={seed:w.seed,generationProfile:{generator:"legacy-fixture"},edits:w.edits,naturalAndLandmarkBlock:w.naturalAndLandmarkBlock.bind(w)},opts={profile:"legacy-fixture",revision:()=>"r1",newWorldEligible:true};
  const a=surveyEntrance(c,b,reader,opts);
  assert.equal(a.status,"hold");assert.equal(a.reason,"local-approach-obstructed");assert.equal(a.localApproachClear,false);assert.equal(a.blocked,72);assert.equal(a.reads,105);
  const [x,y,z]=s.cell,fixture={...reader,naturalAndLandmarkBlock:(xx,yy,zz)=>xx<x&&xx>=c.bounds.minX-3&&yy>=y&&yy<=y+2&&Math.abs(zz-z)<=1?0:reader.naturalAndLandmarkBlock(xx,yy,zz)};
  const open=surveyEntrance(c,b,fixture,opts);assert.equal(open.status,"hold");assert.equal(open.localApproachClear,true);
  assert.equal(surveyEntrance(c,b,fixture,{...opts,newWorldEligible:false}).reason,"historical-or-unknown-world");
  let revision=0;assert.equal(surveyEntrance(c,b,fixture,{...opts,revision:()=>String(++revision)}).reason,"stale-source");
  assert.equal(surveyEntrance(c,b,{...fixture,edits:new Map([[s.cell.join(","),0]])},opts).status,"reject");
  assert.equal(surveyEntrance(c,b,{...fixture,naturalAndLandmarkBlock:(xx,yy,zz)=>xx===x-1&&yy===y+2&&zz===z+1?8:fixture.naturalAndLandmarkBlock(xx,yy,zz)},opts).localApproachClear,false);
  assert.equal(JSON.stringify(w.save()),before);count++;reads+=a.reads;blocked+=a.blocked;
 }
 assert.deepEqual({count,reads,blocked},{count:83,reads:8715,blocked:5976});
});

test('continuous original-controller entrance to boss and return respects admitted stairs and furnished detours',()=>{
 const seen=new Set();let trips=0,legs=0,stairs=0,corridors=0,detours=0;
 for(const c of candidates()){
  if(seen.has(c.floors))continue;seen.add(c.floors);
  const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),open=f.gates.filter(g=>g.kind==="stair-hatch").map(g=>g.id),v=f.view(open),world={get:(...a)=>v.materialAt(...a)??8},rooms=new Map(b.rooms.map(q=>[q.id,q])),q=rooms.get(g.entrance);
  const p={x:q.x+.5,z:q.z+.5,feet:q.y+1,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};
  assert.equal(physicalRoute(g,b,f,g.entrance,g.boss,[]),null);
  function step(s,f){stepPlayer(world,p,{strafe:s,forward:f,jump:false},1/60);assert.equal(collides(world,p.x,p.feet,p.z),false);}
  function move(axis,target){for(let i=0;i<550&&Math.abs(p[axis]-target)>.06;i++){let d=Math.max(-1,Math.min(1,(target-p[axis])*3));step(axis==="x"?d:0,axis==="z"?d:0);}for(let i=0;i<8;i++)step(0,0);assert.ok(Math.abs(p[axis]-target)<=.12);}
  for(const [from,to] of [[g.entrance,g.boss],[g.boss,g.entrance]]){
   const route=physicalRoute(g,b,f,from,to,open);assert.ok(route);
   for(const l of route.legs){for(const [axis,target] of l.points)move(axis,target);assert.ok(Math.abs(p.feet-l.feet)<=.09&&p.onGround);legs++;if(l.kind==="stair")stairs++;else{corridors++;if(l.points.length>1)detours++;}}
  }
  trips++;
 }
 assert.deepEqual({trips,legs,stairs,corridors,detours},{trips:5,legs:214,stairs:40,corridors:174,detours:9});
});
