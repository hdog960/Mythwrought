import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {additionalForm,deepAnomaly,ELDER_FLORA} from '../src/aetherwilds/regional-content.mjs';
import {NATIVE_CREATURES,nativeIntent} from '../src/aetherwilds/native-creatures.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const shapes=new Set(),admitted=new Set(),landing=new Set(),elder=new Set(),caveBiomes=new Set(),siteClasses=new Set();
let routes=0,columns=0,edgeChecks=0,supportChecks=0,floodCells=0,disconnected=0,anomalyCells=0,anomalySupportCells=0,arrivals=0;
for(let b=0;b<6;b++){const f=[];for(let z=0;z<192;z+=8)for(let x=0;x<192;x+=8){const v=additionalForm(b,x,z);ok(Number.isFinite(v)&&Math.abs(v)<40,'form');f.push(Math.round(v*100));}shapes.add(JSON.stringify(f));}eq(shapes.size,6);
const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let seed=500;seed<510;seed++){
 const b=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(b),a=w.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);arrivals++;
 eq(w.cell(ax,a.feet,az),'aw:air');eq(w.cell(a.rod.x,a.rod.y,a.rod.z),'aw:air');
 for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
 const site=w.aerialSite(i,j);if(!site||site.variant===0)continue;
 const key=site.biome+':'+site.variant;siteClasses.add(key);if(landing.has(key))continue;
 let found=false;
 for(let dz=-32;dz<=32&&!found;dz+=2)for(let dx=-32;dx<=32&&!found;dx+=2){
 const x=site.x+dx,z=site.z+dz;let y=212;while(y>=120&&!w.aerial(x,y,z))y--;if(y<120)continue;
 admitted.add(key);let clear=true;
 for(let oz=-1;oz<=1&&clear;oz++)for(let ox=-1;ox<=1;ox++){if(!w.aerial(x+ox,y,z+oz)||w.aerial(x+ox,y+1,z+oz)||w.aerial(x+ox,y+2,z+oz)){clear=false;break;}}
 if(clear){eq(w.cell(x,y+1,z),'aw:air');ok(w.cell(x,y,z)!=='aw:air');landing.add(key);found=true;}
 }
 }
 let done=false;for(let j=-2;j<=2&&!done;j++)for(let i=-2;i<=2&&!done;i++){const e=w.entrance(i,j);if(!e)continue;routes++;done=true;
 let last=e.from;for(let x=e.start;x<=e.end;x++){const y=Math.floor(e.from+(e.to-e.from)*(x-e.start)/200);ok(Math.abs(y-last)<=1,'slope');last=y;columns++;
 for(const dz of [-2,2])for(let dy=1;dy<=2;dy++){ok(w.cell(x,y+dy,e.z+dz)!=='aw:air','guard');edgeChecks++;}
 for(let dz=-1;dz<=1;dz++){for(let dy=0;dy<=20;dy++){ok(w.cell(x,y-dy,e.z+dz)!=='aw:air','support');supportChecks++;}for(let dy=1;dy<=3;dy++)eq(w.cell(x,y+dy,e.z+dz),'aw:air');}}
 }
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const x=i*64+32,z=j*64+32,biome=w.surface(x,z).biome;if(caveBiomes.has(biome))continue;
 let cy=-57;while(cy<=-25&&w.cell(x,cy,z)!=='aw:air')cy++;if(cy>-25)continue;
 const air=new Set();for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++)for(let dy=-8;dy<=8;dy++)if(w.cell(x+dx,cy+dy,z+dz)==='aw:air')air.add([dx,dy,dz].join(','));
 const seen=new Set(['0,0,0']),q=[[0,0,0]];for(let k=0;k<q.length;k++)for(const d of directions){const v=q[k].map((a,i)=>a+d[i]),key=v.join(',');if(air.has(key)&&!seen.has(key)){seen.add(key);q.push(v);}}
 ok(seen.size>1,'flood');ok(seen.size<=air.size);floodCells+=seen.size;disconnected+=air.size-seen.size;caveBiomes.add(biome);
 }
 for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){const x=i*128+64,z=j*128+64,p=w.surface(x,z);if(elder.size<6&&p.biome===BIOMES[1])for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const q=w.surface(x+dx,z+dz),v=w.cell(x+dx,q.height+1,z+dz);if(ELDER_FLORA.some(f=>f.id===v))elder.add(v);}
 for(let y=-190;y<=-80;y+=5)if(deepAnomaly(b.metadata.seed,x,y,z)){const step=w.deepRoute(i,j)?.find(v=>v.x===x&&v.z===z);if(step&&y>=step.y-2&&y<=step.y){eq(w.cell(x,y,z),p.stone);anomalySupportCells++;}else{eq(w.cell(x,y,z),'aw:air');anomalyCells++;}}
 }
}
// Report absent/unsafe classes explicitly; no universal landing claim.
eq(elder.size,6);eq(caveBiomes.size,6);ok(anomalyCells>0);ok(admitted.size>0);ok(landing.size>0);
for(const f of ELDER_FLORA){ok(SYMBOLS.includes(f.id));for(const b of f.boxes)ok(b.slice(0,3).every((v,i)=>v>=0&&v<b[i+3]&&b[i+3]<=1));}
eq(new Set(NATIVE_CREATURES.map(c=>c.id)).size,6);eq(NATIVE_CREATURES.filter(c=>c.hostile).length,3);
for(const c of NATIVE_CREATURES){for(const p of c.body)ok([p.w,p.h,p.d].every(v=>v>0));const v={biome:c.biome,resident:true,pathClear:true,threat:true,distance:2,tick:3};eq(nativeIntent(c.id,v).kind,c.hostile?'request-owner-attack':c.behavior);eq(nativeIntent(c.id,{...v,resident:false}).kind,'sleep');eq(nativeIntent(c.id,{...v,pathClear:false}).kind,'hold');eq(nativeIntent(c.id,{...v,distance:-1}),null);}
console.log(JSON.stringify({checks,routes,columns,edgeChecks,supportChecks,floodCells,disconnected,anomalyCells,anomalySupportCells,arrivals,siteClasses:[...siteClasses],admitted:[...admitted],landing:[...landing],elder:[...elder],caveBiomes:[...caveBiomes]}));
