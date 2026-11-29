import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as m from '../src/forgotten-depths/deceptions.mjs';
function exercise(m,b,f,bind,report){
 const v=f.view(),rev=()=>"r",yes=()=>true,budget={live:0,awake:0,ids:[],occupied:[]},ck=(x,msg)=>{if(!x)throw Error(msg)},deny=fn=>{let bad=false;try{fn()}catch{bad=true}ck(bad,"denial");report.denials++};
 for(const s of m.deceptionCatalog(b,f,bind).filter(s=>s.kind==="ambush-door")){
 const keys=new Set(s.door.map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?0:v.materialAt(...p)??8,own=(...p)=>removed.has(p.join(","))?"unmodified-air":keys.has(p.join(","))?"generated-ambush-door":"other",a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],go=(st,tick,receipt)=>m.advanceDeception(s,st,{...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,receipt},read,own,rev,yes,yes);
 const w=go(m.initialDeception(s),0),p=go(w.state,s.warning),rejected=go(p.state,s.warning+1,{...p.terrain,status:"rejected"}),retry=go(rejected.state,s.warning+2),q=go(retry.state,2*s.warning+2),door={...q.terrain,status:"committed",receiptId:"door"};for(const x of s.door)removed.add(x.join(","));
 const ready=go(q.state,2*s.warning+3,door),admit=go(ready.state,2*s.warning+4),reject=go(admit.state,2*s.warning+5,{...admit.actor,status:"rejected"}),again=go(reject.state,2*s.warning+6),actor={...again.actor,status:"committed",receiptId:"actor"},done=go(again.state,2*s.warning+7,actor);
 const lookupDoor=(id,k)=>JSON.stringify(id)===JSON.stringify(s.identity)&&k===s.id?door:null,lookupActor=id=>id===actor.id?actor:null;
 for(const phase of [ready.state,again.state,done.state]){const bytes=m.encodeDeceptionCheckpoint(s,phase);ck(JSON.stringify(m.restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,read,own,rev,yes))===JSON.stringify(phase),"restore");report.restores++;}
 const bytes=m.encodeDeceptionCheckpoint(s,done.state);
 for(const rec of [null,{...door,status:"rejected"},{...door,id:p.terrain.id,remove:[]},{...door,id:JSON.stringify([s.identity,s.id,done.state.serial+1,"door"])},{...door,tick:done.state.tick+1},{...door,id:"bad"}])deny(()=>m.restoreAmbushWithReceipts(s,bytes,()=>rec,lookupActor,read,own,rev,yes));
 deny(()=>m.restoreAmbushWithReceipts(s,bytes,lookupDoor,()=>null,read,own,rev,yes));deny(()=>m.restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,()=>4,own,rev,yes));deny(()=>m.restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,read,()=>"player-edit",rev,yes));deny(()=>m.restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,read,own,rev,()=>false));
 let n=0;deny(()=>m.restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,read,own,()=>++n===1?"r":"changed",yes));report.doors++;
 }
}
test('historical ambush door recovery composes terrain and actor receipts after retries',()=>{const report={layouts:0,doors:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v24"});exercise(m,b,f,bind,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"doors":173,"restores":519,"denials":1903});});