import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {initialDeception,encodeDeceptionCheckpoint,restoreDeception} from '../src/forgotten-depths/deceptions.mjs';
import {statueCatalog,advanceStatue} from '../src/forgotten-depths/final-traps.mjs';
function exercise(m,s,v,report){
 const a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],read=(...p)=>v.materialAt(...p)??8,own=()=>"other",rev=()=>"r",yes=()=>true,budget={live:0,awake:0,ids:[],occupied:[]};
 const ck=(x,msg)=>{if(!x)throw Error(s.id+" "+msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),go=(st,tick,extra={},verify=yes)=>m.advanceStatue(s,st,{...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,...extra},read,own,rev,yes,verify),save=st=>{const a=m.restoreDeception(s,m.encodeDeceptionCheckpoint(s,st));ck(eq(a,st),"restore");report.restores++;return a;};
 const initial=save(m.initialDeception(s)),w=go(initial,0);ck(w.cue?.kind==="statue-awakening","cue");
 const warning=save(w.state),p=go(warning,s.warning);ck(p.actor&&p.state.phase==="pending-actor","proposal");const pending=save(p.state);
 for(const [extra,verify] of [[{},yes],[{receipt:{id:"wrong",status:"committed"}},yes],[{receipt:{id:p.actor.id,status:"committed"}},()=>false]]){ck(go(pending,s.warning+1,extra,verify).state.phase==="pending-actor","pending denial");report.denials++;}
 const bytes=m.encodeDeceptionCheckpoint(s,pending);
 for(const patch of [x=>x.binding+="x",x=>x.state.serial++,x=>x.state.proposal=null,x=>x.state.until=1]){const q=JSON.parse(bytes);patch(q);let bad=false;try{m.restoreDeception(s,JSON.stringify(q))}catch{bad=true}ck(bad,"invalid restore");report.denials++;}
 const rejected=save(go(pending,s.warning+1,{receipt:{id:p.actor.id,status:"rejected"}}).state),retry=go(rejected,s.warning+2);ck(retry.actor&&retry.actor.id!==p.actor.id&&retry.actor.actorId===p.actor.actorId,"retry");const again=save(retry.state);
 ck(go(again,s.warning+3,{receipt:{id:p.actor.id,status:"committed"}}).state.phase==="pending-actor","stale receipt");report.denials++;
 const done=save(go(again,s.warning+3,{receipt:{id:retry.actor.id,status:"committed"}}).state);ck(done.phase==="spent"&&!go(done,s.warning+4).actor,"spent");report.statues++;
}
test('animated statue warning, admission rejection and retry preserve checkpoint identities',()=>{
 const m={initialDeception,encodeDeceptionCheckpoint,restoreDeception,advanceStatue},report={layouts:0,statues:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v21"}),v=f.view();for(const s of statueCatalog(b,f,bind))exercise(m,s,v,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"statues":170,"restores":1020,"denials":1360});
});