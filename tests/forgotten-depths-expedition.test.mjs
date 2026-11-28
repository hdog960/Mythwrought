import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {parseDungeonState} from '../src/forgotten-depths/state.mjs';
import {VoxelWorld} from '../src/voxel.mjs';
import {campSites,assessCamp} from '../src/forgotten-depths/camps.mjs';
import {secretCatalog,revealSecret} from '../src/forgotten-depths/secrets.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function campExercise(m,site,view,read,place){
 check(m.assessCamp(site,read).status==="unfinished","empty camp");
 for(const p of [...site.roof,...site.posts]){check(view.edit(...p,"place")==="delegate","place policy");place(...p,4);}
 check(m.assessCamp(site,read).sheltered,"constructed shelter");
 const p=site.roof[0];check(view.edit(...p,"mine",true)==="delegate","remove policy");place(...p,0);check(!m.assessCamp(site,read).sheltered,"removed roof");place(...p,4);
 const a=site.approach[0];place(...a,4);check(m.assessCamp(site,read).status==="obstructed","blocked access");place(...a,0);
 check(m.assessCamp(site,read).sheltered,"restored shelter");
 check(m.assessCamp(site,()=>undefined).status==="unknown","unknown source");
 return true;
}
function secretExercise(m,g,b,f){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v3"}),specs=m.secretCatalog(g,b,f),stairIds=f.gates.filter(q=>q.kind==="stair-hatch").map(q=>q.id);
 // Fixture represents already-qualified stair progress, not a new key authority.
 let s={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),openDoors:stairIds,discovered:g.rooms.filter(q=>!q.secret).map(q=>q.id)};
 const reader=()=>{const v=f.view(s.openDoors);return (...p)=>v.materialAt(...p)??8;};
 let opened=0,denied=0,physical=0;
 for(const p of specs){
  const event={dungeonId:g.dungeonId,layoutDigest:g.digest,edgeId:p.id,body:p.anchor.map((v,i)=>v+(i===1?0:.5))};
  const before=reader();
  check(m.revealSecret(g,b,f,s,binding,{...event,body:[0,999,0]},before).opened===false,"remote secret");denied++;
  check(m.revealSecret(g,b,f,s,binding,event,()=>undefined).opened===false,"unknown secret");denied++;
  const undiscovered={...s,discovered:s.discovered.filter(id=>id!==p.from)};
  check(!m.revealSecret(g,b,f,undiscovered,binding,event,before).opened,"undiscovered parent");denied++;
  const oneBlock=p.approach[0].join(",");
  check(!m.revealSecret(g,b,f,s,binding,event,(...a)=>a.join(",")===oneBlock?4:before(...a)).opened,"obstruction");denied++;
  check(!m.revealSecret(g,b,f,s,binding,{...event,layoutDigest:"wrong"},before).opened,"cross layout");denied++;
  const result=m.revealSecret(g,b,f,s,binding,event,before);
  check(result.opened,"secret opening "+JSON.stringify({p,result}));s=result.state;opened++;
  const open=f.view(s.openDoors);
  for(const a of p.gate.cells){check(open.cell(...a)===2&&open.edit(...a,"place")==="delegate","opened physical gate");physical++;}
  for(const other of specs.filter(q=>!s.openDoors.includes(q.id)))check(f.view(s.openDoors).cell(...other.gate.cells[0])===1,"unrelated gate opened");
  check(m.revealSecret(g,b,f,s,binding,event,reader()).reason==="already-open","repeat open");
  s=m.parseDungeonState(JSON.stringify({...s,discovered:[...s.discovered,p.to]}),binding.identity,binding.catalog);
  check(f.view(s.openDoors).cell(...p.gate.cells[0])===2,"serialized reopen");
 }
 return {opened,denied,physical};
}
test('expedition shelter uses original voxel edits and save bytes in detached natural-source fixture',()=>{const seen=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c||seen.has(c.floors))continue;seen.add(c.floors);const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view(),w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);const sites=campSites(b,f);assert.ok(sites.length);for(const site of sites.slice(0,3)){campExercise({assessCamp},site,v,w.get.bind(w),(...p)=>assert.ok(w.set(...p)));const save=w.save(),replay=new VoxelWorld(c.seed),fallback=replay.naturalAndLandmarkBlock.bind(replay);replay.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??fallback(...p);for(const row of save.edits)assert.ok(replay.set(...row));assert.deepEqual(replay.save(),save);assert.equal(assessCamp(site,replay.get.bind(replay)).sheltered,true);}}assert.equal(seen.size,5);});
test('secret doors open individually from reachable discovered parent, preserve physical and persisted gate state',()=>{const m={graphStateBinding,parseDungeonState,secretCatalog,revealSecret};let n=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);n+=secretExercise(m,g,b,f).opened;}assert.ok(n>0);});
