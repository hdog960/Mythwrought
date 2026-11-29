// AU9 actual generated layout/encounter composition; controlled owner, no natural placement.
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {compileEncounters} from '../src/forgotten-depths/encounters.mjs';
import {bossArena} from '../src/forgotten-depths/bosses.mjs';
import {createDungeonDrawProjection} from '../src/forgotten-depths/draw-projection.mjs';
let checks=0;const ok=(v,msg)=>{checks++;if(!v)throw Error(checks+': '+msg);};
let selected;
outer:for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){
 const c=candidateForRegion(seed,rx,rz);if(!c)continue;
 const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),binding=graphStateBinding(g,{profile:'uni-fixture',sourceVersion:'fd-v5'});
 const state={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id)};
 const encounters=compileEncounters(g,b,f,binding),arena=bossArena(g,b,f,binding),v=f.view(state.openDoors),read=(...p)=>v.materialAt(...p)??8,rev=()=> 'r1';
 const o={...binding.identity,revision:'r1',live:0,awake:0,existingIds:[],occupied:[]};
 for(const e of encounters.rows){const q=b.rooms.find(q=>q.id===e.roomId),p=encounters.propose(state,{...o,roomId:q.id,player:[q.x+.5,q.y+1,q.z+.5]},read,rev);
  const bp=arena.admission(state,{...o,player:[arena.plan.center[0]+6,arena.plan.center[1],arena.plan.center[2]]},read,rev);
  if(p.requests.length&&bp.request){selected={g,b,f,binding,state,encounters,arena,regular:p.requests[0],boss:bp.request,seed,rx,rz};break outer;}
 }
}
ok(selected,'generated encounter and boss found');
const {g,binding,encounters,arena,regular,boss}=selected,scope={...binding.identity,generation:'fixture-generation'};
ok(regular.id.startsWith(g.dungeonId+'/'+g.digest+'/'),'regular stable ID');ok(boss.id===arena.plan.actorId,'boss stable ID');
let revision='r1',frame={...scope,authorized:true,active:true,revision,actors:[]};
const draw=createDungeonDrawProjection({scope,encounters,bossPlan:arena.plan,readOwnerFrame:()=>frame,readRevision:()=>revision});
ok(draw().length===0,'proposals alone do not render');
frame.actors=[regular,boss];ok(draw().length===0,'uncommitted raw proposals denied');
const actor=(q,modelId)=>({id:q.id,encounterId:q.encounterId,modelId,revision,admitted:true,resident:true,position:[...q.center],velocity:[0,0,0],yaw:0,state:'active',visual:'prepare-attack'});
const a=actor(regular,regular.speciesId),z=actor(boss,boss.archetype);
frame.actors=[a,z];const projected=draw();ok(projected.length===2,'both controlled owner-admitted actors');
ok(projected[0].species.id===regular.speciesId&&projected[1].species.id===boss.archetype,'canonical model mapping');
ok(projected[0].position.every((v,i)=>v===regular.center[i]),'regular socket preserved');
ok(projected[1].position.every((v,i)=>v===boss.center[i]),'boss socket preserved');
revision='r2';ok(draw().length===0,'stale source denied');revision='r1';
frame.actors=[{...a,modelId:z.modelId},z];ok(draw().length===0,'cross-model spoof denied');
frame.actors=[{...a,state:'removed'},z];ok(draw().length===1&&draw()[0].id===z.id,'removed actor excluded');
frame.actors=[a,z];frame.generation='other';ok(draw().length===0,'wrong generation denied');
console.log('AU9 generated encounter projection:',checks,JSON.stringify({seed:selected.seed,rx:selected.rx,rz:selected.rz,dungeon:g.dungeonId,projected}));
