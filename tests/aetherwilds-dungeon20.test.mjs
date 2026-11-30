import assert from 'node:assert/strict';
import {corridor20,markedTrial20,markedTrialPreview20} from '../src/aetherwilds/dungeon-function-twenty.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
let checks=0,edges=0,positions=0,assemblyCells=0,markers=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++){
 const rooms=roomCatalog19(b);
 for(let i=0;i<15;i++){const a=corridor20(b,i);ok(a,b+':'+i);const m=new Map(a.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material]));
 const from=rooms.find(r=>r.id===a.edge.from),to=rooms.find(r=>r.id===a.edge.to);
 for(const v of from.cells)eq(m.get([v.x,v.y,v.z].join(',')),v.material);
 for(const v of to.cells)eq(m.get([v.x,v.y,v.z+a.shift].join(',')),v.material);
 for(let n=0;n<a.route.length;n++){const q=a.route[n];ok(m.has([q.x,0,q.z].join(',')));ok(!m.has([q.x,1,q.z].join(','))&&!m.has([q.x,2,q.z].join(',')));if(n)eq(q.z-a.route[n-1].z,1);}
 edges++;positions+=a.route.length;assemblyCells+=a.cells.length;}
 const room=markedTrial20(b),old=rooms[1],m=new Map(room.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material]));
 eq(room.id,old.id);eq(room.cells.length,old.cells.length);
 let state={room:room.id,index:0,revision:0};
 for(const o of room.objectives){eq(m.get([o.position.x,0,o.position.z].join(',')),room.markerMaterial);const event={room:room.id,dimension:'aetherwilds_v1',resident:true,expectedRevision:state.revision,objective:o.id,position:o.position,observedMarker:o.id,observedMaterial:room.markerMaterial};
 eq(markedTrialPreview20(b,state,{...event,observedMaterial:'aw:air'}),null);eq(markedTrialPreview20(b,state,{...event,observedMarker:'wrong'}),null);
 const next=markedTrialPreview20(b,state,event);ok(next);eq(markedTrialPreview20(b,next,event),null);state=next;markers++;}
 for(const v of old.cells)if(!room.objectives.some(o=>o.position.x===v.x&&o.position.z===v.z&&v.y===0))eq(m.get([v.x,v.y,v.z].join(',')),v.material);
}
console.log(JSON.stringify({checks,edges,positions,assemblyCells,markers}));
