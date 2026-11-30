import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAerial22,aerialOverlay22} from '../src/aetherwilds/aerial-family-twentytwo.mjs';
let checks=0,attempts=0,cells=0,columns=0,approaches=0;const witnesses=[],done=new Set();const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(const seed of [2200,2300,2301,2302]){
 if(done.size===2)break;
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 for(let j=-18;j<=18&&done.size<2;j++)for(let i=-18;i<=18&&done.size<2;i++){
 const s=w.aerialSite(i,j);if(!s)continue;
 const target=!done.has('dread-lantern')&&s.biome==='dreadmire'?'dread-lantern':!done.has('topology1')&&s.variant===1?'topology1':null;if(!target)continue;
 const family=target==='dread-lantern'?5:4;attempts++;const p=planAerial22(w,i,j,{experimental:true,family});if(!p)continue;
 const o=aerialOverlay22(w,p,{experimental:true});eq(o.cells.length,p.cellCount);
 for(const c of o.cells){eq(w.cell(c.x,c.y,c.z),'aw:air');eq(o.cell(c.x,c.y,c.z),c.material);}
 for(const e of p.blueprint.entrances)for(let d=0;d<=1;d++){const x=p.x+e.x,z=p.z+e.z+Math.sign(e.z)*d;ok(o.cell(x,p.y,z)!=='aw:air');eq(o.cell(x,p.y+1,z),'aw:air');eq(o.cell(x,p.y+2,z),'aw:air');approaches++;}
 for(let dz=-p.rz-2;dz<=p.rz+2;dz++)for(let dx=-p.rx-2;dx<=p.rx+2;dx++)if(Math.abs(dx)===p.rx+2||Math.abs(dz)===p.rz+2){ok(o.cell(p.x+dx,p.y+1,p.z+dz)!=='aw:air');ok(o.cell(p.x+dx,p.y+2,p.z+dz)!=='aw:air');}
 done.add(target);if(p.variant===1)done.add('topology1');if(p.biome==='dreadmire'&&family===5)done.add('dread-lantern');witnesses.push({target,seed,i,j,biome:p.biome,variant:p.variant,family,site:p.id,cells:p.cellCount});cells+=p.cellCount;columns+=p.foundationColumns;
 }
}
eq([...done].sort(),['dread-lantern','topology1']);console.log(JSON.stringify({checks,attempts,cells,columns,approaches,witnesses}));
