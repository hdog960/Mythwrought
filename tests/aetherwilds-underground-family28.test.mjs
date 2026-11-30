import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {architecture10} from '../src/aetherwilds/architecture-ten.mjs';
import {architecture11} from '../src/aetherwilds/architecture-eleven.mjs';
import {architecture12} from '../src/aetherwilds/architecture-twelve.mjs';
import {diagnoseFamily28,familyUnderground28} from '../src/aetherwilds/underground-family-twentyeight.mjs';
let checks=0,attempts=0,carved=0,lined=0,positions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const targets=Array.from({length:6},(_,b)=>[b,b%2?'family10':'family11']),dims=new Map(targets.map(([b,k])=>{const a=k==='family10'?architecture10(b,true):k==='family11'?architecture11(b,true):architecture12(b,true);return [b,{R:Math.max(...a.cells.map(v=>Math.abs(v.x)))+1,B:2*(Math.max(...a.cells.map(v=>Math.abs(v.z)))+1)+1,H:Math.max(...a.cells.map(v=>v.y))+1}];}));
for(const seed of [2810,2811,2812,2813]){
 if(found.size===6)break;const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 for(let j=-30;j<=30&&found.size<6;j+=3)for(let i=-30;i<=30&&found.size<6;i+=3){
 const cx=i*128+64,cz=j*128+64,b=BIOMES.indexOf(w.surface(cx,cz).biome);if(b<0||found.has(b))continue;
 const kind=targets[b][1],{R,B,H}=dims.get(b),margin=Math.max(R,B)+26;const routes=[];for(let jj=j-1;jj<=j+1;jj++)for(let ii=i-1;ii<=i+1;ii++)routes.push(...(w.deepRoute(ii,jj)??[]),...w.endpointPads(ii,jj));if(routes.some(q=>Math.abs(q.x-cx)<=margin&&Math.abs(q.z-cz)<=margin))continue;
 for(let dz=-24;dz<=24&&!found.has(b);dz+=8)for(let dx=-24;dx<=24&&!found.has(b);dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-130;y<=-30&&!found.has(b);y++){
 if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;
 for(let rotation=0;rotation<4;rotation++){
 const world=(u,v)=>{for(let t=0;t<rotation;t++)[u,v]=[-v,u];return [x+u,z+v];};let good=true;for(const u of [-R,0,R])for(const v of [1,Math.floor(B/2),B]){const [xx,zz]=world(u,v);if(w.cell(xx,y+H,zz)==='aw:air'||w.cell(xx,y-2,zz)==='aw:air')good=false;}if(!good)continue;
 attempts++;const {reason,plan:p}=diagnoseFamily28(w,x,y,z,{experimental:true,kind,rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const o=familyUnderground28(w,p,{experimental:true});eq(p.roomIds,[kind==='family10'?architecture10(b,true).id:kind==='family11'?architecture11(b,true).id:architecture12(b,true).id]);eq(o.changes.length,p.changes);
 for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}
 found.set(b,{biome:p.biome,id:p.roomIds[0],kind,seed,x,y,z,rotation,carved:p.carved,lined:p.lined});carved+=p.carved;lined+=p.lined;break;
 }
 }
 }
 }
}
ok(found.size>0);console.log(JSON.stringify({checks,attempts,reasons,carved,lined,positions,witnesses:[...found.values()],missing:targets.filter(([b])=>!found.has(b))}));
