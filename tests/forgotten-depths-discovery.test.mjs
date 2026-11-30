import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {parseDungeonState} from '../src/forgotten-depths/state.mjs';
import {secretCatalog} from '../src/forgotten-depths/secrets.mjs';
import {compileDiscovery} from '../src/forgotten-depths/discovery.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function discoveryExercise(m,g,b,f,report,full){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v7"}),d=m.compileDiscovery(g,b,f,binding),rooms=new Map(b.rooms.map(q=>[q.id,q])),rev=()=>"r1",verify=()=>true;
 let s={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]]))};
 const read=(...p)=>f.view(s.openDoors).materialAt(...p)??8;
 // Use one view per transition; only generated cube material fixtures.
 function discover(id,from,edge){
  const q=rooms.get(id),event={...binding.identity,roomId:id,fromRoom:from,edgeId:edge?.id,kind:from===null?"cave-entry":"room-entry",body:[q.x+.5,q.y+1,q.z+.5],revision:"r1"},v=f.view(s.openDoors),reader=(...p)=>v.materialAt(...p)??8;
  const invoke=(e=event,r=reader,rv=rev,w=verify)=>d.transition(s,e,r,rv,w);
  check(!invoke(event,reader,rev,()=>false).discovered,"unverified");check(!invoke({...event,body:[q.x,999,q.z]}).discovered,"remote");check(!invoke(event,()=>4).discovered,"body blocked");check(!invoke(event,reader,()=>"r2").discovered,"stale");report.denials+=4;
  const result=invoke();check(result.discovered,"discovery "+id+" "+result.reason);s=result.state;report.discoveries++;if(result.landmark)report.landmarks++;
  check(!d.transition(s,event,reader,rev,verify).discovered,"duplicate");report.denials++;
  const map=d.mapDescriptors(s,q.floor),known=new Set(s.discovered);check(map.rooms.every(r=>known.has(r.id))&&map.links.every(e=>known.has(e.from)&&known.has(e.to)),"map leak");check(map.rooms.some(r=>r.id===id),"missing map room");report.maps++;
 }
 check(d.mapDescriptors(s,0).rooms.length===0,"empty map");discover(g.entrance,null,null);
 if(full){
  // Traversal receipts are fixture-authorized; keys/puzzles simulated as already resolved at discovered rooms, no actual key or puzzle engine.
  let changed=true;const keyBy=new Map(g.keys.map(k=>[k.id,k])),secretBy=new Map(m.secretCatalog(g,b,f).map(q=>[q.id,q]));
  while(changed){changed=false;const known=new Set(s.discovered);
   for(const e of g.edges){let from=known.has(e.a)?e.a:known.has(e.b)?e.b:null;if(!from)continue;const to=from===e.a?e.b:e.a;if(known.has(to))continue;
    if(e.kind==="stair"&&!s.openDoors.includes(e.id)){const k=keyBy.get(e.keyId);if(!known.has(k.room))continue;s=d.integrity({...s,openDoors:[...s.openDoors,e.id]});}
    if(e.kind==="hidden"&&!s.openDoors.includes(e.id)){const spec=secretBy.get(e.id);if(!known.has(spec.from))continue;if(spec.requiredPuzzle&&!s.solvedPuzzles.includes(spec.requiredPuzzle))s=d.integrity({...s,solvedPuzzles:[...s.solvedPuzzles,spec.requiredPuzzle]});s=d.integrity({...s,openDoors:[...s.openDoors,e.id]});}
    discover(to,from,e);known.add(to);changed=true;
   }
  }
  check(s.discovered.length===g.rooms.length,"complete discovery");report.fullLayouts++;
  const restored=d.integrity(m.parseDungeonState(JSON.stringify(s),binding.identity,binding.catalog));check(JSON.stringify(restored)===JSON.stringify(s),"reload");
  const rejects=[{...s,discovered:s.discovered.filter(id=>id!==g.entrance)},{...s,openDoors:[]},{...s,claimedRewards:[`reward:${g.boss}`]},{...s,discovered:[g.entrance],solvedPuzzles:[...binding.catalog.solvedPuzzles].slice(0,1)}];
  for(const x of rejects){let rejected=false;try{d.integrity(x);}catch{rejected=true;}check(rejected,"invalid saved progression");report.integrityDenials++;}
 }
}
test('physical discovery, discovered-only floor descriptors and strict progression restore',()=>{const m={graphStateBinding,compileDiscovery,parseDungeonState,secretCatalog},report={layouts:0,discoveries:0,maps:0,denials:0,landmarks:0,fullLayouts:0,integrityDenials:0},floors=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),full=!floors.has(c.floors);if(full)floors.add(c.floors);discoveryExercise(m,g,b,f,report,full);report.layouts++;}assert.equal(report.fullLayouts,5);assert.equal(report.integrityDenials,20);assert.equal(report.maps,report.discoveries);});
