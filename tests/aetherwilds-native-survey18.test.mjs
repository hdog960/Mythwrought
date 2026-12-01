import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {surveyNative18} from '../src/aetherwilds/native-survey-eighteen.mjs';
import {nativeAdmission17} from '../src/aetherwilds/native-admission-seventeen.mjs';
const world=createComposedWorld(createAetherwildsProvider({worldSeed:1800,isolatedCandidate:true}),{expandedMorphology:true});
const points=[],counts=BIOMES.map(()=>0);
for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++)for(const [dx,dz] of [[0,0],[53,37],[-57,-41],[31,-63]]){const x=i*768+384+dx,z=j*768+384+dz,b=BIOMES.indexOf(world.surface(x,z).biome);if(counts[b]<48){points.push([x,z]);counts[b]++;}}
const revision=18,observation={revision,resident:true,natural:true,edited:false,capacityAvailable:true,occupied:false,reservationClear:true,playerDistance:32},opts={experimental:true,revision,observation};
const s=surveyNative18(world,points,opts);
let checks=0;const ok=(x,m)=>{assert.ok(x,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
eq(s.witnesses.length+s.missing.length,120);eq(new Set([...s.witnesses.map(w=>w.id),...s.missing]).size,120);
const regional=BIOMES.map(b=>({biome:b,passive:s.witnesses.filter(w=>w.biome===b&&!w.hostile).length,hostile:s.witnesses.filter(w=>w.biome===b&&w.hostile).length}));
for(const r of regional){ok(r.passive>0,r.biome);ok(r.hostile>0,r.biome);}
for(const w of s.witnesses){eq(nativeAdmission17(world,{...w,revision,observation}),w);eq(nativeAdmission17(world,{...w,revision,observation:{...observation,edited:true}}),null);}
ok(s.attempts<=120*48);eq(surveyNative18(world,[],opts).missing.length,120);
console.log(JSON.stringify({checks,admitted:s.witnesses.length,missing:s.missing,attempts:s.attempts,regional,points:s.regionalPoints,witnesses:s.witnesses}));
