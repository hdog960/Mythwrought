import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {caveExperiment12} from '../src/aetherwilds/cave-experiment-twelve.mjs';
import {MATERIAL12} from '../src/aetherwilds/architecture-twelve.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../src/aetherwilds/material-port.mjs';
let checks=0,changed=0,protectedSamples=0;const seen=new Set(),ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let seed=1300;seed<1320&&seen.size<6;seed++){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),e=caveExperiment12(w,{experimental:true});for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const s=e.site(i,j);if(seen.has(s.b))continue;for(let z=-28;z<=28;z+=4)for(let x=-28;x<=28;x+=4)for(let y=-16;y<=16;y+=4){const xx=s.x+x,yy=s.y+y,zz=s.z+z,a=w.cell(xx,yy,zz),b=e.cell(xx,yy,zz);ok(a===b||b==='aw:air');if(e.protectedColumn(xx,zz)){eq(a,b);protectedSamples++;}if(a!==b){changed++;seen.add(s.b);}}}
 // Sample known route columns independently of biome coverage.
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const route=w.deepRoute(i,j);if(route)for(const v of route)if(v.y>-80&&v.y<-20){eq(e.cell(v.x,v.y,v.z),w.cell(v.x,v.y,v.z));protectedSamples++;}}}
eq(seen.size,6);ok(changed>0);ok(protectedSamples>0);eq(new Set(SYMBOLS).size,SYMBOLS.length);for(const m of MATERIAL12)ok(CANDIDATE_MATERIALS.some(v=>v.id===m[0]&&v.solid));
console.log(JSON.stringify({checks,changed,protectedSamples,variants:[...seen],blocks:CANDIDATE_MATERIALS.length}));
