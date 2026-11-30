import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {ALL_AW_120,BATCH10,batch10Intent} from '../src/aetherwilds/native-batch-ten.mjs';
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;},ok=v=>{assert.ok(v);checks++;};
eq(ALL_AW_120.length,120);eq(new Set(ALL_AW_120.map(v=>v.id)).size,120);eq(BATCH10.length,18);
for(const b of BIOMES){eq(ALL_AW_120.filter(v=>v.biome===b&&!v.hostile).length,10);eq(ALL_AW_120.filter(v=>v.biome===b&&v.hostile).length,10);}
for(const d of BATCH10){for(const p of d.body)ok([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0);const v={biome:d.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch10Intent(d.id,v).kind,d.hostile?'reposition':'retreat');eq(batch10Intent(d.id,{...v,[d.flag]:true}).kind,d.hostile?'prepare-'+d.style:d.style);eq(batch10Intent(d.id,{...v,[d.flag]:true,windupComplete:true}).kind,d.hostile?'request-owner-attack':d.style);eq(batch10Intent(d.id,{...v,resident:false}).kind,'sleep');eq(batch10Intent(d.id,{...v,pathClear:false}).kind,'hold');eq(batch10Intent(d.id,{...v,[d.flag]:true,windupComplete:true,distance:d.range+.1}).kind,d.hostile?'prepare-'+d.style:'retreat');}
console.log(JSON.stringify({checks,roster:ALL_AW_120.length,biomes:BIOMES.map(b=>[b,ALL_AW_120.filter(v=>v.biome===b&&!v.hostile).length,ALL_AW_120.filter(v=>v.biome===b&&v.hostile).length])}));
