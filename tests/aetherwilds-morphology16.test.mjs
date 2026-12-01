import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {terrain16,cave16} from '../src/aetherwilds/morphology-sixteen.mjs';
import {morphologyExperiment16} from '../src/aetherwilds/morphology-experiment-sixteen.mjs';
let checks=0,cavity=0,raised=0,carved=0,protectedSamples=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},tf=new Set(),cf=new Set(),seen=new Set(),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let b=0;b<6;b++)for(let k=0;k<2;k++){const vals=[];for(let z=-48;z<=48;z+=4)for(let x=-48;x<=48;x+=4){const q=terrain16(b,k,x,z);ok(Number.isFinite(q)&&Math.abs(q)<=16);vals.push(Math.round(q*100));}tf.add(JSON.stringify(vals));const cells=new Set();for(let z=-29;z<=29;z++)for(let x=-29;x<=29;x++)for(let y=-16;y<=16;y++)if(cave16(b,k,x,y,z))cells.add([x,y,z].join(','));ok(cells.has('0,0,0'));const flood=new Set(['0,0,0']),queue=[[0,0,0]];for(let i=0;i<queue.length;i++)for(const d of dirs){const v=queue[i].map((a,j)=>a+d[j]),key=v.join(',');if(cells.has(key)&&!flood.has(key)){flood.add(key);queue.push(v);}}eq(flood.size,cells.size);cavity+=flood.size;cf.add(JSON.stringify([...cells]));}
eq(tf.size,12);eq(cf.size,12);
for(let seed=1600;seed<1603;seed++){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),e=morphologyExperiment16(w,{experimental:true}),a=w.arrival();eq(e.cell(Math.floor(a.x),a.feet,Math.floor(a.z)),'aw:air');
for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const s=e.site(i,j);for(let dz=-20;dz<=20;dz+=10)for(let dx=-20;dx<=20;dx+=10){const x=s.x+dx,z=s.z+dz,p=w.surface(x,z),q=e.surface(x,z);ok(q.height>=p.height&&q.height-p.height<=5);if(q.height>p.height){raised++;ok(e.cell(x,q.height,z)!=='aw:air');eq(e.cell(x,q.height+1,z),'aw:air');}
for(let dy=-10;dy<=10;dy+=5){const y=s.y+dy,old=w.cell(x,y,z),now=e.cell(x,y,z);ok(old===now||now==='aw:air');if(old!==now){carved++;seen.add(s.family);}if(e.protectedColumn(x,z)){eq(old,now);protectedSamples++;}}}}}
ok(raised>0);ok(carved>0);ok(protectedSamples>0);eq(seen.size,3);console.log(JSON.stringify({checks,cavity,raised,carved,protectedSamples,forms:tf.size,caves:cf.size,families:[...seen]}));
