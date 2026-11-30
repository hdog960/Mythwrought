import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {architecture9} from '../src/aetherwilds/architecture-nine.mjs';
let checks=0,tiles=0,anchors=0,attempts=0,preflight=0,protectedTiles=0,carved=0,lined=0,positions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const dims=[0,1,2,3].map(b=>{const a=architecture9(b,true);return {R:Math.max(...a.cells.map(v=>Math.abs(v.x)))+1,B:2*(Math.max(...a.cells.map(v=>Math.abs(v.z)))+1)+1,H:Math.max(...a.cells.map(v=>v.y))+1};});
for(const seed of [2600,2601,2602]){
 if(found.size===4)break;
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 // Sample different 128-cell regions, not previously surveyed seed1900 anchors.
 for(let j=-30;j<=30&&found.size<4;j+=3)for(let i=-30;i<=30&&found.size<4;i+=3){
 const cx=i*128+64,cz=j*128+64,b=BIOMES.indexOf(w.surface(cx,cz).biome);if(b<0||b>3||found.has(b))continue;tiles++;
 const {R,B,H}=dims[b],margin=Math.max(R,B)+2;
 // Avoid all protected deep-route points in candidate neighborhood before surveying anchors.
 const routes=[];for(let jj=j-1;jj<=j+1;jj++)for(let ii=i-1;ii<=i+1;ii++)routes.push(...(w.deepRoute(ii,jj)??[]),...w.endpointPads(ii,jj));
 if(routes.some(q=>Math.abs(q.x-cx)<=margin+24&&Math.abs(q.z-cz)<=margin+24)){protectedTiles++;continue;}
 for(let dz=-24;dz<=24&&!found.has(b);dz+=8)for(let dx=-24;dx<=24&&!found.has(b);dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-130;y<=-30&&!found.has(b);y++){
 if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;anchors++;
 for(let rotation=0;rotation<4;rotation++){
 const world=(u,v)=>{for(let t=0;t<rotation;t++)[u,v]=[-v,u];return [x+u,z+v];};
 let good=true;for(const u of [-R,0,R])for(const v of [1,Math.floor(B/2),B]){const [xx,zz]=world(u,v);if(w.cell(xx,y+H,zz)==='aw:air'||w.cell(xx,y-2,zz)==='aw:air')good=false;}if(!good){preflight++;continue;}
 attempts++;const {reason,plan:p}=diagnoseUnderground25(w,x,y,z,{experimental:true,kind:'crypt',rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const o=undergroundOverlay25(w,p,{experimental:true});eq(o.changes.length,p.changes);eq(p.changes,p.carved+p.lined);
 for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}
 found.set(b,{biome:p.biome,seed,x,y,z,rotation,carved:p.carved,lined:p.lined});carved+=p.carved;lined+=p.lined;break;
 }
 }
 }
 }
}
eq(Object.values(reasons).reduce((a,b)=>a+b,0),attempts);ok(tiles>0);
console.log(JSON.stringify({checks,tiles,protectedTiles,anchors,preflight,attempts,carved,lined,positions,reasons,witnesses:[...found.values()],missing:[0,1,2,3].filter(b=>!found.has(b))}));
