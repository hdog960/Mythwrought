import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {FD_SPECIES,compileEncounters} from '../src/forgotten-depths/encounters.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function exercise(m,g,b,f,report){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v4"}),s={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),openDoors:f.gates.map(q=>q.id),discovered:g.rooms.map(q=>q.id)};
 const plan=m.compileEncounters(g,b,f,binding),v=f.view(s.openDoors),read=(...p)=>v.materialAt(...p)??8;
 const rows=plan.rows,ids=new Set(),selected=new Set();
 for(const e of rows){
  report.encounters++;if(e.kind==="miniboss")report.minibosses++;
  check(!ids.has(e.id),"duplicate encounter");ids.add(e.id);
  for(const member of e.members){check(!ids.has(member.id),"duplicate member");ids.add(member.id);report.members++;report.species.add(member.speciesId);report.sockets+=member.sockets.length;
   if(!report.checkedSpecies.has(member.speciesId)){selected.add(e.id);report.checkedSpecies.add(member.speciesId);}
  }
 }
 if(rows.length)selected.add(rows[0].id);
 const mini=rows.find(e=>e.kind==="miniboss");if(mini)selected.add(mini.id);
 for(const e of rows.filter(e=>selected.has(e.id))){
  const q=b.rooms.find(q=>q.id===e.roomId),o={...binding.identity,revision:"r1",roomId:q.id,player:[q.x+.5,q.y+1,q.z+.5],live:0,awake:0,existingIds:[],occupied:[]};
  const propose=(obs=o,reader=read,rev=()=>"r1",state=s)=>plan.propose(state,obs,reader,rev),p=propose();check(p.requests.length>0,"no socket "+e.id);report.requests+=p.requests.length;report.sampled++;
  const owners=(n,a)=>({...o,live:n,awake:a,existingIds:Array.from({length:n},(_,i)=>"other"+i),occupied:Array.from({length:n},(_,i)=>[i,0,0,i+.5,1,1])});
  check(!propose(owners(32,8)).requests.length,"global cap");check(!propose(owners(8,8)).requests.length,"awake cap");check(propose(owners(31,7)).requests.length===1,"one remaining");
  check(!propose(o,()=>undefined).requests.length,"unknown");check(!propose(o,()=>4).requests.length,"obstruction");
  check(!propose({...o,player:[q.x,256,q.z]}).requests.length,"remote");
  check(!propose(o,read,()=>"r1",{...s,discovered:s.discovered.filter(id=>id!==q.id)}).requests.length,"undiscovered");
  const prior=e.members.map(member=>`${g.dungeonId}/${g.digest}/${member.id}`);check(!propose({...owners(prior.length,prior.length),existingIds:prior}).requests.length,"duplicate");
  let i=0;check(!propose(o,read,()=>i++?"r2":"r1").requests.length,"stale");
  check(!propose({...o,live:1,awake:1}).requests.length,"missing owner identities");
  report.denials+=9;report.oneSlot++;
  if(e.kind==="miniboss"){check(!propose(o,read,()=>"r1",{...s,defeatedBosses:[e.id]}).requests.length,"defeat");report.defeatDenials++;}
 }
}
test('generated dungeon encounter content and bounded owner admission proposals',()=>{const m={graphStateBinding,compileEncounters},report={layouts:0,encounters:0,minibosses:0,members:0,sockets:0,species:new Set(),checkedSpecies:new Set(),sampled:0,requests:0,denials:0,oneSlot:0,defeatDenials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);exercise(m,g,b,f,report);report.layouts++;}assert.equal(FD_SPECIES.length,20);assert.equal(report.species.size,20);assert.equal(new Set(FD_SPECIES.map(c=>c.ability)).size,20);assert.ok(report.minibosses>0&&report.requests>0);});
