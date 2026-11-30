import assert from 'node:assert/strict';
import {compactRegional24} from '../src/aetherwilds/compact-regional-twentyfour.mjs';
import {dungeonBody24,bodyClear24,sweptBody24,rayDevice24,deviceFaces24} from '../src/aetherwilds/dungeon-physical-twentyfour.mjs';
let checks=0,gates=0,sweeps=0,devices=0,faces=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let b=0;b<6;b++){
 const closed=dungeonBody24(b),open=dungeonBody24(b,closed.layout.gates.map(g=>g.id));
 for(const g of closed.layout.gates){const mid=Math.floor(g.path.length/2),a=g.path[mid-1],c=g.path[mid],d=g.path[mid+1];
 const pos=(v,y=1)=>({x:v.x+.5,y,z:v.z+.5});
 ok(bodyClear24(open,c.x+.5,1,c.z+.5));ok(!bodyClear24(closed,c.x+.5,1,c.z+.5));
 for(const y of [1,1.2,1.7,2.15]){eq(sweptBody24(closed,pos(a,y),pos(c,y)),false);eq(sweptBody24(closed,pos(d,y),pos(c,y)),false);sweeps+=2;}
 ok(sweptBody24(open,pos(a),pos(c)));ok(sweptBody24(open,pos(c),pos(d)));sweeps+=2;
 for(const y of [2.21,3,4])ok(!bodyClear24(open,c.x+.5,y,c.z+.5));gates++;
 }
 for(const d of closed.layout.devices){const o={x:d.approach.x+.5,y:d.approach.y+1.5,z:d.approach.z+.5},t={x:d.interaction.x+.5,y:d.interaction.y+.5,z:d.interaction.z+.5},hit=rayDevice24(closed,o,t);ok(hit,d.id);eq([hit.x,hit.y,hit.z],[d.interaction.x,d.interaction.y,d.interaction.z]);eq(rayDevice24(closed,o,t,.1),null);
 const f=deviceFaces24(closed,d.id);ok(f.length>0);const seen=new Set();for(const v of f){const q=[v.x,v.y,v.z,v.face].join(',');ok(!seen.has(q));seen.add(q);const [dx,dy,dz]=dirs[v.face];eq(closed.cell(v.x+dx,v.y+dy,v.z+dz),'aw:air');eq(closed.cell(v.x,v.y,v.z),v.material);faces++;}
 let expected=0;for(const c of d.cells)for(const [dx,dy,dz] of dirs)if(closed.cell(c.x+dx,c.y+dy,c.z+dz)==='aw:air')expected++;eq(f.length,expected);devices++;
 }
}
console.log(JSON.stringify({checks,gates,sweeps,devices,faces}));
