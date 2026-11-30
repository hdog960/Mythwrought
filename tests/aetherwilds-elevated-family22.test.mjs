import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {elevatedFamily22,familyOverlay22} from '../src/aetherwilds/elevated-family-twentytwo.mjs';
let checks=0,attempts=0,cells=0,posts=0,steps=0;const found=new Map(),families=['exchange','triage','records','forge','cooking','dye'];const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true});
for(let j=-7;j<=7&&found.size<6;j++)for(let i=-7;i<=7&&found.size<6;i++)for(let dz=-24;dz<=24;dz+=8)for(let dx=-24;dx<=24;dx+=8){
 const x=i*768+384+dx,z=j*768+384+dz,s=w.surface(x,z),b=BIOMES.indexOf(s.biome),family=families[b];if(found.has(s.biome)||w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)))continue;
 if(![[-12,-12],[-12,12],[12,-12],[12,12],[0,-15],[0,15]].every(([u,v])=>Math.abs(w.surface(x+u,z+v).height-s.height)<=3))continue;
 attempts++;const p=elevatedFamily22(w,x,z,{experimental:true,family});if(!p)continue;const o=familyOverlay22(w,p,{experimental:true});
 eq(o.cells.length,p.cellCount);eq(p.posts.length,4);eq(p.routes.length,2);
 for(const v of o.cells){eq(w.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.posts){ok(w.cell(v.x,v.ground,v.z)!=='aw:air');for(let y=v.ground+1;y<=v.top;y++)ok(o.cell(v.x,y,v.z)!=='aw:air');posts++;}
 for(const r of p.routes){for(let n=0;n<r.length;n++){const v=r[n];ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');if(n){const q=r[n-1];eq(Math.abs(v.x-q.x)+Math.abs(v.z-q.z),1);ok(Math.abs(v.y-q.y)<=1);}steps++;}const e=r.at(-1);eq(e.y,w.surface(e.x,e.z).height+1);}
 eq(elevatedFamily22(o,x,z,{experimental:true,family}),null);found.set(s.biome,{biome:s.biome,family,x,z,y:p.y,cells:p.cellCount});cells+=p.cellCount;
}
ok(found.size>0,'no family witness');console.log(JSON.stringify({checks,attempts,cells,posts,steps,witnesses:[...found.values()]}));
