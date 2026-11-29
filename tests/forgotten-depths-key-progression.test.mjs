import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding,reachGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {compileKeyProgression} from '../src/forgotten-depths/key-progression.mjs';
function exercise(m,c,report){
 const g=m.buildGraph(c),b=m.buildDungeonGeometry(c,g),f=m.furnishDungeon(b),bind=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v15"}),kp=m.compileKeyProgression(g,b,f,bind);
 const ck=(v,msg)=>{if(!v)throw Error(msg)},rev=()=>"r1",verify=()=>true,receipts=new Map();
 let s={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]]))},v=f.view(),read=(...a)=>v.materialAt(...a)??8;
 function receipt(req,extra={}){return {...req,receiptId:"fixture:"+req.kind+":"+req.keyId,status:"committed",...extra}}
 const denied=fn=>{let failed=false;try{fn()}catch{failed=true}ck(failed,"expected restore denial");report.recoveryDenials++};
 for(const row of kp.rows){
  report.keys++;
  s={...s,discovered:[...m.reachGraph(g,{keys:kp.rows.filter(r=>s.openDoors.includes(r.gateId)).map(r=>r.keyId)}).rooms]};
  const body=cell=>[cell[0]+.5,cell[1],cell[2]+.5],ev={kind:"key",keyId:row.keyId,scope:kp.scope,revision:"r1",body:body(row.keyCell)};
  const prop=(e=ev,rd=read,rv=rev,vo=verify)=>kp.proposal(s,e,rd,rv,vo);
  for(const result of [prop({...ev,body:[0,999,0]}),prop(ev,read,rev,()=>false),prop({...ev,scope:[]}),prop(ev,()=>4),prop(ev,read,()=>"r2")]){ck(!result.request,"key denial");report.denials++}
  const k=prop().request;ck(k,"key proposal");const kr=receipt(k);ck(prop().request.operationId===k.operationId,"stable key operation");
  const he={kind:"hatch",gateId:row.gateId,scope:kp.scope,revision:"r1",body:body(row.hatchCell)};
  const hatch=(k=kr,vr=verify)=>kp.proposal(s,he,read,rev,verify,k,vr);
  for(const result of [hatch(null),hatch({...kr,keyId:"wrong"}),hatch(kr,()=>false)]){ck(!result.request,"hatch denial");report.denials++}
  const h=hatch().request;ck(h,"hatch proposal");const hr=receipt(h,{settledRevision:"r1"}),opened=f.view([...s.openDoors,row.gateId]),openRead=(...a)=>opened.materialAt(...a)??8;
  const reflect=(k=kr,h=hr,rd=openRead,rv=rev,vr=verify)=>kp.reflectHatch(s,row.gateId,k,h,rd,rv,vr);
  for(const result of [reflect(kr,hr,read),reflect(kr,{...hr,keyReceiptId:"wrong"}),reflect(kr,hr,openRead,()=>"r2"),reflect(kr,hr,openRead,rev,()=>false),reflect({...kr,scope:[]})]){ck(!result.changed,"reflect denial");report.denials++}
  const a=reflect();ck(a.changed,"reflect");receipts.set(k.operationId,kr);receipts.set(h.operationId,hr);
  const raw=JSON.parse(JSON.stringify(a.state)),lookup=id=>receipts.get(id);
  denied(()=>kp.restore(raw,id=>id===h.operationId?null:lookup(id),openRead,rev,verify));
  denied(()=>kp.restore(raw,id=>id===h.operationId?{...hr,keyReceiptId:"wrong"}:lookup(id),openRead,rev,verify));
  denied(()=>kp.restore(raw,lookup,read,rev,verify));denied(()=>kp.restore(raw,lookup,openRead,rev,()=>false));
  let n=0;denied(()=>kp.restore(raw,lookup,openRead,()=>String(++n),verify));
  s=kp.restore(raw,lookup,openRead,()=>"r2",verify);v=opened;report.reflections++;report.restores++;
  ck(!kp.reflectHatch(s,row.gateId,kr,hr,openRead,rev,verify).changed,"duplicate");report.denials++;
 }
 report.layouts++;
}
test('physical key and hatch observations, owner receipt reflection and strict recovery',()=>{
 const m={buildGraph,graphStateBinding,reachGraph,buildDungeonGeometry,furnishDungeon,compileKeyProgression};
 const report={layouts:0,keys:0,reflections:0,denials:0,restores:0,recoveryDenials:0};
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(c)exercise(m,c,report);}
 assert.deepEqual(report,{"layouts":83,"keys":349,"reflections":349,"denials":4886,"restores":349,"recoveryDenials":1745});
});