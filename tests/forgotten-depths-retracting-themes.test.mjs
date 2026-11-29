import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {themeFeatureCell} from '../src/forgotten-depths/themes.mjs';
import {occupiedSignature} from '../src/forgotten-depths/monuments.mjs';
import {retractCatalog,initialRetract,advanceRetract} from '../src/forgotten-depths/retracting-stairs.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function stairExercise(m,s,v,report){
 const keys=new Set(s.cells.map(p=>p.join(","))),rd=(...p)=>keys.has(p.join(","))?"generated-step":"other",p=s.top,body=[p[0]+.5,p[1]+1,p[2]+.5],rev=()=>"r",ev=(tick,extra={})=>({...s.identity,id:s.id,tick,revision:"r",body,...extra}),go=(state,tick,extra={},read=rd,revision=rev,verify=()=>true,receipt=()=>false)=>m.advanceRetract(s,state,ev(tick,extra),read,revision,verify,receipt);
 for(const p of s.cells)check(v.edit(...p,"mine")==="delegate","ordinary step");
 const ready=m.initialRetract(s);check(!go(ready,0,{body:[0,999,0]}).cue,"remote");check(!go(ready,0,{profile:"wrong"}).cue,"profile");check(!go(ready,0,{},rd,rev,()=>false).cue,"unverified");
 const warning=go(ready,0);check(warning.cue?.activateTick===60&&!warning.intent,"warning");check(!go(warning.state,59).intent,"early");check(!go(warning.state,61).intent,"missed");check(!go(warning.state,60,{},()=> "player-owned").intent,"owned");check(!go(warning.state,60,{},()=>undefined).intent,"unknown");check(!go(warning.state,60,{},rd,()=>"changed").intent,"stale");
 const pending=go(warning.state,60);check(pending.intent?.remove.length===6&&pending.state.phase==="pending","retraction");check(!go(pending.state,61).intent,"replay");const receipt={id:pending.intent.id,status:"committed"};check(go(pending.state,61,{receipt}).state.phase==="pending","unverified receipt");const done=go(pending.state,61,{receipt},()=> "unmodified-air",rev,()=>true,()=>true);check(done.state.phase==="retracted"&&!go(done.state,62).intent,"terminal");
 report.stairs++;report.stepCells+=s.cells.length;report.denials+=10;
}
test('retracting stairs preserve player-owned steps and eight distinct physical theme features appear in furnished rooms',()=>{const m={initialRetract,advanceRetract},report={stairs:0,stepCells:0,denials:0},themes=new Map();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view();for(const s of retractCatalog(b,f,graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v10"})))stairExercise(m,s,v,report);const occupied=new Set(f.structures.map(s=>s.roomId));for(const q of b.rooms){if(occupied.has(q.id))continue;const cells=[];for(let u=7;u<=8;u++)for(let z=7;z<=8;z++)for(let w=1;w<=7;w++)if(themeFeatureCell(q,f.theme,q.x+u,q.y+w,q.z+z)){assert.equal(v.classify(q.x+u,q.y+w,q.z+z),"ordinary-interior");cells.push([u,w,z]);}if(cells.length)themes.set(f.theme.id,occupiedSignature(cells));}}assert.equal(new Set(themes.values()).size,8);assert.equal(report.stairs,164);});
