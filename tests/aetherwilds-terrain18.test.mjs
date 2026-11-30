import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {terrainExperiment18} from '../src/aetherwilds/terrain-experiment-eighteen.mjs';
let checks=0,raised=0,cut=0,protectedCount=0,untouched=0;const variants=new Set(),regions=new Set();
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1801,isolatedCandidate:true}),{expandedMorphology:true}),o=terrainExperiment18(w,{experimental:true}),a=w.arrival();
for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const x=Math.floor(a.x)+dx,z=Math.floor(a.z)+dz,p=w.surface(x,z);eq(o.surface(x,z),p);for(let y=p.height-2;y<=p.height+3;y++)eq(o.cell(x,y,z),w.cell(x,y,z));protectedCount++;}
const centers=[];for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const x=i*768+384,z=j*768+384,b=w.surface(x,z).biome;if(!centers.some(c=>c.b===b))centers.push({x,z,b});}
for(const c of centers)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const [u,v] of [[0,0],[9,11],[-12,16],[21,-8],[-18,-15],[30,0]]){
 const x=(Math.floor(c.x/112)+i)*112+56+u,z=(Math.floor(c.z/112)+j)*112+56+v,p=w.surface(x,z),q=o.column(x,z),d=q.delta;
 variants.add(p.biome+':'+q.variant);regions.add(p.biome);ok(d>=-3&&d<=5);
 if(d){ok(!o.protectedColumn(x,z));eq(o.cell(x,q.surface.height,z),p.top);eq(o.cell(x,q.surface.height+1,z),'aw:air');eq(o.cell(x,p.height-5,z),w.cell(x,p.height-5,z));eq(o.cell(x,p.height+7,z),w.cell(x,p.height+7,z));if(d>0)raised++;else cut++;}
 else{eq(q.surface,p);eq(o.cell(x,p.height,z),w.cell(x,p.height,z));untouched++;}
}
for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const e=w.entrance(i,j);if(e)for(const x of [e.start,e.x,e.end]){eq(o.surface(x,e.z),w.surface(x,e.z));protectedCount++;}}
eq(o.arrival(),a);ok(raised>0);ok(cut>0);ok(regions.size===6);
let rejected=false;try{terrainExperiment18(o,{experimental:true})}catch{rejected=true}ok(rejected);
console.log(JSON.stringify({checks,raised,cut,untouched,protectedCount,regions:[...regions],variants:[...variants]}));
