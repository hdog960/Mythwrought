import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
let checks=0,attempts=0,carved=0,lined=0,positions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true}),starts=[[-1128,-5016],[-4232,-5000],[-3440,-3480],[-5008,-5016],[1912,-4968],[1920,-3472]];
const targets=[[0,'dungeon-entry'],[0,'crypt'],[1,'crypt'],[2,'dungeon-entry'],[2,'crypt'],[3,'dungeon-entry'],[3,'crypt'],[4,'crypt'],[5,'entry-trial']];
for(const [b,kind] of targets){
 const [cx,cz]=starts[b],k=BIOMES[b]+':'+kind;let local=0;
 for(let dz=-64;dz<=64&&!found.has(k)&&local<700;dz+=8)for(let dx=-64;dx<=64&&!found.has(k)&&local<700;dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-110;y<=-30&&!found.has(k)&&local<700;y++){if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;
 for(const rotation of [1,2,3,0]){attempts++;local++;const {reason,plan:p}=diagnoseUnderground25(w,x,y,z,{experimental:true,kind,rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;const o=undergroundOverlay25(w,p,{experimental:true});eq(o.changes.length,p.changes);eq(p.changes,p.carved+p.lined);ok(p.volume<=(kind==='entry-trial'?48000:24000));for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}eq(diagnoseUnderground25(o,x,y,z,{experimental:true,kind,rotation}).reason,'boundary');eq(p.roomIds.length,kind==='entry-trial'?2:1);found.set(k,{biome:p.biome,kind,x,y,z,rotation,carved:p.carved,lined:p.lined,roomIds:p.roomIds});carved+=p.carved;lined+=p.lined;break;}
 }}
}
ok(found.size>0);eq(Object.values(reasons).reduce((a,b)=>a+b,0),attempts);console.log(JSON.stringify({checks,attempts,carved,lined,positions,reasons,witnesses:[...found.values()],missing:targets.filter(([b,k])=>!found.has(BIOMES[b]+':'+k))}));
