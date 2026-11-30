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
import {compileSecretProgression,commitPuzzleSolution,restorePuzzleSolutions} from '../src/forgotten-depths/secrets.mjs';
import {puzzleCatalog,initialPuzzleState} from '../src/forgotten-depths/puzzles.mjs';
import {compileRewardSites} from '../src/forgotten-depths/rewards.mjs';
function exercise(c,report,floor){
 const g=buildGraph(c);
 // Cheap logical screening only: the unchanged physical route and rune-catalog checks below remain mandatory.
 const puzzleParents=new Set(g.rooms.filter(q=>q.floor===floor&&q.role==="puzzle").map(q=>q.id));
 if(!g.edges.some(e=>e.kind==="hidden"&&puzzleParents.has(e.a)))return false;
 const b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v25"}),kp=compileKeyProgression(g,b,f,bind),disc=compileDiscovery(g,b,f,bind),rooms=new Map(b.rooms.map(q=>[q.id,q])),q=rooms.get(g.entrance),p={x:q.x+.5,z:q.z+.5,feet:q.y+1,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};
 const sec=compileSecretProgression(g,b,f,bind),rw=compileRewardSites(g,b,f,bind),puzzles=puzzleCatalog(b,f);
 const secret=sec.rows.find(row=>row.requiredPuzzle&&rooms.get(row.from).floor===floor&&puzzles.find(p=>p.id===row.requiredPuzzle)?.kind==="rune-sequence"&&physicalRoute(g,b,f,g.entrance,row.from,kp.rows.slice(0,floor).map(k=>k.gateId)));
 if(!secret)return false;
 const site=rw.rows.find(q=>q.roomId===secret.to);
 assert.ok(site,"secret reward site");
 const ck=(v,msg)=>{if(!v)throw Error(msg)},receipts=new Map(),rev=()=>"r1",verify=()=>true;
 let s={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]]))},v=f.view(),read=(...a)=>v.materialAt(...a)??8,world={get:read},here=q.id;
 const body=()=>[p.x,p.feet,p.z],receipt=(req,extra={})=>({...req,receiptId:"fixture:"+req.kind+":"+req.keyId,status:"committed",...extra});
 function discover(roomId,fromRoom,edgeId){const e={...bind.identity,roomId,fromRoom,edgeId,kind:fromRoom===null?"cave-entry":"room-entry",body:body(),revision:"r1"};const known=s.discovered.includes(roomId);const a=disc.transition(s,e,read,rev,verify);ck(a.discovered===!known,"discovery "+a.reason);s=a.state;if(!known)report.discoveries++;}
 discover(q.id,null,null);
 function step(a,b){stepPlayer(world,p,{strafe:a,forward:b,jump:false},1/60);report.frames++;ck(!collides(world,p.x,p.feet,p.z),"clip")}
 function move(axis,target){for(let i=0;i<550&&Math.abs(p[axis]-target)>.06;i++){let d=Math.max(-1,Math.min(1,(target-p[axis])*3));step(axis==="x"?d:0,axis==="z"?d:0)}for(let i=0;i<8;i++)step(0,0);ck(Math.abs(p[axis]-target)<=.12,"blocked "+axis)}
 function travel(to){const route=physicalRoute(g,b,f,here,to,s.openDoors);ck(route,"missing route");for(const l of route.legs){for(const [axis,target] of l.points)move(axis,target);ck(Math.abs(p.feet-l.feet)<=.09&&p.onGround,"feet");discover(l.to,l.from,l.id);report.legs++;}here=to;}
 for(const row of kp.rows.slice(0,floor)){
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
 const center=id=>{const room=rooms.get(id);move("x",room.x+.5);move("z",room.z+.5)};
 travel(secret.from);
 ck(!physicalRoute(g,b,f,here,secret.to,s.openDoors),"closed secret route");report.closed++;
 const puzzle=puzzles.find(p=>p.id===secret.requiredPuzzle),event=()=>({...bind.identity,edgeId:secret.id,body:body(),revision:"r1"});
 let progress=initialPuzzleState(puzzle);
 ck(!sec.proposal(s,event(),read,rev,verify).request,"unsolved secret");report.closed++;
 for(const i of puzzle.target){const station=puzzle.stations[i];center(secret.from);move("x",station.cell[0]+.5);move("z",station.cell[2]+.5);
  const result=commitPuzzleSolution(g,b,f,s,bind,puzzle.id,progress,{type:"interact",station:station.id,body:body(),expectedRevision:progress.revision},read);
  ck(result.reason==="progress"||result.reason==="solved","rune action "+result.reason);progress=result.progress;s=result.state;center(secret.from);
 }
 ck(progress.solved,"solved puzzle");const puzzleReceipt={identity:bind.identity,puzzleId:puzzle.id,status:"committed",receiptId:"fixture-puzzle",progress};
 s=disc.integrity(restorePuzzleSolutions(g,b,f,JSON.parse(JSON.stringify(s)),bind,(identity,id)=>id===puzzle.id?puzzleReceipt:null,verify));report.puzzles++;report.restores++;
 move("x",secret.anchor[0]+.5);move("z",secret.anchor[2]+.5);
 const req=sec.proposal(s,event(),read,rev,verify).request;ck(req,"secret request");
 const sr={...req,receiptId:"fixture-secret",status:"committed",settledRevision:"r1"},opened=f.view([...s.openDoors,secret.id]),nr=(...a)=>opened.materialAt(...a)??8;
 ck(!sec.reflect(s,secret.id,sr,read,rev,verify).changed,"unsettled secret");report.closed++;
 const a=sec.reflect(s,secret.id,sr,nr,rev,verify);ck(a.changed,"secret reflected");
 s=disc.integrity(sec.restore(a.state,id=>id===sr.operationId?sr:null,nr,rev,verify));v=opened;report.secrets++;report.restores++;
 center(secret.from);travel(secret.to);move("x",site.cell[0]+.5);move("z",site.cell[2]+.5);
 const claim=rw.proposal(s,{...bind.identity,rewardId:site.id,player:body(),revision:"r1"},read,rev).request;ck(claim,"physical reward");
 const rr={...claim,status:"committed",receiptId:"fixture-reward"},a2=rw.reflectCommitted(s,site.id,rr,verify);ck(a2.changed,"claim reflected");
 s=disc.integrity(rw.restore(sec.restore(restorePuzzleSolutions(g,b,f,JSON.parse(JSON.stringify(a2.state)),bind,(identity,id)=>id===puzzle.id?puzzleReceipt:null,verify),id=>id===sr.operationId?sr:null,read,rev,verify),id=>id===site.claimId?rr:null,verify));
 s=disc.integrity(kp.restore(s,id=>receipts.get(id),read,rev,verify));report.rewards++;report.restores++;
 ck(!rw.reflectCommitted(s,site.id,rr,verify).changed,"duplicate claim");report.closed++;
 ck(disc.mapDescriptors(s,floor).rooms.some(q=>q.id===secret.to&&q.claimed),"claimed map");
 center(secret.to);travel(g.entrance);ck(Math.abs(p.x-q.x-.5)<.12&&Math.abs(p.z-q.z-.5)<.12,"returned entrance");
 report.layouts++;return true;
}

