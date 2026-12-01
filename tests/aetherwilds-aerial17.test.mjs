import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAerial17,aerialOverlay17} from '../src/aetherwilds/aerial-placement-seventeen.mjs';
let checks=0,cols=0,cells=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},seen=new Set(),witnesses=[];
for(let seed=1700;seed<1705&&seen.size<6;seed++){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}));for(let j=-8;j<=8&&seen.size<6;j++)for(let i=-8;i<=8&&seen.size<6;i++){const s=w.aerialSite(i,j);if(!s||seen.has(s.biome))continue;const p=planAerial17(w,i,j,{experimental:true});if(!p)continue;const e=aerialOverlay17(w,p,{experimental:true});seen.add(p.biome);witnesses.push({seed,i,j,biome:p.biome,variant:p.variant,cells:p.cellCount,relief:p.relief});cells+=e.cellCount;cols+=p.foundationColumns;
 for(let dz=-p.rz-2;dz<=p.rz+2;dz++)for(let dx=-p.rx-2;dx<=p.rx+2;dx++){const x=p.x+dx,z=p.z+dz;let y=p.y;while(y>=p.y-7&&w.cell(x,y,z)==='aw:air'){ok(e.cell(x,y,z)!=='aw:air');y--;}ok(y>=p.y-7);ok(w.aerial(x,y,z));if(Math.abs(dx)===p.rx+2||Math.abs(dz)===p.rz+2){ok(e.cell(x,p.y+1,z)!=='aw:air');ok(e.cell(x,p.y+2,z)!=='aw:air');}}
 for(const a of p.blueprint.entrances)for(let d=0;d<=1;d++){eq(e.cell(p.x+a.x,p.y+1,p.z+a.z+Math.sign(a.z)*d),'aw:air');eq(e.cell(p.x+a.x,p.y+2,p.z+a.z+Math.sign(a.z)*d),'aw:air');}
 eq(e.cell(p.x+p.rx+3,p.y,p.z),w.cell(p.x+p.rx+3,p.y,p.z));}}
ok(seen.size>0);console.log(JSON.stringify({checks,cols,cells,witnesses}));
