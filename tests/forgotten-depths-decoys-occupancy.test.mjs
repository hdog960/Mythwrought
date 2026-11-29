import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {occupiedStructure} from '../src/forgotten-depths/occupancy.mjs';
import {decoyCatalog,initialDecoy,advanceDecoy} from '../src/forgotten-depths/decoys.mjs';
import {puzzleCatalog,inspectPuzzleClue} from '../src/forgotten-depths/puzzles.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function decoyExercise(m,s,view,report){
 const p=s.site,body=[p[0]+.5,p[1],p[2]+.5],read=(...p)=>view.materialAt(...p)??8,rev=()=>"r",verify=()=>true,ev=(tick,extra={})=>({...s.identity,id:s.id,type:"inspect-decoy",tick,body,revision:"r",...extra}),go=(state,tick,extra={},rd=read,rv=rev,vf=verify)=>m.advanceDecoy(s,state,ev(tick,extra),rd,rv,vf);
 const ready=m.initialDecoy(s);check(!go(ready,0,{body:[0,999,0]}).cue,"remote");check(!go(ready,0,{profile:"wrong"}).cue,"profile");check(!go(ready,0,{},read,rev,()=>false).cue,"unverified");
 const warning=go(ready,0);check(warning.cue?.activateTick===36&&!warning.intent,"cue");
 check(!go(warning.state,35).intent,"early");check(!go(warning.state,37).intent,"missed");check(!go(warning.state,36,{},read,()=>"changed").intent,"revision");check(!go(warning.state,36,{},()=>undefined).intent,"unknown");
 const hit=go(warning.state,36);check(hit.intent?.cells.length===8&&hit.state.phase==="spent","exposure");check(!go(hit.state,37).intent,"replay");
 const wall=s.lanes[0][0],covered=go(warning.state,36,{},(...a)=>a.every((n,i)=>n===wall[i])?4:read(...a));check(covered.intent?.cells.length===6,"remote cover");
 report.decoys++;report.decoyDenials+=8;report.shields++;
}
test('decoy treasure uses verified physical interaction and single bounded burst; themed clues require proximity; actual placed structures are measured',()=>{const m={initialDecoy,advanceDecoy},report={decoys:0,decoyDenials:0,shields:0},ids=new Set();let cells=0,clues=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view(),binding=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v9"});for(const q of b.rooms){const a=occupiedStructure(b,f,q);if(a){ids.add(a.id);cells+=a.count;}}for(const s of decoyCatalog(b,f,binding))decoyExercise(m,s,v,report);for(const p of puzzleCatalog(b,f))for(const s of p.stations){assert.ok(inspectPuzzleClue(p,f.theme,{station:s.id,body:s.cell.map((n,i)=>n+(i===1?0:.5))},(...a)=>v.materialAt(...a)??8));assert.equal(inspectPuzzleClue(p,f.theme,{station:s.id,body:[0,999,0]},()=>0),null);clues++;}}assert.equal(ids.size,186);assert.equal(cells,319873);assert.equal(report.decoys,159);assert.equal(clues,2156);});
