import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planUnderground24,undergroundOverlay24} from '../src/aetherwilds/underground-placement-twentyfour.mjs';
let checks=0,attempts=0,carved=0,lined=0,positions=0;const found=new Map();const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true}),starts=[[-1128,-5016],[-4232,-5000],[-3440,-3480],[-5008,-5016],[1912,-4968],[1920,-3472]];
for(let b=0;b<6;b++)for(const kind of ['dungeon-entry','crypt']){
 const [cx,cz]=starts[b],k=BIOMES[b]+':'+kind;
 for(let dz=-64;dz<=64&&!found.has(k);dz+=8)for(let dx=-64;dx<=64&&!found.has(k);dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-110;y<=-30&&!found.has(k);y++){if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;attempts++;const p=planUnderground24(w,x,y,z,{experimental:true,kind});if(!p)continue;const o=undergroundOverlay24(w,p,{experimental:true});
 eq(o.changes.length,p.changes);eq(p.changes,p.carved+p.lined);ok(p.volume<=24000);
 for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}
 eq(planUnderground24(o,x,y,z,{experimental:true,kind}),null);found.set(k,{biome:p.biome,kind,x,y,z,carved:p.carved,lined:p.lined});carved+=p.carved;lined+=p.lined;
 }}
}
ok(found.size>0,'no natural underground witness');console.log(JSON.stringify({checks,attempts,carved,lined,positions,witnesses:[...found.values()]}));
