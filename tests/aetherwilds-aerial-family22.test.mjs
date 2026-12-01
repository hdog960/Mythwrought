import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAerial22,aerialOverlay22} from '../src/aetherwilds/aerial-family-twentytwo.mjs';
let checks=0,attempts=0,cells=0,columns=0,positions=0;const found=new Map(),variants=new Set();const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2200,isolatedCandidate:true}),{expandedMorphology:true});
for(let j=-8;j<=8&&found.size<12;j++)for(let i=-8;i<=8&&found.size<12;i++){const s=w.aerialSite(i,j);if(!s)continue;for(const family of [4,5]){const k=s.biome+':'+family;if(found.has(k))continue;attempts++;const p=planAerial22(w,i,j,{experimental:true,family});if(!p)continue;const o=aerialOverlay22(w,p,{experimental:true});eq(o.cells.length,p.cellCount);
 for(const c of o.cells){eq(w.cell(c.x,c.y,c.z),'aw:air');eq(o.cell(c.x,c.y,c.z),c.material);}
 for(const e of p.blueprint.entrances)for(let d=0;d<=1;d++){const x=p.x+e.x,z=p.z+e.z+Math.sign(e.z)*d;ok(o.cell(x,p.y,z)!=='aw:air');eq(o.cell(x,p.y+1,z),'aw:air');eq(o.cell(x,p.y+2,z),'aw:air');positions++;}
 for(let dz=-p.rz-2;dz<=p.rz+2;dz++)for(let dx=-p.rx-2;dx<=p.rx+2;dx++)if(Math.abs(dx)===p.rx+2||Math.abs(dz)===p.rz+2){ok(o.cell(p.x+dx,p.y+1,p.z+dz)!=='aw:air');ok(o.cell(p.x+dx,p.y+2,p.z+dz)!=='aw:air');}
 eq(planAerial22(o,i,j,{experimental:true,family}),null);found.set(k,{biome:p.biome,family,variant:p.variant,i,j,site:p.id,cells:p.cellCount});variants.add(p.variant);cells+=p.cellCount;columns+=p.foundationColumns;
}}
ok(found.size>0);console.log(JSON.stringify({checks,attempts,cells,columns,positions,variants:[...variants],witnesses:[...found.values()]}));
