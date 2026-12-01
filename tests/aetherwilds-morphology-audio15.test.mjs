import assert from 'node:assert/strict';
import {terrain15,cave15} from '../src/aetherwilds/morphology-fifteen.mjs';
import {AMBIENCE15,ambiencePCM15} from '../src/aetherwilds/ambience-fifteen.mjs';
import {MATERIAL15} from '../src/aetherwilds/architecture-fifteen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../src/aetherwilds/material-port.mjs';
let checks=0,cavity=0,pcmSamples=0,peak=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},tf=new Set(),cf=new Set(),af=new Set(),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let b=0;b<6;b++){const vals=[];for(let z=-52;z<=52;z+=4)for(let x=-52;x<=52;x+=4){const q=terrain15(b,x,z);ok(Number.isFinite(q)&&Math.abs(q)<=16);vals.push(Math.round(q*100));}tf.add(JSON.stringify(vals));
const cells=new Set();for(let z=-29;z<=29;z++)for(let x=-29;x<=29;x++)for(let y=-16;y<=16;y++)if(cave15(b,x,y,z))cells.add([x,y,z].join(','));ok(cells.has('0,0,0'));const seen=new Set(['0,0,0']),queue=[[0,0,0]];for(let i=0;i<queue.length;i++)for(const d of dirs){const v=queue[i].map((a,j)=>a+d[j]),key=v.join(',');if(cells.has(key)&&!seen.has(key)){seen.add(key);queue.push(v);}}eq(seen.size,cells.size);cavity+=seen.size;cf.add(JSON.stringify([...cells]));
const p=ambiencePCM15(b),q=ambiencePCM15(b);eq(p.length,64000);eq(p[0],0);eq(p.at(-1),0);let energy=0;for(let i=0;i<p.length;i++){ok(p[i]===q[i]&&Math.abs(p[i])<12000);energy+=p[i]**2;peak=Math.max(peak,Math.abs(p[i]));}ok(energy>0);pcmSamples+=p.length;af.add(JSON.stringify(Array.from(p.slice(1000,1100))));}
eq(tf.size,6);eq(cf.size,6);eq(af.size,6);eq(new Set(SYMBOLS).size,SYMBOLS.length);for(const m of MATERIAL15)ok(CANDIDATE_MATERIALS.some(v=>v.id===m[0]&&v.solid));
console.log(JSON.stringify({checks,cavity,pcmSamples,peak,forms:tf.size,caves:cf.size,audio:af.size,blocks:CANDIDATE_MATERIALS.length}));
