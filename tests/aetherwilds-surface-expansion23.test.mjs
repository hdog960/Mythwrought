import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {elevatedFamily22,familyOverlay22} from '../src/aetherwilds/elevated-family-twentytwo.mjs';
let checks=0,attempts=0,cells=0,posts=0,steps=0;const found=new Map(),families=['exchange','triage','records','forge','cooking','dye'];const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true});
const starts=[[-1128,-5016],[-4232,-5000],[-3440,-3480],[-5008,-5016],[1912,-4968],[1920,-3472]];
for(let b=0;b<6;b++)for(const family of [families[(b+1)%6],families[(b+2)%6]]){
 const [cx,cz]=starts[b],k=BIOMES[b]+':'+family;
 for(let dz=-48;dz<=48&&!found.has(k);dz+=8)for(let dx=-48;dx<=48&&!found.has(k);dx+=8){
 const x=cx+dx,z=cz+dz,s=w.surface(x,z);if(s.biome!==BIOMES[b]||w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)))continue;
 if(![[-12,-12],[-12,12],[12,-12],[12,12],[0,-15],[0,15]].every(([u,v])=>Math.abs(w.surface(x+u,z+v).height-s.height)<=3))continue;
 attempts++;const p=elevatedFamily22(w,x,z,{experimental:true,family});if(!p)continue;const o=familyOverlay22(w,p,{experimental:true});
 eq(o.cells.length,p.cellCount);eq(p.posts.length,4);eq(p.routes.length,2);
 for(const v of o.cells){eq(w.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.posts){ok(w.cell(v.x,v.ground,v.z)!=='aw:air');for(let y=v.ground+1;y<=v.top;y++)ok(o.cell(v.x,y,v.z)!=='aw:air');posts++;}
 for(const r of p.routes){for(let n=0;n<r.length;n++){const v=r[n];ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');if(n){const q=r[n-1];eq(Math.abs(v.x-q.x)+Math.abs(v.z-q.z),1);ok(Math.abs(v.y-q.y)<=1);}steps++;}const e=r.at(-1);eq(e.y,w.surface(e.x,e.z).height+1);}
 found.set(k,{biome:s.biome,family,x,z,y:p.y,cells:p.cellCount});cells+=p.cellCount;
 }
}
ok(found.size>0);const missing=[];for(let b=0;b<6;b++)for(const family of [families[(b+1)%6],families[(b+2)%6]])if(!found.has(BIOMES[b]+':'+family))missing.push(BIOMES[b]+':'+family);
console.log(JSON.stringify({checks,attempts,cells,posts,steps,witnesses:[...found.values()],missing}));
