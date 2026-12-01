import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAdaptiveTree12,treeOverlay12,CULTURE_MODELS12} from '../src/aetherwilds/settlement-twelve.mjs';
let checks=0,sites=0,overlays=0,rejected=0,overlayCells=0,approachSteps=0;const variants=new Set(),ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let seed=1200;seed<1212&&variants.size<6;seed++){
 const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base);
 for(let j=-12;j<=12&&variants.size<6;j++)for(let i=-12;i<=12&&variants.size<6;i++){const p=planAdaptiveTree12(w,i,j,{experimental:true});if(!p)continue;sites++;if(variants.has(p.variant))continue;ok(p.high-p.low<=12);ok(p.y+p.tree.height<=254);ok(p.tree.cells.every(c=>p.x+c.x>=p.bounds.L&&p.x+c.x<=p.bounds.R&&p.z+c.z>=p.bounds.F&&p.z+c.z<=p.bounds.B));const v=treeOverlay12(w,p,{experimental:true});if(!v){rejected++;continue;}overlays++;variants.add(p.variant);overlayCells+=v.cellCount;
 let last={x:p.x+p.tree.route[0].x,y:p.y,z:p.z};for(const q of p.approach){eq(Math.abs(q.x-last.x)+Math.abs(q.z-last.z),1);ok(Math.abs(q.y-last.y)<=1);ok(v.cell(q.x,q.y,q.z)!=='aw:air');eq(v.cell(q.x,q.y+1,q.z),'aw:air');eq(v.cell(q.x,q.y+2,q.z),'aw:air');last=q;approachSteps++;}
 eq(v.cell(p.bounds.L-1,p.y,p.z),w.cell(p.bounds.L-1,p.y,p.z));}}
ok(overlays>0);eq(CULTURE_MODELS12.length,18);eq(new Set(CULTURE_MODELS12.map(v=>JSON.stringify(v.body))).size,18);
console.log(JSON.stringify({checks,sites,overlays,rejected,overlayCells,approachSteps,variants:[...variants]}));
