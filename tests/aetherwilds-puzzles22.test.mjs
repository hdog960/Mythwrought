import assert from 'node:assert/strict';
import {puzzle22,puzzleStart22,puzzleStep22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,actions=0;const solved=[];
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const solutions=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]],types=['ring','recall','toggle','pulse','rotate','balance'];
for(let b=0;b<6;b++){const p=puzzle22(b);let s=puzzleStart22(b,22);ok(s);
 function event(i,n){return {room:p.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,marker:p.markers[i].id,position:p.markers[i].position,observedMaterial:p.material,action:types[b],cueObserved:true,tick:n+1,weightObserved:true,weight:1};}
 if(b===0||b===1){const bad=puzzleStep22(b,s,event((p.goal[0]+1)%3,0));eq(bad.progress,0);}
 if(b===1)eq(puzzleStep22(b,s,{...event(1,0),cueObserved:false}),null);
 if(b===3){const a=puzzleStep22(b,s,event(0,0));const late=puzzleStep22(b,a,{...event(1,8),expectedRevision:a.revision});eq(late.progress,0);}
 if(b===5)eq(puzzleStep22(b,s,{...event(0,0),weight:2}),null);
 for(let n=0;n<solutions[b].length;n++){const e=event(solutions[b][n],n);eq(puzzleStep22(b,s,{...e,pending:true}),null);eq(puzzleStep22(b,s,{...e,expectedRevision:s.revision-1}),null);eq(puzzleStep22(b,s,{...e,observedMaterial:'aw:air'}),null);eq(puzzleStep22(b,s,{...e,action:'wrong'}),null);
 const q=puzzleStep22(b,s,e);ok(q,p.kind);eq(q.revision,s.revision+1);eq(puzzleStep22(b,q,e),null);s=q;actions++;}
 eq(s.complete,true,p.kind);eq(s.result,'request-owner-puzzle-verification');eq(puzzleStep22(b,s,event(0,99)),null);solved.push(p.kind);
}
console.log(JSON.stringify({checks,actions,solved}));
