import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {fourthAerial,anomalyRoute,ELDER_MORE,FUNGAL_FLORA,ACQUISITION7} from '../src/aetherwilds/content-seven.mjs';
import {ALL_AW_CREATURES,NATIVE_BATCH_2,batch2Intent} from '../src/aetherwilds/native-batch-two.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const land=new Set(),floraSeen=new Set(),fingerprints=new Set();let deepRoutes=0,deepColumns=0,deepConflicts=0,rejectedRoutes=0,alternateRoutes=0;
for(let b=0;b<6;b++){const values=[];for(let z=-36;z<=36;z+=3)for(let x=-36;x<=36;x+=3)for(let y=140;y<=200;y+=4)values.push(+!!fourthAerial(b,x,z,y,175,'top'));ok(values.includes(1));fingerprints.add(JSON.stringify(values));}eq(fingerprints.size,6);
for(let seed=600;seed<610;seed++){
 const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base);
 for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
 const s=w.aerialSite(i,j);if(s?.variant!==3||land.has(s.biome))continue;
 let found=false;for(let dz=-30;dz<=30&&!found;dz+=2)for(let dx=-30;dx<=30&&!found;dx+=2){
 const x=s.x+dx,z=s.z+dz;let y=212;while(y>=120&&!w.aerial(x,y,z))y--;if(y<120)continue;
 let clear=true;for(let oz=-1;oz<=1&&clear;oz++)for(let ox=-1;ox<=1;ox++)if(!w.aerial(x+ox,y,z+oz)||w.aerial(x+ox,y+1,z+oz)||w.aerial(x+ox,y+2,z+oz)){clear=false;break;}
 if(clear){eq(w.cell(x,y+1,z),'aw:air');ok(w.cell(x,y,z)!=='aw:air');land.add(s.biome);found=true;}
 }}
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
 const raw=anomalyRoute(base.metadata.seed,i,j),route=w.deepRoute(i,j);if(raw&&!route)rejectedRoutes++;if(raw&&route&&JSON.stringify(raw)!==JSON.stringify(route))alternateRoutes++;
 if(route&&deepRoutes<20){deepRoutes++;for(let k=0;k<route.length;k++){const v=route[k];if(k){const u=route[k-1];eq(Math.abs(v.x-u.x)+Math.abs(v.z-u.z),1);ok(Math.abs(v.y-u.y)<=1);}
 if(w.cell(v.x,v.y,v.z)==='aw:air'||[1,2,3].some(d=>w.cell(v.x,v.y+d,v.z)!=='aw:air'))deepConflicts++;else deepColumns++;}}
 if(floraSeen.size<12){const x=i*192+96,z=j*192+96,b=w.surface(x,z).biome;if(b===BIOMES[1]||b===BIOMES[2])for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const q=w.surface(x+dx,z+dz),v=w.cell(x+dx,q.height+1,z+dz);if([...ELDER_MORE,...FUNGAL_FLORA].some(f=>f.id===v))floraSeen.add(v);}}
 }}
eq(land.size,6);eq(floraSeen.size,12);ok(deepRoutes>0);ok(deepColumns>0);eq(deepConflicts,0);ok(rejectedRoutes+alternateRoutes>0);
eq(ALL_AW_CREATURES.length,18);eq(new Set(ALL_AW_CREATURES.map(v=>v.id)).size,18);eq(ALL_AW_CREATURES.filter(v=>v.hostile).length,9);
for(const b of BIOMES){eq(NATIVE_BATCH_2.filter(v=>v.biome===b&&v.hostile).length,1);eq(NATIVE_BATCH_2.filter(v=>v.biome===b&&!v.hostile).length,1);}
for(const c of NATIVE_BATCH_2){ok(c.parts.length>=4);for(const v of c.parts)ok(v.length===6&&v.slice(3).every(n=>n>0));const v={biome:c.biome,resident:true,pathClear:true,threat:true,tick:1,distance:1};eq(batch2Intent(c.id,v).kind,c.behavior);eq(batch2Intent(c.id,{...v,windupComplete:true}).kind,c.hostile?'request-owner-attack':c.behavior);eq(batch2Intent(c.id,{...v,pathClear:false}).kind,'hold');eq(batch2Intent(c.id,{...v,resident:false}).kind,'sleep');}
for(const f of [...ELDER_MORE,...FUNGAL_FLORA]){ok(SYMBOLS.includes(f.id));for(const b of f.boxes)ok(b.slice(0,3).every((v,i)=>v>=0&&v<b[i+3]&&b[i+3]<=1));}
eq(ACQUISITION7.length,4);
console.log(JSON.stringify({checks,deepRoutes,deepColumns,deepConflicts,rejectedRoutes,alternateRoutes,land:[...land],flora:[...floraSeen]}));
