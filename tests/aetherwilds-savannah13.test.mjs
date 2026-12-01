import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planStructure13,structureOverlay13} from '../src/aetherwilds/placement-thirteen.mjs';
let checks=0,sites=0,overlays=0,rejected=0,cells=0,steps=0,offsets=0;const seen=new Set(),ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let seed=1400;seed<1424&&seen.size<3;seed++){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}));
 for(let j=-12;j<=12&&seen.size<3;j++)for(let i=-12;i<=12&&seen.size<3;i++){if(w.surface(i*192+96,j*192+96).biome!=='golden-savannah')continue;const p=planStructure13(w,i,j,{experimental:true});if(!p||p.biome!=='golden-savannah')continue;sites++;if(seen.has(p.kind))continue;const e=structureOverlay13(w,p,{experimental:true});if(!e){rejected++;continue;}seen.add(p.kind);overlays++;cells+=e.cellCount;if(p.x!==i*192+96||p.z!==j*192+96)offsets++;for(const route of p.approaches){let prev=p.y;for(const v of route){ok(Math.abs(v.y-prev)<=1);ok(e.cell(v.x,v.y,v.z)!=='aw:air');eq(e.cell(v.x,v.y+1,v.z),'aw:air');eq(e.cell(v.x,v.y+2,v.z),'aw:air');prev=v.y;steps++;}}eq(e.cell(p.bounds.L-1,p.y,p.z),w.cell(p.bounds.L-1,p.y,p.z));}}
ok(overlays>0);console.log(JSON.stringify({checks,sites,overlays,rejected,cells,steps,offsets,seen:[...seen]}));
