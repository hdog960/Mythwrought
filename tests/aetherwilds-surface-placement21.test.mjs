import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseSurface21,surfaceOverlay21} from '../src/aetherwilds/surface-placement-twentyone.mjs';
let checks=0,attempts=0,columns=0,overlayCells=0,routePositions=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true}),found=new Map(),reasons={};
for(let j=-7;j<=7&&found.size<6;j++)for(let i=-7;i<=7&&found.size<6;i++)for(let dz=-30;dz<=30;dz+=6)for(let dx=-30;dx<=30;dx+=6){const x=i*768+384+dx,z=j*768+384+dz,p0=w.surface(x,z),b=p0.biome;if(found.has(b)||w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)))continue;
 if(![[-4,-5],[-4,5],[4,-5],[4,5],[0,-7],[0,7]].every(([u,v])=>Math.abs(w.surface(x+u,z+v).height-p0.height)<=2))continue;
 attempts++;const {reason,plan:p}=diagnoseSurface21(w,x,z,{experimental:true});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const o=surfaceOverlay21(w,p,{experimental:true});eq(o.cells.length,p.cellCount);for(const c of o.cells){eq(w.cell(c.x,c.y,c.z),'aw:air');eq(o.cell(c.x,c.y,c.z),c.material);}
 for(const r of p.routes)for(const v of r){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');routePositions++;}
 eq(diagnoseSurface21(o,x,z,{experimental:true}).reason,'boundary');found.set(b,{biome:b,x,z,columns:p.supportColumns,cells:p.cellCount});columns+=p.supportColumns;overlayCells+=p.cellCount;}
ok(attempts>0);eq(diagnoseSurface21(w,0,0).reason,'boundary');eq(Object.values(reasons).reduce((a,b)=>a+b,0),attempts);
console.log(JSON.stringify({checks,attempts,columns,overlayCells,routePositions,reasons,surface:[...found.values()]}));
