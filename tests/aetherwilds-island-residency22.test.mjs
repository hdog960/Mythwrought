import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {aerialOverlay22} from '../src/aetherwilds/aerial-family-twentytwo.mjs';
import {islandResidency22} from '../src/aetherwilds/island-residency-twentytwo.mjs';
let checks=0,faces=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2200,isolatedCandidate:true}),{expandedMorphology:true}),requests=[{i:-1,j:-8,family:4},{i:-1,j:-8,family:5},{i:6,j:-8,family:5},{i:3,j:-6,family:4},{i:0,j:-4,family:5},{i:-4,j:-1,family:4}];
const r=islandResidency22(w,requests,{experimental:true,maxSites:4});eq(r.selected.length,4);eq(r.rejected.map(x=>x.reason),['site-reserved','site-cap']);eq(r.requiresHostBudget,true);ok(r.bytes<=2097152);eq(r.bytes,r.selected.reduce((s,v)=>s+v.bytes,0));
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(const a of r.selected){const o=aerialOverlay22(w,a.plan,{experimental:true}),seen=new Set();ok(a.bytes<=884736);eq(a.packed.byteLength,a.faceCount*20);
 for(let n=0;n<a.packed.length;n+=5){const [x,y,z,f,m]=a.packed.slice(n,n+5),d=dirs[f],k=[x,y,z,f].join(',');ok(!seen.has(k));seen.add(k);eq(o.cell(x,y,z),a.palette[m]);eq(o.cell(x+d[0],y+d[1],z+d[2]),'aw:air');faces++;}
 let expected=0;for(const c of o.cells)for(const [dx,dy,dz] of dirs)if(o.cell(c.x+dx,c.y+dy,c.z+dz)==='aw:air')expected++;eq(a.faceCount,expected);
}
const tiny=islandResidency22(w,requests.slice(0,1),{experimental:true,byteCap:1});eq(tiny.selected.length,0);eq(tiny.rejected[0].reason,'byte-cap');eq(islandResidency22(w,requests),null);eq(islandResidency22(w,requests,{experimental:true,maxSites:9}),null);
console.log(JSON.stringify({checks,faces,bytes:r.bytes,sites:r.selected.map(a=>({id:a.id,faces:a.faceCount,bytes:a.bytes})),rejected:r.rejected}));
