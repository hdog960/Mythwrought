import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {expandDeepAnomalies10} from '../src/aetherwilds/deep-experiment-ten.mjs';
let checks=0,sites=0,added=0,routeColumns=0,pads=0;const variants=new Set();
const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let seed=1100;seed<1104;seed++){
 const b=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(b,{expandedMorphology:true}),e=expandDeepAnomalies10(w,{experimental:true});
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
 const s=e.expandedAnomalySite(i,j);if(!s)continue;sites++;variants.add(s.variant);
 for(let z=-28;z<=28;z+=4)for(let x=-28;x<=28;x+=4)for(let y=-16;y<=16;y+=4){const a=w.cell(s.x+x,s.y+y,s.z+z),v=e.cell(s.x+x,s.y+y,s.z+z);ok(a===v||v==='aw:air');if(a!==v)added++;}
 for(const p of s.route){for(let d=-2;d<=3;d++)eq(e.cell(p.x,p.y+d,p.z),w.cell(p.x,p.y+d,p.z));routeColumns++;}
 for(const p of s.pads){ok(e.cell(p.x,p.y,p.z)!=='aw:air');eq(e.cell(p.x,p.y+1,p.z),'aw:air');eq(e.cell(p.x,p.y+2,p.z),'aw:air');pads++;}
 }}
eq(variants.size,3);ok(added>0);ok(sites>0);console.log(JSON.stringify({checks,sites,added,routeColumns,pads,variants:[...variants]}));