test('native controller composes physical rune secret reward and staircase key recovery',()=>{
 const report={layouts:0,keys:0,frames:0,legs:0,closed:0,restores:0,discoveries:0,puzzles:0,secrets:0,rewards:0};
 for(const floor of [0,1]){
  let found=false;
  // Floor 1 had zero eligible rune-secret parent combinations in the original bounded search.
  // Expand only that floor; graph screening avoids furnishing unrelated layouts.
  const seedLimit=floor===0?4:16,regionLimit=floor===0?3:5;
  outer:for(let seed=-seedLimit;seed<=seedLimit;seed++)for(let rx=-regionLimit;rx<=regionLimit;rx++)for(let rz=-regionLimit;rz<=regionLimit;rz++){
   const c=candidateForRegion(seed,rx,rz);if(c&&exercise(c,report,floor)){found=true;break outer;}
  }assert.ok(found,"missing representative floor "+floor);
 }
 assert.deepEqual({layouts:report.layouts,keys:report.keys,puzzles:report.puzzles,secrets:report.secrets,rewards:report.rewards,restores:report.restores,closed:report.closed},{layouts:2,keys:1,puzzles:2,secrets:2,rewards:2,restores:7,closed:10});
 assert.ok(report.discoveries>=4&&report.legs>=4&&report.frames>0);
 console.log("FD composed native journey counters",JSON.stringify(report));
});
