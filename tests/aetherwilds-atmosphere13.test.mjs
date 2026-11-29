import assert from 'node:assert/strict';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
import {sampleSky13,sampleInfluence13,ATMOSPHERES13,EFFECTS13} from '../src/aetherwilds/atmosphere-thirteen.mjs';
let checks=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};let minAmbient=1,maxParticles=0;
for(let b=0;b<6;b++){const weights=BIOMES.map((_,i)=>+(i===b));for(let t=0;t<144;t++){const phase=t/144,s=sampleSky13({phase,weights});ok(s);minAmbient=Math.min(minAmbient,s.ambient);maxParticles=Math.max(maxParticles,s.particleBudget);ok(s.ambient>=.28);ok(s.density<=.28);ok([...s.zenith,...s.horizon,...s.fog].every(v=>v>=0&&v<=255));eq(s.body.kind,'ringed-celestial');eq(sampleSky13({phase,weights,reducedMotion:true}).particleBudget,0);}
 const d=EFFECTS13[b],z={effect:d.id,biome:d.biome,enabled:true,telegraphed:true,x:0,y:50,z:0,radius:8,height:12,direction:.7},v={dimension:'aetherwilds_v1',biome:d.biome,resident:true,safeExit:true,x:0,y:50,z:0,grounded:true,entered:true,bounceReady:true};
 const s=sampleInfluence13(v,[z]);eq(s.kind,d.id);ok(s.lift<=2.8);ok(Math.hypot(s.driftX,s.driftZ)<=1.2);ok(s.bounce<=3.8);ok(s.fallScale>=.55);for(const patch of [{creativeFlight:true},{swimming:true},{ladder:true},{resident:false},{safeExit:false},{dimension:'main'},{x:9}])eq(sampleInfluence13({...v,...patch},[z]).kind,'normal');
 eq(sampleInfluence13(v,[{...z,telegraphed:false}]).kind,'normal');eq(sampleInfluence13(v,[{...z,radius:99}]).kind,'normal');eq(sampleInfluence13({...v,entered:false},[z]).bounce,0);
 eq(sampleInfluence13(v,[z,{...z,x:2}]),sampleInfluence13(v,[{...z,x:2},z]));}
eq(sampleSky13({phase:0,weights:[1,1,1,1,1,1]}),null);eq(ATMOSPHERES13.length,6);console.log(JSON.stringify({checks,minAmbient,maxParticles,profiles:6,effects:6}));
