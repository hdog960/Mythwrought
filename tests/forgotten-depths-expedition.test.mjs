import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {parseDungeonState} from '../src/forgotten-depths/state.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {VoxelWorld,collides} from '../src/voxel.mjs';
import {campSites,assessCamp} from '../src/forgotten-depths/camps.mjs';
import {secretCatalog,revealSecret,commitPuzzleSolution} from '../src/forgotten-depths/secrets.mjs';
import {puzzleCatalog,initialPuzzleState} from '../src/forgotten-depths/puzzles.mjs';
function solveLinked(m,g,b,f,s,binding,id){
 const p=m.puzzleCatalog(b,f).find(p=>p.id===id);let progress=m.initialPuzzleState(p),result;
 function invoke(event,reader){result=m.commitPuzzleSolution(g,b,f,s,binding,id,progress,{...event,expectedRevision:progress.revision},reader);s=result.state;progress=result.progress;}
 const clear=()=>0,interact=i=>({type:"interact",station:p.stations[i].id,body:p.stations[i].cell.map((v,j)=>v+(j===1?0:.5))});
 if(p.kind==="weighted-pedestals"){invoke({type:"inspect-weights",body:[p.stations[1].cell[0]+.5,p.stations[1].cell[1],p.stations[0].cell[2]+.5]},(...a)=>p.target.slice(0,2).some(i=>p.stations[i].cell.every((v,j)=>v===a[j]))?4:0);}
 else if(p.kind==="rune-sequence"){for(const i of p.target)invoke(interact(i),clear);}
 else if(p.kind==="paired-switches"){const i=p.target.indexOf(1);invoke(interact(i),clear);invoke(interact((i+1)%4),clear);}
 else for(let i=0;i<4&&!progress.solved;i++)for(let k=0;k<p.target[i]&&!progress.solved;k++)invoke(interact(i),clear);
 check(progress.solved&&s.solvedPuzzles.includes(id),"linked puzzle not solved");return s;
}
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
 let opened=0,denied=0,physical=0,linked=0;
 for(const p of specs){
  const event={dungeonId:g.dungeonId,layoutDigest:g.digest,edgeId:p.id,body:p.anchor.map((v,i)=>v+(i===1?0:.5))};
  const before=reader();
  if(p.requiredPuzzle&&!s.solvedPuzzles.includes(p.requiredPuzzle)){check(m.revealSecret(g,b,f,s,binding,event,before).reason==='puzzle-locked','locked puzzle gate');s=solveLinked(m,g,b,f,s,binding,p.requiredPuzzle);linked++;}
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
 return {opened,denied,physical,linked};
}
test('expedition shelter uses original voxel edits and save bytes in detached natural-source fixture',()=>{const seen=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c||seen.has(c.floors))continue;seen.add(c.floors);const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view(),w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);const sites=campSites(b,f);assert.ok(sites.length);for(const site of sites.slice(0,3)){campExercise({assessCamp},site,v,w.get.bind(w),(...p)=>assert.ok(w.set(...p)));const save=w.save(),replay=new VoxelWorld(c.seed),fallback=replay.naturalAndLandmarkBlock.bind(replay);replay.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??fallback(...p);for(const row of save.edits)assert.ok(replay.set(...row));assert.deepEqual(replay.save(),save);assert.equal(assessCamp(site,replay.get.bind(replay)).sheltered,true);}}assert.equal(seen.size,5);});
test('secret doors open individually from reachable discovered parent, preserve physical and persisted gate state',()=>{const m={graphStateBinding,parseDungeonState,secretCatalog,revealSecret,commitPuzzleSolution,puzzleCatalog,initialPuzzleState};let n=0,linked=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);const a=secretExercise(m,g,b,f);n+=a.opened;linked+=a.linked;}assert.ok(n>0&&linked>0);});

function campWalk(site,reader,stepPlayer,collides){
 const [x,y,z]=site.center,sign=Math.sign(x-site.approach[0][0]);let frames=0;
 function run(start,target,dir){const p={x:start,z:z+.5,feet:y,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};if(collides(reader,p.x,p.feet,p.z))throw Error("camp start collides");for(let n=0;n<180;n++){stepPlayer(reader,p,{strafe:dir,forward:0,jump:false},1/60);frames++;if(collides(reader,p.x,p.feet,p.z))throw Error("camp clipping");if((p.x-target)*dir>=0)return;}throw Error("camp route not reached");}
 run(x+.5-2*sign,x+.5,sign);run(x+.5,x+.5-2*sign,-sign);return frames;
}
test('original controller enters and leaves built shelters without clipping',()=>{const seen=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c||seen.has(c.floors))continue;seen.add(c.floors);const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),v=f.view(),w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);for(const site of campSites(b,f).slice(0,3)){for(const p of [...site.roof,...site.posts])assert.ok(w.set(...p,4));assert.ok(campWalk(site,w,stepPlayer,collides)>0);}}assert.equal(seen.size,5);});
