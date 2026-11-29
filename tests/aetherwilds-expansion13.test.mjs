import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {architecture13,MATERIAL13} from '../src/aetherwilds/architecture-thirteen.mjs';
import {ALL_AW_90,BATCH8,batch8Intent} from '../src/aetherwilds/native-batch-eight.mjs';
let checks=0,cells=0,walk=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set();
for(let b=0;b<6;b++)for(let k=0;k<4;k++){const a=architecture13(b,k),v=auditBuilding9(a);eq(v.grounded,v.cells);eq(v.walkable,v.reachable);ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL13.some(m=>m[0]===c.material));cells+=v.cells;walk+=v.walkable;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}eq(shapes.size,24);
eq(ALL_AW_90.length,90);eq(new Set(ALL_AW_90.map(v=>v.id)).size,90);eq(ALL_AW_90.filter(v=>v.hostile).length,45);
for(const b of BIOMES){eq(BATCH8.filter(v=>v.biome===b&&v.hostile).length,1);eq(BATCH8.filter(v=>v.biome===b&&!v.hostile).length,1);}
for(const d of BATCH8){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch8Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch8Intent(d.id,{...v,[d.flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch8Intent(d.id,{...v,[d.flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);}
console.log(JSON.stringify({checks,cells,walk,structures:shapes.size,creatures:ALL_AW_90.length}));
