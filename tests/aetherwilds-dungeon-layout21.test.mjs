import assert from 'node:assert/strict';
import {regionalDungeon21} from '../src/aetherwilds/dungeon-layout-twentyone.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {markedTrial20} from '../src/aetherwilds/dungeon-function-twenty.mjs';
let checks=0,roomInstances=0,edges=0,positions=0,uniqueCells=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++){const a=regionalDungeon21(b);ok(a,'region '+b);eq(a.rooms.length,12);eq(new Set(a.rooms.map(r=>r.id)).size,12);eq(a.edges.length,15);eq(a.requiresGateAuthority,true);
 const rooms=roomCatalog19(b);rooms[1]=markedTrial20(b);const m=new Map(a.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material]));
 for(const r of rooms){const o=a.rooms.find(v=>v.id===r.id);for(const v of r.cells)eq(m.get([v.x,v.y,v.z+o.offset].join(',')),v.material);}
 for(const e of a.edges){eq(e.route[0],a.rooms.find(r=>r.id===e.from).exit);eq(e.route.at(-1),a.rooms.find(r=>r.id===e.to).entry);for(let n=0;n<e.route.length;n++){const v=e.route[n];ok(m.has([v.x,0,v.z].join(',')));ok(!m.has([v.x,1,v.z].join(','))&&!m.has([v.x,2,v.z].join(',')));if(n){const q=e.route[n-1];eq(Math.abs(v.x-q.x)+Math.abs(v.z-q.z),1);}}positions+=e.route.length;edges++;}
 roomInstances+=a.rooms.length;uniqueCells+=a.cells.length;
}
console.log(JSON.stringify({checks,roomInstances,edges,positions,uniqueCells}));
