import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {alarmCatalog,initialAlarm,advanceAlarm} from '../src/forgotten-depths/alarms.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function alarmExercise(m,s,view,report){
 const p=s.plates[0],body=[p[0]+.2,p[1],p[2]+.2,p[0]+.8,p[1]+1.78,p[2]+.8],rev=()=>"r",reader=(...p)=>view.materialAt(...p)??8,verify=()=>true;
 const obs=(tick,extra={})=>({id:s.id,dungeonId:s.dungeonId,layoutDigest:s.layoutDigest,tick,body,revision:"r",...extra}),invoke=(state,tick,extra={},read=reader,revision=rev,verifier=verify)=>m.advanceAlarm(s,state,obs(tick,extra),read,revision,verifier);
 const initial=m.initialAlarm(s),warning=invoke(initial,0);check(warning.reason==="warning"&&warning.cue.activateTick===30&&!warning.alert,"warning");
 check(!invoke(warning.state,29).alert,"early");check(!invoke(warning.state,31).alert,"missed");check(!invoke(warning.state,30,{},()=>4).alert,"covered");check(!invoke(warning.state,30,{},()=>undefined).alert,"unknown");check(!invoke(warning.state,30,{},reader,()=>"stale").alert,"stale");check(!invoke(warning.state,30,{},reader,rev,()=>false).alert,"unverified");check(invoke(initial,0,{body:body.map((n,i)=>i===1||i===4?n+2:n)}).state.phase==="ready","bridge");
 const active=invoke(warning.state,30);check(active.alert?.kind==="attention-request"&&active.state.phase==="cooldown","alert");
 check(!invoke(active.state,31).alert,"no duplicate");check(invoke(active.state,270,{body:null}).state.phase==="ready","reset");report.alarms++;report.alarmDenials+=8;
}
test('physical alarm plates warn and request owner attention once, respecting cover and bridges',()=>{const m={initialAlarm,advanceAlarm},report={alarms:0,alarmDenials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),v=f.view();for(const s of alarmCatalog(b,f))alarmExercise(m,s,v,report);}assert.ok(report.alarms>0);assert.equal(report.alarmDenials,report.alarms*8);});
