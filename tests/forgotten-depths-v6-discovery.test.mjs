import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {compileKeyProgression} from '../src/forgotten-depths/key-progression.mjs';
import {physicalRoute} from '../src/forgotten-depths/traversal.mjs';
import {compileDiscovery} from '../src/forgotten-depths/discovery.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {collides} from '../src/voxel.mjs';
function exercise(c,report){
 const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v21"}),kp=compileKeyProgression(g,b,f,bind),disc=compileDiscovery(g,b,f,bind),rooms=new Map(b.rooms.map(q=>[q.id,q])),q=rooms.get(g.entrance),p={x:q.x+.5,z:q.z+.5,feet:q.y+1,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};
 const ck=(v,msg)=>{if(!v)throw Error(msg)},receipts=new Map(),rev=()=>"r1",verify=()=>true;
 let s={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]]))},v=f.view(),read=(...a)=>v.materialAt(...a)??8,world={get:read},here=q.id;
 const body=()=>[p.x,p.feet,p.z],receipt=(req,extra={})=>({...req,receiptId:"fixture:"+req.kind+":"+req.keyId,status:"committed",...extra});
 function discover(roomId,fromRoom,edgeId){const e={...bind.identity,roomId,fromRoom,edgeId,kind:fromRoom===null?"cave-entry":"room-entry",body:body(),revision:"r1"};const known=s.discovered.includes(roomId);const a=disc.transition(s,e,read,rev,verify);ck(a.discovered===!known,"discovery "+a.reason);s=a.state;if(!known)report.discoveries++;}
 discover(q.id,null,null);
 function step(a,b){stepPlayer(world,p,{strafe:a,forward:b,jump:false},1/60);report.frames++;ck(!collides(world,p.x,p.feet,p.z),"clip")}
 function move(axis,target){for(let i=0;i<550&&Math.abs(p[axis]-target)>.06;i++){let d=Math.max(-1,Math.min(1,(target-p[axis])*3));step(axis==="x"?d:0,axis==="z"?d:0)}for(let i=0;i<8;i++)step(0,0);ck(Math.abs(p[axis]-target)<=.12,"blocked "+axis)}
 function travel(to){const route=physicalRoute(g,b,f,here,to,s.openDoors);ck(route,"missing route");for(const l of route.legs){for(const [axis,target] of l.points)move(axis,target);ck(Math.abs(p.feet-l.feet)<=.09&&p.onGround,"feet");discover(l.to,l.from,l.id);report.legs++;}here=to;}
 for(const row of kp.rows){
  ck(!physicalRoute(g,b,f,here,b.stairs.find(x=>x.id===row.gateId).lower,s.openDoors),"closed gate bypass");report.closed++;
  travel(row.roomId);const ev={kind:"key",keyId:row.keyId,scope:kp.scope,revision:"r1",body:body()};
  const k=kp.proposal(s,ev,read,rev,verify).request;ck(k,"key");const kr=receipt(k);
  travel(row.upperRoom);move("x",row.hatchCell[0]+.5);move("z",row.hatchCell[2]+.5);
  const he={kind:"hatch",gateId:row.gateId,scope:kp.scope,revision:"r1",body:body()};
  ck(!kp.proposal(s,he,read,rev,verify,null,verify).request,"missing key");report.closed++;
  const h=kp.proposal(s,he,read,rev,verify,kr,verify).request;ck(h,"hatch");const hr=receipt(h,{settledRevision:"r1"});
  const opened=f.view([...s.openDoors,row.gateId]),openRead=(...a)=>opened.materialAt(...a)??8;
  const a=kp.reflectHatch(s,row.gateId,kr,hr,openRead,rev,verify);ck(a.changed,"reflection");receipts.set(k.operationId,kr);receipts.set(h.operationId,hr);
  s=disc.integrity(kp.restore(JSON.parse(JSON.stringify(a.state)),id=>receipts.get(id),openRead,rev,verify));v=opened;report.restores++;
  move("z",rooms.get(row.upperRoom).z+.5);move("x",rooms.get(row.upperRoom).x+.5);report.keys++;
 }
 travel(g.boss);travel(g.entrance);for(let i=0;i<g.floors.length;i++){const map=disc.mapDescriptors(s,i);ck(map.rooms.every(r=>s.discovered.includes(r.id))&&map.links.every(e=>s.discovered.includes(e.from)&&s.discovered.includes(e.to)),"map leak");report.maps++;}report.layouts++;
}
test('v6 sequential physical progression invokes discovery at each arrival and restores admitted hatches',()=>{
 const report={layouts:0,keys:0,frames:0,legs:0,closed:0,restores:0,discoveries:0,maps:0},seen=new Set();
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c||![4,5,6].includes(c.floors)||seen.has(c.floors))continue;seen.add(c.floors);exercise(c,report)}
 assert.deepEqual(report,{layouts:3,keys:12,frames:101099,legs:208,closed:24,restores:12,discoveries:114,maps:15});
});