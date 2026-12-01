import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {architecture10} from '../src/aetherwilds/architecture-ten.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {MATERIAL10} from '../src/aetherwilds/content-ten.mjs';
import {ALL_AW_54,BATCH5,batch5Intent} from '../src/aetherwilds/native-batch-five.mjs';
let checks=0,buildingCells=0,walkable=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const fingerprints=new Set();
for(let b=0;b<6;b++)for(const below of [false,true]){const a=architecture10(b,below),v=auditBuilding9(a);eq(v.cells,a.cells.length);eq(v.grounded,v.cells);eq(v.reachable,v.walkable);ok(v.exit,a.id);ok(v.walkable>10);for(const c of a.cells)ok(MATERIAL10.some(m=>m[0]===c.material));buildingCells+=v.cells;walkable+=v.walkable;fingerprints.add(JSON.stringify(a.cells.map(({x,y,z})=>[x,y,z]).sort()));}eq(fingerprints.size,12);
eq(ALL_AW_54.length,54);eq(new Set(ALL_AW_54.map(v=>v.id)).size,54);eq(ALL_AW_54.filter(v=>v.hostile).length,27);
for(const b of BIOMES){eq(BATCH5.filter(v=>v.biome===b&&v.hostile).length,1);eq(BATCH5.filter(v=>v.biome===b&&!v.hostile).length,1);}
const flags={dash:'escapeClear',climb:'climbable','shelter-spore':'fungusNearby','mist-flight':'airClear','side-step':'sideClear','sun-hide':'shadeNearby',conceal:'coverNearby',slam:'grounded',cloud:'targetInCloudRange',track:'freshTrack',dive:'airClear','tail-sweep':'rearClear'};
for(const d of BATCH5){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1},flag=flags[d.style];eq(batch5Intent(d.id,{...v,resident:false}).kind,'sleep');eq(batch5Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch5Intent(d.id,{...v,[flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch5Intent(d.id,{...v,[flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);}
console.log(JSON.stringify({checks,buildingCells,walkable,buildings:fingerprints.size,creatures:ALL_AW_54.length}));
