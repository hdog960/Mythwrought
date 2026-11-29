import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {anomalyRoute} from '../src/aetherwilds/content-seven.mjs';
import {FUNGAL_MORE,DREAD_FLORA,HARVEST8} from '../src/aetherwilds/content-eight.mjs';
import {ALL_AW_30,BATCH3,batch3Intent} from '../src/aetherwilds/native-batch-three.mjs';
import {architecture8} from '../src/aetherwilds/architecture-eight.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const ok=(v,label)=>{assert.ok(v,label);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let routes=0,alt=0,rejected=0,columns=0,endpointOpen=0,endpointTotal=0;const wonders=new Set(),flora=new Set();
for(let seed=700;seed<710;seed++){
 const b=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(b);
 for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
 const raw=anomalyRoute(b.metadata.seed,i,j);if(raw){const route=w.deepRoute(i,j);if(!route){rejected++;continue;}routes++;if(JSON.stringify(raw)!==JSON.stringify(route))alt++;
 for(let k=0;k<route.length;k++){const v=route[k];ok(w.cell(v.x,v.y,v.z)!=='aw:air','floor');for(let dy=1;dy<=3;dy++)eq(w.cell(v.x,v.y+dy,v.z),'aw:air');if(k){const u=route[k-1];eq(Math.abs(v.x-u.x)+Math.abs(v.z-u.z),1);ok(Math.abs(v.y-u.y)<=1,'slope');}columns++;}
 for(const v of [route[0],route.at(-1)]){endpointTotal++;const neighbor=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!route.some(p=>p.x===v.x+dx&&p.z===v.z+dz)&&w.cell(v.x+dx,v.y+1,v.z+dz)==='aw:air'&&w.cell(v.x+dx,v.y+2,v.z+dz)==='aw:air');if(neighbor)endpointOpen++;}
 }
 if(flora.size<12){const x=i*192+96,z=j*192+96;for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const p=w.surface(x+dx,z+dz),v=w.cell(x+dx,p.height+1,z+dz);if([...FUNGAL_MORE,...DREAD_FLORA].some(f=>f.id===v))flora.add(v);}}
 }
 for(let j=-25;j<=25;j++)for(let i=-25;i<=25;i++){const s=w.wonderSite(i,j);if(!s||wonders.has(s.biome))continue;ok(!w.aerialSite(i,j));let found=false;
 for(let dz=-40;dz<=40&&!found;dz+=3)for(let dx=-40;dx<=40&&!found;dx+=3){const x=s.x+dx,z=s.z+dz;let y=212;while(y>=120&&!w.aerial(x,y,z))y--;if(y<120)continue;let clear=true;for(let oz=-1;oz<=1&&clear;oz++)for(let ox=-1;ox<=1;ox++)if(!w.aerial(x+ox,y,z+oz)||w.aerial(x+ox,y+1,z+oz)||w.aerial(x+ox,y+2,z+oz)){clear=false;break;}if(clear){ok(w.cell(x,y,z)!=='aw:air');eq(w.cell(x,y+1,z),'aw:air');wonders.add(s.biome);found=true;}}
 }
}
eq(wonders.size,6);eq(flora.size,12);ok(routes>0);ok(alt>0);ok(endpointOpen>0);
const forms=new Set();let architectureCells=0;
for(let b=0;b<6;b++){const a=architecture8(b),cells=new Map(a.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material]));eq(cells.size,a.cells.length);for(const v of a.cells){ok(SYMBOLS.includes(v.material));ok(v.y>=0&&v.y<=16);}
 for(const e of a.entrances){ok(cells.has([e.x,0,e.z].join(',')));for(let y=1;y<=3;y++)ok(!cells.has([e.x,y,e.z].join(',')));}
 const zmax=Math.max(...a.cells.map(v=>v.z));for(let z=-zmax;z<=zmax;z++){ok(cells.has([0,0,z].join(',')));for(let y=1;y<=3;y++)ok(!cells.has([0,y,z].join(',')));}
 forms.add(JSON.stringify(a.cells.map(({x,y,z})=>[x,y,z])));architectureCells+=a.cells.length;
}eq(forms.size,6);
eq(ALL_AW_30.length,30);eq(new Set(ALL_AW_30.map(v=>v.id)).size,30);eq(ALL_AW_30.filter(v=>v.hostile).length,15);
for(const v of BATCH3){for(const p of v.body)ok(p.w>0&&p.h>0&&p.d>0);const view={biome:v.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch3Intent(v.id,view).kind,v.behavior);eq(batch3Intent(v.id,{...view,windupComplete:true}).kind,v.hostile?'request-owner-attack':v.behavior);eq(batch3Intent(v.id,{...view,resident:false}).kind,'sleep');}
eq(HARVEST8.length,4);for(const v of [...FUNGAL_MORE,...DREAD_FLORA])ok(SYMBOLS.includes(v.id));
console.log(JSON.stringify({checks,routes,alt,rejected,columns,endpointOpen,endpointTotal,wonders:[...wonders],flora:[...flora],architectureCells}));
