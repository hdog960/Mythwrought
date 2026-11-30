import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as m from '../src/forgotten-depths/alarms.mjs';
function exercise(m,s,v,report){
 const p=s.plates[0],body=[p[0]+.2,p[1],p[2]+.2,p[0]+.8,p[1]+1.78,p[2]+.8],read=(...p)=>v.materialAt(...p)??8,rev=()=>"r",yes=()=>true;
 const ck=(x,msg)=>{if(!x)throw Error(msg)},save=st=>{const a=m.restoreAlarm(s,m.encodeAlarmCheckpoint(s,st));ck(JSON.stringify(a)===JSON.stringify(st),"roundtrip");report.restores++;return a;},go=(st,tick,rd=read,extra={})=>m.advanceAlarm(s,st,{id:s.id,dungeonId:s.dungeonId,layoutDigest:s.layoutDigest,tick,body,revision:"r",...extra},rd,rev,yes);
 const w=go(save(m.initialAlarm(s)),0),a=go(save(w.state),30);ck(a.alert&&a.state.phase==="cooldown","alert");const cool=save(a.state);
 const raw=JSON.parse(m.encodeAlarmCheckpoint(s,cool));
 for(const patch of [x=>x.binding+="x",x=>x.state.until=x.state.tick,x=>x.state.until+=1000,x=>x.state.serial=0,x=>x.state.phase="ready",x=>x.state.tick=-2]){let q=JSON.parse(JSON.stringify(raw));patch(q);let failed=false;try{m.restoreAlarm(s,JSON.stringify(q))}catch{failed=true}ck(failed,"invalid restore");report.denials++;}
 const covered=go(cool,31,()=>4);ck(covered.state.phase==="cooldown"&&covered.state.until===270&&!covered.alert,"cover cannot reset");report.denials++;
 const uncovered=go(save(covered.state),32);ck(uncovered.state.phase==="cooldown"&&!uncovered.cue&&!uncovered.alert,"uncover cannot rearm");report.denials++;
 const late=go(uncovered.state,269);ck(late.state.phase==="cooldown"&&!late.alert,"last cooldown tick");report.denials++;
 const retry=go(save(late.state),270),next=go(save(retry.state),300);ck(next.alert&&next.alert.id!==a.alert.id,"fresh alert after cooldown");save(next.state);
 const cancelled=go(w.state,30,()=>4);ck(cancelled.state.phase==="ready"&&!cancelled.alert,"covered warning cancelled");report.denials++;
 report.alarms++;
}
test('alarm cooldown survives cover, uncover and checkpoint restoration',()=>{
let report={layouts:0,alarms:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b,{architectureVersion:5}),v=f.view();for(const s of m.alarmCatalog(b,f))exercise(m,s,v,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"alarms":168,"restores":1176,"denials":1680});
});