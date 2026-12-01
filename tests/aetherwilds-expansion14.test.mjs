import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {architecture14,MATERIAL14} from '../src/aetherwilds/architecture-fourteen.mjs';
import {ALL_AW_102,BATCH9,batch9Intent} from '../src/aetherwilds/native-batch-nine.mjs';
let checks=0,cells=0,walk=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set();
for(let b=0;b<6;b++)for(let k=0;k<4;k++){const a=architecture14(b,k),v=auditBuilding9(a);ok(v.grounded===v.cells,a.id+' grounded');ok(v.walkable===v.reachable,a.id+' access '+JSON.stringify(v));ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL14.some(m=>m[0]===c.material));cells+=v.cells;walk+=v.walkable;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}eq(shapes.size,24);
eq(ALL_AW_102.length,102);eq(new Set(ALL_AW_102.map(v=>v.id)).size,102);eq(ALL_AW_102.filter(v=>v.hostile).length,51);
for(const b of BIOMES){eq(BATCH9.filter(v=>v.biome===b&&v.hostile).length,1);eq(BATCH9.filter(v=>v.biome===b&&!v.hostile).length,1);}
for(const d of BATCH9){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch9Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch9Intent(d.id,{...v,[d.flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch9Intent(d.id,{...v,[d.flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);}
console.log(JSON.stringify({checks,cells,walk,structures:shapes.size,creatures:ALL_AW_102.length}));
