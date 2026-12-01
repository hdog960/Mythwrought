import assert from 'node:assert/strict';
import {sealedRegional23,regionalReach23} from '../src/aetherwilds/sealed-regional-twentythree.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {markedTrial20} from '../src/aetherwilds/dungeon-function-twenty.mjs';
let checks=0,rooms=0,edges=0,cells=0,gateCases=0,routePositions=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++){
 const a=sealedRegional23(b);ok(a,'layout '+b);eq(a.rooms.length,12);eq(a.gates.length,15);eq(new Set(a.gates.map(g=>g.id)).size,15);
 const original=roomCatalog19(b);original[1]=markedTrial20(b);const solid=new Map(a.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material]));
 for(const r of original){const p=a.rooms.find(v=>v.id===r.id);for(const c of r.cells)eq(solid.get([p.x+c.x,c.y,p.z+c.z].join(',')),c.material);}
 const seen=new Set();
 for(const g of a.gates){eq(g.cells.length,3);for(const v of g.cells)ok(!solid.has([v.x,v.y,v.z].join(',')));for(let n=0;n<g.path.length;n++){const v=g.path[n],s=[v.x,v.z].join(',');ok(!seen.has(s));seen.add(s);ok(solid.has([v.x,0,v.z].join(',')));ok(solid.has([v.x,4,v.z].join(',')));ok(!solid.has([v.x,1,v.z].join(','))&&!solid.has([v.x,2,v.z].join(',')));if(n){const q=g.path[n-1];eq(Math.abs(v.x-q.x)+Math.abs(v.z-q.z),1);}routePositions++;}}
 const masks=[[],a.gates.map(g=>g.id),...a.gates.map(g=>[g.id]),...a.gates.map(g=>a.gates.filter(x=>x!==g).map(x=>x.id))];
 for(const open of masks){const first=open.length===1?a.gates.find(g=>g.id===open[0]).from:a.rooms[0].id,reach=new Set([first]);let changed=true;while(changed){changed=false;for(const g of a.gates)if(open.includes(g.id)){if(reach.has(g.from)&&!reach.has(g.to)){reach.add(g.to);changed=true;}if(reach.has(g.to)&&!reach.has(g.from)){reach.add(g.from);changed=true;}}}
 eq(regionalReach23(a,open,first),a.rooms.filter(r=>reach.has(r.id)).map(r=>r.id),'gate case '+b+':'+open.length);gateCases++;}
 for(const r of a.rooms){eq(regionalReach23(a,[],r.id),[r.id]);gateCases++;}
 rooms+=a.rooms.length;edges+=a.gates.length;cells+=a.cells.length;
}
console.log(JSON.stringify({checks,rooms,edges,cells,gateCases,routePositions}));
