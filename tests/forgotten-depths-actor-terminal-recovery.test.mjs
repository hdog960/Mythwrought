import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as deceptions from '../src/forgotten-depths/deceptions.mjs';
import * as bridges from '../src/forgotten-depths/platforms-mimic-bridges.mjs';
function exercise(m,b,f,bind,report){
 const v=f.view(),rev=()=>"r",yes=()=>true,budget={live:0,awake:0,ids:[],occupied:[]},ck=(x,msg)=>{if(!x)throw Error(msg)},deny=fn=>{let fail=false;try{fn()}catch{fail=true}ck(fail,"denial");report.denials++};
 for(const s of m.deceptionCatalog(b,f,bind)){
 const keys=new Set((s.door??[]).map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?0:v.materialAt(...p)??8,own=(...p)=>keys.has(p.join(","))&&!removed.has(p.join(","))?"generated-ambush-door":"other",a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],go=(st,tick,receipt)=>m.advanceDeception(s,st,{...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,receipt},read,own,rev,yes,yes);
 const w=go(m.initialDeception(s),0);let t=s.warning,p=go(w.state,t);
 if(s.kind==="ambush-door"){ck(p.terrain,"door");for(const x of s.door)removed.add(x.join(","));p=go(p.state,++t,{...p.terrain,status:"committed",receiptId:"door"});p=go(p.state,++t);report.doors++;}else report.mimics++;
 ck(p.actor,"actor");const rejected=go(p.state,++t,{...p.actor,status:"rejected"}),retry=go(rejected.state,++t);ck(retry.actor.id!==p.actor.id,"retry");
 const rec={...retry.actor,status:"committed",receiptId:"actor"},done=go(retry.state,++t,rec),bytes=m.encodeDeceptionCheckpoint(s,done.state);
 ck(done.state.phase==="spent"&&JSON.stringify(m.restoreDeceptionWithReceipt(s,bytes,id=>id===rec.id?rec:null,yes))===JSON.stringify(done.state),"restore");report.restores++;
 for(const bad of [null,{...rec,id:p.actor.id},{...rec,actorId:"wrong"},{...rec,speciesId:"wrong"},{...rec,status:"rejected"}])deny(()=>m.restoreDeceptionWithReceipt(s,bytes,()=>bad,yes));
 deny(()=>m.restoreDeceptionWithReceipt(s,bytes,()=>rec,()=>false));
 }
 for(const s of m.mimicBridgeCatalog(b,f,bind)){
 const cells=new Set(s.walkway.deck.map(p=>p.join(","))),removed=new Set(),read=(...p)=>removed.has(p.join(","))?0:v.materialAt(...p)??8,own=(...p)=>removed.has(p.join(","))?"unmodified-air":cells.has(p.join(","))?"generated-deck":"other",p=s.walkway.deck[0],bodyBounds=[p[0]+.2,p[1]+1,p[2]+.2,p[0]+.8,p[1]+2.78,p[2]+.8],body=[s.walkway.x+1.5,s.walkway.y+1,s.walkway.z-3.5],go=(st,tick,receipt)=>m.advanceMimicBridge(s,st,{...s.identity,id:s.id,tick,revision:"r",bodyBounds,body,budget,receipt},read,own,rev,yes,yes);
 const w=go(m.initialMimicBridge(s),0),pending=go(w.state,45),deckRec={...pending.terrain,status:"committed",receiptId:"deck"};for(const x of s.walkway.deck)removed.add(x.join(","));
 const exposed=go(pending.state,46,deckRec),p1=go(exposed.state,47),reject=go(p1.state,48,{...p1.actor,status:"rejected"}),retry=go(reject.state,49),actorRec={...retry.actor,status:"committed",receiptId:"actor"},done=go(retry.state,50,actorRec);
 const bytes=m.encodeMimicBridgeCheckpoint(s,done.state),lookup=id=>id===deckRec.proposalId?deckRec:id===actorRec.id?actorRec:null;
 ck(done.state.actor.phase==="spent"&&JSON.stringify(m.restoreMimicBridgeWithReceipts(s,bytes,lookup,read,own,rev,yes))===JSON.stringify(done.state),"bridge restore");report.restores++;report.bridges++;
 for(const lookupBad of [id=>id===actorRec.id?actorRec:null,id=>id===deckRec.proposalId?deckRec:null,id=>id===deckRec.proposalId?{...deckRec,status:"rejected"}:actorRec,id=>id===deckRec.proposalId?deckRec:{...actorRec,id:p1.actor.id}])deny(()=>m.restoreMimicBridgeWithReceipts(s,bytes,lookupBad,read,own,rev,yes));
 deny(()=>m.restoreMimicBridgeWithReceipts(s,bytes,lookup,()=>4,own,rev,yes));deny(()=>m.restoreMimicBridgeWithReceipts(s,bytes,lookup,read,()=>"player-edit",rev,yes));deny(()=>m.restoreMimicBridgeWithReceipts(s,bytes,lookup,read,own,rev,()=>false));
 let n=0;deny(()=>m.restoreMimicBridgeWithReceipts(s,bytes,lookup,read,own,()=>++n===1?"r":"changed",yes));
 }
}
test('ambush mimic and bridge terminal recovery verifies owner receipts and collapsed deck',()=>{const m={...deceptions,...bridges},report={layouts:0,doors:0,mimics:0,bridges:0,restores:0,denials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v23"});exercise(m,b,f,bind,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"doors":173,"mimics":437,"bridges":83,"restores":693,"denials":4324});});