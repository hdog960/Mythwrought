import assert from 'node:assert/strict';
import {compactRegional24,compactReach24} from '../src/aetherwilds/compact-regional-twentyfour.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {deviceTrial23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
let checks=0,cells=0,positions=0,gateCases=0,devices=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const key=(x,y,z)=>[x,y,z].join(',');
for(let b=0;b<6;b++){const a=compactRegional24(b);ok(a,'region '+b);eq(a.rooms.length,12);eq(a.gates.length,15);eq(a.devices.length,3);const m=new Map(a.cells.map(v=>[key(v.x,v.y,v.z),v.material])),old=roomCatalog19(b);old[1]=deviceTrial23(b);
 for(const r of old){const p=a.rooms.find(v=>v.id===r.id);for(const c of r.cells)eq(m.get(key(p.x+c.x,c.y,p.z+c.z)),c.material);}
 for(const g of a.gates){for(const v of g.path){ok(m.has(key(v.x,0,v.z))&&m.has(key(v.x,4,v.z)));ok(!m.has(key(v.x,1,v.z))&&!m.has(key(v.x,2,v.z)));positions++;}}
 for(const r of a.rooms){eq(compactReach24(a,[],r.id),[r.id]);gateCases++;}
 for(const g of a.gates){eq(compactReach24(a,[g.id],g.from),a.rooms.filter(r=>r.id===g.from||r.id===g.to).map(r=>r.id));gateCases++;}
 eq(compactReach24(a,a.gates.map(g=>g.id),a.rooms[0].id),a.rooms.map(r=>r.id));gateCases++;
 for(const d of a.devices){ok(m.has(key(d.interaction.x,d.interaction.y,d.interaction.z)));ok(!m.has(key(d.approach.x,d.approach.y,d.approach.z))&&!m.has(key(d.approach.x,d.approach.y+1,d.approach.z)));devices++;}
 cells+=a.cells.length;
}ok(cells<545334);ok(positions<5070);console.log(JSON.stringify({checks,cells,positions,gateCases,devices}));
