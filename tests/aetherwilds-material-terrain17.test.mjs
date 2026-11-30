import assert from 'node:assert/strict';
import {NEW_MATERIAL17,allocation17} from '../src/aetherwilds/materials-seventeen.mjs';
import {TERRAIN17,terrain17} from '../src/aetherwilds/terrain-seventeen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;},ok=v=>{assert.ok(v);checks++;};eq(NEW_MATERIAL17.length,69);eq(CANDIDATE_MATERIALS.length,240);eq(new Set(SYMBOLS).size,SYMBOLS.length);
const regions=allocation17(),ids=regions.flatMap(v=>v.ids);eq(regions.map(v=>v.ids.length),[36,36,36,36,36,36,24]);eq(new Set(ids).size,240);eq([...ids].sort(),CANDIDATE_MATERIALS.map(v=>v.id).sort());
for(const m of CANDIDATE_MATERIALS)ok(m.solid&&m.palette.every(v=>/^#[0-9a-f]{6}$/i.test(v)));
const fingerprints=new Set();for(let b=0;b<6;b++)for(let k=0;k<TERRAIN17[b].length;k++){const a=[];for(let z=-56;z<=56;z+=4)for(let x=-56;x<=56;x+=4){const q=terrain17(b,k,x,z);ok(Number.isFinite(q)&&Math.abs(q)<=16);if(Math.hypot(x,z)>=52)eq(q,0);a.push(Math.round(q*100));}fingerprints.add(JSON.stringify(a));}eq(fingerprints.size,16);
console.log(JSON.stringify({checks,blocks:ids.length,allocations:regions.map(v=>[v.biome,v.ids.length]),forms:fingerprints.size}));
