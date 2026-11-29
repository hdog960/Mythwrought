import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {deceptionCatalog,initialDeception,advanceDeception} from '../src/forgotten-depths/deceptions.mjs';
import {meshDepthSection} from '../src/depth-mesh.mjs';
import {sectionBounds} from '../src/depth.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function deceptionExercise(m,s,v,report){
 const a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],rev=()=>"r",read=(...p)=>v.materialAt(...p)??8,doorKeys=new Set((s.door??[]).map(p=>p.join(","))),ownership=(...p)=>doorKeys.has(p.join(","))?"generated-ambush-door":"other",budget={live:0,awake:0,ids:[],occupied:[]},ev=(tick,extra={})=>({...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,...extra}),go=(state,tick,extra={},rd=read,own=ownership,revision=rev,verify=()=>true,receipt=()=>false)=>m.advanceDeception(s,state,ev(tick,extra),rd,own,revision,verify,receipt);
 const ready=m.initialDeception(s);check(!go(ready,0,{profile:"wrong"}).cue,"identity");check(!go(ready,0,{body:[0,999,0]}).cue,"remote");check(!go(ready,0,{},read,ownership,rev,()=>false).cue,"unverified");
 const warning=go(ready,0);check(warning.cue?.activateTick===s.warning,"warning");check(!go(warning.state,s.warning-1).actor&&!go(warning.state,s.warning-1).terrain,"early");check(!go(warning.state,s.warning+1).actor&&!go(warning.state,s.warning+1).terrain,"missed");check(!go(warning.state,s.warning,{},read,ownership,()=>"stale").actor,"stale");
 let state=warning.state,tick=s.warning,rd=read;
 if(s.kind==="ambush-door"){
  for(const p of s.door)check(v.classify(...p)==="ordinary-interior"&&v.edit(...p,"mine")==="delegate","door ordinary");
  check(!go(state,tick,{},read,()=> "player-owned").terrain,"owned");
  const opening=go(state,tick);check(opening.terrain?.remove.length===6&&!opening.actor,"door proposal");
  const receipt={id:opening.terrain.id,status:"committed"};check(go(opening.state,tick+1,{receipt},read,ownership,rev,()=>true,()=>true).reason==="door-not-open","physical proof");
  rd=(...p)=>doorKeys.has(p.join(","))?0:read(...p);
  state=go(opening.state,tick+1,{receipt},rd,ownership,rev,()=>true,()=>true).state;check(state.phase==="ready-actor","open reflected");tick+=2;report.doors++;report.doorCells+=6;report.denials+=2;
 }else report.mimics++;
 check(!go(state,tick,{budget:{...budget,live:32,awake:8}} ,rd).actor,"budget");
 check(!go(state,tick,{body:s.socket.center},rd).actor,"overlap");
 const cell=s.socket.air[0];check(!go(state,tick,{},(...p)=>p.every((n,i)=>n===cell[i])?4:rd(...p)).actor,"blocked socket");
 const admitted=go(state,tick,{},rd);check(admitted.actor?.speciesId===s.speciesId&&admitted.state.phase==="pending-actor","actor proposal "+s.kind+" "+JSON.stringify(admitted));
 check(!go(admitted.state,tick+1,{},rd).actor,"pending replay");
 const receipt={id:admitted.actor.id,status:"committed"};check(go(admitted.state,tick+1,{receipt},rd).state.phase==="pending-actor","unverified receipt");
 const done=go(admitted.state,tick+1,{receipt},rd,ownership,rev,()=>true,()=>true);check(done.state.phase==="spent"&&!go(done.state,tick+2,{},rd).actor,"terminal");report.denials+=12;report.admissions++;
}
function independentFaces(reader,cx,cz,sy,bounds){
 let faces=0;const {minY,maxY}=bounds(sy);
 for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++)for(let y=minY;y<=maxY;y++){
  if(reader.get(x,y,z)===0)continue;
  for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(reader.get(x+dx,y+dy,z+dz)===0)faces++;
 }
 return faces;
}
test('mimic chest and physical ambush alcove require bounded owner admission and committed door opening',()=>{const m={initialDeception,advanceDeception},report={doors:0,doorCells:0,mimics:0,admissions:0,denials:0},sample=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view();for(const s of deceptionCatalog(b,f,graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v12"}))){deceptionExercise(m,s,v,report);if(s.kind==="ambush-door"&&!sample.has(c.floors)){sample.add(c.floors);const keys=new Set(s.door.map(p=>p.join(","))),closed={get(...p){return v.materialAt(...p)??8;}},open={get(...p){return keys.has(p.join(","))?0:closed.get(...p);}};for(const key of new Set(s.door.map(([x,y,z])=>[Math.floor(x/16),Math.floor(z/16),Math.floor((y+3)/16)].join(",")))){const [cx,cz,sy]=key.split(",").map(Number);for(const reader of [closed,open]){const verts=meshDepthSection(reader,cx,cz,sy);assert.equal(verts.length,independentFaces(reader,cx,cz,sy,sectionBounds)*54);assert.ok(verts.byteLength<=884736);}}}}}assert.equal(report.doors,173);assert.equal(report.mimics,437);assert.equal(sample.size,5);});
