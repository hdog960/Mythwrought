import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {FD_BOSSES} from '../src/forgotten-depths/bosses.mjs';
import {bossModelAuthors} from '../src/forgotten-depths/boss-models.mjs';
import {initialWalkway,advanceWalkway} from '../src/forgotten-depths/structural-traps.mjs';
import {VoxelWorld,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function bossModelExercise(m,report){
 const seen=new Set();for(const c of m.FD_BOSSES){const parts=[];m.bossModelAuthors()[c.id]((...p)=>parts.push(p));check(parts.length>=12&&parts.length<=64,"parts");seen.add(JSON.stringify(parts.map(p=>p.slice(0,6))));
 for(const [x,y,z,w,h,d,color,joint,tilt,taper] of parts)for(const a of [-1,1])for(const b of [-1,1])for(const k of [-1,1]){const scale=b>0?taper:1,u=a*w*scale*.5,v=b*h*.5;check(y+u*Math.sin(tilt)+v*Math.cos(tilt)>=-1e-6&&y+u*Math.sin(tilt)+v*Math.cos(tilt)<=c.height+1e-6&&Math.hypot(x+u*Math.cos(tilt)-v*Math.sin(tilt),z+k*d*scale*.5)<=c.radius+1e-6,"bounds "+c.id);}
 report.parts+=parts.length;report.models++;}
 check(seen.size===6,"distinct geometry");
}
function falseFloorExercise(m,s,v,report){
 const keys=new Set(s.deck.map(p=>p.join(","))),read=(...p)=>keys.has(p.join(","))?"generated-deck":"other",rev=()=>"r",p=s.deck[0],body=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],obs=(tick,extra={})=>({id:s.id,tick,revision:"r",body,...extra});
 for(const p of s.deck){check(v.cell(...p)===1&&v.edit(...p,"mine")==="delegate"&&v.cell(p[0],p[1]-1,p[2])===2&&v.cell(p[0],p[1]-2,p[2])===2&&v.edit(p[0],p[1]-3,p[2],"mine")==="deny","deck and floor");report.deckCells++;}
 const warning=m.advanceWalkway(s,m.initialWalkway(s),obs(0),read,rev);check(warning.reason==="warning"&&!warning.intent,"warning");
 check(!m.advanceWalkway(s,warning.state,obs(44),read,rev).intent,"early");check(!m.advanceWalkway(s,warning.state,obs(46),read,rev).intent,"missed");check(!m.advanceWalkway(s,warning.state,obs(45),()=> "player-owned",rev).intent,"owned");check(!m.advanceWalkway(s,warning.state,obs(45),()=>undefined,rev).intent,"unknown");check(!m.advanceWalkway(s,warning.state,obs(45),read,()=>"stale").intent,"stale");
 const active=m.advanceWalkway(s,warning.state,obs(45),read,rev);check(active.intent?.remove.length===12,"collapse");
 check(!m.advanceWalkway(s,active.state,obs(46),read,rev).intent,"replay");
 const receipt={id:s.id,proposalId:active.intent.proposalId,status:"committed"};
 check(m.advanceWalkway(s,active.state,obs(46,{receipt}),read,rev,()=>false).state.phase==="pending","unverified");
 check(m.advanceWalkway(s,active.state,obs(46,{receipt}),()=> "unmodified-air",rev,()=>true).state.phase==="collapsed","reflected");
 report.floors++;report.denials+=7;return active.intent;
}
function dropRoute(s,world,set,stepPlayer,collides,intent){
 let frames=0;const {x,y,z}=s,pose=()=>({x:x+5.5,z:z+5.5,feet:y+4,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0});
 function settle(a){for(let i=0;i<90;i++){stepPlayer(world,a,{strafe:0,forward:0,jump:false},1/60);frames++;check(!collides(world,a.x,a.feet,a.z),"clip");}}
 const intact=pose();settle(intact);check(Math.abs(intact.feet-y-4)<.08,"intact");
 for(const p of intent.remove)set(...p,0);settle(intact);check(Math.abs(intact.feet-y-1)<.08,"drop");
 for(const p of intent.remove)set(...p,4);const rebuilt=pose();settle(rebuilt);check(Math.abs(rebuilt.feet-y-4)<.08,"rebuilt");
 return frames;
}
test('six original boss models fit declared static envelopes',()=>{const report={models:0,parts:0};bossModelExercise({FD_BOSSES,bossModelAuthors},report);assert.equal(report.models,6);});
test('false floors conceal raised cavities, remove generated decks only and permit rebuilding',()=>{const m={initialWalkway,advanceWalkway},report={floors:0,deckCells:0,denials:0},sample=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),v=f.view();for(const s of f.falseFloors){const intent=falseFloorExercise(m,s,v,report);if(!sample.has(c.floors)){const w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);assert.ok(dropRoute(s,w,(...p)=>w.set(...p),stepPlayer,collides,intent)>0);sample.add(c.floors);}}}assert.equal(sample.size,5);assert.ok(report.floors>0);});
