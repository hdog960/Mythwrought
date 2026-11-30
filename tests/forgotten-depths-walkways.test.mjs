import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {initialWalkway,advanceWalkway} from '../src/forgotten-depths/structural-traps.mjs';
import {VoxelWorld,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function lifecycle(m,s,report){
 const keys=new Set(s.deck.map(p=>p.join(","))),read=(...p)=>keys.has(p.join(","))?"generated-deck":"other",rev=()=>"r",p=s.deck[0],body=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],obs=(tick,extra={})=>({id:s.id,tick,revision:"r",body,...extra}),advance=(state,tick,extra={},reader=read,revision=rev,verify=()=>false)=>m.advanceWalkway(s,state,obs(tick,extra),reader,revision,verify);
 const ready=m.initialWalkway(s),warning=advance(ready,0);check(warning.reason==="warning"&&warning.cue.activateTick===45&&!warning.intent,"warning");
 check(!advance(warning.state,44).intent,"early");
 check(advance(warning.state,46).reason==="missed-window","missed");
 check(advance(warning.state,45,{},()=> "player-owned").reason==="deck-altered","player ownership");
 check(advance(warning.state,45,{},()=>undefined).reason==="deck-altered","unknown ownership");
 check(advance(warning.state,45,{},read,()=>"r2").reason==="stale","stale");
 const pending=advance(warning.state,45,{body:null});check(pending.intent?.remove.length===6&&pending.state.phase==="pending","collapse proposal");
 check(!advance(pending.state,46).intent,"no replay");
 const receipt={id:s.id,proposalId:pending.intent.proposalId,status:"committed"};check(advance(pending.state,46,{receipt}).reason==="await-owner","unverified receipt");
 check(advance(pending.state,46,{receipt:{...receipt,proposalId:"wrong"}},read,rev,()=>true).reason==="await-owner","wrong receipt");
 const done=advance(pending.state,46,{receipt},()=> "unmodified-air",rev,()=>true);check(done.state.phase==="collapsed","committed reflection");
 check(advance(done.state,47).reason==="already-collapsed","terminal");
 const rejected=advance(pending.state,46,{receipt:{...receipt,status:"rejected"}},read,rev,()=>true);check(rejected.state.phase==="ready","owner rejection recovery");
 report.lifecycle++;report.denials+=9;return pending.intent;
}
function route(s,world,place,stepPlayer,collides,intent){
 let frames=0;const {x,y,z}=s,pose=(u,feet)=>({x:x+u,z:z-5.5,feet:y+feet,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0});
 function step(a,dir){stepPlayer(world,a,{strafe:dir,forward:0,jump:false},1/60);frames++;check(!collides(world,a.x,a.feet,a.z),"clip");}
 function walk(a,target,dir){for(let i=0;i<300;i++){step(a,dir);if((a.x-target)*dir>=0)return;}throw Error("walk failed "+JSON.stringify(a));}
 function settle(a,n=90){for(let i=0;i<n;i++)step(a,0);}
 const crossing=pose(2.5,3);walk(crossing,x+7.45,1);check(Math.abs(crossing.feet-y-3)<.08,"intact crossing");
 const fall=pose(5.5,3);for(const p of intent.remove)place(...p,0);settle(fall);check(Math.abs(fall.feet-y-1)<.08,"collapse drop "+fall.feet);
 // Under-deck cavity exits sideways to ordinary chamber floor. Rebuild ordinary deck.
 for(const p of intent.remove)place(...p,4);
 const restored=pose(2.5,3);walk(restored,x+7.45,1);check(Math.abs(restored.feet-y-3)<.08,"replacement crossing");
 for(const p of intent.remove)place(...p,0);
 const again=pose(2.5,3);walk(again,x+5.1,1);settle(again);check(Math.abs(again.feet-y-1)<.08,"reopened drop");
 return frames;
}
test('breakaway warning and committed receipt progression with ordinary deck removal and rebuilding',()=>{const m={initialWalkway,advanceWalkway},report={lifecycle:0,denials:0},sample=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),v=f.view();for(const s of f.walkways){const intent=lifecycle(m,s,report);if(!sample.has(c.floors)){const w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);assert.ok(route(s,w,(...p)=>w.set(...p),stepPlayer,collides,intent)>0);sample.add(c.floors);}}}assert.equal(sample.size,5);assert.ok(report.lifecycle>0);});
