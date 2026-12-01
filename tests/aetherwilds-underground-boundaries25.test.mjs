import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {architecture9} from '../src/aetherwilds/architecture-nine.mjs';
let checks=0,attempts=0,anchors=0,preflight=0,carved=0,lined=0,positions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const targets=[[0,'dungeon-entry'],[0,'crypt'],[1,'crypt'],[2,'dungeon-entry'],[2,'crypt'],[3,'dungeon-entry'],[3,'crypt'],[4,'crypt']],starts=[[-1128,-5016],[-4232,-5000],[-3440,-3480],[-5008,-5016],[1912,-4968]];
const dims=new Map(targets.map(([b,k])=>{const a=k==='crypt'?architecture9(b,true):roomCatalog19(b)[0];return [b+':'+k,{R:Math.max(...a.cells.map(v=>Math.abs(v.x)))+1,B:2*(Math.max(...a.cells.map(v=>Math.abs(v.z)))+1)+1,H:Math.max(...a.cells.map(v=>v.y))+1}];}));
for(const seed of [1900,2500]){if(found.size===targets.length)break;
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 for(let j=-6;j<=6&&found.size<targets.length;j++)for(let i=-6;i<=6&&found.size<targets.length;i++){
 const cx=i*768+384,cz=j*768+384,b=BIOMES.indexOf(w.surface(cx,cz).biome),wanted=targets.filter(([n,k])=>n===b&&!found.has(n+':'+k));if(!wanted.length)continue;
 for(let dz=-32;dz<=32;dz+=8)for(let dx=-32;dx<=32;dx+=8){const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-135;y<=-30;y++){if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;anchors++;
 for(const [n,kind] of wanted){const k=n+':'+kind;if(found.has(k))continue;const {R,B,H}=dims.get(k);
 for(let r=0;r<4;r++){
 const world=(u,v)=>{for(let t=0;t<r;t++)[u,v]=[-v,u];return [x+u,z+v];};
 // Cheap sparse natural cover/subfloor probes prioritize rock boundary anchors.
 let good=true;for(const u of [-R,0,R])for(const v of [1,Math.floor(B/2),B]){const [xx,zz]=world(u,v);if(w.cell(xx,y+H,zz)==='aw:air'||w.cell(xx,y-2,zz)==='aw:air'){good=false;break;}}if(!good){preflight++;continue;}
 attempts++;const {reason,plan:p}=diagnoseUnderground25(w,x,y,z,{experimental:true,kind,rotation:r});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const o=undergroundOverlay25(w,p,{experimental:true});eq(o.changes.length,p.changes);for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}
 found.set(k,{biome:p.biome,kind,seed,x,y,z,rotation:r,carved:p.carved,lined:p.lined});carved+=p.carved;lined+=p.lined;break;
 }
 }if(wanted.every(([n,k])=>found.has(n+':'+k)))break;
 }if(wanted.every(([n,k])=>found.has(n+':'+k)))break;
 }
 }
}
ok(attempts>0);eq(Object.values(reasons).reduce((a,b)=>a+b,0),attempts);
console.log(JSON.stringify({checks,attempts,anchors,preflight,carved,lined,positions,reasons,witnesses:[...found.values()],missing:targets.filter(([b,k])=>!found.has(b+':'+k))}));
