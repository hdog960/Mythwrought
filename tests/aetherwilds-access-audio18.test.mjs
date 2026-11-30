import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAerial17,aerialOverlay17} from '../src/aetherwilds/aerial-placement-seventeen.mjs';
import {aerialAccess18} from '../src/aetherwilds/aerial-access-eighteen.mjs';
import {AMBIENCE15,ambiencePCM15} from '../src/aetherwilds/ambience-fifteen.mjs';
import {ambienceWave16} from '../src/aetherwilds/ambience-sixteen.mjs';
let checks=0,steps=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const sites=[[1700,-5,-8],[1700,2,-8],[1700,-7,-7],[1700,-5,-5],[1700,6,-3],[1701,7,6]],routes=[];
for(const [seed,i,j] of sites){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=planAerial17(w,i,j,{experimental:true});ok(p,'prior witness '+seed+':'+i+':'+j);const a=aerialAccess18(w,p,{experimental:true}),o=aerialOverlay17(w,p,{experimental:true});ok(a,p.id);eq(a.requiresHostTransfer,true);eq(aerialAccess18(w,p),null);
 for(let n=0;n<a.route.length;n++){const q=a.route[n];ok(o.cell(q.x,q.y-1,q.z)!=='aw:air');eq(o.cell(q.x,q.y,q.z),'aw:air');eq(o.cell(q.x,q.y+1,q.z),'aw:air');if(n){const r=a.route[n-1];eq(Math.abs(q.x-r.x)+Math.abs(q.z-r.z),1);eq(q.y,r.y);}}
 steps+=a.route.length;routes.push({biome:p.biome,steps:a.route.length,site:p.id});}
const audio=[],signatures=new Set();
for(let i=0;i<6;i++){const s=ambiencePCM15(i,{seconds:4,sampleRate:16000}),wave=ambienceWave16(i,{seconds:4,sampleRate:16000}),d=new DataView(wave.buffer);let peak=0,sq=0,largestStep=0,sum=0,h=2166136261;
 for(let n=0;n<s.length;n++){const x=s[n];peak=Math.max(peak,Math.abs(x));sq+=x*x;sum+=x;h=Math.imul(h^x,16777619)>>>0;if(n)largestStep=Math.max(largestStep,Math.abs(x-s[n-1]));}
 const rms=Math.sqrt(sq/s.length),dc=sum/s.length;eq(s[0],0);eq(s.at(-1),0);ok(peak>0&&peak<8192);ok(rms>50&&rms<4096);ok(Math.abs(dc)<20);ok(largestStep<2048);eq(d.getUint32(40,true),s.length*2);
 for(const n of [0,1,100,16000,32000,63998,63999])eq(d.getInt16(44+n*2,true),s[n]);
 signatures.add(h);audio.push({cue:AMBIENCE15[i].cue,peak,rms,dc,largestStep,signature:h});}
eq(signatures.size,6);console.log(JSON.stringify({checks,steps,routes,audio}));
