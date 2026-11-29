import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as walkway from '../src/forgotten-depths/structural-traps.mjs';
import * as deception from '../src/forgotten-depths/deceptions.mjs';
import * as bridge from '../src/forgotten-depths/platforms-mimic-bridges.mjs';
function recovery(m,b,f,binding,report){
 const ck=(v,msg)=>{if(!v)throw Error(msg)},v=f.view(),rev=()=>"r",yes=()=>true;
 const deny=fn=>{let failed=false;try{fn()}catch{failed=true}ck(failed,"restore denial");report.denials++};
 const round=(s,st,encode,restore)=>{const bytes=encode(s,st),a=restore(s,bytes);ck(JSON.stringify(a)===JSON.stringify(st),"roundtrip");report.restores++;return a};
 for(const s of [...f.walkways,...f.falseFloors]){
  const keys=new Set(s.deck.map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?"unmodified-air":keys.has(p.join(","))?"generated-deck":"other",p=s.deck[0],body=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],go=(st,tick,extra={})=>m.advanceWalkway(s,st,{id:s.id,tick,revision:"r",body,...extra},read,rev,yes),save=st=>round(s,st,m.encodeWalkwayCheckpoint,m.restoreWalkway);
  const w=go(save(m.initialWalkway(s)),0),a=go(save(w.state),45),pending=save(a.state),rec=status=>({id:s.id,proposalId:a.intent.proposalId,status});
  const raw=JSON.parse(m.encodeWalkwayCheckpoint(s,pending));for(const patch of [x=>x.binding+="x",x=>x.state.serial++,x=>x.state.until=1,x=>x.state.proposalId=null]){const q=JSON.parse(JSON.stringify(raw));patch(q);deny(()=>m.restoreWalkway(s,JSON.stringify(q)));}
  ck(go(pending,46,{receipt:rec("committed")}).state.phase==="pending","unsettled deck");report.denials++;
  removed.add(p.join(","));for(const status of ["committed","rejected"]){ck(go(pending,46,{receipt:rec(status)}).state.phase==="pending","partial deck");report.denials++;}removed.clear();
  const rejected=save(go(pending,46,{receipt:rec("rejected")}).state),retry=go(rejected,47),again=go(retry.state,92);ck(again.intent.proposalId!==a.intent.proposalId,"retry id");
  for(const x of s.deck)removed.add(x.join(","));const done=go(save(again.state),93,{receipt:{id:s.id,proposalId:again.intent.proposalId,status:"committed"}});ck(save(done.state).phase==="collapsed","collapse");if(s.id.startsWith("false-floor:"))report.falseFloors++;else report.walkways++;
 }
 for(const s of m.deceptionCatalog(b,f,binding)){
  const keys=new Set((s.door??[]).map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?0:v.materialAt(...p)??8,own=(...p)=>keys.has(p.join(","))&&!removed.has(p.join(","))?"generated-ambush-door":"other",a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],budget={live:0,awake:0,ids:[],occupied:[]},go=(st,tick,extra={})=>m.advanceDeception(s,st,{...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,...extra},read,own,rev,yes,yes),save=st=>round(s,st,m.encodeDeceptionCheckpoint,m.restoreDeception);
  const w=go(save(m.initialDeception(s)),0);let t=s.warning,p=go(save(w.state),t);
  if(s.kind==="ambush-door"){
   const pending=save(p.state),rec=status=>({id:p.terrain.id,status});ck(go(pending,t+1,{receipt:rec("committed")}).state.phase==="pending-door","unsettled door");report.denials++;
   removed.add(s.door[0].join(","));for(const status of ["committed","rejected"]){ck(go(pending,t+1,{receipt:rec(status)}).state.phase==="pending-door","partial door");report.denials++;}removed.clear();
   const rejected=save(go(pending,t+1,{receipt:rec("rejected")}).state),retry=go(rejected,t+2),again=go(retry.state,t+2+s.warning);ck(again.terrain.id!==p.terrain.id,"door retry");t+=2+s.warning;
   for(const x of s.door)removed.add(x.join(","));p=go(save(again.state),++t,{receipt:{id:again.terrain.id,status:"committed"}});ck(p.state.phase==="ready-actor","door settled");p=go(save(p.state),++t);report.doors++;
  }else report.mimics++;
  ck(p.actor,"actor proposal");const pending=save(p.state),raw=JSON.parse(m.encodeDeceptionCheckpoint(s,pending));for(const patch of [x=>x.binding+="x",x=>x.state.serial++,x=>x.state.until=1,x=>x.state.proposal=null]){const q=JSON.parse(JSON.stringify(raw));patch(q);deny(()=>m.restoreDeception(s,JSON.stringify(q)));}
  const rejected=save(go(pending,t+1,{receipt:{id:p.actor.id,status:"rejected"}}).state),retry=go(rejected,t+2);ck(retry.actor&&retry.actor.id!==p.actor.id&&retry.actor.actorId===p.actor.actorId,"actor retry");
  ck(go(retry.state,t+3,{receipt:{id:p.actor.id,status:"committed"}}).state.phase==="pending-actor","stale actor receipt");report.denials++;
  ck(save(go(save(retry.state),t+3,{receipt:{id:retry.actor.id,status:"committed"}}).state).phase==="spent","actor settled");report.actors++;
 }
 for(const s of m.mimicBridgeCatalog(b,f,binding)){
  const cells=new Set(s.walkway.deck.map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?0:v.materialAt(...p)??8,own=(...p)=>removed.has(p.join(","))?"unmodified-air":cells.has(p.join(","))?"generated-deck":"other",p=s.walkway.deck[0],bodyBounds=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],body=[s.walkway.x+1.5,s.walkway.y+1,s.walkway.z-3.5],budget={live:0,awake:0,ids:[],occupied:[]},go=(st,tick,extra={})=>m.advanceMimicBridge(s,st,{...s.identity,id:s.id,tick,revision:"r",bodyBounds,body,budget,...extra},read,own,rev,yes,yes),save=st=>round(s,st,m.encodeMimicBridgeCheckpoint,m.restoreMimicBridge);
  const w=go(save(m.initialMimicBridge(s)),0),p1=go(save(w.state),45),pending=save(p1.state),rec={id:s.walkway.id,proposalId:p1.terrain.proposalId,status:"committed"};
  ck(go(pending,46,{receipt:rec}).state.deck.phase==="pending","unsettled bridge");report.denials++;
  for(const x of s.walkway.deck)removed.add(x.join(","));const revealed=save(go(pending,46,{receipt:rec}).state);ck(revealed.actor.phase==="ready-actor","bridge actor");
  const raw=JSON.parse(m.encodeMimicBridgeCheckpoint(s,revealed));deny(()=>m.restoreMimicBridge(s,JSON.stringify({...raw,actor:null})));deny(()=>m.restoreMimicBridge(s,JSON.stringify({...raw,deck:m.encodeWalkwayCheckpoint(s.walkway,pending.deck)})));
  const a=go(revealed,47),rejected=save(go(save(a.state),48,{receipt:{id:a.actor.id,status:"rejected"}}).state),retry=go(rejected,49);ck(retry.actor.id!==a.actor.id&&retry.actor.actorId===a.actor.actorId,"bridge retry");ck(save(go(save(retry.state),50,{receipt:{id:retry.actor.id,status:"committed"}}).state).actor.phase==="spent","bridge spent");report.bridges++;
 }
}
test('breakaway decks and ambush/mimic transactions restore exact pending identities and reject partial or replayed receipts',()=>{
 const m={...walkway,...deception,...bridge},report={layouts:0,walkways:0,falseFloors:0,doors:0,mimics:0,actors:0,bridges:0,restores:0,denials:0};
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v17"});recovery(m,b,f,bind,report);report.layouts++}
 assert.deepEqual(report,{"layouts":83,"walkways":176,"falseFloors":164,"doors":173,"mimics":437,"actors":610,"bridges":83,"restores":7056,"denials":6198});
});