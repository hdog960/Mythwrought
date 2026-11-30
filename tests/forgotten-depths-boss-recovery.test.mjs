import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as bosses from '../src/forgotten-depths/bosses.mjs';
function exercise(m,g,b,f,report){
 const bind=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v21"}),p=m.bossArena(g,b,f,bind).plan,v=f.view(),read=(...a)=>v.materialAt(...a)??8,rev=()=>"r",player=[p.center[0]+6,p.center[1],p.center[2]],ck=(x,msg)=>{if(!x)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const obs=(tick,hp,extra={})=>({...bind.identity,actorId:p.actorId,tick,healthFraction:hp,player,revision:"r",...extra}),go=(s,tick,hp,extra={})=>m.advanceBoss(p,s,obs(tick,hp,extra),read,rev);
 const save=(s,receipt,verify)=>{const a=m.restoreBoss(p,m.encodeBossCheckpoint(p,s),receipt,verify);ck(eq(a,s),"restore");report.restores++;return a;};
 const deny=fn=>{let bad=false;try{fn()}catch{bad=true}ck(bad,"invalid restored");report.denials++};
 let state=save(m.initialBossProgress(p)),tick=0;
 for(let phase=0;phase<3;phase++){
  const hp=[1,.6,.3][phase],w=go(state,tick,hp);ck(w.cue&&w.progress.phase===phase,"warning");const warning=save(w.progress),bytes=m.encodeBossCheckpoint(p,warning);
  for(const patch of [x=>x.binding+="x",x=>x.progress.until=x.progress.tick,x=>x.progress.until+=1000,x=>x.progress.serial=0,x=>x.progress.tick=-2,x=>x.progress.mode="ready",x=>x.progress.extra=true]){let q=JSON.parse(bytes);patch(q);deny(()=>m.restoreBoss(p,JSON.stringify(q)));}
  deny(()=>m.restoreBoss({...p,sourceVersion:p.sourceVersion+"-other"},bytes));
  const hit=go(warning,warning.until,hp);ck(hit.intent&&hit.progress.mode==="recovery","attack");
  const recovery=save(hit.progress),outside=go(recovery,recovery.tick+1,hp,{player:[0,999,0]});ck(outside.progress.mode==="recovery"&&outside.progress.until===recovery.until&&!outside.intent&&!outside.cue,"outside cooldown");report.denials++;
  const inside=go(save(outside.progress),recovery.tick+2,hp);ck(inside.progress.mode==="recovery"&&!inside.intent&&!inside.cue,"inside cooldown");report.denials++;
  const last=go(save(inside.progress),recovery.until-1,hp);ck(last.progress.mode==="recovery"&&!last.intent&&!last.cue,"last cooldown");report.denials++;
  const resumed=go(save(last.progress),recovery.until,hp);ck(resumed.cue&&resumed.cue.id!==w.cue.id,"fresh warning");report.phases++;
  state=save(resumed.progress);tick=state.tick+1;
 }
 const receipt={actorId:p.actorId,encounterId:p.id,tick,receiptId:"fixture-defeat"},end=go(state,tick,0,{defeat:receipt});ck(end.progress.mode==="defeated","defeat");const bytes=m.encodeBossCheckpoint(p,end.progress);
 deny(()=>m.restoreBoss(p,bytes));deny(()=>m.restoreBoss(p,bytes,receipt,()=>false));deny(()=>m.restoreBoss(p,bytes,{...receipt,tick:tick+1},()=>true));
 save(end.progress,receipt,()=>true);report.bosses++;
}
test('boss recovery survives leaving and reentering the arena and terminal restoration needs verified defeat',()=>{
const m={...bosses,graphStateBinding};let report={layouts:0,bosses:0,phases:0,restores:0,denials:0};
for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6});exercise(m,g,b,f,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"bosses":83,"phases":249,"restores":1660,"denials":2988});
});