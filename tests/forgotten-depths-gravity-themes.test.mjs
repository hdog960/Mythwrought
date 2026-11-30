import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {monumentThemeCell} from '../src/forgotten-depths/themes.mjs';
import {occupiedSignature} from '../src/forgotten-depths/monuments.mjs';
import {gravityCatalog,initialGravity,advanceGravity} from '../src/forgotten-depths/gravity.mjs';
import {puzzleCatalog,inspectPuzzleClue} from '../src/forgotten-depths/puzzles.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function gravityExercise(m,s,v,report){
 const p=s.trigger,body=[p[0]+.5,p[1],p[2]+.5],read=(...a)=>v.materialAt(...a)??8,rev=()=>"r",ev=(tick,extra={})=>({...s.identity,id:s.id,tick,revision:"r",body,...extra}),go=(state,tick,extra={},rd=read,rv=rev,verify=()=>true,receipt=()=>false)=>m.advanceGravity(s,state,ev(tick,extra),rd,rv,verify,receipt);
 const ready=m.initialGravity(s);check(!go(ready,0,{profile:"wrong"}).cue,"identity");check(!go(ready,0,{},read,rev,()=>false).cue,"unverified");check(!go(ready,0,{body:[0,999,0]}).cue,"remote");
 const warning=go(ready,0);check(warning.cue?.activateTick===48,"warning");check(!go(warning.state,47).intent,"early");check(!go(warning.state,49).intent,"missed");check(!go(warning.state,48,{body:[body[0],body[1]+1,body[2]]}).intent,"escape");check(!go(warning.state,48,{},()=>undefined).intent,"unknown");check(!go(warning.state,48,{},read,()=>"stale").intent,"stale");
 const wall=s.lane[2];check(!go(warning.state,48,{},(...a)=>a.every((n,i)=>n===wall[i])?4:read(...a)).intent,"cover");
 const active=go(warning.state,48);check(active.intent?.maxDistance===3&&active.state.phase==="pending","intent");check(!go(active.state,49).intent,"replay");const done=go(active.state,49,{receipt:{id:active.intent.id,status:"committed"}},read,rev,()=>true,()=>true);check(done.state.phase==="spent","settled");report.gravity++;report.denials+=10;
}
test('gravity disturbance warning admits only clear supported lane proposals; monument themes and puzzle sight lines remain physical',()=>{const m={initialGravity,advanceGravity},report={gravity:0,denials:0},themes=new Map();let clues=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view();for(const s of gravityCatalog(b,f,graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v11"})))gravityExercise(m,s,v,report);const occupied=new Set(f.structures.map(s=>s.roomId));for(const q of b.rooms){if(!occupied.has(q.id))continue;const cells=[];for(let u=10;u<=11;u++)for(let z=10;z<=11;z++)for(let w=1;w<=7;w++)if(monumentThemeCell(q,f.theme,q.x+u,q.y+w,q.z+z)){assert.equal(v.classify(q.x+u,q.y+w,q.z+z),"ordinary-interior");cells.push([u,w,z]);}if(cells.length)themes.set(f.theme.id,occupiedSignature(cells));}for(const p of puzzleCatalog(b,f))for(const s of p.stations){const body=s.cell.map((n,i)=>n+(i===1?0:.5)),near=[body[0]+2,body[1],body[2]],wall=[s.cell[0]+1,s.cell[1]+1,s.cell[2]];assert.ok(inspectPuzzleClue(p,f.theme,{station:s.id,body},(...a)=>v.materialAt(...a)??8));assert.equal(inspectPuzzleClue(p,f.theme,{station:s.id,body:near},(...a)=>a.every((n,i)=>n===wall[i])?4:0),null);clues++;}}assert.equal(report.gravity,166);assert.equal(new Set(themes.values()).size,8);assert.equal(clues,2156);});
