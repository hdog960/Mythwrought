import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {platformCatalog,initialPlatform,advancePlatform,mimicBridgeCatalog,initialMimicBridge,advanceMimicBridge} from '../src/forgotten-depths/platforms-mimic-bridges.mjs';
function ck(v,msg){if(!v)throw Error(msg);}
function exercisePlatform(m,s,v,report){
 const edits=new Map(),read=(...p)=>edits.get(p.join(","))??v.materialAt(...p)??8,ownership=(...p)=>edits.get(p.join(","))===4?"generated-platform":read(...p)===0?"unmodified-air":"other",rev=()=>"r",ev=(tick,extra={})=>({...s.identity,id:s.id,tick,revision:"r",type:"initialize-platform",bodies:[],...extra}),go=(state,tick,extra={},rd=read,own=ownership,verify=()=>true,receipt=()=>false)=>m.advancePlatform(s,state,ev(tick,extra),rd,own,rev,verify,receipt);
 let state=m.initialPlatform(s),tick=0;for(const next of [0,1,2,3,2,1,0]){
 const type=state.index<0?"initialize-platform":"step-platform",warning=go(state,tick,{type});ck(warning.cue?.activateTick===tick+45,"warning");
 const t=tick+45,cell=s.stations[next][0],body=[cell[0]+.1,cell[1]+1,cell[2]+.1,cell[0]+.9,cell[1]+2.7,cell[2]+.9];
 ck(!go(warning.state,t-1,{type}).intent,"early");ck(!go(warning.state,t+1,{type}).intent,"late");ck(!go(warning.state,t,{type,bodies:[body]}).intent,"occupied");ck(!go(warning.state,t,{type},read,()=> "player-owned").intent,"owned");ck(!go(warning.state,t,{type},()=>undefined).intent,"unknown");
 const p=go(warning.state,t,{type});ck(p.intent?.next===next,"platform intent");const receipt={id:p.intent.id,status:"committed"};ck(go(p.state,t+1,{receipt},read,ownership,()=>true,()=>true).reason==="terrain-not-settled","unsettled");
 for(const a of p.intent.remove)edits.set(a.join(","),0);for(const a of p.intent.place)edits.set(a.join(","),4);
 ck(go(p.state,t+1,{receipt}).state.phase==="pending","receipt");state=go(p.state,t+1,{receipt},read,ownership,()=>true,()=>true).state;ck(state.index===next&&state.phase==="ready","committed");ck(!go(state,t+1,{type}).intent,"replay");tick=t+2;report.platformSteps++;report.platformDenials+=8;}
 report.platforms++;
}
function exerciseBridge(m,s,v,report){
 const cells=new Set(s.walkway.deck.map(p=>p.join(","))),edits=new Map(),read=(...p)=>edits.get(p.join(","))??v.materialAt(...p)??8,ownership=(...p)=>cells.has(p.join(","))&&!edits.has(p.join(","))?"generated-deck":edits.get(p.join(","))===0?"unmodified-air":"other",rev=()=>"r",p=s.walkway.deck[0],bodyBounds=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],body=[s.walkway.x+1.5,s.walkway.y+1,s.walkway.z-3.5],budget={live:0,awake:0,ids:[],occupied:[]},ev=(tick,extra={})=>({...s.identity,id:s.id,tick,revision:"r",bodyBounds,body,budget,...extra}),go=(state,tick,extra={},rd=read,own=ownership,verify=()=>true,receipt=()=>false)=>m.advanceMimicBridge(s,state,ev(tick,extra),rd,own,rev,verify,receipt);
 const ready=m.initialMimicBridge(s),warning=go(ready,0);ck(warning.cue?.kind==="mimic-bridge-twitch","bridge cue");ck(!go(warning.state,44).terrain,"early");ck(!go(warning.state,45,{},read,()=> "player-owned").terrain,"owned");ck(!go(warning.state,45,{profile:"wrong"}).terrain,"profile");
 const pending=go(warning.state,45);ck(pending.terrain?.remove.length===6&&!pending.actor,"collapse");const receipt={id:s.walkway.id,proposalId:pending.terrain.proposalId,status:"committed"};ck(go(pending.state,46,{receipt},read,ownership,()=>true,()=>true).state.deck.phase==="pending","physical proof");
 for(const p of pending.terrain.remove)edits.set(p.join(","),0);
 const revealed=go(pending.state,46,{receipt},read,ownership,()=>true,()=>true);ck(revealed.state.deck.phase==="collapsed"&&!revealed.actor,"revealed");ck(!go(revealed.state,47,{budget:{...budget,live:32,awake:8}}).actor,"budget");ck(!go(revealed.state,47,{body:s.socket.center}).actor,"overlap");ck(!go(revealed.state,47,{},()=>4).actor,"rebuild");
 const a=go(revealed.state,47);ck(a.actor?.speciesId===s.speciesId,"actor "+a.reason);ck(!go(a.state,48).actor,"pending");
 const ar={id:a.actor.id,status:"committed"},done=go(a.state,48,{receipt:ar},read,ownership,()=>true,()=>true);ck(done.state.actor.phase==="spent"&&!go(done.state,49).actor,"spent");report.bridges++;report.bridgeDenials+=8;
}
function all(m){const report={layouts:0,platforms:0,platformSteps:0,platformDenials:0,bridges:0,bridgeDenials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=m.candidateForRegion(seed,rx,rz);if(!c)continue;const g=m.buildGraph(c),b=m.buildDungeonGeometry(c,g),f=m.furnishDungeon(b),v=f.view(),binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v13"});for(const s of m.platformCatalog(b,f,binding))exercisePlatform(m,s,v,report);for(const s of m.mimicBridgeCatalog(b,f,binding))exerciseBridge(m,s,v,report);report.layouts++;}return report;}
test('platform shift requires atomic owner receipt and vacant sweep; mimic bridge reuses committed collapse before creature admission',()=>{assert.deepEqual(all({candidateForRegion,buildGraph,buildDungeonGeometry,furnishDungeon,graphStateBinding,platformCatalog,initialPlatform,advancePlatform,mimicBridgeCatalog,initialMimicBridge,advanceMimicBridge}),{"layouts":83,"platforms":160,"platformSteps":1120,"platformDenials":8960,"bridges":83,"bridgeDenials":664});});
