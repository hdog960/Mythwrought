import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {FLORA10,MATERIAL10,RESOURCE_FAMILIES10,resourceEligibility10,HARVEST10} from '../src/aetherwilds/content-ten.mjs';
import {worldTree10,auditWorldTree10} from '../src/aetherwilds/world-trees-ten.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES,occupationIntent10} from '../src/aetherwilds/civilization-ten.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let treeCells=0,treeSteps=0,homes=0;const summaries=[];
for(let i=0;i<6;i++){const a=worldTree10(i),v=auditWorldTree10(a);summaries.push(v);eq(v.grounded,v.cells);eq(v.clear,v.route);eq(v.steps,v.route-1);eq(v.homes,2);ok(v.deckEntry);ok(a.height>60&&a.height<256);for(const c of a.cells)ok(SYMBOLS.includes(c.material));treeCells+=v.cells;treeSteps+=v.steps;homes+=v.homes;}
const flora=new Set();let arrivals=0;
for(let seed=1000;seed<1006;seed++){const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base),a=w.arrival();eq(w.cell(Math.floor(a.x),a.feet,Math.floor(a.z)),'aw:air');arrivals++;
 for(let j=-8;j<=8&&flora.size<12;j++)for(let i=-8;i<=8&&flora.size<12;i++){const x=i*192+96,z=j*192+96,b=w.surface(x,z).biome;if(b!==BIOMES[4]&&b!==BIOMES[5])continue;for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const p=w.surface(x+dx,z+dz),v=w.cell(x+dx,p.height+1,z+dz);if(FLORA10.flat().some(f=>f.id===v))flora.add(v);}}
}
eq(flora.size,12);eq(MATERIAL10.length,18);eq(new Set(SYMBOLS).size,SYMBOLS.length);eq(HARVEST10.length,3);eq(RESOURCE_FAMILIES10.length,12);
for(const p of FLORA10.flat()){ok(SYMBOLS.includes(p.id));for(const b of p.boxes)ok(b.slice(0,3).every((x,i)=>x>=0&&x<b[i+3]&&b[i+3]<=1));}
for(const d of RESOURCE_FAMILIES10){ok(SYMBOLS.includes(d.material));const v={dimension:'aetherwilds_v1',biome:d.biome,material:d.material,method:d.method,resident:true,natural:true,edited:false,revision:2,mature:true};ok(resourceEligibility10(d.id,v));eq(resourceEligibility10(d.id,{...v,edited:true}),null);eq(resourceEligibility10(d.id,{...v,dimension:'main'}),null);}
eq(PEACEFUL_ROLES.length,12);eq(RAIDER_ROLES.length,6);for(const d of PEACEFUL_ROLES){eq(occupationIntent10(d.id,{resident:true,biome:'elderwood',workplace:d.workplace}).kind,d.action);eq(occupationIntent10(d.id,{resident:true,biome:'elderwood',threat:true}).kind,'seek-safety');}for(const d of RAIDER_ROLES){eq(occupationIntent10(d.id,{resident:true,biome:'golden-savannah',targetVisible:true}).kind,d.action);}
console.log(JSON.stringify({checks,treeCells,treeSteps,homes,summaries,flora:[...flora],arrivals}));
