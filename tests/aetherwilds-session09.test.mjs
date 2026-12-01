import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {FLORA9,MATERIAL9,HARVEST9,mountedCave9} from '../src/aetherwilds/content-nine.mjs';
import {reinforce8,architecture9,auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {ALL_AW_42,BATCH4,batch4Intent} from '../src/aetherwilds/native-batch-four.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let buildingCells=0,walkable=0;const shapes=new Set();
for(let b=0;b<6;b++)for(const a of [reinforce8(b),architecture9(b),architecture9(b,true)]){
 const v=auditBuilding9(a);eq(v.cells,a.cells.length);eq(v.grounded,v.cells);eq(v.reachable,v.walkable);ok(v.exit,a.id);ok(v.walkable>10);for(const c of a.cells)ok(SYMBOLS.includes(c.material));buildingCells+=v.cells;walkable+=v.walkable;shapes.add(JSON.stringify(a.cells.map(({x,y,z})=>[x,y,z]).sort()));
}eq(shapes.size,18);
eq(new Set(SYMBOLS).size,SYMBOLS.length);eq(MATERIAL9.length,18);eq(HARVEST9.length,6);
for(const v of FLORA9.flat()){ok(SYMBOLS.includes(v.id));for(const b of v.boxes)ok(b.slice(0,3).every((x,i)=>x>=0&&x<b[i+3]&&b[i+3]<=1));}
const flora=new Set(),terrainBiomes=new Set(),caveBiomes=new Set();let caveAdded=0,changed=0,arrivals=0,endpointTotal=0,endpointSupported=0;
for(let seed=900;seed<910;seed++){
 const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base),xw=createComposedWorld(base,{expandedMorphology:true}),a=xw.arrival();eq(xw.cell(Math.floor(a.x),a.feet,Math.floor(a.z)),'aw:air');arrivals++;
 for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
 const x=i*112+56,z=j*112+56,p=xw.surface(x,z);if(p.height!==w.surface(x,z).height){changed++;terrainBiomes.add(p.biome);}
 const cx=i*64+32,cz=j*64+32;for(let dx=-20;dx<=20;dx+=10)for(let y=-70;y<=-20;y+=5){const q=xw.surface(cx+dx,cz);if(mountedCave9(base.metadata.seed,cx+dx,y,cz,q.height,base.surface)&&xw.cell(cx+dx,y,cz)==='aw:air'&&w.cell(cx+dx,y,cz)!=='aw:air'){caveAdded++;caveBiomes.add(base.surface(cx,cz).biome);}}
 if(flora.size<18)for(let dz=-7;dz<=7;dz++)for(let dx=-7;dx<=7;dx++){const q=w.surface(x+dx,z+dz),v=w.cell(x+dx,q.height+1,z+dz);if(FLORA9.flat().some(f=>f.id===v))flora.add(v);}
 const route=xw.deepRoute(i,j);if(route)for(const v of [route[0],route.at(-1)]){endpointTotal++;if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!route.some(q=>q.x===v.x+dx&&q.z===v.z+dz)&&[-1,0,1].some(d=>xw.cell(v.x+dx,v.y+d,v.z+dz)!=='aw:air'&&xw.cell(v.x+dx,v.y+d+1,v.z+dz)==='aw:air'&&xw.cell(v.x+dx,v.y+d+2,v.z+dz)==='aw:air')))endpointSupported++;}
 }}
eq(flora.size,18);eq(terrainBiomes.size,6);ok(caveAdded>0);ok(endpointTotal>0);
eq(ALL_AW_42.length,42);eq(new Set(ALL_AW_42.map(v=>v.id)).size,42);eq(ALL_AW_42.filter(v=>v.hostile).length,21);
const flags=['airClear','anchorClear','straightPath','targetAttacking','targetExposed','flankClear'];
for(const c of BATCH4){for(const p of c.body)ok(p.w>0&&p.h>0&&p.d>0);const v={biome:c.biome,resident:true,pathClear:true,threat:true,tick:2,distance:1};eq(batch4Intent(c.id,{...v,resident:false}).kind,'sleep');if(c.hostile){eq(batch4Intent(c.id,v).kind,'reposition');const f=flags[['leap','grapple','charge','counter','pierce','flank'].indexOf(c.kind)];eq(batch4Intent(c.id,{...v,[f]:true}).kind,'prepare-'+c.kind);eq(batch4Intent(c.id,{...v,[f]:true,windupComplete:true}).kind,'request-owner-attack');}else ok(batch4Intent(c.id,{...v,allyNearby:true,coverNearby:true,lightLow:true,airClear:true,downhill:true}).kind!=='forage');}
console.log(JSON.stringify({checks,buildingCells,walkable,buildings:shapes.size,flora:[...flora],changed,terrainBiomes:[...terrainBiomes],caveAdded,caveBiomes:[...caveBiomes],arrivals,endpointTotal,endpointSupported}));
