import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry,CELLS} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon,verifyGatePlanes} from '../src/forgotten-depths/interior.mjs';
import {VoxelWorld,collides,BLOCK} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
function samples(){const seen=new Map();for(let seed=-4;seed<=4;seed++)for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const c=candidateForRegion(seed,x,z);if(c&&!seen.has(c.floors))seen.set(c.floors,c);}return [...seen.values()];}
function walkStair(world,stair,stepPlayer,collides,reverse){
 const {x,y,z}=stair,from=reverse?x+6.5:x-7.5,to=reverse?x-7.5:x+6.5,start=reverse?y+13:y+1,target=reverse?y+1:y+13;
 const p={x:from,z:z+.5,feet:start,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};let frames=0,steps=0;
 if(collides(world,p.x,p.feet,p.z))throw Error("invalid stair start");
 for(;frames<600;frames++){
  const sign=Math.sign(to-from),remain=(to-p.x)*sign;
  if(remain<=.08)break;
  const out=stepPlayer(world,p,{strafe:sign,forward:0,jump:false},1/60);
  if(out.stepped)steps++;if(collides(world,p.x,p.feet,p.z))throw Error("controller clipping");
 }
 for(let i=0;i<30;i++)stepPlayer(world,p,{strafe:0,forward:0,jump:false},1/60);
 return {passed:Math.abs(p.x-to)<.4&&Math.abs(p.feet-target)<.08&&p.onGround,frames,steps,feet:p.feet,target};
}
test('physical gate sockets close complete stair-floor planes, open without denying building',()=>{for(const c of samples()){const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);assert.ok(verifyGatePlanes(b,f).checked>0);assert.throws(()=>f.view(['unknown']));const v=f.view(f.gates.map(g=>g.id));const p=b.rooms[0];assert.equal(v.edit(p.x,p.y+1,p.z,'place'),'delegate');assert.equal(v.edit(p.x,p.y,p.z,'mine'),'deny');}});
test('original controller traverses actual generated stairs both ways through detached VoxelWorld reads',()=>{for(const c of samples()){const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),v=f.view(f.gates.map(g=>g.id)),w=new VoxelWorld(c.seed),before=JSON.stringify(w.save());const reader={get(x,y,z){const q=v.cell(x,y,z);return q===CELLS.outside?w.get(x,y,z):q===CELLS.air?BLOCK.AIR:BLOCK.STONE;}};for(const s of b.stairs)for(const rev of [false,true]){const t=walkStair(reader,s,stepPlayer,collides,rev);assert.equal(t.passed,true,JSON.stringify({id:c.id,stair:s.id,rev,...t}));}assert.equal(JSON.stringify(w.save()),before);}});
test('ordinary interior architectural features are editable, shell is protected',()=>{let features=0;for(const c of samples()){const b=buildDungeonGeometry(c,buildGraph(c)),v=furnishDungeon(b).view();for(const q of b.rooms){for(let dy=1;dy<=7;dy++)for(const dx of [-7,-6,-5,5,6,7])for(const dz of [-6,-5,5,6]){const p=[q.x+dx,q.y+dy,q.z+dz];if(v.classify(...p)==='ordinary-interior'){features++;assert.equal(v.cell(...p),CELLS.masonry);assert.equal(v.edit(...p,'mine'),'delegate');}}}}assert.ok(features>0);});
