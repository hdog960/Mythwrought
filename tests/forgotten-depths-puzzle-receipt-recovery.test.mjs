import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import * as puzzles from '../src/forgotten-depths/puzzles.mjs';
import * as secrets from '../src/forgotten-depths/secrets.mjs';
function exercise(m,g,b,f,bind,report){
 const yes=()=>true,ck=(x,msg)=>{if(!x)throw Error(msg)},deny=fn=>{let failed=false;try{fn()}catch{failed=true}ck(failed,"denial");report.denials++};
 const baseline={schema:1,...bind.identity,...Object.fromEntries(Object.keys(bind.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id)};
 const v=f.view(baseline.openDoors);
 for(const p of m.puzzleCatalog(b,f)){
 let progress=m.initialPuzzleState(p),s=baseline,weights=new Set(),read=(...a)=>weights.has(a.join(","))?3:v.materialAt(...a)??8;
 const go=e=>{const q=m.commitPuzzleSolution(g,b,f,s,bind,p.id,progress,{...e,expectedRevision:progress.revision},read);progress=q.progress;s=q.state;ck(q.reason==="progress"||q.reason==="solved",p.kind+" "+q.reason)};
 const interact=i=>{const a=p.stations[i];go({type:"interact",station:a.id,body:[a.cell[0]+.5,a.cell[1],a.cell[2]+.5]})};
 if(p.kind==="rune-sequence")p.target.forEach(interact);
 else if(p.kind==="dial-alignment"){p.target.forEach((n,i)=>{for(let j=0;j<n;j++)interact(i)})}
 else if(p.kind==="paired-switches"){let mask=-1;for(let k=0;k<16;k++){const a=[0,0,0,0];for(let i=0;i<4;i++)if(k&(1<<i)){a[i]^=1;a[(i+1)%4]^=1}if(a.every((n,i)=>n===p.target[i])){mask=k;break}}ck(mask>=0,"switch solution");for(let i=0;i<4;i++)if(mask&(1<<i))interact(i);}
 else{for(const i of p.target.slice(0,2))weights.add(p.stations[i].cell.join(","));const q=b.rooms.find(q=>q.id===p.roomId);go({type:"inspect-weights",body:[q.x+.5,q.y+1,q.z+.5]});}
 ck(progress.solved&&s.solvedPuzzles.includes(p.id),"solved");const rec={identity:bind.identity,puzzleId:p.id,status:"committed",receiptId:"fixture:"+p.id,progress};
 const lookup=(id,k)=>JSON.stringify(id)===JSON.stringify(bind.identity)&&k===p.id?rec:null;
 ck(m.restorePuzzleSolutions(g,b,f,JSON.parse(JSON.stringify(s)),bind,lookup,yes).solvedPuzzles.includes(p.id),"restore");report.restores++;
 for(const bad of [null,{...rec,status:"rejected"},{...rec,puzzleId:"wrong"},{...rec,identity:{...bind.identity,sourceVersion:"wrong"}},{...rec,progress:{...progress,solved:false}},{...rec,progress:{...progress,step:99}},{...rec,progress:{...progress,revision:0}}])deny(()=>m.restorePuzzleSolutions(g,b,f,s,bind,()=>bad,yes));
 deny(()=>m.restorePuzzleSolutions(g,b,f,s,bind,lookup,()=>false));deny(()=>m.restorePuzzleSolutions(g,b,f,{...s,discovered:s.discovered.filter(k=>k!==p.roomId)},bind,lookup,yes));report.puzzles++;report.kinds[p.kind]=(report.kinds[p.kind]??0)+1;
 }
}
test('historical puzzle solutions require reachable rooms and authenticated solved outcomes',()=>{const m={...puzzles,...secrets},report={layouts:0,puzzles:0,restores:0,denials:0,kinds:{}};for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:6}),bind=graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v24"});exercise(m,g,b,f,bind,report);report.layouts++}assert.deepEqual(report,{"layouts":83,"puzzles":539,"restores":539,"denials":4851,"kinds":{"paired-switches":144,"rune-sequence":143,"dial-alignment":142,"weighted-pedestals":110}});});