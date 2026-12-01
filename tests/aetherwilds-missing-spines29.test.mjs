import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {deviceTrial23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
import {diagnoseSpine28,spineOverlay28,startSpine28,advanceSpine28} from '../src/aetherwilds/natural-spine-twentyeight.mjs';
let checks=0,attempts=0,preflight=0,carved=0,lined=0,rooms=0,gates=0,actions=0;const found=new Map(),reasons={};const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const targets=[1,3,4],dims=Array.from({length:6},(_,b)=>{const rows=roomCatalog19(b);rows[1]=deviceTrial23(b);const d=rows.slice(0,3).map(a=>({R:Math.max(...a.cells.map(c=>Math.abs(c.x)))+1,Z:Math.max(...a.cells.map(c=>Math.abs(c.z)))+1,H:Math.max(...a.cells.map(c=>c.y))+1}));return {R:Math.max(...d.map(v=>v.R)),B:2*d[0].Z+1+d.slice(1).reduce((s,v)=>s+5+2*v.Z,0),H:Math.max(...d.map(v=>v.H))};});
const sols=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]],key=v=>[v.x,v.y,v.z].join(',');
for(const seed of [2900,2901,2902,2903,2904,2905]){
 if(found.size===3)break;const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
 for(let j=-36;j<=36&&found.size<3;j+=3)for(let i=-36;i<=36&&found.size<3;i+=3){
 const cx=i*128+64,cz=j*128+64,b=BIOMES.indexOf(w.surface(cx,cz).biome);if(!targets.includes(b)||found.has(b))continue;const {R,B,H}=dims[b],kind='three';
 const margin=Math.max(R,B)+26,routes=[];for(let jj=j-2;jj<=j+2;jj++)for(let ii=i-2;ii<=i+2;ii++)routes.push(...(w.deepRoute(ii,jj)??[]),...w.endpointPads(ii,jj));if(routes.some(q=>Math.abs(q.x-cx)<=margin&&Math.abs(q.z-cz)<=margin))continue;
 for(let dz=-24;dz<=24&&!found.has(b);dz+=8)for(let dx=-24;dx<=24&&!found.has(b);dx+=8){
 const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
 for(let y=-130;y<=-30&&!found.has(b);y++){
 if(w.cell(x,y,z)!=='aw:air'||w.cell(x,y+1,z)!=='aw:air'||w.cell(x,y-1,z)==='aw:air')continue;
 for(let rotation=0;rotation<4;rotation++){const world=(u,v)=>{for(let t=0;t<rotation;t++)[u,v]=[-v,u];return [x+u,z+v];};let good=true;for(const u of [-R,0,R])for(const v of [1,Math.floor(B/2),B]){const [xx,zz]=world(u,v);if(w.cell(xx,y+H,zz)==='aw:air'||w.cell(xx,y-2,zz)==='aw:air')good=false;}if(!good){preflight++;continue;}
 attempts++;const {reason,plan:p}=diagnoseSpine28(w,x,y,z,{experimental:true,kind,rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const all=Array.from({length:p.roomIds.length-1},(_,i)=>i),views=Array.from({length:p.roomIds.length},(_,i)=>spineOverlay28(w,p,{experimental:true,open:all.slice(0,i)}));if(views.some(v=>!v)){reasons.partition=(reasons.partition??0)+1;continue;}
 function flood(view){const q=[p.route[0]],seen=new Set([key(q[0])]);for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<p.bounds.L||n.x>p.bounds.R||n.z<p.bounds.F||n.z>p.bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}return seen;}
 const reaches=views.map(flood);if(reaches.some((r,i)=>p.anchors.some((a,j)=>r.has(key(a))!==(j<=i)))||views.at(-1).devices.some(d=>!reaches[1].has(key(d.approach)))){reasons.reach=(reasons.reach??0)+1;continue;}
 const v=views.at(-1),original=roomCatalog19(b);original[1]=deviceTrial23(b);
 for(let i=0;i<p.roomIds.length;i++)for(const c of original[i].cells){const [dx,dz]=world(c.x,c.z).map((n,j)=>n-[x,z][j]);eq(v.cell(p.anchors[i].x+dx,p.anchors[i].y-1+c.y,p.anchors[i].z+dz),c.material);}
 for(let i=0;i<reaches.length;i++)for(let j=0;j<p.anchors.length;j++)eq(reaches[i].has(key(p.anchors[j])),j<=i);
 let state=startSpine28(w,p,28);const event=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision});const gate=i=>({kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...event()});
 eq(advanceSpine28(w,p,state,gate(1)),null);state=advanceSpine28(w,p,state,gate(0));ok(state);eq(advanceSpine28(w,p,state,gate(1)),null);
 for(let n=0;n<sols[b].length;n++){const d=v.devices[sols[b][n]],e={...event(),kind:'puzzle',device:d.id,position:d.approach,hit:d.interaction,action:d.action,cueObserved:true,tick:n+1,weightObserved:true,weight:1};const next=advanceSpine28(w,p,state,e);ok(next);state=next;actions++;}ok(state.puzzle.complete);
 for(let i=1;i<all.length;i++){const next=advanceSpine28(w,p,state,gate(i));ok(next);state=next;}eq(state.open,all);
 found.set(b,{biome:p.biome,seed,x,y,z,rotation,kind,volume:p.volume,carved:p.carved,lined:p.lined,reaches:reaches.map(r=>r.size)});rooms+=p.roomIds.length;gates+=all.length;carved+=p.carved;lined+=p.lined;break;
 }
 }
 }
 }
}
ok(found.size>0);console.log(JSON.stringify({checks,attempts,preflight,reasons,carved,lined,rooms,gates,actions,witnesses:[...found.values()],missing:targets.filter(b=>!found.has(b))}));
