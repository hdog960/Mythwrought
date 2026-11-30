import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as gravity from '../src/forgotten-depths/gravity.mjs';
import {puzzleCatalog} from '../src/forgotten-depths/puzzles.mjs';
import {trapCatalog} from '../src/forgotten-depths/traps.mjs';
import {alarmCatalog} from '../src/forgotten-depths/alarms.mjs';
import {campSites} from '../src/forgotten-depths/camps.mjs';
function exercise(m,c,report){
 const g=m.buildGraph(c),b=m.buildDungeonGeometry(c,g),old=m.furnishDungeon(b),f=m.furnishDungeon(b,{architectureVersion:5}),binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v18"}),v=f.view(),read=(...a)=>v.materialAt(...a)??8,rev=()=>"r",yes=()=>true;
 const ck=(x,msg)=>{if(!x)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const name of ["puzzleCatalog","trapCatalog","alarmCatalog","campSites","gravityCatalog"]){const a=m[name](b,old,binding),z=m[name](b,f,binding);ck(eq(a,z),name+" changed");report.catalogs++;report.rows+=a.length;}
 for(const s of m.gravityCatalog(b,f,binding)){
  const p=s.trigger,body=[p[0]+.5,p[1],p[2]+.5],go=(st,tick,extra={},verify=yes)=>m.advanceGravity(s,st,{...s.identity,id:s.id,tick,revision:"r",body,...extra},read,rev,yes,verify),save=st=>{const a=m.restoreGravity(s,m.encodeGravityCheckpoint(s,st));ck(eq(a,st),"roundtrip");report.restores++;return a;};
  const w=go(save(m.initialGravity(s)),0),a=go(save(w.state),48),pending=save(a.state);ck(a.intent&&pending.phase==="pending","pending");
  for(const extra of [{},{receipt:{id:"wrong",status:"committed"}},{receipt:{id:a.intent.id,status:"pending"}}]){ck(go(pending,49,extra).state.phase==="pending","receipt denied");report.denials++}
  ck(go(pending,49,{receipt:{id:a.intent.id,status:"committed"}},()=>false).state.phase==="pending","unverified");report.denials++;
  const raw=JSON.parse(m.encodeGravityCheckpoint(s,pending));for(const patch of [x=>x.binding+="x",x=>x.state.serial++,x=>x.state.until=1,x=>x.state.proposal=null]){let q=JSON.parse(JSON.stringify(raw));patch(q);let bad=false;try{m.restoreGravity(s,JSON.stringify(q))}catch{bad=true}ck(bad,"bad checkpoint");report.denials++;}
  const rejected=save(go(pending,49,{receipt:{id:a.intent.id,status:"rejected"}}).state);ck(rejected.phase==="ready","rejected");
  const retry=go(rejected,50),next=go(retry.state,98);ck(next.intent.id!==a.intent.id,"fresh retry");
  ck(go(next.state,99,{receipt:{id:a.intent.id,status:"committed"}}).state.phase==="pending","stale");report.denials++;
  const done=save(go(save(next.state),99,{receipt:{id:next.intent.id,status:"committed"}}).state);ck(done.phase==="spent"&&!go(done,100).intent,"settled");report.gravity++;
 }
 report.layouts++;
}
test('v5 core catalog parity and verified gravity proposal recovery',()=>{
const m={buildGraph,graphStateBinding,buildDungeonGeometry,furnishDungeon,...gravity,puzzleCatalog,trapCatalog,alarmCatalog,campSites};
let report={layouts:0,catalogs:0,rows:0,gravity:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(c)exercise(m,c,report)}assert.deepEqual(report,{"layouts":83,"catalogs":415,"rows":3987,"gravity":166,"restores":996,"denials":1494});
});