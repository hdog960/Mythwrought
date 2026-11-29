import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planStructure13,structureOverlay13} from '../src/aetherwilds/placement-thirteen.mjs';
let checks=0,sites=0,steps=0,cells=0;const witnesses=[],seen=new Set(),ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let seed=1400;seed<1406&&seen.size<3;seed++){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}));
 for(let j=-8;j<=8&&seen.size<3;j++)for(let i=-8;i<=8&&seen.size<3;i++){const biome=w.surface(i*192+96,j*192+96).biome;if(biome!=='golden-savannah'&&biome!=='verdant-highlands')continue;
 const p=planStructure13(w,i,j,{experimental:true});if(!p)continue;sites++;const key=p.kind==='building'?p.biome==='verdant-highlands'?'verdant':null:p.kind;if(!key||seen.has(key))continue;const e=structureOverlay13(w,p,{experimental:true});if(!e)continue;seen.add(key);witnesses.push({seed,i,j,key,cells:e.cellCount});cells+=e.cellCount;
 for(const route of p.approaches){ok(route.length>=3&&route.length<=16);let prev=p.y;for(const v of route){ok(Math.abs(v.y-prev)<=1);ok(e.cell(v.x,v.y,v.z)!=='aw:air');eq(e.cell(v.x,v.y+1,v.z),'aw:air');eq(e.cell(v.x,v.y+2,v.z),'aw:air');prev=v.y;steps++;}const v=route.at(-1),sign=Math.sign(v.z-p.z),n=w.surface(v.x,v.z+sign);ok(Math.abs(n.height-v.y)<=1);eq(e.cell(v.x,n.height+1,v.z+sign),'aw:air');eq(e.cell(v.x,n.height+2,v.z+sign),'aw:air');}
 }}
console.log(JSON.stringify({checks,sites,steps,cells,witnesses}));
