import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {compileDefeatProgression} from '../src/forgotten-depths/bosses.mjs';
import {compileRewardSites} from '../src/forgotten-depths/rewards.mjs';
function exercise(m,g,b,f,bind,report){
 const d=m.compileDefeatProgression(g,b,f,bind),rw=m.compileRewardSites(g,b,f,bind),yes=()=>true,ck=(v,msg)=>{if(!v)throw Error(msg)},deny=fn=>{let bad=false;try{fn()}catch{bad=true}ck(bad,"restore denial");report.denials++};
 const base={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id)},v=f.view(base.openDoors),read=(...p)=>v.materialAt(...p)??8,rev=()=>"r";
 ck(d.rows.length===bind.catalog.defeatedBosses.size,"coverage");
 for(const e of d.rows){
 const rec={operationId:d.operationId(e.id),encounterId:e.id,status:"committed",outcome:"defeated",actorIds:[...e.actorIds],tick:100,receiptId:"fixture:"+e.id};
 const reward=rw.rows.find(q=>q.defeat===e.id),p=reward.cell,event={...bind.identity,rewardId:reward.id,player:[p[0]+.5,p[1],p[2]+.5],revision:"r"};
 ck(!rw.proposal(base,event,read,rev).request,"premature reward");report.denials++;
 const result=d.reflect(base,e.id,rec,yes);ck(result.changed,"reflect");
 const restored=d.restore(JSON.parse(JSON.stringify(result.state)),id=>id===rec.operationId?rec:null,yes);ck(restored.defeatedBosses.includes(e.id),"restore");report.restores++;
 for(const bad of [null,{...rec,status:"rejected"},{...rec,operationId:"wrong"},{...rec,actorIds:[]},{...rec,actorIds:["wrong"]},{...rec,tick:-1},{...rec,outcome:"escaped"}])deny(()=>d.restore(restored,()=>bad,yes));
 deny(()=>d.restore(restored,()=>rec,()=>false));deny(()=>d.restore({...restored,discovered:restored.discovered.filter(id=>id!==e.roomId)},()=>rec,yes));
 ck(!d.reflect(restored,e.id,rec,yes).changed,"duplicate");report.denials++;
 ck(!d.reflect(base,e.id,rec,()=>false).changed,"unverified");report.denials++;
 const claim=rw.proposal(restored,event,read,rev).request;ck(claim,"reward proposal");const rr={...claim,status:"committed",receiptId:"claim"},a=rw.reflectCommitted(restored,reward.id,rr,yes);ck(a.changed,"claim reflect");const recovered=rw.restore(d.restore(a.state,()=>rec,yes),()=>rr,yes);ck(recovered.claimedRewards.includes(reward.id),"composed");report.composed++;
 report[e.kind==="boss"?"bosses":"minibosses"]++;
 }
}
test('historical boss and miniboss defeat receipts gate reward recovery',()=>{const m={compileDefeatProgression,compileRewardSites},report={layouts:0,bosses:0,minibosses:0,restores:0,denials:0,composed:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v25"});exercise(m,g,b,f,bind,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"bosses":83,"minibosses":366,"restores":449,"denials":5388,"composed":449});});