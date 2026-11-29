import test from 'node:test';
import assert from 'node:assert/strict';
import {initialFlood,advanceFlood,restoreFlood,encodeFloodCheckpoint} from '../src/forgotten-depths/final-traps.mjs';
import {waterCell} from '../src/block-packs/pack-2/water.mjs';

// Detached owner journal and terrain observations. No actual storage or transaction admission.
function recoveryExercise(m){
 const s={id:"flood:r0.1",identity:{seed:12,profile:"fixture",sourceVersion:"fd-v14",dungeonId:"fd:v1:12:0:0",layoutVersion:1,layoutDigest:"fd1:a"},trigger:[0,1,0],cells:[[2,1,2],[2,2,2]],rim:[[1,1,2]],warning:60,hold:180};
 const wet=new Map(),owned=new Set(),key=p=>p.join(","),cells=new Set(s.cells.map(key));
 let revision="r1",count=0;
 const check=(v,msg)=>{count++;if(!v)throw Error(msg);};
 const read=(...p)=>wet.has(key(p))?76:cells.has(key(p))?0:p[1]===0||key(p)===key(s.rim[0])?4:0;
 const owner=(...p)=>owned.has(key(p))?"player-owned":wet.has(key(p))?"generated-flood":cells.has(key(p))?"unmodified-air":"other";
 const go=(state,tick,receipt,verified=true,extra={})=>m.advanceFlood(s,state,{...s.identity,id:s.id,revision,tick,body:[.5,1,.5],receipt,...extra},read,owner,(...p)=>wet.get(key(p))??null,()=>revision,()=>true,()=>verified);
 const reload=state=>m.restoreFlood(s,m.encodeFloodCheckpoint(s,state));
 const rec=(intent,status)=>({id:intent.id,status});
 const deny=(state,patch)=>{let rejected=false;try{reload({...state,...patch});}catch{rejected=true;}check(rejected,"malformed persisted state accepted");};
 const start=m.initialFlood(s);check(reload(start).tick===-1,"initial roundtrip");
 const warning=go(start,0);check(reload(warning.state).phase==="warning","warning restore");
 const fill=go(reload(warning.state),60);check(fill.intent.place.length===2,"fill intent");
 const pending=reload(fill.state);
 for(const checkpoint of [start,pending]){let rejected=false;try{m.restoreFlood({...s,identity:{...s.identity,seed:99}},m.encodeFloodCheckpoint(s,checkpoint));}catch{rejected=true;}check(rejected,"cross-world checkpoint");}
 let rejectedRaw=false;try{m.restoreFlood(s,JSON.stringify(start));}catch{rejectedRaw=true;}check(rejectedRaw,"unbound payload");
 deny(pending,{pending:"other"});deny(pending,{phase:"wet"});deny(pending,{tick:-2});deny(pending,{until:1});deny(pending,{serial:0});deny(pending,{extra:true});deny(warning.state,{until:0});
 check(!go(pending,61).intent,"no duplicate pending fill");
 check(go(pending,61,rec(fill.intent,"committed")).reason==="terrain-not-settled","premature fill receipt");
 wet.set(key(s.cells[0]),m.waterCell());check(go(pending,61,rec(fill.intent,"rejected")).reason==="terrain-not-settled","partial rejection not reconciled");
 wet.clear();const rejected=go(pending,61,rec(fill.intent,"rejected"));check(rejected.state.phase==="ready","rejected fill recovery");
 const retry=go(reload(rejected.state),62),fill2=go(retry.state,122);check(fill2.intent.id!==fill.intent.id,"fresh fill id");
 for(const p of s.cells)wet.set(key(p),m.waterCell());
 check(go(reload(fill2.state),123,rec(fill.intent,"committed")).reason==="await-owner","old receipt");
 check(go(reload(fill2.state),123,rec(fill2.intent,"committed"),false).reason==="await-owner","unverified receipt");
 const active=go(reload(fill2.state),123,rec(fill2.intent,"committed"));check(active.state.phase==="wet","recovered committed fill");
 const drain=go(reload(active.state),303);check(drain.intent.kind==="drain-generated-water","drain intent");
 const drainPending=reload(drain.state);check(!go(drainPending,304).intent,"no duplicate pending drain");
 wet.delete(key(s.cells[0]));check(go(drainPending,304,rec(drain.intent,"rejected")).reason==="terrain-not-settled","partial drain rejection");
 wet.set(key(s.cells[0]),m.waterCell());const rejectedDrain=go(drainPending,304,rec(drain.intent,"rejected"));check(rejectedDrain.state.phase==="wet"&&rejectedDrain.state.until===0,"rejected drain immediately eligible");
 owned.add(key(s.cells[0]));check(!go(reload(rejectedDrain.state),305).intent,"player water protected");owned.clear();
 const drain2=go(reload(rejectedDrain.state),305);check(drain2.intent.id!==drain.intent.id,"fresh drain id");
 check(go(reload(drain2.state),306,rec(drain.intent,"committed")).reason==="await-owner","old drain receipt");
 wet.clear();check(go(reload(drain2.state),306,rec(drain2.intent,"rejected")).reason==="terrain-not-settled","contradictory rejection");
 const done=go(reload(drain2.state),306,rec(drain2.intent,"committed"));check(reload(done.state).phase==="spent","restored spent");
 check(!go(reload(done.state),307).intent,"spent replay");
 check(go(reload(done.state),307,undefined,true,{revision:"stale"}).reason==="unverified","stale revision");
 return count;
}
test('flood owner checkpoint validates phase and identity, rejects partial receipts and uses fresh retry ids',()=>assert.equal(recoveryExercise({initialFlood,advanceFlood,restoreFlood,encodeFloodCheckpoint,waterCell}),32));
