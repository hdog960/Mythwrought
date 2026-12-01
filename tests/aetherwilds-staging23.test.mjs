import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {elevatedFamily22,familyOverlay22} from '../src/aetherwilds/elevated-family-twentytwo.mjs';
import {planAerial22,aerialOverlay22} from '../src/aetherwilds/aerial-family-twentytwo.mjs';
import {stageSites23} from '../src/aetherwilds/staging-twentythree.mjs';
const make=worldSeed=>createComposedWorld(createAetherwildsProvider({worldSeed,isolatedCandidate:true}),{expandedMorphology:true});
const w=make(1900),air=make(2200),sf=(x,z,family)=>({kind:'surface',plan:elevatedFamily22(w,x,z,{experimental:true,family})}),af=(i,j,family)=>({kind:'aerial',plan:planAerial22(air,i,j,{experimental:true,family})});
const surface=[sf(-4192,-5024,'records'),sf(-4192,-5024,'forge'),sf(-4976,-5048,'cooking'),sf(1896,-3520,'exchange')],aerial=[af(-4,-16,4),af(-17,-10,5)];
let checks=0,faces=0,bytes=0,sections=0,sites=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(const [world,requests,expected] of [[w,[...surface,surface[0]],3],[air,aerial,2]]){
 const r=stageSites23(world,requests,{experimental:true});ok(r);eq(r.selected.length,expected);ok(r.requiresHostReservation);ok(r.bytes<=2097152);eq(r.bytes,r.selected.reduce((s,v)=>s+v.bytes,0));
 if(world===w)eq(r.rejected.map(v=>v.reason),['spatial-conflict','duplicate']);
 for(const s of r.sections)ok(s.bytes<=884736);
 for(const item of r.selected){const request=requests.find(v=>v.plan.id===item.id),o=request.kind==='surface'?familyOverlay22(world,request.plan,{experimental:true}):aerialOverlay22(world,request.plan,{experimental:true}),seen=new Set();
 for(const b of item.buffers)for(let i=0;i<b.packed.length;i+=5){const [x,y,z,f,m]=b.packed.slice(i,i+5),d=dirs[f],key=[x,y,z,f].join(',');ok(!seen.has(key));seen.add(key);eq(b.section,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));eq(o.cell(x,y,z),item.palette[m]);eq(o.cell(x+d[0],y+d[1],z+d[2]),'aw:air');faces++;}
 let count=0;for(const c of o.cells)for(const [dx,dy,dz] of dirs)if(o.cell(c.x+dx,c.y+dy,c.z+dz)==='aw:air')count++;eq(seen.size,count);
 eq(item.bytes,item.buffers.reduce((s,b)=>s+b.packed.byteLength,0)+item.palette.reduce((s,v)=>s+v.length*2,0));}
 const tiny=stageSites23(world,requests.slice(0,1),{experimental:true,byteCap:1});eq(tiny.selected.length,0);eq(tiny.rejected[0].reason,'byte-cap');
 const bounded=stageSites23(world,requests,{experimental:true,maxSites:1});eq(bounded.selected.length,1);ok(bounded.rejected.some(v=>v.reason==='site-cap'));
 bytes+=r.bytes;sections+=r.sections.length;sites+=r.selected.length;
}
eq(stageSites23(w,aerial,{experimental:true}),null);eq(stageSites23(w,surface),null);
console.log(JSON.stringify({checks,faces,bytes,sections,sites}));
