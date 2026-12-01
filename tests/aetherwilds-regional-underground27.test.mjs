import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {undergroundPuzzle27,undergroundDeviceStep27,caveApproach27} from '../src/aetherwilds/regional-underground-twentyseven.mjs';
import {puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,tiles=0,attempts=0,anchors=0,preflight=0,carved=0,lined=0,devices=0,actions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const dims=Array.from({length:5},(_,b)=>{const rows=roomCatalog19(b),a=rows[0],t=rows[1],rx=Math.max(...a.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...a.cells.map(v=>Math.abs(v.z)))+1,tx=Math.max(...t.cells.map(v=>Math.abs(v.x)))+1,tz=Math.max(...t.cells.map(v=>Math.abs(v.z)))+1;return {R:Math.max(rx,tx),B:2*rz+1+5+2*tz,H:Math.max(...a.cells.map(v=>v.y),...t.cells.map(v=>v.y))+1};});
const sols=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2]];
const key=v=>[v.x,v.y,v.z].join(',');
for(const seed of [2700,2701,2702,2703]){
 if(found.size===5)break;const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 for(let j=-30;j<=30&&found.size<5;j+=3)for(let i=-30;i<=30&&found.size<5;i+=3){
 const cx=i*128+64,cz=j*128+64,b=BIOMES.indexOf(w.surface(cx,cz).biome);if(b<0||b>4||found.has(b))continue;tiles++;
 const {R,B,H}=dims[b],margin=Math.max(R,B)+26;const routes=[];for(let jj=j-1;jj<=j+1;jj++)for(let ii=i-1;ii<=i+1;ii++)routes.push(...(w.deepRoute(ii,jj)??[]),...w.endpointPads(ii,jj));if(routes.some(q=>Math.abs(q.x-cx)<=margin&&Math.abs(q.z-cz)<=margin))continue;
 for(let dz=-24;dz<=24&&!found.has(b);dz+=8)for(let dx=-24;dx<=24&&!found.has(b);dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-130;y<=-30&&!found.has(b);y++){
 if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;anchors++;
 for(let rotation=0;rotation<4;rotation++){
 const world=(u,v)=>{for(let t=0;t<rotation;t++)[u,v]=[-v,u];return [x+u,z+v];};let good=true;
 for(const u of [-R,0,R])for(const v of [1,Math.floor(B/2),B]){const [xx,zz]=world(u,v);if(w.cell(xx,y+H,zz)==='aw:air'||w.cell(xx,y-2,zz)==='aw:air')good=false;}if(!good){preflight++;continue;}
 attempts++;const {reason,plan:p}=diagnoseUnderground25(w,x,y,z,{experimental:true,kind:'entry-trial',rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const c=undergroundPuzzle27(w,p,{experimental:true}),o=undergroundPuzzle27(w,p,{experimental:true,open:true});if(!c||!o){reasons['successor-rejected']=(reasons['successor-rejected']??0)+1;continue;}
 function flood(view){const q=[p.route[0]],seen=new Set([key(q[0])]);for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<p.bounds.L||n.x>p.bounds.R||n.z<p.bounds.F||n.z>p.bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}return seen;}
 const cr=flood(c),op=flood(o);if(cr.has(key(p.anchors[1]))||!op.has(key(p.anchors[1]))||o.devices.some(d=>!op.has(key(d.approach))||cr.has(key(d.approach)))){reasons['reach-rejected']=(reasons['reach-rejected']??0)+1;continue;}
 const approach=caveApproach27(w,p);if(approach.length<2){reasons['approach-rejected']=(reasons['approach-rejected']??0)+1;continue;}
 const old=undergroundOverlay25(w,p,{experimental:true}),diff=new Set(c.delta.map(key));for(const v of old.changes)if(!diff.has(key(v)))eq(c.cell(v.x,v.y,v.z),v.material);
 for(const v of c.gate){ok(c.cell(v.x,v.y,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');}
 eq(c.devices.length,3);for(const d of o.devices){ok(op.has(key(d.approach)));ok(!cr.has(key(d.approach)));devices++;}
 for(let n=0;n<approach.length;n++){const v=approach[n];eq(w.cell(v.x,v.y,v.z),'aw:air');eq(w.cell(v.x,v.y+1,v.z),'aw:air');ok(w.cell(v.x,v.y-1,v.z)!=='aw:air');if(n)eq(Math.abs(v.x-approach[n-1].x)+Math.abs(v.z-approach[n-1].z),1);}
 let s=puzzleStart22(b,27);for(let n=0;n<sols[b].length;n++){const d=o.devices[sols[b][n]],e={room:s.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,device:d.id,position:d.approach,hit:d.interaction,action:d.action,cueObserved:true,tick:n+1,weightObserved:true,weight:1};eq(undergroundDeviceStep27(c,s,e),null);const next=undergroundDeviceStep27(o,s,e);ok(next);s=next;actions++;}ok(s.complete);
 found.set(b,{biome:p.biome,seed,x,y,z,rotation,carved:p.carved,lined:p.lined,delta:c.delta.length,closed:cr.size,open:op.size,approach:approach.length});carved+=p.carved;lined+=p.lined;break;
 }
 }
 }
 }
}
ok(found.size>0);console.log(JSON.stringify({checks,tiles,anchors,preflight,attempts,reasons,carved,lined,devices,actions,witnesses:[...found.values()],missing:[0,1,2,3,4].filter(b=>!found.has(b))}));
