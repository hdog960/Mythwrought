import assert from 'node:assert/strict';
import {NEW_MATERIAL17} from '../src/aetherwilds/materials-seventeen.mjs';
import {MATERIAL16} from '../src/aetherwilds/architecture-sixteen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../src/aetherwilds/material-port.mjs';
import {ACQUISITION16,auditHarvest16,harvestCandidate16} from '../src/aetherwilds/harvest-sixteen.mjs';
import {ambienceWave16,ambienceMix16} from '../src/aetherwilds/ambience-sixteen.mjs';
import {ambiencePCM15} from '../src/aetherwilds/ambience-fifteen.mjs';
let checks=0,waveBytes=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const audit=auditHarvest16();eq(audit.prior,24);eq(audit.total,27);eq(audit.mature,24);eq(audit.uniqueSources,27);eq(audit.unregistered,[]);eq(audit.resourceFamilies,12);eq(audit.qualifiedActual,0);
for(const d of ACQUISITION16){const v={dimension:'aetherwilds_v1',material:d.source,resident:true,natural:true,edited:false,mature:true,revision:2,x:1,y:20,z:-2};if(/mature.*harvest/.test(d.method)){ok(harvestCandidate16(d.source,v));for(const patch of [{mature:false},{natural:false},{edited:true},{resident:false},{dimension:'main'},{revision:-1},{material:'aw:air'},{y:257}])eq(harvestCandidate16(d.source,{...v,...patch}),null);}else eq(harvestCandidate16(d.source,v),null);}
eq(new Set(SYMBOLS).size,SYMBOLS.length);eq(CANDIDATE_MATERIALS.filter(v=>!NEW_MATERIAL17.some(m=>m[0]===v.id)).length,171);for(const m of MATERIAL16)ok(CANDIDATE_MATERIALS.some(v=>v.id===m[0]&&v.solid));
for(let i=0;i<6;i++){const w=ambienceWave16(i,{seconds:1,sampleRate:8000}),v=new DataView(w.buffer),p=ambiencePCM15(i,{seconds:1,sampleRate:8000});eq(String.fromCharCode(...w.slice(0,4)),'RIFF');eq(String.fromCharCode(...w.slice(8,12)),'WAVE');eq(v.getUint32(4,true),w.length-8);eq(v.getUint32(24,true),8000);eq(v.getUint16(34,true),16);eq(v.getUint32(40,true),p.length*2);for(let j=0;j<p.length;j+=127)eq(v.getInt16(44+j*2,true),p[j]);waveBytes+=w.length;const weights=Array.from({length:6},(_,j)=>+(j===i));eq(ambienceMix16(weights,{enabled:false}).reduce((s,v)=>s+v.gain,0),0);eq(ambienceMix16(weights,{volume:.3})[i].gain,.3);}
console.log(JSON.stringify({checks,waveBytes,blocks:CANDIDATE_MATERIALS.length,audit}));
