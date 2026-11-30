import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {terrainExperiment18} from '../src/aetherwilds/terrain-experiment-eighteen.mjs';
let checks=0,routeColumns=0,padColumns=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1902,isolatedCandidate:true}),{expandedMorphology:true}),o=terrainExperiment18(w,{experimental:true});
const missing=new Set(['fungal-expanse:0','golden-savannah:0']),witnesses=[];
for(let j=-30;j<=30&&missing.size;j++)for(let i=-30;i<=30&&missing.size;i++){const cx=i*112+56,cz=j*112+56,p=w.surface(cx,cz);if(!['fungal-expanse','golden-savannah'].includes(p.biome)||!missing.has(p.biome+':0'))continue;
 for(const [u,v] of [[0,0],[8,8],[-8,8],[16,0],[-16,0],[0,16],[0,-16],[20,10],[-20,-10]]){const x=cx+u,z=cz+v,q=o.column(x,z),key=q.original.biome+':'+q.variant;if(!missing.has(key)||!q.delta)continue;
 ok(!o.protectedColumn(x,z));eq(o.cell(x,q.surface.height,z),q.original.top);eq(o.cell(x,q.surface.height+1,z),'aw:air');eq(o.cell(x,q.original.height-5,z),w.cell(x,q.original.height-5,z));witnesses.push({key,x,z,delta:q.delta});missing.delete(key);break;}}
ok(missing.size===0,'missing variant '+[...missing]);
let routes=0;
for(let j=-4;j<=4&&routes<4;j++)for(let i=-4;i<=4&&routes<4;i++){const r=w.deepRoute(i,j);if(!r?.length)continue;routes++;
 for(const v of r.filter((_,n)=>n%Math.max(1,Math.floor(r.length/12))===0)){ok(o.protectedColumn(v.x,v.z));eq(o.surface(v.x,v.z),w.surface(v.x,v.z));for(let y=v.y-2;y<=v.y+3;y++)eq(o.cell(v.x,y,v.z),w.cell(v.x,y,v.z));routeColumns++;}
 for(const v of w.endpointPads(i,j)){ok(o.protectedColumn(v.x,v.z));eq(o.surface(v.x,v.z),w.surface(v.x,v.z));for(let y=v.y-2;y<=v.y+3;y++)eq(o.cell(v.x,y,v.z),w.cell(v.x,y,v.z));padColumns++;}}
ok(routes>0);ok(padColumns>0);
console.log(JSON.stringify({checks,witnesses,routes,routeColumns,padColumns}));
