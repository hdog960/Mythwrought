import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as traps from '../src/forgotten-depths/traps.mjs';
import {pressurePlateCatalog} from '../src/forgotten-depths/final-traps.mjs';
function qualify(m,s,identity,view,report,plate=false){
 const p=s.trigger[0],body=[p[0]+.2,p[1],p[2]+.2,p[0]+.8,p[1]+1.78,p[2]+.8],readCell=(...p)=>view.materialAt(...p)??8,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ck=(x,msg)=>{if(!x)throw Error(s.id+" "+msg)};
 const save=state=>{const a=m.restoreTrap(s,identity,m.encodeTrapCheckpoint(s,identity,state));ck(eq(a,state),"restore");report.restores++;return a;};
 const step=(state,tick,bodyValue=body,disarmed=false)=>m.advanceTrap(s,state,{tick,body:bodyValue,readCell,disarmed});
 const ready=save(m.initialTrapState()),w=step(ready,0),warning=save(w.state);ck(warning.phase==="warning","warning");
 const a=step(warning,s.timing.warning),active=save(a.state);ck(active.phase==="active","active");
 const next=step(active,active.until,null),cool=save(next.state);ck(cool.phase==="cooldown","cooldown");
 const reset=save(step(cool,cool.until,null).state);ck(reset.phase==="ready","ready");
 const disarmed=save(step(warning,1,body,true).state);ck(disarmed.phase==="disarmed"&&step(disarmed,2).exposure.length===0,"disarmed");
 const expired=step(warning,s.timing.warning+s.timing.active+s.timing.cooldown+1,null);ck(expired.state.phase==="ready"&&expired.exposure.length===0&&expired.cues.length===0,"missed ticks");report.denials++;
 const bytes=m.encodeTrapCheckpoint(s,identity,warning),raw=JSON.parse(bytes);
 const deny=fn=>{let failed=false;try{fn()}catch{failed=true}ck(failed,"denial");report.denials++};
 for(const patch of [x=>x.binding+="x",x=>x.state.until=x.state.tick,x=>x.state.until+=1000,x=>x.state.cycle=0,x=>x.state.tick=-2,x=>x.state.phase="ready",x=>x.state.extra=true]){
 const q=JSON.parse(bytes);patch(q);deny(()=>m.restoreTrap(s,identity,JSON.stringify(q)));}
 deny(()=>m.restoreTrap(s,{...identity,sourceVersion:identity.sourceVersion+"-other"},bytes));
 deny(()=>m.restoreTrap({...s,id:s.id+"-other"},identity,bytes));
 deny(()=>step(warning,warning.tick));
 if(plate)report.plates++;else report.traps++;
}
test('timed hazard checkpoints preserve valid phases and reject invalid clocks, identity and replay',()=>{
let report={layouts:0,traps:0,plates:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v20"}),v=f.view();for(const s of traps.trapCatalog(b,f))qualify(traps,s,bind.identity,v,report);for(const s of pressurePlateCatalog(b,f,bind))qualify(traps,s.linkedTrap,bind.identity,v,report,true);report.layouts++}
assert.deepEqual(report,{"layouts":83,"traps":500,"plates":36,"restores":3216,"denials":5896});
});