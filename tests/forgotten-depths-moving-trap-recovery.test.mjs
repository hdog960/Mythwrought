import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {retractCatalog,initialRetract,advanceRetract,encodeRetractCheckpoint,restoreRetract} from '../src/forgotten-depths/retracting-stairs.mjs';
import {platformCatalog,initialPlatform,advancePlatform,encodePlatformCheckpoint,restorePlatform} from '../src/forgotten-depths/platforms-mimic-bridges.mjs';
function recover(m,s,kind,report){
 const isPlatform=kind==="platform",init=isPlatform?m.initialPlatform:m.initialRetract,encode=isPlatform?m.encodePlatformCheckpoint:m.encodeRetractCheckpoint,restore=isPlatform?m.restorePlatform:m.restoreRetract,advance=isPlatform?m.advancePlatform:m.advanceRetract;
 const edits=new Map(),keys=new Set((isPlatform?s.stations.flat():s.cells).map(p=>p.join(","))),read=(...p)=>isPlatform?(edits.get(p.join(","))??0):edits.get(p.join(","))===0?"unmodified-air":keys.has(p.join(","))?"generated-step":"other",own=(...p)=>read(...p)===4?"generated-platform":"unmodified-air",rev=()=>"r",verify=()=>true;
 const ck=(x,msg)=>{if(!x)throw Error(kind+":"+msg)},denied=fn=>{let yes=false;try{fn()}catch{yes=true}ck(yes,"expected malformed denial");report.denials++};
 const ev=(tick,extra={})=>({...s.identity,id:s.id,tick,revision:"r",...(isPlatform?{type:"initialize-platform",bodies:[]}:{body:[s.top[0]+.5,s.top[1]+1,s.top[2]+.5]}),...extra});
 const go=(st,tick,extra={},rd=read,ow=own)=>isPlatform?advance(s,st,ev(tick,extra),rd,ow,rev,verify,verify):advance(s,st,ev(tick,extra),rd,rev,verify,verify);
 const round=st=>{const b=encode(s,st),a=restore(s,b);ck(JSON.stringify(a)===JSON.stringify(st),"roundtrip");report.restores++;return a};
 let state=round(init(s)),tick=0;
 for(const next of isPlatform?[0,1,2,3,2,1,0]:[0]){
 const type=isPlatform&&state.index>=0?"step-platform":"initialize-platform",w=go(state,tick,{type});ck(w.cue,"warning");round(w.state);
 const at=w.cue.activateTick,p=go(w.state,at,{type});ck(p.intent,"intent");const pending=round(p.state),id=p.intent.id,rec=status=>({id,status}),cells=isPlatform?p.intent.place:p.intent.remove;
 const raw=JSON.parse(encode(s,pending)),bad=(mut)=>{const x=JSON.parse(JSON.stringify(raw));mut(x);denied(()=>restore(s,JSON.stringify(x)))};
 bad(x=>x.identity.seed++);bad(x=>x.state.serial++);bad(x=>x.state.until=1);bad(x=>x.state.tick=-2);bad(x=>x.state[isPlatform?"pending":"proposal"]=null);bad(x=>x.state[isPlatform?"pending":"proposal"]=isPlatform?{...x.state.pending,place:[]}: "other");
 ck(go(pending,at+1,{receipt:rec("committed")}).reason==="terrain-not-settled","unsettled commit");report.denials++;
 // One cell changed: both outcomes must stay pending until atomic settlement.
 const cell=cells[0].join(",");edits.set(cell,isPlatform?4:0);
 for(const status of ["committed","rejected"]){ck(go(pending,at+1,{receipt:rec(status)}).state.phase==="pending","partial "+status);report.denials++;}
 edits.delete(cell);if(isPlatform&&p.intent.remove.some(a=>a.join(",")===cell))edits.set(cell,4);
 const rejected=go(pending,at+1,{receipt:rec("rejected")});ck(rejected.state.phase===(isPlatform&&state.index<0?"uninstalled":"ready"),"valid rejection");round(rejected.state);
 const retry=go(rejected.state,at+2,{type}),again=go(retry.state,at+2+s.warning,{type});ck(again.intent&&again.intent.id!==id,"fresh retry");round(again.state);
 for(const a of again.intent.remove)edits.set(a.join(","),0);if(isPlatform)for(const a of again.intent.place)edits.set(a.join(","),4);
 const done=go(again.state,at+3+s.warning,{receipt:{id:again.intent.id,status:"committed"}});ck(done.state.phase===(isPlatform?"ready":"retracted"),"settled");if(isPlatform)ck(done.state.index===next,"index");
 state=round(done.state);report.settled++;tick=at+4+s.warning;
 }
 report.traps++;
}
test('retracting stairs and moving platforms refuse partial receipts and recover bounded exact pending states',()=>{
 const m={initialRetract,advanceRetract,encodeRetractCheckpoint,restoreRetract,initialPlatform,advancePlatform,encodePlatformCheckpoint,restorePlatform};
 let stairs={traps:0,restores:0,denials:0,settled:0},platforms={traps:0,restores:0,denials:0,settled:0};
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v16"});for(const s of retractCatalog(b,f,bind))recover(m,s,"retract",stairs);for(const s of platformCatalog(b,f,bind))recover(m,s,"platform",platforms);}
 assert.deepEqual({stairs,platforms},{"stairs":{"traps":164,"restores":984,"denials":1476,"settled":164},"platforms":{"traps":160,"restores":5760,"denials":10080,"settled":1120}});
});