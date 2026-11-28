import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {bossArena,bossPath,environmentalCells} from '../src/forgotten-depths/bosses.mjs';
import {breakawayIntent} from '../src/forgotten-depths/structural-traps.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function exerciseNew(m,g,b,f,report){
 const binding=m.graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v8"}),p=m.bossArena(g,b,f,binding).plan,v=f.view(),read=(...a)=>v.materialAt(...a)??8;
 for(const move of p.patterns){
  const clear=m.environmentalCells(p,move,read);check(clear?.length>0,"clear environment");
  let found=false;
  for(const target of move.cells){const path=m.bossPath(p.type.id,p.room,target);const a=path.find(a=>a[0]!==target[0]||a[1]!==target[1]||a[2]!==target[2]);if(!a||read(...a)!==0||!clear.some(c=>c.every((n,i)=>n===target[i])))continue;
   const blocked=m.environmentalCells(p,move,(...c)=>c.every((n,i)=>n===a[i])?4:read(...c));
   check(blocked&&!blocked.some(c=>c.every((n,i)=>n===target[i])),"remote cover");found=true;break;
  }
  check(found,"missing counterplay "+p.type.id);report.remoteCover++;
 }
 for(const s of f.walkways){
  const readDeck=(...a)=>s.deck.some(p=>p.every((n,i)=>n===a[i]))?"generated-deck":"other";
  for(const a of s.deck)check(v.cell(...a)===1&&v.edit(...a,"mine")==="delegate"&&v.cell(a[0],a[1]-1,a[2])===2&&v.cell(a[0],a[1]-2,a[2])===1,"physical suspended deck");
  const [x,y,z]=s.deck[0],obs={id:s.id,tick:12,revision:"r",body:[x+.2,y+1,z+.2,x+.8,y+2.78,z+.8]},intent=m.breakawayIntent(s,obs,readDeck,()=>"r");
  check(intent?.remove.length===6,"deck removal proposal");
  check(!m.breakawayIntent(s,obs,()=>"player-owned",()=>"r"),"player bridge protected");
  check(!m.breakawayIntent(s,obs,readDeck,()=>"r2"),"stale deck");
  check(!m.breakawayIntent(s,{...obs,body:[x+.2,y+2,z+.2,x+.8,y+3.78,z+.8]},readDeck,()=>"r"),"no deck contact");
  report.walkways++;report.deckCells+=6;report.deckDenials+=3;
 }
}
test('boss propagation is blocked by remote construction and suspended decks propose generated-only removal',()=>{const m={graphStateBinding,bossArena,bossPath,environmentalCells,breakawayIntent},report={remoteCover:0,walkways:0,deckCells:0,deckDenials:0};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b);exerciseNew(m,g,b,f,report);}assert.equal(report.remoteCover,249);assert.ok(report.walkways>0);});
