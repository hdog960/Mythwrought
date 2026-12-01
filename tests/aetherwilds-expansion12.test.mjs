import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {architecture12,MATERIAL12} from '../src/aetherwilds/architecture-twelve.mjs';
import {ALL_AW_78,BATCH7,batch7Intent} from '../src/aetherwilds/native-batch-seven.mjs';
let checks=0,buildingCells=0,walkable=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const fingerprints=new Set();
for(let b=0;b<6;b++)for(const below of [false,true]){const a=architecture12(b,below),v=auditBuilding9(a);eq(v.grounded,v.cells);eq(v.walkable,v.reachable);ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL12.some(m=>m[0]===c.material));buildingCells+=v.cells;walkable+=v.walkable;fingerprints.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}
eq(fingerprints.size,12);eq(ALL_AW_78.length,78);eq(new Set(ALL_AW_78.map(v=>v.id)).size,78);eq(ALL_AW_78.filter(v=>v.hostile).length,39);
for(const b of BIOMES){eq(BATCH7.filter(v=>v.biome===b&&v.hostile).length,1);eq(BATCH7.filter(v=>v.biome===b&&!v.hostile).length,1);}
for(const d of BATCH7){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch7Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch7Intent(d.id,{...v,[d.flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch7Intent(d.id,{...v,[d.flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);}
console.log(JSON.stringify({checks,buildingCells,walkable,buildings:fingerprints.size,creatures:ALL_AW_78.length}));
