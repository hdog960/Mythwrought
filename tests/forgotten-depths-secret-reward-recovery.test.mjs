import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {compileSecretProgression} from '../src/forgotten-depths/secrets.mjs';
import {compileRewardSites} from '../src/forgotten-depths/rewards.mjs';
import {statueCatalog,advanceStatue} from '../src/forgotten-depths/final-traps.mjs';
import {initialDeception,encodeDeceptionCheckpoint,restoreDeceptionWithReceipt} from '../src/forgotten-depths/deceptions.mjs';
test('secret gate and reward recovery requires durable receipts and settled geometry',()=>{
 let doors=0,claims=0,composed=0;
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){
 const c=candidateForRegion(seed,rx,rz);if(!c)continue;
 const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v22"}),secrets=compileSecretProgression(g,b,f,bind),rewards=compileRewardSites(g,b,f,bind),rev=()=>"r",yes=()=>true;
 const baseline={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id),solvedPuzzles:[...bind.catalog.solvedPuzzles],defeatedBosses:[...bind.catalog.defeatedBosses]};
 const open=f.view(baseline.openDoors),opened=(...p)=>open.materialAt(...p)??8;
 for(const row of secrets.rows){
 const s={...baseline,openDoors:baseline.openDoors.filter(id=>id!==row.id)},v=f.view(s.openDoors),read=(...p)=>v.materialAt(...p)??8,p=row.anchor,event={...bind.identity,edgeId:row.id,body:[p[0]+.5,p[1],p[2]+.5],revision:"r"},req=secrets.proposal(s,event,read,rev,yes).request;
 assert.ok(req);assert.equal(secrets.proposal(s,{...event,sourceVersion:"wrong"},read,rev,yes).request,null);assert.equal(secrets.proposal(s,event,read,rev,()=>false).request,null);
 const rec={...req,status:"committed",receiptId:"fixture:"+row.id,settledRevision:"r"};
 assert.equal(secrets.reflect(s,row.id,rec,read,rev,yes).changed,false);
 assert.equal(secrets.reflect(s,row.id,{...rec,operationId:"wrong"},opened,rev,yes).changed,false);
 const a=secrets.reflect(s,row.id,rec,opened,rev,yes);assert.ok(a.changed);
 const receipts=new Map(secrets.rows.map(q=>[secrets.operationId(q.id),{operationId:secrets.operationId(q.id),scope:req.scope,edgeId:q.id,status:"committed",receiptId:"fixture:"+q.id,settledRevision:"r"}]));
 const restored=secrets.restore(JSON.parse(JSON.stringify(a.state)),id=>receipts.get(id),opened,rev,yes);
 assert.throws(()=>secrets.restore(restored,id=>id===req.operationId?undefined:receipts.get(id),opened,rev,yes));assert.throws(()=>secrets.restore(restored,id=>receipts.get(id),read,rev,yes));
 assert.equal(secrets.reflect(restored,row.id,rec,opened,rev,yes).changed,false);doors++;
 const reward=rewards.rows.find(q=>q.roomId===row.to);
 if(reward){const e={...bind.identity,rewardId:reward.id,player:[reward.cell[0]+.5,reward.cell[1],reward.cell[2]+.5],revision:"r"},claim=rewards.proposal(restored,e,opened,rev).request;assert.ok(claim);const receipt={...claim,status:"committed",receiptId:"claim:"+reward.id},settled=rewards.reflectCommitted(restored,reward.id,receipt,yes);assert.ok(settled.changed);assert.ok(rewards.restore(settled.state,id=>id===reward.claimId?receipt:null,yes).claimedRewards.includes(reward.id));composed++;}
 }
 for(const row of rewards.rows){
 const event={...bind.identity,rewardId:row.id,player:[row.cell[0]+.5,row.cell[1],row.cell[2]+.5],revision:"r"},req=rewards.proposal(baseline,event,opened,rev).request;assert.ok(req);
 const rec={...req,status:"committed",receiptId:"fixture:"+row.id},a=rewards.reflectCommitted(baseline,row.id,rec,yes);assert.ok(a.changed);
 const restored=rewards.restore(JSON.parse(JSON.stringify(a.state)),id=>id===row.claimId?rec:null,yes);
 for(const q of [null,{...rec,fullKey:"wrong"},{...rec,status:"rejected"}])assert.throws(()=>rewards.restore(restored,()=>q,yes));
 assert.throws(()=>rewards.restore(restored,()=>rec,()=>false));assert.throws(()=>rewards.restore({...restored,discovered:restored.discovered.filter(id=>id!==row.roomId)},()=>rec,yes));
 assert.equal(rewards.reflectCommitted(restored,row.id,rec,yes).changed,false);claims++;
 }
 }assert.deepEqual({doors,claims,composed},{doors:865,claims:1825,composed:865});
});
test('statue terminal recovery requires matching verified admission',()=>{
 let n=0;
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){
 const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v22"}),v=f.view();
 for(const s of statueCatalog(b,f,bind)){const a=s.approach,body=[a[0]+.5,a[1],a[2]+.5],read=(...p)=>v.materialAt(...p)??8,rev=()=>"r",yes=()=>true,budget={live:0,awake:0,ids:[],occupied:[]},go=(state,tick,receipt)=>advanceStatue(s,state,{...s.identity,id:s.id,type:"inspect",tick,body,revision:"r",budget,receipt},read,()=>"other",rev,yes,yes);
 const w=go(initialDeception(s),0),p=go(w.state,s.warning);assert.ok(p.actor);
 const rec={...p.actor,status:"committed",receiptId:"fixture:"+s.id},done=go(p.state,s.warning+1,rec);assert.equal(done.state.phase,"spent");const bytes=encodeDeceptionCheckpoint(s,done.state);
 assert.deepEqual(restoreDeceptionWithReceipt(s,bytes,id=>id===rec.id?rec:null,yes),done.state);
 for(const bad of [null,{...rec,actorId:"wrong"},{...rec,speciesId:"wrong"},{...rec,status:"rejected"}])assert.throws(()=>restoreDeceptionWithReceipt(s,bytes,()=>bad,yes));
 assert.throws(()=>restoreDeceptionWithReceipt(s,bytes,()=>rec,()=>false));n++;
 }}assert.equal(n,170);
});