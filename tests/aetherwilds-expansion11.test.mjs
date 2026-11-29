import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {skullRuin11,raiderCamp11,architecture11,MATERIAL11} from '../src/aetherwilds/architecture-eleven.mjs';
import {ALL_AW_66,BATCH6,batch6Intent} from '../src/aetherwilds/native-batch-six.mjs';
let checks=0,buildings=0,connected=0,walk=0,skullCells=0;const skullReports=[];const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const fingerprints=new Set();
for(let b=0;b<6;b++)for(const below of [false,true]){const a=architecture11(b,below),v=auditBuilding9(a);eq(v.cells,v.grounded);eq(v.reachable,v.walkable);ok(v.exit);buildings++;connected+=v.cells;walk+=v.walkable;fingerprints.add(JSON.stringify(a.cells.map(({x,y,z})=>[x,y,z]).sort()));}
for(let i=0;i<3;i++){const a=raiderCamp11(i),v=auditBuilding9(a);eq(v.cells,v.grounded);eq(v.reachable,v.walkable);ok(v.exit);connected+=v.cells;walk+=v.walkable;buildings++;
const s=skullRuin11(i),u=auditBuilding9(s);skullReports.push(u);ok(u.exit);ok(u.cells>1000);skullCells+=u.cells;fingerprints.add(JSON.stringify(s.cells.map(({x,y,z})=>[x,y,z]).sort()));}
eq(fingerprints.size,15);eq(MATERIAL11.length,18);eq(ALL_AW_66.length,66);eq(new Set(ALL_AW_66.map(v=>v.id)).size,66);eq(ALL_AW_66.filter(v=>v.hostile).length,33);
for(const b of BIOMES){eq(BATCH6.filter(v=>v.biome===b&&v.hostile).length,1);eq(BATCH6.filter(v=>v.biome===b&&!v.hostile).length,1);}
for(const d of BATCH6){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch6Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch6Intent(d.id,{...v,[d.flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch6Intent(d.id,{...v,[d.flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);}
console.log(JSON.stringify({checks,buildings,connected,walk,skullCells,skullReports,creatures:ALL_AW_66.length}));
