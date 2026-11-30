import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {FD_BOSSES,bossArena,initialBossProgress,advanceBoss} from '../src/forgotten-depths/bosses.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function exerciseBoss(m,g,b,f,report){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v5"}),state={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id)};
 const a=m.bossArena(g,b,f,binding),p=a.plan,v=f.view(state.openDoors),read=(...c)=>v.materialAt(...c)??8,rev=()=>"r1",player=[p.center[0]+6,p.center[1],p.center[2]],o={...binding.identity,player,revision:"r1",live:0,awake:0,occupied:[],existingIds:[]};
 const arena=f.structures.find(s=>s.roomId===p.roomId),prefix="fd-structure-v1:boss-rooms:"+p.type.id;
 check(arena?.category==="boss-rooms"&&[prefix,prefix+"-alt"].includes(arena.structureId),"arena matching");report.variants.add(arena.structureId);
 check(a.admission(state,o,read,rev).request?.id===p.actorId,"boss admission");
 check(!a.admission({...state,defeatedBosses:[p.id]},o,read,rev).request,"defeated admission");
 check(!a.admission({...state,openDoors:[]},o,read,rev).request,"unreachable boss");
 check(!a.admission(state,{...o,live:32,awake:8},read,rev).request,"cap");
 check(!a.admission(state,o,()=>4,rev).request,"constructed obstruction");
 check(!a.admission(state,o,read,()=>"r2").request,"stale source");
 let progress=m.initialBossProgress(p),tick=0;
 for(let phase=0;phase<3;phase++){
  const obs=(tick,healthFraction,extra={})=>({...binding.identity,actorId:p.actorId,tick,healthFraction,player,revision:"r1",...extra}),hp=[1,.6,.3][phase],warning=m.advanceBoss(p,progress,obs(tick,hp),read,rev);
  check(warning.reason==="telegraph"&&warning.cue.phase===phase&&warning.cue.cells.length>0&&warning.intent===null,"warning");progress=warning.progress;report.phases++;
  const at=progress.until,early=m.advanceBoss(p,progress,obs(at-1,hp),read,rev);check(!early.intent,"early attack");
  const hit=m.advanceBoss(p,progress,obs(at,hp),read,rev);check(hit.intent&&hit.intent.phase===phase&&hit.intent.cells.length>0,"hazard");report.intents++;
  check(!m.advanceBoss(p,progress,obs(at,hp),()=>4,rev).intent,"constructed shield");
  check(!m.advanceBoss(p,progress,obs(at,hp),()=>undefined,rev).intent,"unknown source");
  check(!m.advanceBoss(p,progress,obs(at+1,hp),read,rev).intent,"missed tick");
  check(!m.advanceBoss(p,progress,obs(at,hp,{player:[0,999,0]}),read,rev).intent,"left arena");
  check(!m.advanceBoss(p,hit.progress,obs(at,hp),read,rev).intent,"duplicate tick");
  const blocked=p.patterns[phase].cells[0],partial=m.advanceBoss(p,progress,obs(at,hp),(...c)=>c[0]===blocked[0]&&c[2]===blocked[2]?4:read(...c),rev);
  check(partial.intent&&!partial.intent.cells.some(c=>c[0]===blocked[0]&&c[2]===blocked[2]),"partial shield");
  report.denials+=6;report.partialShields++;report.safeCells+=p.patterns[phase].safe.length;progress=hit.progress;tick=at+1;
 }
 const zero={...binding.identity,actorId:p.actorId,tick,healthFraction:0,player,revision:"r1"};
 check(m.advanceBoss(p,progress,zero,read,rev).reason==="defeat-unconfirmed","missing receipt");
 const end=m.advanceBoss(p,progress,{...zero,defeat:{actorId:p.actorId,encounterId:p.id,tick,receiptId:"owner-fixture"}},read,rev);
 check(end.progress.mode==="defeated"&&end.intent===null,"observed defeat");
 check(m.advanceBoss(p,end.progress,{...zero,tick:tick+1},read,rev).reason==="already-defeated","terminal defeat");
 report.defeats++;report.admissionDenials+=5;report.archetypes.add(p.type.id);
}
test('six bosses with distinct arenas and three-phase telegraphs, owner admission and construction counterplay',()=>{const m={graphStateBinding,bossArena,initialBossProgress,advanceBoss},report={layouts:0,archetypes:new Set(),variants:new Set(),phases:0,intents:0,denials:0,partialShields:0,safeCells:0,defeats:0,admissionDenials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);exerciseBoss(m,g,b,f,report);report.layouts++;}assert.equal(FD_BOSSES.length,6);assert.equal(report.archetypes.size,6);assert.equal(report.variants.size,12);assert.equal(report.phases,report.layouts*3);assert.equal(report.defeats,report.layouts);});
