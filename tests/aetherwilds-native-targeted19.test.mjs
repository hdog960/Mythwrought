import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {targetedNative19,MISSING18} from '../src/aetherwilds/native-targeted-nineteen.mjs';
import {nativeAdmission17} from '../src/aetherwilds/native-admission-seventeen.mjs';
let checks=0,attempts=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const all=new Map(),reports=[];
for(const seed of [1900,1901]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),points=[],counts={'prismatic-valley':0,'golden-savannah':0};
 // Prefer naturally level, clear patches rather than loosening envelope support.
 for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const x0=i*768+384,z0=j*768+384,b=w.surface(x0,z0).biome;if(!(b in counts)||counts[b]>=200)continue;
 for(let dz=-24;dz<=24&&counts[b]<200;dz+=6)for(let dx=-24;dx<=24&&counts[b]<200;dx+=6){const x=x0+dx,z=z0+dz,p=w.surface(x,z);if(p.biome!==b)continue;let flat=true;
 for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]])if(w.surface(x+u,z+v).height!==p.height){flat=false;break;}
 if(flat){points.push([x,z]);counts[b]++;}}}
 const revision=19,observation={revision,resident:true,natural:true,edited:false,capacityAvailable:true,occupied:false,reservationClear:true,playerDistance:32},s=targetedNative19(w,points,{experimental:true,revision,observation});
 eq(s.witnesses.length+s.missing.length,20);eq(new Set([...s.witnesses.map(v=>v.id),...s.missing]).size,20);
 for(const v of s.witnesses){ok(MISSING18.includes(v.id));eq(nativeAdmission17(w,{...v,revision,observation}),v);if(!all.has(v.id))all.set(v.id,{seed,...v});}
 attempts+=s.attempts;reports.push({seed,points:s.points,attempts:s.attempts,admitted:s.witnesses.length});
 if(all.size===20)break;
}
ok(all.size>0);const missing=MISSING18.filter(id=>!all.has(id));eq(all.size+missing.length,20);
console.log(JSON.stringify({checks,attempts,admitted:all.size,missing,reports,witnesses:[...all.values()]}));
