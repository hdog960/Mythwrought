import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {parseDungeonState} from '../src/forgotten-depths/state.mjs';
import {compileRewardSites} from '../src/forgotten-depths/rewards.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function exerciseRewards(m,g,b,f,report){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v6"}),plan=m.compileRewardSites(g,b,f,binding),v=f.view(f.gates.map(x=>x.id)),read=(...p)=>v.materialAt(...p)??8,rev=()=>"r1";
 let state={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:g.rooms.map(x=>x.id),openDoors:f.gates.map(x=>x.id),defeatedBosses:[...binding.catalog.defeatedBosses]};
 check(plan.rows.length===binding.catalog.claimedRewards.size,"reward coverage");
 for(const q of plan.rows){
  check(/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/.test(q.claimId)&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/.test(q.seed),"LR token grammar");
  check(!report.keys.has(q.claimId),"claim collision across layouts");report.keys.add(q.claimId);report.refs.add(q.sourceRef);report.kinds[q.kind]=(report.kinds[q.kind]||0)+1;
  const event={...binding.identity,rewardId:q.id,player:[q.cell[0]+.5,q.cell[1],q.cell[2]+.5],revision:"r1"},propose=(s=state,e=event,r=read,rv=rev)=>plan.proposal(s,e,r,rv);
  const result=propose();check(result.request?.claimId===q.claimId,"valid source "+q.id);
  check(JSON.stringify(result.request)===JSON.stringify(propose().request),"repeat deterministic");
  check(!propose(state,{...event,player:[0,999,0]}).request,"remote");
  check(!propose(state,{...event,profile:"wrong"}).request,"cross profile");
  check(!propose(state,event,()=>4).request,"blocked by construction");
  check(!propose(state,event,()=>undefined).request,"unknown source");
  check(!propose({...state,discovered:state.discovered.filter(id=>id!==q.roomId)}).request,"undiscovered");
  check(!propose(state,event,read,()=>"r2").request,"stale");
  if(q.defeat)check(!propose({...state,defeatedBosses:state.defeatedBosses.filter(id=>id!==q.defeat)}).request,"before defeat");
  const receipt={claimId:q.claimId,fullKey:q.fullKey,sourceRef:q.sourceRef,receiptId:"fixture-receipt",status:"committed"};
  check(!plan.reflectCommitted(state,q.id,receipt,()=>false).changed,"unverified");
  check(!plan.reflectCommitted(state,q.id,{...receipt,fullKey:"wrong"},()=>true).changed,"wrong receipt identity");
  const done=plan.reflectCommitted(state,q.id,receipt,()=>true);check(done.changed,"reflect");state=m.parseDungeonState(JSON.stringify(done.state),binding.identity,binding.catalog);
  check(!propose().request,"reload replay");check(!plan.reflectCommitted(state,q.id,receipt,()=>true).changed,"duplicate receipt");report.claims++;report.denials+=10+(q.defeat?1:0);
 }
 const alternate=m.compileRewardSites(g,b,f,m.graphStateBinding(g,{profile:"other-world",sourceVersion:"fd-v6"}));
 check(alternate.rows.every((q,i)=>q.claimId!==plan.rows[i].claimId),"profile separation");report.separated+=alternate.rows.length;
}
test('dungeon reward sources preserve stable claim identities and reflect only owner-committed receipts',()=>{const m={graphStateBinding,compileRewardSites,parseDungeonState},report={layouts:0,keys:new Set(),refs:new Set(),kinds:{},claims:0,denials:0,separated:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);exerciseRewards(m,g,b,f,report);report.layouts++;}assert.equal(report.keys.size,report.claims);assert.equal(report.separated,report.claims);assert.equal(Object.keys(report.kinds).length,4);});
