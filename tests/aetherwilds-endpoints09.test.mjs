import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
let checks=0,sites=0,endpoints=0,supported=0,pads=0,columns=0,unresolved=0;
const ok=(v,msg)=>{assert.ok(v,msg);checks++;};
for(let seed=900;seed<910;seed++){
 const b=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(b,{expandedMorphology:true});
 for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const r=w.deepRoute(i,j);if(!r)continue;sites++;
 for(const p of w.endpointPads(i,j)){pads++;ok(w.cell(p.x,p.y,p.z)!=='aw:air');ok(w.cell(p.x,p.y+1,p.z)==='aw:air');ok(w.cell(p.x,p.y+2,p.z)==='aw:air');}
 for(const v of [r[0],r.at(-1)]){endpoints++;if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!r.some(q=>q.x===v.x+dx&&q.z===v.z+dz)&&[-1,0,1].some(d=>w.cell(v.x+dx,v.y+d,v.z+dz)!=='aw:air'&&w.cell(v.x+dx,v.y+d+1,v.z+dz)==='aw:air'&&w.cell(v.x+dx,v.y+d+2,v.z+dz)==='aw:air')))supported++;else unresolved++;}
 for(const v of r){ok(w.cell(v.x,v.y,v.z)!=='aw:air');ok([1,2,3].every(d=>w.cell(v.x,v.y+d,v.z)==='aw:air'));columns++;}
 }}
ok(supported>82);ok(endpoints===supported+unresolved);
console.log(JSON.stringify({checks,sites,endpoints,supported,pads,columns,unresolved}));
